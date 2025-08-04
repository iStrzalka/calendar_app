import os
import json
import uuid
from datetime import datetime, timedelta
from flask import Flask, render_template, request, jsonify, send_file, redirect, url_for
from werkzeug.utils import secure_filename
from PIL import Image, ImageOps
import markdown
import re

app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['THUMBNAILS_FOLDER'] = 'thumbnails'
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size

# Ensure upload directories exist
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
os.makedirs(app.config['THUMBNAILS_FOLDER'], exist_ok=True)
os.makedirs('data', exist_ok=True)

ALLOWED_EXTENSIONS = {
    'png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp',  # Images
    'mp4', 'avi', 'mov', 'mkv', 'webm'  # Videos
}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def is_image(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in {'png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp'}

def load_data():
    """Load all data from JSON files"""
    try:
        with open('data/days.json', 'r') as f:
            days = json.load(f)
    except FileNotFoundError:
        days = {}
    
    try:
        with open('data/outings.json', 'r') as f:
            outings = json.load(f)
    except FileNotFoundError:
        outings = {}
    
    return days, outings

def save_data(days, outings):
    """Save data to JSON files"""
    with open('data/days.json', 'w') as f:
        json.dump(days, f, indent=2)
    
    with open('data/outings.json', 'w') as f:
        json.dump(outings, f, indent=2)

def create_thumbnail(image_path, thumbnail_path, size=(300, 300)):
    """Create thumbnail for image"""
    try:
        with Image.open(image_path) as img:
            # Convert to RGB if necessary
            if img.mode != 'RGB':
                img = img.convert('RGB')
            
            # Create thumbnail maintaining aspect ratio
            img.thumbnail(size, Image.Resampling.LANCZOS)
            
            # Create a square thumbnail with white background
            thumb = Image.new('RGB', size, (255, 255, 255))
            thumb.paste(img, ((size[0] - img.size[0]) // 2, (size[1] - img.size[1]) // 2))
            
            thumb.save(thumbnail_path, 'JPEG', quality=85)
        return True
    except Exception as e:
        print(f"Error creating thumbnail: {e}")
        return False

@app.route('/')
def index():
    """Main calendar view"""
    days, outings = load_data()
    return render_template('index.html', days=days, outings=outings)

@app.route('/day/<date>')
def day_view(date):
    """Day detail view"""
    days, outings = load_data()
    day_data = days.get(date, {
        'media': [],
        'notes': '',
        'title': '',
        'representative_image': None
    })
    return render_template('day.html', date=date, day_data=day_data, outings=outings)

@app.route('/outing/<outing_id>')
def outing_view(outing_id):
    """Outing detail view"""
    days, outings = load_data()
    outing = outings.get(outing_id, {})
    if not outing:
        return redirect(url_for('index'))
    
    # Get all media from outing days
    outing_media = []
    for date_str in outing.get('days', []):
        day_data = days.get(date_str, {})
        for media in day_data.get('media', []):
            media_with_date = media.copy()
            media_with_date['date'] = date_str
            outing_media.append(media_with_date)
    
    # Sort media by date and filename
    outing_media.sort(key=lambda x: (x['date'], x['filename']))
    
    return render_template('outing.html', outing_id=outing_id, outing=outing, 
                         days=days, outing_media=outing_media)

@app.route('/api/upload', methods=['POST'])
def upload_file():
    """Handle file uploads"""
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400
    
    file = request.files['file']
    date = request.form.get('date')
    
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    
    if not date:
        return jsonify({'error': 'No date provided'}), 400
    
    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        # Add timestamp to avoid conflicts
        name, ext = os.path.splitext(filename)
        filename = f"{name}_{int(datetime.now().timestamp())}{ext}"
        
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        
        # Create thumbnail for images
        thumbnail_path = None
        if is_image(filename):
            thumbnail_filename = f"thumb_{filename}"
            thumbnail_path = os.path.join(app.config['THUMBNAILS_FOLDER'], thumbnail_filename)
            create_thumbnail(filepath, thumbnail_path)
        
        # Update day data
        days, outings = load_data()
        if date not in days:
            days[date] = {'media': [], 'notes': '', 'title': '', 'representative_image': None}
        
        media_item = {
            'filename': filename,
            'original_name': file.filename,
            'upload_time': datetime.now().isoformat(),
            'is_image': is_image(filename)
        }
        
        days[date]['media'].append(media_item)
        
        # Set as representative image if it's the first image
        if is_image(filename) and not days[date]['representative_image']:
            days[date]['representative_image'] = filename
        
        save_data(days, outings)
        
        return jsonify({'success': True, 'filename': filename})
    
    return jsonify({'error': 'Invalid file type'}), 400

@app.route('/api/day/<date>/notes', methods=['GET', 'POST'])
def day_notes(date):
    """Get or update day notes"""
    days, outings = load_data()
    
    if request.method == 'GET':
        day_data = days.get(date, {'notes': ''})
        return jsonify({'notes': day_data['notes']})
    
    elif request.method == 'POST':
        data = request.get_json()
        notes = data.get('notes', '')
        
        if date not in days:
            days[date] = {'media': [], 'notes': '', 'title': '', 'representative_image': None}
        
        days[date]['notes'] = notes
        save_data(days, outings)
        
        return jsonify({'success': True})

@app.route('/api/day/<date>/title', methods=['GET', 'POST'])
def day_title(date):
    """Get or update day title"""
    days, outings = load_data()
    
    if request.method == 'GET':
        day_data = days.get(date, {'title': ''})
        return jsonify({'title': day_data['title']})
    
    elif request.method == 'POST':
        data = request.get_json()
        title = data.get('title', '')
        
        if date not in days:
            days[date] = {'media': [], 'notes': '', 'title': '', 'representative_image': None}
        
        days[date]['title'] = title
        save_data(days, outings)
        
        return jsonify({'success': True})

@app.route('/api/day/<date>/representative', methods=['POST'])
def set_representative_image(date):
    """Set representative image for a day"""
    data = request.get_json()
    filename = data.get('filename')
    
    days, outings = load_data()
    
    if date in days:
        days[date]['representative_image'] = filename
        save_data(days, outings)
        return jsonify({'success': True})
    
    return jsonify({'error': 'Day not found'}), 404

@app.route('/api/media/<filename>', methods=['DELETE'])
def delete_media(filename):
    """Delete a media file"""
    days, outings = load_data()
    
    # Find and remove from day data
    media_found = False
    for date, day_data in days.items():
        media_list = day_data.get('media', [])
        for i, media in enumerate(media_list):
            if media['filename'] == filename:
                media_list.pop(i)
                media_found = True
                # Clear representative image if it was the deleted file
                if day_data.get('representative_image') == filename:
                    day_data['representative_image'] = None
                break
        if media_found:
            break
    
    if media_found:
        # Delete actual files
        try:
            upload_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            if os.path.exists(upload_path):
                os.remove(upload_path)
            
            # Delete thumbnail if it exists
            thumbnail_path = os.path.join(app.config['THUMBNAILS_FOLDER'], f"thumb_{filename}")
            if os.path.exists(thumbnail_path):
                os.remove(thumbnail_path)
            
            save_data(days, outings)
            return jsonify({'success': True})
        except Exception as e:
            return jsonify({'error': f'Failed to delete files: {str(e)}'}), 500
    
    return jsonify({'error': 'Media not found'}), 404

@app.route('/api/outings', methods=['GET', 'POST'])
def outings_api():
    """Get all outings or create new outing"""
    days, outings = load_data()
    
    if request.method == 'GET':
        return jsonify(outings)
    
    elif request.method == 'POST':
        data = request.get_json()
        name = data.get('name', '')
        start_date = data.get('start_date', '')
        end_date = data.get('end_date', '')
        
        if not name or not start_date or not end_date:
            return jsonify({'error': 'Name, start date, and end date are required'}), 400
        
        # Generate days list from start to end date
        start = datetime.strptime(start_date, '%Y-%m-%d')
        end = datetime.strptime(end_date, '%Y-%m-%d')
        
        days_list = []
        current = start
        while current <= end:
            days_list.append(current.strftime('%Y-%m-%d'))
            current += timedelta(days=1)
        
        outing_id = str(uuid.uuid4())
        outings[outing_id] = {
            'name': name,
            'start_date': start_date,
            'end_date': end_date,
            'days': days_list,
            'notes': '',
            'created': datetime.now().isoformat()
        }
        
        save_data(days, outings)
        return jsonify({'success': True, 'outing_id': outing_id})

@app.route('/api/outing/<outing_id>', methods=['PUT', 'DELETE'])
def outing_api(outing_id):
    """Update or delete outing"""
    days, outings = load_data()
    
    if outing_id not in outings:
        return jsonify({'error': 'Outing not found'}), 404
    
    if request.method == 'PUT':
        data = request.get_json()
        
        if 'name' in data:
            outings[outing_id]['name'] = data['name']
        
        if 'start_date' in data and 'end_date' in data:
            start_date = data['start_date']
            end_date = data['end_date']
            
            # Regenerate days list
            start = datetime.strptime(start_date, '%Y-%m-%d')
            end = datetime.strptime(end_date, '%Y-%m-%d')
            
            days_list = []
            current = start
            while current <= end:
                days_list.append(current.strftime('%Y-%m-%d'))
                current += timedelta(days=1)
            
            outings[outing_id]['start_date'] = start_date
            outings[outing_id]['end_date'] = end_date
            outings[outing_id]['days'] = days_list
        
        if 'notes' in data:
            outings[outing_id]['notes'] = data['notes']
        
        save_data(days, outings)
        return jsonify({'success': True})
    
    elif request.method == 'DELETE':
        del outings[outing_id]
        save_data(days, outings)
        return jsonify({'success': True})

@app.route('/api/search')
def search():
    """Search across all content"""
    query = request.args.get('q', '').lower()
    if not query:
        return jsonify([])
    
    days, outings = load_data()
    results = []
    
    # Search in day notes and titles
    for date, day_data in days.items():
        if query in day_data.get('notes', '').lower() or query in day_data.get('title', '').lower():
            results.append({
                'type': 'day',
                'date': date,
                'title': day_data.get('title', f'Day {date}'),
                'excerpt': day_data.get('notes', '')[:100] + '...' if len(day_data.get('notes', '')) > 100 else day_data.get('notes', '')
            })
    
    # Search in outing names and notes
    for outing_id, outing in outings.items():
        if query in outing.get('name', '').lower() or query in outing.get('notes', '').lower():
            results.append({
                'type': 'outing',
                'id': outing_id,
                'name': outing.get('name', ''),
                'excerpt': outing.get('notes', '')[:100] + '...' if len(outing.get('notes', '')) > 100 else outing.get('notes', '')
            })
    
    return jsonify(results)

@app.route('/uploads/<filename>')
def uploaded_file(filename):
    """Serve uploaded files"""
    return send_file(os.path.join(app.config['UPLOAD_FOLDER'], filename))

@app.route('/thumbnails/<filename>')
def thumbnail_file(filename):
    """Serve thumbnail files"""
    return send_file(os.path.join(app.config['THUMBNAILS_FOLDER'], filename))

@app.route('/api/markdown')
def render_markdown():
    """Render markdown to HTML"""
    text = request.args.get('text', '')
    html = markdown.markdown(text, extensions=['codehilite', 'fenced_code'])
    return jsonify({'html': html})

@app.route('/templates/<path:filename>')
def serve_template_file(filename):
    """Serve files from the templates directory"""
    template_path = os.path.join(app.root_path, 'templates', filename)
    if not os.path.isfile(template_path):
        return jsonify({'error': 'File not found'}), 404
    days, outings = load_data()
    
   
    return render_template(filename, days=days, outings=outings)


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)

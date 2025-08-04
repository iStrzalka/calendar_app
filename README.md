# Media Journal Server

A self-hosted server project for organizing and visualizing your personal photo/video memories in a calendar view with rich markdown notes and flexible grouping. Or in another words app that combines Google Calendar, Google Photos and some markdown inline.

## Quick Start

1. **Install and Run**:
   ```bash
   ./run.sh
   ```

2. **Access the App**:
   Open your browser and go to `http://localhost:5000`

## Manual Setup

If you prefer to set up manually:

1. **Create virtual environment**:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```

2. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

3. **Create directories**:
   ```bash
   mkdir -p uploads thumbnails data notes
   ```

4. **Run the server**:
   ```bash
   python app.py
   ```

## Usage

### Adding Media
1. Navigate to any day by clicking on it in the calendar
2. Drag and drop photos/videos or click the upload area to select files
3. Supported formats: Images (PNG, JPG, JPEG, GIF, BMP, WEBP), Videos (MP4, AVI, MOV, MKV, WEBM)

### Writing Notes
1. On any day view, click the "Notes" tab
2. Click "Edit" to write in Markdown
3. Use the image gallery on the left to insert images into your notes
4. Click "Preview" to see rendered markdown
5. Click "Save" to save your notes

### Creating Outings
1. From the main calendar view, click "New Outing"
2. Enter a name for your outing
3. Select start and end dates
4. Click "Create Outing" to save

### Managing Outings
1. Click on any outing in the sidebar to view it
2. Edit the outing name by clicking "Edit Name"
3. Change dates using the date pickers
4. View all images from the outing in the "Images" tab
5. Write outing notes in the "Notes" tab with image gallery support
6. See individual days in the "Days" tab

### Setting Representative Images
1. Click on any image in a day's gallery
2. Click "Set as Representative" to make it the day's main image
3. Representative images appear in the calendar view

### Searching
Use the search box in the header to find content in outing names, day notes, or outing notes.

## Features

- **Responsive Design**: Works well on desktop and mobile devices
- **Dark/Light Theme**: Toggle between dark and light themes (dark by default)
- **Drag & Drop Upload**: Easy file uploading with progress indication
- **Image Thumbnails**: Automatic thumbnail generation for faster loading
- **Markdown Support**: Rich text editing with live preview
- **Search**: Find content across all your entries
- **Outing Management**: Group related days together with date ranges
- **Representative Images**: Set main images for days that appear in calendar
- **Outing Stripes**: Visual indicators in calendar view showing outing spans
- **Image Gallery Integration**: Click images in galleries to add them to notes

## Technical Details

- **Backend**: Python Flask web framework
- **Frontend**: Vanilla JavaScript with modern CSS
- **Image Processing**: PIL (Pillow) for thumbnail generation
- **Markdown**: Python-markdown for rendering
- **Storage**: JSON files for data, filesystem for media
- **No Database Required**: Uses simple file-based storage

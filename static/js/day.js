// Day view functionality

let isEditingNotes = false;
let originalNotes = '';

function initDayView() {
    initFileUpload();
    initTitleEdit();
    initNotesEdit();
    initMediaActions();
    renderNotesPreview();
}

function initFileUpload() {
    const uploadArea = document.getElementById('upload-area');
    const fileInput = document.getElementById('file-input');
    
    if (!uploadArea || !fileInput) return;
    
    uploadArea.addEventListener('click', () => {
        fileInput.click();
    });
    
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });
    
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragover');
    });
    
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
        const files = e.dataTransfer.files;
        handleFileUpload(files);
    });
    
    fileInput.addEventListener('change', (e) => {
        const files = e.target.files;
        handleFileUpload(files);
    });
}

async function handleFileUpload(files) {
    const uploadProgress = document.getElementById('upload-progress');
    const progressFill = document.getElementById('progress-fill');
    const progressText = document.getElementById('progress-text');
    
    if (files.length === 0) return;
    
    uploadProgress.style.display = 'block';
    
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const formData = new FormData();
        formData.append('file', file);
        formData.append('date', window.dayDate);
        
        try {
            progressText.textContent = `Uploading ${file.name}... (${i + 1}/${files.length})`;
            progressFill.style.width = `${((i) / files.length) * 100}%`;
            
            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });
            
            const result = await response.json();
            
            if (result.success) {
                showNotification(`${file.name} uploaded successfully!`, 'success');
            } else {
                showNotification(`Failed to upload ${file.name}: ${result.error}`, 'error');
            }
        } catch (error) {
            showNotification(`Failed to upload ${file.name}`, 'error');
            console.error('Upload error:', error);
        }
    }
    
    progressFill.style.width = '100%';
    progressText.textContent = 'Upload complete!';
    
    setTimeout(() => {
        uploadProgress.style.display = 'none';
        location.reload(); // Refresh to show new media
    }, 1000);
}

function initTitleEdit() {
    const titleInput = document.getElementById('day-title');
    const saveButton = document.getElementById('save-title');
    
    if (!titleInput || !saveButton) return;
    
    saveButton.addEventListener('click', saveDayTitle);
    
    titleInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            saveDayTitle();
        }
    });
}

async function saveDayTitle() {
    const titleInput = document.getElementById('day-title');
    const title = titleInput.value.trim();
    
    try {
        const result = await apiRequest(`/api/day/${window.dayDate}/title`, {
            method: 'POST',
            body: JSON.stringify({ title })
        });
        
        if (result.success) {
            showNotification('Title saved successfully!', 'success');
        }
    } catch (error) {
        showNotification('Failed to save title', 'error');
        console.error('Error saving title:', error);
    }
}

function initNotesEdit() {
    const editButton = document.getElementById('edit-notes');
    const saveButton = document.getElementById('save-notes');
    const cancelButton = document.getElementById('cancel-notes');
    const textarea = document.getElementById('notes-textarea');
    
    if (editButton) {
        editButton.addEventListener('click', startEditingNotes);
    }
    
    if (saveButton) {
        saveButton.addEventListener('click', saveNotes);
    }
    
    if (cancelButton) {
        cancelButton.addEventListener('click', cancelEditingNotes);
    }
    
    // Add Ctrl+S keyboard shortcut
    if (textarea) {
        textarea.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 's') {
                e.preventDefault();
                if (isEditingNotes) {
                    saveNotes();
                }
            }
        });
    }
    
    // Initialize sidebar media click handlers
    initSidebarMedia();
}

function startEditingNotes() {
    const editor = document.getElementById('notes-editor');
    const preview = document.getElementById('notes-preview');
    const editButton = document.getElementById('edit-notes');
    const saveButton = document.getElementById('save-notes');
    const cancelButton = document.getElementById('cancel-notes');
    const textarea = document.getElementById('notes-textarea');
    
    isEditingNotes = true;
    originalNotes = textarea.value;
    
    editor.style.display = 'block';
    preview.style.display = 'none';
    editButton.style.display = 'none';
    saveButton.style.display = 'inline-block';
    cancelButton.style.display = 'inline-block';
    
    textarea.focus();
}

async function saveNotes() {
    const textarea = document.getElementById('notes-textarea');
    const notes = textarea.value;
    
    try {
        const result = await apiRequest(`/api/day/${window.dayDate}/notes`, {
            method: 'POST',
            body: JSON.stringify({ notes })
        });
        
        if (result.success) {
            showNotification('Notes saved successfully!', 'success');
            stopEditingNotes();
            renderNotesPreview();
        }
    } catch (error) {
        showNotification('Failed to save notes', 'error');
        console.error('Error saving notes:', error);
    }
}

function cancelEditingNotes() {
    const textarea = document.getElementById('notes-textarea');
    textarea.value = originalNotes;
    stopEditingNotes();
}

function stopEditingNotes() {
    const editor = document.getElementById('notes-editor');
    const preview = document.getElementById('notes-preview');
    const editButton = document.getElementById('edit-notes');
    const saveButton = document.getElementById('save-notes');
    const cancelButton = document.getElementById('cancel-notes');
    
    isEditingNotes = false;
    
    editor.style.display = 'none';
    preview.style.display = 'block';
    editButton.style.display = 'inline-block';
    saveButton.style.display = 'none';
    cancelButton.style.display = 'none';
}

function initSidebarMedia() {
    document.addEventListener('click', (e) => {
        if (e.target.closest('.sidebar-media-item')) {
            const mediaItem = e.target.closest('.sidebar-media-item');
            const filename = mediaItem.getAttribute('data-filename');
            insertMediaIntoNotes(filename);
        }
    });
}

function insertMediaIntoNotes(filename) {
    if (!isEditingNotes) return;
    
    const textarea = document.getElementById('notes-textarea');
    const cursorPos = textarea.selectionStart;
    
    // Determine if it's an image or video
    const isImage = /\.(png|jpg|jpeg|gif|bmp|webp)$/i.test(filename);
    const mediaUrl = `/uploads/${filename}`;
    
    let markdownText;
    if (isImage) {
        markdownText = `![Image](${mediaUrl})`;
    } else {
        markdownText = `[Video: ${filename}](${mediaUrl})`;
    }
    
    const before = textarea.value.substring(0, cursorPos);
    const after = textarea.value.substring(cursorPos);
    
    textarea.value = before + markdownText + after;
    textarea.selectionStart = textarea.selectionEnd = cursorPos + markdownText.length;
    textarea.focus();
}

async function renderNotesPreview() {
    const preview = document.getElementById('notes-preview');
    const textarea = document.getElementById('notes-textarea');
    
    if (!preview || !textarea) return;
    
    const notes = textarea.value;
    
    if (!notes.trim()) {
        preview.innerHTML = '<p style="color: var(--text-secondary); font-style: italic;">No notes yet. Click "Edit" to add some!</p>';
        return;
    }
    
    try {
        const response = await fetch(`/api/markdown?text=${encodeURIComponent(notes)}`);
        const result = await response.json();
        preview.innerHTML = result.html;
    } catch (error) {
        console.error('Error rendering markdown:', error);
        preview.innerHTML = '<p style="color: var(--danger-color);">Error rendering notes preview</p>';
    }
}

function initMediaActions() {
    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('set-representative')) {
            const filename = e.target.getAttribute('data-filename');
            setRepresentativeImage(filename);
        }
        
        if (e.target.classList.contains('add-to-notes')) {
            const filename = e.target.getAttribute('data-filename');
            if (!isEditingNotes) {
                startEditingNotes();
            }
            setTimeout(() => insertMediaIntoNotes(filename), 100);
        }
        
        if (e.target.classList.contains('delete-media')) {
            const filename = e.target.getAttribute('data-filename');
            if (confirm('Are you sure you want to delete this media file?')) {
                deleteMedia(filename);
            }
        }
    });
}

async function setRepresentativeImage(filename) {
    try {
        const result = await apiRequest(`/api/day/${window.dayDate}/representative`, {
            method: 'POST',
            body: JSON.stringify({ filename })
        });
        
        if (result.success) {
            showNotification('Representative image set!', 'success');
            
            // Update UI - remove active state from all star buttons
            document.querySelectorAll('.set-representative').forEach(btn => {
                btn.removeAttribute('data-active');
            });
            
            // Add active state to clicked button
            const clickedBtn = document.querySelector(`[data-filename="${filename}"].set-representative`);
            if (clickedBtn) {
                clickedBtn.setAttribute('data-active', 'true');
            }
        }
    } catch (error) {
        showNotification('Failed to set representative image', 'error');
        console.error('Error setting representative image:', error);
    }
}

async function deleteMedia(filename) {
    try {
        const response = await fetch(`/api/media/${filename}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Media deleted successfully!', 'success');
            // Remove the media item from the UI
            const mediaItem = document.querySelector(`[data-filename="${filename}"]`);
            if (mediaItem) {
                mediaItem.remove();
            }
        } else {
            throw new Error(result.error || 'Failed to delete media');
        }
    } catch (error) {
        showNotification('Failed to delete media', 'error');
        console.error('Error deleting media:', error);
    }
}

// Initialize day view when DOM is loaded
document.addEventListener('DOMContentLoaded', initDayView);

// Outing view functionality

let isEditingOutingNotes = false;
let originalOutingNotes = '';

function initOutingView() {
    initOutingNameEdit();
    initOutingNotesEdit();
    renderOutingNotesPreview();
    initOutingSidebarMedia();
}

function initOutingNameEdit() {
    const editButton = document.getElementById('edit-outing-name');
    const saveButton = document.getElementById('save-outing-name');
    const cancelButton = document.getElementById('cancel-outing-name');
    const nameDisplay = document.getElementById('outing-name-display');
    const nameEdit = document.getElementById('outing-name-edit');
    
    if (editButton) {
        editButton.addEventListener('click', () => {
            nameDisplay.style.display = 'none';
            nameEdit.style.display = 'inline-block';
            editButton.style.display = 'none';
            saveButton.style.display = 'inline-block';
            cancelButton.style.display = 'inline-block';
            nameEdit.focus();
        });
    }
    
    if (saveButton) {
        saveButton.addEventListener('click', saveOutingName);
    }
    
    if (cancelButton) {
        cancelButton.addEventListener('click', cancelOutingNameEdit);
    }
    
    if (nameEdit) {
        nameEdit.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                saveOutingName();
            } else if (e.key === 'Escape') {
                cancelOutingNameEdit();
            }
        });
    }
}

async function saveOutingName() {
    const nameEdit = document.getElementById('outing-name-edit');
    const nameDisplay = document.getElementById('outing-name-display');
    const newName = nameEdit.value.trim();
    
    if (!newName) {
        showNotification('Outing name cannot be empty', 'error');
        return;
    }
    
    try {
        const result = await apiRequest(`/api/outing/${window.outingId}`, {
            method: 'PUT',
            body: JSON.stringify({ name: newName })
        });
        
        if (result.success) {
            nameDisplay.textContent = newName;
            showNotification('Outing name updated successfully!', 'success');
            stopOutingNameEdit();
        }
    } catch (error) {
        showNotification('Failed to update outing name', 'error');
        console.error('Error updating outing name:', error);
    }
}

function cancelOutingNameEdit() {
    const nameEdit = document.getElementById('outing-name-edit');
    nameEdit.value = window.outingData.name;
    stopOutingNameEdit();
}

function stopOutingNameEdit() {
    const editButton = document.getElementById('edit-outing-name');
    const saveButton = document.getElementById('save-outing-name');
    const cancelButton = document.getElementById('cancel-outing-name');
    const nameDisplay = document.getElementById('outing-name-display');
    const nameEdit = document.getElementById('outing-name-edit');
    
    nameDisplay.style.display = 'inline';
    nameEdit.style.display = 'none';
    editButton.style.display = 'inline-block';
    saveButton.style.display = 'none';
    cancelButton.style.display = 'none';
}

function initOutingNotesEdit() {
    const editButton = document.getElementById('edit-outing-notes');
    const saveButton = document.getElementById('save-outing-notes');
    const cancelButton = document.getElementById('cancel-outing-notes');
    const textarea = document.getElementById('outing-notes-textarea');
    
    if (editButton) {
        editButton.addEventListener('click', startEditingOutingNotes);
    }
    
    if (saveButton) {
        saveButton.addEventListener('click', saveOutingNotes);
    }
    
    if (cancelButton) {
        cancelButton.addEventListener('click', cancelEditingOutingNotes);
    }
    
    // Add Ctrl+S keyboard shortcut
    if (textarea) {
        textarea.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 's') {
                e.preventDefault();
                if (isEditingOutingNotes) {
                    saveOutingNotes();
                }
            }
        });
    }
}

function startEditingOutingNotes() {
    const editor = document.getElementById('outing-notes-editor');
    const preview = document.getElementById('outing-notes-preview');
    const editButton = document.getElementById('edit-outing-notes');
    const saveButton = document.getElementById('save-outing-notes');
    const cancelButton = document.getElementById('cancel-outing-notes');
    const textarea = document.getElementById('outing-notes-textarea');
    
    isEditingOutingNotes = true;
    originalOutingNotes = textarea.value;
    
    editor.style.display = 'block';
    preview.style.display = 'none';
    editButton.style.display = 'none';
    saveButton.style.display = 'inline-block';
    cancelButton.style.display = 'inline-block';
    
    textarea.focus();
}

async function saveOutingNotes() {
    const textarea = document.getElementById('outing-notes-textarea');
    const notes = textarea.value;
    
    try {
        const result = await apiRequest(`/api/outing/${window.outingId}`, {
            method: 'PUT',
            body: JSON.stringify({ notes })
        });
        
        if (result.success) {
            showNotification('Outing notes saved successfully!', 'success');
            stopEditingOutingNotes();
            renderOutingNotesPreview();
        }
    } catch (error) {
        showNotification('Failed to save outing notes', 'error');
        console.error('Error saving outing notes:', error);
    }
}

function cancelEditingOutingNotes() {
    const textarea = document.getElementById('outing-notes-textarea');
    textarea.value = originalOutingNotes;
    stopEditingOutingNotes();
}

function stopEditingOutingNotes() {
    const editor = document.getElementById('outing-notes-editor');
    const preview = document.getElementById('outing-notes-preview');
    const editButton = document.getElementById('edit-outing-notes');
    const saveButton = document.getElementById('save-outing-notes');
    const cancelButton = document.getElementById('cancel-outing-notes');
    
    isEditingOutingNotes = false;
    
    editor.style.display = 'none';
    preview.style.display = 'block';
    editButton.style.display = 'inline-block';
    saveButton.style.display = 'none';
    cancelButton.style.display = 'none';
}

function initOutingSidebarMedia() {
    document.addEventListener('click', (e) => {
        if (e.target.closest('.sidebar-media-item') && 
            e.target.closest('#outing-notes-editor')) {
            const mediaItem = e.target.closest('.sidebar-media-item');
            const filename = mediaItem.getAttribute('data-filename');
            const date = mediaItem.getAttribute('data-date');
            insertMediaIntoOutingNotes(filename, date);
        }
    });
}

function insertMediaIntoOutingNotes(filename, date) {
    if (!isEditingOutingNotes) return;
    
    const textarea = document.getElementById('outing-notes-textarea');
    const cursorPos = textarea.selectionStart;
    
    // Determine if it's an image or video
    const isImage = /\.(png|jpg|jpeg|gif|bmp|webp)$/i.test(filename);
    const mediaUrl = `/uploads/${filename}`;
    
    let markdownText;
    if (isImage) {
        markdownText = `![Image from ${date}](${mediaUrl})`;
    } else {
        markdownText = `[Video from ${date}: ${filename}](${mediaUrl})`;
    }
    
    const before = textarea.value.substring(0, cursorPos);
    const after = textarea.value.substring(cursorPos);
    
    textarea.value = before + markdownText + after;
    textarea.selectionStart = textarea.selectionEnd = cursorPos + markdownText.length;
    textarea.focus();
}

async function renderOutingNotesPreview() {
    const preview = document.getElementById('outing-notes-preview');
    const textarea = document.getElementById('outing-notes-textarea');
    
    if (!preview || !textarea) return;
    
    const notes = textarea.value;
    
    if (!notes.trim()) {
        preview.innerHTML = '<p style="color: var(--text-secondary); font-style: italic;">No outing notes yet. Click "Edit" to add some!</p>';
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

// Initialize outing view when DOM is loaded
document.addEventListener('DOMContentLoaded', initOutingView);

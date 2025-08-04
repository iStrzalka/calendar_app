// Calendar view functionality

let currentDate = new Date();
let selectedDates = new Set();

function initCalendar() {
    renderCalendar();
    initCalendarControls();
    initOutingModal();
}

function initCalendarControls() {
    const prevButton = document.getElementById('prev-month');
    const nextButton = document.getElementById('next-month');
    
    if (prevButton) {
        prevButton.addEventListener('click', () => {
            currentDate.setMonth(currentDate.getMonth() - 1);
            renderCalendar();
        });
    }
    
    if (nextButton) {
        nextButton.addEventListener('click', () => {
            currentDate.setMonth(currentDate.getMonth() + 1);
            renderCalendar();
        });
    }
}

function renderCalendar() {
    const calendar = document.getElementById('calendar');
    const monthYearDisplay = document.getElementById('current-month-year');
    
    if (!calendar || !monthYearDisplay) return;
    
    // Update month/year display
    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    monthYearDisplay.textContent = `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    
    // Clear calendar
    calendar.innerHTML = '';
    
    // Add day headers
    const dayHeaders = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    dayHeaders.forEach(day => {
        const header = document.createElement('div');
        header.className = 'calendar-header-day';
        header.textContent = day;
        header.style.cssText = `
            background-color: var(--bg-secondary);
            padding: 0.5rem;
            text-align: center;
            font-weight: 600;
            font-size: 0.875rem;
            color: var(--text-secondary);
        `;
        calendar.appendChild(header);
    });
    
    // Get first day of month and number of days
    const firstDay = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const lastDay = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
    const startDate = new Date(firstDay);
    // Adjust for Monday start (0 = Sunday, 1 = Monday, etc.)
    const dayOffset = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;
    startDate.setDate(startDate.getDate() - dayOffset);
    
    // Generate calendar days
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    for (let i = 0; i < 42; i++) { // 6 weeks
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + i);
        
        const dayElement = createCalendarDay(date, today, firstDay, lastDay);
        calendar.appendChild(dayElement);
    }
}

function createCalendarDay(date, today, firstDay, lastDay) {
    const dayElement = document.createElement('div');
    dayElement.className = 'calendar-day';
    
    const dateStr = formatDateISO(date);
    const isCurrentMonth = date >= firstDay && date <= lastDay;
    const isToday = date.getTime() === today.getTime();
    
    if (!isCurrentMonth) {
        dayElement.classList.add('other-month');
    }
    
    if (isToday) {
        dayElement.classList.add('today');
    }
    
    // Day number
    const dayNumber = document.createElement('div');
    dayNumber.className = 'day-number';
    dayNumber.textContent = date.getDate();
    dayElement.appendChild(dayNumber);
    
    // Add day data if available
    const dayData = window.daysData && window.daysData[dateStr];
    if (dayData) {
        // Representative image
        if (dayData.representative_image) {
            const img = document.createElement('img');
            img.src = `/thumbnails/thumb_${dayData.representative_image}`;
            img.className = 'day-representative';
            img.alt = `Representative image for ${dateStr}`;
            dayElement.appendChild(img);
        }
        
        // Day title
        if (dayData.title) {
            const title = document.createElement('div');
            title.className = 'day-title';
            title.textContent = dayData.title;
            dayElement.appendChild(title);
        }
    }
    
    // Add outing stripes
    addOutingStripes(dayElement, dateStr);
    
    // Click handler
    dayElement.addEventListener('click', () => {
        if (isCurrentMonth) {
            window.location.href = `/day/${dateStr}`;
        }
    });
    
    return dayElement;
}

function addOutingStripes(dayElement, dateStr) {
    if (!window.outingsData) return;
    
    let stripeIndex = 0;
    
    Object.entries(window.outingsData).forEach(([outingId, outing]) => {
        if (outing.days && outing.days.includes(dateStr)) {
            const stripe = document.createElement('div');
            stripe.className = 'outing-stripe';
            
            // Truncate long names for better display
            const displayName = outing.name.length > 12 ? outing.name.substring(0, 12) + '...' : outing.name;
            stripe.textContent = displayName;
            stripe.title = `${outing.name} (${outing.start_date} - ${outing.end_date})`;
            
            // Position stripe based on index
            const top = 25 + (stripeIndex * 23);
            stripe.style.top = `${top}px`;
            
            // Add different colors for different outings (use consistent color per outing)
            const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];
            const colorIndex = Object.keys(window.outingsData).indexOf(outingId);
            stripe.style.backgroundColor = colors[colorIndex % colors.length];
            
            stripe.addEventListener('click', (e) => {
                e.stopPropagation();
                window.location.href = `/outing/${outingId}`;
            });
            
            dayElement.appendChild(stripe);
            stripeIndex++;
        }
    });
}

function initOutingModal() {
    const newOutingBtn = document.getElementById('new-outing-btn');
    const newOutingModal = document.getElementById('new-outing-modal');
    const newOutingForm = document.getElementById('new-outing-form');
    
    if (newOutingBtn) {
        newOutingBtn.addEventListener('click', () => {
            openModal('new-outing-modal');
        });
    }
    
    if (newOutingForm) {
        newOutingForm.addEventListener('submit', handleCreateOuting);
    }
}

async function handleCreateOuting(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const data = {
        name: formData.get('name'),
        start_date: formData.get('start_date'),
        end_date: formData.get('end_date')
    };
    
    if (!data.name || !data.start_date || !data.end_date) {
        showNotification('Please fill in all fields', 'error');
        return;
    }
    
    if (new Date(data.end_date) < new Date(data.start_date)) {
        showNotification('End date must be after start date', 'error');
        return;
    }
    
    try {
        const result = await apiRequest('/api/outings', {
            method: 'POST',
            body: JSON.stringify(data)
        });
        
        if (result.success) {
            showNotification('Outing created successfully!', 'success');
            closeModal(document.getElementById('new-outing-modal'));
            e.target.reset();
            location.reload(); // Refresh to show new outing
        }
    } catch (error) {
        showNotification('Failed to create outing', 'error');
        console.error('Error creating outing:', error);
    }
}

function formatDateISO(date) {
    return date.toISOString().split('T')[0];
}

// Initialize calendar when DOM is loaded
document.addEventListener('DOMContentLoaded', initCalendar);

// Multi-Step Travel Search Form
// Handles step navigation, validation, data persistence, and query string building

// Form state management
const formState = {
    currentStep: 1,
    totalSteps: 5,
    data: {
        destination: '',
        package: '',
        datefrom: '',
        dateto: '',
        rooms: 1,
        adults: 1,
        children: 0,
        budget: ''
    }
};

// Target results URL (can be changed in README)
const RESULTS_URL = 'https://psd2ui.com/wemusttravel-wp/explore-hotels/';

// DOM Elements
const form = document.getElementById('travelForm');
const selectedTagsContainer = document.getElementById('selectedTags');
const backBtn = document.getElementById('backBtn');
const nextBtn = document.getElementById('nextBtn');
const searchBtn = document.getElementById('searchBtn');
const destinationInput = document.getElementById('destination');
const destinationSuggestions = document.getElementById('destinationSuggestions');
const packageSearchInput = document.getElementById('packageSearch');
const budgetSearchInput = document.getElementById('budgetSearch');
const calendarDays = document.getElementById('calendarDays');
const calendarMonthYear = document.getElementById('calendarMonthYear');
const prevMonthBtn = document.getElementById('prevMonth');
const nextMonthBtn = document.getElementById('nextMonth');

// Destination list for searchable dropdown
const DESTINATIONS = [
    'Bali',
    'Paris',
    'Maldives',
    'Kerala',
    'Bangkok',
    'Singapore',
    'Dubai',
    'London',
    'New York',
    'Sydney'
];

// Calendar state
let currentCalendarDate = new Date(2025, 8, 1); // September 2025
let selectedStartDate = null;
let selectedEndDate = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initializeEventListeners();
    initializeNumberControls();
    updateStepDisplay();
    renderCalendar();
    updateSelectedTags();
    loadFormData();
});

// Initialize all event listeners
function initializeEventListeners() {
    // Navigation buttons
    backBtn.addEventListener('click', goToPreviousStep);
    nextBtn.addEventListener('click', goToNextStep);
    searchBtn.addEventListener('click', handleSearch);

    // Destination input + suggestions
    destinationInput.addEventListener('input', handleDestinationInput);
    destinationInput.addEventListener('blur', validateDestination);
    destinationInput.addEventListener('keydown', handleDestinationKeyDown);
    renderDestinationSuggestions('');

    // Package buttons
    document.querySelectorAll('.package-btn').forEach(btn => {
        btn.addEventListener('click', () => selectPackage(btn.dataset.value));
    });

    // Package search filtering
    if (packageSearchInput) {
        packageSearchInput.addEventListener('input', handlePackageSearchInput);
    }

    // Calendar navigation
    prevMonthBtn.addEventListener('click', () => navigateCalendar(-1));
    nextMonthBtn.addEventListener('click', () => navigateCalendar(1));

    // Date inputs
    document.getElementById('datefrom').addEventListener('change', handleDateFromChange);
    document.getElementById('dateto').addEventListener('change', handleDateToChange);

    // Passenger number controls
    document.querySelectorAll('.number-btn').forEach(btn => {
        btn.addEventListener('click', () => adjustNumber(btn.dataset.field, btn.classList.contains('plus')));
    });

    // Budget buttons
    document.querySelectorAll('.budget-btn').forEach(btn => {
        btn.addEventListener('click', () => selectBudget(btn.dataset.value));
    });

    // Budget search filtering
    if (budgetSearchInput) {
        budgetSearchInput.addEventListener('input', handleBudgetSearchInput);
    }

    // Form submission prevention
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        handleSearch();
    });
}

// Step Navigation
function goToNextStep() {
    if (validateCurrentStep()) {
        if (formState.currentStep < formState.totalSteps) {
            formState.currentStep++;
            updateStepDisplay();
            updateSelectedTags();
        }
    }
}

function goToPreviousStep() {
    if (formState.currentStep > 1) {
        formState.currentStep--;
        updateStepDisplay();
        updateSelectedTags();
    }
}

function updateStepDisplay() {
    // Update progress bar
    document.querySelectorAll('.step-item').forEach((item) => {
        const stepNum = parseInt(item.dataset.step);
        item.classList.remove('active', 'completed');
        
        if (stepNum < formState.currentStep) {
            item.classList.add('completed');
        } else if (stepNum === formState.currentStep) {
            item.classList.add('active');
        }
    });

    // Update step lines
    document.querySelectorAll('.step-line').forEach((line, index) => {
        // Step lines connect step N to step N+1, so line at index connects step (index+1) to step (index+2)
        const connectsToStep = index + 2;
        if (connectsToStep <= formState.currentStep) {
            line.style.background = 'var(--step-active)';
        } else {
            line.style.background = 'var(--border-gray)';
        }
    });

    // Show/hide step content
    document.querySelectorAll('.step-content').forEach((content, index) => {
        content.classList.toggle('active', index + 1 === formState.currentStep);
    });

    // Update navigation buttons
    backBtn.style.display = formState.currentStep > 1 ? 'flex' : 'none';
    
    if (formState.currentStep === formState.totalSteps) {
        nextBtn.style.display = 'none';
        searchBtn.style.display = 'flex';
    } else {
        nextBtn.style.display = 'flex';
        searchBtn.style.display = 'none';
    }

    // Update progress bar ARIA
    const progressContainer = document.querySelector('.progress-container');
    if (progressContainer) {
        progressContainer.setAttribute('aria-valuenow', formState.currentStep);
    }
}

// Destination handling with live filtering
function handleDestinationInput(e) {
    const value = e.target.value.trim();
    formState.data.destination = value;
    saveFormData();
    updateSelectedTags();
    clearError('destinationError');
    renderDestinationSuggestions(value);
}

function handleDestinationKeyDown(e) {
    if (e.key === 'ArrowDown') {
        const first = destinationSuggestions.querySelector('.suggestion-item');
        if (first) {
            e.preventDefault();
            first.focus();
        }
    }
}

function renderDestinationSuggestions(query) {
    const q = (query || '').toLowerCase();
    destinationSuggestions.innerHTML = '';

    const matched = DESTINATIONS.filter(dest =>
        dest.toLowerCase().includes(q)
    );

    if (!matched.length) {
        const noDiv = document.createElement('div');
        noDiv.className = 'no-results';
        noDiv.textContent = 'No destinations found';
        destinationSuggestions.appendChild(noDiv);
        return;
    }

    matched.forEach((dest, index) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'suggestion-item';
        btn.dataset.value = dest;
        btn.textContent = dest;

        btn.addEventListener('click', () => selectDestination(dest));

        btn.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                const next = btn.nextElementSibling;
                if (next && next.classList.contains('suggestion-item')) {
                    next.focus();
                }
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                const prev = btn.previousElementSibling;
                if (prev && prev.classList.contains('suggestion-item')) {
                    prev.focus();
                } else {
                    destinationInput.focus();
                }
            } else if (e.key === 'Enter') {
                e.preventDefault();
                selectDestination(dest);
            }
        });

        destinationSuggestions.appendChild(btn);
    });
}

function selectDestination(value) {
    formState.data.destination = value;
    destinationInput.value = value;
    saveFormData();
    updateSelectedTags();
    clearError('destinationError');
}

// Package search filtering
function handlePackageSearchInput(e) {
    const query = e.target.value.toLowerCase();
    const buttons = document.querySelectorAll('.package-btn');
    let anyVisible = false;

    buttons.forEach(btn => {
        const text = btn.textContent.trim().toLowerCase();
        const match = !query || text.includes(query);
        btn.style.display = match ? 'flex' : 'none';
        if (match) anyVisible = true;
    });

    // Optionally we could show a \"no results\" message if needed
    // Current design keeps it simple and just hides all when no match
}

// Budget search filtering
function handleBudgetSearchInput(e) {
    const query = e.target.value.toLowerCase();
    const buttons = document.querySelectorAll('.budget-btn');

    buttons.forEach(btn => {
        const text = btn.textContent.replace(/[,₹]/g, '').trim().toLowerCase();
        const match = !query || text.includes(query);
        btn.style.display = match ? 'flex' : 'none';
    });
}

// Package selection
function selectPackage(value) {
    const buttons = document.querySelectorAll('.package-btn');
    buttons.forEach(btn => {
        const isSelected = btn.dataset.value === value;
        btn.setAttribute('aria-pressed', isSelected);
        
        if (isSelected && formState.data.package === value) {
            // Deselect if clicking the same button
            formState.data.package = '';
            btn.setAttribute('aria-pressed', 'false');
        } else if (isSelected) {
            formState.data.package = value;
            btn.setAttribute('aria-pressed', 'true');
        } else {
            btn.setAttribute('aria-pressed', 'false');
        }
    });
    saveFormData();
    updateSelectedTags();
    clearError('packageError');
}

// Calendar functionality
function renderCalendar() {
    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();
    
    calendarMonthYear.textContent = currentCalendarDate.toLocaleDateString('en-US', { 
        month: 'long', 
        year: 'numeric' 
    });

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    calendarDays.innerHTML = '';

    // Previous month days
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
        const day = prevMonthLastDay - i;
        const date = new Date(year, month - 1, day);
        createCalendarDay(date, true);
    }

    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        createCalendarDay(date, false);
    }

    // Next month days (fill remaining cells)
    const totalCells = calendarDays.children.length;
    const remainingCells = 42 - totalCells; // 6 rows * 7 days
    for (let day = 1; day <= remainingCells && day <= 14; day++) {
        const date = new Date(year, month + 1, day);
        createCalendarDay(date, true);
    }
}

function createCalendarDay(date, isOtherMonth) {
    const dayElement = document.createElement('div');
    dayElement.className = 'calendar-day';
    dayElement.textContent = date.getDate();
    
    if (isOtherMonth) {
        dayElement.classList.add('other-month');
    }

    // Check if today
    const today = new Date();
    if (date.toDateString() === today.toDateString()) {
        dayElement.classList.add('today');
    }

    // Check if selected
    const dateStr = formatDateForInput(date);
    const isStartDate = selectedStartDate && dateStr === selectedStartDate;
    const isEndDate = selectedEndDate && dateStr === selectedEndDate;
    
    if (isStartDate || isEndDate) {
        dayElement.classList.add('selected');
    }
    
    // Highlight date range
    if (selectedStartDate && selectedEndDate) {
        const currentDateStr = formatDateForInput(date);
        if (currentDateStr > selectedStartDate && currentDateStr < selectedEndDate) {
            dayElement.classList.add('in-range');
        }
    }

    dayElement.addEventListener('click', () => selectCalendarDate(date));
    calendarDays.appendChild(dayElement);
}

function selectCalendarDate(date) {
    const dateStr = formatDateForInput(date);
    
    if (!selectedStartDate || (selectedStartDate && selectedEndDate)) {
        // Start new selection
        selectedStartDate = dateStr;
        selectedEndDate = null;
        formState.data.datefrom = dateStr;
        formState.data.dateto = '';
        document.getElementById('datefrom').value = dateStr;
        document.getElementById('dateto').value = '';
    } else if (dateStr < selectedStartDate) {
        // Selected date is before start date, make it the new start
        selectedEndDate = selectedStartDate;
        selectedStartDate = dateStr;
        formState.data.datefrom = dateStr;
        formState.data.dateto = selectedEndDate;
        document.getElementById('datefrom').value = dateStr;
        document.getElementById('dateto').value = selectedEndDate;
    } else {
        // Set end date
        selectedEndDate = dateStr;
        formState.data.dateto = dateStr;
        document.getElementById('dateto').value = dateStr;
    }

    saveFormData();
    updateSelectedTags();
    renderCalendar();
    clearError('datesError');
}

function formatDateForInput(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function navigateCalendar(direction) {
    currentCalendarDate.setMonth(currentCalendarDate.getMonth() + direction);
    renderCalendar();
}

function handleDateFromChange(e) {
    formState.data.datefrom = e.target.value;
    selectedStartDate = e.target.value;
    if (e.target.value && formState.data.dateto && e.target.value > formState.data.dateto) {
        formState.data.dateto = '';
        selectedEndDate = null;
        document.getElementById('dateto').value = '';
    }
    saveFormData();
    updateSelectedTags();
    renderCalendar();
    clearError('datesError');
}

function handleDateToChange(e) {
    formState.data.dateto = e.target.value;
    selectedEndDate = e.target.value;
    saveFormData();
    updateSelectedTags();
    renderCalendar();
    clearError('datesError');
}

// Initialize number control button states
function initializeNumberControls() {
    ['rooms', 'adults', 'children'].forEach(field => {
        const input = document.getElementById(field);
        if (input) {
            const value = parseInt(input.value) || 0;
            const min = parseInt(input.min) || 0;
            const max = parseInt(input.max) || 100;
            const controls = input.closest('.number-control');
            if (controls) {
                const minusBtn = controls.querySelector('.minus');
                const plusBtn = controls.querySelector('.plus');
                if (minusBtn) minusBtn.disabled = value <= min;
                if (plusBtn) plusBtn.disabled = value >= max;
            }
        }
    });
}

// Passenger number controls
function adjustNumber(field, isIncrease) {
    const input = document.getElementById(field);
    let value = parseInt(input.value) || 0;
    const min = parseInt(input.min) || 0;
    const max = parseInt(input.max) || 100;

    if (isIncrease && value < max) {
        value++;
    } else if (!isIncrease && value > min) {
        value--;
    }

    input.value = value;
    formState.data[field] = value;
    
    // Update button states
    const controls = input.closest('.number-control');
    const minusBtn = controls.querySelector('.minus');
    const plusBtn = controls.querySelector('.plus');
    minusBtn.disabled = value <= min;
    plusBtn.disabled = value >= max;

    saveFormData();
    updateSelectedTags();
    clearError('passengersError');
}

// Budget selection
function selectBudget(value) {
    const buttons = document.querySelectorAll('.budget-btn');
    buttons.forEach(btn => {
        const isSelected = btn.dataset.value === value;
        btn.setAttribute('aria-pressed', isSelected);
        
        if (isSelected && formState.data.budget === value) {
            // Deselect if clicking the same button
            formState.data.budget = '';
            btn.setAttribute('aria-pressed', 'false');
        } else if (isSelected) {
            formState.data.budget = value;
            btn.setAttribute('aria-pressed', 'true');
        } else {
            btn.setAttribute('aria-pressed', 'false');
        }
    });
    saveFormData();
    updateSelectedTags();
    clearError('budgetError');
}

// Validation
function validateCurrentStep() {
    switch (formState.currentStep) {
        case 1:
            return validateDestination();
        case 2:
            return validatePackage();
        case 3:
            return validateDates();
        case 4:
            return validatePassengers();
        case 5:
            return validateBudget();
        default:
            return true;
    }
}

function validateDestination() {
    const value = formState.data.destination.trim();
    if (!value) {
        showError('destinationError', 'Please select a destination');
        destinationInput.classList.add('error');
        destinationInput.setAttribute('aria-invalid', 'true');
        return false;
    }
    clearError('destinationError');
    destinationInput.classList.remove('error');
    destinationInput.setAttribute('aria-invalid', 'false');
    return true;
}

function validatePackage() {
    // Package is optional, so always return true
    return true;
}

function validateDates() {
    const datefrom = formState.data.datefrom;
    const dateto = formState.data.dateto;

    if (!datefrom) {
        showError('datesError', 'Please select a start date');
        document.getElementById('datefrom').classList.add('error');
        document.getElementById('datefrom').setAttribute('aria-invalid', 'true');
        return false;
    }

    if (!dateto) {
        showError('datesError', 'Please select an end date');
        document.getElementById('dateto').classList.add('error');
        document.getElementById('dateto').setAttribute('aria-invalid', 'true');
        return false;
    }

    if (datefrom > dateto) {
        showError('datesError', 'End date must be after start date');
        document.getElementById('datefrom').classList.add('error');
        document.getElementById('dateto').classList.add('error');
        document.getElementById('datefrom').setAttribute('aria-invalid', 'true');
        document.getElementById('dateto').setAttribute('aria-invalid', 'true');
        return false;
    }

    clearError('datesError');
    document.getElementById('datefrom').classList.remove('error');
    document.getElementById('dateto').classList.remove('error');
    document.getElementById('datefrom').setAttribute('aria-invalid', 'false');
    document.getElementById('dateto').setAttribute('aria-invalid', 'false');
    return true;
}

function validatePassengers() {
    const rooms = parseInt(formState.data.rooms) || 0;
    const adults = parseInt(formState.data.adults) || 0;
    const children = parseInt(formState.data.children) || 0;

    if (rooms < 1 || rooms > 10) {
        showError('passengersError', 'Rooms must be between 1 and 10');
        return false;
    }

    if (adults < 1 || adults > 20) {
        showError('passengersError', 'Adults must be between 1 and 20');
        return false;
    }

    if (children < 0 || children > 10) {
        showError('passengersError', 'Children must be between 0 and 10');
        return false;
    }

    clearError('passengersError');
    return true;
}

function validateBudget() {
    // Budget is optional, but if selected, validate it's a positive number
    if (formState.data.budget && (isNaN(formState.data.budget) || parseFloat(formState.data.budget) <= 0)) {
        showError('budgetError', 'Please select a valid budget');
        return false;
    }
    clearError('budgetError');
    return true;
}

function showError(errorId, message) {
    const errorElement = document.getElementById(errorId);
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.classList.add('show');
    }
}

function clearError(errorId) {
    const errorElement = document.getElementById(errorId);
    if (errorElement) {
        errorElement.textContent = '';
        errorElement.classList.remove('show');
    }
}

// Selected Tags Display
function updateSelectedTags() {
    selectedTagsContainer.innerHTML = '';

    if (formState.data.destination) {
        createTag('destination', formState.data.destination);
    }

    if (formState.data.package) {
        createTag('package', formState.data.package);
    }

    if (formState.data.datefrom && formState.data.dateto) {
        const fromDate = formatDateForDisplay(formState.data.datefrom);
        const toDate = formatDateForDisplay(formState.data.dateto);
        createTag('dates', `${fromDate} - ${toDate}`);
    }

    if (formState.currentStep >= 4) {
        const rooms = formState.data.rooms || 1;
        const adults = formState.data.adults || 1;
        const children = formState.data.children || 0;
        createTag('passengers', `Rooms: ${rooms}, Adults: ${adults}, Child: ${children}`);
    }
}

function createTag(type, value) {
    const tag = document.createElement('div');
    tag.className = 'tag';
    tag.innerHTML = `
        <span>${value}</span>
        <button type="button" class="tag-remove" data-tag-type="${type}" aria-label="Remove ${value}">×</button>
    `;
    
    tag.querySelector('.tag-remove').addEventListener('click', () => removeTag(type));
    selectedTagsContainer.appendChild(tag);
}

function removeTag(type) {
    switch (type) {
        case 'destination':
            formState.data.destination = '';
            destinationInput.value = '';
            // Reset destination suggestions to default full list
            renderDestinationSuggestions('');
            break;
        case 'package':
            formState.data.package = '';
            document.querySelectorAll('.package-btn').forEach(btn => {
                btn.setAttribute('aria-pressed', 'false');
            });
            break;
        case 'dates':
            formState.data.datefrom = '';
            formState.data.dateto = '';
            selectedStartDate = null;
            selectedEndDate = null;
            document.getElementById('datefrom').value = '';
            document.getElementById('dateto').value = '';
            renderCalendar();
            break;
        case 'passengers':
            formState.data.rooms = 1;
            formState.data.adults = 1;
            formState.data.children = 0;
            document.getElementById('rooms').value = 1;
            document.getElementById('adults').value = 1;
            document.getElementById('children').value = 0;
            break;
    }
    saveFormData();
    updateSelectedTags();
}

function formatDateForDisplay(dateStr) {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Data Persistence (localStorage)
function saveFormData() {
    localStorage.setItem('travelFormData', JSON.stringify(formState.data));
}

function loadFormData() {
    const saved = localStorage.getItem('travelFormData');
    if (saved) {
        try {
            const data = JSON.parse(saved);
            Object.assign(formState.data, data);
            
            // Restore form fields
            if (data.destination) {
                destinationInput.value = data.destination;
            }
            if (data.package) {
                document.querySelectorAll('.package-btn').forEach(btn => {
                    if (btn.dataset.value === data.package) {
                        btn.setAttribute('aria-pressed', 'true');
                    }
                });
            }
            if (data.datefrom) {
                document.getElementById('datefrom').value = data.datefrom;
                selectedStartDate = data.datefrom;
            }
            if (data.dateto) {
                document.getElementById('dateto').value = data.dateto;
                selectedEndDate = data.dateto;
            }
            if (data.rooms) {
                document.getElementById('rooms').value = data.rooms;
            }
            if (data.adults) {
                document.getElementById('adults').value = data.adults;
            }
            if (data.children) {
                document.getElementById('children').value = data.children;
            }
            if (data.budget) {
                document.querySelectorAll('.budget-btn').forEach(btn => {
                    if (btn.dataset.value === data.budget) {
                        btn.setAttribute('aria-pressed', 'true');
                    }
                });
            }
            
            renderCalendar();
            updateSelectedTags();
            renderDestinationSuggestions(formState.data.destination || '');
            initializeNumberControls();
        } catch (e) {
            console.error('Error loading form data:', e);
        }
    }
}

// Build Query String and Navigate
function handleSearch() {
    if (!validateCurrentStep()) {
        return;
    }

    // Build query parameters
    const params = new URLSearchParams();

    // Required fields
    if (formState.data.destination) {
        params.append('destination', encodeURIComponent(formState.data.destination));
    }

    // Optional package
    if (formState.data.package) {
        params.append('package', encodeURIComponent(formState.data.package));
    }

    // Dates (format: YYYYMMDD)
    if (formState.data.datefrom) {
        const dateFrom = formatDateForQuery(formState.data.datefrom);
        params.append('datefrom', dateFrom);
    }

    if (formState.data.dateto) {
        const dateTo = formatDateForQuery(formState.data.dateto);
        params.append('dateto', dateTo);
    }

    // Passenger details
    params.append('rooms', formState.data.rooms || 1);
    params.append('adults', formState.data.adults || 1);
    params.append('children', formState.data.children || 0);

    // Budget (numeric, no commas)
    if (formState.data.budget) {
        const budgetValue = formState.data.budget.toString().replace(/,/g, '');
        params.append('budget', budgetValue);
    }

    // Navigate to results page
    const queryString = params.toString();
    const finalUrl = RESULTS_URL + (queryString ? '?' + queryString : '');
    
    // Client-side redirect
    window.location.href = finalUrl;
}

// Format date as YYYYMMDD for query string
function formatDateForQuery(dateStr) {
    // dateStr is in format YYYY-MM-DD
    return dateStr.replace(/-/g, '');
}


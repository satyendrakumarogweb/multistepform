# Multi-Step Travel Search Form

A responsive, accessible multi-step form for collecting travel search parameters. The form guides users through five steps (Destination, Package, Dates/Days, Passengers, Budget) and redirects to a results page with all inputs as URL query parameters.

## Features

- **5-Step Wizard**: Destination → Package → Dates/Days → Passengers → Budget
- **Visual Progress Indicator**: Shows current step and completed steps
- **Data Persistence**: Form values are saved in localStorage and persist when navigating between steps
- **Validation**: Required fields validated before proceeding; date range validation included
- **Selected Tags Display**: Shows current selections at the top with ability to remove
- **Calendar Date Picker**: Interactive calendar for selecting travel dates
- **Responsive Design**: Works on desktop and mobile devices
- **Accessibility**: Semantic HTML, ARIA attributes, keyboard navigation support

## Files

- `index.html` - Main HTML structure
- `styles.css` - All styling (matches screenshot design)
- `script.js` - Form logic, validation, and navigation
- `README.md` - This file

## How to Test

1. **Open the form**: Open `index.html` in a modern web browser (Chrome, Firefox, Safari, or Edge)

2. **Navigate through steps**:
   - Step 1: Enter or select a destination (e.g., "Maldives")
   - Step 2: Select a package type (optional, e.g., "Honeymoon")
   - Step 3: Select travel dates using the calendar or date inputs
   - Step 4: Adjust number of rooms, adults, and children
   - Step 5: Select a budget range (optional)

3. **Test validation**:
   - Try proceeding without filling required fields
   - Try selecting an end date before the start date
   - Verify error messages appear

4. **Test data persistence**:
   - Fill in some fields, navigate to next step, then go back
   - Verify your entered values are still there

5. **Test final submission**:
   - Complete all steps and click "Search"
   - Verify the browser navigates to the results URL with query parameters
   - Check that the URL format matches: `?destination=...&datefrom=YYYYMMDD&dateto=YYYYMMDD&rooms=...&adults=...&children=...&budget=...`

## Changing the Target Results URL

To change where the form redirects after submission, edit `script.js` and modify the `RESULTS_URL` constant at the top of the file:

```javascript
const RESULTS_URL = 'https://psd2ui.com/wemusttravel-wp/explore-hotels/';
```

Change this to your desired results page URL. The query parameters will be automatically appended.

## Query Parameter Format

- `destination` - Text (required, URL-encoded)
- `package` - Text (optional, URL-encoded, omitted if empty)
- `datefrom` - Date in YYYYMMDD format (required, e.g., 20250927)
- `dateto` - Date in YYYYMMDD format (required, e.g., 20250930)
- `rooms` - Integer 1-10 (default: 1)
- `adults` - Integer 1-20 (default: 1)
- `children` - Integer 0-10 (default: 0)
- `budget` - Numeric value without commas (optional, omitted if empty, e.g., 60000)

## Browser Support

Tested and works on:
- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Notes

- Form data is stored in browser localStorage for persistence
- All optional fields are omitted from the query string if left empty
- Date validation ensures end date is after start date
- The calendar view is synchronized with the date inputs


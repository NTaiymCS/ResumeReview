# CareerMatch — Resume + Job Analyzer

CareerMatch compares a Word resume with a job posting and gives a clearer view of what lines up and what may be missing.

## What it does

- Accepts DOCX resume files
- Reads resume text in the browser with Mammoth.js
- Breaks a pasted job description into individual requirements
- Checks the resume for evidence related to each requirement
- Shows a match summary and areas worth reviewing
- Saves application details and follow-up dates in browser storage

The follow-up tracker calculates and displays a date. It does not send an email or create a background reminder.

## Run it locally

Open `index.html` in a modern browser. Keep `index.html`, `styles.css`, and `script.js` together.

The page loads its document-parsing library in the browser, so an internet connection may be needed for that library.

## Notes

Application details are stored in the browser's local storage. They are not synced between browsers or devices.
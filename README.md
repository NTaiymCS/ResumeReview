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

## How to read the score

Paste the qualifications with their original headings and line breaks. Open **Review requirements and adjust priorities** below the score to correct a priority or ignore an irrelevant item. Changes apply to the current comparison. Editing the posting or replacing the resume clears it.

A required item is worth three points and a preferred item is worth one. A direct match earns full credit, a partial match earns half and a missing item earns zero. Items that need manual verification and items you ignore are excluded. With no scorable items, the page shows a dash.

For example, if a role requires Java or Python and prefers Docker, a resume listing only Python scores 75%. Open the details to compare the posting with the resume excerpts before editing your resume.

This is a rule-based wording comparison. It can miss unfamiliar terms, interpret complex lists incorrectly or credit a skill that appears only in coursework. Check dates, eligibility and actual depth of experience yourself. The percentage cannot predict an interview.

The extracted resume text stays in local storage across page reloads. Use Delete Resume on shared devices. Application records are stored separately.

## Tests

Run `node --test analysis.test.js` with Node.js 22 or later. The tests use synthetic text and a simulated page. They do not cover Word file extraction or browser layout.

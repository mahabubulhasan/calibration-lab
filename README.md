# Calibration Lab

A responsive, browser-based 40-question calibration quiz inspired by *The Scout Mindset*.

## Run
Serve the `docs` folder with any static web server, for example `python -m http.server 8000`, then open `http://localhost:8000`. No build tools or backend required. Chart.js, jsPDF and html2canvas are loaded from jsDelivr; Google Fonts are optional. Internet access is needed for these libraries and hosted fonts. PDF generation happens in the browser; the styled page is exported as an image, so its text is not selectable.

The quiz asks for a six-digit code based on the visitor's local date and the UTC hour. Multiply `YYMMDD` by 40, take the first four digits (pad shorter products with leading zeroes), and insert the two-digit UTC hour between the second and third digits. For example, local date `261222` at 15:00 UTC gives `101544`. To see the current code, open `pin.html` on the same server. Once unlocked, access lasts for the browser tab session, even when the hour changes, and requires session storage.

This is a convenience gate, not security: the code calculation and question files are public. Use server-side access control to protect the questions.

## Included
- Four rounds, 40 questions, True/False and two-choice answers
- Select between general knowledge and AI, machine learning, agents, and agent security
- Confidence levels 55%, 65%, 75%, 85%, 95%
- A 20-minute countdown starts with the first answer or confidence selection. At zero, you can continue answering; retaking or switching sets resets it. Refreshing the page resets the quiz.
- Progress tracking and completion validation
- Score, time taken to complete all questions, confidence-level accuracy table and calibration chart, with PDF download

## Customization
Edit the answer key and question wording in `docs/questions.json` or `docs/questions-ai.json`. The `correct` field is the zero-based index of the correct option. To add another set, create a JSON file using the same format and add its label, file name, and round ranges to `QUESTION_SETS` in `docs/app.js`. Each question ID must be unique within its set and included in exactly one round.

Answer-key notes: conventional/traditional dating is used for Sun Tzu; flamingo coloration is treated as true in the simplified dietary-carotenoid sense; population comparisons refer to 2019.

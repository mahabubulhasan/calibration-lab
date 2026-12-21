# Calibration Lab

A responsive, browser-based 40-question calibration quiz inspired by *The Scout Mindset*.

## Run
Serve the `docs` folder with any static web server, for example `python -m http.server 8000`, then open `http://localhost:8000`. No build tools or backend required. Chart.js is loaded from jsDelivr; Google Fonts are optional. Internet access is needed for the chart library and hosted fonts.

The quiz asks for a six-digit code based on the visitor's local date: multiply `YYMMDD` by 40 and use the first six digits (for example, `261222` gives `104488`). If the product has fewer than six digits, pad it with leading zeroes. Access lasts for the browser tab session and requires session storage.

This is a convenience gate, not security: the code calculation and question files are public. Use server-side access control to protect the questions.

## Included
- Four rounds, 40 questions, True/False and two-choice answers
- Select between general knowledge and AI, machine learning, agents, and agent security
- Confidence levels 55%, 65%, 75%, 85%, 95%
- Progress tracking and completion validation
- Score, confidence-level accuracy table, calibration chart, answer explanations

## Customization
Edit the answer key and question wording in `docs/questions.json` or `docs/questions-ai.json`. The `correct` field is the zero-based index of the correct option. To add another set, create a JSON file using the same format and add its label, file name, and round ranges to `QUESTION_SETS` in `docs/app.js`. Each question ID must be unique within its set and included in exactly one round.

Answer-key notes: conventional/traditional dating is used for Sun Tzu; flamingo coloration is treated as true in the simplified dietary-carotenoid sense; population comparisons refer to 2019.

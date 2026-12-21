# Calibration Lab

A responsive, browser-based 40-question calibration quiz inspired by *The Scout Mindset*.

## Run
Serve the `docs` folder with any static web server, for example `python -m http.server 8000`, then open `http://localhost:8000`. No build tools or backend required. Chart.js is loaded from jsDelivr; Google Fonts are optional. Internet access is needed for the chart library and hosted fonts.

## Included
- Four rounds, 40 questions, True/False and two-choice answers
- Confidence levels 55%, 65%, 75%, 85%, 95%
- Progress tracking and completion validation
- Score, confidence-level accuracy table, calibration chart, answer explanations

## Customization
Edit the answer key and question wording in `docs/questions.json`. The `correct` field is the zero-based index of the correct option.

Answer-key notes: conventional/traditional dating is used for Sun Tzu; flamingo coloration is treated as true in the simplified dietary-carotenoid sense; population comparisons refer to 2019.

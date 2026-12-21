const CONFIDENCE_LEVELS = [55, 65, 75, 85, 95];
const ACCESS_SESSION_KEY = "calibration-lab-access";
const QUIZ_DURATION_MS = 20 * 60 * 1000;

const QUESTION_SETS = {
  general: {
    label: "General knowledge",
    file: "questions.json",
    rounds: [
      { title: "Animal facts", start: 1, end: 10, prompt: "True or false?" },
      { title: "Who was born first?", start: 11, end: 20, prompt: "Choose the earlier-born person." },
      { title: "Which country had more people in 2019?", start: 21, end: 30, prompt: "Choose the country with the larger population." },
      { title: "Science facts", start: 31, end: 40, prompt: "True or false?" },
    ],
  },
  ai: {
    label: "AI, ML and Agents",
    file: "questions-ai.json",
    rounds: [
      { title: "Artificial intelligence", start: 1, end: 10, prompt: "True or false?" },
      { title: "Machine learning", start: 11, end: 20, prompt: "True or false?" },
      { title: "AI agents", start: 21, end: 30, prompt: "True or false?" },
      { title: "Agent security", start: 31, end: 40, prompt: "True or false?" },
    ],
  },
};

const answers = {};
let questions = [];
let selectedSet = "general";
let chart;
let timerDeadline;
let timerInterval;
let completionTimeMs;

const elements = {
  set: document.querySelector("#question-set"),
  questions: document.querySelector("#questions"),
  progress: document.querySelector("#progress"),
  bar: document.querySelector("#bar"),
  timer: document.querySelector("#timer"),
  timerStatus: document.querySelector("#timer-status"),
  submit: document.querySelector("#submit"),
  error: document.querySelector("#error"),
};

function stopTimer() {
  clearInterval(timerInterval);
  timerInterval = undefined;
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function updateTimer() {
  const remaining = Math.max(0, Math.ceil((timerDeadline - Date.now()) / 1000));
  elements.timer.textContent = formatTime(remaining);

  if (remaining === 0) {
    stopTimer();
    elements.timerStatus.textContent = "Time is up. You can continue answering.";
  }
}

function startTimer() {
  if (timerDeadline !== undefined) return;
  timerDeadline = Date.now() + QUIZ_DURATION_MS;
  elements.timerStatus.textContent = "";
  updateTimer();
  timerInterval = setInterval(updateTimer, 1000);
}

function getQuestionsForRound(round) {
  return questions.filter(
    (question) => question.id >= round.start && question.id <= round.end,
  );
}

function renderOptions(question) {
  return question.options
    .map(
      (option, index) => `
        <label class="choice">
          <input type="radio" name="a${question.id}" value="${index}">
          <span>${option}</span>
        </label>
      `,
    )
    .join("");
}

function renderConfidenceOptions(question) {
  return CONFIDENCE_LEVELS
    .map(
      (level) => `
        <label class="choice">
          <input type="radio" name="c${question.id}" value="${level}">
          <span>${level}%</span>
        </label>
      `,
    )
    .join("");
}

function renderQuestion(question) {
  return `
    <div class="q" id="q${question.id}">
      <div class="qtext">${question.id}. ${question.text}</div>
      <div class="controls">
        <div class="opts">${renderOptions(question)}</div>
        <span class="sure">SURE?</span>
        <div class="opts confidence">${renderConfidenceOptions(question)}</div>
      </div>
    </div>
  `;
}

function renderQuiz() {
  elements.questions.innerHTML = QUESTION_SETS[selectedSet].rounds
    .map(
      (round, index) => `
        <section class="round">
          <h2>Round ${index + 1} · ${round.title}</h2>
          <p>${round.prompt}</p>
          ${getQuestionsForRound(round).map(renderQuestion).join("")}
        </section>
      `,
    )
    .join("");
}

function countAnsweredQuestions() {
  return questions.filter(
    (question) =>
      answers[question.id]?.a !== undefined &&
      answers[question.id]?.c !== undefined,
  ).length;
}

function handleAnswerChange(event) {
  if (event.target.type !== "radio") return;

  startTimer();
  const questionId = Number(event.target.name.slice(1));
  const answerType = event.target.name[0];
  (answers[questionId] ??= {})[answerType] = Number(event.target.value);

  const answeredCount = countAnsweredQuestions();
  if (answeredCount === questions.length && completionTimeMs === undefined) {
    completionTimeMs = Math.max(0, Date.now() - (timerDeadline - QUIZ_DURATION_MS));
  }
  elements.progress.textContent = `${answeredCount} of ${questions.length} answered`;
  elements.bar.style.width = `${(answeredCount / questions.length) * 100}%`;
  elements.submit.disabled = answeredCount !== questions.length;
}

function findMissingAnswer() {
  return questions.find(
    (question) =>
      !answers[question.id] ||
      answers[question.id].a === undefined ||
      answers[question.id].c === undefined,
  );
}

function calculateStats() {
  const stats = CONFIDENCE_LEVELS.map((level) => ({
    level,
    n: 0,
    correct: 0,
  }));
  let totalCorrect = 0;

  questions.forEach((question) => {
    const answer = answers[question.id];
    const isCorrect = answer.a === question.correct;
    if (isCorrect) totalCorrect++;

    const stat = stats.find((item) => item.level === answer.c);
    stat.n++;
    if (isCorrect) stat.correct++;
  });

  stats.forEach((stat) => {
    stat.acc = stat.n ? (stat.correct / stat.n) * 100 : null;
  });

  return { stats, totalCorrect };
}

function renderReview() {
  return questions
    .map((question) => {
      const answer = answers[question.id];
      const isCorrect = answer.a === question.correct;
      const status = isCorrect ? "✓ Correct" : "× Incorrect";
      const statusClass = isCorrect ? "ok" : "bad";

      return `
        <div class="reviewitem">
          <b class="${statusClass}">${status} · ${question.id}. ${question.text}</b>
          Your answer: ${question.options[answer.a]}
          · Correct: ${question.options[question.correct]}
          · ${answer.c}% sure<br>${question.explanation}
        </div>
      `;
    })
    .join("");
}

function renderConfidenceTable(stats) {
  return stats
    .map(
      (stat) => `
        <tr>
          <td>${stat.level}%</td>
          <td>${stat.n ? stat.correct : "—"}</td>
          <td>${stat.n || "—"}</td>
          <td>${stat.acc === null ? "—" : stat.acc.toFixed(1) + "%"}</td>
        </tr>
      `,
    )
    .join("");
}

function findBestCalibration(stats) {
  const filledStats = stats.filter((stat) => stat.n);
  return filledStats.reduce((best, stat) =>
    Math.abs(best.acc - best.level) < Math.abs(stat.acc - stat.level)
      ? best
      : stat,
  );
}

function getCalibrationStatus(stat) {
  if (stat.n < 5) {
    return { label: "Insufficient data", className: "insufficient" };
  }

  const difference = stat.acc - stat.level;

  if (Math.abs(difference) <= 2.5) {
    return { label: "Well calibrated", className: "calibrated" };
  }
  if (difference > 0) {
    return {
      label: difference > 15
        ? "Underconfident"
        : "Slightly underconfident",
      className: "underconfident",
    };
  }
  return {
    label: Math.abs(difference) > 15
      ? "Overconfident"
      : "Slightly overconfident",
    className: "overconfident",
  };
}

function renderCalibrationSummary(stats) {
  document.querySelector("#calibration-summary").innerHTML = stats
    .map((stat) => {
      const status = getCalibrationStatus(stat);
      const accuracy = stat.acc === null ? 0 : stat.acc;
      const accuracyLabel = stat.acc === null ? "—" : `${stat.acc.toFixed(1)}%`;

      return `
        <div class="calibration-row">
          <div class="calibration-row-header">
            <strong>${stat.level}% confidence</strong>
            <span class="${status.className}">${status.label}</span>
          </div>
          <div class="calibration-track">
            <span
              class="calibration-fill ${status.className}"
              style="width: ${accuracy}%"
            ></span>
            <span class="calibration-value">${accuracyLabel}</span>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderCalibrationChart(stats) {
  const filledStats = stats.filter((stat) => stat.n);

  chart = new Chart(document.querySelector("#chart"), {
    type: "line",
    data: {
      labels: filledStats.map((stat) => stat.level + "%"),
      datasets: [
        {
          label: "Actual accuracy",
          data: filledStats.map((stat) => stat.acc),
          borderColor: "#6558d3",
          backgroundColor: "#6558d3",
          borderWidth: 3,
          tension: 0.15,
        },
        {
          label: "Perfect calibration",
          data: filledStats.map((stat) => stat.level),
          borderColor: "#aab0bf",
          borderDash: [6, 6],
          pointRadius: 0,
        },
      ],
    },
    options: {
      responsive: true,
      scales: {
        y: { min: 0, max: 100, ticks: { callback: (value) => value + "%" } },
        x: { title: { display: true, text: "Stated confidence" } },
      },
    },
  });
}

function showResults() {
  const missingAnswer = findMissingAnswer();
  if (missingAnswer) {
    elements.error.textContent = `Complete question ${missingAnswer.id} first.`;
    document
      .querySelector(`#q${missingAnswer.id}`)
      .scrollIntoView({ behavior: "smooth" });
    return;
  }

  stopTimer();
  const { stats, totalCorrect } = calculateStats();
  const totalQuestions = questions.length;
  const incorrectCount = totalQuestions - totalCorrect;
  const best = findBestCalibration(stats);

  document.querySelector("#score").textContent =
    `${totalCorrect}/${totalQuestions} · ${Math.round((totalCorrect / totalQuestions) * 100)}%`;
  document.querySelector("#scorebar").style.width =
    `${(totalCorrect / totalQuestions) * 100}%`;
  document.querySelector("#scorefoot").textContent =
    `${totalCorrect} correct · ${incorrectCount} incorrect`;
  document.querySelector("#time-taken").textContent =
    `Time taken: ${formatTime(Math.floor(completionTimeMs / 1000))}`;
  document.querySelector("#best").textContent = `${best.level}%`;
  document.querySelector("#bestnote").textContent =
    `${best.acc.toFixed(1)}% actual accuracy`;
  document.querySelector("#table").innerHTML = renderConfidenceTable(stats);
  document.querySelector("#review").innerHTML = renderReview();
  renderCalibrationSummary(stats);

  document.querySelector("#quiz").hidden = true;
  document.querySelector("#results").hidden = false;

  renderCalibrationChart(stats);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetQuiz() {
  stopTimer();
  timerDeadline = undefined;
  completionTimeMs = undefined;
  elements.timer.textContent = "20:00";
  elements.timerStatus.textContent = "Starts with your first selection.";
  Object.keys(answers).forEach((id) => delete answers[id]);
  elements.progress.textContent = `0 of ${questions.length} answered`;
  elements.bar.style.width = "0%";
  elements.submit.disabled = true;
  elements.error.textContent = "";
  document.querySelector("#quiz").hidden = false;
  document.querySelector("#results").hidden = true;
  if (chart) {
    chart.destroy();
    chart = undefined;
  }
  renderQuiz();
}

async function loadQuestionSet(setId) {
  const set = QUESTION_SETS[setId];
  elements.set.disabled = true;
  try {
    const response = await fetch(set.file);
    if (!response.ok) {
      throw new Error(`Could not load ${set.file} (${response.status})`);
    }

    questions = await response.json();
    selectedSet = setId;
    resetQuiz();
  } catch (error) {
    elements.set.value = selectedSet;
    elements.error.textContent = `Could not load ${set.file}. Serve this folder over a local web server and try again.`;
    console.error(error);
  } finally {
    elements.set.disabled = false;
  }
}

Object.entries(QUESTION_SETS).forEach(([id, set]) => {
  elements.set.add(new Option(set.label, id));
});
elements.set.addEventListener("change", () => {
  if (Object.keys(answers).length && !confirm("Switching question sets will discard your answers. Continue?")) {
    elements.set.value = selectedSet;
    return;
  }
  loadQuestionSet(elements.set.value);
});
elements.questions.addEventListener("change", handleAnswerChange);
elements.submit.addEventListener("click", showResults);
document.querySelector("#again").addEventListener("click", resetQuiz);

function unlockQuiz() {
  document.querySelector("#access-gate").hidden = true;
  document.querySelector("#quiz-description").hidden = false;
  document.querySelector("#quiz").hidden = false;
  loadQuestionSet(selectedSet);
}

const accessError = document.querySelector("#access-error");
const pinInputs = Array.from(document.querySelectorAll(".pin-inputs input"));
pinInputs.forEach((input, index) => {
  input.addEventListener("focus", () => input.select());
  input.addEventListener("input", () => {
    if (input.value && !/^\d$/.test(input.value)) {
      input.value = "";
      accessError.textContent = "Enter digits only.";
      return;
    }
    accessError.textContent = "";
    if (input.value && index < pinInputs.length - 1) {
      pinInputs[index + 1].focus();
    }
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Backspace" && !input.value && index > 0) {
      event.preventDefault();
      pinInputs[index - 1].value = "";
      pinInputs[index - 1].focus();
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      pinInputs[index - 1].focus();
    } else if (event.key === "ArrowRight" && index < pinInputs.length - 1) {
      event.preventDefault();
      pinInputs[index + 1].focus();
    }
  });
  input.addEventListener("paste", (event) => {
    event.preventDefault();
    const text = event.clipboardData.getData("text").trim();
    if (!/^\d+$/.test(text)) {
      accessError.textContent = "Paste digits only.";
      return;
    }
    const start = text.length === pinInputs.length ? 0 : index;
    if (text.length > pinInputs.length - start) {
      accessError.textContent = "The pasted code is too long.";
      return;
    }
    for (let offset = 0; offset < text.length; offset++) {
      pinInputs[start + offset].value = text[offset];
    }
    accessError.textContent = "";
    pinInputs[Math.min(start + text.length, pinInputs.length - 1)].focus();
  });
});
document.querySelector("#access-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const code = pinInputs.map((input) => input.value).join("");
  if (!/^\d{6}$/.test(code) || code !== getDailyCode(new Date())) {
    accessError.textContent = "Enter the correct six-digit security code.";
    return;
  }

  try {
    sessionStorage.setItem(ACCESS_SESSION_KEY, "unlocked");
  } catch (error) {
    accessError.textContent = "Browser session storage is unavailable. Enable it and try again.";
    console.error(error);
    return;
  }
  unlockQuiz();
});

try {
  if (sessionStorage.getItem(ACCESS_SESSION_KEY) === "unlocked") {
    unlockQuiz();
  }
} catch (error) {
  accessError.textContent = "Browser session storage is unavailable. Enable it and try again.";
  console.error(error);
}

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function createQuiz() {
  let now = 0;
  let nextInterval = 0;
  const intervals = new Map();
  const elements = new Map();
  const document = {
    fonts: { ready: Promise.resolve() },
    body: {
      getBoundingClientRect: () => ({ top: 0, width: 400 }),
      querySelectorAll: () => [500, 1100].map((bottom) => ({
        getBoundingClientRect: () => ({ bottom }),
      })),
    },
    createElement() {
      return {
        getContext: () => ({ drawImage() {} }),
      };
    },
    querySelector(selector) {
      if (!elements.has(selector)) {
        elements.set(selector, {
          textContent: "",
          innerHTML: "",
          style: {},
          addEventListener() {},
          add() {},
          scrollIntoView() {},
        });
      }
      return elements.get(selector);
    },
    querySelectorAll: () => [],
  };
  const context = vm.createContext({
    document,
    window: { scrollTo() {} },
    sessionStorage: { getItem: () => null },
    Date: { now: () => now },
    setInterval(callback) {
      const id = ++nextInterval;
      intervals.set(id, callback);
      return id;
    },
    clearInterval(id) { intervals.delete(id); },
    Option: function () {},
    Chart: function () {
      this.destroy = () => {};
      this.stop = () => {};
      this.update = () => {};
      this.toBase64Image = () => "chart-image";
      this.canvas = { width: 800, height: 400 };
    },
  });
  vm.runInContext(
    fs.readFileSync(path.join(__dirname, "..", "docs", "app.js"), "utf8"),
    context,
  );
  vm.runInContext(`questions = [
    { id: 1, text: "One", options: ["Yes", "No"], correct: 0 },
    { id: 2, text: "Two", options: ["Yes", "No"], correct: 0 }
  ]; resetQuiz();`, context);
  return {
    context,
    element: (selector) => document.querySelector(selector),
    answer: (name, value) => context.handleAnswerChange({ target: { type: "radio", name, value } }),
    advance(ms) { now += ms; },
    tick() { for (const callback of intervals.values()) callback(); },
    intervalCount: () => intervals.size,
  };
}

test("countdown starts on the first selection and uses elapsed time", () => {
  const quiz = createQuiz();
  quiz.advance(60000);
  assert.equal(quiz.element("#timer").textContent, "20:00");
  quiz.answer("c1", 55);
  assert.equal(quiz.intervalCount(), 1);
  quiz.advance(65000);
  quiz.answer("a1", 0);
  quiz.tick();
  assert.equal(quiz.element("#timer").textContent, "18:55");
  assert.equal(quiz.intervalCount(), 1);
  quiz.advance(19 * 60000);
  quiz.tick();
  assert.equal(quiz.element("#timer").textContent, "00:00");
  assert.match(quiz.element("#timer-status").textContent, /continue answering/);
  assert.equal(quiz.intervalCount(), 0);
  quiz.answer("a2", 0);
  assert.equal(quiz.intervalCount(), 0);
});

test("results show time to complete all questions, even after expiry; reset starts fresh", () => {
  const quiz = createQuiz();
  quiz.answer("a1", 0);
  quiz.answer("c1", 55);
  quiz.advance(21 * 60000 + 23000);
  quiz.tick();
  quiz.answer("a2", 0);
  quiz.answer("c2", 65);
  quiz.advance(30000);
  quiz.answer("c1", 65);
  quiz.context.showResults();
  assert.equal(quiz.element("#time-taken").textContent, "Time taken: 21:23");
  assert.equal(quiz.intervalCount(), 0);

  quiz.context.resetQuiz();
  assert.equal(quiz.element("#timer").textContent, "20:00");
  quiz.answer("a1", 0);
  quiz.advance(2000);
  quiz.tick();
  assert.equal(quiz.element("#timer").textContent, "19:58");
});

test("submitting stops the countdown after all questions are answered", () => {
  const quiz = createQuiz();
  quiz.answer("a1", 0);
  quiz.answer("c1", 55);
  quiz.answer("a2", 0);
  quiz.answer("c2", 65);
  quiz.context.showResults();
  assert.equal(quiz.intervalCount(), 0);
});

test("PDF download captures the styled page and splits it at section boundaries", async () => {
  const quiz = createQuiz();
  const images = [];
  let pages = 1;
  let filename;
  const capture = { width: 800, height: 2400 };
  quiz.context.window.html2canvas = async (body, options) => {
    assert.equal(body, quiz.context.document.body);
    assert.equal(options.scale, 2);
    assert.equal(quiz.element("#download-pdf").disabled, true);
    return capture;
  };
  quiz.context.window.jspdf = {
    jsPDF: function () {
      this.internal = { pageSize: { getWidth: () => 200, getHeight: () => 300 } };
      this.addPage = () => { pages++; };
      this.setFillColor = () => {};
      this.rect = () => {};
      this.addImage = (...args) => images.push(args);
      this.save = (name) => { filename = name; };
    },
  };
  quiz.answer("a1", 0);
  quiz.answer("c1", 55);
  quiz.advance(62000);
  quiz.answer("a2", 1);
  quiz.answer("c2", 65);
  quiz.context.showResults();
  await quiz.context.downloadResultsPdf();

  assert.equal(filename, "calibration-lab-results.pdf");
  assert.equal(pages, 3);
  assert.deepEqual(images.map(([image]) => image.height), [1000, 1200, 200]);
  assert.equal(quiz.element("#download-pdf").disabled, false);
  assert.equal(quiz.element("#again").disabled, false);
  assert.equal(quiz.element("#download-error").textContent, "");
});

test("PDF download reports when an export library is unavailable", async () => {
  const quiz = createQuiz();
  await quiz.context.downloadResultsPdf();
  assert.match(quiz.element("#download-error").textContent, /Could not download/);
  assert.equal(quiz.element("#download-pdf").disabled, false);
});

test("PDF download restores controls if rendering fails", async () => {
  const quiz = createQuiz();
  quiz.context.window.jspdf = { jsPDF: function () {} };
  quiz.context.window.html2canvas = async () => { throw new Error("Capture failed"); };
  quiz.answer("a1", 0);
  quiz.answer("c1", 55);
  quiz.answer("a2", 0);
  quiz.answer("c2", 65);
  quiz.context.showResults();
  await quiz.context.downloadResultsPdf();
  assert.match(quiz.element("#download-error").textContent, /Could not download/);
  assert.equal(quiz.element("#download-pdf").disabled, false);
  assert.equal(quiz.element("#again").disabled, false);
});

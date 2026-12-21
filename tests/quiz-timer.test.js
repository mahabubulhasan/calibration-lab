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
    Chart: function () { this.destroy = () => {}; },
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

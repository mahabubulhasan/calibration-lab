const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const context = vm.createContext({});
vm.runInContext(
  fs.readFileSync(path.join(__dirname, "..", "docs", "daily-code.js"), "utf8"),
  context,
);

test("inserts the zero-padded UTC hour into the local date calculation", () => {
  const date = {
    getFullYear: () => 2026,
    getMonth: () => 11,
    getDate: () => 22,
    getHours: () => 21,
    getUTCHours: () => 15,
  };
  assert.equal(context.getDailyCode(date), "101544");
  date.getUTCHours = () => 0;
  assert.equal(context.getDailyCode(date), "100044");
  date.getUTCHours = () => 23;
  assert.equal(context.getDailyCode(date), "102344");
});

test("preserves four-digit date products", () => {
  const date = {
    getFullYear: () => 2000,
    getMonth: () => 0,
    getDate: () => 1,
    getUTCHours: () => 9,
  };
  assert.equal(context.getDailyCode(date), "400940");
});

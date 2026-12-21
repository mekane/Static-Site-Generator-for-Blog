const test = require("node:test");
const assert = require("node:assert/strict");

const {
  createSpellcheckScanner,
  extractWords,
} = require("../src/lib/spellcheck-scanner");

function createFakeDictionary() {
  return {
    check(word) {
      return ["color", "npm"].includes(String(word).toLowerCase());
    },
    suggest(word) {
      return String(word).toLowerCase() === "colour" ? ["color"] : [];
    },
  };
}

test("extractWords splits prose into words and keeps apostrophes", () => {
  assert.deepEqual(extractWords("Don't stop the color-train!"), [
    "Don't",
    "stop",
    "the",
    "color",
    "train",
  ]);
});

test("createSpellcheckScanner reports misspellings once per page with occurrence count", () => {
  const scanner = createSpellcheckScanner({ dictionary: createFakeDictionary() });

  const findings = scanner.scan("Colour colour npm", { source: "content/2026/index.md" });

  assert.deepEqual(findings, [
    {
      type: "spelling",
      value: "Colour",
      normalizedValue: "colour",
      count: 2,
      suggestions: ["color"],
      source: "content/2026/index.md",
    },
  ]);
});

test("createSpellcheckScanner skips ignored words and single letters", () => {
  const scanner = createSpellcheckScanner({
    dictionary: createFakeDictionary(),
    ignoredWords: new Set(["carribbean"]),
  });

  const findings = scanner.scan("Carribbean z Colour", { source: "content/2026/index.md" });

  assert.equal(findings.length, 1);
  assert.equal(findings[0].value, "Colour");
  assert.equal(findings[0].count, 1);
});

test("createSpellcheckScanner returns no findings for correct text", () => {
  const scanner = createSpellcheckScanner({ dictionary: createFakeDictionary() });
  assert.deepEqual(scanner.scan("Color npm", { source: "content/2026/index.md" }), []);
});

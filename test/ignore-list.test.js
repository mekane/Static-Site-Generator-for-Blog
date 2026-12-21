const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const {
  isIgnored,
  normalizeIgnoreTerm,
  readIgnoreList,
} = require("../src/lib/ignore-list");

function createTemporaryDirectory() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "blog-ignore-list-"));
}

test("normalizeIgnoreTerm trims and lowercases terms", () => {
  assert.equal(normalizeIgnoreTerm("  Marty Kane  "), "marty kane");
  assert.equal(normalizeIgnoreTerm(null), "");
});

test("readIgnoreList returns an empty set when the file is missing", () => {
  const missingPath = path.join(os.tmpdir(), `missing-${Date.now()}.txt`);
  const ignoredTerms = readIgnoreList(missingPath);

  assert.equal(ignoredTerms instanceof Set, true);
  assert.equal(ignoredTerms.size, 0);
});

test("readIgnoreList reads one term per line and ignores blank lines", () => {
  const tempDirectory = createTemporaryDirectory();
  const ignoreFilePath = path.join(tempDirectory, "ignore.txt");
  fs.writeFileSync(ignoreFilePath, "  Alpha \n\nbeta\nJane Doe\n", "utf8");

  const ignoredTerms = readIgnoreList(ignoreFilePath);

  assert.deepEqual(Array.from(ignoredTerms).sort(), ["alpha", "beta", "jane doe"]);
});

test("isIgnored matches normalized terms", () => {
  const ignoredTerms = new Set(["alpha", "jane doe"]);

  assert.equal(isIgnored(ignoredTerms, " ALPHA "), true);
  assert.equal(isIgnored(ignoredTerms, "Jane Doe"), true);
  assert.equal(isIgnored(ignoredTerms, "beta"), false);
  assert.equal(isIgnored(null, "alpha"), false);
});

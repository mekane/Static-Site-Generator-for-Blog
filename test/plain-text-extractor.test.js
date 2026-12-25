const test = require("node:test");
const assert = require("node:assert/strict");

const { extractPlainTextFromMarkdown } = require("../src/lib/plain-text-extractor");

const sampleMarkdown = [
  "# Highlights of 2026",
  "",
  "Some **bold** and _italic_ text.",
  "",
  "Visit https://example.com/page and [link text](https://example.com \"Title\").",
  "",
  "![Alt text](img/photo.jpg \"Hover title\")",
  "",
  "`inline-code`",
  "",
  "```js",
  'const secretName = "Hidden Person";',
  "```",
  "",
  "> quoted line",
  "",
  "- bullet item",
].join("\n");

test("extractPlainTextFromMarkdown keeps readable prose, headings, links, and image alt text", () => {
  const plainText = extractPlainTextFromMarkdown(sampleMarkdown);

  assert.match(plainText, /Highlights of 2026/);
  assert.match(plainText, /bold and italic text/);
  assert.match(plainText, /Visit/);
  assert.match(plainText, /link text/);
  assert.match(plainText, /Alt text/);
  assert.match(plainText, /quoted line/);
  assert.match(plainText, /bullet item/);
});

test("extractPlainTextFromMarkdown removes code, URLs, and markdown syntax", () => {
  const plainText = extractPlainTextFromMarkdown(sampleMarkdown);

  assert.doesNotMatch(plainText, /https?:\/\//);
  assert.doesNotMatch(plainText, /img\/photo\.jpg/);
  assert.match(plainText, /Hover title/);
  assert.doesNotMatch(plainText, /inline-code/);
  assert.doesNotMatch(plainText, /secretName/);
  assert.doesNotMatch(plainText, /Hidden Person/);
  assert.doesNotMatch(plainText, /\*\*/);
  assert.doesNotMatch(plainText, /_italic_/);
  assert.doesNotMatch(plainText, /#{1,6}\s/);
});

test("extractPlainTextFromMarkdown strips image attribute lists", () => {
  const markdown = [
    "# Trip",
    "",
    "Before ![A](img/a.png){: .small .left .wrap } after.",
    "",
    "![B](img/b.png) {: .lg .right .flow }",
  ].join("\n");

  const plainText = extractPlainTextFromMarkdown(markdown);

  assert.equal(plainText, "Trip Before A after. B");
  assert.doesNotMatch(plainText, /\{:|small|wrap|\blg\b|\bflow\b/);
});

test("extractPlainTextFromMarkdown includes image hover titles used as captions", () => {
  const markdown = [
    "# Trip",
    "",
    '![A](img/a.png "Royal Caribbean"){: .small .right .wrap }',
    "",
    "![B](img/b.png 'Single quoted title')",
    "",
    '[Link](https://example.com "Link hover title")',
  ].join("\n");

  const plainText = extractPlainTextFromMarkdown(markdown);

  assert.match(plainText, /A Royal Caribbean/);
  assert.match(plainText, /B Single quoted title/);
  assert.match(plainText, /Link/);
  assert.doesNotMatch(plainText, /Link hover title|\{:|small|wrap|https?:\/\//);
});

test("extractPlainTextFromMarkdown strips malformed unclosed image attribute lists", () => {
  const markdown = [
    "# Trip",
    "",
    "![A](img/a.png){: .small .left .wrap",
    "",
    "[![B](img/b.png)](https://example.com){: .large .right",
    "",
    "Next paragraph.",
  ].join("\n");

  const plainText = extractPlainTextFromMarkdown(markdown);

  assert.equal(plainText, "Trip A B Next paragraph.");
  assert.doesNotMatch(plainText, /\{:|small|wrap|large|right/);
});

test("extractPlainTextFromMarkdown handles empty input", () => {
  assert.equal(extractPlainTextFromMarkdown(""), "");
  assert.equal(extractPlainTextFromMarkdown(null), "");
});

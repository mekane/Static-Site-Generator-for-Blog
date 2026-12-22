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
  assert.doesNotMatch(plainText, /Hover title/);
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

test("extractPlainTextFromMarkdown handles empty input", () => {
  assert.equal(extractPlainTextFromMarkdown(""), "");
  assert.equal(extractPlainTextFromMarkdown(null), "");
});

const test = require("node:test");
const assert = require("node:assert/strict");

const {
  extractNavigationItems,
  extractPageTitle,
  parseMarkdownPage,
  slugifyHeading,
} = require("../src/lib/markdown-page");

test("extractPageTitle uses the top-level markdown heading", () => {
  const markdown = "## Not this\n# Highlights of 2026\n\nText";
  assert.equal(extractPageTitle(markdown, "Fallback"), "Highlights of 2026");
});

test("extractPageTitle falls back when no top-level heading exists", () => {
  assert.equal(extractPageTitle("## Only h2", "2026"), "2026");
});

test("extractNavigationItems returns h2 and h3 headings with stable unique ids", () => {
  const markdown = [
    "# Title",
    "## Overview",
    "### Details",
    "## Overview",
    "#### Ignored",
    "## Another Section!",
  ].join("\n");

  const items = extractNavigationItems(markdown);

  assert.deepEqual(items, [
    { level: 2, text: "Overview", id: "overview" },
    { level: 3, text: "Details", id: "details" },
    { level: 2, text: "Overview", id: "overview-2" },
    { level: 2, text: "Another Section!", id: "another-section" },
  ]);
});

test("slugifyHeading creates readable anchor ids", () => {
  assert.equal(slugifyHeading("  AI & Work: 2026  "), "ai-work-2026");
  assert.equal(slugifyHeading("###"), "section");
});

test("parseMarkdownPage renders markdown content and injects heading ids", () => {
  const markdown = [
    "# Highlights of 2026",
    "",
    "## ISS Vanguard",
    "",
    "I played a *solo* campaign of ISS Vanguard.",
    "",
    "### Setup Notes",
    "",
    "- Mission 1",
    "- Mission 2",
    "",
    "## Images",
    "",
    '![Ship](img/ship.jpg "ISS Vanguard")',
    "",
    "![Remote](https://example.com/photo.png \"Remote\")",
  ].join("\n");

  const page = parseMarkdownPage(markdown, { fallbackTitle: "Fallback" });

  assert.equal(page.title, "Highlights of 2026");
  assert.deepEqual(page.navigationItems, [
    { level: 2, text: "ISS Vanguard", id: "iss-vanguard" },
    { level: 3, text: "Setup Notes", id: "setup-notes" },
    { level: 2, text: "Images", id: "images" },
  ]);
  assert.doesNotMatch(page.contentHtml, /<h1>Highlights of 2026<\/h1>/);
  assert.match(page.contentHtml, /<h2 id="iss-vanguard">ISS Vanguard<\/h2>/);
  assert.match(page.contentHtml, /<h3 id="setup-notes">Setup Notes<\/h3>/);
  assert.match(page.contentHtml, /<em>solo<\/em>/);
  assert.match(page.contentHtml, /<li>Mission 1<\/li>/);
  assert.match(page.contentHtml, /<img src="img\/ship.jpg" alt="Ship" title="ISS Vanguard">/);
  assert.match(page.contentHtml, /<img src="https:\/\/example.com\/photo.png" alt="Remote" title="Remote">/);
});

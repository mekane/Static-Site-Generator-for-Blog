const test = require("node:test");
const assert = require("node:assert/strict");

const {
  extractNavigationItems,
  extractPageTitle,
  parseMarkdownPage,
  resolveContentImageSource,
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
  assert.match(
    page.contentHtml,
    /<figure class="image-block image-align-center"><a class="image-link" href="img\/ship.jpg" target="_blank" rel="noopener noreferrer"><img src="img\/ship.jpg" alt="Ship" title="ISS Vanguard"><\/a><figcaption>ISS Vanguard<\/figcaption><\/figure>/
  );
  assert.match(
    page.contentHtml,
    /<figure class="image-block image-align-center"><a class="image-link" href="https:\/\/example.com\/photo.png" target="_blank" rel="noopener noreferrer"><img src="https:\/\/example.com\/photo.png" alt="Remote" title="Remote"><\/a><figcaption>Remote<\/figcaption><\/figure>/
  );
});

test("parseMarkdownPage applies image size and alignment attributes", () => {
  const markdown = [
    "# Images",
    "",
    '![Small](img/small.jpg){: .sm }',
    "",
    '![Medium](img/med.jpg "Medium"){: .medium .left }',
    "",
    '![Large](img/large.jpg){: size="large" align="right" flow="wrap" }',
    "",
    '![Default](https://example.com/pic.png){: align="CENTER" }',
  ].join("\n");

  const page = parseMarkdownPage(markdown, { fallbackTitle: "Fallback" });

  assert.match(
    page.contentHtml,
    /<p class="image-block image-align-center"><a class="image-link" href="img\/small.jpg" target="_blank" rel="noopener noreferrer"><img src="img\/small.jpg" alt="Small" class="image-size-small"><\/a><\/p>/
  );
  assert.match(
    page.contentHtml,
    /<figure class="image-block image-align-left image-flow-break"><a class="image-link" href="img\/med.jpg" target="_blank" rel="noopener noreferrer"><img src="img\/med.jpg" alt="Medium" title="Medium" class="image-size-medium"><\/a><figcaption>Medium<\/figcaption><\/figure>/
  );
  assert.match(
    page.contentHtml,
    /<p class="image-block image-align-right image-flow-wrap"><a class="image-link" href="img\/large.jpg" target="_blank" rel="noopener noreferrer"><img src="img\/large.jpg" alt="Large" class="image-size-large"><\/a><\/p>/
  );
  assert.match(
    page.contentHtml,
    /<p class="image-block image-align-center"><a class="image-link" href="https:\/\/example.com\/pic.png" target="_blank" rel="noopener noreferrer"><img src="https:\/\/example.com\/pic.png" alt="Default"><\/a><\/p>/
  );
});

test("parseMarkdownPage supports flow aliases and keeps unknown image attributes safe", () => {
  const markdown = [
    "# Images",
    "",
    '![Wrap](img/wrap.jpg){: .lg .left .flow }',
    "",
    '![Break](img/break.jpg){: .right .nowrap width="med" }',
    "",
    '![Unknown](img/ok.jpg){: .mystery align="left" foo="bar" }',
  ].join("\n");

  const page = parseMarkdownPage(markdown, { fallbackTitle: "Fallback" });

  assert.match(
    page.contentHtml,
    /<p class="image-block image-align-left image-flow-wrap"><a class="image-link" href="img\/wrap.jpg" target="_blank" rel="noopener noreferrer"><img src="img\/wrap.jpg" alt="Wrap" class="image-size-large"><\/a><\/p>/
  );
  assert.match(
    page.contentHtml,
    /<p class="image-block image-align-right image-flow-break"><a class="image-link" href="img\/break.jpg" target="_blank" rel="noopener noreferrer"><img src="img\/break.jpg" alt="Break" class="image-size-medium"><\/a><\/p>/
  );
  assert.match(
    page.contentHtml,
    /<p class="image-block image-align-left image-flow-break"><a class="image-link" href="img\/ok.jpg" target="_blank" rel="noopener noreferrer"><img src="img\/ok.jpg" alt="Unknown"><\/a><\/p>/
  );
  assert.doesNotMatch(page.contentHtml, /mystery|foo="bar"/);
});

test("parseMarkdownPage wraps consecutive images and applies each image IAL", () => {
  const markdown = [
    "# Images",
    "",
    "![A](img/a.jpg)",
    "![B](img/b.jpg){: .small .left .wrap }",
    "![C](img/c.jpg){: .large }",
  ].join("\n");

  const page = parseMarkdownPage(markdown, { fallbackTitle: "Fallback" });

  assert.match(
    page.contentHtml,
    /<p class="image-block image-align-center"><a class="image-link" href="img\/a.jpg" target="_blank" rel="noopener noreferrer"><img src="img\/a.jpg" alt="A"><\/a><\/p>\n<p class="image-block image-align-left image-flow-wrap"><a class="image-link" href="img\/b.jpg" target="_blank" rel="noopener noreferrer"><img src="img\/b.jpg" alt="B" class="image-size-small"><\/a><\/p>\n<p class="image-block image-align-center"><a class="image-link" href="img\/c.jpg" target="_blank" rel="noopener noreferrer"><img src="img\/c.jpg" alt="C" class="image-size-large"><\/a><\/p>/
  );
  assert.doesNotMatch(page.contentHtml, /\{:|image-size-.*image-size-.*image-size-/s);
});

test("parseMarkdownPage consumes image IALs in mixed text-and-image paragraphs", () => {
  const markdown = [
    "# Trip",
    "",
    "We stopped at historic Central BBQ in downtown memphis.",
    "![Memphis BBQ](img/memphis-bbq.png){: .medium .right .wrap }",
    "![Memphis BBQ food](img/memphis-bbq-food.png){: .lg .left .flow }",
  ].join("\n");

  const page = parseMarkdownPage(markdown, { fallbackTitle: "Fallback" });

  assert.match(
    page.contentHtml,
    /<p>We stopped at historic Central BBQ in downtown memphis\.<\/p>/
  );
  assert.match(
    page.contentHtml,
    /<p class="image-block image-align-right image-flow-wrap"><a class="image-link" href="img\/memphis-bbq\.png" target="_blank" rel="noopener noreferrer"><img src="img\/memphis-bbq\.png" alt="Memphis BBQ" class="image-size-medium"><\/a><\/p>/
  );
  assert.match(
    page.contentHtml,
    /<p class="image-block image-align-left image-flow-wrap"><a class="image-link" href="img\/memphis-bbq-food\.png" target="_blank" rel="noopener noreferrer"><img src="img\/memphis-bbq-food\.png" alt="Memphis BBQ food" class="image-size-large"><\/a><\/p>/
  );
  assert.doesNotMatch(page.contentHtml, /\{:/);
});

test("parseMarkdownPage consumes image IALs when prose follows in the same paragraph", () => {
  const markdown = [
    "# Trip",
    "",
    "Before ![A](img/a.png){: .small .left .wrap } after.",
    "",
    "![B](img/b.png) {: .large } and more text.",
  ].join("\n");

  const page = parseMarkdownPage(markdown, { fallbackTitle: "Fallback" });

  assert.match(
    page.contentHtml,
    /<p>Before<\/p>\n<p class="image-block image-align-left image-flow-wrap"><a class="image-link" href="img\/a\.png" target="_blank" rel="noopener noreferrer"><img src="img\/a\.png" alt="A" class="image-size-small"><\/a><\/p>\n<p>after\.<\/p>/
  );
  assert.match(
    page.contentHtml,
    /<p class="image-block image-align-center"><a class="image-link" href="img\/b\.png" target="_blank" rel="noopener noreferrer"><img src="img\/b\.png" alt="B" class="image-size-large"><\/a><\/p>\n<p>and more text\.<\/p>/
  );
  assert.doesNotMatch(page.contentHtml, /\{:/);
});

test("parseMarkdownPage renders a visible, escaped caption below titled images", () => {
  const markdown = [
    "# Images",
    "",
    '![Ship](img/ship.jpg "Royal Caribbean"){: .small .right .wrap }',
    "",
    '![Unsafe](img/safe.jpg "Caption <script>alert(1)</script>")',
  ].join("\n");

  const page = parseMarkdownPage(markdown, { fallbackTitle: "Fallback" });

  assert.match(
    page.contentHtml,
    /<figure class="image-block image-align-right image-flow-wrap"><a class="image-link" href="img\/ship\.jpg" target="_blank" rel="noopener noreferrer"><img src="img\/ship\.jpg" alt="Ship" title="Royal Caribbean" class="image-size-small"><\/a><figcaption>Royal Caribbean<\/figcaption><\/figure>/
  );
  assert.match(
    page.contentHtml,
    /<figure class="image-block image-align-center"><a class="image-link" href="img\/safe\.jpg" target="_blank" rel="noopener noreferrer"><img src="img\/safe\.jpg" alt="Unsafe" title="Caption &lt;script&gt;alert\(1\)&lt;\/script&gt;"><\/a><figcaption>Caption &lt;script&gt;alert\(1\)&lt;\/script&gt;<\/figcaption><\/figure>/
  );
  assert.doesNotMatch(page.contentHtml, /<script>/);
});

test("resolveContentImageSource prefixes local filenames and preserves non-local sources", () => {
  assert.equal(resolveContentImageSource("photo.jpg"), "img/photo.jpg");
  assert.equal(resolveContentImageSource("sub/photo.jpg"), "img/sub/photo.jpg");
  assert.equal(resolveContentImageSource("img/photo.jpg"), "img/photo.jpg");
  assert.equal(resolveContentImageSource("IMG/photo.jpg"), "IMG/photo.jpg");
  assert.equal(resolveContentImageSource("https://example.com/photo.jpg"), "https://example.com/photo.jpg");
  assert.equal(resolveContentImageSource("//example.com/photo.jpg"), "//example.com/photo.jpg");
  assert.equal(resolveContentImageSource("/root/photo.jpg"), "/root/photo.jpg");
  assert.equal(resolveContentImageSource("data:image/png;base64,AAAA"), "data:image/png;base64,AAAA");
  assert.equal(resolveContentImageSource(""), "");
});

test("parseMarkdownPage adds img/ to bare local image URLs in rendered HTML", () => {
  const markdown = [
    "# Images",
    "",
    "![Harbor](harbor.jpg)",
    "",
    '![Ship](ship.jpg "Royal Caribbean"){: .small .right .wrap }',
    "",
    "![Remote](https://example.com/photo.png)",
  ].join("\n");

  const page = parseMarkdownPage(markdown, { fallbackTitle: "Fallback" });

  assert.match(
    page.contentHtml,
    /<p class="image-block image-align-center"><a class="image-link" href="img\/harbor\.jpg" target="_blank" rel="noopener noreferrer"><img src="img\/harbor\.jpg" alt="Harbor"><\/a><\/p>/
  );
  assert.match(
    page.contentHtml,
    /<figure class="image-block image-align-right image-flow-wrap"><a class="image-link" href="img\/ship\.jpg" target="_blank" rel="noopener noreferrer"><img src="img\/ship\.jpg" alt="Ship" title="Royal Caribbean" class="image-size-small"><\/a><figcaption>Royal Caribbean<\/figcaption><\/figure>/
  );
  assert.match(
    page.contentHtml,
    /<p class="image-block image-align-center"><a class="image-link" href="https:\/\/example.com\/photo\.png" target="_blank" rel="noopener noreferrer"><img src="https:\/\/example.com\/photo\.png" alt="Remote"><\/a><\/p>/
  );
});

test("parseMarkdownPage opens full-size images in a new tab without double-wrapping author links", () => {
  const markdown = [
    "# Images",
    "",
    "![Harbor](harbor.jpg){: .small }",
    "",
    "[![Custom link](custom.jpg)](https://example.com/gallery)",
  ].join("\n");

  const page = parseMarkdownPage(markdown, { fallbackTitle: "Fallback" });

  assert.match(
    page.contentHtml,
    /<p class="image-block image-align-center"><a class="image-link" href="img\/harbor\.jpg" target="_blank" rel="noopener noreferrer"><img src="img\/harbor\.jpg" alt="Harbor" class="image-size-small"><\/a><\/p>/
  );
  assert.match(
    page.contentHtml,
    /<p><a href="https:\/\/example.com\/gallery"><img src="img\/custom\.jpg" alt="Custom link"><\/a><\/p>/
  );
  assert.doesNotMatch(page.contentHtml, /<a[^>]*image-link[^>]*><a/);
});

test("extractPageTitle and parseMarkdownPage ignore headings inside fenced code", () => {
  const markdown = [
    "```bash",
    "# install deps",
    "npm install",
    "```",
    "",
    "# Real Title",
    "",
    "## Section",
    "",
    "Text.",
  ].join("\n");

  const page = parseMarkdownPage(markdown, { fallbackTitle: "Fallback" });

  assert.equal(extractPageTitle(markdown, "Fallback"), "Real Title");
  assert.equal(page.title, "Real Title");
  assert.match(page.contentHtml, /<pre><code class="language-bash"># install deps\nnpm install\n<\/code><\/pre>/);
  assert.doesNotMatch(page.contentHtml, /<h1>/);
  assert.equal(page.contentHtml.match(/<h2/g).length, 1);
});

test("parseMarkdownPage ignores IALs after author-linked images without emitting raw text", () => {
  const markdown = [
    "# Images",
    "",
    "[![A](a.jpg)](https://example.com/gallery){: .small .left .wrap } after.",
  ].join("\n");

  const page = parseMarkdownPage(markdown, { fallbackTitle: "Fallback" });

  assert.match(
    page.contentHtml,
    /<p><a href="https:\/\/example\.com\/gallery"><img src="img\/a\.jpg" alt="A"><\/a> after\.<\/p>/
  );
  assert.doesNotMatch(page.contentHtml, /\{:/);
  assert.deepEqual(page.contentWarnings, []);
});

test("parseMarkdownPage strips unclosed IALs and records content warnings", () => {
  const markdown = [
    "# Images",
    "",
    "![A](a.jpg){: .small .left .wrap",
    "",
    "Next paragraph.",
  ].join("\n");

  const page = parseMarkdownPage(markdown, { fallbackTitle: "Fallback" });

  assert.match(
    page.contentHtml,
    /<p class="image-block image-align-center"><a class="image-link" href="img\/a\.jpg" target="_blank" rel="noopener noreferrer"><img src="img\/a\.jpg" alt="A"><\/a><\/p>\n<p>Next paragraph\.<\/p>/
  );
  assert.doesNotMatch(page.contentHtml, /\{:|small|wrap/);
  assert.deepEqual(page.contentWarnings, [{ value: "{: .small .left .wrap" }]);
});

test("parseMarkdownPage strips unclosed IALs after author-linked images with a warning", () => {
  const markdown = [
    "# Images",
    "",
    "[![A](a.jpg)](https://example.com){: .small .wrap",
  ].join("\n");

  const page = parseMarkdownPage(markdown, { fallbackTitle: "Fallback" });

  assert.match(
    page.contentHtml,
    /<p><a href="https:\/\/example\.com"><img src="img\/a\.jpg" alt="A"><\/a><\/p>/
  );
  assert.doesNotMatch(page.contentHtml, /\{:/);
  assert.deepEqual(page.contentWarnings, [{ value: "{: .small .wrap" }]);
});

test("parseMarkdownPage does not wrap data image URLs in full-size links", () => {
  const markdown = [
    "# Images",
    "",
    "![Inline](data:image/png;base64,AAAA){: .small }",
  ].join("\n");

  const page = parseMarkdownPage(markdown, { fallbackTitle: "Fallback" });

  assert.match(
    page.contentHtml,
    /<p class="image-block image-align-center"><img src="data:image\/png;base64,AAAA" alt="Inline" class="image-size-small"><\/p>/
  );
  assert.doesNotMatch(page.contentHtml, /image-link/);
});

const test = require("node:test");
const assert = require("node:assert/strict");

const { renderBlogPage, renderIndexPage } = require("../src/lib/html-template");

test("renderBlogPage includes title, navigation anchors, content, and footer", () => {
  const html = renderBlogPage(
    {
      title: "Highlights of 2026",
      navigationItems: [
        { level: 2, text: "ISS Vanguard", id: "iss-vanguard" },
        { level: 3, text: "Setup Notes", id: "setup-notes" },
      ],
      contentHtml: "<h2 id=\"iss-vanguard\">ISS Vanguard</h2><p>Hello</p>",
    },
    {
      relativeRoot: "..",
      siteTitle: "Marty's Blog",
      copyrightOwner: "Marty Kane",
      copyrightYear: 2026,
    }
  );

  assert.match(html, /<title>Highlights of 2026 \| Marty&#39;s Blog<\/title>/);
  assert.match(html, /<link rel="stylesheet" href="..\/assets\/site.css">/);
  assert.match(html, /<a class="site-brand-link" href="..\/index.html">Marty&#39;s Blog<\/a>/);
  assert.match(html, /<h1 class="article-title">Highlights of 2026<\/h1>/);
  assert.match(html, /href="#iss-vanguard">ISS Vanguard<\/a>/);
  assert.match(html, /href="#setup-notes">Setup Notes<\/a>/);
  assert.match(html, /class="nav-item nav-item-level-3"/);
  assert.match(html, /<h2 id="iss-vanguard">ISS Vanguard<\/h2>/);
  assert.match(html, /&copy; 2026 Marty Kane/);
  assert.match(html, /footer-rights/);
  assert.match(html, /Images\/content/);
});

test("renderBlogPage renders a no-sections message when there is no sidebar nav", () => {
  const html = renderBlogPage(
    {
      title: "Plain Page",
      navigationItems: [],
      contentHtml: "<p>Only content.</p>",
    },
    { relativeRoot: "." }
  );

  assert.match(html, /No sections/);
  assert.match(html, /<p>Only content.<\/p>/);
});

test("renderIndexPage includes table of contents links to generated entries", () => {
  const html = renderIndexPage(
    [
      { title: "Highlights of 2026", relativeDirectory: "2026", urlPath: "2026/index.html" },
      { title: "Trip Report", relativeDirectory: "trips/iceland", urlPath: "trips/iceland/index.html" },
    ],
    {
      relativeRoot: ".",
      siteTitle: "Marty's Blog",
      copyrightOwner: "Marty Kane",
      copyrightYear: 2026,
    }
  );

  assert.match(html, /<title>Marty&#39;s Blog<\/title>/);
  assert.match(html, /<link rel="stylesheet" href="assets\/site.css">/);
  assert.match(html, /href="2026\/index.html">Highlights of 2026<\/a>/);
  assert.match(html, /href="trips\/iceland\/index.html">Trip Report<\/a>/);
  assert.match(html, /Table of contents/);
  assert.match(html, /&copy; 2026 Marty Kane/);
  assert.match(html, /footer-rights/);
  assert.match(html, /Images\/content/);
});

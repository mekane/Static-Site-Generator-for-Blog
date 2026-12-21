const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const { generateBlogSite } = require("../src/lib/site-generator");

function createTemporaryDirectory() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "blog-generate-"));
}

function writeFile(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
}

test("generateBlogSite builds blog output, copies assets, and creates a TOC", () => {
  const tempRoot = createTemporaryDirectory();
  const contentRoot = path.join(tempRoot, "content");

  writeFile(
    path.join(contentRoot, "2026", "index.md"),
    [
      "# Highlights of 2026",
      "",
      "## ISS Vanguard",
      "",
      "I played a solo campaign.",
      "",
      '![Ship](img/ship.jpg "Ship")',
      "",
    ].join("\n")
  );
  writeFile(path.join(contentRoot, "2026", "img", "ship.jpg"), "fake-image-data");

  writeFile(
    path.join(contentRoot, "2025", "index.md"),
    ["# Highlights of 2025", "", "## Travel", "", "A short note."].join("\n")
  );

  const result = generateBlogSite({
    projectRoot: tempRoot,
    contentDirectory: "content",
    outputDirectory: "blog",
    siteTitle: "Marty's Blog",
    copyrightOwner: "Marty Kane",
    copyrightYear: 2026,
  });

  const outputRoot = path.join(tempRoot, "blog");
  const topIndexPath = path.join(outputRoot, "index.html");
  const entry2026Path = path.join(outputRoot, "2026", "index.html");
  const entry2025Path = path.join(outputRoot, "2025", "index.html");
  const stylesheetPath = path.join(outputRoot, "assets", "site.css");
  const copiedImagePath = path.join(outputRoot, "2026", "img", "ship.jpg");

  assert.equal(result.generatedEntryCount, 2);
  assert.equal(result.copiedImageFileCount, 1);
  assert.ok(fs.existsSync(topIndexPath));
  assert.ok(fs.existsSync(entry2026Path));
  assert.ok(fs.existsSync(entry2025Path));
  assert.ok(fs.existsSync(stylesheetPath));
  assert.ok(fs.existsSync(copiedImagePath));

  const topIndexHtml = fs.readFileSync(topIndexPath, "utf8");
  const entry2026Html = fs.readFileSync(entry2026Path, "utf8");

  assert.match(topIndexHtml, /href="2025\/index.html">Highlights of 2025<\/a>/);
  assert.match(topIndexHtml, /href="2026\/index.html">Highlights of 2026<\/a>/);
  assert.match(entry2026Html, /<h1 class="article-title">Highlights of 2026<\/h1>/);
  assert.match(entry2026Html, /href="#iss-vanguard">ISS Vanguard<\/a>/);
  assert.match(entry2026Html, /src="img\/ship.jpg"/);
  assert.match(entry2026Html, /href="..\/assets\/site.css"/);
});

test("generateBlogSite cleans previous output contents before regenerating", () => {
  const tempRoot = createTemporaryDirectory();
  const contentRoot = path.join(tempRoot, "content");
  const outputRoot = path.join(tempRoot, "blog");

  writeFile(path.join(contentRoot, "2026", "index.md"), "# New Entry\n\n## Section\n\nHello");
  writeFile(path.join(outputRoot, "stale.txt"), "old file");

  generateBlogSite({
    projectRoot: tempRoot,
    contentDirectory: "content",
    outputDirectory: "blog",
    copyrightYear: 2026,
  });

  assert.equal(fs.existsSync(path.join(outputRoot, "stale.txt")), false);
  assert.equal(fs.existsSync(path.join(outputRoot, "index.html")), true);
  assert.equal(fs.existsSync(path.join(outputRoot, "2026", "index.html")), true);
});

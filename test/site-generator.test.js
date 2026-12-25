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

test("generateBlogSite passes plain page text and source labels to scanners", () => {
  const tempRoot = createTemporaryDirectory();
  const contentRoot = path.join(tempRoot, "content");
  writeFile(
    path.join(contentRoot, "2026", "index.md"),
    "# Highlights of 2026\n\n## Section\n\nSome plain text."
  );

  let observedText = "";
  let observedContext = null;
  const piiScanner = {
    scan(text, context) {
      observedText = text;
      observedContext = context;
      return [{
        type: "person-name",
        value: "Jane Doe",
        count: 1,
      }];
    },
  };

  const result = generateBlogSite({
    projectRoot: tempRoot,
    contentDirectory: "content",
    outputDirectory: "blog",
    piiScanner,
  });

  assert.match(observedText, /Highlights of 2026/);
  assert.match(observedText, /Section/);
  assert.doesNotMatch(observedText, /##/);
  assert.deepEqual(observedContext, { source: "content/2026/index.md" });
  assert.equal(result.blocked, false);
  assert.equal(result.generatedEntryCount, 1);
  assert.equal(result.piiFindings.length, 1);
  assert.equal(result.piiFindings[0].source, "content/2026/index.md");
  assert.equal(fs.existsSync(path.join(tempRoot, "blog", "index.html")), true);
});

test("generateBlogSite blocks all output when fail-on-spellcheck finds warnings", () => {
  const tempRoot = createTemporaryDirectory();
  const contentRoot = path.join(tempRoot, "content");
  const outputRoot = path.join(tempRoot, "blog");

  writeFile(path.join(contentRoot, "2026", "index.md"), "# Entry\n\nA mispelled word.");
  writeFile(path.join(outputRoot, "stale.txt"), "keep me");

  const spellcheckScanner = {
    scan() {
      return [{
        type: "spelling",
        value: "mispelled",
        count: 1,
        suggestions: ["misspelled"],
      }];
    },
  };

  const result = generateBlogSite({
    projectRoot: tempRoot,
    contentDirectory: "content",
    outputDirectory: "blog",
    spellcheckScanner,
    failOnSpellcheck: true,
  });

  assert.equal(result.blocked, true);
  assert.equal(result.outputChanged, false);
  assert.equal(result.generatedEntryCount, 0);
  assert.deepEqual(result.failureReasons, ["spellcheck warnings with --fail-on-spellcheck"]);
  assert.equal(fs.existsSync(path.join(outputRoot, "stale.txt")), true);
  assert.equal(fs.existsSync(path.join(outputRoot, "index.html")), false);
  assert.equal(fs.existsSync(path.join(outputRoot, "2026", "index.html")), false);
});

test("generateBlogSite blocks all output when fail-on-pii finds a person name", () => {
  const tempRoot = createTemporaryDirectory();
  const contentRoot = path.join(tempRoot, "content");

  writeFile(path.join(contentRoot, "2026", "index.md"), "# Entry\n\nJane Doe visited.");

  const piiScanner = {
    scan() {
      return [{ type: "person-name", value: "Jane Doe", count: 1 }];
    },
  };

  const result = generateBlogSite({
    projectRoot: tempRoot,
    contentDirectory: "content",
    outputDirectory: "blog",
    piiScanner,
    failOnPii: true,
  });

  assert.equal(result.blocked, true);
  assert.equal(result.outputChanged, false);
  assert.deepEqual(result.failureReasons, ["person-name warnings with --fail-on-pii"]);
  assert.equal(fs.existsSync(path.join(tempRoot, "blog")), false);
});

test("generateBlogSite collects source-labeled content warnings without blocking output", () => {
  const tempRoot = createTemporaryDirectory();
  const contentRoot = path.join(tempRoot, "content");
  const markdown = "# Entry\n\n![A](a.jpg){: .small .wrap\n\nNext paragraph.";
  writeFile(path.join(contentRoot, "2026", "index.md"), markdown);

  let observedPlainText = "";
  const result = generateBlogSite({
    projectRoot: tempRoot,
    contentDirectory: "content",
    outputDirectory: "blog",
    spellcheckScanner: {
      scan(text) {
        observedPlainText = text;
        return [];
      },
    },
    failOnSpellcheck: true,
  });

  assert.deepEqual(result.contentWarnings, [
    { source: "content/2026/index.md", value: "{: .small .wrap" },
  ]);
  assert.equal(result.blocked, false);
  assert.equal(result.outputChanged, true);
  assert.equal(observedPlainText, "Entry A Next paragraph.");
  const generatedHtml = fs.readFileSync(path.join(tempRoot, "blog", "2026", "index.html"), "utf8");
  assert.doesNotMatch(generatedHtml, /\{:|small|wrap/);
});

test("shared stylesheet clears floated images before level 2 and 3 headings", () => {
  const stylesheetPath = path.join(__dirname, "..", "src", "styles", "site.css");
  const stylesheet = fs.readFileSync(stylesheetPath, "utf8");

  assert.match(
    stylesheet,
    /\.article-content h2,\s*\.article-content h3\s*\{\s*clear:\s*both;\s*\}/
  );
  assert.match(stylesheet, /\.article-content \.image-align-left\.image-flow-wrap\s*\{\s*float:\s*left;/);
  assert.match(stylesheet, /\.article-content \.image-align-right\.image-flow-wrap\s*\{\s*float:\s*right;/);
});

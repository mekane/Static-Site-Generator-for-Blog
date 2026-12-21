const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const { discoverBlogEntries } = require("../src/lib/content-discovery");

function createTemporaryDirectory() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "blog-discovery-"));
}

function writeFile(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
}

test("discoverBlogEntries finds directories that contain index.md in deterministic order", () => {
  const tempRoot = createTemporaryDirectory();
  const contentRoot = path.join(tempRoot, "content");

  writeFile(path.join(contentRoot, "2026", "index.md"), "# 2026\n");
  writeFile(path.join(contentRoot, "2025", "index.md"), "# 2025\n");
  writeFile(path.join(contentRoot, "notes", "deep-dive", "index.md"), "# Deep Dive\n");
  writeFile(path.join(contentRoot, "notes", "draft.md"), "# Draft\n");

  const entries = discoverBlogEntries(contentRoot);

  assert.deepEqual(
    entries.map((entry) => entry.relativeDirectory),
    ["2025", "2026", "notes/deep-dive"]
  );
  assert.deepEqual(
    entries.map((entry) => entry.urlPath),
    ["2025/index.html", "2026/index.html", "notes/deep-dive/index.html"]
  );
});

test("discoverBlogEntries ignores directories without index.md", () => {
  const tempRoot = createTemporaryDirectory();
  const contentRoot = path.join(tempRoot, "content");

  fs.mkdirSync(path.join(contentRoot, "empty"), { recursive: true });
  writeFile(path.join(contentRoot, "images-only", "img", "photo.jpg"), "fake");

  const entries = discoverBlogEntries(contentRoot);
  assert.deepEqual(entries, []);
});

test("discoverBlogEntries throws when content directory is missing", () => {
  const missingPath = path.join(os.tmpdir(), "does-not-exist-" + Date.now());
  assert.throws(() => discoverBlogEntries(missingPath), /Content directory does not exist/);
});

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const { runCli } = require("../src/cli/generate-blog");

function createGenerationResult(overrides) {
  return {
    outputDirectoryPath: path.join(process.cwd(), "blog"),
    indexOutputPath: path.join(process.cwd(), "blog", "index.html"),
    generatedEntryCount: 1,
    copiedImageFileCount: 0,
    blocked: false,
    failureReasons: [],
    spellcheckFindings: [],
    piiFindings: [],
    ...(overrides || {}),
  };
}

function createTestDependencies(overrides) {
  const defaults = {
    readIgnoreList() {
      return new Set();
    },
    createSpellcheckScanner() {
      return { name: "spellcheckScanner" };
    },
    createPiiScanner() {
      return { name: "piiScanner" };
    },
    formatScanReport() {
      return "SCAN REPORT";
    },
    generateBlogSite() {
      return createGenerationResult();
    },
  };

  return { ...defaults, ...(overrides || {}) };
}

test("runCli creates both scanners and includes the scan report by default", async () => {
  const projectRoot = path.join(process.cwd(), "fixture-root");
  const readPaths = [];
  let generationOptions = null;
  const dependencies = createTestDependencies({
    readIgnoreList(ignorePath) {
      readPaths.push(ignorePath);
      return new Set();
    },
    generateBlogSite(options) {
      generationOptions = options;
      return createGenerationResult({
        outputDirectoryPath: path.join(projectRoot, "blog"),
        indexOutputPath: path.join(projectRoot, "blog", "index.html"),
      });
    },
  });

  const result = await runCli([], { BLOG_PROJECT_ROOT: projectRoot }, dependencies);

  assert.equal(result.exitCode, 0);
  assert.deepEqual(readPaths, [
    path.join(projectRoot, "spellcheck-ignore.txt"),
    path.join(projectRoot, "pii-ignore.txt"),
  ]);
  assert.equal(generationOptions.spellcheckScanner.name, "spellcheckScanner");
  assert.equal(generationOptions.piiScanner.name, "piiScanner");
  assert.match(result.output, /Generated blog site in blog/);
  assert.match(result.output, /SCAN REPORT/);
});

test("runCli skips scanner setup when both scanners are skipped", async () => {
  const projectRoot = path.join(process.cwd(), "fixture-root");
  let scannerSetupCalls = 0;
  let generationOptions = null;
  const dependencies = createTestDependencies({
    readIgnoreList() {
      scannerSetupCalls += 1;
      return new Set();
    },
    createSpellcheckScanner() {
      scannerSetupCalls += 1;
      return { name: "spellcheckScanner" };
    },
    createPiiScanner() {
      scannerSetupCalls += 1;
      return { name: "piiScanner" };
    },
    generateBlogSite(options) {
      generationOptions = options;
      return createGenerationResult();
    },
  });

  const result = await runCli(
    ["--skip-spellcheck", "--skip-pii"],
    { BLOG_PROJECT_ROOT: projectRoot },
    dependencies
  );

  assert.equal(result.exitCode, 0);
  assert.equal(scannerSetupCalls, 0);
  assert.equal(generationOptions.spellcheckScanner, null);
  assert.equal(generationOptions.piiScanner, null);
});

test("runCli returns a nonzero exit code when the generator blocks the build", async () => {
  const dependencies = createTestDependencies({
    generateBlogSite() {
      return createGenerationResult({
        blocked: true,
        failureReasons: ["person-name warnings with --fail-on-pii"],
        generatedEntryCount: 0,
      });
    },
  });

  const result = await runCli(["--fail-on-pii"], {}, dependencies);

  assert.equal(result.exitCode, 1);
  assert.match(result.output, /Build blocked: person-name warnings with --fail-on-pii/);
});

test("runCli reports option errors before generating", async () => {
  let generatorCalls = 0;
  const dependencies = createTestDependencies({
    generateBlogSite() {
      generatorCalls += 1;
      return createGenerationResult();
    },
  });

  const result = await runCli(["--skip-pii", "--fail-on-pii"], {}, dependencies);

  assert.equal(result.exitCode, 1);
  assert.equal(generatorCalls, 0);
  assert.match(result.output, /cannot be used together/);
});

test("runCli shows help without generating", async () => {
  let generatorCalls = 0;
  const dependencies = createTestDependencies({
    generateBlogSite() {
      generatorCalls += 1;
      return createGenerationResult();
    },
  });

  const result = await runCli(["--help"], {}, dependencies);

  assert.equal(result.exitCode, 0);
  assert.equal(generatorCalls, 0);
  assert.match(result.output, /Usage:/);
});

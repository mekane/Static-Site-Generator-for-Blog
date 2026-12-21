const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const { buildPreviewOutput, runPreview } = require("../src/cli/preview-blog");

test("buildPreviewOutput appends the opened URL", () => {
  const output = buildPreviewOutput("BUILD OUTPUT", { url: "file:///blog/index.html" });
  assert.match(output, /BUILD OUTPUT\n\nPreview opened: file:\/\/\/blog\/index\.html/);
});

test("runPreview builds first and then opens the generated index", async () => {
  const events = [];
  const indexOutputPath = path.join(process.cwd(), "blog", "index.html");
  const generationResult = {
    exitCode: 0,
    output: "BUILD OUTPUT",
    result: { indexOutputPath },
  };

  const result = await runPreview([], {}, {
    executeGenerate(args, environment) {
      events.push({ name: "generate", args, environment });
      return generationResult;
    },
    openBrowser(filePath) {
      events.push({ name: "open", filePath });
      return { url: "file:///blog/index.html" };
    },
  });

  assert.equal(result.exitCode, 0);
  assert.deepEqual(events.map((event) => event.name), ["generate", "open"]);
  assert.equal(events[1].filePath, indexOutputPath);
  assert.match(result.output, /BUILD OUTPUT/);
  assert.match(result.output, /Preview opened: file:\/\/\/blog\/index\.html/);
});

test("runPreview does not open a browser when generation fails", async () => {
  let browserWasOpened = false;
  const result = await runPreview([], {}, {
    executeGenerate() {
      return { exitCode: 1, output: "BUILD FAILED" };
    },
    openBrowser() {
      browserWasOpened = true;
      return { url: "unused" };
    },
  });

  assert.equal(result.exitCode, 1);
  assert.equal(browserWasOpened, false);
  assert.match(result.output, /BUILD FAILED/);
});

test("runPreview reports browser launch errors", async () => {
  const result = await runPreview([], {}, {
    executeGenerate() {
      return {
        exitCode: 0,
        output: "BUILD OUTPUT",
        result: { indexOutputPath: path.join(process.cwd(), "blog", "index.html") },
      };
    },
    openBrowser() {
      throw new Error("browser unavailable");
    },
  });

  assert.equal(result.exitCode, 1);
  assert.match(result.output, /Preview failed: browser unavailable/);
});

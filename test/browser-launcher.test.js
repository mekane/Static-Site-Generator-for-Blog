const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const { createBrowserCommand, openBrowser } = require("../src/lib/browser-launcher");

function createSpawnRecorder() {
  const calls = [];
  let unrefCount = 0;

  return {
    calls,
    get unrefCount() {
      return unrefCount;
    },
    spawn(command, args, options) {
      calls.push({ command, args, options });
      return {
        unref() {
          unrefCount += 1;
        },
      };
    },
  };
}

test("createBrowserCommand builds the Windows start command", () => {
  const command = createBrowserCommand("file:///C:/blog/index.html", "win32");
  assert.deepEqual(command, {
    command: "cmd",
    args: ["/c", "start", "", "file:///C:/blog/index.html"],
  });
});

test("createBrowserCommand builds macOS and Linux commands", () => {
  assert.deepEqual(createBrowserCommand("file:///blog/index.html", "darwin"), {
    command: "open",
    args: ["file:///blog/index.html"],
  });
  assert.deepEqual(createBrowserCommand("file:///blog/index.html", "linux"), {
    command: "xdg-open",
    args: ["file:///blog/index.html"],
  });
});

test("createBrowserCommand rejects unsupported platforms", () => {
  assert.throws(
    () => createBrowserCommand("file:///blog/index.html", "freebsd"),
    /Unsupported platform for browser preview/
  );
});

test("openBrowser resolves the file URL and launches the browser process", () => {
  const recorder = createSpawnRecorder();
  const result = openBrowser("blog/index.html", {
    platform: "win32",
    spawn: recorder.spawn,
  });

  const expectedUrl = pathToFileURL(path.resolve("blog/index.html")).href;

  assert.equal(result.url, expectedUrl);
  assert.equal(recorder.calls.length, 1);
  assert.equal(recorder.calls[0].command, "cmd");
  assert.deepEqual(recorder.calls[0].args, ["/c", "start", "", expectedUrl]);
  assert.equal(recorder.calls[0].options.detached, true);
  assert.equal(recorder.unrefCount, 1);
});

test("openBrowser propagates spawn errors", () => {
  assert.throws(
    () => openBrowser("blog/index.html", {
      platform: "linux",
      spawn() {
        throw new Error("spawn failed");
      },
    }),
    /spawn failed/
  );
});

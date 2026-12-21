const { spawn: defaultSpawn } = require("node:child_process");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

function createBrowserCommand(url, platform) {
  if (platform === "win32") {
    return {
      command: "cmd",
      args: ["/c", "start", "", url],
    };
  }

  if (platform === "darwin") {
    return {
      command: "open",
      args: [url],
    };
  }

  if (platform === "linux") {
    return {
      command: "xdg-open",
      args: [url],
    };
  }

  throw new Error(`Unsupported platform for browser preview: ${platform}`);
}

function openBrowser(filePath, options) {
  const settings = options || {};
  const platform = settings.platform || process.platform;
  const spawnProcess = settings.spawn || defaultSpawn;
  const resolvedPath = path.resolve(filePath);
  const url = pathToFileURL(resolvedPath).href;
  const browserCommand = createBrowserCommand(url, platform);
  const childProcess = spawnProcess(browserCommand.command, browserCommand.args, {
    detached: true,
    stdio: "ignore",
    windowsHide: true,
  });

  if (childProcess && typeof childProcess.unref === "function") {
    childProcess.unref();
  }

  return {
    url,
    command: browserCommand.command,
    args: browserCommand.args,
  };
}

module.exports = {
  createBrowserCommand,
  openBrowser,
};

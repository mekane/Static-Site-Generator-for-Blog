#!/usr/bin/env node

const { runCli } = require("./generate-blog");
const { openBrowser } = require("../lib/browser-launcher");

function buildPreviewOutput(generationOutput, browserResult) {
  return [
    generationOutput,
    "",
    `Preview opened: ${browserResult.url}`,
  ].join("\n");
}

async function runPreview(argumentsVector, environment, dependencies) {
  const settings = dependencies || {};
  const executeGenerate = settings.executeGenerate || runCli;
  const launchBrowser = settings.openBrowser || openBrowser;
  const env = environment || process.env;
  const args = Array.isArray(argumentsVector) ? argumentsVector : [];

  try {
    const generationResult = await executeGenerate(args, env);

    if (generationResult.exitCode !== 0 || !generationResult.result) {
      return generationResult;
    }

    const browserResult = launchBrowser(generationResult.result.indexOutputPath, {
      platform: env.OVERRIDE_BROWSER_PLATFORM || undefined,
    });

    return {
      exitCode: 0,
      output: buildPreviewOutput(generationResult.output, browserResult),
      result: generationResult.result,
      browserResult,
    };
  } catch (error) {
    const message = error && error.message ? error.message : String(error);
    return {
      exitCode: 1,
      output: `Preview failed: ${message}`,
      error,
    };
  }
}

async function main() {
  const previewResult = await runPreview(process.argv.slice(2), process.env);
  const stream = previewResult.exitCode === 0 ? console.log : console.error;
  stream(previewResult.output);
  process.exitCode = previewResult.exitCode;
}

if (require.main === module) {
  main().catch((error) => {
    const message = error && error.message ? error.message : String(error);
    console.error(`Preview failed: ${message}`);
    process.exitCode = 1;
  });
}

module.exports = {
  buildPreviewOutput,
  main,
  runPreview,
};

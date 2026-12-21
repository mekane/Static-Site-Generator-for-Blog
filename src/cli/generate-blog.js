#!/usr/bin/env node

const path = require("path");
const { generateBlogSite } = require("../lib/site-generator");

function runCli(argumentsVector, environment) {
  const args = Array.isArray(argumentsVector) ? argumentsVector : [];
  const env = environment || process.env;
  const projectRoot = env.BLOG_PROJECT_ROOT ? path.resolve(env.BLOG_PROJECT_ROOT) : process.cwd();
  const contentDirectory = args[0] || "content";
  const outputDirectory = args[1] || "blog";

  try {
    const result = generateBlogSite({
      projectRoot,
      contentDirectory,
      outputDirectory,
    });

    const outputLabel = path.relative(projectRoot, result.outputDirectoryPath) || ".";
    const indexLabel = path.relative(projectRoot, result.indexOutputPath) || "index.html";
    const lines = [
      `Generated blog site in ${outputLabel}`,
      `- Entries: ${result.generatedEntryCount}`,
      `- Images copied: ${result.copiedImageFileCount}`,
      `- Index: ${indexLabel}`,
    ];

    return {
      exitCode: 0,
      output: lines.join("\n"),
      result,
    };
  } catch (error) {
    const message = error && error.message ? error.message : String(error);
    return {
      exitCode: 1,
      output: `Blog generation failed: ${message}`,
      error,
    };
  }
}

function main() {
  const cliResult = runCli(process.argv.slice(2), process.env);
  const stream = cliResult.exitCode === 0 ? console.log : console.error;
  stream(cliResult.output);
  process.exitCode = cliResult.exitCode;
}

if (require.main === module) {
  main();
}

module.exports = {
  main,
  runCli,
};


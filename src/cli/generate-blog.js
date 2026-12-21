#!/usr/bin/env node

const path = require("path");
const { HELP_TEXT, parseCommandLineOptions } = require("../lib/command-line-options");
const { readIgnoreList } = require("../lib/ignore-list");
const { createSpellcheckScanner } = require("../lib/spellcheck-scanner");
const { createPiiScanner } = require("../lib/pii-scanner");
const { formatScanReport } = require("../lib/scan-report");
const { generateBlogSite } = require("../lib/site-generator");

function getProjectRoot(environment) {
  return environment && environment.BLOG_PROJECT_ROOT
    ? path.resolve(environment.BLOG_PROJECT_ROOT)
    : process.cwd();
}

function createDependencies(overrides) {
  return {
    parseCommandLineOptions,
    readIgnoreList,
    createSpellcheckScanner,
    createPiiScanner,
    formatScanReport,
    generateBlogSite,
    ...(overrides || {}),
  };
}

async function createScanners(options, projectRoot, dependencies) {
  let spellcheckScanner = null;
  let piiScanner = null;

  if (!options.skipSpellcheck) {
    const ignoredWords = await dependencies.readIgnoreList(
      path.join(projectRoot, "spellcheck-ignore.txt")
    );
    spellcheckScanner = await Promise.resolve(
      dependencies.createSpellcheckScanner({ ignoredWords })
    );
  }

  if (!options.skipPii) {
    const ignoredNames = await dependencies.readIgnoreList(
      path.join(projectRoot, "pii-ignore.txt")
    );
    piiScanner = await dependencies.createPiiScanner({ ignoredNames });
  }

  return { spellcheckScanner, piiScanner };
}

function buildSuccessOutput(options, result, dependencies, projectRoot) {
  const outputLabel = path.relative(projectRoot, result.outputDirectoryPath) || ".";
  const indexLabel = path.relative(projectRoot, result.indexOutputPath) || "index.html";
  const lines = [
    `Generated blog site in ${outputLabel}`,
    `- Entries: ${result.generatedEntryCount}`,
    `- Images copied: ${result.copiedImageFileCount}`,
    `- Index: ${indexLabel}`,
  ];

  if (result.blocked) {
    lines.push(`Build blocked: ${result.failureReasons.join("; ")}`);
  }

  const scanReport = dependencies.formatScanReport(result, options);
  if (scanReport) {
    lines.push("", scanReport);
  }

  return lines.join("\n");
}

async function runCli(argumentsVector, environment, dependencyOverrides) {
  const dependencies = createDependencies(dependencyOverrides);
  const args = Array.isArray(argumentsVector) ? argumentsVector : [];
  const env = environment || process.env;

  try {
    const options = dependencies.parseCommandLineOptions(args);

    if (options.showHelp) {
      return {
        exitCode: 0,
        output: HELP_TEXT,
        result: null,
        options,
      };
    }

    if (options.errors.length > 0) {
      return {
        exitCode: 1,
        output: `Blog generation failed:\n- ${options.errors.join("\n- ")}`,
        errors: options.errors,
        options,
      };
    }

    const projectRoot = getProjectRoot(env);
    const scanners = await createScanners(options, projectRoot, dependencies);
    const result = dependencies.generateBlogSite({
      projectRoot,
      contentDirectory: options.contentDirectory,
      outputDirectory: options.outputDirectory,
      spellcheckScanner: scanners.spellcheckScanner,
      piiScanner: scanners.piiScanner,
      failOnSpellcheck: options.failOnSpellcheck,
      failOnPii: options.failOnPii,
    });

    return {
      exitCode: result.blocked ? 1 : 0,
      output: buildSuccessOutput(options, result, dependencies, projectRoot),
      result,
      options,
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

async function main() {
  const cliResult = await runCli(process.argv.slice(2), process.env);
  const stream = cliResult.exitCode === 0 ? console.log : console.error;
  stream(cliResult.output);
  process.exitCode = cliResult.exitCode;
}

if (require.main === module) {
  main().catch((error) => {
    const message = error && error.message ? error.message : String(error);
    console.error(`Blog generation failed: ${message}`);
    process.exitCode = 1;
  });
}

module.exports = {
  buildSuccessOutput,
  createDependencies,
  createScanners,
  getProjectRoot,
  main,
  runCli,
};

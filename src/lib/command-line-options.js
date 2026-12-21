const HELP_TEXT = [
  "Usage:",
  "  node src/cli/generate-blog.js [content-directory] [output-directory] [options]",
  "",
  "Options:",
  "  --skip-spellcheck   Skip the spellcheck scan.",
  "  --fail-on-spellcheck",
  "                      Fail the build without writing output if spellcheck warnings are found.",
  "  --skip-pii          Skip the person-name scan.",
  "  --fail-on-pii       Fail the build without writing output if person-name warnings are found.",
  "  --help, -h          Show this help message.",
].join("\n");

function createDefaultOptions() {
  return {
    contentDirectory: "content",
    outputDirectory: "blog",
    skipSpellcheck: false,
    failOnSpellcheck: false,
    skipPii: false,
    failOnPii: false,
    showHelp: false,
    errors: [],
  };
}

function parseCommandLineOptions(argumentsVector) {
  const args = Array.isArray(argumentsVector) ? argumentsVector : [];
  const options = createDefaultOptions();
  const positionals = [];

  if (args.includes("--help") || args.includes("-h")) {
    options.showHelp = true;
    return options;
  }

  for (const argument of args) {
    switch (argument) {
      case "--skip-spellcheck":
        options.skipSpellcheck = true;
        break;
      case "--fail-on-spellcheck":
        options.failOnSpellcheck = true;
        break;
      case "--skip-pii":
        options.skipPii = true;
        break;
      case "--fail-on-pii":
        options.failOnPii = true;
        break;
      default:
        if (String(argument).startsWith("-")) {
          options.errors.push(`Unknown option: ${argument}`);
        } else {
          positionals.push(argument);
        }
        break;
    }
  }

  if (positionals.length > 0) {
    options.contentDirectory = positionals[0];
  }
  if (positionals.length > 1) {
    options.outputDirectory = positionals[1];
  }
  if (positionals.length > 2) {
    options.errors.push(`Unexpected argument: ${positionals[2]}`);
  }

  if (options.skipSpellcheck && options.failOnSpellcheck) {
    options.errors.push("--skip-spellcheck and --fail-on-spellcheck cannot be used together.");
  }
  if (options.skipPii && options.failOnPii) {
    options.errors.push("--skip-pii and --fail-on-pii cannot be used together.");
  }

  return options;
}

module.exports = {
  HELP_TEXT,
  createDefaultOptions,
  parseCommandLineOptions,
};

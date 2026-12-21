const test = require("node:test");
const assert = require("node:assert/strict");

const {
  createDefaultOptions,
  parseCommandLineOptions,
} = require("../src/lib/command-line-options");

test("parseCommandLineOptions returns defaults for no arguments", () => {
  assert.deepEqual(parseCommandLineOptions([]), createDefaultOptions());
});

test("parseCommandLineOptions reads positional directories and flags in any order", () => {
  const options = parseCommandLineOptions([
    "custom-content",
    "--skip-spellcheck",
    "custom-output",
    "--fail-on-pii",
  ]);

  assert.equal(options.contentDirectory, "custom-content");
  assert.equal(options.outputDirectory, "custom-output");
  assert.equal(options.skipSpellcheck, true);
  assert.equal(options.failOnPii, true);
  assert.equal(options.skipPii, false);
  assert.deepEqual(options.errors, []);
});

test("parseCommandLineOptions recognizes the short pii flags", () => {
  const options = parseCommandLineOptions(["--skip-pii"]);
  assert.equal(options.skipPii, true);

  const failOptions = parseCommandLineOptions(["--fail-on-pii"]);
  assert.equal(failOptions.failOnPii, true);
});

test("parseCommandLineOptions rejects mutually exclusive spellcheck flags", () => {
  const options = parseCommandLineOptions(["--skip-spellcheck", "--fail-on-spellcheck"]);
  assert.match(
    options.errors.join("\n"),
    /--skip-spellcheck and --fail-on-spellcheck cannot be used together/
  );
});

test("parseCommandLineOptions rejects mutually exclusive pii flags", () => {
  const options = parseCommandLineOptions(["--skip-pii", "--fail-on-pii"]);
  assert.match(
    options.errors.join("\n"),
    /--skip-pii and --fail-on-pii cannot be used together/
  );
});

test("parseCommandLineOptions reports unknown options and extra positionals", () => {
  const options = parseCommandLineOptions(["--unknown-flag", "one", "two", "three"]);
  assert.match(options.errors.join("\n"), /Unknown option: --unknown-flag/);
  assert.match(options.errors.join("\n"), /Unexpected argument: three/);
});

test("parseCommandLineOptions recognizes help", () => {
  const longHelp = parseCommandLineOptions(["--help"]);
  const shortHelp = parseCommandLineOptions(["-h"]);

  assert.equal(longHelp.showHelp, true);
  assert.equal(shortHelp.showHelp, true);
  assert.deepEqual(longHelp.errors, []);
});

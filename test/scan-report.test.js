const test = require("node:test");
const assert = require("node:assert/strict");

const { formatScanReport } = require("../src/lib/scan-report");

test("formatScanReport creates separate warning sections", () => {
  const report = formatScanReport(
    {
      spellcheckFindings: [
        {
          source: "content/2026/index.md",
          value: "mispelled",
          count: 1,
          suggestions: ["misspelled"],
        },
      ],
      piiFindings: [
        {
          source: "content/2026/index.md",
          value: "Jane Doe",
          count: 2,
        },
      ],
    },
    { skipSpellcheck: false, skipPii: false }
  );

  assert.match(report, /== Spellcheck warnings ==/);
  assert.match(report, /content\/2026\/index\.md: possible spelling error "mispelled"/);
  assert.match(report, /suggestions: misspelled/);
  assert.match(report, /== PII scan warnings ==/);
  assert.match(report, /content\/2026\/index\.md: possible person name "Jane Doe" \(2 occurrences\)/);
});

test("formatScanReport reports no issues when findings are empty", () => {
  const report = formatScanReport(
    { spellcheckFindings: [], piiFindings: [] },
    { skipSpellcheck: false, skipPii: false }
  );

  assert.match(report, /== Spellcheck warnings ==\nNo issues found\./);
  assert.match(report, /== PII scan warnings ==\nNo issues found\./);
});

test("formatScanReport omits sections for skipped scanners", () => {
  const report = formatScanReport(
    {
      spellcheckFindings: [{ source: "a.md", value: "bad", count: 1, suggestions: [] }],
      piiFindings: [{ source: "a.md", value: "Jane Doe", count: 1 }],
    },
    { skipSpellcheck: true, skipPii: true }
  );

  assert.equal(report, "");
});

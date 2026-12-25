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
      contentWarnings: [
        {
          source: "content/2026/index.md",
          value: "{: .small .wrap",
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
  assert.match(report, /== Content warnings ==/);
  assert.match(report, /content\/2026\/index\.md: malformed image attribute list "\{: \.small \.wrap" \(missing closing "\}"\)/);
});

test("formatScanReport reports no issues when findings are empty", () => {
  const report = formatScanReport(
    { spellcheckFindings: [], piiFindings: [], contentWarnings: [] },
    { skipSpellcheck: false, skipPii: false }
  );

  assert.match(report, /== Spellcheck warnings ==\nNo issues found\./);
  assert.match(report, /== PII scan warnings ==\nNo issues found\./);
  assert.match(report, /== Content warnings ==\nNo issues found\./);
});

test("formatScanReport omits sections for skipped scanners but keeps content warnings", () => {
  const report = formatScanReport(
    {
      spellcheckFindings: [{ source: "a.md", value: "bad", count: 1, suggestions: [] }],
      piiFindings: [{ source: "a.md", value: "Jane Doe", count: 1 }],
      contentWarnings: [{ source: "a.md", value: "{: .small" }],
    },
    { skipSpellcheck: true, skipPii: true }
  );

  assert.doesNotMatch(report, /== Spellcheck warnings ==|== PII scan warnings ==/);
  assert.match(report, /== Content warnings ==/);
  assert.match(report, /a\.md: malformed image attribute list "\{: \.small"/);
});

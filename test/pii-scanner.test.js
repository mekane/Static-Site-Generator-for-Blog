const test = require("node:test");
const assert = require("node:assert/strict");

const { cleanPersonName } = require("../src/lib/pii-scanner");
const { createPiiScanner } = require("../src/lib/pii-scanner");

function createFakeNlp(names) {
  return function fakeNlp() {
    return {
      people() {
        return {
          out(format) {
            assert.equal(format, "array");
            return names;
          },
        };
      },
      places() {
        throw new Error("places() should not be called");
      },
      organizations() {
        throw new Error("organizations() should not be called");
      },
      topics() {
        throw new Error("topics() should not be called");
      },
    };
  };
}

test("cleanPersonName removes surrounding punctuation and quotes", () => {
  assert.equal(cleanPersonName('  "Jane Doe."  '), "Jane Doe");
  assert.equal(cleanPersonName(null), "");
});

test("createPiiScanner reports unique person names with occurrence count", async () => {
  const fakeNlp = createFakeNlp(["Jane Doe.", "jane doe", "John Smith"]);
  const scanner = await createPiiScanner({
    nlp: fakeNlp,
    ignoredNames: new Set(["john smith"]),
  });

  const findings = scanner.scan("Some text", { source: "content/2026/index.md" });

  assert.deepEqual(findings, [
    {
      type: "person-name",
      value: "Jane Doe",
      normalizedValue: "jane doe",
      count: 2,
      source: "content/2026/index.md",
    },
  ]);
});

test("createPiiScanner with compromise flags person names but not places", async () => {
  const scanner = await createPiiScanner();
  const findings = scanner.scan("Jane Doe visited Paris.", { source: "content/2026/index.md" });

  assert.equal(findings.length, 1);
  assert.equal(findings[0].type, "person-name");
  assert.equal(findings[0].value, "Jane Doe");
  assert.equal(findings.some((finding) => finding.value === "Paris"), false);
});

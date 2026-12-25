function describeCount(count) {
  return count > 1 ? ` (${count} occurrences)` : "";
}

function formatSpellcheckFinding(finding) {
  const source = finding.source || "unknown source";
  const suggestions = Array.isArray(finding.suggestions) ? finding.suggestions : [];
  const suggestionText = suggestions.length > 0
    ? `; suggestions: ${suggestions.join(", ")}`
    : "";

  return `- ${source}: possible spelling error "${finding.value}"${describeCount(finding.count)}${suggestionText}`;
}

function formatPiiFinding(finding) {
  const source = finding.source || "unknown source";
  return `- ${source}: possible person name "${finding.value}"${describeCount(finding.count)}`;
}

function formatContentWarning(warning) {
  const source = warning.source || "unknown source";
  return `- ${source}: malformed image attribute list "${warning.value}" (missing closing "}")`;
}

function formatSection(title, findings, formatFinding) {
  const lines = [`== ${title} ==`];

  if (!findings || findings.length === 0) {
    lines.push("No issues found.");
    return lines.join("\n");
  }

  for (const finding of findings) {
    lines.push(formatFinding(finding));
  }

  return lines.join("\n");
}

function formatScanReport(result, options) {
  const settings = options || {};
  const sections = [];

  if (!settings.skipSpellcheck) {
    sections.push(formatSection(
      "Spellcheck warnings",
      result && result.spellcheckFindings,
      formatSpellcheckFinding
    ));
  }

  if (!settings.skipPii) {
    sections.push(formatSection(
      "PII scan warnings",
      result && result.piiFindings,
      formatPiiFinding
    ));
  }

  sections.push(formatSection(
    "Content warnings",
    result && result.contentWarnings,
    formatContentWarning
  ));

  return sections.join("\n\n");
}

module.exports = {
  describeCount,
  formatContentWarning,
  formatPiiFinding,
  formatScanReport,
  formatSection,
  formatSpellcheckFinding,
};

const fs = require("fs");

function normalizeIgnoreTerm(value) {
  return String(value == null ? "" : value).trim().toLowerCase();
}

function readIgnoreList(filePath) {
  const ignoredTerms = new Set();

  if (!filePath || !fs.existsSync(filePath)) {
    return ignoredTerms;
  }

  if (!fs.statSync(filePath).isFile()) {
    return ignoredTerms;
  }

  const fileContents = fs.readFileSync(filePath, "utf8");
  for (const line of fileContents.replace(/\r\n/g, "\n").split("\n")) {
    const normalizedTerm = normalizeIgnoreTerm(line);
    if (normalizedTerm) {
      ignoredTerms.add(normalizedTerm);
    }
  }

  return ignoredTerms;
}

function isIgnored(ignoreSet, value) {
  if (!ignoreSet || typeof ignoreSet.has !== "function") {
    return false;
  }

  return ignoreSet.has(normalizeIgnoreTerm(value));
}

module.exports = {
  isIgnored,
  normalizeIgnoreTerm,
  readIgnoreList,
};

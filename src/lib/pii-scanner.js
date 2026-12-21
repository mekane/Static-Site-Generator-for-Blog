const { isIgnored, normalizeIgnoreTerm } = require("./ignore-list");

function cleanPersonName(value) {
  return String(value == null ? "" : value)
    .replace(/^[\s"'“”]+/, "")
    .replace(/[\s.,!?;:"'“”]+$/, "")
    .trim();
}

function collectPeople(peopleSelection) {
  if (Array.isArray(peopleSelection)) {
    return peopleSelection;
  }

  if (peopleSelection && typeof peopleSelection.out === "function") {
    return peopleSelection.out("array") || [];
  }

  return [];
}

async function createPiiScanner(options) {
  const settings = options || {};
  const ignoredNames = settings.ignoredNames || new Set();

  let nlp = settings.nlp;
  if (!nlp) {
    const compromiseModule = await import("compromise");
    nlp = compromiseModule.default || compromiseModule;
  }

  return {
    scan(text, context) {
      const source = context && context.source ? context.source : "";
      const document = nlp(String(text == null ? "" : text));
      const peopleSelection = document && typeof document.people === "function"
        ? document.people()
        : null;
      const findingsByValue = new Map();

      for (const rawName of collectPeople(peopleSelection)) {
        const personName = cleanPersonName(rawName);
        const normalizedName = normalizeIgnoreTerm(personName);

        if (!normalizedName || isIgnored(ignoredNames, normalizedName)) {
          continue;
        }

        let finding = findingsByValue.get(normalizedName);
        if (!finding) {
          finding = {
            type: "person-name",
            value: personName,
            normalizedValue: normalizedName,
            count: 0,
            source,
          };
          findingsByValue.set(normalizedName, finding);
        }

        finding.count += 1;
      }

      return Array.from(findingsByValue.values());
    },
  };
}

module.exports = {
  cleanPersonName,
  collectPeople,
  createPiiScanner,
};

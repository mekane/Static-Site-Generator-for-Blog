const { isIgnored, normalizeIgnoreTerm } = require("./ignore-list");

function extractWords(text) {
  return String(text == null ? "" : text).match(/[A-Za-z]+(?:['’][A-Za-z]+)?/g) || [];
}

function createSpellcheckScanner(options) {
  const settings = options || {};
  const ignoredWords = settings.ignoredWords || new Set();

  let dictionary = settings.dictionary;
  if (!dictionary) {
    const TypoConstructor = settings.typoConstructor || require("typo-js");
    dictionary = new TypoConstructor("en_US");
  }

  return {
    scan(text, context) {
      const source = context && context.source ? context.source : "";
      const findingsByValue = new Map();

      for (const word of extractWords(text)) {
        const normalizedWord = normalizeIgnoreTerm(word);
        if (!normalizedWord || normalizedWord.length < 2) {
          continue;
        }

        if (isIgnored(ignoredWords, normalizedWord)) {
          continue;
        }

        if (dictionary.check(word)) {
          continue;
        }

        let finding = findingsByValue.get(normalizedWord);
        if (!finding) {
          const suggestions = typeof dictionary.suggest === "function"
            ? dictionary.suggest(word, 5) || []
            : [];

          finding = {
            type: "spelling",
            value: word,
            normalizedValue: normalizedWord,
            count: 0,
            suggestions: suggestions.slice(0, 5).map(String),
            source,
          };
          findingsByValue.set(normalizedWord, finding);
        }

        finding.count += 1;
      }

      return Array.from(findingsByValue.values());
    },
  };
}

module.exports = {
  createSpellcheckScanner,
  extractWords,
};

function removeFencedCodeBlocks(text) {
  return text.replace(/^[ \t]*(`{3,}|~{3,})[\s\S]*?^[ \t]*\1[ \t]*$/gm, "");
}

function replaceMarkdownImageWithVisibleText(match, altText, doubleQuotedTitle, singleQuotedTitle) {
  const captionTitle = doubleQuotedTitle ?? singleQuotedTitle;
  return captionTitle ? `${altText} ${captionTitle}` : altText;
}

function removeMarkdownLinksAndImages(text) {
  return text
    .replace(
      /!\[([^\]]*)\]\(\s*(?:<[^>]*>|[^)\s]+)(?:\s+(?:"([^"]*)"|'([^']*)'))?\s*\)/g,
      replaceMarkdownImageWithVisibleText
    )
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}\[[^\]]+\]:\s*\S+.*$/gm, "");
}

function removeInlineCode(text) {
  return text.replace(/`[^`\n]*`/g, "");
}

const IMAGE_WITH_OPTIONAL_LINK_PATTERN =
  "\\[?[ \\t]*!\\[[^\\]]*\\]\\([^)\\n]*\\)(?:\\]\\([^)\\n]*\\))?";

function removeImageAttributeLists(text) {
  return text
    .replace(
      new RegExp(`(${IMAGE_WITH_OPTIONAL_LINK_PATTERN})[ \\t]*\\{:[^}\\n]*\\}`, "g"),
      "$1"
    )
    .replace(
      new RegExp(`(${IMAGE_WITH_OPTIONAL_LINK_PATTERN})[ \\t]*\\{:[^\\n}]*`, "g"),
      "$1"
    )
    .replace(/[ \t]*\{:[^}\n]*\}/g, "");
}

function removeUrlsAndHtml(text) {
  return text
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<\/?[^>\n]+>/g, "")
    .replace(/https?:\/\/[^\s<>"')]+/gi, "");
}

function removeMarkdownStructure(text) {
  return text
    .replace(/^\s{0,3}(?:[-*_]\s*){3,}$/gm, "")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s{0,3}>\s?/gm, "")
    .replace(/^(\s*)(?:[-+*]|\d+[.)])\s+/gm, "$1")
    .replace(/^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/gm, "")
    .replace(/\|/g, " ");
}

function removeEmphasisMarkers(text) {
  return text
    .replace(/\\([\\`*_{}\[\]()#+\-.!])/g, "$1")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/~~(.*?)~~/g, "$1")
    .replace(/(^|[^\w])\*([^*\n]+)\*(?!\w)/g, "$1$2")
    .replace(/(^|[^\w])_([^_\n]+)_(?!\w)/g, "$1$2");
}

function extractPlainTextFromMarkdown(markdownSource) {
  let text = String(markdownSource == null ? "" : markdownSource).replace(/\r\n/g, "\n");

  text = removeFencedCodeBlocks(text);
  text = removeInlineCode(text);
  text = removeImageAttributeLists(text);
  text = removeMarkdownLinksAndImages(text);
  text = removeUrlsAndHtml(text);
  text = removeMarkdownStructure(text);
  text = removeEmphasisMarkers(text);

  return text.replace(/\s+/g, " ").trim();
}

module.exports = {
  extractPlainTextFromMarkdown,
  removeEmphasisMarkers,
  removeFencedCodeBlocks,
  removeImageAttributeLists,
  removeMarkdownLinksAndImages,
  removeMarkdownStructure,
  removeUrlsAndHtml,
};

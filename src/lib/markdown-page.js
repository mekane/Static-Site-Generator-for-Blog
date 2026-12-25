const { marked } = require("marked");

const HEADING_PATTERN = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const IMAGE_SIZE_TOKENS = new Map([
  ["small", "image-size-small"],
  ["sm", "image-size-small"],
  ["medium", "image-size-medium"],
  ["med", "image-size-medium"],
  ["large", "image-size-large"],
  ["lg", "image-size-large"],
]);
const IMAGE_ALIGNMENT_TOKENS = new Map([
  ["center", "image-align-center"],
  ["left", "image-align-left"],
  ["right", "image-align-right"],
]);
const IMAGE_FLOW_TOKENS = new Map([
  ["wrap", "image-flow-wrap"],
  ["flow", "image-flow-wrap"],
  ["inline", "image-flow-wrap"],
  ["break", "image-flow-break"],
  ["no-wrap", "image-flow-break"],
  ["nowrap", "image-flow-break"],
]);
const LOCAL_IMAGE_DIRECTORY_PREFIX = "img/";
const NON_LOCAL_SOURCE_PATTERN = /^(?:[A-Za-z][A-Za-z\d+.-]*:|\/\/|\/|#)/;

function escapeHtmlAttribute(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtmlText(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function stripMarkdownFormatting(text) {
  return String(text)
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/[*_~]/g, "")
    .trim();
}

function slugifyHeading(text) {
  const normalized = stripMarkdownFormatting(text)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

  return normalized || "section";
}

function createUniqueSlugFactory() {
  const usedSlugCounts = new Map();

  return function createUniqueSlug(text) {
    const baseSlug = slugifyHeading(text);
    const seenCount = usedSlugCounts.get(baseSlug) || 0;
    usedSlugCounts.set(baseSlug, seenCount + 1);

    if (seenCount === 0) {
      return baseSlug;
    }

    return `${baseSlug}-${seenCount + 1}`;
  };
}

function forEachUnfencedLine(lines, visitLine) {
  let activeFenceMarker = null;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const fenceMatch = line.match(/^(```+|~~~+)/);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      if (activeFenceMarker === null) {
        activeFenceMarker = marker;
      } else if (activeFenceMarker === marker) {
        activeFenceMarker = null;
      }
      continue;
    }

    if (activeFenceMarker !== null) {
      continue;
    }

    visitLine(line, index);
  }
}

function findFirstTopLevelHeadingIndex(markdownSource) {
  const lines = String(markdownSource).replace(/\r\n/g, "\n").split("\n");
  let headingIndex = -1;

  forEachUnfencedLine(lines, (line, index) => {
    if (headingIndex === -1 && /^#\s+/.test(line)) {
      headingIndex = index;
    }
  });

  return { lines, headingIndex };
}

function extractPageTitle(markdownSource, fallbackTitle) {
  const { lines, headingIndex } = findFirstTopLevelHeadingIndex(markdownSource);
  if (headingIndex === -1) {
    return fallbackTitle;
  }

  const match = lines[headingIndex].match(/^#\s+(.*?)\s*#*\s*$/);
  const title = match ? stripMarkdownFormatting(match[1]) : "";
  return title || fallbackTitle;
}

function removeFirstTopLevelHeading(markdownSource) {
  const { lines, headingIndex } = findFirstTopLevelHeadingIndex(markdownSource);
  if (headingIndex === -1) {
    return lines.join("\n").replace(/^\n+/, "");
  }

  const remainingLines = lines.filter((line, index) => index !== headingIndex);
  return remainingLines.join("\n").replace(/^\n+/, "");
}

function extractNavigationItems(markdownSource) {
  const lines = String(markdownSource).replace(/\r\n/g, "\n").split("\n");
  const createUniqueSlug = createUniqueSlugFactory();
  const navigationItems = [];

  forEachUnfencedLine(lines, (line) => {
    const headingMatch = line.match(HEADING_PATTERN);
    if (!headingMatch) {
      return;
    }

    const level = headingMatch[1].length;
    if (level !== 2 && level !== 3) {
      return;
    }

    const text = stripMarkdownFormatting(headingMatch[2]);
    if (!text) {
      return;
    }

    navigationItems.push({
      level,
      text,
      id: createUniqueSlug(text),
    });
  });

  return navigationItems;
}

function normalizeLayoutToken(value) {
  return String(value == null ? "" : value).trim().toLowerCase();
}

function parseImageLayoutBody(body) {
  const layout = {
    sizeClass: null,
    alignmentClass: "image-align-center",
    flowClass: "image-flow-break",
  };

  const tokenPattern = /([.#]?[A-Za-z][A-Za-z0-9_-]*)(?:=(?:"([^"]*)"|'([^']*)'|([^\s}]+)))?/g;
  let tokenMatch;

  while ((tokenMatch = tokenPattern.exec(body)) !== null) {
    const rawKey = tokenMatch[1];
    const rawValue = tokenMatch[2] ?? tokenMatch[3] ?? tokenMatch[4];
    const key = normalizeLayoutToken(rawKey);
    const value = normalizeLayoutToken(rawValue);

    if (key.startsWith(".")) {
      const className = key.slice(1);
      if (IMAGE_SIZE_TOKENS.has(className)) {
        layout.sizeClass = IMAGE_SIZE_TOKENS.get(className);
        continue;
      }
      if (IMAGE_ALIGNMENT_TOKENS.has(className)) {
        layout.alignmentClass = IMAGE_ALIGNMENT_TOKENS.get(className);
        continue;
      }
      if (IMAGE_FLOW_TOKENS.has(className)) {
        layout.flowClass = IMAGE_FLOW_TOKENS.get(className);
      }
      continue;
    }

    if (key === "size" || key === "width") {
      if (IMAGE_SIZE_TOKENS.has(value)) {
        layout.sizeClass = IMAGE_SIZE_TOKENS.get(value);
      }
      continue;
    }

    if (key === "align") {
      if (IMAGE_ALIGNMENT_TOKENS.has(value)) {
        layout.alignmentClass = IMAGE_ALIGNMENT_TOKENS.get(value);
      }
      continue;
    }

    if (key === "flow") {
      if (IMAGE_FLOW_TOKENS.has(value)) {
        layout.flowClass = IMAGE_FLOW_TOKENS.get(value);
      }
    }
  }

  return layout;
}

function consumeImageAttributeList(rawText) {
  const text = String(rawText == null ? "" : rawText);
  const validMatch = text.match(/^\s*\{:\s*([^}]*)\s*\}/);
  if (validMatch) {
    return {
      layout: parseImageLayoutBody(validMatch[1]),
      matchedLength: validMatch[0].length,
      remainingRaw: text.slice(validMatch[0].length),
      malformed: false,
      raw: validMatch[0].trim(),
    };
  }

  const malformedMatch = text.match(/^\s*\{:[^\n}]*/);
  if (malformedMatch) {
    return {
      layout: getDefaultImageLayout(),
      matchedLength: malformedMatch[0].length,
      remainingRaw: text.slice(malformedMatch[0].length),
      malformed: true,
      raw: malformedMatch[0].trim(),
    };
  }

  return null;
}

function recordMalformedImageAttributeList(consumed, contentWarnings) {
  if (consumed && consumed.malformed && Array.isArray(contentWarnings)) {
    contentWarnings.push({ value: consumed.raw });
  }
}

function parseImageLayoutAttributeList(rawAttributeList) {
  const rawText = String(rawAttributeList == null ? "" : rawAttributeList);
  const consumed = consumeImageAttributeList(rawText);
  if (!consumed || consumed.malformed || consumed.remainingRaw.trim() !== "") {
    return null;
  }

  return consumed.layout;
}

function getDefaultImageLayout() {
  return {
    sizeClass: null,
    alignmentClass: "image-align-center",
    flowClass: "image-flow-break",
  };
}

function extractImageBlocks(tokens, contentWarnings) {
  if (!Array.isArray(tokens) || tokens.length === 0) {
    return null;
  }

  const imageBlocks = [];
  let index = 0;

  while (index < tokens.length) {
    const token = tokens[index];

    if (token && token.type === "text" && String(token.raw || "").trim() === "") {
      index += 1;
      continue;
    }

    if (!token || token.type !== "image") {
      return null;
    }

    let layout = getDefaultImageLayout();
    let nextIndex = index + 1;
    const nextToken = tokens[nextIndex];

    if (nextToken && nextToken.type === "text" && typeof nextToken.raw === "string") {
      const consumedLayout = consumeImageAttributeList(nextToken.raw);
      if (consumedLayout) {
        if (consumedLayout.remainingRaw.trim() !== "") {
          return null;
        }
        layout = consumedLayout.layout;
        recordMalformedImageAttributeList(consumedLayout, contentWarnings);
        nextIndex += 1;
      } else if (String(nextToken.raw).trim() !== "") {
        return null;
      } else {
        nextIndex += 1;
      }
    }

    imageBlocks.push({ imageToken: token, layout });
    index = nextIndex;
  }

  return imageBlocks.length > 0 ? imageBlocks : null;
}

function resolveContentImageSource(source) {
  const rawSource = String(source == null ? "" : source);
  const trimmedSource = rawSource.trim();
  if (
    !trimmedSource ||
    NON_LOCAL_SOURCE_PATTERN.test(trimmedSource) ||
    trimmedSource.toLowerCase().startsWith(LOCAL_IMAGE_DIRECTORY_PREFIX)
  ) {
    return rawSource;
  }

  return `${LOCAL_IMAGE_DIRECTORY_PREFIX}${trimmedSource}`;
}

function wrapImageInFullSizeLink(imageHtml, imageToken) {
  const resolvedSource = resolveContentImageSource(imageToken.href);
  if (/^data:/i.test(resolvedSource.trim())) {
    return imageHtml;
  }

  return `<a class="image-link" href="${escapeHtmlAttribute(resolvedSource)}" target="_blank" rel="noopener noreferrer">${imageHtml}</a>`;
}

function renderImageHtml(imageToken, layout) {
  const attributes = [
    `src="${escapeHtmlAttribute(resolveContentImageSource(imageToken.href))}"`,
    `alt="${escapeHtmlAttribute(imageToken.text || "")}"`,
  ];

  if (imageToken.title) {
    attributes.push(`title="${escapeHtmlAttribute(imageToken.title)}"`);
  }

  if (layout && layout.sizeClass) {
    attributes.push(`class="${layout.sizeClass}"`);
  }

  return `<img ${attributes.join(" ")}>`;
}

function renderImageBlock(imageToken, layout) {
  const wrapperClasses = ["image-block", layout.alignmentClass];
  if (layout.alignmentClass !== "image-align-center") {
    wrapperClasses.push(layout.flowClass);
  }

  const linkedImageHtml = wrapImageInFullSizeLink(renderImageHtml(imageToken, layout), imageToken);
  if (imageToken.title) {
    return `<figure class="${wrapperClasses.join(" ")}">${linkedImageHtml}<figcaption>${escapeHtmlText(imageToken.title)}</figcaption></figure>\n`;
  }

  return `<p class="${wrapperClasses.join(" ")}">${linkedImageHtml}</p>\n`;
}

function linkContainsImage(token) {
  return Boolean(
    token &&
    token.type === "link" &&
    Array.isArray(token.tokens) &&
    token.tokens.some((innerToken) => innerToken && innerToken.type === "image")
  );
}

function createMarkdownRenderer(navigationItems, contentWarnings) {
  const renderer = new marked.Renderer();
  const headingIdsByKey = new Map();

  for (const item of navigationItems) {
    const key = `${item.level}::${item.text}`;
    const existingIds = headingIdsByKey.get(key) || [];
    existingIds.push(item.id);
    headingIdsByKey.set(key, existingIds);
  }

  const usedIdsByKey = new Map();

  renderer.heading = function renderHeading(token) {
    const depth = token.depth;
    const text = this.parser.parseInline(token.tokens);
    const plainText = stripMarkdownFormatting(token.text || "");
    const key = `${depth}::${plainText}`;
    const availableIds = headingIdsByKey.get(key) || [];
    const usedCount = usedIdsByKey.get(key) || 0;
    const matchingId = availableIds[usedCount];
    usedIdsByKey.set(key, usedCount + 1);

    if ((depth === 2 || depth === 3) && matchingId) {
      return `<h${depth} id="${escapeHtmlAttribute(matchingId)}">${text}</h${depth}>\n`;
    }

    return `<h${depth}>${text}</h${depth}>\n`;
  };

  function renderMixedParagraph(tokens, parser) {
    const renderedParts = [];
    let inlineBuffer = [];

    function flushInlineBuffer() {
      const hasVisibleContent = inlineBuffer.some((inlineToken) => {
        if (!inlineToken) {
          return false;
        }
        if (inlineToken.type === "text") {
          return String(inlineToken.raw || "").trim().length > 0;
        }
        if (inlineToken.type === "softbreak" || inlineToken.type === "br") {
          return inlineBuffer.some((t) => t && t.type !== "softbreak" && t.type !== "br" && !(t.type === "text" && String(t.raw || "").trim() === ""));
        }
        return true;
      });

      if (!hasVisibleContent) {
        inlineBuffer = [];
        return;
      }

      const html = parser.parseInline(inlineBuffer).trim();
      if (html) {
        renderedParts.push(`<p>${html}</p>\n`);
      }
      inlineBuffer = [];
    }

    let index = 0;
    while (index < tokens.length) {
      const token = tokens[index];
      const nextToken = tokens[index + 1];
      const nextTextRaw = nextToken && nextToken.type === "text" && typeof nextToken.raw === "string"
        ? nextToken.raw
        : null;

      if (token && token.type === "image") {
        let layout = getDefaultImageLayout();
        let consumedAttributeToken = false;
        let trailingTextToken = null;

        if (nextTextRaw !== null) {
          const consumedLayout = consumeImageAttributeList(nextTextRaw);
          if (consumedLayout) {
            layout = consumedLayout.layout;
            consumedAttributeToken = true;
            recordMalformedImageAttributeList(consumedLayout, contentWarnings);
            if (consumedLayout.remainingRaw.trim() !== "") {
              trailingTextToken = {
                ...nextToken,
                raw: consumedLayout.remainingRaw,
                text: consumedLayout.remainingRaw,
              };
            }
          }
        }

        flushInlineBuffer();
        renderedParts.push(renderImageBlock(token, layout));
        index += consumedAttributeToken ? 2 : 1;
        if (trailingTextToken) {
          inlineBuffer.push(trailingTextToken);
        }
        continue;
      }

      if (linkContainsImage(token) && nextTextRaw !== null) {
        const ignoredLayout = consumeImageAttributeList(nextTextRaw);
        if (ignoredLayout) {
          inlineBuffer.push(token);
          index += 2;
          recordMalformedImageAttributeList(ignoredLayout, contentWarnings);
          if (ignoredLayout.remainingRaw.trim() !== "") {
            inlineBuffer.push({
              ...nextToken,
              raw: ignoredLayout.remainingRaw,
              text: ignoredLayout.remainingRaw,
            });
          }
          continue;
        }
      }

      inlineBuffer.push(token);
      index += 1;
    }

    flushInlineBuffer();
    return renderedParts.join("");
  }

  const defaultLinkRenderer = renderer.link;
  let activeLinkDepth = 0;

  renderer.link = function renderLink(token) {
    activeLinkDepth += 1;
    try {
      return defaultLinkRenderer.call(this, token);
    } finally {
      activeLinkDepth -= 1;
    }
  };

  renderer.image = function renderImage(token) {
    const imageHtml = renderImageHtml(token, getDefaultImageLayout());
    if (activeLinkDepth > 0) {
      return imageHtml;
    }

    return wrapImageInFullSizeLink(imageHtml, token);
  };

  renderer.paragraph = function renderParagraph(token) {
    const tokens = token.tokens || [];
    const imageBlocks = extractImageBlocks(tokens, contentWarnings);
    if (imageBlocks) {
      return imageBlocks
        .map((imageBlock) => renderImageBlock(imageBlock.imageToken, imageBlock.layout))
        .join("");
    }

    const hasImage = tokens.some((t) => t && (t.type === "image" || linkContainsImage(t)));
    if (hasImage) {
      return renderMixedParagraph(tokens, this.parser);
    }

    return `<p>${this.parser.parseInline(tokens)}</p>\n`;
  };

  return renderer;
}

function renderMarkdownToHtml(markdownSource, navigationItems, contentWarnings) {
  const renderer = createMarkdownRenderer(navigationItems, contentWarnings);
  return marked.parse(String(markdownSource).replace(/\r\n/g, "\n"), {
    gfm: true,
    renderer,
  });
}

function parseMarkdownPage(markdownSource, options) {
  const settings = options || {};
  const fallbackTitle = settings.fallbackTitle || "Untitled";
  const contentWarnings = [];
  const pageTitle = extractPageTitle(markdownSource, fallbackTitle);
  const navigationItems = extractNavigationItems(markdownSource);
  const markdownWithoutTopLevelTitle = removeFirstTopLevelHeading(markdownSource);
  const contentHtml = renderMarkdownToHtml(
    markdownWithoutTopLevelTitle,
    navigationItems,
    contentWarnings
  );

  return {
    title: pageTitle,
    navigationItems,
    contentHtml,
    contentWarnings,
  };
}

module.exports = {
  createUniqueSlugFactory,
  extractImageBlocks,
  extractNavigationItems,
  extractPageTitle,
  parseImageLayoutAttributeList,
  parseMarkdownPage,
  renderImageBlock,
  renderImageHtml,
  renderMarkdownToHtml,
  resolveContentImageSource,
  slugifyHeading,
  stripMarkdownFormatting,
};

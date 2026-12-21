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

function escapeHtmlAttribute(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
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

function extractPageTitle(markdownSource, fallbackTitle) {
  const lines = String(markdownSource).replace(/\r\n/g, "\n").split("\n");

  for (const line of lines) {
    const match = line.match(/^#\s+(.*?)\s*#*\s*$/);
    if (match) {
      const title = stripMarkdownFormatting(match[1]);
      if (title) {
        return title;
      }
    }
  }

  return fallbackTitle;
}

function removeFirstTopLevelHeading(markdownSource) {
  const lines = String(markdownSource).replace(/\r\n/g, "\n").split("\n");
  let removed = false;
  const remainingLines = [];

  for (const line of lines) {
    if (!removed && /^#\s+/.test(line)) {
      removed = true;
      continue;
    }
    remainingLines.push(line);
  }

  return remainingLines.join("\n").replace(/^\n+/, "");
}

function extractNavigationItems(markdownSource) {
  const lines = String(markdownSource).replace(/\r\n/g, "\n").split("\n");
  const createUniqueSlug = createUniqueSlugFactory();
  const navigationItems = [];
  let activeFenceMarker = null;

  for (const line of lines) {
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

    const headingMatch = line.match(HEADING_PATTERN);
    if (!headingMatch) {
      continue;
    }

    const level = headingMatch[1].length;
    if (level !== 2 && level !== 3) {
      continue;
    }

    const text = stripMarkdownFormatting(headingMatch[2]);
    if (!text) {
      continue;
    }

    navigationItems.push({
      level,
      text,
      id: createUniqueSlug(text),
    });
  }

  return navigationItems;
}

function normalizeLayoutToken(value) {
  return String(value == null ? "" : value).trim().toLowerCase();
}

function parseImageLayoutAttributeList(rawAttributeList) {
  const rawText = String(rawAttributeList == null ? "" : rawAttributeList);
  const match = rawText.match(/^\s*\{:\s*([^}]*)\s*\}\s*$/);
  if (!match) {
    return null;
  }

  const body = match[1];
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

function extractImageLayout(tokens) {
  if (!Array.isArray(tokens) || tokens.length === 0) {
    return null;
  }

  const firstToken = tokens[0];
  if (!firstToken || firstToken.type !== "image") {
    return null;
  }

  let layout = null;
  let consumedTokenCount = 1;

  if (tokens.length > 1) {
    const secondToken = tokens[1];
    if (secondToken && secondToken.type === "text" && typeof secondToken.raw === "string") {
      const parsedLayout = parseImageLayoutAttributeList(secondToken.raw);
      if (parsedLayout) {
        layout = parsedLayout;
        consumedTokenCount = 2;
      }
    }
  }

  const remainingTokens = tokens.slice(consumedTokenCount);
  const hasRemainingContent = remainingTokens.some((token) => {
    if (!token) {
      return false;
    }
    if (token.type === "text") {
      return String(token.raw || "").trim().length > 0;
    }
    return true;
  });

  if (hasRemainingContent) {
    return null;
  }

  return {
    imageToken: firstToken,
    layout: layout || {
      sizeClass: null,
      alignmentClass: "image-align-center",
      flowClass: "image-flow-break",
    },
  };
}

function renderImageHtml(imageToken, layout) {
  const attributes = [
    `src="${escapeHtmlAttribute(imageToken.href || "")}"`,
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

  return `<p class="${wrapperClasses.join(" ")}">${renderImageHtml(imageToken, layout)}</p>\n`;
}

function createMarkdownRenderer(navigationItems) {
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

  renderer.image = function renderImage(token) {
    return renderImageHtml(token, {
      sizeClass: null,
      alignmentClass: "image-align-center",
      flowClass: "image-flow-break",
    });
  };

  renderer.paragraph = function renderParagraph(token) {
    const imageLayout = extractImageLayout(token.tokens || []);
    if (imageLayout) {
      return renderImageBlock(imageLayout.imageToken, imageLayout.layout);
    }

    return `<p>${this.parser.parseInline(token.tokens)}</p>\n`;
  };

  return renderer;
}

function renderMarkdownToHtml(markdownSource, navigationItems) {
  const renderer = createMarkdownRenderer(navigationItems);
  return marked.parse(String(markdownSource).replace(/\r\n/g, "\n"), {
    gfm: true,
    renderer,
  });
}

function parseMarkdownPage(markdownSource, options) {
  const settings = options || {};
  const fallbackTitle = settings.fallbackTitle || "Untitled";
  const pageTitle = extractPageTitle(markdownSource, fallbackTitle);
  const navigationItems = extractNavigationItems(markdownSource);
  const markdownWithoutTopLevelTitle = removeFirstTopLevelHeading(markdownSource);
  const contentHtml = renderMarkdownToHtml(markdownWithoutTopLevelTitle, navigationItems);

  return {
    title: pageTitle,
    navigationItems,
    contentHtml,
  };
}

module.exports = {
  createUniqueSlugFactory,
  extractImageLayout,
  extractNavigationItems,
  extractPageTitle,
  parseImageLayoutAttributeList,
  parseMarkdownPage,
  renderImageBlock,
  renderImageHtml,
  renderMarkdownToHtml,
  slugifyHeading,
  stripMarkdownFormatting,
};

const { marked } = require("marked");

const HEADING_PATTERN = /^(#{1,6})\s+(.*?)\s*#*\s*$/;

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
  extractNavigationItems,
  extractPageTitle,
  parseMarkdownPage,
  renderMarkdownToHtml,
  slugifyHeading,
  stripMarkdownFormatting,
};

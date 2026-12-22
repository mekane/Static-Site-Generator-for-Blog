function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeRelativeRoot(relativeRoot) {
  if (!relativeRoot || relativeRoot === ".") {
    return ".";
  }

  return relativeRoot.replace(/\\/g, "/").replace(/\/+$/, "");
}

function buildAssetPath(relativeRoot, assetPath) {
  const normalizedRoot = normalizeRelativeRoot(relativeRoot);
  if (normalizedRoot === ".") {
    return assetPath;
  }
  return `${normalizedRoot}/${assetPath}`;
}

function renderNavigationItems(navigationItems) {
  if (!navigationItems || navigationItems.length === 0) {
    return '<p class="sidebar-empty">No sections</p>';
  }

  const itemsHtml = navigationItems
    .map((item) => {
      const levelClass =
        item.level === 3 ? " nav-item-level-3" : " nav-item-level-2";
      return `          <li class="nav-item${levelClass}"><a class="nav-link" href="#${escapeHtml(item.id)}">${escapeHtml(item.text)}</a></li>`;
    })
    .join("\n");

  return `        <ul class="nav-list">\n${itemsHtml}\n        </ul>`;
}

function renderBlogPage(pageModel, options) {
  const settings = options || {};
  const relativeRoot = normalizeRelativeRoot(settings.relativeRoot || ".");
  const siteTitle = settings.siteTitle || "Marty's Blog";
  const copyrightOwner = settings.copyrightOwner || "Marty Kane";
  const copyrightYear = settings.copyrightYear || new Date().getFullYear();
  const stylesheetPath = buildAssetPath(relativeRoot, "assets/site.css");
  const homePath = buildAssetPath(relativeRoot, "index.html");
  const navigationMarkup = renderNavigationItems(
    pageModel.navigationItems || [],
  );

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(pageModel.title)} | ${escapeHtml(siteTitle)}</title>
  <link rel="stylesheet" href="${escapeHtml(stylesheetPath)}">
</head>
<body>
  <div class="page-shell">
    <header class="site-header">
      <div class="site-header-inner">
        <p class="site-brand"><a class="site-brand-link" href="${escapeHtml(homePath)}">${escapeHtml(siteTitle)}</a></p>
        <p class="site-tagline">Notes, projects, and travel highlights</p>
      </div>
    </header>
    <div class="page-layout">
      <aside class="site-sidebar" aria-label="Section navigation">
        <div class="sidebar-inner">
          <p class="sidebar-title">On this page</p>
${navigationMarkup}
        </div>
      </aside>
      <main class="page-main">
        <article class="page-article">
          <header class="article-header">
            <p class="article-eyebrow">Blog post</p>
            <h1 class="article-title">${escapeHtml(pageModel.title)}</h1>
          </header>
          <div class="article-content">
${pageModel.contentHtml}
          </div>
        </article>
      </main>
    </div>
    <footer class="site-footer">
      <div class="site-footer-inner">
        <p class="footer-copy">&copy; ${escapeHtml(String(copyrightYear))} ${escapeHtml(copyrightOwner)} <span class="footer-rights">&middot; Images/content &copy; ${escapeHtml(copyrightOwner)}. All rights reserved.</span></p>
      </div>
    </footer>
  </div>
</body>
</html>
`;
}

function renderIndexPage(entries, options) {
  const settings = options || {};
  const relativeRoot = normalizeRelativeRoot(settings.relativeRoot || ".");
  const siteTitle = settings.siteTitle || "Marty's Blog";
  const copyrightOwner = settings.copyrightOwner || "Marty Kane";
  const copyrightYear = settings.copyrightYear || new Date().getFullYear();
  const stylesheetPath = buildAssetPath(relativeRoot, "assets/site.css");
  const homePath = buildAssetPath(relativeRoot, "index.html");

  const entriesMarkup =
    entries && entries.length > 0
      ? `        <ul class="toc-list">\n${entries
          .map((entry) => {
            const label = entry.title || entry.relativeDirectory || "Untitled";
            const href =
              entry.urlPath || `${entry.relativeDirectory}/index.html`;
            return `          <li class="toc-item"><a class="toc-link" href="${escapeHtml(href)}">${escapeHtml(label)}</a><span class="toc-path">${escapeHtml(entry.relativeDirectory || "")}</span></li>`;
          })
          .join("\n")}\n        </ul>`
      : '        <p class="empty-state">No blog entries found yet.</p>';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(siteTitle)}</title>
  <link rel="stylesheet" href="${escapeHtml(stylesheetPath)}">
</head>
<body>
  <div class="page-shell">
    <header class="site-header">
      <div class="site-header-inner">
        <p class="site-brand"><a class="site-brand-link" href="${escapeHtml(homePath)}">${escapeHtml(siteTitle)}</a></p>
        <p class="site-tagline">Notes, projects, and travel highlights</p>
      </div>
    </header>
    <div class="page-layout page-layout-single">
      <main class="page-main">
        <article class="page-article">
          <header class="article-header">
            <p class="article-eyebrow">Table of contents</p>
            <h1 class="article-title">${escapeHtml(siteTitle)}</h1>
            <p class="article-intro">Browse all blog pages.</p>
          </header>
          <div class="article-content">
${entriesMarkup}
          </div>
        </article>
      </main>
    </div>
    <footer class="site-footer">
      <div class="site-footer-inner">
        <p class="footer-copy">&copy; ${escapeHtml(String(copyrightYear))} ${escapeHtml(copyrightOwner)} <span class="footer-rights">&middot; Images/content &copy; ${escapeHtml(copyrightOwner)}. All rights reserved.</span></p>
      </div>
    </footer>
  </div>
</body>
</html>
`;
}

module.exports = {
  buildAssetPath,
  escapeHtml,
  normalizeRelativeRoot,
  renderBlogPage,
  renderIndexPage,
  renderNavigationItems,
};

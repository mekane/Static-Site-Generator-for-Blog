# Execution Plan: Markdown to HTML Blog Generator

## Status

- Requirements source: `docs/01-Requirements.md`
- Assumptions below were reviewed and confirmed by the project owner.
- This plan covers initial project setup and creation of the conversion script.
- Later enhancements and confirmed decisions are documented in `README.md` and `docs/03`–`docs/06`; this plan is kept as the original baseline.

## Confirmed Assumptions

1. **Blog entry scope**: any `content/` sub-directory containing an `index.md` is a blog entry. `content/<entry>/index.md` generates `blog/<entry>/index.html`. Directories without `index.md` are not rendered as pages.
2. **Markdown parser**: use one small runtime dependency (`marked`) for standard Markdown support instead of hand-rolling a parser. Keep dependencies minimal.
3. **Test runner**: use Node's built-in test runner (`node --test`) with no test framework dependency.
4. **Local image assets**: copy each entry's local `img/` assets into the matching `blog/<entry>/img/` location so generated output is portable when copied to another web server.
5. **Table of contents ordering**: the top-level `blog/index.html` lists discovered entries in deterministic order (by relative path) and uses each entry's top-level `#` title; fallback to the directory name if a title is missing.
6. **Footer**: render a copyright footer pegged to the bottom of the page layout. The year is generated at build time and the owner name is configurable by a constant.
7. **Heading scope**: sidebar navigation and anchor IDs are generated only from ATX `##` and `###` headings at the start of a line; setext headings and headings inside blockquotes are not indexed. Title detection and removal skip fenced code blocks.

## Requirements Summary

- Input: humans place `.md` files and images under `content/`.
- Output: generate static HTML into git-ignored `blog/`, mirroring content sub-directory structure.
- Conversion rules:
  - Top-level `#` heading becomes the page `<title>` and page `<h1>`.
  - Support standard Markdown-to-HTML text formatting.
  - Support images from external URLs or local `img/` paths next to the Markdown file (`![Alt text](image-url "Optional hover title")`).
  - Convert all `##` and `###` headings into a left sidebar with anchor navigation links.
  - Generate top-level `blog/index.html` as a table of contents linking to blog entries.
- Style/appearance:
  - Clean HTML, readable class names, and a shared stylesheet.
  - Minimal header, scrollable main text area, separate left sidebar navigation.
  - Copyright footer pegged to the bottom of the page.
  - Respect dark/light mode preference; light-blue palette by default and dark-blue variant in dark mode.
- Engineering constraints:
  - Plain JavaScript with minimal NPM dependencies.
  - Unit tests required for all project code.
  - Human-readable, descriptive naming.

## Proposed Structure

```text
content/                  # human-authored markdown and images
blog/                     # generated output (git-ignored)
docs/
  01-Requirements.md
  02-Execution-Plan.md
src/
  cli/
    generate-blog.js      # CLI entry point
  lib/
    content-discovery.js  # find content entries containing index.md
    markdown-page.js      # extract title/nav and render markdown HTML
    html-template.js      # render blog page and top-level TOC HTML
    site-generator.js     # orchestrate generation end-to-end
  styles/
    site.css              # shared stylesheet copied to blog/assets/site.css
test/
  content-discovery.test.js
  markdown-page.test.js
  html-template.test.js
  site-generator.test.js
package.json
```

## Execution Phases

### Phase 1: Project Setup

1. Update `package.json` scripts:
   - `generate`: `node src/cli/generate-blog.js`
   - `test`: `node --test`
2. Add `marked` as the only runtime dependency.
3. Keep source as plain CommonJS JavaScript.
4. Create `src/` and `test/` scaffolding.

**Deliverable:** `npm test` and `npm run generate` are available.

### Phase 2: Content Discovery

1. Implement `content-discovery.js` to recursively find directories containing `index.md`.
2. Return deterministic entry metadata (source path, relative path, output path, URL).
3. Add unit tests covering discovery, ordering, and "no index.md" cases.

**Deliverable:** generator can reliably locate blog entries.

### Phase 3: Markdown Conversion

1. Implement `markdown-page.js` to:
   - extract the top-level `#` title;
   - collect `##`/`###` headings for sidebar navigation;
   - generate stable unique anchor IDs;
   - render Markdown to HTML using `marked`;
   - ensure rendered `h2`/`h3` elements have matching IDs.
2. Add unit tests for title extraction, formatting, images, anchor generation, and duplicate headings.

**Deliverable:** a page model with title, nav items, and HTML content.

### Phase 4: HTML Templates and Styles

1. Implement `html-template.js` for:
   - blog entry pages (header, sidebar, main content, footer);
   - top-level table of contents page.
2. Create `src/styles/site.css` with:
   - clean responsive layout;
   - scrollable main content and left sidebar;
   - footer pegged to page bottom;
   - light-blue default palette and dark-blue dark-mode variant via `prefers-color-scheme`.
3. Add unit tests for required HTML structure, links, and stylesheet paths.

**Deliverable:** styled static HTML templates that meet layout requirements.

### Phase 5: Conversion Script

1. Implement `site-generator.js` to:
   - clean/recreate `blog/`;
   - discover entries;
   - render and write each entry page;
   - copy local `img/` assets;
   - copy shared stylesheet to `blog/assets/site.css`;
   - generate `blog/index.html` TOC.
2. Implement `src/cli/generate-blog.js` to run generation from project root and print a clear summary.
3. Add integration-style unit tests using temporary directories/fixtures.

**Deliverable:** a working conversion script that builds `blog/` from `content/`.

### Phase 6: Verification

1. Run `npm test`.
2. Run `npm run generate` against the real `content/` directory.
3. Confirm generated output includes:
   - `blog/index.html`
   - `blog/2026/index.html`
   - `blog/assets/site.css`
   - copied local images (when present)
4. Spot-check generated HTML for title/h1, sidebar anchors, TOC links, and styling hooks.

## Acceptance Criteria

- `npm run generate` creates `blog/` from `content/` with matching sub-directories.
- Each `content/**/index.md` produces `blog/**/index.html`.
- Page `<title>` and `<h1>` come from the Markdown top-level `#` heading.
- `##` and `###` headings render as sidebar anchor links to page sections.
- External and local `img/` image references work in generated output.
- `blog/index.html` contains a table of contents linking to generated entries.
- Shared stylesheet provides required layout and dark/light mode behavior.
- Footer is present and pegged to the bottom of the page layout.
- All project code has unit tests and `npm test` passes.
- Implementation uses plain JavaScript with minimal dependencies.

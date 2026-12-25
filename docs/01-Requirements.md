# Markdown to HTML Static Site Generator Requirements

## Overview
* Humans will place .md files and images in the content/ directory
* This project will provide one or more scripts that crawl the content directory and turn each sub-directory into a blog page.
* Output will be placed into the git-ignored blog/ directory.
* Sub-directories in the blog/ output should match those in the content/ directory.
* The html output will be driven by index.md and converted into index.html in a matching directory in blog/

## Content conversion rules
* The top-level #Title of content .md files should turn into the title and an <h1> on output pages.
* Support standard markdown to html conventions for text formatting
* Support image embedding, either from an external url or the img/ directory next to the current markdown file.
  * Syntax: ![Alt text](image-url "Optional hover title")
* All ## and ### sub-headings should be converted into a left-aligned sidebar with anchor navigation links to those sections within the output.
* The script should create a top-level index.html in blog with a table of contents and hyperlinks to the sub-directory blog entries.

## Style and Appearance
* Use clean html markup with concise but readable class names plus a common stylesheet for styling pages.
* Overall style should have a minimal header, a scrollable main text area and a separate left sidebar for navigation.
* Include a copyright footer pegged to the bottom of the page.
* Page style should follow the user's dark / light mode preference. Use a light blue color for backgrounds and links, with a dark blue variant for dark mode.

## Confirmed Addenda

The sections above are the original baseline requirements. The following confirmed decisions extend them; see `README.md` and `docs/03`–`docs/06` for details.

* **Local image paths**: local images live in an `img/` directory next to the Markdown file. Authors write the bare filename (for example `![Alt](photo.jpg)`), and the generator adds `img/` to the output `src`. An explicit `img/` prefix remains accepted for older content. External, root-relative (`/`), protocol-relative (`//`), and `data:` URLs are left unchanged.
* **Full-size image links**: standalone images are wrapped in a link pointing to the full-size image that opens in a new tab, with no extra borders or visible text. Author-written Markdown links around an image are preserved without a second wrapper, and layout attribute lists apply only to standalone images. `data:` image sources are excluded from the automatic link because browsers block top-level `data:` navigation.
* **Visible captions**: an optional quoted hover title stays in the `title` attribute and is also rendered as a visible `<figcaption>` below the image inside a subtly bordered `<figure>` wrapper.
* **Image layout attributes**: Kramdown-style inline attribute lists (`{: .small .right .wrap }` or `{: size="small" align="right" flow="wrap" }`) control size, alignment, and text flow for standalone images. Level 2 and level 3 headings always break below wrapped images.
* **Malformed attribute lists**: an unclosed `{: ...` is stripped from HTML and scanner text and reported as a warning in the build log.
* **Heading scope**: sidebar navigation and anchor IDs are generated from ATX `##` and `###` headings at the start of a line. Setext headings and headings inside blockquotes are not indexed. Title detection and removal ignore fenced code blocks.
* **Build checks and preview**: `npm run preview` forces a fresh build and opens `blog/index.html` in the default browser. Builds run spellcheck (`typo-js`) and a person-names-only scan (`compromise`), with separate consolidated warning sections plus a `== Content warnings ==` section for malformed/unclosed image attribute lists, optional one-term-per-line ignore files, and mutually exclusive skip/fail flags per scanner. Fail flags stop the build before `blog/` is changed. Places, organizations, emails, phone numbers, and other structured PII are out of scope.
* **Content rights**: the shared footer includes a concise notice about proprietary visual/content rights. Source code is open source under the repository license; `content/LICENSE-ASSETS.md` uses the legal name `Martin Kane` for proprietary assets, while package metadata and generated footers use `Marty Kane`.


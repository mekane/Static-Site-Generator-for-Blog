# SSG For Blog

A small, offline utility that converts Markdown content into a static blog site.

Authors place Markdown and images in `content/`, run the generator, and copy the resulting `blog/` directory to any web server. The project does not serve content itself.

## Features

- Converts each `content/<entry>/index.md` file into `blog/<entry>/index.html`.
- Supports standard Markdown formatting using [`marked`](https://github.com/markedjs/marked).
- Uses the first top-level `# Heading` as the page title and `<h1>`.
- Builds a left sidebar from ATX `##` and `###` headings with anchor links.
- Supports external images and local images from an `img/` directory beside the Markdown file (just use the filename; `img/` is added automatically in the output).
- Wraps standalone images in links that open the full-size image in a new tab without adding visible borders or text.
- Renders optional image hover titles as visible captions inside subtly bordered `<figure>` blocks.
- Generates a top-level `blog/index.html` table of contents.
- Includes a shared stylesheet with:
  - a minimal header;
  - a left navigation sidebar;
  - a scrollable main content area;
  - a copyright footer anchored to the bottom of the layout;
  - light and dark blue palettes based on the user's system preference.
- Previews a fresh build in the default browser with `npm run preview`.
- Flags possible spelling errors during builds with `typo-js`.
- Flags possible person names during builds with `compromise`; places, organizations, emails, and phone numbers are not flagged.
- Uses plain JavaScript with a small number of focused runtime dependencies.
- Includes unit tests using Node's built-in test runner.

## Requirements

- A modern Node.js version with CommonJS and `node --test` support
- npm

## Installation

```bash
npm install
```

## Generate the site

```bash
npm run generate
```

By default, the generator reads from `content/` and writes to `blog/`. The `blog/` directory is git-ignored and is recreated on each generation.

You can also pass custom content and output directories:

```bash
node src/cli/generate-blog.js <content-directory> <output-directory>
```

Example:

```bash
node src/cli/generate-blog.js content blog
```

The generator reports the number of entries generated and images copied when it completes.

### Preview the built site

```bash
npm run preview
```

This forces a fresh build and opens `blog/index.html` in your default browser. The preview command uses Node built-ins and does not add a browser-launching dependency.

### Build check options

The generator supports these options:

```text
--skip-spellcheck   Skip the spellcheck scan.
--fail-on-spellcheck
                    Fail without writing output if spellcheck warnings are found.
--skip-pii          Skip the person-name scan.
--fail-on-pii       Fail without writing output if person-name warnings are found.
--help, -h          Show help.
```

Examples:

```bash
npm run generate -- --skip-spellcheck
npm run generate -- --fail-on-pii
node src/cli/generate-blog.js content blog --skip-spellcheck --skip-pii
```

Warnings are printed in two separate sections at the end of the build log. By default, warnings do not stop output from being written. A `--fail-on-...` flag stops the build before `blog/` is changed when that scanner finds warnings.

The skip and fail options for the same scanner are mutually exclusive.

### Ignore files

Optional ignore files can be placed in the project root:

```text
spellcheck-ignore.txt
pii-ignore.txt
```

Each file is plain text with one term per line. Blank lines are ignored, and matching is case-insensitive. For person-name ignores, a full name such as `Jane Doe` can be listed on one line.

Scanners read the Markdown page text, including the page title, headings, prose, link text, image alt text, and image captions from optional hover titles. They skip fenced code blocks, inline code, and URLs.

## Add content

Each blog entry lives in a sub-directory of `content/` and must contain an `index.md` file:

```text
content/
  2026/
    index.md
    img/
      photo.jpg
```

Example `content/2026/index.md`:

```markdown
# Highlights of 2026

## ISS Vanguard

I played a solo campaign of ISS Vanguard.

### Setup Notes

Notes about the campaign setup.

![Ship](ship.jpg "ISS Vanguard ship")
```

This generates:

```text
blog/
  index.html
  2026/
    index.html
    img/
      ship.jpg
  assets/
    site.css
```

### Heading behavior

- The first `# Title` becomes the browser title and page `<h1>`.
- `##` headings become level-one sidebar links.
- `###` headings become indented level-two sidebar links.
- Only ATX headings (`##` / `###` at the start of a line) are indexed; setext headings and headings inside blockquotes are not.
- Duplicate heading text gets unique anchor IDs automatically.
- Level 2 and level 3 headings always break below any wrapped images.

### Images

Local images live in the `img/` directory next to the Markdown file. Write only the filename in Markdown; the generator automatically adds `img/` to the `src` in the generated HTML:

```markdown
![Alt text](photo.jpg)
```

Generated HTML:

```html
<p class="image-block image-align-center"><a class="image-link" href="img/photo.jpg" target="_blank" rel="noopener noreferrer"><img src="img/photo.jpg" alt="Alt text"></a></p>
```

Every standalone image is wrapped in an `<a class="image-link">` pointing to the full-size image and opening in a new tab (`target="_blank" rel="noopener noreferrer"`). The link adds no borders or visible text; only the cursor changes on hover. Size classes scale the image on the page, but the link opens the original full-size image file. If you write your own Markdown link around an image, for example `[![Alt](photo.jpg)](https://example.com)`, that link is kept instead of adding a second wrapper, and layout attribute lists are not applied to it.

An explicit `img/` prefix is still accepted for older content, so `![Alt text](img/photo.jpg)` produces the same output. External URLs, root-relative paths (`/...`), protocol-relative URLs (`//...`), and `data:` URLs are left unchanged:

```markdown
![Remote image](https://example.com/photo.jpg)
```

Any files in an entry's `img/` directory are copied into the matching output directory.

#### Alt text and captions

`Alt text` becomes the `<img>` `alt` attribute; it is used by screen readers and shown if the image fails to load, but is not displayed as visible page text.

Add a quoted title to display a visible caption below the image. The title remains in the `title` attribute and is also rendered in a `<figcaption>`:

```markdown
![Cruise ship](ship.jpg "Royal Caribbean cruise")
```

Generated HTML:

```html
<figure class="image-block image-align-center">
  <a class="image-link" href="img/ship.jpg" target="_blank" rel="noopener noreferrer">
    <img src="img/ship.jpg" alt="Cruise ship" title="Royal Caribbean cruise">
  </a>
  <figcaption>Royal Caribbean cruise</figcaption>
</figure>
```

Caption figures get a subtle border around the image and caption with a thin divider above the caption. Caption text is HTML-escaped and included in spellcheck and person-name scans. Images without a hover title render as `<p class="image-block ...">` with no caption.

#### Size, alignment, and text flow

You can optionally control image size and alignment with a Kramdown-style attribute list immediately after the image:

```markdown
![Ship](ship.jpg "Royal Caribbean"){: .small }
![Ship](ship.jpg){: .med .left }
![Ship](ship.jpg "Royal Caribbean"){: size="large" align="right" flow="wrap" }
```

Supported size tokens:

- `small` / `sm` = 160px wide
- `medium` / `med` = 320px wide
- `large` / `lg` = 960px wide

If no size is provided, the image uses its default full size.

Supported alignment tokens:

- `center` (default)
- `left`
- `right`

For left/right images, you can control text flow:

- `break` / `no-wrap` / `nowrap` = text starts below the image (default)
- `wrap` / `flow` / `inline` = text flows alongside the image

Layout attribute lists apply only to standalone images. Level 2 (`##`) and level 3 (`###`) headings always break below any wrapped images, so a heading never appears beside a floated image.

Images are rendered inside a block wrapper (`<p>`, or `<figure>` when a caption is present) with layout classes so alignment and caption text stay aligned with the image. Valid attribute lists are consumed during rendering and excluded from scanner text, so layout tokens never appear on the page or in build warnings.

## Decisions and follow-up

Confirmed decisions and items queued for a code pass (specs in `docs/` are updated to match):

- **Heading scope (current behavior)**: only ATX `##` and `###` headings at the start of a line get sidebar links and anchor IDs. Setext headings and headings inside blockquotes are not indexed.
- **IALs on author-linked images (pending)**: IALs apply only to standalone images. Code changes are needed to suppress the stray raw `{: ... }` text that currently remains in HTML after `[![Alt](photo.jpg)](url){: .small }`.
- **Malformed/unclosed IALs (pending)**: an unclosed `{: ...` should be stripped from both HTML and scanner text and reported as a warning in the build logs, so layout tokens cannot cause `--fail-on-spellcheck` failures.
- **`data:` image links (pending)**: automatic full-size links should be skipped for `data:` image sources because browsers block top-level `data:` navigation; the `data:` `src` itself stays unchanged.
- **Fenced code before `# Title` (pending fix)**: a `#` line inside a fenced code block before the real title is currently treated as the page title and removed from the code block; title extraction should ignore fenced code.
- **Copyright owner names (intentional)**: `package.json` and generated footers use `Marty Kane` (configurable via `copyrightOwner`), while `content/LICENSE-ASSETS.md` uses the legal name `Martin Kane` for proprietary visual assets.

## Project layout

```text
content/                  Human-authored Markdown content and images
blog/                     Generated static site (git-ignored)
docs/                     Requirements and execution plan
src/
  cli/
    generate-blog.js      Build command-line entry point
    preview-blog.js       Preview command-line entry point
  lib/
    browser-launcher.js   Opens generated HTML in the default browser
    command-line-options.js Parses and validates CLI options
    content-discovery.js  Finds Markdown entries
    html-template.js      Renders HTML documents
    ignore-list.js        Reads spellcheck and person-name ignore files
    markdown-page.js      Parses Markdown and builds page data
    pii-scanner.js        Detects possible person names
    plain-text-extractor.js Converts Markdown to scanner-safe text
    scan-report.js        Formats consolidated warning sections
    site-generator.js     Coordinates scanning and file output
    spellcheck-scanner.js Detects possible spelling errors
  styles/
    site.css              Shared site stylesheet
test/                     Unit tests
```

## Scripts

| Script | Command | Description |
| --- | --- | --- |
| `npm run generate` | `node src/cli/generate-blog.js` | Generate `blog/` from `content/` |
| `npm run build` | `npm run generate` | Alias for generation |
| `npm run preview` | `node src/cli/preview-blog.js` | Force a build and open the generated site |
| `npm test` | `node --test` | Run unit tests |

## Deployment

The generated `blog/` directory is self-contained. Copy its contents to the root of a static web server:

```bash
cp -r blog/. /path/to/web/root/
```

The repository also includes a `npm run copy` convenience script for copying output into a sibling site repository.

## License

The source code in this repository is licensed under the ISC license (see `package.json`).

Visual assets in `content/` (images, artwork, and similar media files) are proprietary. See `content/LICENSE-ASSETS.md`.

## Coding Assistant

The code in this project was generated by OpenCode using the 'BigPickle' model.


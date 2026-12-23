# Spec: Kramdown-Style Image Size and Alignment Extension

## Status

- Status: Implemented (with confirmed follow-up items noted below)
- Related requirement: support author-controlled image sizing and alignment in Markdown content
- Current image syntax already supported: `![Alt text](image-url "Optional hover title")`
- Related docs: `docs/01-Requirements.md` (Confirmed Addenda), `docs/06-image-size-alignment-plan.md`, `README.md`

## Goal

Allow authors to specify predictable image size and alignment using a Kramdown-style inline attribute list (IAL) attached to a Markdown image.

This extension adds layout control without changing existing Markdown image meaning.

## Non-Goals

- Full Kramdown compatibility.
- Arbitrary CSS in Markdown attributes.
- Image cropping or responsive `srcset` generation.
- Attribute lists applied to images inside author-written Markdown links (confirmed: standalone images only).
- Automatic full-size links for `data:` image sources (confirmed: excluded because browsers block top-level `data:` navigation).

## Syntax

Authors may append a Kramdown-style attribute list immediately after a Markdown image:

```md
![Alt text](photo.jpg "Optional title"){: .small .center }
```

General form:

```md
![alt](source "optional title"){: <size-token> <alignment-token> <flow-token> }
```

Rules:

- The attribute list must start with `{:`.
- The attribute list must end with `}`.
- The attribute list should appear immediately after the image token; optional whitespace between the image and `{:` is allowed.
- Only standalone Markdown image tokens are supported by this extension. An attribute list after an author-written link around an image (for example `[![Alt](photo.jpg)](https://example.com){: .small }`) is not applied; emitting its raw text should be suppressed (pending implementation).
- The existing Markdown image syntax remains valid with or without an attribute list.
- Local image sources are written relative to the entry's `img/` directory (for example, `photo.jpg`), and the generator automatically adds `img/` to the output `src`. External, root-relative, protocol-relative, and `data:` URLs are left unchanged.
- Unknown tokens are ignored for layout purposes.
- A malformed/unclosed attribute list (`{: ...` with no closing `}`) is stripped from both HTML and scanner text and emits a warning in the build logs (pending implementation).

## Supported Size Options

The following size tokens are accepted:

| Token | Aliases | Rendered width |
| --- | --- | --- |
| `small` | `sm` | `160px` |
| `medium` | `med` | `320px` |
| `large` | `lg` | `960px` |

No recognized size token means the image keeps its default full-size behavior.

Accepted class forms:

```md
![Ship](ship.jpg){: .small }
![Ship](ship.jpg){: .sm }
![Ship](ship.jpg){: .medium }
![Ship](ship.jpg){: .med }
![Ship](ship.jpg){: .large }
![Ship](ship.jpg){: .lg }
```

Accepted attribute forms:

```md
![Ship](ship.jpg){: size="small" }
![Ship](ship.jpg){: width="med" }
```

Accepted attribute names for size presets: `size` and `width`.
Accepted attribute values: `small`, `sm`, `medium`, `med`, `large`, `lg`.

## Supported Alignment Options

Alignment controls where the image sits. The default alignment is `center`.

| Token | Meaning |
| --- | --- |
| `center` | Center the image (default when no alignment is specified) |
| `left` | Align the image to the left |
| `right` | Align the image to the right |

Accepted class forms:

```md
![Ship](ship.jpg){: .center }
![Ship](ship.jpg){: .left }
![Ship](ship.jpg){: .right }
```

Accepted attribute form:

```md
![Ship](ship.jpg){: align="left" }
```

Accepted `align` values: `center`, `left`, `right`.

## Text Flow Options (Left/Right Only)

For `left` and `right` aligned images, authors can choose whether following text breaks below the image or flows alongside it.

| Token | Aliases | Meaning |
| --- | --- | --- |
| `break` | `no-wrap`, `nowrap` | Text starts below the image (no wrap) |
| `wrap` | `flow`, `inline` | Text flows alongside the image |

Rules:

- `wrap`/`flow` and `break`/`no-wrap` only apply when alignment is `left` or `right`.
- If alignment is `center`, flow tokens are ignored.
- If alignment is `left` or `right` and no flow token is provided, default to `break` (safer, no unexpected wrapping).
- If both wrap and break tokens are present, the last recognized token wins.

Accepted class forms:

```md
![Ship](ship.jpg){: .left .wrap }
![Ship](ship.jpg){: .right .flow }
![Ship](ship.jpg){: .left .break }
![Ship](ship.jpg){: .right .no-wrap }
```

Accepted attribute form:

```md
![Ship](ship.jpg){: align="left" flow="wrap" }
![Ship](ship.jpg){: align="right" flow="break" }
```

Accepted `flow` values: `wrap`, `flow`, `inline`, `break`, `no-wrap`, `nowrap`.

## Default Behavior

- No size token: image uses its existing default/full size.
- No alignment token: image is centered.
- Left/right with no flow token: text breaks below the image.
- Images always render inside a surrounding block wrapper (`<p>` by default, or `<figure>` when a caption is present) so alignment is consistent.

## Examples

Default (centered, full size):

```md
![Cruise ship](ship.jpg "Royal Caribbean")
```

Small centered image:

```md
![Cruise ship](ship.jpg "Royal Caribbean"){: .small }
```

Medium left-aligned image with text below:

```md
![Cruise ship](ship.jpg "Royal Caribbean"){: .med .left }
```

Medium left-aligned image with text flowing alongside:

```md
![Cruise ship](ship.jpg "Royal Caribbean"){: .med .left .wrap }
```

Large right-aligned image with text flowing alongside:

```md
![Cruise ship](ship.jpg "Royal Caribbean"){: .large .right .flow }
```

Explicit attribute form:

```md
![Cruise ship](ship.jpg "Royal Caribbean"){: size="small" align="right" flow="break" }
```

## Rendering Rules

- Every rendered Markdown image is wrapped in a `<p>` block with image-layout classes, or in a `<figure>` block when an optional hover title is rendered as a `<figcaption>` below the image.
- The wrapper always includes a base class such as `image-block`.
- The wrapper always includes an alignment class:
  - `image-align-center`
  - `image-align-left`
  - `image-align-right`
- For left/right alignment, the wrapper includes a flow class:
  - `image-flow-break`
  - `image-flow-wrap`
- Center alignment does not need a flow class.
- Recognized size tokens add a class to the `<img>` element:
  - `image-size-small`
  - `image-size-medium`
  - `image-size-large`
- No recognized size token means no size class is added to the image.
- The image `src`, `alt`, and `title` meaning remains unchanged. Local filenames gain an `img/` prefix in the output `src`. When `title` is present, it is also rendered as a visible `<figcaption>` below the image inside a `<figure>` wrapper.
- Every standalone image is wrapped in `<a class="image-link" href="..." target="_blank" rel="noopener noreferrer">` pointing to the full-size image file. Author-provided Markdown links around images are preserved without adding a duplicate wrapper. `data:` image sources are excluded from the automatic link (pending implementation).
- Local filenames resolve under the entry's `img/` directory, and external URLs continue to work.
- Level 2 (`h2`) and level 3 (`h3`) headings have `clear: both`, so they always break below wrapped (`image-flow-wrap`) images.

### Example rendered HTML

Default centered image with a hover-title caption:

```html
<figure class="image-block image-align-center">
  <a class="image-link" href="img/ship.jpg" target="_blank" rel="noopener noreferrer">
    <img src="img/ship.jpg" alt="Cruise ship" title="Royal Caribbean">
  </a>
  <figcaption>Royal Caribbean</figcaption>
</figure>
```

Small centered image with a hover-title caption:

```html
<figure class="image-block image-align-center">
  <a class="image-link" href="img/ship.jpg" target="_blank" rel="noopener noreferrer">
    <img src="img/ship.jpg" alt="Cruise ship" title="Royal Caribbean" class="image-size-small">
  </a>
  <figcaption>Royal Caribbean</figcaption>
</figure>
```

Left-aligned image with text breaking below:

```html
<p class="image-block image-align-left image-flow-break">
  <a class="image-link" href="img/ship.jpg" target="_blank" rel="noopener noreferrer">
    <img src="img/ship.jpg" alt="Cruise ship" class="image-size-medium">
  </a>
</p>
```

Right-aligned image with text flowing alongside:

```html
<p class="image-block image-align-right image-flow-wrap">
  <a class="image-link" href="img/ship.jpg" target="_blank" rel="noopener noreferrer">
    <img src="img/ship.jpg" alt="Cruise ship" class="image-size-medium">
  </a>
</p>
```

## CSS Rules

Add/adjust rules in `src/styles/site.css`:

```css
.article-content a.image-link {
  display: block;
  max-width: 100%;
  text-decoration: none;
}

.article-content h2,
.article-content h3 {
  clear: both;
}

.article-content .image-block {
  margin: 0 0 1rem;
}

.article-content .image-block img {
  display: block;
  height: auto;
}

.article-content figure.image-block {
  display: table;
  max-width: 100%;
  padding: 0.35rem;
  border: 1px solid var(--border);
  border-radius: 8px;
}

.article-content figure.image-block img {
  border: 0;
}

.article-content figure.image-align-center {
  margin-left: auto;
  margin-right: auto;
}

.article-content figure.image-align-left.image-flow-break {
  margin-right: auto;
}

.article-content figure.image-align-right.image-flow-break {
  margin-left: auto;
}

.article-content .image-block figcaption {
  margin-top: 0.4rem;
  padding: 0.3rem 0.25rem 0.1rem;
  border-top: 1px solid var(--border);
  color: var(--muted);
  font-size: 0.9rem;
  line-height: 1.4;
  text-align: center;
}

.article-content figure.image-align-left figcaption {
  text-align: left;
}

.article-content figure.image-align-right figcaption {
  text-align: right;
}

.article-content .image-align-center img {
  margin-left: auto;
  margin-right: auto;
}

.article-content .image-align-left.image-flow-break img {
  margin-right: auto;
}

.article-content .image-align-right.image-flow-break img {
  margin-left: auto;
}

.article-content .image-align-left.image-flow-wrap {
  float: left;
  margin: 0 1rem 0.75rem 0;
  max-width: 100%;
}

.article-content .image-align-right.image-flow-wrap {
  float: right;
  margin: 0 0 0.75rem 1rem;
  max-width: 100%;
}

.article-content .image-align-left.image-flow-wrap img,
.article-content .image-align-right.image-flow-wrap img {
  margin: 0;
}

.article-content figure.image-align-left.image-flow-wrap img {
  margin-right: auto;
}

.article-content figure.image-align-right.image-flow-wrap img {
  margin-left: auto;
}

.article-content img.image-size-small {
  width: min(160px, 100%);
}

.article-content img.image-size-medium {
  width: min(320px, 100%);
}

.article-content img.image-size-large {
  width: min(960px, 100%);
}

.article-content::after {
  content: "";
  display: block;
  clear: both;
}
```

Notes:

- `min(..., 100%)` preserves the requested width on large screens while preventing overflow on small screens.
- Wrapping uses floats so following text can flow alongside left/right images.
- `h2` and `h3` clear floats so headings always break below wrapped images.
- Caption `<figure>` elements shrink to fit the image/caption, get a subtle border and caption divider, and align with the image.
- The article clearfix prevents floated images from escaping the content area.
- Existing `img { max-width: 100%; height: auto; }` behavior remains compatible.

## Parsing and Implementation Notes

### Preferred implementation approach

Implement this as a small project-specific Markdown extension in the rendering pipeline, not as a new dependency.

Suggested approach:

1. Extend `src/lib/markdown-page.js` so image rendering detects supported image IAL tokens.
2. Parse only the limited IAL subset needed for size, alignment, and flow presets.
3. Emit a `<p>` wrapper (or `<figure>` when a hover-title caption is present) with alignment/flow classes and an `<img>` with optional size class.
4. Wrap the image in the full-size link and keep default `marked` behavior for everything else.

### Parsing details

- Match Markdown image syntax followed by an optional IAL:
  - `![alt](src "title"){: .small .left .wrap }`
  - `![alt](src){: size="med" align="right" flow="break" }`
- Token matching is case-insensitive.
- Supported categories:
  - size: `small|sm|medium|med|large|lg`
  - alignment: `center|left|right`
  - flow: `wrap|flow|inline|break|no-wrap|nowrap`
- If multiple tokens in the same category are present, the last recognized token wins.
- Unknown classes/attributes in the IAL are ignored.
- IALs apply only to standalone image tokens; an IAL following an author-written link around an image is ignored, and its raw text should not be emitted (pending implementation).
- If the IAL is malformed (unclosed `{:`), leave the image output unchanged, strip the malformed IAL text from HTML and scanner text, and emit a warning in the build logs (pending implementation).
- Implementation must avoid invalid nested `<p>` tags when emitting the image wrapper.

### Security/robustness constraints

- Do not allow arbitrary HTML attributes from Markdown to be injected.
- Only emit known class names listed in this spec.
- Do not interpret arbitrary CSS values.
- Continue escaping `alt`, `src`, and `title` values.

## Test Plan

Add or update unit tests in:

- `test/markdown-page.test.js`
- `test/html-template.test.js` or CSS-focused checks only if needed
- `test/site-generator.test.js` (optional integration coverage)

Required cases:

- Default image with no IAL renders centered, wrapped in `<p>` (or `<figure>` when captioned), and linked to the full-size image.
- `.small`, `.sm`, `.medium`, `.med`, `.large`, `.lg` map to the correct size class.
- `size="small"` and `width="large"` forms are accepted.
- `center`, `left`, and `right` map to the correct alignment class.
- `align="left"` and `align="right"` forms are accepted.
- `left` and `right` without flow default to `break`.
- `wrap`, `flow`, `inline`, `break`, `no-wrap`, and `nowrap` map correctly.
- `flow="wrap"` and `flow="break"` forms are accepted.
- Center ignores flow tokens.
- Case-insensitive tokens are accepted (for example `.Large`, `align="RIGHT"`, `flow="Wrap"`).
- External image URLs and bare local image filenames (resolved under `img/`) still render correctly.
- Optional image titles still render as hover titles and visible `<figcaption>` captions.
- Unknown IAL tokens do not break image rendering.
- Multiple tokens in the same category use the last recognized token.
- Captioned images respect size, alignment, and flow classes; `h2`/`h3` clear floated images.
- Author-linked images are not double-wrapped, and IALs after them are not applied.
- `data:` image sources do not get an automatic full-size link.
- Unclosed `{:` IALs are stripped from HTML and scanner text and produce a build warning.

Example test input:

```md
![Ship](ship.jpg "Cruise ship"){: .med .right .wrap }
```

Expected HTML fragment:

```html
<figure class="image-block image-align-right image-flow-wrap"><a class="image-link" href="img/ship.jpg" target="_blank" rel="noopener noreferrer"><img src="img/ship.jpg" alt="Ship" title="Cruise ship" class="image-size-medium"></a><figcaption>Cruise ship</figcaption></figure>
```

## Documentation Updates

Completed:

- `README.md` documents image sizing/alignment, captions, full-size links, local filename resolution, and heading breaks.
- `docs/01-Requirements.md` includes a Confirmed Addenda section for core content rules.

## Acceptance Criteria

- Authors can add Kramdown-style image IAL tokens for size and alignment on standalone images.
- Supported size tokens: `small`, `sm`, `medium`, `med`, `large`, `lg`.
- Small images render at 160px wide, medium at 320px wide, and large at 960px wide.
- Images without a size token render at the existing default size.
- Images without an alignment token are centered by default.
- Images render inside `<p>` block markup, or `<figure>` when a hover-title caption is present.
- Left and right alignment support both `break` (no text wrap) and `wrap` (text flows alongside).
- `h2` and `h3` headings always break below wrapped images.
- Standalone images link to their full-size source in a new tab; author-linked images are excluded, and `data:` sources are excluded (pending implementation).
- Local filenames are resolved under `img/`, and external image URLs continue to work.
- Unclosed `{:` IALs are stripped from HTML and scanner text and emit a build warning (pending implementation).
- The feature is covered by unit tests.
- No new NPM dependency is required.

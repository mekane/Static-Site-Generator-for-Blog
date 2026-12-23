# Image Size and Alignment Execution Plan

## Status

- Spec source: `docs/05-image-size-extension-spec.md`
- Implementation status: completed (later enhancements documented in `docs/05` and `README.md`; malformed IAL stripping/warning pending implementation)

## Plan

1. Add image layout parsing/rendering support in `src/lib/markdown-page.js`.
   - Parse Kramdown-style image IAL tokens for size, alignment, and flow.
   - Support class and attribute forms (`.small`, `size="small"`, `align="right"`, `flow="wrap"`).
   - Default alignment to `center`; default left/right flow to `break`.
   - Render images in a `<p class="image-block ...">` wrapper (or `<figure>` with `<figcaption>` when a hover title is present), with a size class on `<img>` and a full-size link around the image.
2. Add CSS rules in `src/styles/site.css` for image size, alignment/flow, figure/caption border, and `h2`/`h3` float clearing.
3. Add/update unit tests in `test/markdown-page.test.js`.
4. Update `README.md` with image size/alignment syntax examples.
5. Run tests and generate the real site to verify output.

## Acceptance

- Size tokens: `small|sm|medium|med|large|lg` map to 160/320/960px widths.
- Alignment tokens: `center|left|right` (default center).
- Flow tokens for left/right: `wrap|flow|inline|break|no-wrap|nowrap` (default break).
- No size/alignment token keeps default size and centers image.
- Images are wrapped in `<p>` blocks, or `<figure>` blocks when a hover-title caption is present.
- Level 2 and level 3 headings clear floated (`image-flow-wrap`) images.
- No new NPM dependency.


## Result

- Implemented image IAL parsing/rendering, bare-filename `img/` resolution, captions, and full-size image links in `src/lib/markdown-page.js`.
- Added image layout, figure/caption border, and heading float-clear CSS in `src/styles/site.css`.
- Added/updated tests in `test/markdown-page.test.js`, `test/plain-text-extractor.test.js`, and `test/site-generator.test.js`.
- Updated `README.md` with image sizing/alignment, caption, and link usage.
- Verified with `npm test` and `npm run generate`.

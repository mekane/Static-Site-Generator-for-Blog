# Image Size and Alignment Execution Plan

## Status

- Spec source: `docs/05-image-size-extension-spec.md`
- Implementation status: completed

## Plan

1. Add image layout parsing/rendering support in `src/lib/markdown-page.js`.
   - Parse Kramdown-style image IAL tokens for size, alignment, and flow.
   - Support class and attribute forms (`.small`, `size="small"`, `align="right"`, `flow="wrap"`).
   - Default alignment to `center`; default left/right flow to `break`.
   - Render images in a `<p class="image-block ...">` wrapper with a size class on `<img>`.
2. Add CSS rules in `src/styles/site.css` for image size and alignment/flow classes.
3. Add/update unit tests in `test/markdown-page.test.js`.
4. Update `README.md` with image size/alignment syntax examples.
5. Run tests and generate the real site to verify output.

## Acceptance

- Size tokens: `small|sm|medium|med|large|lg` map to 160/320/960px widths.
- Alignment tokens: `center|left|right` (default center).
- Flow tokens for left/right: `wrap|flow|inline|break|no-wrap|nowrap` (default break).
- No size/alignment token keeps default size and centers image.
- Images are wrapped in `<p>` blocks.
- No new NPM dependency.


## Result

- Implemented image IAL parsing/rendering in `src/lib/markdown-page.js`.
- Added image layout CSS in `src/styles/site.css`.
- Added/updated tests in `test/markdown-page.test.js`.
- Updated `README.md` with image sizing/alignment examples.
- Verified with `npm test` and `npm run generate`.

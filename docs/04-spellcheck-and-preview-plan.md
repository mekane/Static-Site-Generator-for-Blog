# Execution Plan: Preview, Spellcheck, and PII Scan

## Status

- Requirements source: `docs/03-spellcheck-and-preview.md`
- Scope: implementation plan and completed work.
- Current runtime available: Node.js `v24.15.0`.
- Current project style: CommonJS JavaScript, minimal NPM dependencies, unit tests for all code.
- Confirmed decisions:
  - `typo-js` is used for spellchecking.
  - `compromise` is used for person-name detection only.
  - The short PII flags `--skip-pii` and `--fail-on-pii` are used.
  - Preview opens `blog/index.html` directly via a `file://` URL.

## Requirement Summary

### Preview

- Add an npm `preview` command.
- Preview must force a fresh build and open the generated blog in the default browser.
- Do not add NPM dependencies unless absolutely necessary.

### Spellcheck

- During the existing generate flow, scan the text content of each page.
- Print one consolidated warning section at the end of the build.
- Add one minimal npm dependency for spellchecking.
- Add command-line arguments to:
  - skip spellchecking;
  - fail the build and skip output if spelling issues are found.
- The skip and fail arguments for spellchecking must be mutually exclusive.
- Read optional `spellcheck-ignore.txt` from the project root, one word per line.

### PII Scan

- During the existing generate flow, scan page text for person names only.
- Do not flag places, organizations, email addresses, phone numbers, or other structured PII.
- Print one consolidated warning section at the end of the build, separate from the spellcheck section.
- Add a minimal npm dependency for scanning if a suitable one exists.
- Add command-line arguments to:
  - skip the PII scan;
  - fail the build and skip output if PII scan warnings are found.
- The skip and fail arguments for PII scanning must be mutually exclusive.
- Read optional `pii-ignore.txt` from the project root, one word per line.

## Recommended Module Choices

### Preview: no new dependency (recommended)

Use Node built-ins:

- `node:child_process` to launch the platform command.
- `node:url.pathToFileURL` to turn `blog/index.html` into a safe `file://` URL.

Platform commands:

| Platform | Command                        |
| -------- | ------------------------------ |
| Windows  | `cmd /c start "" "<file-url>"` |
| macOS    | `open "<file-url>"`            |
| Linux    | `xdg-open "<file-url>"`        |

**Recommendation:** no dependency. The generated site is plain static HTML/CSS/images, so opening `blog/index.html` via `file://` is sufficient.

Alternative: add the `open` npm package for cross-platform browser opening. It is convenient but unnecessary for this project's needs.

### Spellcheck options

| Option                        | Type                             | Pros                                                                                                                                                                                        | Cons                                                                                             | Recommendation                                                                    |
| ----------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| `typo-js`                     | Pure JS Hunspell-style checker   | Zero transitive dependencies; current version supports CommonJS `require`; ships English dictionaries; actively updated; simple `check()` API; lightweight compared with full linting tools | We still need our own tokenizer and ignore-list filtering                                        | **Recommended**                                                                   |
| `cspell` / `cspell-lib`       | Full spellchecking tool/library  | Very active; self-contained local dictionaries; strong Markdown/code support; built-in custom word lists; high-quality suggestions                                                          | Much larger dependency footprint; more configuration than needed; cspell 10 requires Node 22.18+ | Good fallback if we want maximum spelling quality and accept a heavier dependency |
| `nspell` + `dictionary-en`    | Pure JS Hunspell-compatible pair | Small conceptual footprint; familiar Hunspell dictionaries                                                                                                                                  | Requires two packages; no tokenizer; last release was years ago                                  | Not recommended                                                                   |
| `spellchecker`                | Native bindings                  | Uses OS/native spellcheckers                                                                                                                                                                | Archived project; native build/platform issues; inconsistent dictionaries across OSes            | Not recommended                                                                   |
| `nodehun` / `hunspell-native` | Native Hunspell bindings         | Powerful Hunspell behavior                                                                                                                                                                  | Native compilation/binary concerns; larger footprint; overkill                                   | Not recommended                                                                   |

**Recommended dependency:** `typo-js`.

Rationale: it best matches the project requirement for one minimal npm dependency while still providing a real dictionary-based checker. The project can implement the small amount of tokenization and ignore handling it needs locally.

### Person-name scan options

This feature is scoped to person names only. It should not flag places, organizations, emails, phone numbers, or other structured PII.

| Option                                                              | Type                              | Pros                                                                                                                                    | Cons                                                                                                                                            | Recommendation                                        |
| ------------------------------------------------------------------- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `compromise`                                                        | Rule-based NLP library            | Pure JS, offline, no model download; `.people()` directly targets person names; actively maintained; small enough for a utility project | v14 is ESM-oriented, so CommonJS code should use dynamic `import()`; person-name detection is heuristic and will have false positives/negatives | **Recommended**                                       |
| `@pii-mask/core` + `@pii-mask/nlp`                                  | Purpose-built PII masking toolkit | Includes person-name detection among many detectors                                                                                     | Multiple packages/peer dependencies; newer and lower adoption; most features are outside the requested scope                                    | Not recommended for current scope                     |
| `wink-nlp` + `wink-eng-lite-web-model`                              | NLP with pre-trained model        | Broader named-entity coverage; established package                                                                                      | Model is a second dependency and much heavier; overkill for person-name-only scanning                                                           | Good fallback if `compromise` quality is insufficient |
| `wink-ner` + `wink-tokenizer`                                       | Gazetteer-based NER               | Small core; customizable                                                                                                                | Requires training/gazetteer data; not useful out of the box for arbitrary person names                                                          | Not recommended                                       |
| Custom regex only                                                   | No dependency                     | Zero dependencies; can catch simple capitalized name patterns                                                                           | Cannot reliably detect person names in prose                                                                                                    | Insufficient for the stated requirement               |
| `@kgn-git/privacy-utils`, `unified-ner`, `sensitive-data-sanitizer` | Larger PII/sanitization toolkits  | More comprehensive                                                                                                                      | Larger dependency trees; some have Azure/local LLM/extra service concerns; far beyond current need                                              | Not recommended                                       |

**Recommended dependency:** `compromise`.

Rationale: it is the smallest credible offline option for detecting person names. The scanner should call only `.people()` and apply `pii-ignore.txt`; no additional regex-based PII detectors should be added.

## Assumptions to Confirm

1. Scanner input is the source Markdown text for each `index.md`, including:
   - top-level title;
   - headings;
   - body prose;
   - link text, image alt text, and image captions from optional hover titles.
2. Scanner input excludes:
   - fenced code blocks;
   - inline code;
   - raw URLs;
   - image target URLs and link target URLs;
   - Markdown syntax characters.
3. Ignore files are plain UTF-8 text, one term per line. Blank lines are ignored. Matching is case-insensitive.
4. A "spelling issue" or "PII warning" is a warning by default: the build continues and output is written.
5. Fail flags change behavior so that any warning from that scanner stops the build before any output directory changes are made.
6. `--fail-on-spellcheck` and `--skip-spellcheck` are mutually exclusive. Same for PII flags.
7. `--fail-on-spellcheck` and `--fail-on-pii` may be used together.
8. Existing positional arguments remain supported: `node src/cli/generate-blog.js <content-directory> <output-directory>`.
9. Preview opens `blog/index.html` directly via a `file://` URL.

## Proposed CLI Arguments

```text
--skip-spellcheck
--fail-on-spellcheck

--skip-pii
--fail-on-pii
```

Only the short PII forms are supported. The longer `--skip-pii-scan` and `--fail-on-pii-scan` forms are not used.

## Proposed npm Scripts

```json
{
  "preview": "node src/cli/preview-blog.js",
  "generate": "node src/cli/generate-blog.js",
  "build": "npm run generate",
  "test": "node --test"
}
```

## Proposed File Changes

### New files

```text
src/
  cli/
    preview-blog.js              # forced build + open generated site
  lib/
    command-line-options.js      # parse/validate positional args and flags
    plain-text-extractor.js      # Markdown -> scanner-safe plain text
    ignore-list.js               # read one-term-per-line ignore files
    spellcheck-scanner.js        # typo-js wrapper
    pii-scanner.js               # compromise person-name wrapper
    scan-report.js               # format consolidated warning sections
    browser-launcher.js          # platform-specific open command

test/
  command-line-options.test.js
  plain-text-extractor.test.js
  ignore-list.test.js
  spellcheck-scanner.test.js
  pii-scanner.test.js
  scan-report.test.js
  browser-launcher.test.js
  preview-blog.test.js
```

### Modified files

```text
src/cli/generate-blog.js          # parse flags, run scanners, print warning sections at end
src/lib/site-generator.js         # scan-before-write flow and fail-on-warning behavior
package.json                       # add dependencies and preview script
README.md                          # document preview, flags, and ignore files
test/site-generator.test.js        # add scan/skip/fail behavior tests
```

## Execution Phases

### Phase 1: CLI option parsing

1. Implement `src/lib/command-line-options.js`.
2. Support:
   - existing positional content and output directories;
   - new skip/fail flags;
   - mutual-exclusion validation;
   - unknown flag errors;
   - optional `--help`.
3. Return a structured options object, for example:

```js
{
  contentDirectory: "content",
  outputDirectory: "blog",
  skipSpellcheck: false,
  failOnSpellcheck: false,
  skipPiiScan: false,
  failOnPiiScan: false,
  showHelp: false,
  errors: []
}
```

4. Add unit tests for all parsing and validation rules.

**Deliverable:** CLI arguments are parsed and validated before generation begins.

### Phase 2: Scanner input extraction and ignore files

1. Implement `plain-text-extractor.js`.
2. Extract scanner-safe text from each Markdown page:
   - include title and headings;
   - remove Markdown formatting;
   - remove URLs and code;
   - preserve readable prose, link text, image alt text, and image captions from optional hover titles;
   - remove valid and malformed/unclosed image attribute lists (malformed unclosed lists emit a build warning in `== Content warnings ==`).
3. Implement `ignore-list.js`:
   - read `spellcheck-ignore.txt` and `pii-ignore.txt` from project root;
   - trim whitespace;
   - ignore blank lines;
   - normalize terms case-insensitively.
4. Add unit tests covering Markdown features and ignore-file parsing.

**Deliverable:** consistent text and ignore data for both scanners.

### Phase 3: Spellcheck scanner

1. Add `typo-js` as a dependency.
2. Implement `spellcheck-scanner.js`:
   - initialize the English dictionary once;
   - tokenize extracted page text;
   - ignore words from `spellcheck-ignore.txt`;
   - return structured findings with word, suggestions, and source page.
3. Keep the dependency wrapper behind a module boundary so unit tests can inject a fake checker.
4. Add unit tests for:
   - correct words;
   - misspelled words;
   - ignore list;
   - duplicate words;
   - punctuation/case handling;
   - multiple pages.

**Deliverable:** spellcheck findings are produced as data, not logs.

### Phase 4: PII scanner

1. Add `compromise` as a dependency.
2. Use dynamic `import("compromise")` from the CommonJS wrapper.
3. Implement `pii-scanner.js`:
   - detect person names with `.people()` only;
   - do not call `.places()`, `.organizations()`, or `.topics()`;
   - do not add regex detectors for emails, phone numbers, URLs, or identifiers;
   - apply `pii-ignore.txt`;
   - return structured findings with matched person name and source page.
4. Add unit tests with a fake NLP detector.

**Deliverable:** PII findings are produced as data, separate from spellcheck findings.

### Phase 5: Scan-before-write generation flow

1. Refactor `generateBlogSite` into two phases:
   - **prepare phase**: discover entries, parse page text/models, run enabled scanners, aggregate findings;
   - **write phase**: only if no enabled fail rule is triggered, clean output and write pages/assets/TOC.
2. Return scan findings in the generator result.
3. Behavior:
   - warnings only: generate output and exit 0;
   - `--fail-on-spellcheck` + spelling findings: do not modify output, exit 1;
   - `--fail-on-pii` + PII findings: do not modify output, exit 1;
   - skipped scanners: do not load their dependency or run their scan.
4. Add tests proving output is unchanged when fail rules block the build.

**Deliverable:** "fail the build and skip outputting new content" is implemented safely.

### Phase 6: Consolidated build logs

1. Implement `scan-report.js`.
2. Print sections only after generation/scanning completes, for example:

```text
== Spellcheck warnings ==
- 2026/index.md: "Carribbean" (suggestions: Caribbean)

== PII scan warnings ==
- 2026/index.md: possible person name "Jane Doe"
```

3. If a scanner found no issues, either omit its section or print an explicit "No issues found" line. Decide during implementation based on preferred log verbosity.
4. Keep generation summary and warning sections distinct.
5. Add tests for formatting and section separation.

**Deliverable:** one dedicated warning section per enabled scanner at the end of the build log.

### Phase 7: Preview command

1. Implement `src/cli/preview-blog.js`:
   - force a fresh build by calling the generator directly;
   - forward command-line arguments (including scanner flags) to `runCli`;
   - resolve the generated `blog/index.html`;
   - convert it to a `file://` URL;
   - call `browser-launcher.js`.
2. Implement `browser-launcher.js` with injectable command execution for tests.
3. Add `npm run preview`.
4. Add tests verifying:
   - build runs before browser launch;
   - correct file URL is used;
   - platform command selection;
   - failed build does not launch the browser.

**Deliverable:** `npm run preview` rebuilds and opens the latest output.

### Phase 8: Documentation and verification

1. Update `README.md` with:
   - `npm run preview`;
   - scanner CLI flags;
   - `spellcheck-ignore.txt` format;
   - `pii-ignore.txt` format;
   - behavior of warning-only versus fail modes.
2. Add optional sample ignore files or document that they are optional.
3. Run:
   - `npm test`;
   - `npm run generate`;
   - `npm run preview`.
4. Verify fail modes do not alter `blog/`.
5. Verify warning sections are separate and appear at the end.

## Acceptance Criteria

- `npm run preview` forces a fresh build and opens `blog/index.html` in the default browser.
- Preview adds no NPM dependency.
- Spellcheck runs during normal generation unless skipped.
- PII scan runs during normal generation unless skipped.
- Spellcheck uses one minimal dependency.
- PII scan uses one minimal dependency for person-name detection only.
- Ignore files are read from the project root and support one term per line.
- Skip/fail flags are mutually exclusive per scanner.
- Warning sections are printed once, at the end, and are separate.
- Fail flags stop the build before output files are changed.
- All new code has unit tests and `npm test` passes.

## Implementation Result

- Added `typo-js` and `compromise` as runtime dependencies.
- Added the `npm run preview` command.
- Added build scanners, ignore-file support, consolidated warning sections, and fail/skip CLI options.
- Scoped the PII scan to person names only.
- Preview forwards CLI flags to the build, so scan options apply to preview builds as well.
- Updated `README.md` with build-check and preview usage.
- Verified with `npm test`, `npm run generate`, fail-mode behavior, skip-mode behavior, and `npm run preview`.

## Follow-up Implemented

- Strip malformed/unclosed `{: ...` image attribute lists from HTML and scanner text and emit a warning in the `== Content warnings ==` build-log section (see `docs/05`).

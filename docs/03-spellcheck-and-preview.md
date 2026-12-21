# New Features - Preview, Spellcheck, PII Scan

These features support the overall project goal of outputting high quality content by allowing authors to preview their work,
catch spelling mistakes, and avoid including PII in published work.

## Mode of Operation

1. Preview - an npm command to preview the built blog content.
2. Spellcheck - a scan of the source content markdown that flags potential spelling errors during the output build.
3. PII Scan - a scan of the source content markdown that flags PII during the output build.

## 1. Preview

Add an npm `preview` command that runs the latest build (forced) and opens the output blog in the user's default browser. Do not add NPM dependencies unless absolutely necessary.

## 2. Spellcheck

- During the existing generate flow, pass the text content of each page through a spellchecker.
- Output one single warning section for possible spelling errors in the build logs, at the end of the process.
- Include a minimal npm dependency for doing the spell checking.
- Add a command-line argument to skip spell checking
- Add a command-line argument to fail the build and skip outputting new content if there are spell check issues (mutually exclusive with skip).
- Read an optional spellcheck-ignore.txt file from the project root, where authors can list words to exclude from spell checking. This file should be plain text, one word per line.

## 3. PII Scan

- During the existing generate flow, pass the text content of each page through this scanner to flag proper names and potential Prsonally Identifying Information.
- Output a single dedicated warning section for possible violations of this scan in the build logs, at the end of the process. (separate from the spellcheck output).
- Include a minimal npm dependency for this, if one exists.
- Add a command-line argument to skip pii scan.
- Add a command-line argument to fail the build and skip outputting new content if there are pii scan warnings (mutually exclusive with skip pii scan)
- Read an optional pii-ignore.txt file from the project root, where authors can list words to ignore during pii scans. This file should be plain text, one word per line.

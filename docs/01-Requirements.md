# Markdown to HTML Static Site Generator Requirements

## OVerview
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


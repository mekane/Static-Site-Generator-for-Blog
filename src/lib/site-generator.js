const fs = require("fs");
const path = require("path");
const { discoverBlogEntries } = require("./content-discovery");
const { parseMarkdownPage } = require("./markdown-page");
const { renderBlogPage, renderIndexPage } = require("./html-template");

const DEFAULT_SITE_TITLE = "Marty's Blog";
const DEFAULT_COPYRIGHT_OWNER = "Marty Kane";
const DEFAULT_CONTENT_DIRECTORY_NAME = "content";
const DEFAULT_OUTPUT_DIRECTORY_NAME = "blog";
const STYLESHEET_SOURCE_PATH = path.join(__dirname, "..", "styles", "site.css");
const STYLESHEET_OUTPUT_RELATIVE_PATH = path.join("assets", "site.css");

function ensureDirectoryExists(directoryPath) {
  fs.mkdirSync(directoryPath, { recursive: true });
}

function removeDirectoryContents(directoryPath) {
  if (!fs.existsSync(directoryPath)) {
    return;
  }

  for (const entry of fs.readdirSync(directoryPath)) {
    fs.rmSync(path.join(directoryPath, entry), { recursive: true, force: true });
  }
}

function prepareOutputDirectory(outputDirectoryPath) {
  ensureDirectoryExists(outputDirectoryPath);
  removeDirectoryContents(outputDirectoryPath);
}

function copyDirectoryContents(sourceDirectoryPath, destinationDirectoryPath) {
  if (!fs.existsSync(sourceDirectoryPath)) {
    return 0;
  }

  if (!fs.statSync(sourceDirectoryPath).isDirectory()) {
    return 0;
  }

  ensureDirectoryExists(destinationDirectoryPath);
  let copiedFileCount = 0;

  for (const entry of fs.readdirSync(sourceDirectoryPath, { withFileTypes: true })) {
    const sourcePath = path.join(sourceDirectoryPath, entry.name);
    const destinationPath = path.join(destinationDirectoryPath, entry.name);

    if (entry.isDirectory()) {
      copiedFileCount += copyDirectoryContents(sourcePath, destinationPath);
      continue;
    }

    if (entry.isFile()) {
      ensureDirectoryExists(path.dirname(destinationPath));
      fs.copyFileSync(sourcePath, destinationPath);
      copiedFileCount += 1;
    }
  }

  return copiedFileCount;
}

function getRelativeRootFromOutputDirectory(relativeDirectory) {
  if (!relativeDirectory || relativeDirectory === ".") {
    return ".";
  }

  const depth = relativeDirectory.split(/[\\/]+/).filter(Boolean).length;
  return Array(depth).fill("..").join("/");
}

function writeTextFile(filePath, content) {
  ensureDirectoryExists(path.dirname(filePath));
  fs.writeFileSync(filePath, content, "utf8");
}

function copyStylesheet(outputDirectoryPath) {
  const destinationPath = path.join(outputDirectoryPath, STYLESHEET_OUTPUT_RELATIVE_PATH);
  ensureDirectoryExists(path.dirname(destinationPath));
  fs.copyFileSync(STYLESHEET_SOURCE_PATH, destinationPath);
  return destinationPath;
}

function buildBlogEntryPage(entry, options) {
  const markdownSource = fs.readFileSync(entry.sourceMarkdownPath, "utf8");
  const fallbackTitle = path.basename(entry.relativeDirectory) || "Untitled";
  const pageModel = parseMarkdownPage(markdownSource, { fallbackTitle });
  const relativeRoot = getRelativeRootFromOutputDirectory(entry.relativeDirectory);

  const html = renderBlogPage(pageModel, {
    relativeRoot,
    siteTitle: options.siteTitle,
    copyrightOwner: options.copyrightOwner,
    copyrightYear: options.copyrightYear,
  });

  return {
    title: pageModel.title,
    html,
    relativeRoot,
  };
}

function generateBlogSite(options) {
  const settings = options || {};
  const projectRoot = settings.projectRoot || process.cwd();
  const contentDirectoryPath = path.resolve(projectRoot, settings.contentDirectory || DEFAULT_CONTENT_DIRECTORY_NAME);
  const outputDirectoryPath = path.resolve(projectRoot, settings.outputDirectory || DEFAULT_OUTPUT_DIRECTORY_NAME);
  const siteTitle = settings.siteTitle || DEFAULT_SITE_TITLE;
  const copyrightOwner = settings.copyrightOwner || DEFAULT_COPYRIGHT_OWNER;
  const copyrightYear = settings.copyrightYear || new Date().getFullYear();

  const blogEntries = discoverBlogEntries(contentDirectoryPath);
  prepareOutputDirectory(outputDirectoryPath);

  const generatedEntries = [];
  let copiedImageFileCount = 0;

  for (const entry of blogEntries) {
    const renderedPage = buildBlogEntryPage(entry, {
      siteTitle,
      copyrightOwner,
      copyrightYear,
    });

    const outputFilePath = path.join(outputDirectoryPath, entry.outputHtmlPath);
    writeTextFile(outputFilePath, renderedPage.html);

    const sourceImageDirectory = path.join(entry.sourceDirectory, "img");
    const outputImageDirectory = path.join(outputDirectoryPath, entry.relativeDirectory, "img");
    copiedImageFileCount += copyDirectoryContents(sourceImageDirectory, outputImageDirectory);

    generatedEntries.push({
      title: renderedPage.title,
      relativeDirectory: entry.relativeDirectory,
      outputHtmlPath: entry.outputHtmlPath.replace(/\\/g, "/"),
      urlPath: entry.urlPath,
    });
  }

  const stylesheetPath = copyStylesheet(outputDirectoryPath);
  const indexHtml = renderIndexPage(generatedEntries, {
    relativeRoot: ".",
    siteTitle,
    copyrightOwner,
    copyrightYear,
  });
  const indexOutputPath = path.join(outputDirectoryPath, "index.html");
  writeTextFile(indexOutputPath, indexHtml);

  return {
    contentDirectoryPath,
    outputDirectoryPath,
    indexOutputPath,
    stylesheetPath,
    generatedEntryCount: generatedEntries.length,
    copiedImageFileCount,
    entries: generatedEntries,
  };
}

module.exports = {
  DEFAULT_CONTENT_DIRECTORY_NAME,
  DEFAULT_OUTPUT_DIRECTORY_NAME,
  DEFAULT_COPYRIGHT_OWNER,
  DEFAULT_SITE_TITLE,
  buildBlogEntryPage,
  copyDirectoryContents,
  generateBlogSite,
  getRelativeRootFromOutputDirectory,
  prepareOutputDirectory,
};

const fs = require("fs");
const path = require("path");

const INDEX_FILE_NAME = "index.md";

function toPosixPath(filePath) {
  return filePath.split(path.sep).join("/");
}

function compareEntriesByRelativePath(leftEntry, rightEntry) {
  return leftEntry.relativeDirectory.localeCompare(rightEntry.relativeDirectory);
}

function isDirectory(fullPath) {
  return fs.statSync(fullPath).isDirectory();
}

function readDirectoryEntries(directoryPath) {
  return fs.readdirSync(directoryPath, { withFileTypes: true });
}

function createBlogEntry(contentRootDirectory, entryDirectoryPath) {
  const relativeDirectory = toPosixPath(path.relative(contentRootDirectory, entryDirectoryPath));
  const outputRelativeDirectory = relativeDirectory;

  return {
    titleSourcePath: path.join(entryDirectoryPath, INDEX_FILE_NAME),
    sourceDirectory: entryDirectoryPath,
    sourceMarkdownPath: path.join(entryDirectoryPath, INDEX_FILE_NAME),
    relativeDirectory,
    outputRelativeDirectory,
    outputHtmlPath: path.join(outputRelativeDirectory, "index.html"),
    urlPath: `${toPosixPath(outputRelativeDirectory)}/index.html`,
  };
}

function discoverBlogEntries(contentRootDirectory) {
  if (!fs.existsSync(contentRootDirectory)) {
    throw new Error(`Content directory does not exist: ${contentRootDirectory}`);
  }

  if (!isDirectory(contentRootDirectory)) {
    throw new Error(`Content path is not a directory: ${contentRootDirectory}`);
  }

  const discoveredEntries = [];

  function walkDirectory(directoryPath) {
    const directoryEntries = readDirectoryEntries(directoryPath)
      .slice()
      .sort((left, right) => left.name.localeCompare(right.name));

    const hasIndexFile = directoryEntries.some(
      (entry) => entry.isFile() && entry.name.toLowerCase() === INDEX_FILE_NAME
    );

    if (hasIndexFile) {
      discoveredEntries.push(createBlogEntry(contentRootDirectory, directoryPath));
    }

    for (const directoryEntry of directoryEntries) {
      if (!directoryEntry.isDirectory()) {
        continue;
      }

      walkDirectory(path.join(directoryPath, directoryEntry.name));
    }
  }

  walkDirectory(contentRootDirectory);
  discoveredEntries.sort(compareEntriesByRelativePath);
  return discoveredEntries;
}

module.exports = {
  INDEX_FILE_NAME,
  discoverBlogEntries,
};

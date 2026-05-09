/**
 * scanner.js — Recursive file scanner
 *
 * Walks a directory tree collecting file metadata for detectors.
 * Respects skip-lists (node_modules, .git, etc.) and file-size limits.
 */

import { readdir, stat, readFile } from 'node:fs/promises';
import { join, relative, extname, basename } from 'node:path';

// Directories that should never be traversed
const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  'coverage',
  '.next',
  '.nuxt',
  '.cache',
  '.turbo',
  '.vercel',
  '.output',
  '__pycache__',
]);

// File extensions we care about for content analysis
const INCLUDE_EXTENSIONS = new Set([
  '.js', '.ts', '.jsx', '.tsx', '.mjs', '.cjs',
  '.json',
  '.yaml', '.yml',
  '.env',
  '.css', '.scss', '.sass',
  '.vue', '.svelte',
  '.prisma',
  '.graphql', '.gql',
]);

// Max file size to read (500 KB) — avoids hanging on huge bundles
const MAX_FILE_SIZE = 500 * 1024;

/**
 * Represents a scanned file with its metadata and (optionally) content.
 * @typedef {Object} ScannedFile
 * @property {string} absolutePath  - Full path on disk
 * @property {string} relativePath  - Path relative to scan root
 * @property {string} name          - File basename
 * @property {string} ext           - Extension (lowercase, includes dot)
 * @property {number} size          - Size in bytes
 * @property {string|null} content  - File content (null if skipped/binary)
 */

/**
 * Scan a project directory recursively.
 *
 * @param {string} rootDir - Absolute path to the project root
 * @returns {Promise<ScannedFile[]>}
 */
export async function scanDirectory(rootDir) {
  const files = [];
  await walk(rootDir, rootDir, files);
  return files;
}

/**
 * Internal recursive walker.
 */
async function walk(currentDir, rootDir, accumulator) {
  let entries;
  try {
    entries = await readdir(currentDir, { withFileTypes: true });
  } catch {
    // Permission denied or broken symlink — skip silently
    return;
  }

  for (const entry of entries) {
    const fullPath = join(currentDir, entry.name);

    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      await walk(fullPath, rootDir, accumulator);
      continue;
    }

    if (!entry.isFile()) continue;

    const ext = extname(entry.name).toLowerCase();
    const name = basename(entry.name);

    // .env files don't always have an extension — match by prefix
    const isEnvFile = name.startsWith('.env');
    const isIncluded = INCLUDE_EXTENSIONS.has(ext) || isEnvFile;

    if (!isIncluded) {
      // Still record the file (detectors may check for file existence)
      // but don't read its content
      accumulator.push({
        absolutePath: fullPath,
        relativePath: relative(rootDir, fullPath),
        name,
        ext,
        size: 0,
        content: null,
      });
      continue;
    }

    let fileSize;
    try {
      const fileStat = await stat(fullPath);
      fileSize = fileStat.size;
    } catch {
      continue;
    }

    let content = null;
    if (fileSize <= MAX_FILE_SIZE) {
      try {
        content = await readFile(fullPath, 'utf-8');
      } catch {
        // Binary or unreadable — skip content
      }
    }

    accumulator.push({
      absolutePath: fullPath,
      relativePath: relative(rootDir, fullPath),
      name,
      ext,
      size: fileSize,
      content,
    });
  }
}

/**
 * analyzer.js — Detection aggregator
 *
 * Orchestrates all detectors against a set of scanned files.
 * Handles both single-project and monorepo structures by grouping
 * files per package.json root.
 */

import { readFile } from 'node:fs/promises';
import { join, dirname, relative } from 'node:path';

import { detect as detectFrontend }       from './detectors/frontend.js';
import { detect as detectBackend }        from './detectors/backend.js';
import { detect as detectDatabase }       from './detectors/database.js';
import { detect as detectStyling }        from './detectors/styling.js';
import { detect as detectAuth }           from './detectors/auth.js';
import { detect as detectLanguage }       from './detectors/language.js';
import { detect as detectTesting }        from './detectors/testing.js';
import { detect as detectBuildTools }     from './detectors/build-tools.js';
import { detect as detectPackageManager } from './detectors/package-manager.js';
import { detect as detectOrm }            from './detectors/orm.js';
import { detect as detectGolang }         from './detectors/golang.js';
import { detect as detectMessaging }      from './detectors/messaging.js';

/**
 * @typedef {Object} ProjectReport
 * @property {string} label         - Sub-project label (e.g. "frontend/", "" for root)
 * @property {string} projectPath   - Absolute path to this sub-project's root
 * @property {Object} stacks        - Map of category → Detection[]
 * @property {number} totalDetected - Count of "detected" technologies
 */

/**
 * Run all detectors against scanned files, returning one report per
 * package.json found (monorepo support).
 *
 * @param {import('./scanner.js').ScannedFile[]} allFiles - All files from scanner
 * @param {string} rootDir - Absolute path of the scan root
 * @returns {Promise<ProjectReport[]>}
 */
export async function analyze(allFiles, rootDir) {
  // Find all package.json files to identify project roots
  const packageJsonFiles = allFiles.filter(f => f.name === 'package.json');

  // If no package.json found at all, treat the whole directory as one project
  if (packageJsonFiles.length === 0) {
    return [await analyzeProject(allFiles, rootDir, '')];
  }

  const reports = [];

  for (const pkgFile of packageJsonFiles) {
    const projectRoot = dirname(pkgFile.absolutePath);
    const label = relative(rootDir, projectRoot) || '';

    // Scope files to this sub-project: files that live under this package root
    const scopedFiles = allFiles.filter(f =>
      f.absolutePath.startsWith(projectRoot + '/')
      || f.absolutePath === projectRoot
    );

    const report = await analyzeProject(scopedFiles, projectRoot, label, pkgFile);
    reports.push(report);
  }

  return reports;
}

/**
 * Run all detectors for a single project root.
 *
 * @param {import('./scanner.js').ScannedFile[]} files
 * @param {string} projectRoot
 * @param {string} label
 * @param {import('./scanner.js').ScannedFile} [pkgFile] - package.json file object
 * @returns {Promise<ProjectReport>}
 */
async function analyzeProject(files, projectRoot, label, pkgFile) {
  // Parse package.json if available
  let packageJson = null;
  if (pkgFile && pkgFile.content) {
    try {
      packageJson = JSON.parse(pkgFile.content);
    } catch {
      // Malformed package.json — continue without it
    }
  }

  // Run all detectors
  const stacks = {
    frontend:       detectFrontend(files, packageJson),
    backend:        detectBackend(files, packageJson),
    database:       detectDatabase(files, packageJson),
    styling:        detectStyling(files, packageJson),
    auth:           detectAuth(files, packageJson),
    language:       detectLanguage(files, packageJson),
    testing:        detectTesting(files, packageJson),
    buildTools:     detectBuildTools(files, packageJson),
    packageManager: detectPackageManager(files, packageJson),
    orm:            detectOrm(files, packageJson),
    golang:         detectGolang(files, packageJson),
    messaging:      detectMessaging(files, packageJson),
  };

  // Count only "detected" (high confidence) items
  const totalDetected = Object.values(stacks)
    .flat()
    .filter(d => d.confidence === 'detected')
    .length;

  return {
    label,
    projectPath: projectRoot,
    stacks,
    totalDetected,
  };
}

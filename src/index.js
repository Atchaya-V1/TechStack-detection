#!/usr/bin/env node
/**
 * index.js — CLI entry point
 *
 * Wires together Commander.js, the scanner, analyzer, and formatter.
 * All options defined here must stay in sync with README.md.
 */

import { resolve, isAbsolute } from 'node:path';
import { access }              from 'node:fs/promises';
import { createRequire }       from 'node:module';
import { fileURLToPath }       from 'node:url';
import { dirname, join }       from 'node:path';

import { Command }             from 'commander';
import chalk                   from 'chalk';

import { scanDirectory }       from './scanner.js';
import { analyze }             from './analyzer.js';
import { printReport, printJson, writeJsonReport } from './formatter.js';

// ─── Version from package.json ────────────────────────────────────────────────
const __dirname  = dirname(fileURLToPath(import.meta.url));
const require    = createRequire(import.meta.url);
const { version } = require('../package.json');

// ─── CLI Definition ───────────────────────────────────────────────────────────
const program = new Command();

program
  .name('devstack-detect')
  .description('Analyze a project folder and detect the full technology stack.')
  .version(version, '-v, --version', 'Show tool version')
  .argument('<path>', 'Path to the project folder to analyze')
  .option('--json',              'Output results as JSON to stdout')
  .option('--output <file>',     'Save JSON report to a file')
  .option('--verbose',           'Show which files triggered each detection')
  .option('--ci',                'Exit with code 1 if nothing is detected (CI pipelines)')
  .action(async (targetPath, options) => {
    // ── Resolve and validate the target path ─────────────────────────────────
    const absolutePath = isAbsolute(targetPath)
      ? targetPath
      : resolve(process.cwd(), targetPath);

    try {
      await access(absolutePath);
    } catch {
      console.error(chalk.red(`✖  Cannot access path: ${targetPath}`));
      console.error(chalk.gray('   Check that the directory exists and you have read permission.'));
      process.exit(1);
    }

    // ── Scan ─────────────────────────────────────────────────────────────────
    if (!options.json) {
      process.stdout.write(chalk.gray('\n  Scanning…'));
    }

    let files;
    try {
      files = await scanDirectory(absolutePath);
    } catch (err) {
      console.error(chalk.red(`\n✖  Scan failed: ${err.message}`));
      process.exit(1);
    }

    if (!options.json) {
      // Clear the "Scanning…" line
      process.stdout.write('\r' + ' '.repeat(20) + '\r');
    }

    if (files.length === 0) {
      console.error(chalk.yellow('⚠  No files found in the specified directory.'));
      if (options.ci) process.exit(1);
      process.exit(0);
    }

    // ── Analyze ──────────────────────────────────────────────────────────────
    let reports;
    try {
      reports = await analyze(files, absolutePath);
    } catch (err) {
      console.error(chalk.red(`\n✖  Analysis failed: ${err.message}`));
      process.exit(1);
    }

    // ── CI mode: exit 1 if nothing detected ──────────────────────────────────
    if (options.ci) {
      const totalAcrossAll = reports.reduce((sum, r) => sum + r.totalDetected, 0);
      if (totalAcrossAll === 0) {
        console.error(chalk.red('✖  No technologies detected. Exiting with code 1 (CI mode).'));
        process.exit(1);
      }
    }

    // ── Output ───────────────────────────────────────────────────────────────
    if (options.output) {
      // Write JSON to file, also print report to terminal
      try {
        await writeJsonReport(reports, options.output);
      } catch (err) {
        console.error(chalk.red(`✖  Failed to write output file: ${err.message}`));
        process.exit(1);
      }
      printReport(reports, targetPath, options.verbose || false);
    } else if (options.json) {
      printJson(reports);
    } else {
      printReport(reports, targetPath, options.verbose || false);
    }
  });

// ─── Parse & run ─────────────────────────────────────────────────────────────
program.parse(process.argv);

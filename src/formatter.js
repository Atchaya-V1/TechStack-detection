/**
 * formatter.js — CLI output formatter
 *
 * Responsible for rendering the final terminal output using chalk.
 * Also handles JSON output mode and file output mode.
 */

import { writeFile } from 'node:fs/promises';
import chalk from 'chalk';

// ─── Symbols ─────────────────────────────────────────────────────────────────
const TICK    = '✔';
const WAVE    = '~';
const DIVIDER = '═'.repeat(47);

/**
 * Render one detection line with color coding.
 *
 * @param {import('./confidence.js').Detection} detection
 * @param {boolean} verbose - Whether to show signal sources
 */
function renderDetection(detection, verbose = false) {
  const { name, confidence, version, signals } = detection;

  const versionStr = version ? chalk.gray(` (${cleanVersion(version)})`) : '';

  if (confidence === 'detected') {
    console.log(`  ${chalk.green(TICK)} ${chalk.white(name)}${versionStr}`);
  } else {
    console.log(`  ${chalk.yellow(WAVE)} ${chalk.gray(name)}${versionStr} ${chalk.yellow('(possible)')}`);
  }

  // In verbose mode, print each signal that triggered the detection
  if (verbose && signals) {
    for (const sig of signals) {
      const fileStr = sig.file ? chalk.gray(` → ${sig.file}`) : '';
      const weight  = sig.strength === 'strong' ? chalk.cyan('[strong]') : chalk.gray('[weak]  ');
      console.log(`       ${weight} ${sig.source}${fileStr}`);
    }
  }
}

/**
 * Strip leading ^ ~ >= from version strings for display.
 */
function cleanVersion(v) {
  return v.replace(/^[\^~>=<]+/, '').split(' ')[0];
}

/**
 * Section header with consistent label width.
 */
function renderSection(label, detections, verbose) {
  if (!detections || detections.length === 0) return;
  console.log(`\n  ${chalk.bold.cyan(label + ':')}`);
  for (const d of detections) {
    renderDetection(d, verbose);
  }
}

/**
 * Compute overall confidence label from total detected count.
 */
function overallConfidenceLabel(totalDetected) {
  if (totalDetected >= 6) return chalk.green('High');
  if (totalDetected >= 3) return chalk.yellow('Medium');
  return chalk.red('Low');
}

/**
 * Print the full devstack report to stdout in a modern, user-friendly format.
 */
export function printReport(reports, targetPath, verbose = false) {
  const isMonorepo = reports.length > 1 || (reports.length === 1 && reports[0].label !== '');

  console.log('\n' + chalk.bold.blue(DIVIDER));
  console.log(chalk.bold.blue(`  🚀 DEVSTACK REPORT — ${targetPath}`));
  console.log(chalk.bold.blue(DIVIDER));

  const categories = {
    frontend: 'FRONTEND',
    backend: 'BACKEND',
    database: 'DATABASE',
    orm: 'DATA & ORM',
    messaging: 'MESSAGING',
    styling: 'STYLING',
    auth: 'AUTHENTICATION',
    testing: 'TESTING',
    buildTools: 'BUILD TOOLS',
    language: 'LANGUAGE',
    golang: 'GO ECOSYSTEM',
    packageManager: 'PACKAGE MANAGER'
  };

  for (const report of reports) {
    const { label, stacks, totalDetected } = report;

    if (isMonorepo && label) {
      console.log(`\n ${chalk.bgMagenta.white.bold(` PROJECT: [${label}/] `)}`);
    }

    let foundAny = false;

    for (const [key, categoryName] of Object.entries(categories)) {
      const detections = stacks[key];
      if (!detections || detections.length === 0) continue;
      
      foundAny = true;
      console.log(`\n  ${chalk.bold.cyan(categoryName)}`);

      for (const det of detections) {
        const isDetected = det.confidence === 'detected';
        const icon = isDetected ? chalk.green(TICK) : chalk.yellow(WAVE);
        const name = isDetected ? chalk.white.bold(det.name) : chalk.gray(det.name);
        const version = det.version ? chalk.gray(`(${cleanVersion(det.version)})`) : '';
        const label = isDetected ? '' : chalk.yellow(' (possible)');

        console.log(`    ${icon} ${name} ${version}${label}`);

        if (verbose && det.signals) {
          for (const sig of det.signals) {
            const weight = sig.strength === 'strong' ? chalk.cyan('●') : chalk.gray('○');
            const file = sig.file ? chalk.dim(` → ${sig.file}`) : '';
            console.log(`      ${weight} ${chalk.gray(sig.source)}${file}`);
          }
        }
      }
    }

    if (!foundAny) {
      console.log(chalk.gray('\n    No technologies detected.'));
    }

    const confidence = overallConfidenceLabel(totalDetected);
    console.log(`\n${chalk.bold.blue(DIVIDER)}`);
    console.log(chalk.bold.blue(`  Detections: ${totalDetected} | Confidence: `) + confidence);
    console.log(chalk.bold.blue(DIVIDER) + '\n');
  }
}

/**
 * Serialize reports to JSON and output to stdout.
 *
 * @param {import('./analyzer.js').ProjectReport[]} reports
 */
export function printJson(reports) {
  // Strip chalk / non-serializable data — just the raw detections
  const output = reports.map(r => ({
    label:         r.label || 'root',
    projectPath:   r.projectPath,
    totalDetected: r.totalDetected,
    stacks:        Object.fromEntries(
      Object.entries(r.stacks).map(([cat, dets]) => [
        cat,
        dets.map(d => ({
          name:       d.name,
          confidence: d.confidence,
          version:    d.version,
          signals:    d.signals.map(s => ({ strength: s.strength, source: s.source, file: s.file })),
        })),
      ])
    ),
  }));

  console.log(JSON.stringify(output, null, 2));
}

/**
 * Write JSON report to a file.
 *
 * @param {import('./analyzer.js').ProjectReport[]} reports
 * @param {string} outputPath
 */
export async function writeJsonReport(reports, outputPath) {
  const output = reports.map(r => ({
    label:         r.label || 'root',
    projectPath:   r.projectPath,
    totalDetected: r.totalDetected,
    stacks:        Object.fromEntries(
      Object.entries(r.stacks).map(([cat, dets]) => [
        cat,
        dets.map(d => ({
          name:       d.name,
          confidence: d.confidence,
          version:    d.version,
          signals:    d.signals.map(s => ({ strength: s.strength, source: s.source, file: s.file })),
        })),
      ])
    ),
  }));

  await writeFile(outputPath, JSON.stringify(output, null, 2), 'utf-8');
  console.log(chalk.green(`✔ Report written to ${outputPath}`));
}

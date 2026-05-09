/**
 * package-manager.js — Package manager detector
 *
 * Detects: npm, yarn, pnpm
 * Strategy: lock-file detection (most reliable signal)
 */

import { buildDetection } from '../confidence.js';

export function detect(files, packageJson) {
  const detections = [];

  // ─── pnpm (check first — pnpm-lock.yaml is unambiguous) ──
  {
    const signals = [];
    const pnpmLock = files.find(f => f.name === 'pnpm-lock.yaml');
    if (pnpmLock) {
      signals.push({ strength: 'strong', source: 'pnpm-lock.yaml exists', file: pnpmLock.relativePath });
    }
    // "packageManager": "pnpm@..." in package.json
    if (packageJson?.packageManager?.startsWith('pnpm')) {
      signals.push({ strength: 'strong', source: '"packageManager" field in package.json' });
    }
    const det = buildDetection('pnpm', signals, null);
    if (det) detections.push(det);
  }

  // ─── Yarn ─────────────────────────────────────────────
  {
    const signals = [];
    const yarnLock = files.find(f => f.name === 'yarn.lock');
    if (yarnLock) {
      signals.push({ strength: 'strong', source: 'yarn.lock exists', file: yarnLock.relativePath });
    }
    // .yarnrc.yml (Yarn Berry)
    const yarnRc = files.find(f => f.name === '.yarnrc.yml' || f.name === '.yarnrc');
    if (yarnRc) {
      signals.push({ strength: 'weak', source: '.yarnrc config file', file: yarnRc.relativePath });
    }
    if (packageJson?.packageManager?.startsWith('yarn')) {
      signals.push({ strength: 'strong', source: '"packageManager" field in package.json' });
    }
    const det = buildDetection('Yarn', signals, null);
    if (det) detections.push(det);
  }

  // ─── npm ──────────────────────────────────────────────
  {
    const signals = [];
    const packageLock = files.find(f => f.name === 'package-lock.json');
    if (packageLock) {
      signals.push({ strength: 'strong', source: 'package-lock.json exists', file: packageLock.relativePath });
    }
    if (packageJson?.packageManager?.startsWith('npm')) {
      signals.push({ strength: 'strong', source: '"packageManager" field in package.json' });
    }
    // .npmrc file
    const npmRc = files.find(f => f.name === '.npmrc');
    if (npmRc) {
      signals.push({ strength: 'weak', source: '.npmrc config file', file: npmRc.relativePath });
    }
    const det = buildDetection('npm', signals, null);
    if (det) detections.push(det);
  }

  return detections;
}

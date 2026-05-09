/**
 * golang.js — Go language detector
 */

import { buildDetection } from '../confidence.js';

export function detect(files, packageJson) {
  const signals = [];

  // Strong signal: go.mod file
  const goMod = files.find(f => f.name === 'go.mod');
  if (goMod) {
    signals.push({ strength: 'strong', source: 'go.mod file found', file: goMod.relativePath });
  }

  // Weak signal: .go files
  const goFiles = files.filter(f => f.ext === '.go');
  if (goFiles.length > 0) {
    signals.push({ strength: 'weak', source: `Go source files found (${goFiles.length})`, file: goFiles[0].relativePath });
  }

  // Weak signal: package main in code
  const mainPkg = files.filter(f => f.content && /\bpackage\s+main\b/.test(f.content));
  if (mainPkg.length > 0) {
    signals.push({ strength: 'weak', source: 'Go "package main" declaration', file: mainPkg[0].relativePath });
  }

  return [buildDetection('Golang', signals, null)].filter(Boolean);
}

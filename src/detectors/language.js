/**
 * language.js — Language detector
 *
 * Detects: TypeScript, JavaScript (ES Modules vs CommonJS)
 */

import { buildDetection } from '../confidence.js';

function hasDep(packageJson, name) {
  if (!packageJson) return false;
  const deps = packageJson.dependencies || {};
  const devDeps = packageJson.devDependencies || {};
  return name in deps || name in devDeps;
}

function getVersion(packageJson, name) {
  if (!packageJson) return null;
  const deps = packageJson.dependencies || {};
  const devDeps = packageJson.devDependencies || {};
  return deps[name] || devDeps[name] || null;
}

export function detect(files, packageJson) {
  const detections = [];

  // ─── TypeScript ──────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'typescript')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: typescript' });
    }
    const tsConfig = files.find(f => f.name === 'tsconfig.json');
    if (tsConfig) {
      signals.push({ strength: 'strong', source: 'tsconfig.json exists', file: tsConfig.relativePath });
    }
    const tsFiles = files.filter(f => f.ext === '.ts' || f.ext === '.tsx');
    if (tsFiles.length > 0) {
      signals.push({ strength: 'weak', source: `.ts/.tsx files found (${tsFiles.length})`, file: tsFiles[0].relativePath });
    }
    const det = buildDetection('TypeScript', signals, getVersion(packageJson, 'typescript'));
    if (det) detections.push(det);
  }

  // ─── JavaScript (ES Modules) ────────────────────────
  {
    const signals = [];
    // "type": "module" in package.json
    if (packageJson && packageJson.type === 'module') {
      signals.push({ strength: 'strong', source: 'package.json "type": "module"' });
    }
    // .mjs files
    const mjsFiles = files.filter(f => f.ext === '.mjs');
    if (mjsFiles.length > 0) {
      signals.push({ strength: 'weak', source: `.mjs files found (${mjsFiles.length})`, file: mjsFiles[0].relativePath });
    }
    // import/export statements in .js files
    const esModuleFiles = files.filter(f =>
      f.ext === '.js' && f.content &&
      /^\s*(import\s+.+\s+from\s+['"]|export\s+(default\s+|const\s+|function\s+|class\s+))/m.test(f.content)
    );
    if (esModuleFiles.length > 0) {
      signals.push({ strength: 'weak', source: 'ES Module import/export in .js files', file: esModuleFiles[0].relativePath });
    }
    const det = buildDetection('JavaScript (ES Modules)', signals, null);
    if (det) detections.push(det);
  }

  // ─── JavaScript (CommonJS) ──────────────────────────
  {
    const signals = [];
    // "type" absent or "commonjs" in package.json
    if (packageJson && (!packageJson.type || packageJson.type === 'commonjs')) {
      // Only signal if there are actually JS files
      const jsFiles = files.filter(f => f.ext === '.js');
      if (jsFiles.length > 0) {
        signals.push({ strength: 'weak', source: 'package.json defaults to CommonJS' });
      }
    }
    // .cjs files
    const cjsFiles = files.filter(f => f.ext === '.cjs');
    if (cjsFiles.length > 0) {
      signals.push({ strength: 'weak', source: `.cjs files found (${cjsFiles.length})`, file: cjsFiles[0].relativePath });
    }
    // require() usage in .js files
    const requireFiles = files.filter(f =>
      f.ext === '.js' && f.content &&
      /\brequire\s*\(\s*['"]/.test(f.content)
    );
    if (requireFiles.length > 0) {
      signals.push({ strength: 'weak', source: 'require() usage in .js files', file: requireFiles[0].relativePath });
    }
    const det = buildDetection('JavaScript (CommonJS)', signals, null);
    if (det) detections.push(det);
  }

  return detections;
}

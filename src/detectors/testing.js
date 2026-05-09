/**
 * testing.js — Testing framework detector
 *
 * Detects: Jest, Vitest, Mocha, Cypress, Playwright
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

  // ─── Jest ────────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'jest')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: jest' });
    }
    if (hasDep(packageJson, '@jest/core')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: @jest/core' });
    }
    const jestConfig = files.find(f =>
      /^jest\.config\.(js|ts|cjs|mjs|json)$/.test(f.name)
    );
    if (jestConfig) {
      signals.push({ strength: 'strong', source: 'jest.config file', file: jestConfig.relativePath });
    }
    // "jest" key inside package.json
    if (packageJson && packageJson.jest) {
      signals.push({ strength: 'strong', source: '"jest" configuration in package.json' });
    }
    // *.test.js / *.spec.js files
    const testFiles = files.filter(f =>
      /\.(test|spec)\.(js|jsx|ts|tsx)$/.test(f.name)
    );
    if (testFiles.length > 0) {
      signals.push({ strength: 'weak', source: `Test files found (${testFiles.length})`, file: testFiles[0].relativePath });
    }
    const det = buildDetection('Jest', signals, getVersion(packageJson, 'jest'));
    if (det) detections.push(det);
  }

  // ─── Vitest ──────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'vitest')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: vitest' });
    }
    const vitestConfig = files.find(f =>
      /^vitest\.config\.(js|ts|mjs)$/.test(f.name)
    );
    if (vitestConfig) {
      signals.push({ strength: 'strong', source: 'vitest.config file', file: vitestConfig.relativePath });
    }
    // import { describe, it } from 'vitest'
    const vitestImports = files.filter(f =>
      f.content && /from\s+['"]vitest['"]/.test(f.content)
    );
    if (vitestImports.length > 0) {
      signals.push({ strength: 'weak', source: 'vitest imports in source', file: vitestImports[0].relativePath });
    }
    const det = buildDetection('Vitest', signals, getVersion(packageJson, 'vitest'));
    if (det) detections.push(det);
  }

  // ─── Mocha ───────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'mocha')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: mocha' });
    }
    const mochaConfig = files.find(f =>
      f.name === '.mocharc.yml' || f.name === '.mocharc.json' || f.name === '.mocharc.js'
    );
    if (mochaConfig) {
      signals.push({ strength: 'strong', source: '.mocharc config file', file: mochaConfig.relativePath });
    }
    // "mocha" in scripts
    if (packageJson?.scripts) {
      const hasInScripts = Object.values(packageJson.scripts).some(s => /\bmocha\b/.test(s));
      if (hasInScripts) {
        signals.push({ strength: 'weak', source: '"mocha" in package.json scripts' });
      }
    }
    const det = buildDetection('Mocha', signals, getVersion(packageJson, 'mocha'));
    if (det) detections.push(det);
  }

  // ─── Cypress ─────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'cypress')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: cypress' });
    }
    const cypressConfig = files.find(f =>
      /^cypress\.config\.(js|ts|cjs|mjs)$/.test(f.name) || f.name === 'cypress.json'
    );
    if (cypressConfig) {
      signals.push({ strength: 'strong', source: 'cypress.config file', file: cypressConfig.relativePath });
    }
    // cypress/ directory
    const cypressDir = files.some(f => /^cypress\//.test(f.relativePath));
    if (cypressDir) {
      signals.push({ strength: 'weak', source: 'cypress/ directory exists' });
    }
    const det = buildDetection('Cypress', signals, getVersion(packageJson, 'cypress'));
    if (det) detections.push(det);
  }

  // ─── Playwright ──────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, '@playwright/test')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: @playwright/test' });
    }
    if (hasDep(packageJson, 'playwright')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: playwright' });
    }
    const playwrightConfig = files.find(f =>
      /^playwright\.config\.(js|ts)$/.test(f.name)
    );
    if (playwrightConfig) {
      signals.push({ strength: 'strong', source: 'playwright.config file', file: playwrightConfig.relativePath });
    }
    const det = buildDetection('Playwright', signals, getVersion(packageJson, '@playwright/test') || getVersion(packageJson, 'playwright'));
    if (det) detections.push(det);
  }

  return detections;
}

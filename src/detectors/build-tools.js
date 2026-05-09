/**
 * build-tools.js — Build tool detector
 *
 * Detects: Vite, Webpack, Rollup, esbuild, Turbopack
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

  // ─── Vite ────────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'vite')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: vite' });
    }
    const viteConfig = files.find(f =>
      /^vite\.config\.(js|ts|mjs|cjs)$/.test(f.name)
    );
    if (viteConfig) {
      signals.push({ strength: 'strong', source: 'vite.config file', file: viteConfig.relativePath });
    }
    // vite in scripts
    if (packageJson?.scripts) {
      const hasInScripts = Object.values(packageJson.scripts).some(s => /\bvite\b/.test(s));
      if (hasInScripts) {
        signals.push({ strength: 'weak', source: '"vite" in package.json scripts' });
      }
    }
    const det = buildDetection('Vite', signals, getVersion(packageJson, 'vite'));
    if (det) detections.push(det);
  }

  // ─── Webpack ─────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'webpack')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: webpack' });
    }
    if (hasDep(packageJson, 'webpack-cli')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: webpack-cli' });
    }
    const webpackConfig = files.find(f =>
      /^webpack\.config\.(js|ts|cjs|mjs)$/.test(f.name)
    );
    if (webpackConfig) {
      signals.push({ strength: 'strong', source: 'webpack.config file', file: webpackConfig.relativePath });
    }
    const det = buildDetection('Webpack', signals, getVersion(packageJson, 'webpack'));
    if (det) detections.push(det);
  }

  // ─── Rollup ──────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'rollup')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: rollup' });
    }
    const rollupConfig = files.find(f =>
      /^rollup\.config\.(js|ts|mjs|cjs)$/.test(f.name)
    );
    if (rollupConfig) {
      signals.push({ strength: 'strong', source: 'rollup.config file', file: rollupConfig.relativePath });
    }
    const det = buildDetection('Rollup', signals, getVersion(packageJson, 'rollup'));
    if (det) detections.push(det);
  }

  // ─── esbuild ─────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'esbuild')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: esbuild' });
    }
    // esbuild in scripts
    if (packageJson?.scripts) {
      const hasInScripts = Object.values(packageJson.scripts).some(s => /\besbuild\b/.test(s));
      if (hasInScripts) {
        signals.push({ strength: 'weak', source: '"esbuild" in package.json scripts' });
      }
    }
    const det = buildDetection('esbuild', signals, getVersion(packageJson, 'esbuild'));
    if (det) detections.push(det);
  }

  // ─── Turbopack ───────────────────────────────────────
  {
    const signals = [];
    // Turbopack ships with Next.js 13+ and is enabled via --turbo flag
    if (hasDep(packageJson, 'turbopack')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: turbopack' });
    }
    // --turbo flag in scripts
    if (packageJson?.scripts) {
      const hasInScripts = Object.values(packageJson.scripts).some(s => /--turbo/.test(s));
      if (hasInScripts) {
        signals.push({ strength: 'strong', source: '"--turbo" flag in package.json scripts' });
      }
    }
    // turbo.json config (Turborepo + Turbopack)
    const turboJson = files.find(f => f.name === 'turbo.json');
    if (turboJson) {
      signals.push({ strength: 'weak', source: 'turbo.json config file', file: turboJson.relativePath });
    }
    const det = buildDetection('Turbopack', signals, null);
    if (det) detections.push(det);
  }

  return detections;
}
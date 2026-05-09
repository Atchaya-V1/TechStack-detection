/**
 * frontend.js — Frontend framework detector
 *
 * Detects: React, Vue, Angular, Svelte, Next.js, Nuxt.js
 */

import { buildDetection } from '../confidence.js';

/**
 * Helper: check if a dependency exists in package.json
 */
function hasDep(packageJson, name) {
  if (!packageJson) return false;
  const deps = packageJson.dependencies || {};
  const devDeps = packageJson.devDependencies || {};
  return name in deps || name in devDeps;
}

/**
 * Helper: get version from package.json deps
 */
function getVersion(packageJson, name) {
  if (!packageJson) return null;
  const deps = packageJson.dependencies || {};
  const devDeps = packageJson.devDependencies || {};
  return deps[name] || devDeps[name] || null;
}

/**
 * @param {import('../scanner.js').ScannedFile[]} files
 * @param {Object|null} packageJson - Parsed package.json content
 * @returns {import('../confidence.js').Detection[]}
 */
export function detect(files, packageJson) {
  const detections = [];

  // ─── React ───────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'react')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: react' });
    }
    // .jsx / .tsx files
    const jsxFiles = files.filter(f => f.ext === '.jsx' || f.ext === '.tsx');
    if (jsxFiles.length > 0) {
      signals.push({ strength: 'weak', source: `.jsx/.tsx files found (${jsxFiles.length})`, file: jsxFiles[0].relativePath });
    }
    // useState / useEffect in source
    const reactHookFiles = files.filter(f =>
      f.content && /\b(useState|useEffect|useContext|useReducer|useRef)\b/.test(f.content)
    );
    if (reactHookFiles.length > 0) {
      signals.push({ strength: 'weak', source: 'React hooks usage in source', file: reactHookFiles[0].relativePath });
    }
    const det = buildDetection('React', signals, getVersion(packageJson, 'react'));
    if (det) detections.push(det);
  }

  // ─── Vue ─────────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'vue')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: vue' });
    }
    const vueFiles = files.filter(f => f.ext === '.vue');
    if (vueFiles.length > 0) {
      signals.push({ strength: 'strong', source: `.vue files found (${vueFiles.length})`, file: vueFiles[0].relativePath });
    }
    const createAppFiles = files.filter(f =>
      f.content && /\bcreateApp\s*\(/.test(f.content)
    );
    if (createAppFiles.length > 0) {
      signals.push({ strength: 'weak', source: 'createApp() usage in source', file: createAppFiles[0].relativePath });
    }
    const det = buildDetection('Vue', signals, getVersion(packageJson, 'vue'));
    if (det) detections.push(det);
  }

  // ─── Angular ─────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, '@angular/core')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: @angular/core' });
    }
    const angularJson = files.find(f => f.name === 'angular.json');
    if (angularJson) {
      signals.push({ strength: 'strong', source: 'angular.json config file', file: angularJson.relativePath });
    }
    const decoratorFiles = files.filter(f =>
      f.content && /@(Component|NgModule|Injectable)\s*\(/.test(f.content)
    );
    if (decoratorFiles.length > 0) {
      signals.push({ strength: 'weak', source: 'Angular decorators in source', file: decoratorFiles[0].relativePath });
    }
    const det = buildDetection('Angular', signals, getVersion(packageJson, '@angular/core'));
    if (det) detections.push(det);
  }

  // ─── Svelte ──────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'svelte')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: svelte' });
    }
    const svelteFiles = files.filter(f => f.ext === '.svelte');
    if (svelteFiles.length > 0) {
      signals.push({ strength: 'strong', source: `.svelte files found (${svelteFiles.length})`, file: svelteFiles[0].relativePath });
    }
    const svelteConfig = files.find(f => f.name === 'svelte.config.js' || f.name === 'svelte.config.ts');
    if (svelteConfig) {
      signals.push({ strength: 'strong', source: 'svelte.config file', file: svelteConfig.relativePath });
    }
    const det = buildDetection('Svelte', signals, getVersion(packageJson, 'svelte'));
    if (det) detections.push(det);
  }

  // ─── Next.js ─────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'next')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: next' });
    }
    const nextConfig = files.find(f =>
      /^next\.config\.(js|mjs|ts)$/.test(f.name)
    );
    if (nextConfig) {
      signals.push({ strength: 'strong', source: 'next.config file', file: nextConfig.relativePath });
    }
    // /pages or /app directory (Next.js convention)
    const hasAppDir = files.some(f => /^(app|pages)\//.test(f.relativePath));
    if (hasAppDir) {
      signals.push({ strength: 'weak', source: '/app or /pages directory exists' });
    }
    const det = buildDetection('Next.js', signals, getVersion(packageJson, 'next'));
    if (det) detections.push(det);
  }

  // ─── Nuxt.js ─────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'nuxt')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: nuxt' });
    }
    const nuxtConfig = files.find(f =>
      /^nuxt\.config\.(js|ts)$/.test(f.name)
    );
    if (nuxtConfig) {
      signals.push({ strength: 'strong', source: 'nuxt.config file', file: nuxtConfig.relativePath });
    }
    const det = buildDetection('Nuxt.js', signals, getVersion(packageJson, 'nuxt'));
    if (det) detections.push(det);
  }

  return detections;
}

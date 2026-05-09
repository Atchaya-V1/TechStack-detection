/**
 * styling.js — CSS/Styling detector
 *
 * Detects: TailwindCSS, styled-components, Sass/SCSS, CSS Modules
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

  // ─── TailwindCSS ─────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'tailwindcss')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: tailwindcss' });
    }
    const tailwindConfig = files.find(f =>
      /^tailwind\.config\.(js|ts|cjs|mjs)$/.test(f.name)
    );
    if (tailwindConfig) {
      signals.push({ strength: 'strong', source: 'tailwind.config file', file: tailwindConfig.relativePath });
    }
    // @tailwind directive in CSS files
    const tailwindDirective = files.filter(f =>
      f.content && (f.ext === '.css' || f.ext === '.scss') && /@tailwind\s/.test(f.content)
    );
    if (tailwindDirective.length > 0) {
      signals.push({ strength: 'weak', source: '@tailwind directive in CSS', file: tailwindDirective[0].relativePath });
    }
    const det = buildDetection('TailwindCSS', signals, getVersion(packageJson, 'tailwindcss'));
    if (det) detections.push(det);
  }

  // ─── styled-components ──────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'styled-components')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: styled-components' });
    }
    // styled.div`` or styled() patterns
    const styledPatterns = files.filter(f =>
      f.content && /styled\.\w+`/.test(f.content)
    );
    if (styledPatterns.length > 0) {
      signals.push({ strength: 'weak', source: 'styled-components template literals', file: styledPatterns[0].relativePath });
    }
    const det = buildDetection('styled-components', signals, getVersion(packageJson, 'styled-components'));
    if (det) detections.push(det);
  }

  // ─── Sass / SCSS ─────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'sass')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: sass' });
    }
    if (hasDep(packageJson, 'node-sass')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: node-sass' });
    }
    const scssFiles = files.filter(f => f.ext === '.scss' || f.ext === '.sass');
    if (scssFiles.length > 0) {
      signals.push({ strength: 'strong', source: `.scss/.sass files found (${scssFiles.length})`, file: scssFiles[0].relativePath });
    }
    const det = buildDetection('Sass/SCSS', signals, getVersion(packageJson, 'sass') || getVersion(packageJson, 'node-sass'));
    if (det) detections.push(det);
  }

  // ─── CSS Modules ─────────────────────────────────────
  {
    const signals = [];
    // .module.css or .module.scss files
    const moduleFiles = files.filter(f =>
      /\.module\.(css|scss|sass)$/.test(f.name)
    );
    if (moduleFiles.length > 0) {
      signals.push({ strength: 'strong', source: `CSS Module files found (${moduleFiles.length})`, file: moduleFiles[0].relativePath });
    }
    // import styles from '*.module.css' in code
    const importModules = files.filter(f =>
      f.content && /import\s+\w+\s+from\s+['"].*\.module\.(css|scss)['"]/.test(f.content)
    );
    if (importModules.length > 0) {
      signals.push({ strength: 'weak', source: 'CSS Module imports in source', file: importModules[0].relativePath });
    }
    const det = buildDetection('CSS Modules', signals, null);
    if (det) detections.push(det);
  }

  return detections;
}

/**
 * backend.js — Backend framework detector
 *
 * Detects: Express.js, Fastify, NestJS, Koa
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

  // ─── Express.js ──────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'express')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: express' });
    }
    // app.get() / app.post() / router.get() patterns
    const expressPatterns = files.filter(f =>
      f.content && /\b(app|router)\.(get|post|put|delete|use)\s*\(/.test(f.content)
    );
    if (expressPatterns.length > 0) {
      signals.push({ strength: 'weak', source: 'Express-style routing patterns', file: expressPatterns[0].relativePath });
    }
    // require('express') or import express
    const importFiles = files.filter(f =>
      f.content && /(require\s*\(\s*['"]express['"]\s*\)|import\s+.*\s+from\s+['"]express['"])/.test(f.content)
    );
    if (importFiles.length > 0) {
      signals.push({ strength: 'weak', source: 'express import/require statement', file: importFiles[0].relativePath });
    }
    const det = buildDetection('Express.js', signals, getVersion(packageJson, 'express'));
    if (det) detections.push(det);
  }

  // ─── Fastify ─────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'fastify')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: fastify' });
    }
    const fastifyPatterns = files.filter(f =>
      f.content && /\bfastify\s*\(/.test(f.content)
    );
    if (fastifyPatterns.length > 0) {
      signals.push({ strength: 'weak', source: 'Fastify instance creation', file: fastifyPatterns[0].relativePath });
    }
    const det = buildDetection('Fastify', signals, getVersion(packageJson, 'fastify'));
    if (det) detections.push(det);
  }

  // ─── NestJS ──────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, '@nestjs/core')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: @nestjs/core' });
    }
    const nestConfig = files.find(f => f.name === 'nest-cli.json');
    if (nestConfig) {
      signals.push({ strength: 'strong', source: 'nest-cli.json config file', file: nestConfig.relativePath });
    }
    // NestJS decorators
    const decoratorFiles = files.filter(f =>
      f.content && /@(Controller|Module|Get|Post|Injectable)\s*\(/.test(f.content)
    );
    if (decoratorFiles.length > 0) {
      signals.push({ strength: 'weak', source: 'NestJS decorators in source', file: decoratorFiles[0].relativePath });
    }
    const det = buildDetection('NestJS', signals, getVersion(packageJson, '@nestjs/core'));
    if (det) detections.push(det);
  }

  // ─── Koa ─────────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'koa')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: koa' });
    }
    const koaPatterns = files.filter(f =>
      f.content && /new\s+Koa\s*\(/.test(f.content)
    );
    if (koaPatterns.length > 0) {
      signals.push({ strength: 'weak', source: 'Koa instance creation', file: koaPatterns[0].relativePath });
    }
    const det = buildDetection('Koa', signals, getVersion(packageJson, 'koa'));
    if (det) detections.push(det);
  }

  return detections;
}

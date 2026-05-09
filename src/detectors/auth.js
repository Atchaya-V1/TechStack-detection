/**
 * auth.js — Authentication detector
 *
 * Detects: JWT (jsonwebtoken), Passport.js, Auth0, NextAuth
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

  // ─── JWT ─────────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'jsonwebtoken')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: jsonwebtoken' });
    }
    if (hasDep(packageJson, 'jose')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: jose' });
    }
    // jwt.sign() / jwt.verify() in code
    const jwtPatterns = files.filter(f =>
      f.content && /\bjwt\.(sign|verify|decode)\s*\(/.test(f.content)
    );
    if (jwtPatterns.length > 0) {
      signals.push({ strength: 'weak', source: 'jwt.sign()/verify() in source', file: jwtPatterns[0].relativePath });
    }
    // JWT_SECRET in .env
    const envFiles = files.filter(f =>
      f.content && f.name.startsWith('.env') && /JWT_SECRET/.test(f.content)
    );
    if (envFiles.length > 0) {
      signals.push({ strength: 'weak', source: 'JWT_SECRET in .env file', file: envFiles[0].relativePath });
    }
    const det = buildDetection('JWT', signals, getVersion(packageJson, 'jsonwebtoken'));
    if (det) detections.push(det);
  }

  // ─── Passport.js ─────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'passport')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: passport' });
    }
    // Check for passport strategies
    const strategyDeps = ['passport-local', 'passport-jwt', 'passport-google-oauth20', 'passport-github2'];
    for (const dep of strategyDeps) {
      if (hasDep(packageJson, dep)) {
        signals.push({ strength: 'weak', source: `package.json dependency: ${dep}` });
        break; // One strategy signal is enough
      }
    }
    const passportPatterns = files.filter(f =>
      f.content && /passport\.(use|authenticate|initialize)\s*\(/.test(f.content)
    );
    if (passportPatterns.length > 0) {
      signals.push({ strength: 'weak', source: 'Passport.js usage in source', file: passportPatterns[0].relativePath });
    }
    const det = buildDetection('Passport.js', signals, getVersion(packageJson, 'passport'));
    if (det) detections.push(det);
  }

  // ─── Auth0 ───────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, '@auth0/nextjs-auth0')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: @auth0/nextjs-auth0' });
    }
    if (hasDep(packageJson, 'auth0')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: auth0' });
    }
    if (hasDep(packageJson, 'express-openid-connect')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: express-openid-connect' });
    }
    // AUTH0_DOMAIN in .env
    const envFiles = files.filter(f =>
      f.content && f.name.startsWith('.env') && /AUTH0_(DOMAIN|CLIENT_ID|SECRET)/.test(f.content)
    );
    if (envFiles.length > 0) {
      signals.push({ strength: 'weak', source: 'Auth0 environment variables in .env', file: envFiles[0].relativePath });
    }
    const det = buildDetection('Auth0', signals, getVersion(packageJson, '@auth0/nextjs-auth0') || getVersion(packageJson, 'auth0'));
    if (det) detections.push(det);
  }

  // ─── NextAuth ────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'next-auth')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: next-auth' });
    }
    if (hasDep(packageJson, '@auth/core')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: @auth/core' });
    }
    // [...nextauth].js or auth.ts route file
    const nextauthFiles = files.filter(f =>
      /\[\.\.\.nextauth\]/.test(f.name) || (f.relativePath && /api\/auth/.test(f.relativePath))
    );
    if (nextauthFiles.length > 0) {
      signals.push({ strength: 'weak', source: 'NextAuth API route file', file: nextauthFiles[0].relativePath });
    }
    // NEXTAUTH_SECRET or NEXTAUTH_URL in .env
    const envFiles = files.filter(f =>
      f.content && f.name.startsWith('.env') && /NEXTAUTH_(SECRET|URL)/.test(f.content)
    );
    if (envFiles.length > 0) {
      signals.push({ strength: 'weak', source: 'NextAuth environment variables in .env', file: envFiles[0].relativePath });
    }
    const det = buildDetection('NextAuth', signals, getVersion(packageJson, 'next-auth'));
    if (det) detections.push(det);
  }

  return detections;
}

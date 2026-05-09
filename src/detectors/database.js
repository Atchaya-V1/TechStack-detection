/**
 * database.js — Database detector
 *
 * Detects: MongoDB (mongoose), PostgreSQL (pg, prisma), MySQL, Redis, SQLite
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

  // ─── MongoDB ─────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'mongoose')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: mongoose' });
    }
    if (hasDep(packageJson, 'mongodb')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: mongodb' });
    }
    // DATABASE_URL=mongodb:// in .env
    const envFiles = files.filter(f =>
      f.content && f.name.startsWith('.env') && /mongodb(\+srv)?:\/\//.test(f.content)
    );
    if (envFiles.length > 0) {
      signals.push({ strength: 'strong', source: 'MongoDB connection string in .env', file: envFiles[0].relativePath });
    }
    // mongoose.connect() in code
    const connectFiles = files.filter(f =>
      f.content && /mongoose\.connect\s*\(/.test(f.content)
    );
    if (connectFiles.length > 0) {
      signals.push({ strength: 'weak', source: 'mongoose.connect() in source', file: connectFiles[0].relativePath });
    }
    const det = buildDetection('MongoDB', signals, getVersion(packageJson, 'mongoose') || getVersion(packageJson, 'mongodb'));
    if (det) detections.push(det);
  }

  // ─── PostgreSQL ──────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'pg')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: pg' });
    }
    if (hasDep(packageJson, '@prisma/client')) {
      // Prisma can use multiple DBs; check schema for postgres
      const prismaSchema = files.find(f => f.name === 'schema.prisma');
      if (prismaSchema && prismaSchema.content && /provider\s*=\s*"postgresql"/.test(prismaSchema.content)) {
        signals.push({ strength: 'strong', source: 'Prisma schema configured for PostgreSQL', file: prismaSchema.relativePath });
      }
    }
    // DATABASE_URL=postgresql:// in .env
    const envFiles = files.filter(f =>
      f.content && f.name.startsWith('.env') && /postgres(ql)?:\/\//.test(f.content)
    );
    if (envFiles.length > 0) {
      signals.push({ strength: 'strong', source: 'PostgreSQL connection string in .env', file: envFiles[0].relativePath });
    }
    const det = buildDetection('PostgreSQL', signals, getVersion(packageJson, 'pg'));
    if (det) detections.push(det);
  }

  // ─── MySQL ───────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'mysql2')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: mysql2' });
    }
    if (hasDep(packageJson, 'mysql')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: mysql' });
    }
    // Check prisma schema for mysql
    const prismaSchema = files.find(f => f.name === 'schema.prisma');
    if (prismaSchema && prismaSchema.content && /provider\s*=\s*"mysql"/.test(prismaSchema.content)) {
      signals.push({ strength: 'strong', source: 'Prisma schema configured for MySQL', file: prismaSchema.relativePath });
    }
    const envFiles = files.filter(f =>
      f.content && f.name.startsWith('.env') && /mysql:\/\//.test(f.content)
    );
    if (envFiles.length > 0) {
      signals.push({ strength: 'strong', source: 'MySQL connection string in .env', file: envFiles[0].relativePath });
    }
    const det = buildDetection('MySQL', signals, getVersion(packageJson, 'mysql2') || getVersion(packageJson, 'mysql'));
    if (det) detections.push(det);
  }

  // ─── Redis ───────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'redis')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: redis' });
    }
    if (hasDep(packageJson, 'ioredis')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: ioredis' });
    }
    const redisPatterns = files.filter(f =>
      f.content && /\b(createClient|Redis)\s*\(/.test(f.content) &&
      f.content && /(redis|ioredis)/.test(f.content)
    );
    if (redisPatterns.length > 0) {
      signals.push({ strength: 'weak', source: 'Redis client usage in source', file: redisPatterns[0].relativePath });
    }
    const det = buildDetection('Redis', signals, getVersion(packageJson, 'redis') || getVersion(packageJson, 'ioredis'));
    if (det) detections.push(det);
  }

  // ─── SQLite ──────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'better-sqlite3')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: better-sqlite3' });
    }
    if (hasDep(packageJson, 'sqlite3')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: sqlite3' });
    }
    // Check prisma schema for sqlite
    const prismaSchema = files.find(f => f.name === 'schema.prisma');
    if (prismaSchema && prismaSchema.content && /provider\s*=\s*"sqlite"/.test(prismaSchema.content)) {
      signals.push({ strength: 'strong', source: 'Prisma schema configured for SQLite', file: prismaSchema.relativePath });
    }
    // .sqlite or .db files
    const dbFiles = files.filter(f => f.ext === '.sqlite' || f.ext === '.db');
    if (dbFiles.length > 0) {
      signals.push({ strength: 'weak', source: 'SQLite database files found', file: dbFiles[0].relativePath });
    }
    const det = buildDetection('SQLite', signals, getVersion(packageJson, 'better-sqlite3') || getVersion(packageJson, 'sqlite3'));
    if (det) detections.push(det);
  }

  return detections;
}

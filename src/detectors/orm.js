/**
 * orm.js — ORM / Data layer detector
 *
 * Detects: Prisma, Mongoose, TypeORM, Sequelize, Drizzle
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

  // ─── Prisma ───────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, '@prisma/client')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: @prisma/client' });
    }
    if (hasDep(packageJson, 'prisma')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: prisma' });
    }
    // prisma/schema.prisma file
    const schemaFile = files.find(f => f.name === 'schema.prisma');
    if (schemaFile) {
      signals.push({ strength: 'strong', source: 'prisma/schema.prisma exists', file: schemaFile.relativePath });
    }
    // new PrismaClient() in code
    const prismaClientFiles = files.filter(f =>
      f.content && /new\s+PrismaClient\s*\(/.test(f.content)
    );
    if (prismaClientFiles.length > 0) {
      signals.push({ strength: 'weak', source: 'new PrismaClient() in source', file: prismaClientFiles[0].relativePath });
    }
    const det = buildDetection('Prisma', signals, getVersion(packageJson, '@prisma/client') || getVersion(packageJson, 'prisma'));
    if (det) detections.push(det);
  }

  // ─── Mongoose ────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'mongoose')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: mongoose' });
    }
    // Schema definitions or model usage
    const mongooseFiles = files.filter(f =>
      f.content && /mongoose\.(Schema|model|connect)\s*\(/.test(f.content)
    );
    if (mongooseFiles.length > 0) {
      signals.push({ strength: 'weak', source: 'mongoose.Schema/model/connect() in source', file: mongooseFiles[0].relativePath });
    }
    const det = buildDetection('Mongoose', signals, getVersion(packageJson, 'mongoose'));
    if (det) detections.push(det);
  }

  // ─── TypeORM ─────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'typeorm')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: typeorm' });
    }
    if (hasDep(packageJson, '@typeorm/core')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: @typeorm/core' });
    }
    // @Entity() decorator
    const typeormFiles = files.filter(f =>
      f.content && /@(Entity|Column|PrimaryGeneratedColumn|Repository)\s*\(/.test(f.content)
    );
    if (typeormFiles.length > 0) {
      signals.push({ strength: 'weak', source: 'TypeORM decorators in source', file: typeormFiles[0].relativePath });
    }
    const det = buildDetection('TypeORM', signals, getVersion(packageJson, 'typeorm'));
    if (det) detections.push(det);
  }

  // ─── Sequelize ───────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'sequelize')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: sequelize' });
    }
    if (hasDep(packageJson, 'sequelize-typescript')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: sequelize-typescript' });
    }
    // .sequelizerc config file
    const seqConfig = files.find(f => f.name === '.sequelizerc');
    if (seqConfig) {
      signals.push({ strength: 'strong', source: '.sequelizerc config file', file: seqConfig.relativePath });
    }
    const seqFiles = files.filter(f =>
      f.content && /new\s+Sequelize\s*\(/.test(f.content)
    );
    if (seqFiles.length > 0) {
      signals.push({ strength: 'weak', source: 'new Sequelize() in source', file: seqFiles[0].relativePath });
    }
    const det = buildDetection('Sequelize', signals, getVersion(packageJson, 'sequelize'));
    if (det) detections.push(det);
  }

  // ─── Drizzle ─────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'drizzle-orm')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: drizzle-orm' });
    }
    if (hasDep(packageJson, 'drizzle-kit')) {
      signals.push({ strength: 'strong', source: 'package.json dependency: drizzle-kit' });
    }
    // drizzle.config.ts / drizzle.config.js
    const drizzleConfig = files.find(f =>
      /^drizzle\.config\.(js|ts|cjs|mjs)$/.test(f.name)
    );
    if (drizzleConfig) {
      signals.push({ strength: 'strong', source: 'drizzle.config file', file: drizzleConfig.relativePath });
    }
    const det = buildDetection('Drizzle', signals, getVersion(packageJson, 'drizzle-orm'));
    if (det) detections.push(det);
  }

  return detections;
}

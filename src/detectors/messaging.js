/**
 * messaging.js — Messaging & Queue detector
 *
 * Detects: Kafka (kafkajs, kafka-node)
 */

import { buildDetection } from '../confidence.js';

function hasDep(packageJson, name) {
  if (!packageJson) return false;
  const deps = packageJson.dependencies || {};
  const devDeps = packageJson.devDependencies || {};
  return name in deps || name in devDeps;
}

export function detect(files, packageJson) {
  const detections = [];

  // ─── Kafka ───────────────────────────────────────────
  {
    const signals = [];
    if (hasDep(packageJson, 'kafkajs') || hasDep(packageJson, 'kafka-node') || hasDep(packageJson, 'node-rdkafka')) {
      signals.push({ strength: 'strong', source: 'Kafka-related npm dependency' });
    }

    // KAFKA_BROKERS or KAFKA_BOOTSTRAP_SERVERS in .env
    const envFiles = files.filter(f =>
      f.content && f.name.startsWith('.env') && /KAFKA_(BROKERS|BOOTSTRAP_SERVERS)/.test(f.content)
    );
    if (envFiles.length > 0) {
      signals.push({ strength: 'strong', source: 'Kafka broker configuration in .env', file: envFiles[0].relativePath });
    }

    // new Kafka() in code
    const kafkaUsage = files.filter(f =>
      f.content && /\bnew\s+Kafka\s*\(/.test(f.content)
    );
    if (kafkaUsage.length > 0) {
      signals.push({ strength: 'weak', source: 'Kafka client usage in source', file: kafkaUsage[0].relativePath });
    }

    const det = buildDetection('Kafka', signals, null);
    if (det) detections.push(det);
  }

  return detections;
}

/**
 * confidence.js — Confidence scoring engine
 *
 * Each detector returns raw signals. This module aggregates them
 * into a final confidence level per technology.
 *
 * Scoring rules:
 *   - 2+ signals → "detected"   (high confidence)
 *   - 1 signal  → "possible"    (low confidence)
 *   - 0 signals → not reported
 *
 * Signal weights:
 *   - "strong" signals (package.json dep, config file) count as 2
 *   - "weak" signals (pattern match in code) count as 1
 */

/**
 * @typedef {'detected' | 'possible'} ConfidenceLevel
 */

/**
 * @typedef {Object} Signal
 * @property {'strong' | 'weak'} strength  - Weight of this signal
 * @property {string} source               - Human-readable origin (e.g. "package.json dependency")
 * @property {string} [file]               - File that triggered this signal
 */

/**
 * @typedef {Object} Detection
 * @property {string} name           - Technology name (e.g. "React")
 * @property {ConfidenceLevel} confidence
 * @property {string|null} version   - Detected version string or null
 * @property {Signal[]} signals      - All signals that contributed
 */

/**
 * Compute the confidence level from a list of signals.
 *
 * @param {Signal[]} signals
 * @returns {ConfidenceLevel | null} - null means no detection
 */
export function computeConfidence(signals) {
  if (!signals || signals.length === 0) return null;

  const totalWeight = signals.reduce((sum, s) => {
    return sum + (s.strength === 'strong' ? 2 : 1);
  }, 0);

  // 2+ total weight → detected; 1 → possible
  return totalWeight >= 2 ? 'detected' : 'possible';
}

/**
 * Build a Detection object from raw data.
 *
 * @param {string} name
 * @param {Signal[]} signals
 * @param {string|null} version
 * @returns {Detection|null} - null if no signals
 */
export function buildDetection(name, signals, version = null) {
  const confidence = computeConfidence(signals);
  if (!confidence) return null;

  return { name, confidence, version, signals };
}

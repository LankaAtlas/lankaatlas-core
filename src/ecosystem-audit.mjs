/**
 * Ecosystem Manifest & Public/Private Boundary Auditor for LankaAtlas.
 * Ensures public manifests, URNs, and documents never leak private research identifiers
 * or contain conflicting endpoint bindings.
 */

import { isValidUrn } from './urn.mjs';

/**
 * Restricted private-corpus identifiers that must never appear in public LankaAtlas artifacts.
 * Stored as case-insensitive regex patterns to avoid repeating private strings verbatim in prose.
 */
export const DEFAULT_RESTRICTED_PATTERNS = Object.freeze([
  /\bwaharaka\b/i,
  /\bbuddha-birthplace-atlas\b/i,
  /\blord-buddha-born-location-research\b/i,
  /\bpath-to-nibbana\b/i,
]);

/**
 * Scan arbitrary text for private-boundary leakage.
 */
export function scanForPrivateBoundaryLeaks(text, patterns = DEFAULT_RESTRICTED_PATTERNS) {
  const source = String(text ?? '');
  const hits = [];
  for (const regex of patterns) {
    if (regex.test(source)) {
      hits.push(regex.source);
    }
  }
  return {
    clean: hits.length === 0,
    matchedPatterns: hits,
  };
}

/**
 * Audit a LankaAtlas ecosystem.json manifest for structural integrity,
 * URN validity, duplicate domains, and privacy boundaries.
 */
export function auditEcosystemManifest(manifest) {
  const errors = [];
  const warnings = [];

  if (!manifest || typeof manifest !== 'object') {
    return { valid: false, errors: ['Manifest must be an object.'], warnings };
  }

  const serialized = JSON.stringify(manifest);
  const leakCheck = scanForPrivateBoundaryLeaks(serialized);
  if (!leakCheck.clean) {
    errors.push(`Privacy boundary violation: matched restricted pattern(s): ${leakCheck.matchedPatterns.join(', ')}`);
  }

  if (!Array.isArray(manifest.projects) || manifest.projects.length === 0) {
    errors.push('manifest.projects must be a non-empty array.');
  } else {
    const seenDomains = new Set();
    const seenIds = new Set();
    for (const p of manifest.projects) {
      if (!p.id || seenIds.has(p.id)) {
        errors.push(`Missing or duplicate project id: "${p.id}".`);
      } else {
        seenIds.add(p.id);
      }

      if (!p.domain || seenDomains.has(p.domain)) {
        errors.push(`Missing or duplicate domain: "${p.domain}".`);
      } else {
        seenDomains.add(p.domain);
      }

      if (!p.nameEn || !p.nameSi) {
        errors.push(`Project "${p.id}" is missing bilingual nameEn/nameSi.`);
      }
      if (!p.shortEn || !p.shortSi) {
        errors.push(`Project "${p.id}" is missing bilingual shortEn/shortSi.`);
      }
      if (p.status === 'live' && typeof p.liveUrl === 'string' && p.liveUrl.includes('github.com')) {
        warnings.push(`Project "${p.id}" is marked "live" but liveUrl points to GitHub (${p.liveUrl}).`);
      }
    }
  }

  // Validate developer.urnExamples if present (replacing <placeholder> with sample_id)
  const urnExamples = manifest.developer?.urnExamples;
  if (Array.isArray(urnExamples)) {
    for (const example of urnExamples) {
      const sample = String(example).replace(/<[^>]+>/g, 'sample_id');
      if (!isValidUrn(sample)) {
        errors.push(`Invalid URN grammar in developer.urnExamples: "${example}".`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

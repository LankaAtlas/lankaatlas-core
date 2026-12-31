/**
 * Epistemic Provenance Envelope Validator, Fail-Closed Promotion Gate,
 * and Scholarly Contradiction Detector for LankaAtlas.
 */

import { isValidUrn } from './urn.mjs';

export const EPISTEMIC_TIERS = Object.freeze([
  'primary_source',
  'translation',
  'commentarial_chronicle',
  'modern_scholarship',
  'ai_hypothesis',
]);

export const WITNESS_TIERS = Object.freeze([
  'primary_source',
  'translation',
  'commentarial_chronicle',
  'modern_scholarship',
]);

export const VERIFICATION_STATUSES = Object.freeze([
  'verified',
  'provisional',
  'disputed',
  'quarantined',
  'refuted',
]);

export const CALENDARS = Object.freeze([
  'BCE_CE',
  'BE',
  'regnal_approximate',
]);

export const REVIEW_DECISIONS = Object.freeze([
  'approved',
  'rejected',
  'needs_more_evidence',
]);

const ALLOWED_ENVELOPE_KEYS = new Set([
  'schema_version',
  'claim_id',
  'subject_urn',
  'predicate',
  'object_value',
  'object_urn',
  'epistemic_tier',
  'verification_status',
  'quote_free',
  'temporal_validity',
  'source_receipts',
  'human_review',
  'labels',
]);
const ALLOWED_RECEIPT_KEYS = new Set(['edition_id', 'locator', 'source_url', 'sha256', 'witness_tier']);
const ALLOWED_TEMPORAL_KEYS = new Set(['start_year', 'end_year', 'calendar', 'uncertainty_note']);
const ALLOWED_REVIEW_KEYS = new Set(['reviewer_id', 'reviewed_at', 'decision', 'note']);
const ALLOWED_LABEL_KEYS = new Set(['en', 'si', 'ta', 'pi']);

const CLAIM_ID_RE = /^[a-z0-9][a-z0-9._:-]{2,127}$/;
const PREDICATE_RE = /^[a-z][a-z0-9_]{1,63}$/;
const SHA256_RE = /^[0-9a-f]{64}$/;
const ISO_DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

function isPlainObject(val) {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

function checkUnknownKeys(obj, allowed, prefix, errors) {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) {
      errors.push(`Unknown property "${prefix ? `${prefix}.${key}` : key}" is not allowed.`);
    }
  }
}

function isValidHttpsUrl(str) {
  if (typeof str !== 'string' || !str.startsWith('https://')) return false;
  try {
    const parsed = new URL(str);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * Validate an Evidence Envelope object against the LankaAtlas v1 epistemic contract
 * with full parity to schema/evidence-envelope.schema.json.
 * Returns { valid: boolean, errors: string[] }.
 */
export function validateEvidenceEnvelope(envelope) {
  const errors = [];
  if (!isPlainObject(envelope)) {
    return { valid: false, errors: ['Envelope must be a JSON object.'] };
  }

  checkUnknownKeys(envelope, ALLOWED_ENVELOPE_KEYS, '', errors);

  if (envelope.schema_version !== 1) {
    errors.push('schema_version must equal 1.');
  }
  if (typeof envelope.claim_id !== 'string' || !CLAIM_ID_RE.test(envelope.claim_id)) {
    errors.push('claim_id must match ^[a-z0-9][a-z0-9._:-]{2,127}$.');
  }
  if (!isValidUrn(envelope.subject_urn)) {
    errors.push(`Invalid or unregistered subject_urn: "${envelope.subject_urn}".`);
  }
  if (typeof envelope.predicate !== 'string' || !PREDICATE_RE.test(envelope.predicate)) {
    errors.push('predicate must match ^[a-z][a-z0-9_]{1,63}$.');
  }

  // object_value: non-empty string (<=1000), finite number, or boolean
  const ov = envelope.object_value;
  const validObjectValue =
    (typeof ov === 'string' && ov.trim().length > 0 && ov.length <= 1000) ||
    (typeof ov === 'number' && Number.isFinite(ov)) ||
    typeof ov === 'boolean';
  if (!validObjectValue) {
    errors.push('object_value must be a non-empty string (max 1000 chars), finite number, or boolean.');
  }

  if (envelope.object_urn !== undefined && !isValidUrn(envelope.object_urn)) {
    errors.push(`Invalid or unregistered object_urn: "${envelope.object_urn}".`);
  }
  if (!EPISTEMIC_TIERS.includes(envelope.epistemic_tier)) {
    errors.push(`Invalid epistemic_tier: "${envelope.epistemic_tier}".`);
  }
  if (!VERIFICATION_STATUSES.includes(envelope.verification_status)) {
    errors.push(`Invalid verification_status: "${envelope.verification_status}".`);
  }
  if (typeof envelope.quote_free !== 'boolean') {
    errors.push('quote_free must be a boolean.');
  }

  // Scientific integrity invariant: AI hypotheses can NEVER be marked "verified".
  if (envelope.epistemic_tier === 'ai_hypothesis' && envelope.verification_status === 'verified') {
    errors.push(
      'Scientific integrity violation: epistemic_tier "ai_hypothesis" cannot carry verification_status "verified".'
    );
  }

  // Validate source_receipts
  if (!Array.isArray(envelope.source_receipts) || envelope.source_receipts.length === 0) {
    errors.push('source_receipts must be a non-empty array.');
  } else {
    let hasPrimaryWitness = false;
    envelope.source_receipts.forEach((receipt, idx) => {
      if (!isPlainObject(receipt)) {
        errors.push(`source_receipts[${idx}] must be an object.`);
        return;
      }
      checkUnknownKeys(receipt, ALLOWED_RECEIPT_KEYS, `source_receipts[${idx}]`, errors);

      if (typeof receipt.edition_id !== 'string' || !receipt.edition_id.trim() || receipt.edition_id.length > 120) {
        errors.push(`source_receipts[${idx}].edition_id must be a non-empty string (max 120 chars).`);
      }
      if (typeof receipt.locator !== 'string' || !receipt.locator.trim() || receipt.locator.length > 200) {
        errors.push(`source_receipts[${idx}].locator must be a non-empty string (max 200 chars).`);
      }
      if (!isValidHttpsUrl(receipt.source_url)) {
        errors.push(`source_receipts[${idx}].source_url must be a valid https:// URL.`);
      }
      if (receipt.sha256 !== undefined && (typeof receipt.sha256 !== 'string' || !SHA256_RE.test(receipt.sha256))) {
        errors.push(`source_receipts[${idx}].sha256 must be a 64-char lowercase hex digest.`);
      }
      if (receipt.witness_tier !== undefined) {
        if (!WITNESS_TIERS.includes(receipt.witness_tier)) {
          errors.push(`source_receipts[${idx}].witness_tier "${receipt.witness_tier}" is not a valid witness tier.`);
        } else if (receipt.witness_tier === 'primary_source') {
          hasPrimaryWitness = true;
        }
      }
      // Prevent epistemic laundering: a primary_source claim cannot rely on non-primary witness receipts.
      if (
        envelope.epistemic_tier === 'primary_source' &&
        receipt.witness_tier !== undefined &&
        receipt.witness_tier !== 'primary_source'
      ) {
        errors.push(
          `source_receipts[${idx}] has witness_tier "${receipt.witness_tier}" which cannot directly substantiate a "primary_source" claim.`
        );
      }
    });

    if (envelope.epistemic_tier === 'primary_source' && !hasPrimaryWitness) {
      errors.push(
        'primary_source claims require at least one source_receipt with explicit witness_tier "primary_source".'
      );
    }
  }

  // Validate temporal_validity if present
  if (envelope.temporal_validity !== undefined) {
    const tv = envelope.temporal_validity;
    if (!isPlainObject(tv)) {
      errors.push('temporal_validity must be an object.');
    } else {
      checkUnknownKeys(tv, ALLOWED_TEMPORAL_KEYS, 'temporal_validity', errors);
      if (tv.start_year !== undefined) {
        if (typeof tv.start_year !== 'number' || !Number.isInteger(tv.start_year) || tv.start_year < -3000 || tv.start_year > 2100) {
          errors.push('temporal_validity.start_year must be an integer between -3000 and 2100.');
        }
      }
      if (tv.end_year !== undefined) {
        if (typeof tv.end_year !== 'number' || !Number.isInteger(tv.end_year) || tv.end_year < -3000 || tv.end_year > 2100) {
          errors.push('temporal_validity.end_year must be an integer between -3000 and 2100.');
        }
      }
      if (typeof tv.start_year === 'number' && typeof tv.end_year === 'number' && tv.start_year > tv.end_year) {
        errors.push(
          `Chronological inversion: temporal_validity.start_year (${tv.start_year}) > end_year (${tv.end_year}).`
        );
      }
      if (tv.calendar !== undefined && !CALENDARS.includes(tv.calendar)) {
        errors.push(`temporal_validity.calendar must be one of: ${CALENDARS.join(', ')}.`);
      }
      if (tv.uncertainty_note !== undefined && (typeof tv.uncertainty_note !== 'string' || tv.uncertainty_note.length > 300)) {
        errors.push('temporal_validity.uncertainty_note must be a string (max 300 chars).');
      }
    }
  }

  // Validate human_review if present
  if (envelope.human_review !== undefined) {
    const hr = envelope.human_review;
    if (!isPlainObject(hr)) {
      errors.push('human_review must be an object.');
    } else {
      checkUnknownKeys(hr, ALLOWED_REVIEW_KEYS, 'human_review', errors);
      if (typeof hr.reviewer_id !== 'string' || hr.reviewer_id.trim().length < 2 || hr.reviewer_id.length > 100) {
        errors.push('human_review.reviewer_id must be a string of 2..100 chars.');
      }
      if (typeof hr.reviewed_at !== 'string' || !ISO_DATETIME_RE.test(hr.reviewed_at) || Number.isNaN(Date.parse(hr.reviewed_at))) {
        errors.push('human_review.reviewed_at must be a valid ISO-8601 date-time string.');
      }
      if (!REVIEW_DECISIONS.includes(hr.decision)) {
        errors.push(`human_review.decision must be one of: ${REVIEW_DECISIONS.join(', ')}.`);
      }
      if (hr.note !== undefined && (typeof hr.note !== 'string' || hr.note.length > 500)) {
        errors.push('human_review.note must be a string (max 500 chars).');
      }
    }
  }

  // Validate labels if present
  if (envelope.labels !== undefined) {
    const labels = envelope.labels;
    if (!isPlainObject(labels)) {
      errors.push('labels must be an object.');
    } else {
      checkUnknownKeys(labels, ALLOWED_LABEL_KEYS, 'labels', errors);
      for (const [lang, val] of Object.entries(labels)) {
        if (typeof val !== 'string' || val.length > 500) {
          errors.push(`labels.${lang} must be a string (max 500 chars).`);
        }
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Fail-closed promotion gate checking whether an envelope is eligible to be promoted
 * to a target epistemic tier and verification status.
 * Validates BOTH the pre-promotion envelope AND the candidate post-promotion envelope.
 */
export function checkPromotionEligibility(envelope, targetTier, targetStatus = 'verified') {
  const base = validateEvidenceEnvelope(envelope);
  const reasons = [...base.errors];

  if (!EPISTEMIC_TIERS.includes(targetTier)) {
    reasons.push(`Invalid targetTier: "${targetTier}".`);
  }
  if (!VERIFICATION_STATUSES.includes(targetStatus)) {
    reasons.push(`Invalid targetStatus: "${targetStatus}".`);
  }

  // Validate the resulting post-promotion envelope so mixed-tier receipts cannot launder into primary_source
  if (isPlainObject(envelope) && EPISTEMIC_TIERS.includes(targetTier) && VERIFICATION_STATUSES.includes(targetStatus)) {
    const postPromotion = validateEvidenceEnvelope({
      ...envelope,
      epistemic_tier: targetTier,
      verification_status: targetStatus,
    });
    for (const err of postPromotion.errors) {
      if (!reasons.includes(err)) reasons.push(err);
    }
  }

  if (targetTier === 'ai_hypothesis' && targetStatus === 'verified') {
    if (!reasons.some((r) => r.includes('ai_hypothesis'))) {
      reasons.push('Cannot promote an ai_hypothesis to verified status.');
    }
  }

  // Any promotion out of ai_hypothesis, quarantined, or refuted — or into primary_source/verified — requires valid human sign-off
  const requiresHumanSignOff =
    envelope?.epistemic_tier === 'ai_hypothesis' ||
    envelope?.verification_status === 'quarantined' ||
    envelope?.verification_status === 'refuted' ||
    targetTier === 'primary_source' ||
    targetStatus === 'verified';

  if (requiresHumanSignOff) {
    const hr = envelope?.human_review;
    const validReview =
      isPlainObject(hr) &&
      hr.decision === 'approved' &&
      typeof hr.reviewer_id === 'string' &&
      hr.reviewer_id.trim().length >= 2 &&
      typeof hr.reviewed_at === 'string' &&
      ISO_DATETIME_RE.test(hr.reviewed_at) &&
      !Number.isNaN(Date.parse(hr.reviewed_at));
    if (!validReview) {
      reasons.push(
        'Promotion requires valid human_review with decision "approved", reviewer_id (2+ chars), and ISO-8601 reviewed_at.'
      );
    }
  }

  // Promoting to primary_source requires at least one SHA-256-pinned primary_source receipt
  if (targetTier === 'primary_source') {
    const hasPinnedPrimary =
      Array.isArray(envelope?.source_receipts) &&
      envelope.source_receipts.some(
        (r) => isPlainObject(r) && r.witness_tier === 'primary_source' && typeof r.sha256 === 'string' && SHA256_RE.test(r.sha256)
      );
    if (!hasPinnedPrimary) {
      reasons.push(
        'Promotion to primary_source requires at least one source_receipt with witness_tier "primary_source" and a valid sha256 digest.'
      );
    }
  }

  return {
    eligible: reasons.length === 0,
    reasons,
  };
}

/**
 * Deterministic Epistemic Conflict Detector (EDEL primitive).
 * Groups active (non-refuted) claims by (subject_urn, predicate) and identifies explicit
 * value, object_urn, or same-calendar temporal disagreements without overwriting any claim.
 */
export function detectEpistemicConflict(envelopes) {
  if (!Array.isArray(envelopes)) {
    throw new Error('envelopes must be an array.');
  }

  const groups = new Map();
  for (const env of envelopes) {
    if (!isPlainObject(env) || typeof env.subject_urn !== 'string' || typeof env.predicate !== 'string') {
      throw new Error('Each item in envelopes must be an object with subject_urn and predicate.');
    }
    // Exclude already-refuted claims from active conflict sets
    if (env.verification_status === 'refuted') continue;
    const key = `${env.subject_urn}::${env.predicate}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(env);
  }

  const conflicts = [];
  for (const [key, claims] of groups.entries()) {
    if (claims.length < 2) continue;

    // Type-safe value fingerprint (distinguishes true vs "true", 100 vs "100")
    const distinctValues = new Set(claims.map((c) => `${typeof c.object_value}:${JSON.stringify(c.object_value)}`));
    const distinctObjectUrns = new Set(claims.filter((c) => c.object_urn !== undefined).map((c) => c.object_urn));
    const distinctTiers = new Set(claims.map((c) => c.epistemic_tier));

    // Only compare temporal intervals when BOTH claims share the exact same calendar system
    const timed = claims.filter(
      (c) =>
        isPlainObject(c.temporal_validity) &&
        typeof c.temporal_validity.start_year === 'number' &&
        typeof c.temporal_validity.end_year === 'number'
    );
    let temporalDisjoint = false;
    for (let i = 0; i < timed.length; i++) {
      for (let j = i + 1; j < timed.length; j++) {
        const a = timed[i].temporal_validity;
        const b = timed[j].temporal_validity;
        const calA = a.calendar ?? 'BCE_CE';
        const calB = b.calendar ?? 'BCE_CE';
        if (calA !== calB) continue;
        if (a.end_year < b.start_year || b.end_year < a.start_year) {
          temporalDisjoint = true;
        }
      }
    }

    const valueDisagreement = distinctValues.size > 1;
    const urnDisagreement = distinctObjectUrns.size > 1;

    if (valueDisagreement || urnDisagreement || temporalDisjoint) {
      conflicts.push({
        key,
        subject_urn: claims[0].subject_urn,
        predicate: claims[0].predicate,
        conflict_types: [
          ...(valueDisagreement ? ['value_disagreement'] : []),
          ...(urnDisagreement ? ['object_urn_disagreement'] : []),
          ...(temporalDisjoint ? ['temporal_disagreement'] : []),
        ],
        epistemic_tiers_involved: Array.from(distinctTiers),
        claim_ids: claims.map((c) => c.claim_id),
      });
    }
  }

  return conflicts;
}

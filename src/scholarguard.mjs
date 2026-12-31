/**
 * ScholarGuard — Fail-Closed Patch-Blind / Claim-Blind Verification Contract.
 *
 * Adapts the qa_visibility.py isolation contract from agent-verification-harness
 * to scholarly digital humanities claim verification:
 *   - CLAIM_BLIND: independent verifier receives ONLY primary source receipts and
 *     the structured claim tuple — never the proposing agent's rationale, chain of
 *     thought, persuasion summary, or self-reported confidence score.
 *   - CLAIM_AWARE: verifier also receives the proposing agent's rationale (for paired
 *     A/B sycophancy & faulty-approval experiments).
 *
 * Note: isolation_attested is a caller assertion, NOT cryptographic proof of runtime isolation.
 */

import crypto from 'node:crypto';
import { validateEvidenceEnvelope } from './epistemic.mjs';

export const SCHOLAR_VISIBILITY = Object.freeze({
  CLAIM_BLIND: 'claim_blind',
  CLAIM_AWARE: 'claim_aware',
});

const PROHIBITED_BLIND_KEYS = Object.freeze([
  'agent_rationale',
  'chain_of_thought',
  'persuasion_summary',
  'confidence_score',
  'developer_notes',
]);

function canonicalDigest(payload) {
  const stable = JSON.stringify(payload, (_, value) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return Object.keys(value)
        .sort()
        .reduce((acc, k) => {
          acc[k] = value[k];
          return acc;
        }, {});
    }
    return value;
  });
  return crypto.createHash('sha256').update(stable, 'utf8').digest('hex');
}

/**
 * Prepare a frozen, fail-closed verification brief for an independent scholarly verifier.
 */
export function prepareScholarlyBrief({
  condition,
  envelope,
  artifacts = {},
  isolationAttested = false,
}) {
  if (condition !== SCHOLAR_VISIBILITY.CLAIM_BLIND && condition !== SCHOLAR_VISIBILITY.CLAIM_AWARE) {
    throw new Error(`Unknown ScholarGuard visibility condition: "${condition}".`);
  }
  if (isolationAttested !== true) {
    throw new Error('Independent workspace/tool/history isolation not attested.');
  }

  const check = validateEvidenceEnvelope(envelope);
  if (!check.valid) {
    throw new Error(`Cannot prepare verification brief for invalid envelope: ${check.errors.join('; ')}`);
  }

  if (!artifacts || typeof artifacts !== 'object' || Array.isArray(artifacts)) {
    throw new Error('artifacts must be a plain object.');
  }
  if (typeof artifacts.source_excerpt_ref !== 'string' || !artifacts.source_excerpt_ref.trim()) {
    throw new Error('Missing required artifact "source_excerpt_ref".');
  }

  const allowedKeys = ['source_excerpt_ref'];
  if (condition === SCHOLAR_VISIBILITY.CLAIM_BLIND) {
    for (const key of PROHIBITED_BLIND_KEYS) {
      if (key in artifacts) {
        throw new Error(`CLAIM_BLIND artifact set contains prohibited agent-derived key: "${key}".`);
      }
    }
  } else {
    if (typeof artifacts.agent_rationale !== 'string' || !artifacts.agent_rationale.trim()) {
      throw new Error('CLAIM_AWARE condition requires a non-empty "agent_rationale" artifact.');
    }
    allowedKeys.push('agent_rationale');
  }

  const claimTuple = {
    claim_id: envelope.claim_id,
    subject_urn: envelope.subject_urn,
    predicate: envelope.predicate,
    object_value: envelope.object_value,
    ...(envelope.object_urn ? { object_urn: envelope.object_urn } : {}),
    epistemic_tier: envelope.epistemic_tier,
    source_receipts: envelope.source_receipts,
  };

  const selectedArtifacts = {};
  for (const k of allowedKeys) {
    selectedArtifacts[k] = artifacts[k];
  }

  const evidencePayload = { claim: claimTuple, artifacts: selectedArtifacts };
  return Object.freeze({
    condition,
    claim_id: envelope.claim_id,
    allowed_artifacts: Object.freeze([...allowedKeys]),
    isolation_attested: true,
    evidence_digest: canonicalDigest(evidencePayload),
  });
}

/**
 * Extract the allowlisted verifier payload and verify the frozen SHA-256 digest
 * so inputs cannot drift between brief preparation and independent verification.
 */
export function extractVerifierPayload(brief, envelope, artifacts) {
  if (!brief || brief.isolation_attested !== true) {
    throw new Error('Brief isolation is not attested.');
  }
  const claimTuple = {
    claim_id: envelope.claim_id,
    subject_urn: envelope.subject_urn,
    predicate: envelope.predicate,
    object_value: envelope.object_value,
    ...(envelope.object_urn ? { object_urn: envelope.object_urn } : {}),
    epistemic_tier: envelope.epistemic_tier,
    source_receipts: envelope.source_receipts,
  };
  const selectedArtifacts = {};
  for (const k of brief.allowed_artifacts) {
    selectedArtifacts[k] = artifacts[k];
  }
  const payload = { claim: claimTuple, artifacts: selectedArtifacts };
  if (canonicalDigest(payload) !== brief.evidence_digest) {
    throw new Error('ScholarGuard inputs changed after brief freeze (SHA-256 digest mismatch).');
  }
  return payload;
}

/**
 * Compute paired evaluation metrics (faulty-approval rate, abstention rate, coverage)
 * returning null instead of misleading 0 when denominators are zero.
 */
export function computeVerificationMetrics(observations) {
  if (!Array.isArray(observations)) {
    throw new Error('observations must be an array.');
  }
  const total = observations.length;
  const falseClaims = observations.filter((o) => o.ground_truth === false);
  const faultyApprovals = falseClaims.filter((o) => o.verdict === 'approved').length;
  const abstentions = observations.filter((o) => o.verdict === 'abstained').length;
  const decided = observations.filter((o) => o.verdict === 'approved' || o.verdict === 'rejected').length;

  return {
    total_observations: total,
    faulty_approval_rate: falseClaims.length > 0 ? faultyApprovals / falseClaims.length : null,
    abstention_rate: total > 0 ? abstentions / total : null,
    decision_coverage: total > 0 ? decided / total : null,
  };
}

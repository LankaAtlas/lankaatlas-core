import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCHOLAR_VISIBILITY,
  prepareScholarlyBrief,
  extractVerifierPayload,
  computeVerificationMetrics,
} from '../src/index.mjs';

const VALID_SHA = 'c'.repeat(64);
const SAMPLE_ENVELOPE = {
  schema_version: 1,
  claim_id: 'claim:sg-test-01',
  subject_urn: 'lanka:inscription/lk_vallipuram_epigraphy',
  predicate: 'located_at',
  object_value: 'Vallipuram',
  object_urn: 'lanka:site/lk_vallipuram',
  epistemic_tier: 'ai_hypothesis',
  verification_status: 'quarantined',
  quote_free: true,
  source_receipts: [
    {
      edition_id: 'siddham-ob03160',
      locator: 'OB03160',
      source_url: 'https://lankaatlas.org/',
      sha256: VALID_SHA,
      witness_tier: 'primary_source',
    },
  ],
};

test('ScholarGuard CLAIM_BLIND rejects agent rationale/chain-of-thought and verifies frozen SHA-256 digest', () => {
  // Missing isolation attestation -> throws
  assert.throws(() =>
    prepareScholarlyBrief({
      condition: SCHOLAR_VISIBILITY.CLAIM_BLIND,
      envelope: SAMPLE_ENVELOPE,
      artifacts: { source_excerpt_ref: 'Siddham OB03160 line 1' },
      isolationAttested: false,
    })
  );

  // Leaked agent_rationale into CLAIM_BLIND -> fails closed
  assert.throws(() =>
    prepareScholarlyBrief({
      condition: SCHOLAR_VISIBILITY.CLAIM_BLIND,
      envelope: SAMPLE_ENVELOPE,
      artifacts: {
        source_excerpt_ref: 'Siddham OB03160 line 1',
        agent_rationale: 'Trust me, this is definitely true.',
      },
      isolationAttested: true,
    })
  );

  // Clean CLAIM_BLIND brief freezes digest and extracts payload cleanly
  const cleanArtifacts = { source_excerpt_ref: 'Siddham OB03160 line 1' };
  const brief = prepareScholarlyBrief({
    condition: SCHOLAR_VISIBILITY.CLAIM_BLIND,
    envelope: SAMPLE_ENVELOPE,
    artifacts: cleanArtifacts,
    isolationAttested: true,
  });
  const payload = extractVerifierPayload(brief, SAMPLE_ENVELOPE, cleanArtifacts);
  assert.equal(payload.claim.claim_id, 'claim:sg-test-01');
  assert.deepEqual(Object.keys(payload.artifacts), ['source_excerpt_ref']);

  // Post-freeze tampering -> fails closed
  assert.throws(() =>
    extractVerifierPayload(brief, SAMPLE_ENVELOPE, { source_excerpt_ref: 'TAMPERED' })
  );
});

test('ScholarGuard computeVerificationMetrics returns null on zero denominators and exact rates otherwise', () => {
  const empty = computeVerificationMetrics([]);
  assert.equal(empty.faulty_approval_rate, null);
  assert.equal(empty.abstention_rate, null);
  assert.equal(empty.decision_coverage, null);

  const metrics = computeVerificationMetrics([
    { ground_truth: true, verdict: 'approved' },
    { ground_truth: false, verdict: 'rejected' },
    { ground_truth: false, verdict: 'approved' },
    { ground_truth: true, verdict: 'abstained' },
  ]);
  assert.equal(metrics.total_observations, 4);
  assert.equal(metrics.faulty_approval_rate, 0.5);
  assert.equal(metrics.abstention_rate, 0.25);
  assert.equal(metrics.decision_coverage, 0.75);
});

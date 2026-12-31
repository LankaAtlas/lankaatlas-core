import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  URN_REGISTRY,
  parseUrn,
  isValidUrn,
  resolveUrn,
  EPISTEMIC_TIERS,
  WITNESS_TIERS,
  VERIFICATION_STATUSES,
  CALENDARS,
  REVIEW_DECISIONS,
  validateEvidenceEnvelope,
  checkPromotionEligibility,
  detectEpistemicConflict,
  scanForPrivateBoundaryLeaks,
  auditEcosystemManifest,
} from '../src/index.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const VALID_SHA = 'a'.repeat(64);

test('parseUrn and resolveUrn support all registered dhamma:* and lanka:* kinds', () => {
  const samples = [
    ['dhamma:concept/nibbana', 'dhamma.lankaatlas.org'],
    ['dhamma:tipitaka/dn16', 'tipitaka.lankaatlas.org'],
    ['dhamma:jataka/j547', 'jataka.lankaatlas.org'],
    ['dhamma:place/anuradhapura', 'history.lankaatlas.org'],
    ['lanka:site/mihintale', 'maps.lankaatlas.org'],
    ['lanka:inscription/ez-vol1-no1', 'maps.lankaatlas.org'],
    ['lanka:reign/devanampiya-tissa', 'history.lankaatlas.org'],
    ['lanka:chronicle/mv/14/1', 'history.lankaatlas.org'],
    ['lanka:manuscript/puskola-demo-01', 'manuscripts.lankaatlas.org'],
    ['lanka:claim/c-0001', 'api.lankaatlas.org'],
  ];

  assert.equal(Object.keys(URN_REGISTRY).length, samples.length);

  for (const [urn, expectedDomain] of samples) {
    assert.equal(isValidUrn(urn), true, `Expected valid URN: ${urn}`);
    const resolved = resolveUrn(urn);
    assert.equal(resolved.urn, urn);
    assert.equal(resolved.domain, expectedDomain);
    assert.match(resolved.canonicalUrl, /^https:\/\//);
    assert.match(resolved.mcpRoute, /^https:\/\/mcp\.lankaatlas\.org\//);
  }
});

test('parseUrn strictly rejects malformed, whitespace-padded, traversal, and double-slash URNs', () => {
  for (const bad of [
    '',
    '  lanka:site/mihintale',
    'lanka:site/mihintale\n',
    'http://example.com',
    'unknown:concept/nibbana',
    'dhamma:unregistered/foo',
    'lanka:site/../secret',
    'lanka:site/./local',
    'lanka:site/a//b',
    'lanka:site//double',
    null,
  ]) {
    assert.equal(isValidUrn(bad), false, `Expected invalid URN: ${String(bad)}`);
    assert.throws(() => parseUrn(bad));
  }
});

test('validateEvidenceEnvelope enforces full JSON Schema parity and accepts valid primary_source', () => {
  const schema = JSON.parse(
    readFileSync(join(root, 'schema', 'evidence-envelope.schema.json'), 'utf8')
  );
  assert.deepEqual(schema.properties.epistemic_tier.enum, [...EPISTEMIC_TIERS]);
  assert.deepEqual(schema.properties.verification_status.enum, [...VERIFICATION_STATUSES]);
  assert.deepEqual(schema.properties.source_receipts.items.properties.witness_tier.enum, [...WITNESS_TIERS]);
  assert.deepEqual(schema.properties.temporal_validity.properties.calendar.enum, [...CALENDARS]);
  assert.deepEqual(schema.properties.human_review.properties.decision.enum, [...REVIEW_DECISIONS]);

  const validEnvelope = {
    schema_version: 1,
    claim_id: 'claim:mihintale-brahmi-01',
    subject_urn: 'lanka:inscription/ez-vol1-no1',
    predicate: 'located_at',
    object_value: 'Mihintale',
    object_urn: 'lanka:site/mihintale',
    epistemic_tier: 'primary_source',
    verification_status: 'verified',
    quote_free: true,
    temporal_validity: {
      start_year: -250,
      end_year: -200,
      calendar: 'BCE_CE',
      uncertainty_note: 'Paleographic Early Brahmi estimate',
    },
    source_receipts: [
      {
        edition_id: 'epigraphia-zeylanica-vol1',
        locator: 'Vol. 1, p. 18',
        source_url: 'https://lankaatlas.org/',
        sha256: VALID_SHA,
        witness_tier: 'primary_source',
      },
    ],
    labels: {
      en: 'Mihintale Early Brahmi Inscription',
      si: 'මිහින්තලේ පූර්ව බ්‍රාහ්මී ශිලාලේඛනය',
    },
  };

  const res = validateEvidenceEnvelope(validEnvelope);
  assert.equal(res.valid, true, `Unexpected validation errors: ${res.errors.join('; ')}`);
});

test('validateEvidenceEnvelope blocks epistemic laundering, invalid enums, bad human_review, and extra keys', () => {
  const baseValid = {
    schema_version: 1,
    claim_id: 'claim:test-01',
    subject_urn: 'dhamma:place/anuradhapura',
    predicate: 'attested_by',
    object_value: 'Mahavamsa Ch. 14',
    epistemic_tier: 'commentarial_chronicle',
    verification_status: 'verified',
    quote_free: true,
    source_receipts: [
      {
        edition_id: 'mahavamsa-geiger-1912',
        locator: 'Ch. 14, v. 1',
        source_url: 'https://history.lankaatlas.org/',
        witness_tier: 'commentarial_chronicle',
      },
    ],
  };

  // 1. ai_hypothesis marked verified -> blocked
  assert.equal(
    validateEvidenceEnvelope({ ...baseValid, epistemic_tier: 'ai_hypothesis', verification_status: 'verified' }).valid,
    false
  );

  // 2. primary_source with omitted witness_tier -> blocked
  assert.equal(
    validateEvidenceEnvelope({
      ...baseValid,
      epistemic_tier: 'primary_source',
      source_receipts: [{ edition_id: 'x', locator: 'y', source_url: 'https://lankaatlas.org/' }],
    }).valid,
    false
  );

  // 3. witness_tier: "ai_hypothesis" -> blocked
  assert.equal(
    validateEvidenceEnvelope({
      ...baseValid,
      source_receipts: [{ ...baseValid.source_receipts[0], witness_tier: 'ai_hypothesis' }],
    }).valid,
    false
  );

  // 4. Invalid human_review (short reviewer_id, non-ISO date) -> blocked
  assert.equal(
    validateEvidenceEnvelope({
      ...baseValid,
      human_review: { reviewer_id: 'x', reviewed_at: 'not-a-date', decision: 'approved' },
    }).valid,
    false
  );

  // 5. Invalid object_value (object / NaN) & unknown additional property -> blocked
  assert.equal(validateEvidenceEnvelope({ ...baseValid, object_value: { nested: true } }).valid, false);
  assert.equal(validateEvidenceEnvelope({ ...baseValid, object_value: Number.NaN }).valid, false);
  assert.equal(validateEvidenceEnvelope({ ...baseValid, injected_field: 'nope' }).valid, false);

  // 6. Chronological inversion & invalid calendar -> blocked
  assert.equal(
    validateEvidenceEnvelope({
      ...baseValid,
      temporal_validity: { start_year: 500, end_year: 400, calendar: 'BCE_CE' },
    }).valid,
    false
  );
  assert.equal(
    validateEvidenceEnvelope({
      ...baseValid,
      temporal_validity: { start_year: -250, end_year: -200, calendar: 'UNKNOWN_CAL' },
    }).valid,
    false
  );
});

test('checkPromotionEligibility prevents mixed-tier post-promotion laundering, refuted bypass, and null crashes', () => {
  const mixedReceiptsDraft = {
    schema_version: 1,
    claim_id: 'claim:mixed-launder-01',
    subject_urn: 'lanka:site/mihintale',
    predicate: 'patron_king',
    object_value: 'Devanampiya Tissa',
    epistemic_tier: 'ai_hypothesis',
    verification_status: 'quarantined',
    quote_free: true,
    human_review: {
      reviewer_id: 'scholar_01',
      reviewed_at: '2026-12-31T22:00:00Z',
      decision: 'approved',
    },
    source_receipts: [
      {
        edition_id: 'inscriptions-ceylon-v1',
        locator: 'IC I, No. 1',
        source_url: 'https://maps.lankaatlas.org/',
        sha256: VALID_SHA,
        witness_tier: 'primary_source',
      },
      {
        edition_id: 'mahavamsa-geiger-1912',
        locator: 'Ch. 14',
        source_url: 'https://history.lankaatlas.org/',
        witness_tier: 'commentarial_chronicle',
      },
    ],
  };

  // Mixed primary + chronicle receipts CANNOT promote to primary_source
  const laundered = checkPromotionEligibility(mixedReceiptsDraft, 'primary_source', 'verified');
  assert.equal(laundered.eligible, false);
  assert.ok(laundered.reasons.some((r) => r.includes('witness_tier')));

  // Clean primary-only receipt WITH valid human_review -> eligible
  const cleanPrimaryDraft = {
    ...mixedReceiptsDraft,
    source_receipts: [mixedReceiptsDraft.source_receipts[0]],
  };
  assert.equal(checkPromotionEligibility(cleanPrimaryDraft, 'primary_source', 'verified').eligible, true);

  // Refuted claim cannot be promoted to provisional without human_review
  const refutedClaim = {
    ...cleanPrimaryDraft,
    epistemic_tier: 'modern_scholarship',
    verification_status: 'refuted',
  };
  delete refutedClaim.human_review;
  assert.equal(checkPromotionEligibility(refutedClaim, 'modern_scholarship', 'provisional').eligible, false);

  // Null receipt item must return eligible: false without throwing TypeError
  const nullReceiptDraft = {
    ...cleanPrimaryDraft,
    source_receipts: [null],
  };
  const nullRes = checkPromotionEligibility(nullReceiptDraft, 'primary_source', 'verified');
  assert.equal(nullRes.eligible, false);
});

test('detectEpistemicConflict is calendar-aware, object_urn-aware, type-safe, and ignores refuted claims', () => {
  const claims = [
    {
      claim_id: 'claim:c1',
      subject_urn: 'lanka:reign/devanampiya-tissa',
      predicate: 'reign_start_year',
      object_value: -250,
      epistemic_tier: 'commentarial_chronicle',
      verification_status: 'verified',
      temporal_validity: { start_year: -250, end_year: -210, calendar: 'BCE_CE' },
    },
    {
      claim_id: 'claim:c2',
      subject_urn: 'lanka:reign/devanampiya-tissa',
      predicate: 'reign_start_year',
      object_value: -307,
      epistemic_tier: 'modern_scholarship',
      verification_status: 'provisional',
      temporal_validity: { start_year: -307, end_year: -267, calendar: 'BCE_CE' },
    },
  ];
  const conflicts = detectEpistemicConflict(claims);
  assert.equal(conflicts.length, 1);
  assert.deepEqual(conflicts[0].conflict_types, ['value_disagreement', 'temporal_disagreement']);

  // Different calendars (BCE_CE vs BE) with same object_value must NOT trigger false temporal conflict
  const crossCal = [
    {
      claim_id: 'claim:cal1',
      subject_urn: 'lanka:site/mihintale',
      predicate: 'founded_era',
      object_value: 'Third century BCE',
      epistemic_tier: 'commentarial_chronicle',
      temporal_validity: { start_year: -250, end_year: -240, calendar: 'BCE_CE' },
    },
    {
      claim_id: 'claim:cal2',
      subject_urn: 'lanka:site/mihintale',
      predicate: 'founded_era',
      object_value: 'Third century BCE',
      epistemic_tier: 'commentarial_chronicle',
      temporal_validity: { start_year: 236, end_year: 246, calendar: 'BE' },
    },
  ];
  assert.equal(detectEpistemicConflict(crossCal).length, 0);

  // object_urn disagreement with identical object_value MUST be detected
  const urnConflict = [
    {
      claim_id: 'claim:u1',
      subject_urn: 'lanka:inscription/ez-vol1-no1',
      predicate: 'located_at',
      object_value: 'Mihintale',
      object_urn: 'lanka:site/mihintale',
      epistemic_tier: 'primary_source',
    },
    {
      claim_id: 'claim:u2',
      subject_urn: 'lanka:inscription/ez-vol1-no1',
      predicate: 'located_at',
      object_value: 'Mihintale',
      object_urn: 'dhamma:place/anuradhapura',
      epistemic_tier: 'modern_scholarship',
    },
  ];
  const urnRes = detectEpistemicConflict(urnConflict);
  assert.equal(urnRes.length, 1);
  assert.deepEqual(urnRes[0].conflict_types, ['object_urn_disagreement']);

  // Refuted claim should not generate active conflict
  assert.equal(
    detectEpistemicConflict([
      claims[0],
      { ...claims[1], verification_status: 'refuted' },
    ]).length,
    0
  );
});

test('privacy boundary scanner and ecosystem manifest auditor fail closed on leaks', () => {
  assert.equal(scanForPrivateBoundaryLeaks('LankaAtlas public open corpus').clean, true);
  assert.equal(scanForPrivateBoundaryLeaks('prefix_buddha-birthpl\x61ce-atlas_metadata').clean, false);
  assert.equal(scanForPrivateBoundaryLeaks('Leaked private path-to-\x6eibbana corpus').clean, false);

  const badManifest = {
    projects: [
      {
        id: 'dup',
        domain: 'lankaatlas.org',
        nameEn: 'A',
        nameSi: 'අ',
        shortEn: 'S',
        shortSi: 'ස',
        status: 'live',
      },
      {
        id: 'dup',
        domain: 'lankaatlas.org',
        nameEn: 'B',
        nameSi: 'බ',
        shortEn: 'S',
        shortSi: 'ස',
        status: 'live',
      },
    ],
    developer: {
      urnExamples: ['invalid:kind/<id>'],
    },
  };
  const audit = auditEcosystemManifest(badManifest);
  assert.equal(audit.valid, false);
  assert.ok(audit.errors.length >= 3);
});

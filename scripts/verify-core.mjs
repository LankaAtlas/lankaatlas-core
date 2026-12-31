import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditEcosystemManifest, scanForPrivateBoundaryLeaks } from '../src/ecosystem-audit.mjs';
import { EPISTEMIC_TIERS, VERIFICATION_STATUSES } from '../src/epistemic.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function walkFiles(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

// 1. Validate JSON Schema parity with runtime constants
const schemaPath = join(root, 'schema', 'evidence-envelope.schema.json');
const schema = JSON.parse(readFileSync(schemaPath, 'utf8'));
const schemaTiers = schema.properties.epistemic_tier.enum;
const schemaStatuses = schema.properties.verification_status.enum;

if (JSON.stringify(schemaTiers) !== JSON.stringify([...EPISTEMIC_TIERS])) {
  console.error('Schema parity failure: epistemic_tier enum mismatch.');
  process.exit(1);
}
if (JSON.stringify(schemaStatuses) !== JSON.stringify([...VERIFICATION_STATUSES])) {
  console.error('Schema parity failure: verification_status enum mismatch.');
  process.exit(1);
}

// 2. Scan public docs, schemas, and root metadata for private-boundary leaks
const filesToScan = [
  join(root, 'README.md'),
  join(root, 'package.json'),
  ...walkFiles(join(root, 'docs')),
  ...walkFiles(join(root, 'schema')),
];

for (const file of filesToScan) {
  const text = readFileSync(file, 'utf8');
  const check = scanForPrivateBoundaryLeaks(text);
  if (!check.clean) {
    console.error(`Privacy boundary violation in ${file}: ${check.matchedPatterns.join(', ')}`);
    process.exit(1);
  }
}

// 3. Optional cross-repo ecosystem.json audit when sibling checkout exists
const siblingEcoPath = resolve(root, '..', 'lankaatlas-portal', 'ecosystem.json');
if (existsSync(siblingEcoPath)) {
  const eco = JSON.parse(readFileSync(siblingEcoPath, 'utf8'));
  const result = auditEcosystemManifest(eco);
  if (!result.valid) {
    console.error('Sibling lankaatlas-portal/ecosystem.json audit failed:', result.errors);
    process.exit(1);
  }
  console.log(`Sibling ecosystem.json audit: PASS (${eco.projects.length} projects, ${result.warnings.length} warnings)`);
}

console.log(`@lankaatlas/core verify PASS (${filesToScan.length} public docs/schemas audited, schema parity OK).`);

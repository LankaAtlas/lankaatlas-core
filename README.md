# LankaAtlas Core (`@lankaatlas/core`)

> **Canonical interoperability contracts, 5-tier epistemic provenance gates, cross-domain URN registry, and architecture ledgers for the [LankaAtlas](https://lankaatlas.org/) open digital humanities & AI research ecosystem.**

## What Lives Here

1. **Executable Interoperability Package (`@lankaatlas/core` v0.1.0, Zero Dependencies, Node 22+)**
   - [`schema/evidence-envelope.schema.json`](schema/evidence-envelope.schema.json) — JSON Schema Draft 2020-12 defining the 5-tier Epistemic Evidence Envelope (`primary_source`, `translation`, `commentarial_chronicle`, `modern_scholarship`, `ai_hypothesis`), temporal validity intervals, and SHA-256 receipts.
   - [`src/urn.mjs`](src/urn.mjs) — Unified cross-domain URN parser, validator, and canonical resolver spanning `dhamma:{concept,tipitaka,jataka,place}` and `lanka:{site,inscription,reign,chronicle,manuscript,claim}`.
   - [`src/epistemic.mjs`](src/epistemic.mjs) — Fail-closed epistemic validation, promotion-eligibility gate (blocking unreviewed AI hypotheses or commentary from being promoted to `primary_source`), and deterministic contradiction detector (`detectEpistemicConflict`).
   - [`src/ecosystem-audit.mjs`](src/ecosystem-audit.mjs) — Automated manifest integrity & public/private boundary leak scanner.

2. **Canonical Ecosystem Architecture, Research & Governance Ledgers**
   - [Design & Taste Decision Ledger](docs/architecture/DESIGN_DECISION_LEDGER.md)
   - [Architecture Decision Records (ADRs)](docs/architecture/ARCHITECTURE_DECISIONS.md)
   - [Global State-of-the-Art Research & Moonshot Opportunities](docs/research/RESEARCH_OPPORTUNITIES.md)
   - [LankaAtlas Moonshot Roadmap (Phases 0–5)](docs/roadmap/LANKAATLAS_MOONSHOT_ROADMAP.md)

## Quick Start & Verification

Requires Node.js 22+ (zero `npm install` needed):

```sh
npm run check   # Syntax validation across all ES modules
npm test        # Unit + adversarial epistemic integrity tests
npm run verify  # Full check + tests + schema parity + privacy-boundary audit
```

## License

MIT

# LankaAtlas Core (`@lankaatlas/core`)

> **Status:** Active v0.1 (Public · MIT) — Canonical interoperability contracts, 5-tier epistemic provenance gates, cross-domain URN registry, shared spatial open-data primitives, and architecture ledgers for the [**LankaAtlas.org**](https://lankaatlas.org/) ecosystem.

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

## Ecosystem Links

- **Main Portal:** https://lankaatlas.org/
- **DhammaAtlas & Quote Verifier:** https://dhamma.lankaatlas.org/ ([`/verify/`](https://dhamma.lankaatlas.org/verify/))
- **Buddhist Historical Atlas:** https://history.lankaatlas.org/
- **Public Read-Only MCP Endpoint (No API Key):** https://mcp.lankaatlas.org/api/mcp ([Health](https://mcp.lankaatlas.org/health))
- **Planned Subdomains:** `maps.lankaatlas.org`, `api.lankaatlas.org`

## Scope & Design Principles

- **Evidence-Tiered Geography & Texts:** Distinguish early canonical attestations, chronicle traditions (*Dīpavaṃsa*, *Mahāvaṃsa*, *Cūḷavaṃsa*), epigraphic records, modern scholarship, and AI hypotheses with explicit epistemic tiers and provenance receipts.
- **Stable URN Grammar:** Align textual, geographic, and epigraphic entities across `dhamma:*` and `lanka:*` namespaces.
- **Zero-Lock-In Open Data:** Versioned JSON / GeoJSON schemas with deterministic SHA-256 verification.

## Machine-Readable & AI Access

- **Ecosystem AI Discovery:** [`https://lankaatlas.org/llms.txt`](https://lankaatlas.org/llms.txt) · [`https://lankaatlas.org/llms-full.txt`](https://lankaatlas.org/llms-full.txt) · [`https://lankaatlas.org/ecosystem.json`](https://lankaatlas.org/ecosystem.json)
- **Ecosystem Sitemap:** [`https://lankaatlas.org/sitemap.xml`](https://lankaatlas.org/sitemap.xml)

## Quick Start & Verification

Requires Node.js 22+ (zero `npm install` needed):

```sh
npm run check   # Syntax validation across all ES modules
npm test        # Unit + adversarial epistemic integrity tests
npm run verify  # Full check + tests + schema parity + privacy-boundary audit
```

## License

MIT

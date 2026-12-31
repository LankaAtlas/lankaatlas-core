# LankaAtlas Design & Taste Decision Ledger

> **Mandatory living ledger** recording every significant product, architecture, UX, research, or engineering decision made across the LankaAtlas ecosystem that was not explicitly pre-specified. No decision is hidden behind "best practice"—every entry documents concrete alternatives considered, why the chosen option fits LankaAtlas, trade-offs, evidence, reversibility, and approval status.

---

## Ledger Summary

| ID | Date | Domain | Decision Title | Status | Reversible | Approval Needed |
| --- | --- | --- | --- | --- | --- | --- |
| DDL-001 | 2026-12-31 | Governance / Repo | Anchor canonical architecture, ledgers, and shared contracts in `LankaAtlas/lankaatlas-core` | Implemented | Yes | No (owner-owned empty core repo) |
| DDL-002 | 2026-12-31 | Epistemic Integrity | Standardize a 5-tier Epistemic Envelope (`primary_source` through `ai_hypothesis`) with fail-closed promotion gates | Implemented | Yes | Recommended review before cross-repo rollout |
| DDL-003 | 2026-12-31 | Interoperability | Unify cross-domain URN grammar (`dhamma:*` and `lanka:*`) with deterministic resolution | Implemented | Yes | Recommended review before v1.0 freeze |
| DDL-004 | 2026-12-31 | Infrastructure / MCP | Resolve `mcp.lankaatlas.org` collision via path-routed federated MCP gateway (`/dhamma/mcp`, `/lanka/mcp`, `/mcp`) | Live and probed | Yes | Authorized build |
| DDL-005 | 2026-12-31 | Engineering / Stack | Zero-dependency Node 22+ ES Modules + JSON Schema Draft 2020-12 for `@lankaatlas/core` | Implemented | Yes | No |
| DDL-006 | 2026-12-31 | Scientific Integrity | Represent scholarly disagreement as first-class contradiction sets rather than single-truth graph overwrites | Implemented | Yes | No |
| DDL-007 | 2026-12-31 | UX / Product | Evidence-first 2D/textual inspection as default; reserve 3D constellation views for macro-topology exploration | Adopted (Architecture) | Yes | No |
| DDL-008 | 2026-12-31 | Privacy | Public release boundary | Implemented | Yes | Authorized build |
| DDL-009 | 2026-12-31 | MCP | Single hostname owner and receipt tools | Implemented | Yes | Authorized build |
| DDL-010 | 2026-12-31 | Edge runtime | Worker imports | Implemented | Yes | Authorized build |
| DDL-011 | 2026-12-31 | Architecture | Shared research desk | Implemented | Yes | Authorized build |
| DDL-012 | 2026-12-31 | UX | Reading and comparison | Implemented | Yes | Authorized build |
| DDL-013 | 2026-12-31 | GIS and witnesses | Geography and witnesses | Implemented | Yes | Authorized build |
| DDL-014 | 2026-12-31 | Research | Paired controls | Implemented | Yes | Authorized build |
| DDL-015 | 2026-12-31 | Portal | Discovery and reference labels | Implemented | Yes | Authorized build |
| DDL-016 | 2026-12-31 | Release | Reproducible releases | Implemented | Yes | Authorized build |

---

## Detailed Decision Records

### DDL-001 — Anchor Canonical Architecture, Ledgers, and Shared Contracts in `LankaAtlas/lankaatlas-core`
- **Date:** 2026-12-31
- **Problem / Ambiguity:** LankaAtlas spans 18+ repositories across three GitHub namespaces (`LankaAtlas`, `DhammaAtlas`, `chamarairesh1982`). Architecture docs, schemas, and URN rules were either duplicated across READMEs or missing entirely, while `LankaAtlas/lankaatlas-core` existed as an empty placeholder (`README.md` only).
- **Options Considered:**
  1. Put architecture docs and ledgers inside `LankaAtlas/lankaatlas-portal` (rejected: couples static marketing/directory portal deploys with cross-ecosystem schema and research contracts).
  2. Create a brand-new `LankaAtlas/lankaatlas-architecture` repository (rejected: creates unnecessary repo sprawl when `LankaAtlas/lankaatlas-core` already exists and is referenced by `ecosystem.json`).
  3. **Use `LankaAtlas/lankaatlas-core` as the single canonical home** for shared schemas, URN/epistemic verification code, architecture decisions, research opportunities, roadmap, and this ledger.
- **Chosen Option:** Option 3 (`LankaAtlas/lankaatlas-core`).
- **Why It Fits LankaAtlas:** Eliminates cross-repo documentation duplication, gives `lankaatlas-core` real executable value immediately, and matches `lankaatlas-portal/ecosystem.json` which already points to `LankaAtlas/lankaatlas-core`.
- **Trade-offs & Consequences:** Because `lankaatlas-core` is public, it must strictly exclude all private corpus content and enforce automated privacy-boundary checks on every commit.
- **Supporting Evidence:** Empirical audit of `LankaAtlas`, `DhammaAtlas`, and `chamarairesh1982` GitHub repos on 2026-12-31 confirmed `LankaAtlas/lankaatlas-core` had only a 1-line `README.md`.
- **Reversible:** Yes.
- **Requires Owner Approval:** No (standard feature-branch PR workflow).
- **Implementation Status:** Implemented in `feat/core-interoperability-foundation`.

---

### DDL-002 — Standardize a 5-Tier Epistemic Provenance Envelope with Fail-Closed Promotion Gates
- **Date:** 2026-12-31
- **Problem / Ambiguity:** Individual repositories use incompatible provenance taxonomies (`attested_in_canon` / `chronicle` / `archaeological` in `buddhist-historical-atlas`; `explicit` / `inferred` in `mahavamsa-graph`; `canonical` / `contextual_phrase` in `dhamma-ontology`; `candidate` / `reviewed` in `manuscript-intelligence-platform`). Without a shared epistemic contract, cross-repo aggregation or AI synthesis risks silently conflating commentary, modern scholarship, or AI hypotheses with canonical primary sources.
- **Options Considered:**
  1. Single numeric confidence score (`0.0–1.0`) per claim (rejected: collapses qualitatively distinct epistemic categories—a high-confidence commentarial statement is still *not* a primary canonical attestation).
  2. Free-text provenance notes only (rejected: cannot be deterministically audited by CI gates or AI verification harnesses).
  3. **Strict 5-tier Epistemic Envelope (`primary_source`, `translation`, `commentarial_chronicle`, `modern_scholarship`, `ai_hypothesis`)** paired with temporal validity bounds, SHA-256 source receipts, and deterministic promotion-eligibility rules.
- **Chosen Option:** Option 3.
- **Why It Fits LankaAtlas:** Directly encodes LankaAtlas's non-negotiable scientific integrity boundary into machine-checkable JSON Schema and executable verification logic, while remaining mappable from every existing repo's local taxonomy.
- **Trade-offs & Consequences:** Adds a small mapping step when adapting existing repos (`mahavamsa-graph`, `buddhist-historical-atlas`, `lanka-atlas`), and forces AI agents to emit structured envelopes instead of raw prose.
- **Supporting Evidence:** Audit of `dhamma-ontology`, `mahavamsa-graph`, `lanka-atlas`, and `dhamma-research-agents` + 2025–2026 neuro-symbolic GraphRAG literature demonstrating deterministic constraint layers prevent citation laundering.
- **Reversible:** Yes (versioned `schema_version: 1`).
- **Requires Owner Approval:** Recommended review before migrating downstream repos to consume `@lankaatlas/core`.
- **Implementation Status:** Implemented (`schema/evidence-envelope.schema.json`, `src/epistemic.mjs`, tested in `tests/core.test.mjs`).

---

### DDL-003 — Unify Cross-Domain URN Grammar (`dhamma:*` and `lanka:*`)
- **Date:** 2026-12-31
- **Problem / Ambiguity:** Existing projects mint URNs under `dhamma:` (`concept`, `tipitaka`, `jataka`, `place`) and `lanka:` (`inscription`), but `lanka-atlas` sites, `mahavamsa-graph` reigns/chronicles, `manuscript-intelligence-platform` witnesses, and cross-repo claims had no shared URN parser, validator, or canonical URL resolver.
- **Options Considered:**
  1. Migrate everything to HTTP-only URLs (rejected: brittle across domain migrations, as already seen during the `*.web.app` → `*.lankaatlas.org` migration).
  2. Replace `dhamma:` with `lanka:` everywhere (rejected: breaks existing `dhamma-research-mcp` `resolve_urn` consumers and published citations).
  3. **Preserve `dhamma:*` and formalize `lanka:*` under one unified URN registry and parser** supporting `dhamma:{concept,tipitaka,jataka,place}` and `lanka:{site,inscription,reign,chronicle,manuscript,claim}`.
- **Chosen Option:** Option 3.
- **Why It Fits LankaAtlas:** Backward-compatible with all published `dhamma-research-mcp` URNs while giving Sri Lankan geography, epigraphy, chronicles, and manuscripts first-class stable identifiers compatible with DTS/IIIF linking.
- **Trade-offs & Consequences:** Two top-level namespaces (`dhamma:` and `lanka:`) must be maintained in the resolver table.
- **Supporting Evidence:** Live audit of `lankaatlas-portal/ecosystem.json` and `dhamma-research-mcp/README.md`.
- **Reversible:** Yes (additive grammar).
- **Requires Owner Approval:** Recommended review before v1.0 freeze.
- **Implementation Status:** Implemented (`src/urn.mjs`, tested in `tests/core.test.mjs`).

---

### DDL-004 — Resolve `mcp.lankaatlas.org` Routing Collision via Federated Path-Routed Gateway
- **Date:** 2026-12-31
- **Problem / Ambiguity:** Live HTTP probing on 2026-12-31 revealed that `https://mcp.lankaatlas.org/health` is currently served by `lanka-atlas-mcp` (100 sites, 18 inscriptions, 116 claims), whereas `lankaatlas-portal/ecosystem.json` points `mcp.lankaatlas.org` to `DhammaAtlas/dhamma-research-mcp` (`/healthz`, which returns `405 Method Not Allowed`), and `dhamma-research-mcp`'s branch `feat/cloudflare-mcp-domain` also attempts to bind `mcp.lankaatlas.org`.
- **Options Considered:**
  1. Overwrite `mcp.lankaatlas.org` with `dhamma-research-mcp` (rejected: breaks live `lanka-atlas-mcp` clients).
  2. Split into separate subdomains `dhamma-mcp.lankaatlas.org` and `lanka-mcp.lankaatlas.org` (rejected: forces AI agents to configure multiple MCP servers for one unified LankaAtlas ecosystem).
  3. **Path-routed federated Cloudflare Worker at `mcp.lankaatlas.org`** exposing `/lanka/mcp`, `/dhamma/mcp`, and a unified `/mcp` aggregator (keeping `/api/mcp` backward-compatible with `lanka-atlas-mcp` during transition).
- **Chosen Option:** Option 3.
- **Why It Fits LankaAtlas:** Preserves zero-downtime backward compatibility, keeps total Cloudflare Workers cost at \$0/month (free tier), and delivers a single MCP entry point for researchers and AI clients.
- **Trade-offs & Consequences:** Requires a lightweight router Worker and updating `ecosystem.json` health/endpoint metadata once deployed.
- **Supporting Evidence:** Before federation, `GET https://mcp.lankaatlas.org/health` returned `200 OK` (`service: "lanka-atlas-mcp"`); `GET https://mcp.lankaatlas.org/healthz` returned `405`.
- **Reversible:** Yes.
- **Requires Owner Approval:** Authorized for the production gateway rollout.
- **Implementation Status:** Implemented (`worker/federated-mcp-worker.mjs`, `worker/wrangler.jsonc`, tested in `tests/federated-mcp.test.mjs`). Live probes confirmed 28 tools on five routes plus one legacy alias.

---

### DDL-005 — Zero-Dependency Node 22+ ES Modules + JSON Schema Draft 2020-12 for `@lankaatlas/core`
- **Date:** 2026-12-31
- **Problem / Ambiguity:** Choosing the runtime and packaging model for the shared core contract library.
- **Options Considered:**
  1. TypeScript + npm dependency tree (Ajv, Zod, etc.) (rejected: introduces build steps, lockfile churn, and supply-chain vulnerability maintenance across a low-cost digital humanities stack).
  2. Python-only package (rejected: most live LankaAtlas web portals, Cloudflare Workers, and MCP servers run on Node 22+ / V8 Workers).
  3. **Zero-dependency Node 22+ ES Modules (`.mjs`) paired with language-agnostic JSON Schema Draft 2020-12** so Python repos (`manuscript-intelligence-platform`, `agent-verification-harness`, `tipitaka-knowledge-graph`) validate the exact same JSON Schema files.
- **Chosen Option:** Option 3.
- **Why It Fits LankaAtlas:** Matches the proven zero-dependency pattern already succeeding in `lankaatlas-portal`, `dhamma-ontology`, `dhamma-research-mcp`, and `dhamma-research-agents`. Runs identically in Node 22+, Cloudflare Workers, and browsers with \$0 build overhead.
- **Trade-offs & Consequences:** Manual lightweight validator functions in `.mjs` must be kept strictly in sync with `schema/*.schema.json` (enforced by automated schema-parity tests).
- **Supporting Evidence:** `lankaatlas-portal` and `dhamma-ontology` both run `npm test` in < 1s with zero `node_modules`.
- **Reversible:** Yes.
- **Requires Owner Approval:** No.
- **Implementation Status:** Implemented.

---

### DDL-006 — First-Class Contradiction Sets Instead of Single-Truth Graph Overwrites
- **Date:** 2026-12-31
- **Problem / Ambiguity:** Historical chronicles, inscriptions, and translations frequently disagree on dates, reigns, site identifications, and textual readings. Standard knowledge graphs overwrite edges or pick one "winner," hiding scholarly debate.
- **Options Considered:**
  1. Last-write-wins or majority-vote truth resolution (rejected: scientifically indefensible for contested Sri Lankan and Buddhist historiography).
  2. Free-text footnote on a single canonical edge (rejected: invisible to graph queries and AI agents).
  3. **Deterministic contradiction detection (`detectEpistemicConflict`)** that groups active (non-refuted) claims by `(subject_urn, predicate)` and returns explicit conflict sets whenever values, `object_urn` references, or same-calendar temporal ranges disagree, recording all epistemic tiers involved.
- **Chosen Option:** Option 3.
- **Why It Fits LankaAtlas:** Directly enforces scientific integrity (Section 8) and turns scholarly disagreement into a queryable research asset.
- **Trade-offs & Consequences:** UI and MCP consumers must render multi-claim conflict badges rather than assuming a single scalar property value.
- **Supporting Evidence:** Contradiction tracking is already an explicit requirement in `dhamma-research-agents` and `buddhist-historical-atlas`.
- **Reversible:** Yes.
- **Requires Owner Approval:** No.
- **Implementation Status:** Implemented (`src/epistemic.mjs`, tested in `tests/core.test.mjs`).

---

### DDL-007 — Evidence-First 2D/Textual Default; Reserve 3D for Macro-Topology
- **Date:** 2026-12-31
- **Problem / Ambiguity:** Existing LankaAtlas apps (`tipitaka-knowledge-graph`, `mahavamsa-graph`, `puredhamma-cosmos`) use 3D WebGL constellations, which are visually memorable but can hinder dense reading, accessibility, mobile use, and exact citation inspection.
- **Options Considered:**
  1. 3D-first across all new LankaAtlas experiences (rejected: hurts accessibility, mobile battery/performance, and scholarly text comparison).
  2. Abandon 3D entirely (rejected: existing 3D constellations excel at macro-cluster discovery and public engagement).
  3. **Search-first & Evidence-first 2D/textual workspace as default**, with 3D constellation mode strictly opt-in for macro-topology exploration and full keyboard/reduced-motion 2D fallbacks.
- **Chosen Option:** Option 3.
- **Why It Fits LankaAtlas:** Prioritizes real scholarly workflows (side-by-side multilingual reading, manuscript alignment, provenance inspection) while retaining the ecosystem's signature visual exploration where it adds cognitive value.
- **Trade-offs & Consequences:** Requires maintaining clean state synchronization between 2D reader/table views and optional 3D topology views.
- **Supporting Evidence:** `mahavamsa-graph` already had to implement a 2D dynasty tree, timeline, keyboard list, and WebGL fallback to ensure accessibility.
- **Reversible:** Yes.
- **Requires Owner Approval:** No.
- **Implementation Status:** Adopted in Architecture Decisions (`ADR-005`).

### DDL-008 — Public release boundary

Scan tracked inputs and staged assets with one commit-pinned core command. Reject symlinks, common secret formats, restricted names and opaque document uploads. A manifest-only check misses UI links, and copied deny lists drift. Pattern checks cannot establish licensing or detect arbitrary private prose, so new dataset adapters also select named public fields and lock input hashes. Keep restricted examples encoded in scanner tests to avoid publishing literal identifiers.

### DDL-009 — Single hostname owner and receipt tools

Remove competing custom domains on both older backends. Keep the graph adapter in core beside the gateway, avoiding a fourth public deployment pipeline or a fork of the historical graph. Three paginated read-only tools share a pinned projection, with inferred and explicit edges filterable together. Separate endpoints per relation would fragment discovery. Keep legacy Lanka routing and use normalized whole-word fingerprints instead of raw quotation patterns for Dhamma matching. This trades partial-word matches for privacy.

### DDL-010 — Worker imports

Import only the URN and epistemic modules at the edge. Cloudflare rejected the package barrel because it included Node crypto from ScholarGuard. Keep verification at build time instead of enabling Node compatibility across the gateway.

Classify each receipt independently and mark calendar estimates as modern scholarship. A single chronicle label would obscure the modern dating sources.

### DDL-011 — Shared research desk

Host the cross-domain desk and HydroHistory on research alongside ScholarGuard, with a dedicated manuscripts origin. Use two static asset deployments from core instead of new repos or a second SPA in maps. Shared browser modules keep styles and exports consistent. A pinned projection replaces request-time fan-out to five endpoints, so search stays local after download at the cost of snapshot freshness. Keep only metadata and source locators. Preserve catalogue slots and sample passage references instead of inferring identities or complete canon coverage.

### DDL-012 — Reading and comparison

Use a warm paper surface, ink-green masthead, copper emphasis, serif headings, system sans controls and tabular numbers. A dark dashboard or decorative parchment would reduce reading contrast or imply facsimile authenticity. Keep the search list beside a record and stack it on narrow screens. Prefer explicit missing strata and linked translations to hiding gaps or grouping translations with originals. Compare structured date fields with EDEL, not arbitrary prose or multi-valued builders. Pair the two published estimates without declaring a winner. A single ordered local pin shelf keeps comparisons and three exports reproducible without accounts or a notebook-management hierarchy.

### DDL-013 — Geography and witnesses

Use the atlas district geometry in an interactive vector map with a linked century filter and equivalent text list instead of remote tiles or 3D. Show modern boundaries for orientation, schematic canals, separate inscription points and chronicle builders only where the graph has links. Keep undated items distinct, including a palm-leaf catalogue exception. Prefer synthetic token pairs and an append-only browser correction history to external IIIF dependencies or simulated scholarly sign-off. Corrections remain local candidates.

### DDL-014 — Paired controls

Use public metadata perturbations and a deterministic deliberately suggestible verifier instead of paid inference or invented model scores. Disclose the rule, denominators and individual outcomes. No claim of isolated human or model evaluation. Keep calculations in the core metric function and show rates with text and bars rather than a composite score.

### DDL-015 — Discovery and reference labels

Put direct desk and map links beside the existing portal directory search, keeping the bilingual directory intact rather than replacing its search. Publish copyable absolute MCP endpoints and count aliases once. Keep the same registry in JSON-LD and crawler guides. Use pinned catalogue links for unverified edition pointers rather than substituting a nearby site reference. Distinguish the upstream atlas file digest from a witness hash and leave mixed source labels explicit.

### DDL-016 — Reproducible releases

Normalize atlas JSON to LF before hashing and compare regenerated manifests on CI instead of trusting platform checkout defaults. Pin the tested Wrangler 4 release for Dhamma because the action fallback selected an incompatible bundler. Keep the existing mirror conditional on Pages being enabled rather than activating new hosting. Retain the self-only research content security policy even when it blocks the Cloudflare analytics beacon. External analytics are unnecessary for the desk.

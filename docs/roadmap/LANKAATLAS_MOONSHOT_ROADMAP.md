# LankaAtlas Moonshot Roadmap (Phases 0–5)

> A realistic, low-cost, scientifically rigorous execution roadmap transforming LankaAtlas from 18+ individual projects into a unified, verifiable knowledge and research infrastructure.

---

## 1. Empirically Measured Baselines (2026-12-31)

Every number below is directly measured from local checkouts, GitHub APIs, or live HTTP probes on 2026-12-31 (no invented metrics):

| Metric | Measured Baseline (2026-12-31) | Source / Verification Method |
| --- | --- | --- |
| **Live Public `*.lankaatlas.org` Web Domains** | **6 / 11** (`lankaatlas.org`, `dhamma`, `tipitaka`, `jataka`, `history`, `puredhamma`) + `mcp.lankaatlas.org` (`lanka-atlas-mcp`) | Live HTTP probes (`200 OK`) |
| **Unbound / Missing DNS Subdomains** | **4 / 11** (`maps`, `manuscripts`, `research`, `api`) | Live DNS/HTTP probes (`ERR`) |
| **MCP Endpoint Alignment** | **1 active collision** (`mcp.lankaatlas.org/health` serves `lanka-atlas-mcp`; `ecosystem.json` points to `dhamma-research-mcp` `/healthz` which returns `405`) | Live `GET` probe + `ecosystem.json` audit |
| **Canonical Ontology Concepts** | **214 canonical concepts + 82 contextual phrases** (`dhamma-ontology` v0.2.0, Tipiṭaka v153 SHA-256 pinned) | `dhamma-ontology/README.md` & `ontology/manifest.json` |
| **Verified Tipiṭaka Links** | **30,000+ links** across 13 Khuddaka Nikāya BJT books | `lankaatlas-portal/ecosystem.json` |
| **Verified Jātaka Coverage** | **550 catalogue slots / 30 verified illustrated stories / 48 Saṃsāra Thread stops** | `dhamma-research-mcp/README.md` |
| **Verified Sri Lanka Heritage & Epigraphy** | **100 trilingual sites (`si`/`ta`/`en`), 116 claims, 123 citations, 18 Brāhmī specimens, 3 hydraulic cascades** | Live `GET https://mcp.lankaatlas.org/health` |
| **Cross-Repo Epistemic & URN Contract** | **Established today (`@lankaatlas/core` v0.1.0)** — previously 0 shared schema/code in `lankaatlas-core` | `LankaAtlas/lankaatlas-core` audit |
| **Hosting & Infrastructure Cost** | **\$0 / month** (Cloudflare Workers free tier + GitHub Pages + GitHub Actions) | Repo `wrangler.jsonc` & workflow audit |

---

## 2. Measurable Success Targets

| Dimension | Baseline | Phase 1–2 Target | Phase 3–5 Target | Measurement Method |
| --- | --- | --- | --- | --- |
| **Provenance Completeness** | Heterogeneous per-repo fields | 100% of cross-domain claims conform to `evidence-envelope.schema.json` with SHA-256 receipts | 100% PROV-O / CIDOC-CRM JSON-LD export parity | `@lankaatlas/core` CI validator |
| **Epistemic Separation Integrity** | Manual per-repo checks | 0 unapproved `ai_hypothesis` → `primary_source` promotions (fail-closed gate) | Continuous adversarial red-team test pass rate = 100% | Automated negative-control tests |
| **MCP Federation & Uptime** | 2 disconnected MCPs + 1 domain collision | 1 unified federated `mcp.lankaatlas.org` serving all public pillars (`/dhamma/mcp`, `/lanka/mcp`, `/mcp`) | ≥ 99.9% uptime, < 100 ms median edge latency, ≥ 25 verified read-only tools | Scheduled synthetic HTTP health & contract checks |
| **Multilingual Retrieval** | Trilingual (`si`/`ta`/`en`) in `lanka-atlas`; bilingual (`en`/`si` + Pāli) in Dhamma repos | Unified cross-lingual search across `pi`/`si`/`ta`/`en` with romanized folding | Evaluated Recall@10 benchmark across 100+ scholarly queries (no invented translations) | Offline retrieval eval suite |
| **Research-Agent Factual Reliability** | Local MVP (`dhamma-research-agents` + `agent-verification-harness`) | Patch-blind QA contract wired to scholarly claim drafts | Faulty-approval rate < 1%, 100% abstention on missing receipts | `experiment_metrics.py` paired evals |
| **Manuscript Alignment Quality** | Synthetic local demo (`manuscript-intelligence-platform`) | First real public-domain witness alignment dataset with CER/WER + uncertainty tags | Open Sinhala/Pāli/Brāhmī paleographic benchmark | Automated alignment & CER/WER harness |
| **Hosting Cost** | \$0/month | \$0/month | < \$10/month even at institutional scale (Cloudflare free/R2) | Monthly billing & Cloudflare analytics audit |

---

## 3. Phased Execution Plan

### Phase 0 — Discovery and Baseline *(Completed 2026-12-31)*
- **Deliverables:** Verified inventory of 18+ repos across `LankaAtlas`, `DhammaAtlas`, `chamarairesh1982`; live HTTP audit of all 11 `*.lankaatlas.org` subdomains; identification of `mcp.lankaatlas.org` collision and empty `lankaatlas-core`/`inscription-knowledge-graph` repos; baseline measurements above.
- **Cost:** \$0.
- **Status:** **Done.**

### Phase 1 — Trustworthy Foundation *(Started 2026-12-31 — In Progress)*
- **Deliverables:**
  1. `@lankaatlas/core` v0.1.0 (`schema/evidence-envelope.schema.json`, `src/epistemic.mjs`, `src/urn.mjs`, `src/ecosystem-audit.mjs`, CI + tests) — **Implemented in this run.**
  2. Reconcile `lankaatlas-portal/ecosystem.json` (`puredhamma` live URL, `maps.lankaatlas.org` repo attribution, `mcp.lankaatlas.org` health endpoint).
  3. Deploy federated MCP router on `mcp.lankaatlas.org` (`/lanka/mcp`, `/dhamma/mcp`, `/mcp`) resolving the Worker collision without breaking existing clients.
  4. Bind `maps.lankaatlas.org` (serving `lanka-atlas`) and `api.lankaatlas.org` (serving static `@lankaatlas/core` schemas, `dhamma-ontology` JSON, and URN resolver).
- **Dependencies:** Owner approval for Cloudflare DNS/Worker custom domain bindings (`maps`, `api`, `mcp` router).
- **Acceptance Criteria:** 100% of `lankaatlas-core` and `lankaatlas-portal` tests pass; zero `405`/`ERR` on active `ecosystem.json` live URLs; fail-closed privacy & epistemic gates active in CI.
- **Estimated Cost:** \$0/month.
- **Risks:** Breaking legacy `mcp.lankaatlas.org/api/mcp` consumers (mitigated by preserving `/api/mcp` alias).

### Phase 2 — Connected Intelligence *(Next 1–3 Months)*
- **Deliverables:**
  1. Cross-domain adapters exporting `dhamma-ontology`, `tipitaka-knowledge-graph`, `jataka-knowledge-graph`, `buddhist-historical-atlas`, `lanka-atlas`, and `mahavamsa-graph` entities with unified `@lankaatlas/core` URNs and Epistemic Envelopes.
  2. **Unified Cross-Domain Search Index** (static sharded inverted index covering `pi`, `si`, `ta`, `en`, and Romanized Pāli) embedded on `lankaatlas.org`.
  3. **Epistemic Diff Viewer** prototype showing side-by-side canonical vs. chronicle vs. epigraphic vs. scholarly claims and highlighting contradictions.
  4. Populate `LankaAtlas/inscription-knowledge-graph` from `lanka-atlas`'s 18 verified Brāhmī specimens + Epigraphia Zeylanica metadata schema.
- **Dependencies:** Phase 1 URN & Epistemic Envelope freeze (`v0.2`).
- **Acceptance Criteria:** Every cross-domain link resolves via `parseUrn()` + `resolveUrn()`; multilingual retrieval benchmark established with real measured Recall@10; zero quote-free policy violations.
- **Estimated Cost:** \$0/month.

### Phase 3 — Agentic Research Platform *(Months 3–6)*
- **Deliverables:**
  1. **ScholarGuard Integration:** Connect `dhamma-research-agents` draft hypothesis pipeline with `agent-verification-harness` patch-blind QA visibility checks and DSSE-signed verification receipts.
  2. **Manuscript Intelligence v0.2:** Extend `manuscript-intelligence-platform` with IIIF Presentation API 3.0 manifest ingestion, explicit OCR/HTR uncertainty spans, witness alignment diffing, and human scholarly correction logs (strictly `ai_hypothesis` until signed off).
  3. Contradiction Audit Queue: structured GitHub PR workflow for scholars to review agent-discovered evidence gaps and cross-text parallels.
- **Dependencies:** Phase 2 unified MCP mesh & Epistemic Envelope adapters.
- **Acceptance Criteria:** Paired patch-aware vs. patch-blind evaluation report published with measured faulty-approval rate, unnecessary-rework rate, and abstention rate; zero unreviewed agent writes to `main`.
- **Estimated Cost:** \$0/month (local/batch open models or user-supplied compute; no mandatory paid cloud APIs).

### Phase 4 — Advanced Exploration *(Months 6–12)*
- **Deliverables:**
  1. **HydroHistory Spatio-Temporal Explorer:** Interactive MapLibre GL + timeline overlay uniting ancient hydraulic cascades, chronicle reigns (`mahavamsa-graph`), and Brāhmī donor inscriptions (`inscription-knowledge-graph`) with explicit evidence-tier filters.
  2. **Side-by-Side Multilingual Reader & Browser Research Notebooks:** Local-first notebooks (exportable as Markdown + BibTeX/CSL-JSON + URN trails) allowing scholars to pin primary passages, compare translations, and inspect confidence/uncertainty.
  3. **LexiDrift Prototype:** Interactive semantic/historical term-usage viewer tracking `pi`/`si`/`ta`/`en` canonical vs. commentarial attestations.
- **Dependencies:** Phase 2–3 verified datasets and `inscription-knowledge-graph` population.
- **Acceptance Criteria:** WCAG 2.1 AA keyboard/contrast compliance; mobile usability verified via Playwright; explicit visual separation of established evidence vs. scholarly reconstruction.
- **Estimated Cost:** \$0/month.

### Phase 5 — Open Research Ecosystem *(Year 1–2+)*
- **Deliverables:**
  1. **Public Research Infrastructure (`api.lankaatlas.org`):** Static DTS-aligned citation endpoints, CIDOC-CRM / PROV-O JSON-LD bulk dumps, IIIF manifest registry, and Zenodo/DOI-archived reproducible dataset releases.
  2. **ChronoScript Open Benchmark:** Publicly reproducible paleographic & Sinhala/Pāli/Brāhmī HTR evaluation suite for universities and ML researchers.
  3. **Institutional Contributor Workflow:** Documented Git-backed scholarly review protocol, attribution ledger (`CITATION.cff` across all repos), and university/library/museum onboarding kit.
- **Dependencies:** Phases 1–4 stability and community scholarly reviewers.
- **Acceptance Criteria:** External researchers can reproduce any graph snapshot from pinned SHA-256 receipts and cite any entity via stable URN + DOI.
- **Estimated Cost:** \$0–\$10/month (Cloudflare R2 free tier + Zenodo free DOI archiving).

---

## 4. Exact Resumable Plan for the Next Execution Run

Because continuous unattended execution is not assumed, the next run should execute these exact, independently testable steps in order:

1. **Review and merge the `feat/core-interoperability-foundation` PR in `LankaAtlas/lankaatlas-core`** establishing `@lankaatlas/core` v0.1.0 and the canonical docs/ledgers.
2. **PR in `LankaAtlas/lankaatlas-portal`:** Update `ecosystem.json` to mark `puredhamma.lankaatlas.org` as `live`, fix `mcp.lankaatlas.org` health check (`/health`), and add `lankaatlas-core` contract audit to `npm run verify`.
3. **PR in `DhammaAtlas/dhamma-research-mcp` + `chamarairesh1982/lanka-atlas`:** Implement the path-routed federated MCP gateway (`/dhamma/mcp`, `/lanka/mcp`, `/mcp`, `/api/mcp`) with `@lankaatlas/core` Epistemic Envelopes and deploy after owner review of the Cloudflare route change.
4. **Seed `LankaAtlas/inscription-knowledge-graph`:** Migrate/mirror the 18 verified Brāhmī specimens from `lanka-atlas` using `@lankaatlas/core` `lanka:inscription/<id>` URNs and Evidence Envelopes.

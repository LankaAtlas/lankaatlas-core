# LankaAtlas Architecture Decisions (ADRs)

> Architectural evaluation of the 6 conceptual layers, existing ecosystem reuse, rejected over-engineering, cost/security/scalability analysis, and verification strategy.

---

## 1. Reality Check: Challenging the 6-Layer Hypothesis

Before adopting a heavy 6-layer platform architecture, we audited all 18+ existing repositories across `LankaAtlas`, `DhammaAtlas`, and `chamarairesh1982`.

### What Already Works Remarkably Well (Reuse, Do Not Rebuild)
- **Static Edge Hosting on Cloudflare Workers (`wrangler@4`):** `lankaatlas.org`, `dhamma.lankaatlas.org`, `tipitaka.lankaatlas.org`, `jataka.lankaatlas.org`, `history.lankaatlas.org`, `puredhamma.lankaatlas.org`, and `mcp.lankaatlas.org` are already live at effectively **\$0/month** on Cloudflare free tier + GitHub Actions CI/CD.
- **SHA-256-Pinned Immutable, Quote-Free JSON Snapshots:** Proven in `dhamma-ontology`, `tipitaka-release-assets`, `dhamma-research-mcp`, and `lanka-atlas`. Zero database servers to patch, zero runtime SQL injection surface, deterministic offline reproducibility.
- **Read-Only MCP Gateways:** `dhamma-research-mcp` (11 tools) and `lanka-atlas` (`worker/mcp-worker.mjs`, 7 tools) prove that stateless edge Workers can serve sub-50ms grounded AI tool calls without API keys or paid vector databases.
- **Local-First Verification Harnesses:** `agent-verification-harness` (fail-closed artifact allowlisting, patch-blind QA visibility contracts, DSSE attestation contracts), `manuscript-intelligence-platform` (local CAS image provenance + synthetic alignment), and `dhamma-research-agents` (local human-approval digest gates) already establish strong scientific integrity primitives.

### Where We Simplify the 6 Layers (What We Explicitly Reject)
- **No centralized managed graph database (Neo4j / Neptune / TigerGraph) for public read traffic:** At LankaAtlas's current scale (~30k–500k edges across Tipiṭaka, Jātaka, Mahāvaṃsa, sites, inscriptions), precompiled, sharded, SHA-256-verified JSON/JSON-LD + SQLite/DuckDB-WASM or Cloudflare Workers static assets deliver faster latency, higher reliability, and \$0/month cost.
- **No mandatory paid LLM APIs in the public critical path:** Public search, URN resolution, provenance verification, and graph traversal must remain 100% deterministic and free to run. AI agents operate asynchronously in local or CI-gated research workflows, never mutating live public graphs directly.
- **No multi-microservice Kubernetes/cloud backend:** Keep a **3-tier lean operational topology** that still fulfills all 6 conceptual responsibilities:
  1. **Offline / CI Intelligence & Verification Pipeline (Git + Python/Node + Local GPU/CPU):** Covers Conceptual Layers 1, 2, and 4 (source ingestion, HTR/OCR, witness alignment, entity/claim extraction, neuro-symbolic validation, patch-blind verification harness, human review PRs).
  2. **Immutable Verified Knowledge Artifacts & Edge Mesh (GitHub Releases + `@lankaatlas/core` + Cloudflare Workers):** Covers Conceptual Layers 3 and 6 (SHA-256-pinned JSON-LD/DTS/IIIF manifests, unified URN resolver, federated read-only MCP gateway, public Open API).
  3. **Client-Side Scholarly Experience (Static PWA / Web Components / MapLibre / DuckDB-WASM):** Covers Conceptual Layer 5 (unified search-first explorer, evidence-first reader, historical map/timeline, manuscript comparator, research notebooks).

```mermaid
flowchart TD
    subgraph L124["Offline & CI Pipeline (Layers 1, 2, 4 — Zero Cloud DB Cost)"]
        Sources["Primary Sources: BJT, Inscriptions, Chronicles, IIIF/CAS Manuscripts"]
        Extract["Multilingual & HTR/OCR Pipelines (Local/Batch)"]
        CoreGate["@lankaatlas/core Epistemic & URN Gate (Fail-Closed)"]
        Verify["Independent Verification Harness (Patch-Blind QA + Human PR Review)"]
        Sources --> Extract --> CoreGate --> Verify
    end

    subgraph L36["Immutable Artifacts & Edge Mesh (Layers 3 & 6 — Cloudflare Free Tier)"]
        Releases["SHA-256 Pinned Quote-Free Snapshots (JSON-LD / DTS / IIIF)"]
        MCP["Federated Read-Only MCP Gateway (mcp.lankaatlas.org)"]
        API["Public Open API & URN Resolver (api.lankaatlas.org)"]
        Verify --> Releases
        Releases --> MCP
        Releases --> API
    end

    subgraph L5["Client-Side Scholarly Experience (Layer 5 — Static PWA)"]
        Portal["lankaatlas.org Unified Search & Constellation"]
        Apps["Domain Explorers: Dhamma, Tipitaka, Jataka, History, Maps, Manuscripts"]
        Notebooks["Browser-Side Research Notebooks & Citation Export"]
        Releases --> Portal
        Releases --> Apps
        API --> Notebooks
    end
```

---

## 2. Architecture Decision Records

### ADR-001: Immutable Static Knowledge Artifacts Over Live Graph Databases
- **Technology Selected:** Versioned, quote-free, SHA-256-pinned JSON / JSON-LD shards served via Cloudflare Workers static assets + GitHub Releases, with optional browser-side WASM indexing for complex analytical queries.
- **Alternatives Evaluated:** Neo4j AuraDB (paid, operational maintenance, cold-start/scaling limits), PostgreSQL/Cloudflare D1 (adds write-path attack surface and schema migration overhead for read-mostly scholarly corpora), RDF triple store (Fuseki/Blazegraph — requires VM hosting).
- **Expected Operational Cost:** **\$0/month** (GitHub public repos/releases + Cloudflare Workers free tier).
- **Scalability Constraints:** Static edge bundles work cleanly up to ~25 MB per Cloudflare Worker asset bundle and ~500k–1M sharded edges; beyond that, shard by corpus/century into Cloudflare R2 (free tier: 10 GB storage, zero egress fees).
- **Security Implications:** Minimal attack surface (read-only static assets, no DB credentials in runtime, cryptographic integrity verification via SHA-256).
- **Maintenance Burden:** Very low (zero database patching, zero backup ops; Git history *is* the versioned ledger).
- **Verification Approach:** `npm test` + SHA-256 manifest replay + schema validation in GitHub Actions on every PR.

### ADR-002: `@lankaatlas/core` Unified Evidence Envelope & URN Contract
- **Technology Selected:** Zero-dependency Node 22+ ES Modules (`@lankaatlas/core`) + JSON Schema Draft 2020-12 (`schema/evidence-envelope.schema.json`), aligned with W3C PROV-O and CIDOC-CRM concepts.
- **Alternatives Evaluated:** Full OWL/RDF/SPARQL stack immediately (rejected for Phase 1: high friction for JS/Python contributors and static frontends; JSON-LD `@context` provides a clean upgrade path to RDF/CIDOC-CRM without forcing SPARQL upfront).
- **Expected Operational Cost:** **\$0/month**.
- **Scalability Constraints:** Stateless pure functions; linear $O(n)$ validation over claim batches.
- **Security Implications:** Fail-closed validation prevents prompt-injected or unverified `ai_hypothesis` records from being promoted to `primary_source`; automated privacy scanner blocks private corpus leaks into public repos.
- **Maintenance Burden:** Low (zero third-party runtime dependencies).
- **Verification Approach:** Deterministic unit + adversarial test suite (`tests/core.test.mjs`) run via `node --test` and GitHub Actions CI.

### ADR-003: Federated Path-Routed MCP Gateway on `mcp.lankaatlas.org`
- **Technology Selected:** Single Cloudflare Worker router at `mcp.lankaatlas.org` dispatching `/dhamma/mcp` (DhammaAtlas 11 tools), `/lanka/mcp` and `/api/mcp` (Lanka Atlas 7 tools, backward-compatible), and `/mcp` (unified federated toolset with URN auto-routing and `corpus_overview`).
- **Alternatives Evaluated:** Separate subdomains per MCP server (fragments AI client configs); monolithic single-repo merge of all datasets (violates repository ownership and slows independent releases).
- **Expected Operational Cost:** **\$0/month** (Cloudflare Workers free tier: 100,000 requests/day).
- **Scalability Constraints:** Bound responses to 64 KiB per MCP tool call; read-only stateless Streamable HTTP.
- **Security Implications:** All tools `readOnlyHint: true`; no secrets or private corpora bundled; CORS and strict input length bounds enforced.
- **Maintenance Burden:** Low; upstream repos publish versioned snapshots pinned by SHA-256.
- **Verification Approach:** Contract tests asserting all tool schemas, `health` endpoints, bounded payload sizes, and private-corpus exclusion.

### ADR-004: Interoperability with International Digital Humanities Standards (DTS, IIIF, CIDOC-CRM, PROV-O)
- **Technology Selected:** Expose JSON-LD `@context` mappings to CIDOC-CRM (ISO 21127) and W3C PROV-O on exported knowledge packs; align manuscript image references with IIIF Presentation API 3.0 manifests; align canonical text locators with Distributed Text Services (DTS) citation trees.
- **Alternatives Evaluated:** Bespoke proprietary JSON formats only (limits adoption by universities, museums, and international Indology/Buddhist Studies consortia).
- **Expected Operational Cost:** **\$0/month** (static manifest generation during build).
- **Scalability Constraints:** None; standard static JSON-LD files.
- **Security Implications:** Public-domain/open-license references only; private CAS manuscript images remain local-only (`file://` or gated institutional IIIF, never leaked to public repos).
- **Maintenance Burden:** Low once emitters are codified in `@lankaatlas/core`.
- **Verification Approach:** JSON-LD structural validation and URN-to-DTS/IIIF round-trip tests.

### ADR-005: Evidence-First Accessible UX Architecture
- **Technology Selected:** Search-first, keyboard-accessible, mobile-responsive 2D/textual web interfaces (HTML5, CSS3, ES Modules, MapLibre GL for historical GIS) with opt-in 3D constellation mode for macro-topology.
- **Alternatives Evaluated:** Heavy SPA frameworks (Next.js/React SSR) requiring paid server hosting; 3D-only WebGL interfaces.
- **Expected Operational Cost:** **\$0/month** (static Cloudflare Workers Assets / GitHub Pages).
- **Scalability Constraints:** Client-side search scales cleanly to ~50k entries via sharded prefix/trigram indexes; larger corpora use build-time inverted index shards (e.g., Pagefind / static JSON chunks).
- **Security Implications:** Static CSP headers, zero user-input `innerHTML` injection, strict sanitization.
- **Maintenance Burden:** Low.
- **Verification Approach:** Automated HTML/accessibility/SEO tests + Playwright headless smoke tests on deployed URLs.

---

## 3. Privacy & Public/Private Boundary Enforcement

LankaAtlas strictly separates public open-heritage repositories (`LankaAtlas/*`, public `DhammaAtlas/*`, public `chamarairesh1982/*`) from private research workspaces.
- **Rule:** Private research texts, private sermon corpora, unpublished manuscript scans, and private local working notes **never** enter public repositories, public MCP snapshots, or public `ecosystem.json` manifests without explicit owner authorization.
- **Enforcement:** Automated fail-closed privacy-boundary tests in `@lankaatlas/core`, `lankaatlas-portal`, and `dhamma-research-mcp` scan public artifacts and fail CI if restricted private identifiers appear.

# LankaAtlas Global State-of-the-Art Research & Moonshot Opportunities

> Grounded synthesis of 2024–2026 global research across GraphRAG, neuro-symbolic provenance, digital humanities standards, low-resource Sinhala/Pāli/Brāhmī HTR/OCR, and agentic verification — followed by **6 genuinely new concepts beyond Directions A–J**, critically ranked for LankaAtlas.

---

## 1. Global State of the Art: Demonstrated Capability vs. Speculative Potential

| Domain | Demonstrated Capability (2024–2026) | Speculative / Unsolved Frontier | Relevance to LankaAtlas |
| --- | --- | --- | --- |
| **Digital Humanities Interoperability (DTS, IIIF, CIDOC-CRM, PROV-O)** | Production-proven in major European & classical text consortia. **DTS API** standardizes navigable canonical text citation trees; **IIIF** links folio/inscription coordinates to text; **CIDOC-CRM (ISO 21127)** and **W3C PROV-O** model historical events and provenance lineage. | Full automated semantic alignment across heterogeneous South Asian textual/epigraphic schemas without human curation. | **Immediate high leverage.** Mapping LankaAtlas URNs and Evidence Envelopes to PROV-O/CIDOC-CRM JSON-LD and IIIF/DTS makes LankaAtlas internationally interoperable at \$0 cost. |
| **GraphRAG, Temporal KGs & Neuro-Symbolic Verification** | Dual temporal coordinates ($\tau(e) = [\text{start}, \text{end}]$) in spatio-temporal GraphRAG (e.g., *NS-ST-GraphRAG*) and loosely-coupled neuro-symbolic pipelines (neural extraction + deterministic SHACL/rule validators + bounded repair loops) demonstrably reduce phantom citations and chronological inversions. | Autonomous multi-hop historical discovery without human scholarly oversight still exhibits subtle conflation of commentary with primary text. | **Directly validates LankaAtlas's core architecture:** deterministic `@lankaatlas/core` epistemic gates + `agent-verification-harness` patch-blind QA. |
| **Sinhala, Pāli, Tamil & Brāhmī HTR/OCR** | End-to-end Vision-Encoder-Decoder models (**TrOCR**) and open-source multilingual document engines (**Surya OCR**) show strong zero-shot baselines on printed Sinhala/Tamil; **PalmLeaf-VQA (2026)** and **InscriptionOCR** (200k+ Brāhmī character collections) plus CNN/attention paleographic dating models demonstrate real progress on degraded scripts. | High-accuracy zero-shot HTR on cursive/degraded centuries-old Sinhala *puskola* (palm-leaf) manuscripts without domain-specific ground-truth fine-tuning remains unsolved due to scarce manually transcribed training sets. | **High research value, high caution.** `manuscript-intelligence-platform` must keep HTR outputs strictly in `ai_hypothesis` / candidate tiers until human paleographer review, while building an open gold-standard evaluation benchmark. |
| **Computational Philology & Witness Alignment** | Sequence alignment algorithms (CollateX, Needleman-Wunsch/Smith-Waterman variants, fuzzy n-gram alignment) reliably align parallel Pāli/Sinhala passages and surface variant readings. | Automated stemmatology (reconstructing manuscript family trees) under heavy scribal contamination (common in monastic palm-leaf copying) requires expert intervention. | **Feasible now** for parallel passage alignment across BJT, SuttaCentral Bilara, and Jātaka witnesses. |
| **Historical GIS & Digital Twins** | MapLibre GL + GeoJSON + temporal sliders + open DEM/hydrology layers easily support historical cascades, trade routes, and shifting kingdoms in browser-side static apps. | Photorealistic AI-generated 3D "historical digital twins" frequently hallucinate architectural details not supported by archaeology, risking public misinformation. | **Adopt HGIS + evidence-tiered overlays; reject speculative AI-hallucinated 3D reconstructions** unless explicitly quarantined as speculative visualization. |

---

## 2. Challenging Directions A–J: What Should Wait or Be Reframed

Not all ten directions in the mission brief should be built equally or simultaneously:
- **Reframe Direction B (AI Research Scientist) & Direction I (Autonomous Knowledge Engineering):** Do *not* build autonomous agents that write directly to public knowledge graphs. Instead, combine them into a **Quarantined Hypothesis Workbench** backed by an independent, patch-blind verification harness (`agent-verification-harness` + `dhamma-research-agents`) where every promoted claim requires cryptographic receipts and human scholarly sign-off.
- **Defer Speculative 3D "Time Machine" Reconstructions (Direction C):** Prioritize **evidence-tiered 2D Historical GIS + Temporal Validity Filtering** (reusing `lanka-atlas` MapLibre GL + `buddhist-historical-atlas` + `mahavamsa-graph` timelines) before investing in 3D architectural reconstructions.
- **Narrow Direction H (Collaborative Research Network):** Avoid building a custom social network/CMS with user accounts and moderation overhead. Use **Git-backed scholarly pull requests + signed contributor attribution + structured JSON claim templates** (zero hosting cost, full version history, cryptographic audit trail).

---

## 3. Six Genuinely New Concepts Beyond Directions A–J

### Concept 1: Epistemic Diff Engine & Polyvocal Consensus Ledger (EDEL)
- **What makes it different:** Standard knowledge graphs force a single canonical assertion per triple. EDEL treats **epistemic stratification and scholarly disagreement as first-class computable objects**, allowing users and agents to run a `diff` between *Early Canon*, *Chronicle/Aṭṭhakathā*, *Epigraphy/Archaeology*, and *Modern Scholarship* on any entity, date, or place.
- **Scientific/technical problem solved:** Eliminates "false consensus" and silent citation laundering in digital humanities KGs and RAG systems.
- **Why existing solutions are insufficient:** Wikidata, Neo4j KGs, and standard GraphRAG either flatten conflicting sources into a single preferred value or bury disagreement in unstructured footnotes.
- **Research evidence for feasibility:** Neuro-symbolic provenance modeling (PROV-O + SHACL constraint layers) and LankaAtlas's existing 3-layer separation in `buddhist-historical-atlas` and `mahavamsa-graph`.
- **International usefulness:** Reusable open protocol for any contested historical, philological, legal, or religious corpus worldwide.
- **Realistic demonstration now:** **Demonstrated today in `@lankaatlas/core` v0.1** (`detectEpistemicConflict` + `evidence-envelope.schema.json`).
- **Risks / unresolved questions:** UI complexity when displaying 4+ conflicting strata on mobile screens; defining normalized predicate vocabularies across domains.

### Concept 2: Patch-Blind Scholarly Verification Harness (ScholarGuard)
- **What makes it different:** Applies the **patch-blind QA visibility** experimental protocol from `agent-verification-harness` to historical and textual AI research: an independent verifier checks a proposed claim against primary source receipts *without seeing the proposing agent's persuasive reasoning trace*.
- **Scientific/technical problem solved:** LLM-as-a-Judge systems suffer from sycophancy and persuasion bias when reviewing fluent AI-generated historical explanations.
- **Why existing solutions are insufficient:** Standard RAG evaluation (RAGAS, Faithfulness) evaluates prose fluency and overlap rather than enforcing cryptographic source isolation and measuring faulty-approval vs. abstention rates.
- **Research evidence for feasibility:** `agent-verification-harness` already implements `qa_visibility.py` (fail-closed artifact allowlisting, frozen-input digests) and `experiment_metrics.py` (faulty-approval rate, unnecessary-rework rate, abstention tracking).
- **International usefulness:** Establishes a publishable, reproducible benchmark for trustworthy AI in Digital Humanities and Historical NLP.
- **Realistic demonstration now:** Can be demonstrated in Phase 3 by wiring `dhamma-research-agents` draft outputs into `agent-verification-harness` offline verification suites.
- **Risks / unresolved questions:** Requires curated gold-standard adversarial test sets (e.g., plausible-sounding misattributions and anachronistic reign links) to calibrate verifier precision/recall.

### Concept 3: Cross-Modal Hydraulic–Chronicle–Epigraphy Causal Graph (HydroHistory)
- **What makes it different:** Fuses three uniquely Sri Lankan primary datasets—**ancient tank-canal cascade hydrology** (Brohier + open satellite DEM watersheds), **royal patronage chronicles** (*Mahāvaṃsa*/*Cūḷavaṃsa* reigns), and **Brāhmī/medieval donor inscriptions** (*Epigraphia Zeylanica*)—into a spatio-temporal causal graph.
- **Scientific/technical problem solved:** Enables computational testing of historical hypotheses (e.g., correlating epigraphic canal-tax grants with specific cascade watersheds and chronicle construction claims, surfacing chronological or geographic anomalies).
- **Why existing solutions are insufficient:** Existing GIS maps show static dots for tanks; existing chronicle graphs show royal trees; no system links watershed topology to epigraphic and chronicle provenance.
- **Research evidence for feasibility:** `lanka-atlas` already encodes 100 verified sites, 18 epigraphy specimens, and 3 hydraulic cascades; `mahavamsa-graph` already encodes royal builders and chronicle receipts.
- **International usefulness:** A flagship open-science showcase of Sri Lanka's world-renowned ancient hydraulic civilization for hydrologists, archaeologists, and digital historians.
- **Realistic demonstration now:** Phase 2/4 cross-linking of existing `lanka-atlas` hydraulic cascades + `mahavamsa-graph` builder edges + `LankaAtlas/inscription-knowledge-graph`.
- **Risks / unresolved questions:** Incomplete digitized epigraphic corpus (`inscription-knowledge-graph` is currently empty); approximate coordinates for some ancient *vāpi* (tanks).

### Concept 4: Paleographic & Script-Evolution Clock (ChronoScript)
- **What makes it different:** Leverages Sri Lanka's uniquely continuous ~2,300-year script evolution (Early Brāhmī → Late Brāhmī → Transitional → Medieval Sinhala → Puskola) to pair IIIF-linked glyph cutouts with paleographic periodization benchmarks and uncertainty-aware HTR.
- **Scientific/technical problem solved:** Bridges the low-resource ground-truth bottleneck for ancient Sinhala/Pāli inscriptions and palm-leaf manuscripts while offering transparent, verifiable paleographic dating cues.
- **Why existing solutions are insufficient:** Generic OCR engines (Tesseract, commercial Vision APIs) fail on archaic Sinhala/Brāhmī allographs and output hallucinated text with no uncertainty bounds.
- **Research evidence for feasibility:** 2024–2026 studies on *InscriptionOCR* (Brāhmī), *PalmLeaf-VQA (2026)*, and CNN/attention paleographic periodization for South/Southeast Asian scripts.
- **International usefulness:** Directly valuable to Sri Lankan Department of Archaeology, National Archives, British Library EAP, and international epigraphists.
- **Realistic demonstration now:** Build an open, quote-free/CC-licensed glyph & epigraphy benchmark schema in `LankaAtlas/inscription-knowledge-graph` + `manuscript-intelligence-platform`.
- **Risks / unresolved questions:** Licensing and access to high-resolution archival scans; need for domain-expert epigraphists to validate ground truth.

### Concept 5: Zero-Hallucination Federated Scholarly MCP Mesh (LankaMCP)
- **What makes it different:** Unifies all LankaAtlas domain MCP servers (`dhamma-research-mcp`, `lanka-atlas-mcp`, future `mahavamsa-mcp`, `inscription-mcp`) behind a single Cloudflare Workers gateway (`mcp.lankaatlas.org`) where **every tool response is wrapped in a cryptographically pinned `@lankaatlas/core` Epistemic Envelope**.
- **Scientific/technical problem solved:** Eliminates fragmented MCP configurations, resolves the current `mcp.lankaatlas.org` collision, and prevents downstream AI assistants from stripping provenance tiers when synthesizing cross-domain answers.
- **Why existing solutions are insufficient:** Standard MCP servers return unstructured text or ad-hoc JSON without epistemic stratification or cryptographic snapshot verification.
- **Research evidence for feasibility:** Both `dhamma-research-mcp` and `lanka-atlas` already run zero-dependency Cloudflare Workers MCP endpoints.
- **International usefulness:** Serves as a reference architecture for zero-cost, zero-hallucination cultural heritage MCP infrastructure worldwide.
- **Realistic demonstration now:** Contract and URN routing implemented in `@lankaatlas/core`; live Worker router deployable in Phase 1–2.
- **Risks / unresolved questions:** Keeping upstream snapshot pins synchronized without breaking backward compatibility.

### Concept 6: Multilingual Conceptual Drift & Terminology Alignment Atlas (LexiDrift)
- **What makes it different:** Maps how canonical Pāli, Sinhala, Sanskrit, and Tamil philosophical, legal, and geographic terms evolve across periods and traditions—strictly separating *canonical occurrences*, *commentarial glosses*, and *modern translations* without ever inventing missing canonical translations.
- **Scientific/technical problem solved:** Solves cross-lingual retrieval failures where a modern English or Sinhala query misses archaic Pāli, Sinhala, or Tamil terminology (or conflates later commentarial meanings with early canonical usage).
- **Why existing solutions are insufficient:** General multilingual embeddings blur historical semantic shift and conflate canonical terms with modern popular usage.
- **Research evidence for feasibility:** `dhamma-ontology` (214 canonical concepts + 82 contextual phrases with `pi`/`si`/`en` + romanized aliases) and `lanka-atlas` (100% trilingual `si`/`ta`/`en` claims) already provide a verified seed lexicon.
- **International usefulness:** High value for Buddhist Studies, Indology, South Asian linguistics, and low-resource multilingual NLP benchmarks.
- **Realistic demonstration now:** Extend `@lankaatlas/core` + `dhamma-ontology` with cross-lingual synonym/attestation crosswalks in Phase 2.
- **Risks / unresolved questions:** Requires careful Tamil and Sanskrit scholarly review to expand beyond existing Sinhala/Pāli/English coverage.

---

## 4. Concept Ranking & Coherent Long-Term Direction

Scored 1 (low) to 5 (high); **Cost** is scored as 5 = lowest cost (\$0–minimal), 1 = expensive.

| Rank | Concept | Novelty | Research Value | User Value | Feasibility | Cost Efficiency | Ecosystem Fit | Total (/30) |
| --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1** | **Epistemic Diff Engine & Polyvocal Ledger (EDEL)** | 5 | 5 | 5 | 5 | 5 | 5 | **30** |
| **2** | **Federated Scholarly MCP Mesh (LankaMCP)** | 4 | 4 | 5 | 5 | 5 | 5 | **28** |
| **3** | **Patch-Blind Verification Harness (ScholarGuard)** | 5 | 5 | 4 | 4 | 5 | 5 | **28** |
| **4** | **Hydraulic–Chronicle–Epigraphy Graph (HydroHistory)** | 5 | 5 | 5 | 4 | 4 | 4 | **27** |
| **5** | **Multilingual Conceptual Drift Atlas (LexiDrift)** | 4 | 5 | 5 | 4 | 5 | 4 | **27** |
| **6** | **Paleographic & Script-Evolution Clock (ChronoScript)** | 5 | 5 | 4 | 3 | 3 | 4 | **24** |

### Selected Coherent Long-Term Direction
> **LankaAtlas = The World's First Epistemically Stratified, Verifiable Cultural & Textual Knowledge Infrastructure.**

Rather than building disconnected portals, LankaAtlas unifies around **three mutually reinforcing pillars**:
1. **EDEL (`@lankaatlas/core`)** as the shared epistemic & URN foundation (Phases 0–1).
2. **LankaMCP + LexiDrift + HydroHistory** as the connected, multilingual, spatio-temporal intelligence layer (Phases 2 & 4).
3. **ScholarGuard + ChronoScript** as the independently verified agentic research & manuscript intelligence layer (Phases 3 & 5).

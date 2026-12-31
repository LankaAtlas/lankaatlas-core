# LankaAtlas Core (`LankaAtlas/lankaatlas-core`)

> **Status:** In Development (Public · MIT) — Core historical geography, ancient maps (`maps.lankaatlas.org` in development), and shared spatial open-data primitives for the [**LankaAtlas.org**](https://lankaatlas.org/) ecosystem.

Shared geographic schemas, historical gazetteer primitives, and ancient Sri Lankan mapping infrastructure powering the LankaAtlas digital humanities ecosystem.

## Ecosystem Links

- **Main Portal:** https://lankaatlas.org/
- **DhammaAtlas & Quote Verifier:** https://dhamma.lankaatlas.org/ ([`/verify/`](https://dhamma.lankaatlas.org/verify/))
- **Buddhist Historical Atlas:** https://history.lankaatlas.org/
- **Public Read-Only MCP Endpoint (No API Key):** https://mcp.lankaatlas.org/api/mcp
- **Planned Subdomain:** `maps.lankaatlas.org` *(in development — track progress in this repository)*

## Scope & Design Principles

- **Evidence-Tiered Geography:** Distinguish early canonical attestations, chronicle traditions (*Dīpavaṃsa*, *Mahāvaṃsa*, *Cūḷavaṃsa*), epigraphic records, and archaeological coordinates with explicit precision metadata.
- **Stable URN Grammar:** Align geographic and epigraphic entities with `dhamma:place/<id>` and `lanka:inscription/<id>`.
- **Zero-Lock-In Open Data:** Versioned JSON / GeoJSON schemas with deterministic SHA-256 verification.

## Machine-Readable & AI Access

- **Ecosystem AI Discovery:** [`https://lankaatlas.org/llms.txt`](https://lankaatlas.org/llms.txt) · [`https://lankaatlas.org/llms-full.txt`](https://lankaatlas.org/llms-full.txt) · [`https://lankaatlas.org/ecosystem.json`](https://lankaatlas.org/ecosystem.json)
- **Ecosystem Sitemap:** [`https://lankaatlas.org/sitemap.xml`](https://lankaatlas.org/sitemap.xml)
- **Public Read-Only MCP Endpoint:** `https://mcp.lankaatlas.org/api/mcp` ([Health](https://mcp.lankaatlas.org/healthz))

## License

MIT

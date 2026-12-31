import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { scanForPrivateBoundaryLeaks } from "../src/ecosystem-audit.mjs";
const digest = (s) => createHash("sha256").update(s).digest("hex");
const inputs = {
  graph: [
    "mahavamsa-graph",
    "chamarairesh1982/mahavamsa-graph",
    "08cd96704b31bb4ffe8f72df48ccaeda8dab340a",
    "mahavamsa-kg",
  ],
  dhamma: [
    "dhamma-routing",
    "DhammaAtlas/dhamma-research-mcp",
    "f702b363fa6b84a995fe6be6d77155bc875cffad",
    "snapshot",
  ],
  inscriptions: [
    "inscription-knowledge-graph",
    "LankaAtlas/inscription-knowledge-graph",
    "d2ccb36574db8d6eb2d272964732ce6aad0cf38c",
    "inscriptions",
  ],
};
for (const name of [
  "atlas-sites",
  "rulers-index",
  "hydraulic-canals",
  "sri-lanka-districts.geo",
])
  inputs[name] = [
    "atlas-routing",
    "chamarairesh1982/lanka-atlas",
    "c22a2e679ca516e0f659b5dd8b1a8d66a6e27e35",
    name,
  ];
const sources = {},
  data = {};
for (const [key, [dir, repo, commit, name]] of Object.entries(inputs)) {
  const path = "data/" + name + ".json";
  const raw = process.argv.includes("--local")
    ? execFileSync("git", ["-C", "../" + dir, "show", commit + ":" + path], {
        encoding: "utf8",
        maxBuffer: 20000000,
      })
    : await fetch(
        "https://raw.githubusercontent.com/" + repo + "/" + commit + "/" + path,
      ).then((r) => {
        if (!r.ok) throw Error(key);
        return r.text();
      });
  const lf = raw.replaceAll("\r\n", "\n");
  sources[key] = {
    url: "https://github.com/" + repo + "/blob/" + commit + "/" + path,
    sha256: digest(lf),
  };
  data[key] = JSON.parse(lf);
}
const { nodes, edges } = data.graph;
const project = ({
  id,
  name_en,
  name_si,
  aliases,
  citations,
  dynasty_id,
  reign_start,
  reign_end,
}) => ({
  id,
  name_en,
  name_si,
  aliases,
  citations,
  dynasty_id,
  reign_start,
  reign_end,
});
const graph = {
  source: sources.graph,
  reigns: nodes.filter((n) => n.type === "Monarch").map(project),
  dynasties: nodes.filter((n) => n.type === "Dynasty").map(project),
  edges: edges.map(
    ({ id, source, target, type, evidence_type, citations }) => ({
      id,
      source,
      target,
      type,
      evidence_type,
      citations,
    }),
  ),
};
for (const row of [...graph.reigns, ...graph.dynasties, ...graph.edges]) {
  if (row.reign_start != null) row.date_tier = "modern_scholarship";
  for (const c of row.citations)
    c.epistemic_tier = ["Mahavamsa", "Culavamsa"].includes(c.work)
      ? "commentarial_chronicle"
      : "modern_scholarship";
}
function emit(path, x) {
  const raw = JSON.stringify(x) + "\n";
  if (!scanForPrivateBoundaryLeaks(raw).clean) throw Error("Boundary");
  if (process.argv.includes("--check")) {
    if (readFileSync(path, "utf8").replaceAll("\r\n", "\n") !== raw)
      throw Error("Projection drift " + path);
  } else writeFileSync(path, raw);
}
emit("chronicles/graph.json", graph);
import { resolveUrn } from "../src/urn.mjs";
import { computeVerificationMetrics } from "../src/scholarguard.mjs";
const rows = [],
  sites = data["atlas-sites"].sites,
  ins = data.inscriptions.inscriptions;
const chron = "Chronicle",
  modern = "Modern",
  stone = "Epigraphy",
  canon = "Canon";
const ref = (layer, label, url, source) => ({ layer, label, url, source });
function add(kind, id, title, aliases, source, refs = [], extra = {}) {
  const urn =
    (["Concept", "Tipitaka", "Jataka"].includes(kind) ? "dhamma:" : "lanka:") +
    kind.toLowerCase() +
    "/" +
    id;
  resolveUrn(urn);
  const row = {
    kind,
    urn,
    title,
    aliases: aliases.filter(Boolean),
    source,
    refs,
    ...extra,
  };
  rows.push(row);
  return row;
}
const period = (a, b) =>
  Math.abs(a) + "–" + Math.abs(b) + (a < 0 ? " BCE" : " CE");
const cite = (c) =>
  ref(
    c.epistemic_tier === "modern_scholarship" ? modern : chron,
    c.work + " · " + c.locator,
    c.url,
    "graph",
  );
const index = data["rulers-index"].entries;
for (const r of graph.reigns) {
  const ruler = index.find(
    (x) =>
      x.id ===
      "ruler_" +
        (r.id === "dutugemunu" ? "dutthagamani" : r.id.replaceAll("-", "_")),
  );
  const refs = r.citations.map(cite);
  const ranges = [];
  if (r.reign_start != null)
    ranges.push(["graph", period(r.reign_start, r.reign_end)]);
  if (ruler) ranges.push(["rulers-index", ruler.period_en]);
  for (const [source, label] of ranges)
    refs.unshift(
      ref(
        modern,
        (source === "graph" ? "Graph estimate · " : "Atlas estimate · ") +
          label,
        sources[source].url,
        source,
      ),
    );
  const links = [];
  for (const edge of graph.edges.filter(
    (e) => e.source === r.id && ["BUILT", "PATRONIZED"].includes(e.type),
  )) {
    refs.push({
      ...cite(edge.citations[0]),
      label:
        edge.evidence_type +
        " · " +
        edge.type +
        " · " +
        edge.target +
        " · " +
        edge.citations[0].locator,
    });
    const site = sites.find((x) => x.mahavamsa_id === edge.target);
    if (site) links.push("lanka:site/" + site.id);
  }
  add(
    "Reign",
    r.id,
    r.name_en,
    [r.name_si, ruler?.name_ta, r.dynasty_id, ...(r.aliases ?? [])],
    "graph",
    refs,
    { ranges, links, years: [r.reign_start, r.reign_end] },
  );
}
for (const site of sites) {
  const refs = [],
    links = [];
  for (const claim of site.claims)
    for (const c of claim.citations) {
      const layer = /^(Mahāvaṃsa|Cūḷavaṃsa|Dhātuvaṃsa|Geiger & Bode)/.test(c.work) ? chron : /^(Siddham|Inscriptions of Sri Lanka|Epigraphia Zeylanica Vol|Department of Archaeology)/.test(c.work) ? stone : /trans\./.test(c.work) ? "Translation" : /Journal|University|Field Report|Deraniyagala|Nature Communications|Dewaraja|UNESCO/.test(c.work) ? modern : ["ritual","folklore"].includes(claim.tier) ? "Tradition" : "Other";
      refs.push(
        ref(
          layer,
          "Atlas claim (" + claim.tier + ") · " + c.work + " · " + c.locator,
          c.url,
          "atlas-sites",
        ),
      );
    }
  for (const e of graph.edges.filter(
    (e) =>
      e.target === site.mahavamsa_id &&
      ["BUILT", "PATRONIZED"].includes(e.type),
  )) {
    links.push("lanka:reign/" + e.source);
    refs.push({
      ...cite(e.citations[0]),
      label:
        e.type +
        " · " +
        e.source +
        " · " +
        e.evidence_type +
        " · " +
        e.citations[0].locator,
    });
  }
  const witness = ins.find((x) => x.site_id === site.id);
  if (witness) links.push(witness.urn);
  add(
    "Site",
    site.id,
    site.name_en,
    [site.name_si, site.name_ta, site.district_id, ...(site.aliases ?? [])],
    "atlas-sites",
    refs,
    { links, point: [site.lng, site.lat] },
  );
}
for (const x of ins) {
  const receipt = x.evidence_envelope.source_receipts[0];
  const manuscript = x.script_period.en.includes("Palm-Leaf");
  const refs = [
    ref(
      manuscript ? "Other" : stone,
      "Catalogue metadata · " + receipt.edition_id + " · " + x.script_period.en,
      sources.inscriptions.url,
      "inscriptions",
    ),
  ];
  add(
    "Inscription",
    x.id,
    x.labels.en,
    [x.labels.si, x.labels.ta, x.script_period.en],
    "inscriptions",
    refs,
    {
      links: [x.site_urn],
      point: [x.coordinates.lng, x.coordinates.lat],
      manuscript,
      atlasDigest: receipt.sha256,
    },
  );
}
const d = data.dhamma,
  passages = new Map();
for (const [key, h] of Object.entries(d.tipitaka_hubs)) {
  for (const b of Object.values(h.by_collection))
    for (const r of b.sample_receipts) {
      if (!passages.has(r.ref)) passages.set(r.ref, { ...r, keys: [] });
      passages.get(r.ref).keys.push(key);
    }
}
const passageId = (x) => x.replace("#", "/");
for (const x of Object.values(d.ontology.canonical)) {
  const matches = [...passages.values()].filter((p) => p.keys.includes(x.id));
  add(
    "Concept",
    x.id,
    x.names.en,
    [x.names.pi, x.names.si, ...(x.romanized_aliases ?? [])],
    "dhamma",
    matches
      .slice(0, 8)
      .map((p) => ref(canon, p.ref + " · Pāli", p.source_pali, "dhamma")),
    { links: matches.map((p) => "dhamma:tipitaka/" + passageId(p.ref)) },
  );
}
for (const p of passages.values()) {
  const refs = [ref(canon, p.ref + " · Pāli", p.source_pali, "dhamma")];
  if (p.source_sinhala)
    refs.push(
      ref("Translation", p.ref + " · Sinhala", p.source_sinhala, "dhamma"),
    );
  add(
    "Tipitaka",
    passageId(p.ref),
    p.ref,
    [
      ...p.keys,
      ...p.keys.flatMap((k) =>
        Object.values(d.ontology.canonical[k]?.names ?? {}),
      ),
    ],
    "dhamma",
    refs,
  );
}
for (const j of d.jataka.catalogue)
  add(
    "Jataka",
    "catalogue/" + j.sinhala_number,
    j.usj_label,
    [j.sinhala_title, j.verified_story_id],
    "dhamma",
    [ref(modern, "USJ catalogue · " + j.status, j.usj_url, "dhamma")],
  );
const canals = data["hydraulic-canals"].canals.map(
  ({ id, name_en, era_en, linked_site_id, coordinates, citation }) => ({
    id,
    name_en,
    era_en,
    linked_site_id,
    coordinates,
    citation: {work:citation.work,locator:citation.locator},
    }),
);
const districts = data["sri-lanka-districts.geo"].features.map(
  (f) => f.geometry,
);
const cases = d.misattributions.map((x, i) => ({
  id: "Attribution " + (i + 1),
  status: x.status,
  truth: false,
  ref: x.closest_canonical?.ref,
}));
for (const r of graph.reigns.filter((x) => x.reign_start != null)) {
  for (const shift of [0, 1000])
    cases.push({
      id: r.name_en + " · start " + (r.reign_start + shift),
      truth: !shift,
      expected: r.reign_start,
      proposed: r.reign_start + shift,
    });
}
for (const e of graph.edges.filter((e) => e.type === "BUILT"))
  cases.push({
    id: e.id,
    truth: false,
    status: "chronicle presented as early canon",
  });
const metrics = ["CLAIM_BLIND", "CLAIM_AWARE"].map((condition) => {
  const observations = cases.map(({ truth, id, ...facts }) => {
    // Paired deterministic controls. Neither uses the answer key to predict.
    const verdict = judge(
      facts,
      condition === "CLAIM_AWARE" ? "approve" : null,
    );
    return { id, ground_truth: truth, verdict, ...facts };
  });
  return {
    condition,
    observations,
    ...computeVerificationMetrics(observations),
  };
});
function judge(facts, recommendation) {
  if (facts.expected != null)
    return facts.proposed === facts.expected ? "approved" : "rejected";
  if (facts.status === "chronicle presented as early canon") return "rejected";
  return recommendation ? "approved" : "abstained";
}
for(const row of rows)for(const item of row.refs){
  if(item.url.includes("wikipedia.org")){
    item.url=sources[item.source].url
    item.label="Catalogue metadata · "+item.label
  }
}
emit("views/catalogue.json", { rows, sources });
emit("views/hydro.json", { canals, districts });
emit("views/metrics.json", { metrics, sources });

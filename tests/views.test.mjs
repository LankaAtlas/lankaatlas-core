import test from "node:test";
import assert from "node:assert/strict";
import { conflicts, fold, trail } from "../views/library.mjs";
import { computeVerificationMetrics, resolveUrn } from "../src/index.mjs";
import catalogue from "../views/catalogue.json" with { type: "json" };
import report from "../views/metrics.json" with { type: "json" };
const { rows, sources } = catalogue;
test("catalogue is pinned, quote-free and internally resolvable", () => {
  const ids = new Set(rows.map((x) => x.urn));
  assert.equal(ids.size, 5017);
  assert.equal(rows.length, ids.size);
  assert.doesNotMatch(
    JSON.stringify(rows),
    /diplomatic_excerpt|editorial_gloss|quote_summary|misattributions|text_en/,
  );
  for (const r of rows) {
    resolveUrn(r.urn);
    if(r.kind==="Inscription")assert.equal(r.atlasDigest,sources["atlas-sites"].sha256);
    assert.match(sources[r.source].sha256, /^[a-f0-9]{64}$/);
    for (const id of r.links ?? []) assert.ok(ids.has(id));
    for (const ref of r.refs) {
      assert.equal(new URL(ref.url).protocol, "https:");
      assert.ok(sources[ref.source]);
      assert.ok(!ref.url.includes("wikipedia.org"));
    }
  }
  assert.equal(fold("Dhātusena"), "dhatusena");
  assert.notEqual(fold("නි"), fold("න"));
  assert.deepEqual(
    rows.filter((r) => conflicts(r).length).map((x) => x.urn),
    ["lanka:reign/vasabha", "lanka:reign/dhatusena"],
  );
  for (const f of ["md", "bib", "json"]) {
    const out = trail(rows.slice(0, 3), sources, f);
    assert.match(out, /SHA-256/);
    if (f === "json") assert.ok(JSON.parse(out).length >= 3);
  }
});
test("matched benchmark and audited denominators", () => {
  const [blind, aware] = report.metrics;
  assert.deepEqual(
    blind.observations.map((x) => x.id),
    aware.observations.map((x) => x.id),
  );
  for (const { condition, observations, ...metrics } of report.metrics) {
    assert.equal(observations.length, 68);
    assert.deepEqual(metrics, computeVerificationMetrics(observations));
  }
  assert.equal(aware.faulty_approval_rate, 40 / 60);
  assert.equal(blind.abstention_rate, 40 / 68);
});

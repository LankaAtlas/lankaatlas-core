import test from "node:test";
import assert from "node:assert/strict";
import worker, { prefersMarkdown } from "../worker/research-views.mjs";

test("research views honor explicit weights and exclusions", () => {
  for (const accept of ["*/*", "text/markdown;q=0", "text/markdown;q=bad", "text/html, text/markdown;q=0.3"])
    assert.equal(prefersMarkdown(accept), false);
  for (const accept of ["text/markdown", "text/*, text/html;q=0", "text/markdown;q=0.8, */*;q=0.1"])
    assert.equal(prefersMarkdown(accept), true);
});

test("research views keep asset security, caching, canonical URLs and separate representations", async () => {
  const env = { ASSETS: { fetch(req) {
    const path = new URL(req.url).pathname;
    return new Response(req.method === "HEAD" ? null : path, {
      headers: { "content-type": path.endsWith(".md") ? "text/plain" : "text/html",
        vary: "Origin", "cache-control": "no-cache", "x-frame-options": "DENY" },
    });
  } } };
  const url = "https://research.lankaatlas.org/hydro";
  for (const accept of ["text/html", "text/markdown", "text/html"]) {
    const res = await worker.fetch(new Request(url, { headers: { accept } }), env);
    assert.equal(await res.text(), accept === "text/html" ? "/hydro" : "/hydro.md");
    assert.ok(res.headers.get("content-type").startsWith(accept));
    assert.equal(res.headers.get("vary"), "Origin, Accept");
    assert.equal(res.headers.get("cache-control"), "no-cache");
    assert.equal(res.headers.get("x-frame-options"), "DENY");
    assert.ok(res.headers.get("link").includes("<" + url + ">"));
  }
  const head = await worker.fetch(new Request(url, { method: "HEAD", headers: { accept: "text/markdown" } }), env);
  assert.equal(await head.text(), "");
});

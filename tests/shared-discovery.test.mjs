import test from "node:test";
import assert from "node:assert/strict";
import api from "../api/open-api-worker.mjs";
import mcp from "../worker/federated-mcp-worker.mjs";
import views from "../worker/research-views.mjs";

for (const [name, worker] of Object.entries({ api, mcp, research: views, manuscripts: views })) {
  const origin = "https://" + name + ".lankaatlas.org";
  test(name + " shares only allowed discovery paths without forwarding client data", async () => {
    const seen = [];
    const mock = { PORTAL: { fetch(req) {
      seen.push(req.url);
      assert.equal(req.headers.has("cookie"), false);
      assert.equal(req.headers.has("authorization"), false);
      return new Response("portal");
    } }, ASSETS: { fetch: () => new Response("asset") } };
    for (const path of ["/.well-known/api-catalog", "/.well-known/agent-skills/index.json", "/.well-known/search?q=history"]) {
      const req = new Request(origin + path + (path.includes("?") ? "&" : "?") + "discard=1",
        { headers: { cookie: "sample", authorization: "sample" } });
      const res = await worker.fetch(req, mock);
      assert.equal(await res.text(), "portal");
      assert.equal(seen.at(-1), "https://lankaatlas.org" + path);
    }
    await worker.fetch(new Request(origin + "/.well-known/unknown"), mock);
    await worker.fetch(new Request(origin + "/.well-known/api-catalog", { method: "POST" }), mock);
    assert.equal(seen.length, 3);
  });

  if (worker === views) continue;
  test(name + " preserves default JSON and offers Markdown and a read-only sitemap", async () => {
    for (const accept of ["*/*", "text/markdown", "application/json, text/markdown;q=0.1", "text/markdown;q=0"]) {
      const res = await worker.fetch(new Request(origin, { headers: { accept } }), {});
      assert.equal(res.headers.get("vary"), "Accept");
      if (accept === "text/markdown") {
        assert.match(res.headers.get("content-type"), /^text\/markdown/);
        assert.match(await res.text(), /^# LankaAtlas/);
      } else assert.ok((await res.json()).service);
    }
    const sitemap = await worker.fetch(new Request(origin + "/sitemap.xml"), {});
    assert.match(sitemap.headers.get("content-type"), /xml/);
    assert.ok((await sitemap.text()).includes(origin + "/llms.txt"));
  });
}

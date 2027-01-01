// Only public discovery documents are shared. Never forward credentials, arbitrary paths or bodies.
const discoveryPaths = new Set([
  "/.well-known/api-catalog",
  "/.well-known/ai-catalog.json",
  "/.well-known/agent-card.json",
  "/.well-known/agent-skills/index.json",
  "/.well-known/mcp/server-card.json",
  "/.well-known/search",
  "/auth.md",
]);

export function portalDiscovery(request, env, path) {
  if (!discoveryPaths.has(path) || !["GET", "HEAD"].includes(request.method)) return null;
  const target = new URL(path, "https://lankaatlas.org");
  if (path === "/.well-known/search") {
    for (const q of new URL(request.url).searchParams.getAll("q")) target.searchParams.append("q", q);
  }
  return env.PORTAL.fetch(new Request(target, { method: request.method, redirect: "manual" }));
}

// Machine clients keep the original JSON response unless they explicitly prefer Markdown.
export function wantsMarkdown(request) {
  const weights = new Map();
  for (const range of (request.headers.get("accept") || "").toLowerCase().split(",")) {
    const [type, ...params] = range.split(";").map(s => s.trim());
    const quality = params.filter(p => /^q\s*=/.test(p));
    if (quality.length > 1) continue;
    const q = quality.length ? quality[0].split("=")[1].trim() : "1";
    if (/^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.test(q)) {
      weights.set(type, Math.max(Number(q), weights.get(type) ?? 0));
    }
  }
  const md = weights.get("text/markdown") ?? 0;
  const json = weights.get("application/json") ?? weights.get("application/*") ?? weights.get("*/*") ?? 0;
  return md > 0 && md >= json;
}

export function serviceSitemap(service, paths, headers) {
  const urls = paths.map(path => "<url><loc>https://" + service + ".lankaatlas.org" + path + "</loc></url>");
  return new Response('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.join("") + '</urlset>', {
    headers: { ...headers, "content-type": "application/xml; charset=utf-8" },
  });
}

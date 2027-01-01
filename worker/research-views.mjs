import { portalDiscovery } from "./shared-discovery.mjs";

// HTML wins implicit wildcard ties. Explicit exclusions override wildcards.
export function prefersMarkdown(accept = "") {
  const weights = new Map();
  for (const range of (accept || "").toLowerCase().split(",")) {
    const [type, ...params] = range.split(";").map(s => s.trim());
    const quality = params.filter(p => /^q\s*=/.test(p));
    if (quality.length > 1) continue;
    const q = quality.length ? quality[0].split("=")[1].trim() : "1";
    if (!/^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.test(q)) continue;
    weights.set(type, Math.max(Number(q), weights.get(type) ?? 0));
  }
  const wildcard = weights.get("text/*") ?? weights.get("*/*") ?? 0;
  const html = weights.get("text/html") ?? wildcard;
  const md = weights.get("text/markdown") ?? wildcard;
  return md > 0 && (md > html || (md === html && weights.has("text/markdown")));
}

const links = [
  '<https://lankaatlas.org/.well-known/ai-catalog.json>; rel="ai-catalog"; type="application/ai-catalog+json"',
  '<https://lankaatlas.org/.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"',
  '<https://api.lankaatlas.org/v1/openapi.json>; rel="service-desc"; type="application/json"',
  '<https://api.lankaatlas.org/llms.txt>; rel="service-doc"; type="text/plain"',
  '<https://mcp.lankaatlas.org/.well-known/mcp.json>; rel="describedby"; type="application/json"',
];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const shared = portalDiscovery(request, env, url.pathname);
    if (shared) return shared;
    if (!["GET", "HEAD"].includes(request.method) ||
        !["/", "/workspace", "/hydro", "/index.html"].includes(url.pathname)) {
      return env.ASSETS.fetch(request);
    }
    const path = url.pathname === "/index.html" ? "/" : url.pathname;
    const markdown = prefersMarkdown(request.headers.get("accept"));
    const asset = new URL(path === "/" ? "/llms.txt" : path + ".md", url);
    let res = markdown ? await env.ASSETS.fetch(new Request(asset, request)) : null;
    if (!res || res.status === 404) res = await env.ASSETS.fetch(request);
    if (![200, 304].includes(res.status)) return res;

    const headers = new Headers(res.headers);
    headers.append("Vary", "Accept");
    headers.append("Link", [`<${url.origin}${path}>; rel="canonical"`, ...links].join(", "));
    if (markdown && res.status === 200 && !headers.get("content-type")?.includes("text/html")) {
      headers.set("Content-Type", "text/markdown; charset=utf-8");
    }
    return new Response(res.body, { status: res.status, headers });
  },
};

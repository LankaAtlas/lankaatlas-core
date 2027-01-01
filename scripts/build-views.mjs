import {
  mkdirSync,
  readFileSync,
  copyFileSync,
  writeFileSync,
  rmSync,
} from "node:fs";
for (const domain of ["research", "manuscripts"]) {
  const dir = "out/" + domain;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const pages =
    domain === "research"
      ? {
          index: "ScholarGuard",
          workspace: "Evidence explorer",
          hydro: "HydroHistory",
        }
      : { index: "Witness alignment" };
  for (const [path, title] of Object.entries(pages)) {
    const name = path === "index" ? domain : path;
    const canonicalPath = path === "index" ? "/" : "/" + path;
    const canonicalUrl = "https://" + domain + ".lankaatlas.org" + canonicalPath;
    const metaDesc =
      domain === "manuscripts"
        ? "Compare synthetic textual witnesses, inspect uncertain readings, and record scholarly corrections in LankaAtlas."
        : "Search evidence-grounded Sri Lankan historical records, compare chronicle dates, map ancient waterways, and inspect ScholarGuard verification suites.";
    const nav = [
      ["workspace", "Evidence explorer"],
      ["hydro", "HydroHistory"],
      ["manuscripts", "Witness alignment"],
      ["research", "ScholarGuard"],
    ]
      .map(([id, label]) => {
        const target = id === "manuscripts" ? "manuscripts" : "research";
        return (
          "<a " +
          (id === name ? 'aria-current="page" ' : "") +
          'href="' +
          (domain === target ? "" : "https://" + target + ".lankaatlas.org") +
          "/" +
          (id === target ? "" : id) +
          '">' +
          label +
          "</a>"
        );
      })
      .join("");
    writeFileSync(
      dir + "/" + path + ".html",
      '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
        title +
        ' · LankaAtlas</title><meta name="description" content="' +
        metaDesc +
        '"><link rel="canonical" href="' +
        canonicalUrl +
        '"><meta property="og:type" content="website"><meta property="og:title" content="' +
        title +
        ' · LankaAtlas"><meta property="og:description" content="' +
        metaDesc +
        '"><meta property="og:url" content="' +
        canonicalUrl +
        '"><link rel="stylesheet" href="/style.css"></head><body><a class="skip" href="#main">Skip to content</a><header><div><a class="brand" href="https://lankaatlas.org"><svg width="36" height="36" viewBox="0 0 40 40" fill="none" stroke="#efc784" stroke-width="1.6" aria-hidden="true"><path d="M20 4Q6 17 20 32Q34 17 20 4ZM20 32Q2 31 3 12Q16 14 20 32Q24 14 37 12Q38 31 20 32ZM9 36H31"/></svg>LankaAtlas</a><nav>' +
        nav +
        '</nav></div></header><main id="main"><p class="eyebrow">LankaAtlas &nbsp; / &nbsp; Research desk</p><h1>' +
        title +
        '</h1><div id="app" aria-busy="true">Loading records…</div></main><footer>Open research · <a href="https://github.com/LankaAtlas/lankaatlas-core">Source &amp; methodology</a> · <a href="https://api.lankaatlas.org/">Public API</a> · <a href="https://mcp.lankaatlas.org/.well-known/mcp.json">MCP Discovery</a></footer><script type="module" src="/' +
        name +
        '.mjs"></script></body></html>',
    );
    const scope = {
      research: "ScholarGuard checks evidence handling against deterministic controls. Scores describe consistency, not historical truth. [Control metrics](/metrics.json)",
      workspace: "Compare catalogue records by citation and evidence type. Keep chronicles, inscriptions and canonical references separate. Dataset digests identify normalized inputs, not primary editions. [Public catalogue](/catalogue.json)",
      hydro: "Explore historical water systems and uncertain dates. Canals are schematic and markers do not establish historical locations. [Map records](/hydro.json)",
      manuscripts: "Compare synthetic witnesses and uncertain readings. This demonstration is not a critical edition. Personal corrections stay local and are absent from this representation.",
    };
    writeFileSync(
      dir + (path === "index" ? "/llms.txt" : "/" + path + ".md"),
      [
        "# " + title,
        "Canonical URL: " + canonicalUrl,
        scope[name],
        ...Object.entries(pages).filter(([p]) => p !== path).map(([p, label]) =>
          "[" + label + "](" + (p === "index" ? "/" : "/" + p) + ")"),
        "[Sources and methodology](https://github.com/LankaAtlas/lankaatlas-core/tree/main/views)",
        "[Public API](https://api.lankaatlas.org/) · [Federated MCP](https://mcp.lankaatlas.org/.well-known/mcp.json)",
      ].join("\n\n") + "\n",
    );
    copyFileSync("views/" + name + ".mjs", dir + "/" + name + ".mjs");
  }
  for (const file of [
    "style.css",
    "shared.mjs",
    ...(domain === "research"
      ? ["catalogue.json", "hydro.json", "metrics.json"]
      : []),
  ])
    copyFileSync("views/" + file, dir + "/" + file);
  if (domain === "research")
    writeFileSync(
      dir + "/library.mjs",
      readFileSync("views/library.mjs", "utf8").replace(
        "../src/epistemic.mjs",
        "./epistemic.mjs",
      ),
    );
  if (domain === "research")
    for (const file of ["urn.mjs", "epistemic.mjs"])
      copyFileSync("src/" + file, dir + "/" + file);
  writeFileSync(
    dir + "/robots.txt",
    `User-agent: *\nAllow: /\n\nSitemap: https://${domain}.lankaatlas.org/sitemap.xml\n`,
  );
  const sitemapUrls = Object.keys(pages)
    .map((p) => `  <url><loc>https://${domain}.lankaatlas.org${p === "index" ? "/" : "/" + p}</loc><changefreq>weekly</changefreq></url>`)
    .join("\n");
  writeFileSync(
    dir + "/sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls}\n</urlset>\n`,
  );
  writeFileSync(
    dir + "/_headers",
    `/*
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  Content-Security-Policy: default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
`,
  );
}

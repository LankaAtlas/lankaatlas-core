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
      '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
        title +
        ' · LankaAtlas</title><link rel="stylesheet" href="/style.css"><body><a class="skip" href="#main">Skip to content</a><header><div><a class="brand" href="https://lankaatlas.org"><svg width="36" height="36" viewBox="0 0 40 40" fill="none" stroke="#efc784" stroke-width="1.6" aria-hidden="true"><path d="M20 4Q6 17 20 32Q34 17 20 4ZM20 32Q2 31 3 12Q16 14 20 32Q24 14 37 12Q38 31 20 32ZM9 36H31"/></svg>LankaAtlas</a><nav>' +
        nav +
        '</nav></div></header><main id="main"><p class="eyebrow">LankaAtlas &nbsp; / &nbsp; Research desk</p><h1>' +
        title +
        '</h1><div id="app" aria-busy="true">Loading records…</div></main><footer>Open research · <a href="https://github.com/LankaAtlas/lankaatlas-core">Source &amp; methodology</a> · <a href="https://api.lankaatlas.org/">Public API</a></footer><script type="module" src="/' +
        name +
        '.mjs"></script></body></html>',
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
    dir + "/_headers",
    `/*
  Content-Security-Policy: default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
`,
  );
}

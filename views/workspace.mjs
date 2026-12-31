import { $, esc, link, local, load, show } from "./shared.mjs";
import { fold, conflicts, trail } from "./library.mjs";
const { rows, sources } = await load("catalogue");
const byId = new Map(rows.map((r) => [r.urn, r]));
const book = local("lanka-pins-v1", (id) => byId.has(id)),
  pins = book.value;
const kinds = {
  Concept: "Concepts",
  Tipitaka: "Tipiṭaka",
  Jataka: "Jātakas",
  Site: "Sites",
  Inscription: "Inscriptions",
  Reign: "Reigns",
};
const layers = {
  Canon: "Early canon",
  Chronicle: "Chronicle & commentary",
  Epigraphy: "Epigraphy & archaeology",
  Modern: "Modern scholarship",
  Translation: "Translation",
  Tradition: "Ritual & folklore",
  Other: "Other & mixed references",
};
for (const r of rows)
  r.search = fold(
    [r.urn, r.title, ...r.aliases, ...r.refs.map((x) => x.label)].join(" "),
  );
let current =
    byId.get(location.hash.slice(1)) || byId.get("lanka:reign/dhatusena"),
  limit = 24;
show(`<p class="lead">Search ${rows.length.toLocaleString()} records by name, locator or URN. Compare source layers and save citation trails on this device.</p>
<div class="bar"><input type="search" aria-label="Search records" placeholder="Search Pāli, Sinhala, Tamil or English"><select aria-label="Collection"><option value="">All collections</option>${Object.entries(
  kinds,
)
  .map(([k, v]) => '<option value="' + k + '">' + v + "</option>")
  .join("")}</select><button id="book" class="primary"></button></div>
<div class="bar"><span class="muted">Try</span>${["Dhātusena", "නිවන්", "அம்பகமுவ", "iti4", "Minneriya"].map((q) => '<button data-query="' + q + '">' + q + "</button>").join("")}</div>
<div id="desk" class="split"><aside><p class="eyebrow" id="count" role="status"></p><div class="results"></div></aside><div id="detail" tabindex="-1"></div></div><section id="notes" hidden></section>`);
const q = $("input"),
  kind = $("select");
function record(r) {
  const conflict = conflicts(r).length;
  const links = (r.links || []).map((id) => byId.get(id)).filter(Boolean);
  return `<article><div class="bar between"><small>${kinds[r.kind]}</small><button data-pin="${r.urn}" aria-pressed="${pins.includes(r.urn)}">${pins.includes(r.urn) ? "Unpin" : "＋ Pin record"}</button></div>
 <h2>${esc(r.title)}</h2><p>${esc([...new Set(r.aliases)].slice(0, 5).join(" · "))}</p><code>${r.urn}</code>
 ${conflict ? '<div class="alert"><strong>EDEL · Conflicting reign dates</strong><br>' + r.ranges.map(([k, v]) => (k === "graph" ? "Graph " : "Atlas ") + esc(v)).join(" &nbsp; / &nbsp; ") + "</div>" : '<p class="muted">' + (r.ranges?.length > 1 ? "EDEL · Indexed reign dates agree." : "EDEL · No paired date claims to compare.") + "</p>"}
 <div class="layers">${Object.entries(layers)
   .map(([key, title], i) => {
     const refs = r.refs.filter((x) => x.layer === key);
     return i > 3 && !refs.length
       ? ""
       : '<div class="layer"><h3>' +
           title +
           "</h3>" +
           (refs.length
             ? refs.map((x) => link(x.url, x.label)).join("")
             : '<span class="muted">No linked evidence</span>') +
           "</div>";
   })
   .join("")}</div>
 ${
   links.length
     ? "<details open><summary>Related records (" +
       links.length +
       ")</summary>" +
       links
         .slice(0, 12)
         .map(
           (x) =>
             '<button class="linkbtn" data-id="' +
             x.urn +
             '">' +
             esc(x.title) +
             "</button>",
         )
         .join("") +
       (links.length > 12 ? " First 12 shown." : "") +
       "</details>"
     : ""
 }
 <details><summary>Source files &amp; checksums</summary>${[...new Set([r.source, ...r.refs.map((x) => x.source)])].map((k) => link(sources[k].url, k) + "<p><code>SHA-256 " + sources[k].sha256 + "</code></p>").join("")}${r.atlasDigest ? "<code>Upstream atlas file SHA-256 " + r.atlasDigest + "</code>" : ""}</details>
 <p class="muted">Layers describe catalogue references. Missing links reflect coverage. Dates are scholarly estimates. Passage links are sampled locators.</p></article>`;
}
function render() {
  $("#book").textContent = $("#notes").hidden
    ? "Notebook · " + pins.length
    : "Back to search";
  if (!$("#notes").hidden) {
    $("#notes").innerHTML =
      '<p class="lead">Pinned in this browser. Export all citations in pin order.</p><div class="bar">' +
      (pins.length
        ? ["Markdown", "BibTeX", "CSL-JSON"]
            .map(
              (x, i) =>
                '<button data-export="' +
                ["md", "bib", "json"][i] +
                '">' +
                x +
                "</button>",
            )
            .join("")
        : "Pin records to compare them here.") +
      '</div><div class="compare">' +
      pins.map((id) => record(byId.get(id))).join("") +
      "</div>";
    return;
  }
  const terms = fold(q.value.trim()).split(/\s+/);
  const matches = rows.filter(
    (r) =>
      (!kind.value || kind.value === r.kind) &&
      terms.every((t) => r.search.includes(t)),
  );
  if (!matches.includes(current)) current = matches[0];
  $("#count").textContent = matches.length + " results";
  $(".results").innerHTML =
    matches
      .slice(0, limit)
      .map(
        (r) =>
          '<button class="hit" data-id="' +
          r.urn +
          '" aria-pressed="' +
          (current === r) +
          '"><small>' +
          kinds[r.kind] +
          (conflicts(r).length ? " · Date conflict" : "") +
          "</small>" +
          esc(r.title) +
          "</button>",
      )
      .join("") +
    (matches.length > limit ? '<button id="more">Show more</button>' : "");
  $("#detail").innerHTML = current
    ? record(current)
    : "<article>No matches. Try another spelling or collection.</article>";
}
function search() {
  limit = 24;
  current = null;
  $("#notes").hidden = true;
  $("#desk").hidden = false;
  $(".results").scrollTop = 0;
  render();
}
q.oninput = kind.onchange = search;
$("#app").onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.query) {
    q.value = d.query;
    kind.value = "";
    search();
    return;
  }
  if (b.id === "book") {
    $("#notes").hidden = !$("#notes").hidden;
    $("#desk").hidden = !$("#notes").hidden;
  }
  if (b.id === "more") limit += 24;
  if (d.id) {
    current = byId.get(d.id);
    if (!b.classList.contains("hit")) {
      q.value = current.urn;
      kind.value = "";
      $("#notes").hidden = true;
      $("#desk").hidden = false;
    }
    history.replaceState(null, "", "#" + current.urn);
  }
  if (d.pin) {
    const i = pins.indexOf(d.pin);
    if (i < 0) pins.push(d.pin);
    else pins.splice(i, 1);
    book.save();
  }
  if (d.export) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          trail(
            pins.map((id) => byId.get(id)),
            sources,
            d.export,
          ),
        ],
        { type: "text/plain;charset=utf-8" },
      ),
    );
    a.download = "lankaatlas." + d.export;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    return;
  }
  render();
  if (d.id) $("#detail").focus();
  if (d.pin)
    ($("#notes").hidden ? $("#detail") : $("#notes"))
      .querySelector('[data-pin="' + d.pin + '"]')
      ?.focus({ preventScroll: true });
  if (b.id === "more") $(".results").children[limit - 24]?.focus();
};
render();

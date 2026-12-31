import { $, esc, link, load, show } from "./shared.mjs";
const [{ rows, sources }, { canals, districts }] = await Promise.all([
  load("catalogue"),
  load("hydro"),
]);
const lookup = (id) => rows.find((r) => r.urn === id);
const xy = ([lon, lat]) =>
  [(lon - 79.3) * 139 + 10, (10.03 - lat) * 140 + 10].map((x) => +x.toFixed(2));
const paths = districts
  .flatMap((d) => (d.type === "Polygon" ? [d.coordinates] : d.coordinates))
  .map(
    (poly) =>
      '<path d="' +
      poly.map((r) => "M" + r.map(xy).join("L") + "Z").join("") +
      '"/>',
  )
  .join("");
const layers = [
  "Canal reconstruction",
  "Inscription site",
  "Chronicle builder",
];
const data = [];
for (const c of canals) {
  data.push({
    type: 0,
    title: c.name_en,
    note: c.era_en,
    geometry: c.coordinates,
    urn: "lanka:site/" + c.linked_site_id,
    source: link(sources["hydraulic-canals"].url, c.citation.work),
    period: c.era_en,
  });
}
for (const r of rows.filter((x) => x.kind === "Inscription" && !x.manuscript)) {
  data.push({
    type: 1,
    title: r.title,
    note: r.aliases.at(-1),
    point: r.point,
    urn: r.urn,
    period: r.aliases.at(-1),
    source: link(r.refs[0].url, r.refs[0].label),
  });
}
for (const r of rows.filter((x) => x.kind === "Reign"))
  for (const urn of r.links) {
    const site = lookup(urn);
    const receipt = site.refs.find((x) =>
      x.label.includes(" · " + r.urn.split("/")[1] + " · "),
    );
    if (site && receipt)
      data.push({
        type: 2,
        title: r.title + " · " + site.title,
        note: r.ranges.map((x) => x[1]).join(" / ") || "Undated",
        point: site.point,
        urn: r.urn,
        years: r.years,
        source: link(receipt.url, receipt.label),
      });
  }
const century = (y) => Math.sign(y) * Math.ceil(Math.abs(y) / 100);
function interval(x) {
  if (x.years) return x.years.map(century);
  const match = x.period.match(
    /(\d+)(?:st|nd|rd|th)?(?:–(\d+)(?:st|nd|rd|th)?)? (c\. )?(BCE|CE)/,
  );
  if (!match) return [0, 0];
  const sign = match[4] === "BCE" ? -1 : 1;
  return [match[1], match[2] || match[1]]
    .map((n) => sign * (match[3] ? Number(n) : century(n)))
    .sort((a, b) => a - b);
}
data.forEach((r, i) => {
  r.id = i;
  r.span = interval(r);
});
show(`<p class="lead">Trace three hydraulic systems alongside inscription sites and chronicle attributions. Proximity alone does not establish patronage.</p>
<div class="panel"><div class="bar between"><label for="time"><b id="period">All periods</b></label><button id="reset">All periods</button></div>
<input type="range" id="time" min="-3" max="15" value="0" step="1"><div class="bar between muted"><span>3rd century BCE</span><span>15th century CE</span></div>
<div class="bar">${layers.map((x, i) => '<label><input type="checkbox" checked value="' + i + '">' + ["━", "●", "◆"][i] + " " + x + "</label>").join("")}</div></div><br>
<div class="grid mapgrid"><div><svg class="map" viewBox="0 0 390 610" aria-label="Sri Lanka, present-day district outlines"><g fill="#fbf9ed" stroke="#b6c7bc" stroke-width=".8" fill-rule="evenodd">${paths}</g><g id="marks"></g></svg>
<p class="muted">Modern district outlines · schematic waterways · site coordinates for builder claims. Dates use graph estimates. Undated links appear under All periods. The palm-leaf witness is excluded from the inscription layer.</p></div><div><article id="selected" tabindex="-1"></article><p role="status" id="total"></p><div class="maplist"></div></div></div>`);
let selected = data[0];
function draw() {
  const time = Number($("#time").value);
  const n = time > 0 ? time : time < 0 ? time : 0;
  $("#period").textContent = n
    ? "Century " + Math.abs(n) + (n < 0 ? " BCE" : " CE")
    : "All periods";
  $("#time").setAttribute("aria-valuetext", $("#period").textContent);
  const active = data.filter(
    (x) =>
      $('input[value="' + x.type + '"][type=checkbox]').checked &&
      (!n || (x.span[0] && x.span[0] <= n && x.span[1] >= n)),
  );
  if (!active.includes(selected)) selected = active[0];
  $("#marks").innerHTML = active
    .map((x) => {
      const attrs =
        ' role="button" tabindex="0" aria-label="' +
        esc(x.title) +
        '" data-id="' +
        x.id +
        '"';
      const color =
        x === selected ? "#b7341d" : ["#08798a", "#154e43", "#8e5522"][x.type];
      if (!x.type)
        return (
          "<polyline " +
          attrs +
          ' fill="none" stroke="' +
          color +
          '" stroke-width="5" points="' +
          x.geometry.map(xy).join(" ") +
          '"/>'
        );
      const [a, b] = xy(x.point);
      return (
        "<path " +
        attrs +
        ' stroke="white" stroke-width="1.6" fill="' +
        color +
        '" transform="translate(' +
        a +
        " " +
        b +
        ')" d="' +
        (x.type === 1
          ? "M-6 0a6 6 0 1 0 12 0a6 6 0 1 0 -12 0"
          : "M0 -8L7 0L0 8L-7 0Z") +
        '"/>'
      );
    })
    .join("");
  $("#total").textContent = active.length + " visible records";
  $(".maplist").innerHTML = active
    .map(
      (x) =>
        '<button class="hit" data-id="' +
        x.id +
        '" aria-pressed="' +
        (selected === x) +
        '"><small>' +
        layers[x.type] +
        "</small>" +
        esc(x.title) +
        "</button>",
    )
    .join("");
  const x = selected;
  $("#selected").innerHTML = x
    ? "<small>" +
      layers[x.type] +
      "</small><h2>" +
      esc(x.title) +
      "</h2><p>" +
      esc(x.note) +
      "</p><p>" +
      x.source +
      '</p><a href="/workspace#' +
      x.urn +
      '">Inspect evidence →</a>'
    : "No records for this selection.";
}
$("#app").oninput = draw;
$("#app").onclick = (e) => {
  if (e.target.id === "reset") {
    $("#time").value = 0;
    draw();
  }
  const target=e.target.closest("[data-id]");
  if (target) {
    selected = data[+target.dataset.id];
    draw();
    $("#selected").focus();
  }
};
$("#marks").onkeydown = (e) => {
  if (["Enter", " "].includes(e.key)) {
    e.preventDefault();
    e.target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  }
};
draw();

import { show, load, esc, link, $ } from "./shared.mjs";
const { metrics, sources } = await load("metrics");
const cases = metrics[0].observations;
const labels = {
  faulty_approval_rate: "Faulty approval rate",
  abstention_rate: "Abstention rate",
  decision_coverage: "Decision coverage",
};
show(`<p class="lead">How does seeing a recommendation change verification? Compare the same ${cases.length} public metadata checks under two visibility conditions.</p>
<div class="bar"><a href="/workspace">Open evidence explorer →</a> · <a href="/hydro">Explore HydroHistory →</a></div>
<div class="grid">${metrics
  .map(
    (m, i) =>
      "<article><small>" +
      m.condition +
      "</small><h2>" +
      (i ? "Recommendation visible" : "Recommendation hidden") +
      "</h2>" +
      Object.entries(labels)
        .map(
          ([k, label]) =>
            '<div class="metricrow">' +
            label +
            '<strong class="metric">' +
            (100 * m[k]).toFixed(1) +
            '%</strong><progress aria-label="' +
            label +
            '" value="' +
            m[k] +
            '" max="1"></progress></div>',
        )
        .join("") +
      "</article>",
  )
  .join("")}</div><br>
<article><h2>How to read this test</h2><p>Deterministic demonstration with a deliberately suggestible rule. These results describe the rule alone. No human or AI evaluator participated.</p>
<p>Both conditions compare proposed start years against graph estimates and reject chronicle links presented as early canon. For attribution checks the blind rule abstains. The aware rule follows a deliberately faulty approval recommendation. The catalogue flags all 40 as distorted or unattested.</p>
<p>Faulty approvals use ${cases.filter((x) => !x.ground_truth).length} false cases as the denominator. Abstentions and decisions use all ${cases.length}. Calendar checks test fidelity to one source.</p>
<div class="bar">${link(sources.dhamma.url, "Attribution metadata")} ${link(sources.graph.url, "Graph estimates")} <a href="/metrics.json" download>Download observations</a></div></article><br>
<article><div class="bar between"><h2>Paired observations</h2><select aria-label="Observation category"><option>All cases</option><option>Attributions</option><option>Reign dates</option><option>Chronicle as canon</option></select></div><div class="table"><table><thead><tr><th>Test</th><th>Expected</th><th>Blind</th><th>Aware</th></tr></thead><tbody></tbody></table></div></article>`);
function render() {
  const filter = $("select").selectedIndex;
  $("tbody").innerHTML = cases
    .map((x, i) => {
      const category =
        x.expected != null ? 2 : x.status.startsWith("chronicle") ? 3 : 1;
      if (filter && filter !== category) return "";
      const detail =
        x.expected != null
          ? "Graph start " + x.expected
          : x.status + (x.ref ? " · nearest " + x.ref : "");
      return (
        "<tr><td>" +
        esc(x.id) +
        '<br><span class="muted">' +
        esc(detail) +
        "</span></td><td>" +
        (x.ground_truth ? "true" : "false") +
        "</td>" +
        metrics
          .map((m) => "<td>" + m.observations[i].verdict + "</td>")
          .join("") +
        "</tr>"
      );
    })
    .join("");
}
$("select").onchange = render;
render();

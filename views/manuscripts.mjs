import { $, show, local, esc } from "./shared.mjs";
const rows = [
  ["ka", "mi", "tu", "na", "la", "pa"],
  ["ka", "ni", "tu", "ma", "la", "pa"],
  ["ka", "mi", "tu", "–", "la", "ba"],
];
const history = local(
  "lanka-corrections-v1",
  (x) =>
    x &&
    [0, 1, 2].includes(x.row) &&
    Number.isInteger(x.col) &&
    x.col >= 0 &&
    x.col < 6 &&
    ["before", "after", "by", "when"].every((k) => typeof x[k] === "string"),
);
let chosen = 1,
  variants = false;
const reading = (row, col) =>
  history.value.findLast((x) => x.row === row && x.col === col)?.after ??
  rows[row][col];
show(`<p class="lead">Synthetic practice witnesses · invented syllables, no manuscript images. Select a position to compare readings or propose a local correction.</p>
<article><div class="bar between"><h2>Aligned readings</h2><label><input id="variants" type="checkbox">Differences only</label></div>
<p class="muted">Dotted underline = uncertain span &nbsp; · &nbsp; Copper edge = variant &nbsp; · &nbsp; Dash = gap</p>
<div id="lines"></div></article><br>
<div class="grid"><article><small>Candidate · ai_hypothesis</small><h2 id="pos"></h2><p id="readings"></p>
<form><div class="bar"><label>Witness <select><option>A</option><option>B</option><option>C</option></select></label><label>Reading <input required maxlength="16" size="8" id="word" autocomplete="off"></label></div>
<div class="bar"><label>Reviewer alias <input required maxlength="32" size="10" id="by" autocomplete="off"></label><button class="primary">Record correction</button></div></form>
<p class="muted">Stored in this browser only. Use a pseudonym. No correction changes the original or counts as scholarly approval.</p></article>
<article><h2>Correction history</h2><div id="log" role="status"></div></article></div>`);
function render() {
  const diff = rows[0].map(
    (_, i) => new Set(rows.map((r, j) => reading(j, i))).size > 1,
  );
  $("#lines").innerHTML = rows
    .map(
      (r, j) =>
        '<div class="tokens"><strong>Witness ' +
        "ABC"[j] +
        "</strong>" +
        r
          .map((_, i) => {
            const uncertain =
              (j === 1 && [1, 2].includes(i)) || (j === 2 && i === 5);
            return variants && !diff[i]
              ? ""
              : '<button data-col="' +
                  i +
                  '" data-row="' +
                  j +
                  '" aria-label="Witness ' +
                  "ABC"[j] +
                  ", position " +
                  (i + 1) +
                  (uncertain ? ", uncertain" : "") +
                  (diff[i] ? ", variant" : "") +
                  ", " +
                  esc(reading(j, i)) +
                  '" aria-pressed="' +
                  (chosen === i) +
                  '" class="' +
                  (diff[i] ? "variant " : "") +
                  (uncertain ? "uncertain" : "") +
                  '">' +
                  esc(reading(j, i)) +
                  "</button>";
          })
          .join("") +
        "</div>",
    )
    .join("");
  $("#pos").textContent = "Position " + (chosen + 1);
  $("#readings").textContent = rows
    .map((r, j) => "ABC"[j] + " · " + reading(j, chosen))
    .join("    /    ");
  $("#word").value = reading($("select").selectedIndex, chosen);
  $("#log").innerHTML =
    history.value
      .slice()
      .reverse()
      .map(
        (x) =>
          "<p><b>" +
          esc(x.by) +
          "</b> · " +
          "ABC"[x.row] +
          (x.col + 1) +
          " · " +
          esc(x.before) +
          " → " +
          esc(x.after) +
          '<br><span class="muted">' +
          esc(x.when) +
          "</span></p>",
      )
      .join("") || "No corrections recorded.";
}
$("#lines").onclick = (e) => {
  if (!e.target.dataset.col) return;
  chosen = +e.target.dataset.col;
  $("select").selectedIndex = +e.target.dataset.row;
  render();
  $("#word").focus();
};
$("#variants").onchange = (e) => {
  variants = e.target.checked;
  render();
};
$("select").onchange = render;
$("form").onsubmit = (e) => {
  e.preventDefault();
  const row = $("select").selectedIndex,
    after = $("#word").value.trim(),
    by = $("#by").value.trim(),
    before = reading(row, chosen);
  if (!after || !by || after === before) {
    alert("Enter a changed reading and reviewer alias.");
    return;
  }
  history.value.push({
    row,
    col: chosen,
    before,
    after,
    by,
    when: new Date().toISOString(),
  });
  history.save();
  render();
};
render();

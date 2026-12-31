import { detectEpistemicConflict } from "../src/epistemic.mjs";
export const fold = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export const conflicts = (r) =>
  detectEpistemicConflict(
    (r.ranges || []).map(([key, value]) => ({
      subject_urn: r.urn,
      predicate: "regnal_interval",
      object_value: value,
      claim_id: key,
      epistemic_tier: "modern_scholarship",
    })),
  );
export function trail(rows, sources, format) {
  const entries = rows.flatMap((r) =>
    (r.refs.length
      ? r.refs
      : [
          {
            layer: "Catalogue",
            label: r.kind,
            source: r.source,
            url: sources[r.source].url,
          },
        ]
    ).map((ref, i) => ({
      id: r.urn.replace(/[^a-zA-Z0-9]/g, "_") + "_" + i,
      type: "webpage",
      title: r.title + " · " + ref.label,
      URL: ref.url,
      note:
        r.urn +
        " | " +
        ref.layer +
        " | " +
        sources[ref.source].url +
        " | SHA-256 " +
        sources[ref.source].sha256 +
        (r.atlasDigest ? " | Upstream atlas file SHA-256 " + r.atlasDigest : ""),
    })),
  );
  if (format === "json") return JSON.stringify(entries, null, 2);
  const bib = (s) => s.replace(/[{}%&#_$]/g, (c) => "\\" + c);
  if (format === "bib")
    return entries
      .map(
        (e) =>
          "@misc{" +
          e.id +
          ",\n  title = {" +
          bib(e.title) +
          "},\n  url = {" +
          e.URL +
          "},\n  note = {" +
          bib(e.note) +
          "}\n}",
      )
      .join("\n\n");
  return (
    "# LankaAtlas notebook\n\n" +
    entries
      .map(
        (e) =>
          "- [" +
          e.title.replace(/[\[\]]/g, "") +
          "](<" +
          e.URL +
          ">)\n  " +
          e.note,
      )
      .join("\n")
  );
}

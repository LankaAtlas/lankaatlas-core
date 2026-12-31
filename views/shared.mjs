export const $ = (s) => document.querySelector(s);
export const esc = (x) =>
  String(x ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export const link = (url, text) =>
  '<a target="_blank" rel="noopener noreferrer" href="' +
  esc(url) +
  '">' +
  esc(text) +
  " ↗</a>";
export function show(html) {
  $("#app").innerHTML = html;
  $("#app").removeAttribute("aria-busy");
}
export async function load(name) {
  try {
    const response = await fetch("/" + name + ".json");
    if (!response.ok) throw Error(response.status);
    return await response.json();
  } catch (e) {
    show('<p role="alert">Records unavailable. Reload to try again.</p>');
    throw e;
  }
}
export function local(key, valid) {
  let value = [];
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved)) value = saved.filter(valid);
  } catch {}
  return {
    value,
    save() {
      try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch {
        alert("Browser storage unavailable. Changes last only on this page.");
        return false;
      }
    },
  };
}

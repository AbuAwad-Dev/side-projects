import fs from "node:fs";
const text = (s) =>
  s
    ?.replace(/&#039;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim() || "";
function parse(lang) {
  return fs
    .readFileSync(".work/" + lang + "-store-locator.html", "utf8")
    .split('<div class="card" data-loc="')
    .slice(1)
    .map((row) => {
      let name = text(row.match(/<h4>(.*?)<\/h4>/s)?.[1]),
        address = text(row.match(/<\/h4>\s*<p>(.*?)<\/p>/s)?.[1]);
      let url = text(
        row.match(/href="([^"]+)">Show on Google/)?.[1],
      ).replaceAll(" ", "");
      if (address.includes("http") || address.includes("Retrieving"))
        address = "";
      if (name.includes("Retrieving")) name = "";
      if (
        !/^https:\/\/(maps\.google\.com\/maps\?q=|goo\.gl\/maps\/|maps\.app\.goo\.gl\/)/.test(
          url,
        )
      )
        url = "";
      if (url.includes("GF2R+J43"))
        url = "https://maps.google.com/maps?q=GF2R%2BJ43%20Taif";
      return { url, name, address };
    });
}
const en = parse("en"),
  ar = parse("ar"),
  branches = new Map();
for (let [i, a] of ar.entries()) {
  const b = en[i];
  const name = a.name || b.name || a.address || b.address;
  if (!name) continue;
  const url =
    a.url ||
    b.url ||
    "https://maps.google.com/maps?q=" +
      encodeURIComponent("بارنز " + name + " " + a.address);
  const key = url.replace(/\?.*$/, (v) =>
    url.includes("app.goo.gl") ? "" : v,
  );
  if (branches.has(key)) continue;
  branches.set(key, {
    url,
    ar: [name, a.address],
    en: [b.name || name, b.address || a.address],
  });
}
console.log(branches.size);
fs.writeFileSync("app/locations.json", JSON.stringify([...branches.values()]));

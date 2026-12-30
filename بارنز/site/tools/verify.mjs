import fs from "node:fs";
import assert from "node:assert/strict";
import sharp from "sharp";
const items = JSON.parse(fs.readFileSync("app/products.json"));
const branches = JSON.parse(fs.readFileSync("app/locations.json"));
const routes = [
  "",
  "menu/",
  "story/",
  "branches/",
  ...items.map((i) => "menu/" + i.id + "/"),
];
const urls = new Set();
const base = process.env.SITE || "http://127.0.0.1:3497";
for (const r of routes) {
  const res = await fetch(base + "/" + r);
  assert(res.ok, res.url);
  const html = await res.text();
  if (r.split("/")[1]) assert(html.includes('class="buy"'));
  for (const [, url] of html.matchAll(/(?:href|src)="([^"]+)"/g))
    urls.add(url.replaceAll("&amp;", "&"));
}
for (let i of items) {
  const { width, height } = await sharp(
    "out/products/" + i.id + ".webp",
  ).metadata();
  assert(width > 0 && height > 0);
}
for (let b of branches) {
  const url = new URL(b.url);
  assert(
    ["maps.google.com", "goo.gl", "maps.app.goo.gl"].includes(url.hostname),
  );
  assert(b.ar[0] && b.en[0]);
}
for (let u of urls) {
  if (!u.startsWith("/")) continue;
  const res = await fetch(new URL(u, base), { method: "HEAD" });
  assert(res.ok, res.url);
}
console.log(
  "PASS",
  routes.length,
  "routes,",
  items.length,
  "catalog photos,",
  urls.size,
  "distinct URLs checked for local responses,",
  branches.length,
  "map URL formats",
);

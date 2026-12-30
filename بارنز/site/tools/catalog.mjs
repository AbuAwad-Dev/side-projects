import fs from "node:fs";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import sharp from "sharp";
const read = (p) => fs.readFileSync(".work/" + p, "utf8");
const get = async (url, p) => {
  if (!fs.existsSync(".work/" + p))
    await promisify(execFile)("curl.exe", [
      "--retry",
      "2",
      "-fsSL",
      "--max-time",
      "25",
      url,
      "-o",
      ".work/" + p,
    ]);
};
const strip = (s) =>
  s
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .replaceAll("&amp;", "&")
    .trim();
const catalog = [],
  branches = [];
for (let l of ["ar", "en"]) {
  const s = read(l + "-our-menu.html");
  s.split(/<li[^>]+data-category-id="/)
    .slice(1)
    .forEach((a, cat) => {
      for (let [, id, title] of a.matchAll(
        /productLink" data-id="(\d+)">([^<]+)/g,
      )) {
        let item = catalog.find((m) => m.id == id);
        if (!item) {
          item = { id, cat };
          catalog.push(item);
        }
        item[l] = strip(title);
      }
    });
  const t = read(l + "-store-locator.html");
  const cities = Object.fromEntries(
    [...t.matchAll(/<option value="(\d+)"[^>]*>([^<]+)/g)].map(
      ([, key, name]) => [key, strip(name)],
    ),
  );
  for (let [i, block] of t
    .split('<div class="card" data-loc="')
    .slice(1)
    .entries()) {
    let coords = block
      .match(/maps\.google\.com\/maps\?q=([^"]+)/)?.[1]
      .replaceAll(" ", "");
    if (!coords) continue;
    let b = (branches[i] ??= { coords });
    if (b.coords !== coords) throw Error(coords);
    b[l] = [
      cities[block.split('"')[0]] || "",
      strip(block.match(/<h4>(.*?)<\/h4>/s)?.[1] ?? ""),
      strip(block.match(/<\/h4>\s*<p>(.*?)<\/p>/s)?.[1] ?? ""),
    ];
  }
}
console.log(catalog.length, branches.length, branches[0]);
fs.writeFileSync(
  ".work/raw-locations.json",
  JSON.stringify(branches.filter((b) => b && b.en && b.ar)),
);
await sharp("../Barns-Clock-v2/images/Logo_green.png")
  .resize(1650)
  .trim()
  .resize(960)
  .png()
  .toFile("public/logo.png");
fs.mkdirSync("public/products", { recursive: true });
let q = catalog.slice();
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (q.length) {
      let item = q.shift(),
        { id } = item;
      try {
        await get(
          "https://barns.com.sa/ar/product/product-details?product_id=" + id,
          id + ".json",
        );
        let h = JSON.parse(read(id + ".json")).html;
        item.desc = strip(
          h.match(/products-features[^>]+>(.*?)<\/div>/s)?.[1] ?? "",
        );
        item.source = h.match(/<img src="([^"]+\/product\/[^"]+)"/)?.[1];
        if (!item.source) throw Error("missing");
        await get(item.source, id + ".jpg");
        await sharp(".work/" + id + ".jpg")
          .rotate()
          .resize(800, 800, { fit: "inside", withoutEnlargement: true })
          .webp({ quality: 88 })
          .toFile("public/products/" + id + ".webp");
      } catch (e) {
        console.log("error", id, e.message.slice(0, 95));
      }
    }
  }),
);
fs.writeFileSync(".work/raw-catalog.json", JSON.stringify(catalog, null, 2));

import data from "./products.json";
export type Lang = "ar" | "en";
export type Product = (typeof data)[number];
export type Line = { id: string; choice: number; count: number };
export const products = data;
export const categories = [
  ["القهوة الساخنة", "Hot coffee"],
  ["القهوة الباردة", "Cold coffee"],
  ["الشاي", "Tea"],
  ["المخبوزات والحلا", "Bakery & sweets"],
];
export function product(id: string) {
  return products.find((i) => i.id === id)!;
}
const references = [
  "https://barnsmenu.com/",
  "https://menu.saudiarestaurants.com/barns/",
  "https://www.ksarestaurantmenus.com/2026/02/barns-menu-ksa.html",
];
const guide: Record<string, number[]> = {
  118: [10, 13],
  251: [8, 9],
  63: [12, 14],
  119: [10],
  120: [10],
  65: [16, 19],
  121: [10],
  66: [12, 14],
  122: [12],
  67: [14, 16],
  68: [14, 18],
  113: [10],
  116: [12],
  117: [11],
  115: [16],
  366: [15, 17],
  365: [13],
  252: [14, 18],
  58: [13, 15, 17],
  61: [12, 15, 18],
  123: [15, 18],
  126: [13, 15, 17],
  257: [13, 15],
  367: [10, 12],
  368: [17, 19],
  369: [18, 20],
  372: [17, 19],
  373: [18, 20],
  374: [16, 19],
  376: [15, 17],
  377: [15],
  398: [13, 16],
  399: [17],
  400: [16, 19],
  127: [12],
  130: [7],
  134: [7],
  69: [8],
  70: [8],
  247: [9],
  364: [9],
  378: [12],
  379: [12],
  381: [8],
  383: [6],
  385: [9],
  387: [19],
  388: [17],
  108: [7],
  393: [15],
  394: [12],
  406: [10],
  409: [7],
};
const saudi: Record<string, number[]> = {
  253: [36, 49],
  255: [18, 20],
  401: [16, 19, 22],
  402: [16, 19, 22],
  363: [9],
  72: [12],
};
const ksa: Record<string, number[]> = {
  110: [8],
  112: [8],
  386: [9],
  389: [17],
  390: [17],
  395: [29],
  397: [23],
};
export const price = (id: string): number[] =>
  guide[id] || saudi[id] || ksa[id] || [];
export const source = (id: string) =>
  references[guide[id] ? 0 : saudi[id] ? 1 : 2];
export function choice(id: string, k: number, en: boolean) {
  if (id === "253")
    return (
      en
        ? ["Daily brew · 1 L", "Saudi coffee · 1 L"]
        : ["قهوة اليوم · ١ لتر", "قهوة سعودية · ١ لتر"]
    )[k];
  let n = price(id).length;
  if (n < 2) return "";
  return (en ? ["Small", "Medium", "Large"] : ["صغير", "وسط", "كبير"])[
    k + 3 - n
  ];
}
export function searchKey(s: string) {
  return s
    .toLowerCase()
    .replace(/[آأإا]/g, "ا")
    .replace(/[ىئ]/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[\s\u064b-\u065fـ-]/g, "");
}
export function label(minutes: number) {
  const m = Math.round(minutes);
  return (
    String(Math.floor(m / 60) % 12 || 12).padStart(2, "0") +
    ":" +
    String(m % 60).padStart(2, "0")
  );
}

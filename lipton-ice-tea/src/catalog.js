import flavors from "./flavors.json" with { type: "json" };
export { flavors };
export const markets = {
  sa: "السعودية",
  gb: "بريطانيا",
  us: "الولايات المتحدة",
  fr: "فرنسا",
  de: "ألمانيا",
  tr: "تركيا",
  nl: "هولندا",
  pt: "البرتغال",
};
export const categories = {
  all: "الكل",
  sa: "السعودية",
  original: "الأصلية",
  international: "العالمية",
  zero: "بدون سكر",
  diet: "دايت",
  green: "شاي أخضر",
  white: "شاي أبيض",
  sparkling: "فوّار",
  lemonade: "ليمونادة",
  special: "إصدارات خاصة",
  kombucha: "كومبوتشا",
};
export function filterBy(key) {
  return flavors.filter((f) => {
    if (key === "all") return true;
    if (key === "international") return f.market !== "sa";
    if (key === "sa") return f.market === "sa";
    if (key === "original") return !f.groups.length;
    return f.groups.includes(key);
  });
}
export const moods = {
  "صيفي واستوائي": [7, 6, 36],
  "منعش وحامض": [1, 18, 37],
  "حلو وفاكهي": [0, 4, 34],
  "بارد وهادي": [3, 44, 32],
  "توتي وجريء": [2, 5, 46],
};
export const finishes = ["على طبيعته", "بدون سكر", "أبيه فوّار"];
export function recommend(mood, finish) {
  return flavors[moods[mood][finish]];
}
export const wrap = (i, length = flavors.length) =>
  ((i % length) + length) % length;
export const clamp = (n) => Math.max(0, Math.min(1, n));
export function ease(start, end, value) {
  const n = clamp((value - start) / (end - start));
  return n * n * (3 - 2 * n);
}
export function story(p) {
  const macro = ease(0.02, 0.21, p) * (1 - ease(0.21, 0.34, p));
  const opening = ease(0.27, 0.39, p) * (1 - ease(0.4, 0.5, p));
  const scatter = ease(0.37, 0.53, p) * (1 - ease(0.54, 0.68, p));
  const pour = ease(0.53, 0.65, p) * (1 - ease(0.765, 0.86, p));
  const glass = ease(0.55, 0.65, p) * (1 - ease(0.86, 0.935, p));
  const fill = ease(0.65, 0.774, p);
  return {
    macro,
    opening,
    scatter,
    pour,
    glass,
    fill,
    exit: ease(0.855, 0.94, p),
  };
}

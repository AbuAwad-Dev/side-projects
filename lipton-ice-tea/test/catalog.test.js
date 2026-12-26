import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import {
  flavors,
  categories,
  filterBy,
  markets,
  moods,
  finishes,
  recommend,
  wrap,
  story,
} from "../src/catalog.js";

test("every flavor has a distinct identity, a documented market and local artwork", () => {
  assert.equal(new Set(flavors.map((f) => f.en)).size, flavors.length);
  assert.equal(flavors.length, 48);
  assert.equal(new Set(flavors.map((f) => f.world)).size, flavors.length);
  assert.deepEqual(
    filterBy("sa").map((f) => f.id),
    [0, 1, 2, 3, 4, 5, 6],
  );
  const packs = new Set();
  flavors.forEach((f, index) => {
    assert.equal(f.id, index);
    assert.ok(markets[f.market] && f.ar && f.description);
    assert.equal(new URL(f.source).protocol, "https:");
    for (const key of [
      "p" + index,
      "t" + index,
      "w" + f.world,
      ...f.fruits.map((n) => "f" + n),
    ]) {
      const file = new URL("../public/" + key + ".webp", import.meta.url);
      assert.ok(existsSync(file), key);
      const bytes = readFileSync(file);
      assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
      if (key.startsWith("p")) {
        assert.ok(bytes.includes(Buffer.from("ALPH")), key);
        packs.add(bytes.toString("base64"));
      }
    }
  });
  assert.equal(packs.size, flavors.length);
});
test("gallery categories and both directions of travel wrap correctly", () => {
  for (const key of Object.keys(categories)) {
    const items = filterBy(key);
    assert.ok(items.length);
    for (let i = 0; i < items.length; i++) {
      assert.equal(wrap(wrap(i - 1, items.length) + 1, items.length), i);
      assert.equal(wrap(i + items.length * 12, items.length), i);
    }
  }
});
test("each quiz path returns an actual flavor matching the finish", () => {
  for (const mood of Object.keys(moods)) {
    for (const [i] of finishes.entries()) {
      const choice = recommend(mood, i);
      assert.ok(flavors.includes(choice));
      if (i === 1) assert.ok(choice.groups.includes("zero"));
      if (i === 2) assert.ok(choice.groups.includes("sparkling"));
    }
  }
});
test("film position depends only on scroll progress and filling is monotonic", () => {
  const frames = Array.from({ length: 1001 }, (_, i) => story(i / 1000));
  for (let i = 1000; i >= 0; i--) {
    assert.deepEqual(story(i / 1000), frames[i]);
    assert.ok(Object.values(frames[i]).every((v) => v >= 0 && v <= 1));
    if (i > 0) assert.ok(frames[i].fill >= frames[i - 1].fill);
  }
  assert.equal(story(0).fill, 0);
  assert.equal(story(0.85).fill, 1);
  assert.equal(story(1).exit, 1);
});

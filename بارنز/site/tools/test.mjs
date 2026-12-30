import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
import sharp from "sharp";
const base = process.env.SITE || "http://127.0.0.1:3497";
const report = { clock: [], functional: [], errors: [], performance: [] };
const browser = await chromium.launch({
  args: process.env.REAL ? [] : ["--enable-unsafe-swiftshader"],
  ...(process.env.REAL ? { channel: "chrome" } : {}),
});
const cases = [
  [0, 225, "07:30", "ص"],
  [0.3, 360, "12:00", "م"],
  [2 / 3, 525, "05:30", "م"],
  [1, 675, "10:30", "م"],
];
const items = JSON.parse(fs.readFileSync("app/products.json"));
const ok = (t) => {
  console.log(t);
  report.functional.push(t);
};
try {
  for (let [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const mobile = width === 390;
    const p = await browser.newPage({
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
    });
    p.setDefaultTimeout(8500);
    await p.addInitScript(() => {
      window.clockFrames = 0;
      for (const Klass of [
        window.WebGLRenderingContext,
        window.WebGL2RenderingContext,
      ]) {
        if (!Klass) continue;
        const original = Klass.prototype.drawArrays;
        Klass.prototype.drawArrays = function (...args) {
          if (this.canvas.closest?.(".stage")) window.clockFrames++;
          return original.apply(this, args);
        };
      }
    });
    p.on("pageerror", (e) => report.errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") report.errors.push(m.text().slice(0, 190));
    });
    p.on("response", (r) => {
      if (r.status() >= 400) report.errors.push([r.status(), r.url()]);
    });
    const goto = async (url) => {
      await p.goto(base + url);
      await p.waitForTimeout(340);
    };
    const shot = async (name) => {
      await p.screenshot({ path: "proof/" + width + "-" + name + ".png" });
    };
    const state = async () =>
      p.evaluate(() => [
        +document.querySelector(".stage").dataset.degrees,
        document.querySelector(".time").textContent,
        document.querySelector(".period").textContent,
      ]);
    const wait = (ms) => p.waitForTimeout(ms);
    const seek = async (f) => {
      await p.evaluate(
        (v) =>
          scrollTo(
            0,
            v *
              (document.querySelector(".storyline").offsetHeight -
                document.querySelector(".stage").offsetHeight),
          ),
        f,
      );
      await wait(200);
    };
    const loc = (q) => p.locator(q);
    const click = (q) => loc(q).first().click();
    const value = (q) => loc(q).first().textContent();
    await goto("/");
    await loc(".stage.ready").waitFor();
    for (let [f, ...expected] of cases) {
      await seek(f);
      let reading = await state();
      console.log(width, reading);
      assert.deepEqual(reading, expected);
      report.clock.push([width, f, ...reading]);
      await shot("clock-" + expected[0]);
    }
    await seek(0.825);
    await wait(150);
    const light1 = await loc("canvas").evaluate((c) => c.toDataURL());
    console.log("L1", await state());
    await seek(0.38);
    await seek(0.825);
    await wait(150);
    const light2 = await loc("canvas").evaluate((c) => c.toDataURL());
    console.log("L2", await state());
    assert(light1 === light2);
    await seek(0);
    assert.equal((await state())[0], 225);
    await seek(0.28);
    const box = await loc(".dial").boundingBox();
    function point(a) {
      let r = (a * Math.PI) / 180;
      return {
        x: box.x + box.width * (0.5 + 0.41 * Math.sin(r)),
        y: box.y + box.height * (0.5 - 0.41 * Math.cos(r)),
      };
    }
    const start = point(351);
    if (mobile) {
      let session = await p.context().newCDPSession(p);
      const send = (type, a) =>
        session.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: a ? [point(a)] : [],
        });
      await send("touchStart", 351);
      for (let a = 354; a <= 375; a += 3) await send("touchMove", a);
      await send("touchEnd");
    } else {
      await p.mouse.move(start.x, start.y);
      await p.mouse.down();
      for (let a = 354; a <= 375; a += 3) {
        let { x, y } = point(a);
        await p.mouse.move(x, y);
      }
      await p.mouse.up();
    }
    await wait(260);
    let angle = (await state())[0];
    console.log("crossed", angle);
    assert(Math.abs(angle - 375) < 0.6);
    await p.evaluate(() => scrollBy(0, 90));
    await wait(150);
    assert((await state())[0] > angle);
    await p.evaluate(() => scrollBy(0, -90));
    await wait(150);
    assert.equal((await state())[0], angle);
    await loc(".grab").focus();
    await p.keyboard.press("ArrowRight");
    await wait(120);
    assert(Math.abs((await state())[0] - angle - 7.5) < 0.5);
    await p.keyboard.press("3");
    await wait(150);
    assert.equal((await state())[0], 525);
    await p.setViewportSize({ width: width + 10, height: height - 60 });
    await wait(450);
    assert(Math.abs((await state())[0] - 525) < 0.6);
    await p.setViewportSize({ width, height });
    await wait(420);
    await click(".actions .pill");
    await p.waitForURL("**/menu/");
    await wait(300);
    await p.goBack();
    await loc(".stage.ready").waitFor();
    await wait(400);
    console.log("return", await state());
    assert(Math.abs((await state())[0] - 525) < 0.6);
    ok(
      width +
        " clock, reversible light, drag through 12, release, scroll, keys, resize, menu back",
    );
    const perf = await p.evaluate(async () => {
      const el = document.querySelector(".stage"),
        c = el.querySelector("canvas"),
        gl = c.getContext("webgl2") || c.getContext("webgl");
      const debug = gl.getExtension("WEBGL_debug_renderer_info");
      const deltas = [];
      const initial = window.clockFrames;
      let last = 0;
      await new Promise((done) => {
        let i = 0;
        function move(t) {
          if (i > 5) deltas.push(t - last);
          last = t;
          scrollTo(
            0,
            ((el.parentElement.offsetHeight - el.offsetHeight) * (i % 66)) / 65,
          );
          if (++i < 66) requestAnimationFrame(move);
          else done();
        }
        requestAnimationFrame(move);
      });
      return {
        renderer: debug
          ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)
          : "unknown",
        width: innerWidth,
        drawCalls: window.clockFrames - initial,
        frames: deltas.length,
        rafHz: +(
          (1000 * deltas.length) /
          deltas.reduce((a, b) => a + b)
        ).toFixed(1),
        p95ms: deltas.sort((a, b) => a - b)[56],
      };
    });
    report.performance.push(perf);
    console.log(perf);
    await seek(1);
    await p.evaluate(() => scrollBy(0, window.innerHeight * 0.39));
    await wait(240);
    await shot("transition");
    await p.evaluate(() => scrollBy(0, window.innerHeight * 0.61));
    await wait(250);
    assert(await loc(".first").isVisible());
    await goto("/menu/");
    await shot("menu");
    assert.equal(await loc(".grid article").count(), 79);
    for (let i of [0, 1, 2, 3, -1]) {
      await loc(".filters nav button")
        .nth(i + 1)
        .click();
      assert.equal(
        await loc(".grid article").count(),
        items.filter((x) => i < 0 || x.cat === i).length,
      );
    }
    const search = loc("input[type=search]");
    await search.fill("لاتيه");
    const n = await loc(".grid article").count();
    assert(n > 3);
    await click('a[href="/menu/398/"]');
    await loc(".preview").waitFor();
    await p.waitForFunction(
      () => document.querySelector("video")?.currentTime > 1.9,
    );
    await click(".preview button");
    assert(await loc("video").evaluate((v) => v.paused));
    await shot("latte");
    await loc("#progress").fill("730");
    await wait(220);
    let details = await loc("video").evaluate((v) => [
      v.videoWidth,
      v.videoHeight,
      v.currentTime,
      v.duration,
    ]);
    assert(Math.abs(details[2] / details[3] - 0.73) < 0.02);
    console.log(details);
    await loc(".sizes button").last().click();
    await click(".buy .qty button:last-child");
    assert.match(await value(".cost"), /32/);
    await click(".buy .pill");
    await loc(".lines article").waitFor();
    assert.match(await value(".checkout h3"), /32/);
    await shot("bag");
    await loc("select").selectOption("0");
    assert.match(await value(".checkout h3"), /26/);
    await p.keyboard.press("Escape");
    await wait(170);
    await click(".crumb");
    await p.waitForURL("**/menu/");
    await wait(500);
    assert.equal(await search.inputValue(), "لاتيه");
    assert.equal(await loc(".grid article").count(), n);
    await click(".mini");
    await loc(".lines article").waitFor();
    assert.match(await value(".checkout h3"), /26/);
    await click(".lines article>div:last-child button");
    await loc(".empty").first().waitFor();
    await click("dialog .close");
    await click(".tools button:nth-child(2)");
    await wait(180);
    assert.equal(await loc("html").getAttribute("lang"), "en");
    await goto("/branches/");
    await shot("branches");
    await search.fill("Jeddah");
    assert((await loc(".branches section a").count()) > 0);
    await goto("/story/");
    await shot("story");
    assert.match(await value(".about"), /1992/);
    await goto("/");
    await loc(".stage.ready").waitFor();
    await shot("english");
    await click(".tools button:nth-child(2)");
    await wait(200);
    await p.emulateMedia({ reducedMotion: "reduce" });
    await wait(300);
    await loc(".shortcuts button").last().click();
    await wait(150);
    assert.equal((await state())[0], 675);
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await wait(230);
    assert(await p.evaluate(() => document.body.scrollWidth === innerWidth));
    ok(
      width +
        " filters, search, pour, variants, total, saved edits, delete, locale, branches, story, reduced motion",
    );
    await p.close();
  }
  assert.deepEqual(report.errors, []);
} finally {
  fs.writeFileSync("proof/results.json", JSON.stringify(report, null, 2));
  await browser.close();
}

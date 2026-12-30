import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:3497";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--disable-webgl"],
});
const logs = [];
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(5500);
  p.on("pageerror", (e) => logs.push(e.message));
  await p.goto(base + "/");
  await p.locator(".light .shortcuts").waitFor();
  await p.locator('[data-p="1"]').tap();
  assert.equal(await p.locator(".time").textContent(), "10:30");
  await p.locator(".hamb").tap();
  await p.locator("dialog nav a").nth(1).tap();
  await p.waitForURL("**/branches/");
  await p.locator(".branches button.pill").tap();
  assert.equal(await p.locator(".branches section a").count(), 48);
  await p.goto(base + "/menu/375/");
  await p.locator(".buy .pill").tap();
  await p.locator("dialog .lines article").waitFor();
  assert(!(await p.locator(".checkout .price").count()));
  await p.locator("dialog .close").tap();
  await p.goto(base + "/menu/398/");
  await p.locator(".buy .pill").tap();
  assert.match(await p.locator("dialog .checkout h3").textContent(), /13/);
  await p.locator("dialog .close").tap();
  await p.goto(base + "/menu/");
  await p.locator("input").fill("لاتيه");
  await p.locator('a[href="/menu/398/"]').scrollIntoViewIfNeeded();
  await p.waitForTimeout(400);
  await p.evaluate(() =>
    document.addEventListener(
      "pointerdown",
      () => (sessionStorage.atTap = String(scrollY)),
      { once: true },
    ),
  );
  const y = await p.evaluate(() => scrollY);
  await p.locator('a[href="/menu/398/"]').tap();
  await p.waitForURL("**/menu/398/");
  await p.goBack();
  await p.waitForTimeout(700);
  const dy = await p.evaluate(() => scrollY);
  console.log({
    y,
    dy,
    session: await p.evaluate(() => [
      document.documentElement.scrollHeight,
      innerHeight,
      sessionStorage.atTap,
      sessionStorage["barns-list-menu"],
    ]),
  });
  assert(Math.abs(y - dy) < 3, "scroll distance " + y + " -> " + dy);
  assert.deepEqual(logs, []);
  fs.writeFileSync(
    "proof/extra.txt",
    "PASS WebGL disabled / time buttons / touch navigation / load more branches / unknown price excluded / mixed-cart subtotal / search position " +
      y +
      " -> " +
      dy,
  );
} finally {
  await b.close();
}

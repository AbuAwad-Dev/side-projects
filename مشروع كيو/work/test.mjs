import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--mute-audio'] })
const site = process.env.Q_SITE || 'http://127.0.0.1:5173/'
const errors = [],
  results = []
const check = (label, condition) => {
  console.log(label, condition)
  results.push([label, condition])
  assert.ok(condition, label)
}
try {
  for (const [width, height, mode] of [
    [1366, 768, 'live'],
    [390, 844, 'reduced'],
    [1280, 800, 'noGL'],
  ]) {
    const page = await b.newPage({
      viewport: { width, height },
      reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference',
    })
    page.setDefaultTimeout(7000)
    if (mode === 'noGL')
      await page.addInitScript(() => {
        const orig = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          return type === 'webgl2' ? null : orig.call(this, type, ...args)
        }
      })
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    page.on('requestfailed', (r) => {
      if (!r.url().includes('flight')) errors.push(r.url())
    })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push([r.url(), r.status()])
    })
    await page.goto(site)
    await page.waitForSelector('#scene ' + (mode === 'noGL' ? 'img' : 'canvas'))
    await page.waitForTimeout(1050)
    const chapter = async (n) =>
      page.waitForFunction((n) => document.querySelector('.meter strong').textContent === '0' + n, n)
    const next = async (n) => {
      await page.click('.scroll')
      await chapter(n)
      await page.waitForTimeout(mode === 'reduced' ? 80 : 750)
    }
    const perf = async () =>
      page.evaluate(async () => {
        const canvas = document.querySelector('canvas'),
          gl = canvas?.getContext('webgl2')
        const renderer = gl?.getExtension('WEBGL_debug_renderer_info')
        const samples = []
        await new Promise((r) => {
          function measure(t) {
            samples.push(t)
            if (t - samples[0] < 2200) requestAnimationFrame(measure)
            else r()
          }
          requestAnimationFrame(measure)
        })
        return {
          renderer: renderer ? gl.getParameter(renderer.UNMASKED_RENDERER_WEBGL) : 'fallback',
          fps: Math.round((1000 * (samples.length - 1)) / (samples.at(-1) - samples[0])),
          resolution: canvas?.width,
        }
      })
    if (mode === 'live') {
      const fps = await perf()
      console.log(fps)
      results.push(fps)
      await page.click('#watch')
      await page.waitForFunction(() => document.querySelector('video').currentTime > 0.22)
      check('playing', await page.evaluate(() => document.querySelector('video').duration === 5))
      await page.keyboard.press('Escape')
      check('dialog closed', await page.locator('dialog').isHidden())
      await page.click('.pause')
      check('pause', (await page.locator('.pause').getAttribute('aria-pressed')) === 'true')
      await page.click('.pause')
      await page.mouse.wheel(0, 1000)
      await chapter(2)
      await page.mouse.wheel(0, -1100)
      await chapter(1)
      await page.waitForTimeout(1000)
      check('wheel reversed', await page.evaluate(() => scrollY < 5))
    } else if (mode === 'reduced') {
      await page.click('#menu')
      check('mobile menu', await page.isVisible('nav'))
      await page.click('#menu')
    }
    await next(2)
    await next(3)
    await page.click('.switch button:last-child')
    check(
      'app tab',
      (await page.locator('.switch button:last-child').getAttribute('aria-pressed')) === 'true',
    )
    await next(4)
    await page.click('#split')
    await next(5)
    await page.click('#ask')
    await page.waitForTimeout(820)
    check('assistant', (await page.innerText('#ask')).includes('ثانية'))
    await next(6)
    check(
      'official link',
      (await page.getAttribute('.download .pill', 'href')) === 'https://link-to.app/qeu',
    )
    await next(1)
    await page.waitForTimeout(1000)
    check(mode + ' return', await page.evaluate(() => scrollY < 4))
    await page.close()
  }
  check('errors ' + JSON.stringify(errors), errors.length === 0)
  fs.writeFileSync('shots/checks.json', JSON.stringify(results, null, 2))
} finally {
  await b.close()
}

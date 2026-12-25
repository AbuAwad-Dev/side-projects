import { chromium } from 'playwright'
import sharp from 'sharp'
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--mute-audio'] })
const page = await browser.newPage({ reducedMotion: 'reduce' })
await page.goto(process.env.Q_SITE || 'http://127.0.0.1:5173/')
await page.waitForSelector('canvas')
for (const [width, height] of [
  [1280, 720],
  [1024, 768],
  [820, 1180],
  [375, 667],
  [844, 390],
  [1920, 820],
]) {
  await page.setViewportSize({ width, height })
  await page.waitForTimeout(340)
  for (const n of [0, 2.55, 5.18]) {
    await page.evaluate(
      (n) => scrollTo(0, (n / 6.6) * (document.documentElement.scrollHeight - innerHeight)),
      n,
    )
    await page.waitForTimeout(170)
    await sharp(await page.screenshot())
      .resize({ width: 550, height: 410, fit: 'inside' })
      .png()
      .toFile('work/r' + width + '-' + n + '.png')
  }
}
await browser.close()

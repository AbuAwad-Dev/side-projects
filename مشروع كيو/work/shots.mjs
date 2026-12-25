import { chromium } from 'playwright'
import sharp from 'sharp'
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--mute-audio'] })
const page = await b.newPage()
page.on('console', (m) => {
  if (['error', 'warning'].includes(m.type())) console.log(m.text().slice(0, 450))
})
page.on('pageerror', (e) => console.log(e))
for (const [width, height] of [
  [1440, 900],
  [390, 844],
]) {
  await page.setViewportSize({ width, height })
  await page.goto(process.env.Q_SITE || 'http://127.0.0.1:5173/')
  await page.waitForTimeout(1600)
  console.log(
    await page.evaluate(() => [document.querySelector('canvas')?.width, document.body.scrollHeight]),
  )
  for (let k of process.argv.length > 2
    ? process.argv.slice(2).map(Number)
    : [0, 0.54, 0.78, 1.4, 2, 2.32, 2.55, 3.32, 3.85, 4.42, 5.18, 6.6]) {
    await page.evaluate(
      (k) => window.scrollTo(0, (k / 6.6) * (document.documentElement.scrollHeight - innerHeight)),
      k,
    )
    await page.waitForTimeout(285)
    if (k === 5.18) {
      await page.click('#ask', { timeout: 1800 }).catch(() => {})
      await page.waitForTimeout(800)
    }
    let path = 'shots/' + width + '-' + k + '.png'
    await page.screenshot({ path })
    await sharp(path)
      .resize(width > 1000 ? 840 : 270)
      .png()
      .toFile('work/' + width + '-' + k + '.png')
  }
}
await b.close()

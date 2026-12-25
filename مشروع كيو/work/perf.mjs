import { chromium } from 'playwright'
import fs from 'node:fs'
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--mute-audio'] })
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  await p.goto(process.env.Q_SITE || 'http://127.0.0.1:5173/')
  await p.waitForSelector('#scene canvas')
  await p.waitForTimeout(1550)
  const result = await p.evaluate(async () => {
    const renderer = document.querySelector('canvas').getContext('webgl2')
    const details = renderer.getExtension('WEBGL_debug_renderer_info')
    async function pass(down) {
      const start = performance.now(),
        deltas = [],
        trace = []
      let last = start
      const bottom = document.documentElement.scrollHeight - innerHeight
      await new Promise((resolve) => {
        function run(t) {
          if (t <= last) {
            requestAnimationFrame(run)
            return
          }
          const y = Math.min((t - start) / 5400, 1)
          deltas.push(t - last)
          trace.push([Math.round(y * 1000), Math.round(t - last)])
          last = t
          scrollTo(0, bottom * (down ? y : 1 - y))
          if (y < 1) requestAnimationFrame(run)
          else resolve()
        }
        requestAnimationFrame(run)
      })
      const ordered = deltas.sort((a, b) => a - b)
      return {
        fps: Math.round((10000 * deltas.length) / (last - start)) / 10,
        p95ms: +ordered[Math.floor(0.95 * ordered.length)].toFixed(1),
        worst: trace.sort((a, b) => b[1] - a[1]).slice(0, 5),
      }
    }
    return {
      gpu: details && renderer.getParameter(details.UNMASKED_RENDERER_WEBGL),
      viewport: [innerWidth, innerHeight],
      down: await pass(true),
      up: await pass(false),
      bufferWidth: renderer.drawingBufferWidth,
    }
  })
  console.log(result)
  fs.writeFileSync('shots/perf.json', JSON.stringify(result, null, 2))
} finally {
  await browser.close()
}

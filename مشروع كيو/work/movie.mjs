import { chromium } from 'playwright'
import sharp from 'sharp'
import fs from 'node:fs'
fs.mkdirSync('work/frames', { recursive: true })
import { execFileSync } from 'node:child_process'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--mute-audio'] })
const size = 960
const page = await b.newPage({ viewport: { width: size, height: size } })
page.on('pageerror', (e) => console.log(e))
await page.goto('http://127.0.0.1:5173/?film')
await page.waitForFunction(() => window.frame)
let preview = process.argv.includes('--preview')
let count = 150
for (let i = 0; i < count; i += preview ? 25 : 1) {
  await page.evaluate((p) => window.frame(p), i / count)
  const path = 'work/frames/' + String(i).padStart(3, '0') + '.png'
  await page.screenshot({ path })
  if (preview)
    await sharp(path)
      .resize(330)
      .png()
      .toFile('work/m' + i + '.png')
}
await b.close()
if (!preview) {
  await sharp('work/frames/104.png').webp({ quality: 92 }).toFile('public/poster.webp')
  function encode(...args) {
    execFileSync(ffmpeg.path, [
      '-v',
      'error',
      '-y',
      '-framerate',
      '30',
      '-i',
      'work/frames/%03d.png',
      ...args,
    ])
  }
  encode(
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-crf',
    '17',
    '-movflags',
    '+faststart',
    'public/flight.mp4',
  )
  encode(
    '-c:v',
    'libvpx-vp9',
    '-b:v',
    '0',
    '-crf',
    '27',
    '-row-mt',
    '1',
    '-speed',
    '3',
    '-pix_fmt',
    'yuv420p',
    'public/flight.webm',
  )
  encode(
    '-filter_complex',
    'fps=20,scale=600:-1:flags=lanczos,split[x][y];[x]palettegen[p];[y][p]paletteuse=dither=bayer:bayer_scale=3',
    '-loop',
    '0',
    'art/Q-Mart.gif',
  )
}

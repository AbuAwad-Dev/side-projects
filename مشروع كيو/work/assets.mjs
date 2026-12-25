import sharp from 'sharp'
import qr from 'qrcode'
import fs from 'node:fs'
fs.mkdirSync('art', { recursive: true })
let list = []
async function item(name, file, left, top, width, height, trim = true) {
  let { data, info } = await sharp('refs/' + file + '.png')
    .extract({ left, top, width, height })
    .raw()
    .toBuffer({ resolveWithObject: true })
  let x0 = width,
    x1 = 0,
    y0 = height,
    y1 = 0
  for (let i = 0; i < data.length; i += 4) {
    let x = (i / 4) % width,
      y = Math.floor(i / 4 / width)
    const a = (data[i + 3] = Math.min(255, Math.max(0, (data[i + 3] - 20) * 1.14)))
    if (a > 90) {
      x0 = Math.min(x, x0)
      x1 = Math.max(x, x1)
      y0 = Math.min(y, y0)
      y1 = Math.max(y, y1)
    }
  }
  let im = sharp(data, { raw: info })
  if (trim) im.extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 })
  let fileName = 'art/' + name + '.png'
  await im.png().toFile(fileName)
  let meta = await sharp(fileName).metadata()
  console.log(name, meta.width, meta.height)
  await sharp(fileName)
    .resize({ width: name === 'leaf' || name === 'berry' ? 300 : 1300, withoutEnlargement: true })
    .webp({ quality: 92, alphaQuality: 98 })
    .toFile('public/' + name + '.webp')
  list.push(name)
}
await item('pepsi', 'pack', 0, 0, 490, 1024)
await item('noodles', 'pack', 490, 0, 1046, 1024)
for (let [sheet, labels] of [
  ['fruit', ['strawberry', 'orange', 'apple', 'milk']],
  ['extras', ['leaf', 'berry', 'tomato', 'rice']],
]) {
  for (let [i, name] of labels.entries()) {
    let split = sheet === 'fruit' ? 577 : i % 2 ? 578 : 614
    await item(name, sheet, (i % 2) * 627, i < 2 ? 0 : split, 627, i < 2 ? split : 1254 - split)
  }
}
await item('basket', 'basket', 33, 55, 1686, 819, false)
await item('front', 'basket', 33, 229, 1686, 645, false)
await qr.toFile('public/qr.png', 'https://link-to.app/qeu', {
  width: 360,
  margin: 2,
  color: { dark: '#033c4d' },
})
let layers = []
for (let [i, name] of list.entries()) {
  let thumb = await sharp('public/' + name + '.webp')
    .resize(170, 155, { fit: 'inside' })
    .png()
    .toBuffer()
  for (let j = 0; j < 2; j++)
    layers.push({ input: thumb, left: (i % 6) * 183, top: j * 330 + Math.floor(i / 6) * 165 })
}
await sharp({ create: { width: 1100, height: 660, channels: 3, background: '#102136' } })
  .composite([
    {
      input: { create: { width: 1100, height: 330, channels: 3, background: '#f3fbfd' } },
      top: 0,
      left: 0,
    },
    ...layers,
  ])
  .png()
  .toFile('work/edges.png')

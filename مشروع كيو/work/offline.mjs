import fs from 'node:fs'
import assert from 'node:assert/strict'
const mime={svg:'image/svg+xml',png:'image/png',webp:'image/webp',webm:'video/webm',mp4:'video/mp4',woff2:'font/woff2'}
const read=path=>fs.readFileSync('dist/'+path,'utf8')
const embed=file=>'data:'+mime[file.split('.').pop()]+';base64,'+fs.readFileSync('dist/'+file).toString('base64')
const images=Object.fromEntries(fs.readdirSync('dist').filter(s=>s.endsWith('.webp')&&s!=='poster.webp').map(s=>[s.split('.')[0],embed(s)]))
let html=read('index.html').replace(/<link rel="preload".*?>/g,'')
 .replace(/(src|href|poster)="\/([^"]+\.(?:svg|webp|png|webm|mp4))"/g,(_,attr,path)=>attr+'="'+embed(path)+'"')
 .replace(/<link rel="stylesheet" crossorigin href="\/(.*?)">/,(_,path)=>{
   const css=read(path).replace(/url\(["']?\/([^"')]+\.woff2)["']?\)/g,(_,font)=>'url('+embed(font)+')')
   return '<style>'+css+'</style>'
 })
 .replace(/<script type="module" crossorigin src="\/(.*?)"><\/script>/,(_,path)=>{
   const src=read(path)
   const bundled=src.replace(/[`"']\/[`"']\+(\w+)\+[`"']\.webp[`"']/g,'qLocalPhotos[$1]')
   assert.notEqual(bundled,src,'Image expression changed. Inspect the new Vite output.')
   return '<script type="module">const qLocalPhotos='+JSON.stringify(images)+';'+bundled.replaceAll('</script','<\\/script')+'</script>'
 })
assert.ok(!html.includes('/assets/'))
fs.writeFileSync('Q-Mart.html',html)
console.log('Q-Mart.html',fs.statSync('Q-Mart.html').size)

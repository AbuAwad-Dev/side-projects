import {chromium} from 'playwright'
import sharp from 'sharp'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
const MODE=process.argv[2]||'preview'
const fps=60, N=33*fps, workers=MODE==='preview'?1:2
const dir='work/showcase-v2'
fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({args:['--ignore-gpu-blocklist','--enable-gpu','--use-angle=d3d11','--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--force-color-profile=srgb']})
const driver=fs.readFileSync('work/showcase-v2/scene.txt','utf8')
const url='http://127.0.0.1:5173/'
const fatal=[]
async function setup(){
 const page=await b.newPage({viewport:{width:1536,height:864},deviceScaleFactor:MODE==='preview'?1:2.5})
 page.on('pageerror',e=>{fatal.push(e);console.error(e)})
 await page.route('**/src/main.js*',async route=>{
  const orig=await route.fetch()
  const body=(await orig.text()).replace("images, record)","images, true)").replace('  if (record) {',driver+'\n  if (record) {')
  if(!body.includes('window.shoot='))throw Error('unexpected entry module')
  await route.fulfill({response:orig,body})
 })
 await page.route(/\/(apple|basket|berry|front|leaf|milk|noodles|orange|pepsi|rice|strawberry|tomato)\.webp$/,route=>route.fulfill({path:'art/'+route.request().url().split('/').at(-1).replace('.webp','.png'),contentType:'image/png'}))
 await page.route('**/desk-driver.js',r=>r.fulfill({path:dir+'/motion.js',contentType:'text/javascript'}))
 await page.route('**/desk.html',r=>r.fulfill({path:dir+'/desk.html',contentType:'text/html'}))
 await page.goto(url+'desk.html')
 await page.waitForFunction(()=>document.querySelector('iframe').contentWindow.aim!==undefined,null,{timeout:12000})
 console.log(await page.evaluate(s=>window.init(s),fs.readFileSync('src/main.js','utf8')))
  return async seconds=>{
   if(fatal.length)throw fatal[0]
   await page.evaluate(i=>window.frameAt(i),Math.round(seconds*fps))
   return page.screenshot({type:'jpeg',quality:100,timeout:30000})
 }
}
async function preview(shoot){
 let times=[.38,1.54,2.96,3.43,4.84,5.5,6.99,8.2,10.9,12.6,14.1,16.23,20.34,24.51,25.81,28.99,30.19,32.25]
  let cells=[]
 for(let [i,t] of times.entries()){
   const file=await shoot(t)
   if([.38,2.96,4.84,6.99,32.25].includes(t))fs.writeFileSync(dir+'/check'+i+'.jpg',file); const thumb=await sharp(file).resize(480,270).png().toBuffer()
   cells.push({input:thumb,left:i%3*482,top:Math.floor(i/3)*272})
 }
 await sharp({create:{width:1444,height:1630,channels:3,background:'#0b3743'}}).composite(cells).png().toFile(dir+'/preview.png')
}
async function render(pages){
 const file=MODE==='bench'?dir+'/bench.mp4':'OpusSolutions-Q-Mart-Desktop-v2-4K60.mp4'
 const args=['-hide_banner','-loglevel','error','-y','-framerate','60','-f','image2pipe','-c:v','mjpeg','-i','pipe:0','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=lanczos+accurate_rnd,format=yuv420p','-an','-c:v','libx264','-crf','12','-preset','veryfast','-threads','12','-profile:v','high','-g','120','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart','-metadata','title=OpusSolutions | Q Mart • Web Design and Development',file]
 const proc=spawn(ffmpeg.path,args,{stdio:['pipe','inherit','inherit'],windowsHide:true})
 const done=once(proc,'exit')
 const limit=MODE==='bench'?30:N
 const started=Date.now()
 try{
 for(let i=0;i<limit;i+=workers){
   const frames=await Promise.all(pages.map((p,k)=>p(MODE==='bench'?(i+k)*.86:(i+k)/fps)))
   for(let [j,frame] of frames.entries()){
     if(i===0&&j===0){const m=await sharp(frame).metadata();if(m.width!==3840||m.height!==2160)throw Error('size')}
     if([123,285,421,972,1540,1920].includes(i+j))fs.writeFileSync(dir+'/source'+(i+j)+'.jpg',frame)
     if(!proc.stdin.write(frame))await once(proc.stdin,'drain')
   }
   if(i%60===0||i+workers>=limit){
    const sec=(Date.now()-started)/1000
    const status=[i+workers,limit,sec,Math.round((limit-i-workers)*sec/(i+workers))]
    console.log('Frame, total, elapsed, ETA',status)
    fs.writeFileSync(dir+'/progress.json',JSON.stringify(status))
   }
 }
 }finally{proc.stdin.end()}
 const [code]=await done
 if(code)throw Error('Encoder failed '+code)
 console.log('encoded',file,fs.statSync(file).size)
}
try{
 const pages=await Promise.all(Array.from({length:workers},()=>setup()))
 if(MODE==='preview')await preview(pages[0]);else await render(pages)
}finally{await b.close()}





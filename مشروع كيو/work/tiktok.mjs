import {chromium} from 'playwright'
import sharp from 'sharp'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
const MODE=process.argv[2]||'preview'
const fps=60, N=26*fps, workers=MODE==='preview'?1:2
const dir='work/tiktok'
fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({args:['--ignore-gpu-blocklist','--enable-gpu','--use-angle=d3d11','--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--force-color-profile=srgb']})
const driver=fs.readFileSync('work/tiktok-stage.txt','utf8')
const url='http://127.0.0.1:5173/'
const fatal=[]
async function setup(){
 const page=await b.newPage({viewport:{width:432,height:768},deviceScaleFactor:MODE==='preview'?2:5})
 page.on('pageerror',e=>{fatal.push(e);console.error(e)})
 await page.route('**/src/main.js*',async route=>{
  const orig=await route.fetch()
  const body=(await orig.text()).replace("images, record)","images, true)").replace('  if (record) {',driver+'\n  if (record) {')
  if(!body.includes('window.shoot='))throw Error('unexpected entry module')
  await route.fulfill({response:orig,body})
 })
 await page.route(/\/(apple|basket|berry|front|leaf|milk|noodles|orange|pepsi|rice|strawberry|tomato)\.webp$/,route=>route.fulfill({path:'art/'+route.request().url().split('/').at(-1).replace('.webp','.png'),contentType:'image/png'}))
 await page.goto(url)
 await page.waitForFunction(()=>window.shoot!==undefined,null,{timeout:12000})
 console.log('Scene',await page.evaluate(()=>{let canvas=document.querySelector('#scene canvas'),gl=canvas.getContext('webgl2');return [canvas.width,canvas.height,gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)]}))
 return async seconds=>{
   if(fatal.length)throw fatal[0]
   await page.evaluate(t=>window.shoot(t),seconds)
   return page.screenshot({type:'jpeg',quality:100,timeout:30000})
 }
}
async function preview(shoot){
 let times=[.7,2.75,5.6,6.2,7.8,9.55,11.45,12.7,15.68,19.96,21.59,25.3]
 let cells=[]
 for(let [i,t] of times.entries()){
   const file=await shoot(t)
   const thumb=await sharp(file).resize(234,416).png().toBuffer()
   cells.push({input:thumb,left:i%4*238,top:Math.floor(i/4)*420})
 }
 await sharp({create:{width:948,height:1256,channels:3,background:'#0b3743'}}).composite(cells).png().toFile(dir+'/preview.png')
}
async function render(pages){
 const file=MODE==='bench'?dir+'/bench.mp4':'Q-Mart-TikTok-4K60.mp4'
 const args=['-hide_banner','-loglevel','error','-y','-framerate','60','-f','image2pipe','-c:v','mjpeg','-i','pipe:0','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=lanczos+accurate_rnd,format=yuv420p','-an','-c:v','libx264','-crf','13','-preset','veryfast','-threads','12','-profile:v','high','-g','120','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart','-metadata','title=Q Mart | كيو',file]
 const proc=spawn(ffmpeg.path,args,{stdio:['pipe','inherit','inherit'],windowsHide:true})
 const done=once(proc,'exit')
 const limit=MODE==='bench'?30:N
 const started=Date.now()
 try{
 for(let i=0;i<limit;i+=workers){
   const frames=await Promise.all(pages.map((p,k)=>p(MODE==='bench'?(i+k)*.86:(i+k)/fps)))
   for(let [j,frame] of frames.entries()){
     if(i===0&&j===0){const m=await sharp(frame).metadata();if(m.width!==2160||m.height!==3840)throw Error('size')}
     if([40,167,448,710,935,1280,1530].includes(i+j))fs.writeFileSync(dir+'/source'+(i+j)+'.jpg',frame)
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

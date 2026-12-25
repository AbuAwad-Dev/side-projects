import {mkdirSync} from 'node:fs'
mkdirSync('.checks',{recursive:true})
import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:process.argv.includes('--gl')?['--enable-unsafe-swiftshader']:[]})
const p=await browser.newPage({viewport:{width:1366,height:768}})
await p.addInitScript(()=>{
 window.framesDrawn=0
 const worker=window.Worker
 window.Worker=class extends worker{
  constructor(...args){super(...args);this.addEventListener('message',e=>{if(e.data?.buffer)window.framesDrawn++})}
 }
 window.slow=[]
 new PerformanceObserver(l=>window.slow.push(...l.getEntries().map(e=>Math.round(e.duration)))).observe({type:'longtask',buffered:true})
})
p.on('console',m=>console.log(m.type(),m.text().slice(0,250)))
p.on('pageerror',console.log)
await p.goto(process.env.BASE||'http://127.0.0.1:4174')
await p.waitForTimeout(1600);await p.screenshot({path:'.checks/hero.jpg'})
console.log(await p.evaluate(()=>{
 const gl=document.querySelector('canvas')
 return {renderer:gl?'WebGL worker':'fallback',paintMs:performance.getEntriesByType('paint').map(e=>e.startTime),longTasksMs:slow}
}))
console.log(await p.evaluate(async()=>{
 const metrics=[]
 for(const [name,a,b] of [['intro',0,0],['scroll',0,1],['story',1,3.1],['selection',3.1,6.1]]){
   window.slow=[]
   const times=[];const begin=framesDrawn
   await new Promise(resolve=>{
     let start=0,last
     function run(t){
       if(!start)start=t
       if(last)times.push(t-last)
       last=t
       const ratio=Math.min((t-start)/1750,1)
       if(a!==b)window.scrollTo(0,(a+(b-a)*ratio)*innerHeight)
       if(ratio<1)requestAnimationFrame(run)
       else resolve()
     }
     requestAnimationFrame(run)
   })
   times.sort((a,b)=>a-b)
   const ms=times.reduce((a,b)=>a+b)
   metrics.push({name,workerAcksPerSec:Math.round((framesDrawn-begin)*1000/ms),rafPerSec:Math.round(1000*times.length/ms),p95Ms:Math.round(times[Math.floor(times.length*.95)]),longTasksMs:slow})
 }
 return metrics
}))
await browser.close()

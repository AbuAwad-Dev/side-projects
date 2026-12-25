import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
mkdirSync('.checks',{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
const base=process.env.BASE||'http://127.0.0.1:4174'
try{
for(const [mode,width,height] of [['reduce',375,667],['fallback',390,844],['desktop',1280,720]]){
  const p=await browser.newPage({viewport:{width,height},isMobile:width<500,hasTouch:width<500,reducedMotion:mode==='reduce'?'reduce':'no-preference'})
  p.setDefaultTimeout(12000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  if(mode==='fallback'){
    await p.addInitScript(()=>{HTMLCanvasElement.prototype.transferControlToOffscreen=undefined})
    await p.route('**/namq.mp4',r=>r.abort())
  }
  await p.goto(base,{waitUntil:'domcontentloaded'})
  await p.waitForSelector('body.loaded',{state:'attached'})
  if(mode==='reduce'){
    await p.screenshot({path:'.checks/reduced.jpg'})
    await p.locator('header .motion-switch').click()
    await p.waitForSelector('html:not(.reduced) body.loaded',{state:'attached'})
  }
  await p.waitForSelector('#stage.has-cup',{state:'attached'})
  await p.waitForTimeout(650)
  if(mode==='fallback'){
    const get=()=>p.locator('#stage img[src$="iced.webp"]').evaluate(im=>im.style.transform)
    const a=await get()
    await p.waitForTimeout(350)
    assert.notEqual(await get(),a)
  }
  const frame=()=>p.locator('.sequence:not([hidden])').getAttribute('data-frame')
  for(const n of [0,1,2,0]){
    await p.evaluate(n=>scrollTo(0,Math.round((1.22+n*.7)*document.querySelector('#home').offsetHeight)),n)
    await p.waitForFunction(n=>Math.floor(Number(document.querySelector('.sequence:not([hidden])')?.dataset.frame)/36)===n,n)
    await p.waitForTimeout(510)
    const a=await frame()
    await p.waitForTimeout(240)
    assert.notEqual(await frame(),a)
    await p.screenshot({path:'.checks/'+mode+n+'.jpg'})
  }
  await p.locator('.frames').click()
  const a=await frame()
  await p.waitForTimeout(290)
  assert.equal(await frame(),a)
  await p.locator('.watch').click()
  if(mode==='fallback')await p.waitForFunction(()=>document.querySelector('.film-backup').naturalWidth>0)
  else await p.waitForFunction(()=>document.querySelector('video').currentTime>.1)
  assert.deepEqual(errors,[])
  console.log('PASS',mode)
  await p.close()
}
}finally{await browser.close()}

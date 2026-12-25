import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:800},offline:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,150))})
 page.setDefaultTimeout(6000)
 await page.goto(pathToFileURL('Q-Mart.html').href)
 await page.waitForSelector('canvas')
 await page.waitForTimeout(1400)
 await page.screenshot({path:'shots/offline.png'})
 await page.click('#watch')
 await page.waitForFunction(()=>document.querySelector('video').currentTime>0.25)
 await page.click('.close')
 await page.click('header [data-go="5"]')
 await page.waitForSelector('.store')
 await page.click('.brand')
 await page.waitForSelector('#watch')
 console.log('Offline playback and navigation',errors)
 assert.deepEqual(errors,[])
}finally{await browser.close()}

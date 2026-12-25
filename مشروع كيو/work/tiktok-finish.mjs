import ffmpeg from '@ffmpeg-installer/ffmpeg'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const master='Q-Mart-TikTok-4K60.mp4'
const mobile='Q-Mart-TikTok-1080p60.mp4'
const run=(...argv)=>execFileSync(ffmpeg.path,['-hide_banner','-v','error','-xerror','-nostdin','-y',...argv],{maxBuffer:4000000,windowsHide:true})
// Transcode during a full decode pass, and collect compressed packet-independent decoded frame hashes.
const hashOpts=['-an','-f','framecrc','-']
const verify=(path,hash,w)=>{
 const all=hash.toString().split(/\r?\n/), rows=all.filter(l=>/^0,/.test(l)).map(l=>l.split(',').map(x=>x.trim()))
 assert.equal(rows.length,1560)
 assert.ok(all.includes('#tb 0: 1/60'))
 assert.ok(all.includes('#dimensions 0: '+w+'x'+w*16/9))
 let repeated=0, maxHold=1,run=1
 for(const [idx,row] of rows.entries()){
   assert.equal(+row[2],idx)
   if(idx>0&&rows[idx-1][5]===row[5]){repeated++;run++;maxHold=Math.max(maxHold,run)}
   else run=1
 }
 const desc={path,frames:rows.length,fps:60,duration:rows.length/60,megabytes:+(fs.statSync(path).size/1e6).toFixed(2),repeated,maxHold}
 console.log(desc)
 return desc
}
let masterHash=run('-i',master,'-map','0:v:0','-an','-vf','scale=1080:1920:flags=lanczos+accurate_rnd,setsar=1,format=yuv420p',
 '-c:v','libx264','-crf','14','-preset','fast','-profile:v','high','-level:v','4.2','-maxrate','36M','-bufsize','54M',
 '-g','120','-colorspace','bt709','-color_range','tv','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart',mobile,
 '-map','0:v:0',...hashOpts)
const checks=[verify(master,masterHash,2160),verify(mobile,run('-i',mobile,...hashOpts),1080)]
fs.writeFileSync('work/tiktok/verified.json',JSON.stringify(checks,null,2))
const selected=[2,102,171,285,364,437,551,587,692,767,835,897,984,1032,1090,1200,1269,1326,1422,1559]
run('-i',mobile,'-vf','select='+selected.map(n=>'eq(n\\,'+n+')').join('+')+',scale=180:320:flags=lanczos,tile=5x4:padding=2:color=0x014954','-frames:v','1','work/tiktok/verified.png')

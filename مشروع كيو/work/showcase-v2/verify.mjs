import ffmpeg from '@ffmpeg-installer/ffmpeg'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const path='OpusSolutions-Q-Mart-Desktop-v2-4K60.mp4'
const dir='work/showcase-v2/'
const run=(...argv)=>execFileSync(ffmpeg.path,['-hide_banner','-v','error','-xerror','-nostdin','-y',...argv],{maxBuffer:4000000,windowsHide:true})
const selected=[0,66,123,170,248,292,324,362,430,512,559,623,672,720,802,892,984,1088,1225,1275,1360,1465,1540,1606,1700,1780,1850,1979]
const lines=run('-i',path,'-map','0:v:0','-an','-f','framecrc','-',
  '-map','0:v:0','-vf','select='+selected.map(n=>'eq(n\\,'+n+')').join('+')+',scale=352:198:flags=lanczos,tile=4x7:padding=2:color=0x121316','-frames:v','1',dir+'verified.png').toString().split(/\r?\n/)
const rows=lines.filter(l=>/^0,/.test(l)).map(l=>l.split(',').map(x=>x.trim()))
assert.equal(rows.length,1980)
assert.ok(lines.includes('#tb 0: 1/60'))
assert.ok(lines.includes('#dimensions 0: 3840x2160'))
const repeats=[]
let runLength=1,maxRun=1
for(const [idx,row] of rows.entries()){
  assert.equal(+row[2],idx)
  if(idx>0&&rows[idx-1][5]===row[5]){
    runLength++;maxRun=Math.max(maxRun,runLength);repeats.push(idx)
  } else runLength=1
}
const result={path,format:'3840x2160',frames:rows.length,fps:60,seconds:rows.length/60,megabytes:fs.statSync(path).size/1e6,repeats,maxRun}
console.log(result)
fs.writeFileSync(dir+'verified.json',JSON.stringify(result,null,2))


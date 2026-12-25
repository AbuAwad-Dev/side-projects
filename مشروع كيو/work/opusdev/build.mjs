import * as fontkit from 'fontkit'
import fs from 'node:fs'
import sharp from 'sharp'
const out='../../opussolutions/Studio'
const group=(t,body,extra='')=>'<g transform="'+t+'" '+extra+'>'+body+'</g>'
const path=(d,color='currentColor',extra='')=>'<path fill="'+color+'" d="'+d+'" '+extra+'/>'
const svg=(w,h,b)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+b+'</svg>'
const rect=(x,y,w,h,c,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const star='M0 -18 C2 -7 7 -2 18 0 C7 2 2 7 0 18 C-2 7 -7 2 -18 0 C-7 -2 -2 -7 0 -18Z'
const bracket=path('M-50 -3L-25 -28H-15V-18L-33 0L-15 18V28H-25L-50 3Z')
const coding=bracket+group('scale(-1 1)',bracket)+path(star,'#70ff64')
const pointer=path('M2 42 A43 43 0 1 1 40 17 L23 7 A24 24 0 1 0 2 23Z M8 6L47 29L31 31L41 48H27L18 34L8 43Z')
const models=path('M0 -44L50 -15L0 14L-50 -15Z M0 -31C2 -21 7 -17 18 -15C7 -13 2 -9 0 1C-2 -9 -7 -13 -18 -15C-7 -17 -2 -21 0 -31Z','currentColor','fill-rule="evenodd"')+path('M-50 13L-34 4L0 24L34 4L50 13L0 43Z')
const browser=path('M-36 -41H36Q48 -41 48 -29V29Q48 41 36 41H-36Q-48 41 -48 29V-29Q-48 -41 -36 -41Z M-43 -19H43V-13H-43Z','currentColor','fill-rule="evenodd"')+dot(-33,-30,4.5,'white')+dot(-19,-30,4.5,'white')+path('M-27 -3H-21L-5 11V16L-21 30H-27V21L-18 13.5L-27 6Z M-2 21H24V29H-2Z','white')
const net=Array.from({length:3},(_,i)=>group('rotate('+i*120+')',path('M-6 -26V-8L-22 1L-22 -15Z')+dot(0,-33,11,'#ff3863')+path('M5 -37L29 -23V-11L4 -25Z','#ff3863'))).join('')+dot(0,0,7,'#fff')
const designs=[
 ['01-Code','#0b0c0c','#fff','#70ff64',coding,'space-grotesk','OPUS','SOLUTIONS',700,400,-.028,0.70],
 ['02-Cursor','#f3f3f1','#111112','#161618',pointer,'manrope','opus','solutions',800,500,-.042,0.63],
 ['03-Layers','#210935','#dab4ff','#c789ff',models,'outfit','Opus','Solutions',700,400,-.035,0.68],
 ['04-Terminal','#ff600f','#101010','#161310',browser,'geist','opus','solutions',800,500,-.031,0.62],
 ['05-Neural','#140b15','#ffffff','#ff3863',net,'sora','OPUS','SOLUTIONS',700,400,-.035,0.72]]
function word(font,txt,weight,spacing,offset){
 const f=fontkit.openSync('node_modules/@fontsource/'+font+'/files/'+font+'-latin-'+weight+'-normal.woff2'),s=100/f.unitsPerEm,run=f.layout(txt)
 let x=offset,p='',lo=1e5,hi=-1e5
 for(let i=0;i<run.glyphs.length;i++){
 const glyph=run.glyphs[i],pos=run.positions[i]
 p+=group('translate('+(x+pos.xOffset*s)+' '+(-pos.yOffset*s)+') scale('+s+' '+(-s)+')',path(glyph.path.toSVG()))
 x+=pos.xAdvance*s+spacing*100
 hi=Math.max(hi,glyph.bbox.maxY*s);lo=Math.min(lo,glyph.bbox.minY*s)
 }
 return {p,x,lo,hi}
}
function decor(i,c){
 let d=''
 const line=(a,w,o)=>'<path d="'+a+'" stroke="'+c+'" fill="none" stroke-width="'+w+'" opacity="'+o+'"/>'
 if(i===0){
 for(let y=-9;y<=9;y++)for(let x=0;x<17;x++){
 const yy=y*29+360,xx=x*26-8
 const a=.85*Math.exp(-x*.19)*(.15+.85*Math.pow(Math.cos(y*.37+x*.28),6))
 d+=group('translate('+xx+' '+yy+')',rect(-4,-4,8,8,c),'opacity="'+a+'"')
 }}
 if(i===1){
 for(let j=0;j<9;j++)d+=line('M-220 '+(j*38-150)+'L'+(380-j*38)+' 450V850',1.65,.115-j*.008)
 }
 if(i===2)for(let j=0;j<21;j++)d+=line('M-130 '+(52+20*j)+'L'+(308-6*j)+' '+(306+16.5*j)+'Q'+(332-6*j)+' '+(320+16.5*j)+' '+(308-6*j)+' '+(334+16.5*j)+'L-130 '+(588+13*j),2.8,.32-j*.010)
 if(i===3)for(let j=0;j<8;j++)d+=line('M-100 '+(880-42*j)+'V'+(265+42*j)+'H'+(125+42*j)+'V850',2,.13)
 if(i===4){
 const nodes=[[5,10],[48,260],[182,105],[338,2],[235,321],[60,500],[300,593],[126,713],[-68,379]]
 for(const [a,b] of [[0,1],[0,2],[2,3],[1,2],[2,4],[1,4],[4,5],[5,6],[4,6],[7,5],[1,8],[1,5],[7,6]])d+=line('M'+nodes[a].join(' ')+'L'+nodes[b].join(' '),1.8,.33)
 for(const [x,y] of nodes)d+=dot(x,y,6,c)
 }
 return d+group('translate(2160 720) rotate(180)',d)
}
async function render(dir,file,w,h,body){
 const content=svg(w,h,body)
 fs.writeFileSync(dir+'/'+file+'.svg',content)
 await sharp(Buffer.from(content)).png({compressionLevel:9}).toFile(dir+'/'+file+'.png')
}
const preview=[]
for(const [i,[name,bg,fg,accent,mark,font,first,second,w1,w2,spacing,k]] of designs.entries()){
 const dir=out+'/'+name
 fs.mkdirSync(dir,{recursive:true})
 const a=word(font,first,w1,spacing,0),b=word(font,second,w2,spacing,a.x+2.5)
 const lockWidth=1340,icon= i===0?240:i===4?222:205
 const ts=(lockWidth-icon-46)/b.x
 const ty=360+([1,2,3].includes(i)?6:0)+ts*(Math.max(a.hi,b.hi)+Math.min(a.lo,b.lo))/2
 const symbol=(x,y,size)=>group('translate('+x+' '+y+') scale('+(size/100)+')',(i===4?group('translate(0 6)',mark):mark),'color="'+fg+'"')
 const wordmark=group('translate('+(410+icon+46)+' '+ty+') scale('+ts+')',a.p+b.p,'color="'+(i===2?'#ffffff':fg)+'"')
 const banner=rect(0,0,2160,720,bg)+decor(i,accent)+symbol(410+icon/2,360,icon)+wordmark
 const avatar=rect(0,0,1600,1600,bg)+symbol(800,800,1600*k)
 await render(dir,'banner',2160,720,banner)
 await render(dir,'profile',1600,1600,avatar)
 await render(dir,'symbol',1600,1600,symbol(800,800,1490))
 for(const [file,x,width] of [['profile',0,270],['banner',280,810]]){
 preview.push({left:x,top:280*i,input:await sharp(dir+'/'+file+'.png').resize(width).png().toBuffer()})
 }
}
await sharp({create:{width:1090,height:1390,channels:3,background:'#b6b6b6'}}).composite(preview).png().toFile(out+'/Comparison.png')


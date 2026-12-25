import * as fontkit from 'fontkit'
import sharp from 'sharp'
import fs from 'node:fs'
const src='../../opussolutions/Studio/05-Neural/',out='../../opussolutions/Neural/'
fs.mkdirSync(out,{recursive:true})
const original=fs.readFileSync(src+'symbol.svg','utf8')
const group=(t,s)=>'<g transform="'+t+'">'+s+'</g>'
function logo(x,y,w){
 const scale=w/1200
 return group('translate('+x+' '+y+') scale('+scale+') translate(-800 -800)',original.split('viewBox="0 0 1600 1600">')[1].split('</svg>')[0])
}
function type(x,y,width,font,parts){
 let min=Infinity,max=-Infinity,lo=Infinity,hi=-Infinity,pen=0,shape=''
 for(const [str,wt,tracking,color='#fff'] of parts){
 const f=fontkit.openSync('node_modules/@fontsource/'+font+'/files/'+font+'-latin-'+wt+'-normal.woff2'),k=100/f.unitsPerEm,run=f.layout(str)
 for(let [i,g] of run.glyphs.entries()){
 const p=run.positions[i],gx=pen+p.xOffset*k,gy=p.yOffset*k
 if(g.path.commands.length){
 min=Math.min(min,gx+g.bbox.minX*k);max=Math.max(max,gx+g.bbox.maxX*k)
 lo=Math.min(lo,gy+g.bbox.minY*k);hi=Math.max(hi,gy+g.bbox.maxY*k)
 shape+=group('translate('+gx+' '+(-gy)+') scale('+k+' '+(-k)+')','<path fill="'+color+'" d="'+g.path.toSVG()+'"/>')
 }
 pen+=p.xAdvance*k+tracking
 }
 }
 return group('translate('+x+' '+y+') scale('+width/(max-min)+') translate('+(-min)+' '+((hi+lo)/2)+')',shape)
}
const v=[]
async function banner(file,key,top){
 const image=fs.readFileSync('plates/'+key+'.png')
 const data='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 2172 724" width="2172" height="724"><image width="2172" height="724" xlink:href="data:image/png;base64,'+image.toString('base64')+'"/>'+top+'</svg>'
 fs.writeFileSync(out+file+'.svg',data)
 const png=await sharp(Buffer.from(data)).png().toBuffer()
 fs.writeFileSync(out+file+'.png',png)
 v.push({input:await sharp(png).resize(936,312).png().toBuffer(),left:0,top:v.length*322})
}
await banner('01-Core','core',logo(236,358,192)+type(476-92,330,829,'geist',[['Opus',700,-6],['Solutions',400,-5]])+
type(390,446,413,'geist',[['Web Development',450===400?500:400,1,'#d7d3da']])+'<circle cx="847" cy="446" r="5.5" fill="#ff3863"/>'+type(891,445,219,'geist',[['AI Models',400,1,'#d7d3da']]))
await banner('02-Horizon','field',logo(1086,226,217)+type(553,474,1066,'outfit',[['opus',700,-3.4],['solutions',400,-3.8]]))
await banner('03-Prism','prism','<rect x="982" y="243" width="238" height="238" rx="65" fill="#140b15"/>'+logo(1101,362,166)+type(1275,361,759,'manrope',[['Opus',800,-5.8,'#110e13'],['Solutions',500,-5.3,'#110e13']]))
await sharp({create:{width:936,height:v.length*322-10,channels:3,background:'#b7b7b7'}}).composite(v).png().toFile(out+'preview.png')

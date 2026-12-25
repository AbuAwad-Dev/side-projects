const $=s=>document.querySelector(s)
const clamp=t=>Math.max(0,Math.min(1,t))
const e=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const curve=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*x*(10+x*(-15+6*x))}
const out=(a,b,t)=>1-(1-clamp((t-a)/(b-a)))**3
const xy=(x,y)=>'translate3d('+x+'px,'+y+'px,0)'
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function code(s){
 return s.split(/('.*?'|\b[a-z0-9_]+\b(?=\()|\b(?:function|async|const|if|return|true|false|new|import|from|await|[0-9]+)\b|[^a-z0-9_ ]+)/ig).map((x,j)=>{
 if(!x||!(j%2))return esc(x)
 let name=x.startsWith("'")?'s':/^\d/.test(x)?'n':/^(function|async|const|true|false|new)$/.test(x)?'v':/^(if|return|await|import|from)$/.test(x)?'k':/^\w/.test(x)?'fn':'p'
 return '<span class="'+name+'">'+esc(x)+'</span>'
 }).join('')
}
window.init=async source=>{
 const lines=source.split(/\r?\n/)
 const start=lines.findIndex(s=>s.includes('lenis = new Lenis'))-1
 $('#source').innerHTML=lines.slice(start,start+24).map((s,i)=>'<div><i>'+(start+i+1)+'</i>'+code(s)+'</div>').join('')
 await Promise.all([...document.images].map(i=>i.decode()))
 await document.fonts.ready
 const site=$('iframe').contentWindow
 const [watch,close,tab,split,ask]=site.aim
 const clicks=[5.14,7.35,14.30,18.34,22.53]
 const link=$('#link').getBoundingClientRect()
 const run=[link.left+link.width*.67,link.top+link.height*.55]
 const path=[
 [0,0,653,402],[.2,1.06,587,457,14],[1.37,1.72,578,468,-1],[1.83,2.63,...run,38],[2.67,2.86,run[0]-5,run[1]+2],
 [3.18,3.97,655,583,-32],[4.18,4.94,...watch,-8],[5.52,6.06,891,564,10],[6.19,6.5,908,550,3],
 [6.55,7.12,close[0]+7,close[1]-6,48],[7.12,7.25,...close,1],
 [7.60,8.37,1047,433,-75],[8.78,9.34,1092,483,6],[9.71,10.18,1067,518,-5],
 [10.25,10.93,945,532,11],[11.26,11.69,960,563,5],[11.98,12.8,1032,579,-8],
 [13.19,13.96,tab[0]+6,tab[1]-4,-20],[14,14.19,...tab,1],
 [14.64,15.45,913,566,49],[15.77,16.19,875,552,3],[16.65,17.03,947,541,4],
 [17.22,18.02,split[0]-9,split[1]+4,-27],[18.02,18.2,...split,1],
 [18.68,19.48,997,575,-24],[19.65,20.21,964,555,-7],[20.36,21.19,1061,522,14],
 [21.46,22.19,ask[0]+4,ask[1]-5,-31],[22.22,22.40,...ask,1],
 [22.9,23.78,929,528,35],[24.02,24.36,905,535,2],[24.75,25.28,979,512,-11],
 [25.61,26.44,1084,597,-10],[26.77,27.53,1017,648,12],[27.8,28.46,960,670,5]]
 function pos(t){
   let x=path[0][2],y=path[0][3]
   for(let i=1;i<path.length;i++){
     const [a,b,X,Y,k=0]=path[i]
     if(t<=a)break
     if(t<b){
       const v=curve(a,b,t),dx=X-x,dy=Y-y,n=Math.hypot(dx,dy)||1
       const bend=k*Math.sin(v*Math.PI)*(1.25-.55*v)
       return [x+dx*v-dy/n*bend,y+dy*v+dx/n*bend]
     }
     x=X;y=Y
   }
   return [x,y]
 }
 const samples=Array.from({length:31*60},(_,i)=>pos(i/60)), smooth=[]
 for(const [x,y] of samples){const [a,b]=smooth.at(-1)||[x,y];smooth.push([a+(x-a)*.096,b+(y-b)*.096])}
 const allclick=[2.96,...clicks]
 window.frameAt=i=>{
   const t=i/60,[x,y]=samples[i],[u,v]=pos(t-.035)
   const click=allclick.reduce((p,c)=>p+e(c-.09,c,t)*(1-e(c,c+.21,t)),0)
   const pulse=allclick.find(c=>t>=c&&t<c+.39)
   $('#pointer').style.transform=xy(x-3,y-3)+' rotate('+Math.max(-10,Math.min(10,(x-u)*.21))+'deg) scale('+(1-.19*click)+')'
   $('#pointer').style.opacity=1-e(27.65,28.01,t)
   $('#ring').style.opacity=pulse?.78*(1-e(pulse,pulse+.39,t)):0
   if(pulse)$('#ring').style.transform=xy(x,y)+' scale('+(.13+1.24*out(pulse,pulse+.43,t))+')'
   const on=curve(2.99,3.80,t),off=curve(27.71,28.61,t)
   $('#open').style.display=on===1?'none':'block'
   if(on<1){
     $('#editor').style.transform=xy(-25*(1-out(0,1,t))-140*on,0)
     $('#source').style.transform=xy(0,-110*curve(.04,1.52,t))
     $('#cmd').textContent='npm run dev'.slice(0,[.27,.36,.45,.59,.68,.79,.89,1.01,1.13,1.21,1.32].filter(v=>v<=t).length)
     $('#caret').style.opacity=t<1.51?1:0
     $('#result').style.opacity=e(1.68,1.8,t)
     $('#link').style.textDecoration=t>2.48?'underline':'none'
     $('#title').style.transform=xy(0,12*(1-out(0,1.7,t)))
     $('#title h2').style.opacity=out(.15,.78,t)
     $('#title h2').style.transform=xy(0,22*(1-out(.15,.91,t)))
     $('#open').style.opacity=1-e(.45,1,on)
   }
   const web=$('#browser')
   web.style.display=on>0&&off<1?'block':'none'
   if(on>0&&off<1){
     web.style.transform=on===1&&off===0?'none':xy(-204*(1-on),100*(1-on)-135*off)+' scale('+(1-.4*(1-on)-.15*off)+')'
     web.style.opacity=e(0,.67,on)*(1-e(.07,1,off))
     web.style.borderRadius=32*(1-on+off)+'px'
     site.shoot(t,...smooth[i],clicks)
   }
   $('#end').style.display=t>=27.7?'block':'none'
   if(t>=27.7){
     $('#endart').style.transform=xy(-90*(1-out(27.76,30.96,t)),0)+' scale('+(1.04-.04*e(27.76,31,t))+')'
     $('#endlock').style.transform=xy(48*(1-out(27.95,29.32,t)),0)
     $('#credit').style.opacity=out(28.59,29.41,t)
     $('#credit').style.transform=xy(0,20*(1-out(28.59,29.41,t)))
   }
 }
 return {targets:[run,...site.aim],canvas:site.document.querySelector('canvas').width}
}



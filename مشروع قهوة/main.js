import Lenis from 'lenis'
import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import {createWorld} from './world.js'
import {createFilm} from './film.js'

const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const el=document.documentElement, motion=matchMedia('(prefers-reduced-motion: reduce)')
let reduced=motion.matches
try{
  const choice=sessionStorage.getItem('namq-motion')
  if(choice)reduced=choice==='reduce'
}catch{
  const override=new URLSearchParams(location.search).get('motion')
  if(override)reduced=override==='reduce'
}
el.classList.toggle('reduced',reduced)
const switches=all('.motion-switch')
for(const button of switches){
  button.textContent=reduced?'تشغيل الحركة':'تقليل الحركة'
  button.dataset.en=reduced?'Play motion':'Reduce motion'
  button.onclick=()=>{
    try{
      sessionStorage.setItem('namq-motion',reduced?'play':'reduce')
      location.reload()
    }catch{
      location.search=reduced?'motion=play':'motion=reduce'
    }
  }
}
const world=createWorld($('#stage'),reduced)
const film=createFilm($('.frames'),reduced)
gsap.registerPlugin(ScrollTrigger)
const lenis=new Lenis({autoRaf:false,smoothWheel:!reduced,lerp:.105,syncTouch:false,anchors:false})
lenis.on('scroll',ScrollTrigger.update)
gsap.ticker.lagSmoothing(0)
const sections=all('main section')
const header=$('header')
const directory=$('#directory'),cinema=$('#cinema'),video=$('video')
$('#directory nav').innerHTML=$('header nav').innerHTML
const texts=all('[data-en]')
texts.forEach(x=>x.dataset.ar=x.textContent)
const drinks=[['سبانيش لاتيه','Iced Spanish Latte'],['فلات وايت','Flat White'],['أمريكانو','Americano']]
const details=[
 ['مع حرارة التحميص تبدأ رائحة البنّ بالظهور.','The first scents of coffee emerge in the heat of the roast.'],
 ['أول صبّة توقظ البنّ، وتعلو فقاعات صغيرة على سطحه.','The first pour wets the grounds. Tiny bubbles rise to the surface.'],
 ['تجتمع القطرات في كوبك، وتبقى لك أول رشفة.','The last drops join the cup. The first sip is yours.']
]
const segments=all('.segments button')
const bars=segments.map(b=>b.appendChild(document.createElement('i')))
const pad=n=>String(n).padStart(2,'0')
let english=false, drink=0, step=-1, current='',manual=null
let height, tops=[],filmLength, mobile, invalid=true
function measure(){
  height=$('#home').offsetHeight
  mobile=(innerWidth<=height||innerWidth<=760)&&!(innerHeight<=530&&innerWidth>innerHeight)
  world.resize(innerWidth,height,mobile)
  tops=sections.map(x=>x.offsetTop)
  filmLength=tops[2]-tops[1]-height
  invalid=true
}
measure()
if(mobile)$('video').src='/phone-v1/namq.mp4'
addEventListener('resize',measure,{passive:true})
document.fonts.ready.then(()=>{measure();ScrollTrigger.refresh()})
motion.addEventListener('change',()=>{
  try{sessionStorage.removeItem('namq-motion')}catch{}
  location.reload()
})

function caption(){
  $('.caption h2').textContent=drinks[drink][+english]
  $('.caption small').textContent=drinks[drink][+!english]
  $('.caption small').dir=english?'rtl':'ltr'
  $('.caption small').lang=english?'ar':'en'
  $('.index b').textContent=pad(drink+1)
  $('.index i span').style.transform='scaleX('+((drink+1)/3)+')'
}
let nextTurn=0
async function change(by){
  world.prepareCups()
  const target=nextTurn+=by
  const incoming=(target%3+3)%3
  const ready=await world.cupReady(incoming)
  if(target!==nextTurn)return
  if(!ready){nextTurn=world.state.turn;return}
  drink=incoming
  world.state.turn=target
  gsap.to(world.state,{slide:target,duration:reduced?0:.85,ease:'power3.inOut',overwrite:'auto',onUpdate:()=>invalid=true})
  caption()
  invalid=true
  if(!reduced)gsap.fromTo('.caption',{opacity:0,y:12},{opacity:1,y:0,overwrite:true,duration:.5,ease:'power3.out'})
}
$('.prev').onclick=()=>change(-1)
$('.next').onclick=()=>change(1)
let touch=null
$('#home').addEventListener('touchstart',e=>touch=e.touches[0],{passive:true})
$('#home').addEventListener('touchend',e=>{
  const t=e.changedTouches[0]
  if(!touch)return
  const dx=t.clientX-touch.clientX,dy=t.clientY-touch.clientY
  if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.7)change(dx<0?1:-1)
  touch=null
},{passive:true})
addEventListener('keydown',e=>{
 if(scrollY<height*.5&&!$('dialog[open]')&&!e.altKey&&!e.metaKey){
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')change(e.key==='ArrowLeft'?-1:1)
 }
})
function showDialog(node){
  lenis.stop()
  node.showModal()
  $('#menu').setAttribute('aria-expanded',String(node===directory))
  if(!reduced)gsap.fromTo(node,{opacity:0},{opacity:1,duration:.28,overwrite:true})
}
$('#menu').onclick=()=>showDialog(directory)
const backup=$('.film-backup')
function showBackup(){
  if(!cinema.open)return
  video.pause()
  video.hidden=true
  backup.hidden=false
  backup.src=mobile?'/phone-v1/namq-anim.webp':'/NAMQ.gif'
}
video.onerror=showBackup
$('.watch').onclick=()=>{
  showDialog(cinema)
  if(video.error)return showBackup()
  video.hidden=false
  video.currentTime=0
  video.play().catch(showBackup)
}
for(const dialog of [cinema,directory]){
 dialog.querySelector('button').onclick=()=>dialog.close()
 dialog.onclose=()=>{
   lenis.start()
   $('#menu').setAttribute('aria-expanded','false')
   if(dialog===cinema){
     video.pause()
     backup.hidden=true
     backup.removeAttribute('src')
   }
 }
}
function jump(y){
  lenis.scrollTo(y,{immediate:reduced,force:true,duration:1.12,easing:t=>1-(1-t)**4})
}
all('a[href^="#"]').forEach(link=>link.onclick=e=>{
 e.preventDefault()
 if(directory.open){directory.close();lenis.start()}
 const hash=link.getAttribute('href')
 const dest=$(hash)
 if(location.hash!==hash)history.pushState(null,'',hash)
 manual=null
 jump(dest.offsetTop)
 dest.tabIndex=-1
 dest.focus({preventScroll:true})
})
addEventListener('popstate',()=>{if(location.hash&&document.getElementById(location.hash.slice(1)))jump(document.getElementById(location.hash.slice(1)).offsetTop)})
$('#lang').onclick=()=>{
  english=!english
  el.dir=english?'ltr':'rtl'
  el.lang=english?'en':'ar'
  $('#lang').textContent=english?'ع':'EN'
  $('#lang').lang=english?'ar':'en'
  texts.forEach(x=>x.textContent=english?x.dataset.en:x.dataset.ar)
  all('.segments button').forEach((b,i)=>b.append(bars[i]))
  for(const [s,ar,en] of [['#menu','القائمة','Menu'],['.close','إغلاق','Close'],['.prev','السابق','Previous'],['.next','التالي','Next'],['header nav','التنقل الرئيسي','Navigation'],['#directory','القائمة','Menu'],['#cinema','فيلم نمق','NAMQ film']]){
    all(s).forEach(b=>b.setAttribute('aria-label',english?en:ar))
  }
  step=-1;caption();film.label();measure();ScrollTrigger.refresh()
}
advance(0)
function advance(p){
 const n=manual??Math.min(2,Math.floor(p*3))
 if(n!==step){
   step=n
   segments.forEach((b,i)=>{b.classList.toggle('active',i===n);b.setAttribute('aria-pressed',String(i===n))})
   $('.narrative h2').textContent=english?segments[n].dataset.en:segments[n].dataset.ar
   $('.detail').textContent=details[n][+english]
   if(!reduced&&scrollY>0)gsap.fromTo('.narrative h2,.detail',{y:15,opacity:.35},{opacity:1,y:0,duration:.38,stagger:.04,overwrite:true})
 }
 film.seek(p,n)
 bars.forEach((b,i)=>b.style.transform='scaleX('+Math.max(0,Math.min(1,3*p-i))+')')
}
segments.forEach((b,i)=>b.onclick=()=>{
  if(reduced)manual=i
  jump(tops[1]+filmLength*((i+.45)/3))
  invalid=true
})
function navigation(y){
 const page=y<tops[1]-height*.42?'home':y<tops[2]-height*.42?'journey':y<tops[4]-height*.42?'selection':'about'
 header.classList.toggle('scrolled',y>height*.13)
 header.classList.toggle('light',y>tops[2]-40&&y<tops[3]-40)
 if(current!==page){
   current=page
   all('nav a').forEach(a=>a.hash==='#'+page?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))
 }
}
let enter
if(!reduced){
  enter=gsap.timeline({paused:true,defaults:{duration:1.15,ease:'power3.out'}})
  enter.from('#title span',{yPercent:12,opacity:0,stagger:.08},0)
       .to(world.state,{intro:1},0)
       .from('.slogan,.bottom',{opacity:0,y:16,stagger:.08,duration:.8},.18)
  gsap.to('#title',{scale:1.28,yPercent:-60,opacity:0,ease:'none',scrollTrigger:{trigger:'#home',start:'top top',end:'bottom 25%',scrub:true}})
  gsap.from('.frames',{scale:.74,yPercent:13,ease:'none',scrollTrigger:{trigger:'#journey',start:'top bottom',end:'top top',scrub:true}})
  all('.feature').forEach(target=>{
    gsap.from(target.querySelectorAll('.copy > *'),{y:62,rotate:1.4,stagger:.12,ease:'power2.out',scrollTrigger:{trigger:target,start:'top 88%',end:'top 12%',scrub:true}})
  })
  gsap.fromTo('.cafe',{yPercent:-6,scale:1.17},{scale:1,yPercent:5,ease:'none',scrollTrigger:{trigger:'#about',start:'top bottom',end:'top top',scrub:true}})
  if(matchMedia('(hover:hover)').matches)all('.controls button,#menu,.watch,.copy a').forEach(button=>{
    const moveX=gsap.quickTo(button,'x',{duration:.35,ease:'power3.out'})
    const moveY=gsap.quickTo(button,'y',{duration:.35,ease:'power3.out'})
    let rect
    button.onpointerenter=()=>rect=button.getBoundingClientRect()
    button.onpointermove=e=>{if(rect){moveX(.18*(e.clientX-rect.left-rect.width/2));moveY(.18*(e.clientY-rect.top-rect.height/2))}}
    button.onpointerleave=()=>{moveX(0);moveY(0)}
  })
}
let lastY=-1
function tick(time,ms){
 if(document.hidden||directory.open||cinema.open)return
 lenis.raf(time*1000)
 const y=Math.max(0,scrollY)
 const changed=lastY!==y||invalid
 if(changed){
   navigation(y)
   if(y<tops[2]&&y>0)advance(Math.max(0,Math.min(1,(y-tops[1])/filmLength)))
 }
 if(y>height*.25&&y<tops[2])film.draw(time)
 if(changed||(!reduced&&(y<height||y>tops[2]-height*1.65&&y<tops[4]))){
   world.frame({home:y/height,selection:(y-tops[2])/height,bakery:(y-tops[3])/height},Math.min(.08,ms/1000))
 }
 lastY=y;invalid=false
}
document.addEventListener('load',()=>invalid=true,true)
gsap.ticker.add(tick)
if(location.hash&&document.getElementById(location.hash.slice(1)))lenis.scrollTo(document.getElementById(location.hash.slice(1)),{immediate:true})
async function reveal(){
  const first=$('#first')
  if(first.decode)await first.decode().catch(()=>{})
  else if(!first.complete)await new Promise(resolve=>{first.onload=first.onerror=resolve})
  if(document.hidden)await new Promise(resolve=>document.addEventListener('visibilitychange',resolve,{once:true}))
  document.body.classList.add('loaded')
  if(enter){
    if(scrollY>height*.5)enter.progress(1)
    else enter.play(0)
  }
  setTimeout(world.prepareCups,350)
}
film.prepare()
reveal()

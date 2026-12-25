import {startScene} from './offscreen.js'
// Coordinates are fractions of the viewport; one world unit is its height at z = 0.
const clamp = x => Math.min(1,Math.max(0,x))
const ease = x => (x=clamp(x), x*x*(3-2*x))
const accents = [
  // name, x, y, height, angle, depth, exposure, blur
  ['leaves', .015,.675,.32,-26,.53,.62,2],
  ['bloom',.099,.69,.145,-19,.58,.94,0],
  ['leaves',.973,.245,.28,178,.58,.63,2.8],
  ['bean',.221,.205,.074,-48,.28,.94,0],
  ['roast',.369,.217,.035,70,-.4,.79,1],
  ['roast',.746,.19,.057,-22,.25,.94,0],
  ['bean',.902,.643,.09,88,.49,.86,.3],
  ['roast',.688,.718,.052,59,.11,.9,0],
  ['bean',.298,.71,.098,67,.48,.92,.75],
  ['bean',.182,.637,.042,-15,.15,.9,1],
  ['roast',.64,.313,.038,-53,-.2,.82,0],
  ['leaves',.96,1.08,.31,-100,.42,.57,2.5],
  ['bean',.046,.365,.134,-85,.72,.66,4],
]
const compact = [
  [-.01,.635,.23],[.079,.646,.1],[1.02,.228,.21],
  [.24,.225,.052],[.09,.304,.027],[.77,.247,.044],[.888,.576,.059],
  [.766,.678,.032],[.265,.64,.052],null,null,null,null
]
const productNames=['iced','ceramic','paper']
// Same mobile test as main.js measure(); phone-v1 holds the light copies.
const phoneAtStart=(innerWidth<=innerHeight||innerWidth<=760)&&!(innerHeight<=530&&innerWidth>innerHeight)
export function createWorld(host, reduced) {
  const items = []
  let displayed=false,backend=null, w,h, mobile, aspect, time=0, mx=0, my=0, tx=0, ty=0
  const state={intro:reduced?1:0, slide:0, turn:0}
  const cam={x:0,y:0,z:2}
  function add(name,z,brightness=1,blur=0,lazy=false) {
    const image=new Image()
    image.alt=''
    image.style.visibility='hidden'
    image.style.filter='brightness('+brightness+')'+(blur?' blur('+blur+'px)':'')
    const item={name,z,brightness,blur,image,ready:false,ratio:1,show:false}
    image.onload=()=>{
      item.ratio=image.naturalWidth/image.naturalHeight
      image.style.width=300*item.ratio+'px'
      image.style.height='300px'
      item.ready=true
      backend?.upload(item)
    }
    item.load=()=>{if(!image.src)image.src=((typeof mobile==='boolean'?mobile:phoneAtStart)?'/phone-v1/':'/')+name+'.webp'}
    host.append(image)
    items.push(item)
    if(!lazy)item.load()
    return item
  }
  const scenery=accents.map(([name,,,,,z,l,b])=>add(name,z,l,b))
  const cups=productNames.map((n,i)=>add(n,0,1,0,i>0))
  const bag=add('bag',0,1,0,true), bread=add('babka',0,1,0,true)
  function resize(width,height,isMobile){
    if(w===width&&h===height&&mobile===isMobile)return
    w=width; h=height; aspect=w/h; mobile=isMobile
    backend?.resize(w,h)
  }
  function position(item,x,y,size,angle,opacity=1,yaw=0){
    if(!item.ready||opacity<.005||size<.002)return
    const d=(2-item.z)/(cam.z-item.z)
    const depth=(1-item.z*.5)
    item.x=(x-.5)*aspect*depth
    item.y=(.5-y)*depth
    item.height=size*depth
    item.angle=angle
    item.alpha=opacity
    item.yaw=yaw
    item.show=true
    if(!displayed){
      const px=(.5+(x-.5)*d)*w, py=(.5+(y-.5)*d)*h, length=h*size*d
      const style=item.image.style
      style.transform='translate3d('+px+'px,'+py+'px,0) translate(-50%,-50%) rotate('+angle+'deg) scale('+length/300+')'
      style.opacity=opacity
    }
  }
  const prepare=()=>{bag.load();bread.load()}
  const prepareCups=()=>cups.forEach(o=>o.load())
  function frame({home,selection,bakery},delta){
    const intro=state.intro
    if(!reduced)time+=delta
    const follow=1-Math.exp(-delta*6)
    mx+=(tx-mx)*follow;my+=(ty-my)*follow
    cam.x=mx*.045;cam.y=-my*.036
    cam.z=2-(reduced?0:.33*ease(home)*ease(-selection)+.05*ease(1-Math.abs(bakery)))
    for(const item of items)item.show=false
    if(home<1){
      const exit=reduced?0:ease(home)
      const fade=1-ease((home-.32)*2.25)
      scenery.forEach((item,i)=>{
        if(mobile&&!compact[i])return
        const [x,y,s]=mobile?compact[i]:accents[i].slice(1,4)
        const phase=time*.61+i*3.1
        const flow=(exit+.36*(1-intro)+.07*Math.sin(state.slide*Math.PI))*(.6+item.z)
        position(item, x+(x-.5)*flow, y-home*.68+(y-.5)*flow+Math.sin(phase)*.008,
          s*Math.min(1,mobile?aspect*1.8:aspect*.83),
          accents[i][4]+state.slide*(i%2?16:-18)+Math.cos(phase)*3+exit*65, fade*intro,Math.sin(phase)*.14)
      })
      const a=state.slide, bob=Math.sin(time*1.25)
      let visible=false
      for(let i=0;i<3;i++){
        const dist=((i-a+1.5)%3+3)%3-1.5
        if(Math.abs(dist)>=1)continue
        const size=mobile?Math.min(.48,aspect*.66):Math.min(.56,aspect*.37)
        const x=.5+dist*(mobile?.72:.48)
        const y=(mobile?.44:.45)+.005*bob-home*(reduced?1:.98)+.03*(1-intro)+.12*dist*dist
        const spin=[11,-9,9][i]+dist*29+exit*31+Math.sin(.83*time)*.85+mx*1.25
        position(cups[i],x,y,size*[1,.8,.95][i]*(.87+.13*intro)*(1-.32*Math.abs(dist)),spin,
          fade*(1-ease(Math.abs(dist))), -mx*.105+dist*.5)
        visible ||= cups[i].show
      }
      if(visible&&!host.classList.contains('has-cup'))host.classList.add('has-cup')
    }
    if(selection> -1.65)prepare()
    if(selection> -1 && bakery<1){
      ;[bag,bread].forEach((item,i)=>{
        const q=i?bakery:selection
        if(Math.abs(q)>=1)return
        const f=reduced?0:q
        const size=mobile?Math.min(.296,aspect*.578):Math.min(.54,aspect*.321)
        position(item,(mobile?.5:.277)-.095*f*f,(mobile?.324:.523)-q+.007*Math.sin(time),
          size*(1-.17*Math.abs(f)),(i?7:-7)+f*27+mx*2,1-ease((Math.abs(q)-.52)*2.3),f*.5+mx*.14)
      })
      scenery.forEach((item,i)=>{
        if(i===1||i===2||i===9||i===10||i===11||i===12)return
        const [x,y,s]=[[.018,.31,.245],[],[],[.094,.8,.072],[.47,.28,.05],[.398,.81,.072],[.49,.68,.07],[.158,.195,.05],[.04,.56,.085]][i]
        const fade=ease((selection+.52)*2.5)*ease((.6-bakery)*2.2)
        const drift=Math.sin(time*.65+i)
        position(item,mobile?x*1.92:x,(mobile?.31:.5)+(y-.5)*(mobile?.5:1)+drift*.012-.09*(selection-.5),
          s*(mobile?.54:1),accents[i][4]+selection*75+drift*7,fade,mx*.22)
      })
    }
    if(backend)backend.render(cam,delta,mx,time)
    if(!displayed)for(const item of items)item.image.style.visibility=item.show?'visible':'hidden'
  }
  if(!reduced){
    window.addEventListener('pointermove',e=>{
      if(e.pointerType==='mouse'){tx=e.clientX/w*2-1;ty=e.clientY/h*2-1}
    },{passive:true})
    // Let the first photographic composition paint before GPU initialization.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
     try{
      backend=startScene(host,items,()=>{
        displayed=true
        for(const item of items)item.image.style.display='none'
      },()=>{
        displayed=false
        backend=null
        for(const item of items)item.image.style.display=''
      })
      if(backend){backend.resize(w,h);items.filter(item=>item.ready).forEach(backend.upload)}
     }catch{backend=null}
    }))
  }
  const cupReady=async i=>{
    const cup=cups[i]
    if(cup.ready)return true
    await cup.image.decode().catch(()=>{})
    return cup.image.naturalWidth>0
  }
  return {frame,resize,state,prepareCups,cupReady}
}

// Only one transform buffer may be in flight. Slow GPUs skip obsolete poses
// rather than letting input and rendering drift apart.
export function startScene(host,items,onDisplay,onStop){
  const canvas=document.createElement('canvas')
  if(!canvas.transferControlToOffscreen||!window.createImageBitmap||!window.Worker)return null
  const worker=new Worker(new URL('./scene.worker.js',import.meta.url),{type:'module'})
  const requested=new Set(), uploaded=new Set()
  let buffer=new ArrayBuffer(items.length*7*4),active=false,shown=false,ended=false,elapsed=0
  let pending=null,empty=false,dispatched=0
  const stop=()=>{
    if(ended)return
    ended=true
    worker.terminate()
    canvas.remove()
    onStop()
  }
  worker.onerror=stop
  const offscreen=canvas.transferControlToOffscreen()
  worker.postMessage({canvas:offscreen,items:items.map(({name,z,brightness,blur})=>({name,z,brightness,blur}))},[offscreen])
  worker.onmessage=({data})=>{
    if(ended)return
    if(data==='unavailable')return stop()
    if(data==='ready'){active=true;return}
    buffer=data.buffer
    if(!shown){
      shown=true
      host.append(canvas)
      onDisplay()
    }
    if(pending)render(...pending)
  }
  function resize(width,height){
    canvas.style.width=width+'px'
    canvas.style.height=height+'px'
    worker.postMessage({width,height,dpr:devicePixelRatio})
  }
  async function upload({name,image}){
    if(requested.has(name))return
    requested.add(name)
    try{
      const texture=await createImageBitmap(image,{imageOrientation:'flipY',premultiplyAlpha:'none'})
      if(ended){texture.close();return}
      worker.postMessage({name,texture},[texture])
      uploaded.add(name)
    }catch{stop()}
  }
  function render(cam,delta,mx,time){
    elapsed+=delta
    if(!active)return
    if(!buffer){
      // A suspended or lost worker must not leave the last cup over the film.
      if(performance.now()-dispatched>900)return stop()
      pending=[cam,0,mx,time]
      return
    }
    pending=null
    const clear=!items.some(item=>item.show)
    if(clear&&empty)return
    empty=clear
    const values=new Float32Array(buffer)
    let cursor=0
    for(const item of items){
      values[cursor++]=item.show?1:0
      if(!item.show)continue
      if(!uploaded.has(item.name))return
      values[cursor++]=item.x
      values[cursor++]=item.y
      values[cursor++]=item.height
      values[cursor++]=item.angle
      values[cursor++]=item.alpha
      values[cursor++]=item.yaw
    }
    dispatched=performance.now()
    worker.postMessage({buffer,cam,delta:elapsed,mx,time},[buffer])
    buffer=null
    elapsed=0
  }
  return {resize,render,upload}
}

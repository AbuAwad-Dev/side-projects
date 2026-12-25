import {renderer} from './renderer.js'

let engine,objects
const fields=['x','y','height','angle','alpha','yaw']
self.onmessage=({data})=>{
  if(data.canvas){
    const {canvas}=data
    const context=canvas.getContext('webgl2',{alpha:true,antialias:false,powerPreference:'low-power',failIfMajorPerformanceCaveat:true})
    if(!context){postMessage('unavailable');return}
    canvas.addEventListener('webglcontextlost',()=>postMessage('unavailable'))
    objects=data.items
    engine=renderer(canvas,context,objects)
    postMessage('ready')
  }else if(engine&&data.texture){
    for(const item of objects){
      if(item.name!==data.name)continue
      item.image=data.texture
      item.ratio=item.image.width/item.image.height
      engine.upload(item)
    }
    data.texture.close()
  }else if(engine&&data.width){
    engine.resize(data.width,data.height,data.dpr)
  }else if(engine&&data.buffer){
    const now=performance.now()
    const values=new Float32Array(data.buffer)
    let cursor=0
    for(const item of objects){
      item.show=!!values[cursor++]
      if(item.show)for(const field of fields)item[field]=values[cursor++]
    }
    engine.render(data.cam,data.delta,data.mx,data.time)
    postMessage({buffer:data.buffer,draw:performance.now()-now},[data.buffer])
  }
}

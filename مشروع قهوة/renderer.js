import {WebGLRenderer,Scene,PerspectiveCamera,Mesh,PlaneGeometry,Texture,ShaderMaterial,SRGBColorSpace,Vector3} from 'three'

const vertexShader=`
  varying vec2 vUv;
  varying vec3 n;
  uniform float depth;
  void main(){
    vUv=uv;
    vec3 p=position;
    // A curved relief keeps the printed artwork registered to the front surface.
    float bend=p.x*p.x+0.25*p.y*p.y;
    p.z-=bend*depth;
    n=normalize(normalMatrix*vec3(2.0*p.x*depth,0.5*p.y*depth,1.0));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
const fragmentShader=`
  varying vec2 vUv;
  varying vec3 n;
  uniform vec3 key;
  uniform sampler2D photo;
  uniform float opacity, exposure, focus;
  void main(){
    vec4 shot=texture2D(photo,vUv,focus);
    if(shot.a<.012)discard;
    vec3 norm=normalize(n);
    float diffuse=max(dot(norm,key),0.);
    float glint=pow(max(0.,dot(reflect(-key,norm),vec3(0,0,1))),27.);
    vec3 tone=shot.rgb*(.81+.25*diffuse)*exposure+glint*vec3(.056,.039,.021);
    vec2 edge=min(vUv,1.-vUv);
    float a=focus>1.?smoothstep(0.,.105,min(edge.x,edge.y)):1.;
    gl_FragColor=vec4(tone,shot.a*opacity*a);
    #include <colorspace_fragment>
  }
`
export function renderer(canvas,context,items){
  const gpu=new WebGLRenderer({canvas,context,alpha:true,antialias:false})
  const scene=new Scene()
  const camera=new PerspectiveCamera(2*Math.atan(.25)*180/Math.PI,1,.1,8)
  const key=new Vector3()
  const geo=new PlaneGeometry(1,1,26,14)
  const maps=new Map()
  function upload(item){
    let tex=maps.get(item.name)
    if(!tex){
      tex=new Texture(item.image)
      tex.colorSpace=SRGBColorSpace
      tex.needsUpdate=true
      gpu.initTexture(tex)
      maps.set(item.name,tex)
    }
    const bean=item.name==='bean'||item.name==='roast'
    const material=new ShaderMaterial({vertexShader,fragmentShader,transparent:true,depthWrite:false,
      uniforms:{photo:{value:tex},key:{value:key},depth:{value:bean?.95:.32},
        exposure:{value:Math.pow(item.brightness,2)},focus:{value:Math.log2(1+item.blur*1.8)},opacity:{value:1}}})
    const mesh=new Mesh(geo,material)
    mesh.renderOrder=Math.round(item.z*100)
    item.mesh=mesh
    scene.add(mesh)
  }
  items.filter(i=>i.ready).forEach(upload)
  let quality=1,w,h, dpr=1,cost=0, count=0, last=false
  function resize(width,height,pixelRatio=dpr){
    dpr=pixelRatio
    w=width;h=height
    const ratio=Math.min(dpr,1.75,Math.sqrt(2900000/w/h))*quality
    gpu.setPixelRatio(ratio)
    gpu.setSize(w,h,false)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
  }
  function render(cam,dt,mx,time){
    let active=false
    for(const item of items){
      if(!item.mesh)continue
      const {mesh,x,y,height,z,angle,alpha,yaw,ratio}=item
      mesh.visible=item.show
      if(!item.show)continue
      active=true
      mesh.position.set(x,y,z)
      mesh.rotation.set(0,yaw,-angle*Math.PI/180,'ZYX')
      mesh.scale.set(height*ratio,height,height*.47)
      mesh.material.uniforms.opacity.value=alpha
    }
    if(!active&&!last)return
    last=active
    camera.position.set(cam.x,cam.y,cam.z)
    camera.lookAt(0,0,0)
    key.set(-.48+mx*.44+.12*Math.cos(time*.7),.44,1).normalize()
    gpu.render(scene,camera)
    if(dt>0&&dt<.08){
      cost+=dt
      if(++count>=100){
        if(cost>2.14 && quality>.69){quality*=.82;resize(w,h)}
        else if(cost<1.51&&quality<.95){quality=Math.min(1,quality+.08);resize(w,h)}
        cost=0;count=0
      }
    }
  }
  return {resize,render,upload}
}

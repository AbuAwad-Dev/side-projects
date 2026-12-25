import * as THREE from 'three'
function handset(aspect) {
  const shape = new THREE.Shape(),
    w = aspect * 0.488,
    h = 0.489,
    r = 0.069
  shape.moveTo(-w + r, -h)
  shape.lineTo(w - r, -h)
  shape.absarc(w - r, -h + r, r, -Math.PI / 2, 0)
  shape.lineTo(w, h - r)
  shape.absarc(w - r, h - r, r, 0, Math.PI / 2)
  shape.lineTo(-w + r, h)
  shape.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI)
  shape.lineTo(-w, -h + r)
  shape.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5)
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.037,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    bevelSegments: 3,
  }).center()
}

const vertexShader = `
varying vec2 vUv;
varying vec3 vN;
void main(){
 vUv = uv;
 vN = normalMatrix * normal;
 gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
}`
const fragmentShader = `
uniform sampler2D photo;
uniform float alpha,light,contact;
varying vec2 vUv;
varying vec3 vN;
void main(){
 vec4 texel = texture2D(photo, vUv);
 if(texel.a<.01) discard;
 vec3 N = normalize(vN);
 float key = dot(N,normalize(vec3(light,.45,.88)));
 float shine = pow(max(key,0.),16.);
 vec3 rgb = texel.rgb * (.91+.12*key) + vec3(.014,.022,.025)*shine;
 rgb *= 1.-contact*(1.-smoothstep(.24,.63,vUv.y));
 gl_FragColor = vec4(rgb,texel.a*alpha);
 #include <colorspace_fragment>
}`

// Depth is reconstructed on subdivided photo surfaces. We restrict yaw so no unseen label is invented.
function relief(name, aspect) {
  const round = ['orange', 'berry', 'apple', 'tomato', 'strawberry'].includes(name)
  const cylinder = ['pepsi', 'milk'].includes(name)
  const g = new THREE.PlaneGeometry(aspect, 1, 40, 32)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = (pos.getX(i) * 2) / aspect,
      y = pos.getY(i) * 2
    let z = Math.sqrt(Math.max(0, 1 - x * x - (round ? y * y : 0)))
    if (cylinder) z *= 1 - Math.pow(y, 12)
    pos.setZ(i, z * (round ? 0.135 : cylinder ? 0.104 : 0.047))
  }
  g.computeVertexNormals()
  return g
}
export function makeStage(el, images, record = false) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    preserveDrawingBuffer: record,
  })
  const renderer = context ? new THREE.WebGLRenderer({ canvas, context, alpha: true }) : null
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 15000)
  const world = new THREE.Scene(),
    objects = new Map(),
    textures = new Map(),
    geos = new Map()
  let w,
    h,
    dist,
    quality,
    zoom,
    camX,
    camY,
    light,
    order = 0
  if (renderer) {
    el.append(canvas)
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault()
      el.classList.add('lost')
    })
    canvas.addEventListener('webglcontextrestored', () => {
      el.classList.remove('lost')
      window.dispatchEvent(new Event('resize'))
    })
    for (const [key, img] of Object.entries(images)) {
      const tex = new THREE.Texture(img)
      tex.colorSpace = THREE.SRGBColorSpace
      tex.needsUpdate = true
      textures.set(key, tex)
    }
  }
  // Upload at most one decoded texture between frames before the first close-up.
  const pending = ['basket', 'front', '15', '11', '12', '14', '13', 'rice', 'tomato']
  let warming
  function warm() {
    if (!renderer || !pending.length) return
    renderer.initTexture(textures.get(pending.shift()))
    warming = window.setTimeout(warm, 76)
  }
  function resize(width, height, q) {
    w = width
    h = height
    quality = q
    dist = (h * 0.5) / Math.tan(Math.PI / 10)
    camera.aspect = w / h
    camera.far = dist * 15
    camera.updateProjectionMatrix()
    renderer?.setPixelRatio(q)
    renderer?.setSize(w, h)
  }
  function begin(z = 1, x = 0, y = 0, l = -0.45) {
    order = 0
    zoom = z
    camX = x
    camY = y
    light = l
    camera.position.set(x, -y, dist / z)
    for (const obj of objects.values()) obj.drawn = false
  }
  function create(id, key) {
    const img = images[key],
      aspect = img.width / img.height
    const phone = Number.isFinite(+key)
    const flat = phone || ['basket', 'front'].includes(key)
    const obj = { aspect }
    if (renderer) {
      const opts = { transparent: true, depthWrite: false, depthTest: false }
      const mat = flat
        ? new THREE.MeshBasicMaterial({ ...opts, map: textures.get(key) })
        : new THREE.ShaderMaterial({
            ...opts,
            uniforms: {
              photo: { value: textures.get(key) },
              alpha: { value: 1 },
              light: { value: 0 },
              contact: { value: 0 },
            },
            vertexShader,
            fragmentShader,
          })
      if (!geos.has(key)) geos.set(key, flat ? new THREE.PlaneGeometry(aspect, 1) : relief(key, aspect))
      obj.mesh = new THREE.Mesh(geos.get(key), mat)
      if (phone) {
        obj.body = new THREE.Mesh(
          handset(aspect),
          new THREE.MeshBasicMaterial({ ...opts, color: 0x41565e }),
        )
        world.add(obj.body)
      }
      world.add(obj.mesh)
    } else {
      obj.dom = img.cloneNode()
      el.append(obj.dom)
    }
    objects.set(id, obj)
    return obj
  }
  // Coordinates are authored in the reference viewport. Perspective, dolly and cursor offset are shared.
  function draw(id, key, x, y, size, roll = 0, z = 0, alpha = 1, yaw = 0, pitch = 0, contact = 0) {
    if (alpha <= 0.002 || size < 0.5) return
    const obj = objects.get(id) || create(id, key)
    obj.drawn = true
    const s = 1 - (z * h) / dist,
      d = (roll * Math.PI) / 180
    if (renderer) {
      const mesh = obj.mesh
      mesh.visible = true
      mesh.position.set((x - w / 2) * s, (h / 2 - y) * s, z * h)
      mesh.scale.setScalar(s * size)
      mesh.rotation.set(pitch, yaw, -d, 'ZXY')
      const mat = mesh.material
      if (mat.uniforms) {
        mat.uniforms.light.value = light
        mat.uniforms.alpha.value = alpha
        mat.uniforms.contact.value = contact
      } else mat.opacity = alpha
      if (obj.body) {
        const body = obj.body
        body.visible = true
        body.position.copy(mesh.position)
        body.rotation.copy(mesh.rotation)
        body.scale.copy(mesh.scale)
        body.translateZ(-0.025 * s * size)
        body.renderOrder = order++
        body.material.opacity = alpha
      }
      mesh.renderOrder = order++
    } else {
      const factor = s / (1 / zoom - (z * h) / dist)
      Object.assign(obj.dom.style, {
        width: size * obj.aspect + 'px',
        height: size + 'px',
        visibility: 'visible',
        opacity: alpha,
        zIndex: order++,
        transform: `translate3d(${w / 2 + (x - w / 2 - camX / s) * factor}px,${h / 2 + (y - h / 2 - camY / s) * factor}px,0) translate(-50%,-50%) perspective(1100px) scale(${factor}) rotate(${roll}deg) rotateY(${yaw}rad) rotateX(${pitch}rad)`,
      })
    }
  }
  function end() {
    for (const obj of objects.values())
      if (!obj.drawn) {
        if (obj.dom) obj.dom.style.visibility = 'hidden'
        else {
          obj.mesh.visible = false
          if (obj.body) obj.body.visible = false
        }
      }
    renderer?.render(world, camera)
  }
  function dispose() {
    clearTimeout(warming)
    world.traverse((obj) => {
      obj.geometry?.dispose()
      obj.material?.dispose()
    })
    for (const t of textures.values()) t.dispose()
    renderer?.dispose()
    el.replaceChildren()
  }
  return {
    warm,
    resize,
    draw,
    begin,
    end,
    dispose,
    get quality() {
      return quality
    },
    get gpu() {
      return !!renderer
    },
  }
}

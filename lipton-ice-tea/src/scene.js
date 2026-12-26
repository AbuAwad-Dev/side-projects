import * as T from "three";
import { clamp, ease, story } from "./catalog.js";

const vertexShader = `
varying vec2 v;
void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
const backdrop = `
varying vec2 v;
uniform sampler2D src,dest;
uniform float phase,aspect,zoom,variant,shade;
uniform vec3 tint;
void main(){
 float edge=v.x+sin(v.y*6.+phase*7.)*.085+sin(v.y*19.-phase*8.)*.035-1.5*phase+.25;
 float wave=sin(phase*3.14159)*exp(-abs(edge)*5.);
 vec2 st=v+wave*.08*vec2(cos(19.*v.y+phase*12.),sin(12.*v.x-phase*12.));
 vec2 crop=vec2(min(1.,aspect/1.55),min(1.,1.55/aspect));
 vec2 uv=(st-.5)*crop/(1.+zoom)+.5;
 uv.x-=.29*(1.-crop.x);
 uv+=vec2(.018*sin(variant),.016*cos(variant))*min(zoom*10.,1.);
 vec3 col=mix(texture2D(src,uv).rgb,texture2D(dest,uv).rgb,1.-smoothstep(-.1,.1,edge));
 col=mix(col,col*tint,0.32);
 float dark=smoothstep(.34,.92,v.x)*.22+.22*smoothstep(.73,1.,v.y)+.4*(1.-smoothstep(.01,.22,v.y));
 if(aspect<1.) dark+=.3*(1.-smoothstep(.24,.62,v.y));
 gl_FragColor=vec4(col*(1.-dark)*shade+vec3(.3,.14,.016)*wave,1.);
 #include <colorspace_fragment>
}`;
const fillShader = `
varying vec2 v;
uniform sampler2D ice,tea;
uniform float fill,opacity;
void main(){
 float surface=fill*1.1-.05+sin(17.*v.x+fill*20.)*.014*sin(fill*3.14);
 vec4 a=texture2D(ice,v);
 vec4 b=texture2D(tea,v+vec2(.006*sin(v.y*32.+fill*40.)*sin(fill*3.14),0.));
 gl_FragColor=mix(a,b,smoothstep(-.012,.012,surface-v.y));
 gl_FragColor.a*=opacity;
 #include <colorspace_fragment>
}`;
const mix = T.MathUtils.lerp;
const textureLoader = new T.TextureLoader();
const unit = new T.PlaneGeometry();
const uniforms = (values) =>
  Object.fromEntries(
    Object.entries(values).map(([k, value]) => [k, { value }]),
  );
const path = (name) => "./" + name + ".webp";

async function texture(name) {
  const map = await textureLoader.loadAsync(path(name));
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

// Revolve the photographed silhouette and project the front label onto the curved surface.
function packageMesh(map, flavor, lid) {
  const sample = document.createElement("canvas");
  const w = (sample.width = 180),
    h = (sample.height = 240);
  const ctx = sample.getContext("2d");
  ctx.drawImage(map.image, 0, 0, w, h);
  const rgba = ctx.getImageData(0, 0, w, h).data;
  const ratio = map.image.width / map.image.height;
  const points = [];
  for (let y = h - 1; y >= 0; y -= 2) {
    let l = 0,
      r = w - 1;
    while (l < w / 2 && rgba[(y * w + l) * 4 + 3] < 170) l++;
    while (r > w / 2 && rgba[(y * w + r) * 4 + 3] < 170) r--;
    const rad = Math.max(0.18, ((r - l) / w) * 0.5);
    points.push(new T.Vector2(rad * ratio, (h - 1 - y) / (h - 2) - 0.5));
  }
  function surface(profile) {
    const geo = new T.LatheGeometry(profile, 96);
    const { position, uv } = geo.attributes;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(
        i,
        0.5 + (position.getX(i) / ratio) * 0.986,
        position.getY(i) * 0.996 + 0.5,
      );
    }
    return geo;
  }
  const split = flavor.bottle ? points.length - 10 : points.length - 1;
  const geo = surface(points.slice(0, split + 1));
  const material = new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.0015,
    roughness: 0.39,
    metalness: 0.08,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.38,
  });
  const object = new T.Group();
  const body = new T.Mesh(geo, material);
  object.add(body);
  const radius = flavor.bottle ? points.at(-4).x : ratio * 0.43;
  const cap = new T.Group();
  cap.position.y = 0.499;
  object.add(cap);
  const lidMaterial = flavor.bottle
    ? new T.MeshStandardMaterial({
        color: new T.Color(
          ctx
            .getImageData(w / 2, 10, 1, 1)
            .data.slice(0, 3)
            .reduce((rgb, v) => rgb * 256 + v, 0),
        ),
      })
    : new T.MeshStandardMaterial({ map: lid, roughness: 0.29 });
  const top = new T.Mesh(new T.CircleGeometry(radius, 80), lidMaterial);
  top.rotation.x = -Math.PI / 2;
  cap.add(top);
  const metal = new T.MeshStandardMaterial({
    color: 0xeeeeee,
    metalness: 0.28,
    roughness: 0.29,
  });
  const rim = new T.Mesh(new T.TorusGeometry(radius, 0.004, 8, 80), metal);
  rim.rotation.x = Math.PI / 2;
  cap.add(rim);
  if (flavor.bottle) {
    rim.visible = false;
    const closure = new T.Mesh(surface(points.slice(split)), material);
    closure.position.y = -0.499;
    cap.add(closure);
    const neck = new T.Mesh(
      new T.CylinderGeometry(
        radius * 0.84,
        points[split].x,
        0.035,
        48,
        1,
        true,
      ),
      metal,
    );
    neck.position.y = points[split].y + 0.017;
    object.add(neck);
    const mouth = new T.Mesh(
      new T.CircleGeometry(radius * 0.84, 48),
      new T.MeshBasicMaterial({ color: 0x401808 }),
    );
    mouth.rotation.x = -Math.PI / 2;
    mouth.position.y = points[split].y + 0.034;
    object.add(mouth);
  }
  const hole = new T.Mesh(
    new T.CircleGeometry(radius * 0.31, 32),
    new T.MeshBasicMaterial({ color: 0x311403 }),
  );
  hole.rotation.x = -Math.PI / 2;
  hole.position.set(0, 0.002, radius * 0.56);
  cap.add(hole);
  const tab = new T.Group();
  const ring = new T.Mesh(
    new T.TorusGeometry(radius * 0.236, radius * 0.05, 10, 40),
    metal,
  );
  ring.rotation.x = Math.PI / 2;
  ring.scale.y = 1.26;
  ring.position.z = -radius * 0.43;
  const hinge = new T.Mesh(
    new T.BoxGeometry(radius * 0.22, 0.008, radius * 0.22),
    metal,
  );
  hinge.position.z = -radius * 0.105;
  tab.add(ring, hinge);
  tab.position.y = 0.004;
  cap.add(tab);
  tab.visible = false;
  return {
    object,
    open(value, release) {
      hole.scale.set(value, value * 0.78, value);
      hole.visible = !flavor.bottle && value > 0;
      tab.visible = !flavor.bottle && value > 0 && release < 1;
      tab.scale.setScalar(value * (1 - release));
      tab.rotation.x = value * (1 - release) * 0.86;
      cap.position.y = 0.499 + (flavor.bottle ? value * 0.12 : 0);
      if (flavor.bottle) {
        cap.visible = release < 1;
        cap.rotation.y = value * 1.9 + release * 2;
        cap.position.x = release * 0.38;
        cap.position.y += release * 0.63;
      }
    },
    dispose() {
      object.traverse((m) => {
        if (m.isMesh) {
          m.geometry.dispose();
          m.material.dispose();
        }
      });
    },
  };
}

export async function createScene(mount) {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.z = 15;
  const sun = new T.DirectionalLight(0xfff6e6, 1.54);
  scene.add(new T.HemisphereLight(0xfffafa, 0xffecd4, 1.4), sun);
  const bg = uniforms({
    src: null,
    dest: null,
    phase: 0,
    aspect: 1,
    zoom: 0,
    variant: 0,
    tint: new T.Color(),
    shade: 1,
  });
  const screen = new T.Mesh(
    unit,
    new T.ShaderMaterial({
      uniforms: bg,
      vertexShader,
      fragmentShader: backdrop,
    }),
  );
  screen.position.z = -10;
  scene.add(screen);
  let width,
    mobile,
    ratio,
    slow = 0;
  function resize() {
    const height = mount.clientHeight;
    const aspect = mount.clientWidth / height;
    width = 10 * aspect;
    mobile = aspect <= 1 || (mount.clientWidth <= 760 && height > 650);
    ratio = Math.min(devicePixelRatio, 1.75, 2000 / mount.clientWidth);
    renderer.setPixelRatio(ratio);
    renderer.setSize(mount.clientWidth, height, false);
    Object.assign(camera, {
      left: -width / 2,
      right: width / 2,
      top: 5,
      bottom: -5,
    });
    camera.updateProjectionMatrix();
    bg.aspect.value = aspect;
    screen.scale.set(width, 10, 1);
  }
  resize();
  new ResizeObserver(resize).observe(mount);
  const shared = new Map();
  function get(key) {
    if (!shared.has(key))
      shared.set(
        key,
        texture(key).catch((e) => {
          shared.delete(key);
          throw e;
        }),
      );
    return shared.get(key);
  }
  const products = new Map();
  let active, previous;
  async function prepare(f) {
    const keys = [
      "p" + f.id,
      "w" + f.world,
      "lid",
      ...f.fruits.map((i) => "f" + i),
    ];
    const [map, world, lid] = await Promise.all(keys.map(get));
    if (!products.has(f.id))
      products.set(f.id, { f, world, keys, mesh: packageMesh(map, f, lid) });
    return products.get(f.id);
  }
  const essentials = ["f8", "f10", "f11", "splash"];
  const [leaf, ice, drop, splash] = await Promise.all(essentials.map(get));
  const sprites = [];
  function plane(map, z) {
    const mesh = new T.Mesh(
      unit,
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    );
    mesh.position.z = z;
    scene.add(mesh);
    return mesh;
  }
  const shadowOpacity = { value: 0 };
  const shadow = new T.Mesh(
    unit,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader,
      uniforms: { intensity: shadowOpacity },
      fragmentShader: `varying vec2 v;
 uniform float intensity;
 void main(){vec2 d=v-.5;gl_FragColor=vec4(.16,.026,.0,intensity*exp(-dot(d,d)*20.));}`,
    }),
  );
  scene.add(shadow);
  const wave = plane(splash, 4);
  const ribbon = plane(splash, -2);
  for (let i = 0; i < 36; i++)
    sprites.push(plane(i < 8 ? leaf : drop, i % 3 === 0 ? 2 : -1));
  const glassUniforms = uniforms({ ice: null, tea: null, fill: 0, opacity: 0 });
  const glass = new T.Mesh(
    unit,
    new T.ShaderMaterial({
      uniforms: glassUniforms,
      vertexShader,
      fragmentShader: fillShader,
      transparent: true,
      depthWrite: false,
    }),
  );
  glass.position.z = 2.3;
  scene.add(glass);
  const fallingIce = Array.from({ length: 3 }, () => plane(ice, 2.42));
  const stream = plane(null, 2.5);
  glass.visible = stream.visible = false;
  let drinkReady = false;
  function loadGlass() {
    return Promise.all(["glass", "empty", "flow"].map(get)).then(
      ([tea, empty, flow]) => {
        glassUniforms.ice.value = empty;
        glassUniforms.tea.value = tea;
        stream.material.map = flow;
        drinkReady = true;
      },
    );
  }
  const pool = [
    ...essentials,
    "glass",
    "empty",
    "flow",
    "lid",
    ...Array.from({ length: 16 }, (_, i) => "f" + i),
  ];
  function prune() {
    const keep = new Set([...pool, ...active.keys, ...(previous?.keys ?? [])]);
    for (const [id, item] of products) {
      if (item !== previous && item !== active) {
        item.mesh.dispose();
        products.delete(id);
      }
    }
    for (const [key, value] of shared) {
      if (!keep.has(key)) {
        shared.delete(key);
        value.then((t) => t.dispose());
      }
    }
  }
  function show(item) {
    if (previous) scene.remove(previous.mesh.object);
    previous = active === item ? null : active;
    active = item;
    scene.add(item.mesh.object);
    bg.src.value = previous?.world ?? item.world;
    bg.dest.value = item.world;
    const f = item.f;
    const indices = [
      f.fruits.at(-1),
      10,
      8,
      f.fruits[0],
      8,
      10,
      f.fruits.at(-1),
      10,
    ];
    item.maps = indices.map((id) =>
      id === 10 ? ice : id === 8 ? leaf : item.fruitMaps.get(id),
    );
  }
  function settle() {
    if (previous) scene.remove(previous.mesh.object);
    previous = null;
    bg.src.value = active.world;
    prune();
  }
  const coords = [
    [0.448, 0.673, 1.67, -0.3],
    [0.157, 0.35, 1.15, 0.42],
    [0.476, 0.236, 0.93, -0.43],
    [0.193, 0.736, 1.37, 0.25],
    [0.19, 0.52, 0.77, 1.6],
    [0.444, 0.425, 0.74, -0.22],
    [0.1, 0.76, 1.56, 0.7],
    [0.51, 0.81, 0.9, 0.14],
  ];
  function frame({ time, p, x, y, drag, phase, intro, reduce }, dt) {
    if (!active) return;
    if (dt > 27 && dt < 150) slow++;
    else slow = Math.max(0, slow - 1);
    if (slow > 25 && ratio > 0.8) {
      ratio *= 0.82;
      renderer.setPixelRatio(ratio);
      slow = 0;
    }
    const { macro, opening, scatter, pour, glass: cup, fill, exit } = story(p);
    const sw = previous ? Math.sin(phase * Math.PI) : 0;
    const current = previous && phase < 0.5 ? previous : active;
    const f = current.f;
    const t = reduce ? 0 : time;
    bg.phase.value = phase;
    bg.variant.value = f.id;
    bg.zoom.value =
      0.13 * macro + 0.1 * opening + 0.06 * sw + (f.id % 5) * 0.018;
    bg.shade.value = 1 - 0.26 * exit - (f.bright ? 0.24 : 0);
    bg.tint.value.setHSL((f.id * 0.618) % 1, 0.74, 0.76);
    sun.position.set(-3 + x * 6, 4 + y * 2, 5);
    const base = mobile ? 3.84 : Math.min(6.67, width * 0.45);
    const center = mobile ? 0 : -width * 0.18;
    const resting = mobile ? 1.76 : 0.06;
    camera.zoom = 1 + 0.09 * macro + 0.08 * scatter + 0.055 * sw;
    camera.position.x = center * (1 - 1 / camera.zoom);
    camera.position.y = resting * (1 - 1 / camera.zoom);
    camera.updateProjectionMatrix();
    const product = current.mesh.object;
    if (previous) previous.mesh.object.visible = current === previous;
    active.mesh.object.visible = current === active;
    const openingAngle = f.bottle ? 0.43 : 1.06;
    const idle = reduce ? 0 : Math.sin(t * 1.36) * 0.065;
    const end = ease(0.76, 0.86, p);
    const scale =
      base *
      (1 +
        macro * 1.42 +
        opening * 0.89 -
        scatter * 0.29 -
        pour * 0.4 -
        end * 0.18 +
        intro * 1.7 -
        sw * 0.17) *
      (1 - exit);
    const pourX = mobile ? -0.78 : -width * 0.293;
    const px = mix(
      center + x * 0.18 + sw * 0.55 + end * (mobile ? -0.86 : -1.23),
      pourX,
      pour,
    );
    const py = mix(
      resting +
        idle -
        y * 0.08 -
        opening * base * (f.bottle ? 0.76 : 0.48) -
        end * 0.63,
      mobile ? 2.66 : 2.44,
      pour,
    );
    const tilt = mix(
      -0.205 +
        0.055 * Math.sin(t * 0.85) +
        scatter * 0.55 +
        opening * 0.22 +
        intro * 0.31,
      -1.98,
      pour,
    );
    product.position.set(px, py, 0);
    shadow.position.set(px + 0.24 - x * 0.15, py - 0.31, -2.6);
    shadow.scale.set(scale * 0.79, scale * 1.52, 1);
    shadow.rotation.z = tilt;
    shadowOpacity.value = 0.25 * (1 - exit) * (1 - sw);
    product.scale.setScalar(Math.max(0.0001, scale));
    product.rotation.set(
      0.045 + opening * openingAngle + y * 0.07,
      drag +
        x * 0.1 +
        0.19 * Math.sin(p * 14) +
        sw * (phase < 0.5 ? 0.45 : -0.45),
      tilt,
      "ZXY",
    );
    current.mesh.open(ease(0.35, 0.398, p), ease(0.41, 0.478, p));
    const blast = 1 + scatter * 0.22 - sw * 0.68;
    for (let i = 0; i < sprites.length; i++) {
      const sprite = sprites[i];
      const detail = i < 8;
      const seed = i * 13.742 + f.id * 0.71;
      const [u, v, s, rot] = coords[i % 8];
      const angle = seed + sw * 2.6 + scatter * 0.68;
      let a = detail
        ? (u - 0.32) * (mobile ? 9 : Math.min(width, 21))
        : Math.cos(angle) * (1.4 + (i % 8) * 0.4);
      let b = detail
        ? (0.5 - v) * (mobile ? 6.45 : 10)
        : Math.sin(angle) * (1.8 + (i % 6) * 0.48);
      const depth = i % 3 === 0 ? 1 : -1;
      const turn =
        sw * 1.9 + scatter * (i % 2 ? 0.88 : -0.57) + (f.id % 6) * 0.052;
      const ox = mix(
        a * Math.cos(turn) - b * Math.sin(turn),
        Math.sin(i * 2.37 + turn) * Math.min(width * 0.255, 3.6),
        scatter * 0.76,
      );
      const oy = mix(
        a * Math.sin(turn) + b * Math.cos(turn),
        Math.cos(i * 2.37 + turn) * 2.65,
        scatter * 0.76,
      );
      const sparkle = f.groups.includes("sparkling");
      sprite.position.x =
        center + ox * blast + depth * x * 0.36 + 0.11 * Math.cos(seed + t);
      sprite.position.y =
        resting +
        oy * blast +
        depth * y * 0.3 +
        0.13 * Math.sin(seed + t * 1.3) +
        (sparkle && !detail ? ((t * 0.6 + i) % 3) - 1.5 : 0);
      sprite.rotation.z =
        rot + Math.sin(t + seed) * 0.15 + turn + scatter * depth;
      const size = detail
        ? s * (mobile ? 0.67 : 1) * (i > 5 ? scatter : 1)
        : 0.034 + (i % 7) * 0.019;
      sprite.scale.setScalar(
        size * (1 + scatter * (depth > 0 ? 0.52 : -0.14)) * (1 - intro * 0.8),
      );
      sprite.material.opacity =
        (1 - 0.77 * macro) *
        (1 - 0.65 * opening) *
        (1 - 0.65 * cup) *
        (1 - exit) *
        (detail ? 1 : 0.88);
      if (detail) sprite.material.map = current.maps[i];
      sprite.visible = size > 0.001;
    }
    ribbon.position.set(center, -0.2 + resting, -2);
    ribbon.scale.set(mobile ? 7 : width * 0.79, 4.45, 1);
    ribbon.rotation.z = 0.09 + scatter * 0.4;
    ribbon.material.opacity = clamp(scatter + sw + intro);
    ribbon.visible = ribbon.material.opacity > 0.001;
    wave.visible = sw > 0;
    wave.position.set((phase - 0.5) * width * 2, 0, 4);
    wave.rotation.z = 1.25;
    wave.scale.set(19, 12, 1);
    wave.material.opacity = sw;
    glass.visible = drinkReady && cup > 0.01;
    const cupHeight = (mobile ? 3.05 : 4.4) * cup;
    const mouthX = pourX + base * 0.275;
    const cupX = mix(mouthX, center + (mobile ? 0.91 : 1.27), end);
    const cupY = (mobile ? -0.26 : -1.82) - 3 * (1 - cup);
    glass.position.set(cupX, cupY, 2.3);
    glass.scale.set(cupHeight * 0.37, cupHeight, 1);
    glassUniforms.fill.value = fill;
    glassUniforms.opacity.value = cup;
    for (let i = 0; i < fallingIce.length; i++) {
      const cube = fallingIce[i];
      const fall = clamp((p - 0.583 - i * 0.018) / 0.068);
      cube.visible = fall > 0 && fall < 1;
      const flight = fall * fall;
      cube.position.set(
        mouthX + (1 - flight) * (i - 1) * 1.25,
        cupY + cupHeight * 0.25 + (1 - flight) * 5,
        2.42,
      );
      cube.rotation.z = i + fall * 2.5;
      cube.scale.setScalar(mobile ? 0.42 : 0.65);
      cube.material.opacity = ease(0, 0.2, fall) * (1 - ease(0.86, 1, fall));
    }
    const flowing = ease(0.635, 0.661, p) * (1 - ease(0.758, 0.783, p));
    stream.visible = drinkReady && flowing > 0.001;
    if (stream.visible) {
      const top = py + Math.cos(tilt) * scale * (f.bottle ? 0.455 : 0.5);
      const bottom = cupY + cupHeight * (fill * 0.79 - 0.31);
      stream.position.set(
        mix(px - Math.sin(tilt) * scale * (f.bottle ? 0.455 : 0.5), cupX, 0.45),
        (top + bottom) / 2,
        2.5,
      );
      stream.scale.set(
        (0.62 + Math.sin(p * 510) * 0.06) * flowing,
        top - bottom + 0.08,
        1,
      );
      stream.material.map.offset.y = p * 32;
      stream.material.map.wrapT = T.MirroredRepeatWrapping;
    }
    renderer.render(scene, camera);
  }
  return {
    async load(f) {
      const item = await prepare(f);
      item.fruitMaps = new Map(
        await Promise.all(
          f.fruits.map(async (id) => [id, await get("f" + id)]),
        ),
      );
      return item;
    },
    show,
    settle,
    frame,
    loadGlass,
    canvas: renderer.domElement,
  };
}

export const marks = [0, 1.4, 2.55, 3.85, 5.18, 6.6]
export const mix = (a, b, t) => a + (b - a) * t
export const clamp = (t) => Math.max(0, Math.min(1, t))
export function ease(a, b, x) {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const windowed = (p, a, b, c, d) => ease(a, b, p) * (1 - ease(c, d, p))
const sin = Math.sin,
  cos = Math.cos
const bez = (a, b, c, d, t) =>
  a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t ** 3
// Desktop and portrait: normalized center, height and roll. Basket positions are local to its opening.
const cast = [
  ['milk', 0.852, 0.365, 0.357, 18, 0.866, 0.252, 0.208, 0.268, -0.13, 0.515, 12],
  ['pepsi', 0.145, 0.379, 0.376, -17, 0.139, 0.252, 0.199, -0.277, -0.104, 0.49, -13],
  ['noodles', 0.21, 0.719, 0.219, 12, 0.18, 0.77, 0.151, 0.012, -0.081, 0.318, 5],
  ['apple', 0.715, 0.221, 0.148, 17, 0.678, 0.18, 0.117, 0.164, -0.009, 0.229, 12],
  ['orange', 0.8, 0.745, 0.235, -14, 0.834, 0.748, 0.177, -0.146, -0.024, 0.231, -14],
  ['strawberry', 0.248, 0.218, 0.134, -26, 0.328, 0.185, 0.118, 0.024, -0.02, 0.19, 19],
  ['berry', 0.702, 0.645, 0.062, 18, 0.785, 0.603, 0.063, -0.056, -0.03, 0.085, -8],
]
const accents = [
  ['leaf', 0.061, 0.624, 0.107, 10],
  ['leaf', 0.932, 0.585, 0.109, -104],
  ['berry', 0.244, 0.524, 0.045, 36],
  ['leaf', 0.616, 0.804, 0.081, 35],
  ['berry', 0.348, 0.195, 0.035, 25],
  ['berry', 0.953, 0.415, 0.045, -32],
  ['leaf', 0.749, 0.393, 0.056, 83],
  ['leaf', 0.593, 0.843, 0.039, -110],
  ['berry', 0.316, 0.78, 0.035, 15],
  ['leaf', 0.352, 0.645, 0.064, -74],
]
export const assetNames = [
  ...new Set([...cast, ...accents].map((a) => a[0])),
  'basket',
  'front',
  'tomato',
  'rice',
  '11',
  '12',
  '13',
  '14',
  '15',
]

export function makeWorld(stage, el) {
  const draw = stage.draw
  const shadows = Array.from({ length: 4 }, () => {
    const div = document.createElement('div')
    div.className = 'shadow'
    el.before(div)
    return div
  })
  return function paint({ p, w, h, t, px, py, tab, split, ask, film, still }) {
    const mobile = w <= 720 || w <= h,
      u = mobile ? Math.min(w * 1.42, h * 0.8) : Math.min(w / 1.61, h)
    const beat = film !== undefined
    const active = still ? 0 : 1
    const drift = active * sin(t * 1.36)
    const dive = windowed(p, 0.03, 0.56, 0.56, 1.18)
    const portal = ease(1.56, 2.15, p)
    const transition = windowed(p, 1.56, 2.05, 2.05, 2.53)
    const final = ease(5.67, 6.48, p)
    let used = 0
    function shadow(x, y, width, alpha) {
      if (alpha < 0.01 || used >= shadows.length) return
      const s = shadows[used++].style
      s.transform = `translate3d(${x - 50}px,${y - 10}px,0) scale(${width / 100},${width / 180})`
      s.opacity = alpha
    }
    stage.begin(
      1 + dive * 0.126 + transition * 0.24,
      px * u * 0.013 + sin(p * 5) * dive * u * 0.06,
      py * u * 0.01,
      cos(3 * p + t * (beat ? 1 : 0.27)) * 0.42 - 0.18,
    )
    const cx = mobile ? w * 0.5 : w * 0.277,
      cy = mobile ? h * 0.342 : h * 0.513
    const phoneH = mobile ? Math.min(0.426 * h, 0.85 * w) : u * 0.685
    const basketAlpha = beat ? 1 : 1 - ease(1.91, 2.09, p)
    function basket(id, x, rim, bw, a, arrival, particles) {
      if (a < 0.002) return
      const backH = (bw * 819) / 1686
      const faceH = (bw * 645) / 1686
      shadow(x, rim + faceH + bw * 0.035, bw * 1.02, a * 0.33)
      draw(id + 'back', 'basket', x, rim + faceH - backH * 0.5, backH, 0, -0.15, a)
      particles(x, rim, bw)
      draw(id + 'face', 'front', x, rim + faceH * 0.5, faceH, 0, 0.18, a * arrival)
    }
    if (basketAlpha > 0) {
      const open = ease(0.215, 0.868, p)
      const pulse = beat ? Math.sin(film * 2 * Math.PI) : 0
      const bw = beat
        ? w * (0.595 + 0.012 * pulse)
        : (mobile ? Math.min(0.806 * w, h * 0.515) : u * 0.567) * (1 + portal * 5)
      const x = w * 0.5
      const rim = beat
        ? h * (0.604 + 0.011 * pulse)
        : mix(h * 1.22, h * (mobile ? 0.566 : 0.56), open) - portal * bw * 0.202
      const show = beat ? 1 : ease(0.23, 0.58, p) * basketAlpha
      const products = (x, rim, bw) => {
        cast.forEach(([key, dx, dy, ds, dr, mx, my, ms, bx, by, bs, br], i) => {
          const side = dx > 0.5 ? 1 : -1
          const depth = [0.086, 0.22, 0.11, -0.14, 0.24, 0.038, 0.34][i]
          const f = clamp((p - 0.05 - i * 0.057) / 0.89)
          const k = ease(0, 1, f)
          const bounce = f > 0.82 ? sin(((f - 0.82) * Math.PI) / 0.18) ** 2 : 0
          const dist = active * (1 - k)
          const size0 = u * (mobile ? ms : ds)
          let size = mix(size0 * (1 + dive * (i === 4 || i === 5 ? 1.1 : 0.18)), bs * bw, k)
          const off = px * u * (depth + 0.19) * 0.071
          let X =
            bez(
              w * (mobile ? mx : dx),
              x + w * side * [0.39, 0.36, 0.45, 0.26, 0.33, 0.24, 0.26][i],
              x + bw * (bx + side * [0.06, 0.08, 0.15, 0.03, 0.08, 0.23, 0.4][i]),
              x + bw * bx,
              k,
            ) +
            dist * (sin(t * 0.9 + i * 2) * u * 0.007 - off)
          let Y =
            bez(
              h * (mobile ? my : dy),
              h * (mobile ? my : dy) + u * [0.1, 0.09, -0.08, 0.02, -0.08, 0.1, 0.04][i],
              h * [0.03, 0.08, 0.12, 0.04, 0.25, 0.19, 0.24][i],
              h * (mobile ? 0.566 : 0.56) + by * bw,
              k,
            ) +
            dist * (cos(t * 1.3 + i * 1.8) * u * 0.012 - py * u * 0.022) -
            bounce * bw * 0.022
          if (k === 1) Y = rim + by * bw
          if (!beat) {
            const arc = windowed(p, 0.12, 0.51, 0.575, 0.97)
            X += w * arc * [0.066, -0.054, -0.025, -0.119, 0.013, 0.149, -0.017][i]
            Y += u * arc * [0.005, -0.03, 0.107, 0.091, 0.013, 0.103, -0.084][i]
          }
          let roll =
            mix(dr, br, k) + sin(k * Math.PI) * side * (i % 2 ? 52 : -60) + dist * sin(t + i) * 2
          let yaw = sin(k * Math.PI * 2) * 0.29 + dist * (0.08 * px + 0.065 * cos(t + i))
          if (beat) {
            const phase = film * 2 * Math.PI - 0.24 * i + (7 * Math.PI) / 4
            const lift = (0.5 - 0.5 * cos(phase)) ** 1.55
            X =
              x +
              bw *
                (bx +
                  lift * ([0.2, -0.2, 0, 0.095, -0.108, -0.016, -0.31][i] + 0.038 * sin(phase + i * 3)))
            Y = rim + bw * (by - lift * [0.492, 0.456, 0.544, 0.265, 0.244, 0.178, 0.314][i])
            size = bw * bs * (1 + 0.15 * lift)
            roll = br + lift * (i % 2 ? 46 : -46) + 8 * sin(phase)
            yaw = 0.31 * sin(phase)
          }
          draw(idFor(i), key, X, Y, size, roll, depth * (1 - k), basketAlpha, yaw, 0, k * 0.55)
        })
      }
      function idFor(i) {
        return 'cast' + i
      }
      if (show > 0.002) basket('main', x, rim, bw, show, 1, products)
      else products(x, rim, bw)
      if (!beat && p < 0.55 && !mobile) {
        const opacity = 1 - ease(0.08, 0.55, p)
        shadow(w * 0.19, h * 0.893, u * 0.34, 0.106 * opacity)
        shadow(w * 0.801, h * 0.905, u * 0.27, 0.13 * opacity)
      }
    }
    const phoneA = windowed(p, 1.91, 2.09, 3, 3.47)
    const assistantA = ease(4.17, 4.66, p)
    if (phoneA || assistantA) {
      const emerge = 1 - ease(2.03, 2.57, p),
        exit = ease(2.96, 3.54, p),
        enter = 1 - ease(4.13, 4.68, p)
      const a = phoneA || assistantA
      const height = phoneH * (1 + emerge * 3.85 - 0.23 * exit * (1 - assistantA) - 0.08 * final)
      const x =
        mix(cx, w * 0.5, emerge) -
        (phoneA ? exit : enter) * w * 0.39 +
        final * (mobile ? 0.085 : -0.047) * w
      const y = mix(cy, h * 0.5, emerge) + drift * u * 0.006
      const yaw = 0.18 * exit + 0.095 * px - 0.17
      const roll = -7 * (1 - emerge) + 2 * drift + exit * 6 + final * -12
      shadow(x, cy + 0.54 * phoneH, height * 0.62, a * 0.24 * (1 - emerge))
      function screen(key, opacity) {
        draw('screen' + key, key, x, y, height, roll, 0, a * opacity, yaw, 0.034 * py)
      }
      if (phoneA) {
        if (emerge > 0.01) screen('15', 1)
        const home = ease(2.308, 2.43, p)
        if (tab < 1) screen('11', home)
        screen('12', home * tab)
      } else {
        if (final < 1) {
          if (ask < 1) screen('14', 1)
          screen('13', ask)
        }
        screen('11', final)
      }
      const fly = phoneA ? windowed(p, 2.23, 2.62, 2.93, 3.24) : final
      if (fly > 0) {
        ;['strawberry', 'leaf', 'orange'].forEach((key, i) => {
          const s = [0.233, 0.137, 0.257][i]
          draw(
            'fly' + i,
            key,
            x + height * [-0.369, 0.348, 0.353][i] * fly,
            y + height * [-0.226, -0.326, 0.247][i] * fly,
            height * s * fly,
            [-23, -83, 27][i] + drift * 6,
            0.25,
            a * fly,
            0.12 * px,
          )
        })
      }
      if (assistantA && ask && final < 1) {
        const appear = ease(0, 0.82, ask),
          fall = ease(0.1, 0.94, final)
        const basketX = cx + (mobile ? -0.09 : 0.055) * w,
          basketY = cy + phoneH * 0.183
        ;['rice', 'tomato', 'leaf'].forEach((key, i) => {
          const fromX = x + height * [-0.42, 0.38, -0.335][i] * appear,
            fromY = y + height * [0.104, -0.186, -0.336][i] * appear
          draw(
            'ingredient' + i,
            key,
            mix(fromX, basketX, fall),
            mix(fromY, basketY, fall) - sin(fall * Math.PI) * height * 0.18,
            height * [0.37, 0.231, 0.125][i] * appear * (1 - 0.44 * fall),
            [-18, 23, 12][i] + drift * 3 + fall * 45,
            0.25,
            a * appear * (1 - ease(0.66, 1, fall)),
            0.1 * px,
          )
        })
      }
    }
    if (final > 0) {
      const bw = mobile ? Math.min(0.485 * w, h * 0.289) : u * 0.391
      const x = cx + (mobile ? -0.09 : 0.055) * w,
        y = cy + phoneH * 0.183 + h * 0.42 * (1 - final)
      basket('end', x, y, bw, final, 1, () =>
        cast.forEach(([key, , , , , , , , bx, by, bs, br], i) =>
          draw('end' + i, key, x + bw * bx, y + bw * by, bw * bs, br, 0, final, 0, 0, 0.48),
        ),
      )
    }
    const promo = windowed(p, 2.99, 3.47, 4.18, 4.63)
    if (promo) {
      const sep = split * (ease(3.32, 3.84, p) + 0.075 * sin(ease(3.32, 3.84, p) * Math.PI))
      const sz = (mobile ? Math.min(w * 0.54, h * 0.31) : u * 0.442) * promo
      shadow(cx, cy + sz * 0.59, sz * 1.5, promo * 0.27)
      for (const i of [1, -1]) {
        draw(
          'double' + i,
          'pepsi',
          cx + i * sz * 0.33 * sep,
          cy + sz * (0.06 + sin(t * 1.9 + i) * 0.025 * active),
          sz,
          sep * i * 14 + 31 * (1 - promo),
          0.13,
          promo * (i === 1 ? sep : 1),
          0.16 * i * sep,
        )
      }
      for (let i = 0; i < 7; i++) {
        const angle = i * 2.4 + 0.26
        let radius = sz * (0.52 + 0.315 * sep)
        draw(
          'burst' + i,
          i % 2 ? 'berry' : 'leaf',
          cx + radius * cos(angle),
          cy + radius * 0.64 * sin(angle) + sz * 0.064,
          sz * (i % 2 ? 0.092 : 0.14),
          angle * 40 + sep * 90,
          0.25,
          promo * sep,
        )
      }
    }
    accents.forEach(([key, x, y, size, roll], i) => {
      let a = beat ? 1 : 1 - ease(0.2, 0.97, p) * 0.36
      if ((((i > 3 && mobile) || i === 9 || i === 7) && !beat) || (beat && i > 5)) return
      if (p > 0.25 && !beat) a *= 1 - windowed(p, 0.35, 1.05, 1.55, 1.92) * (i % 3 ? 1 : 0)
      if (p > 1.6 && !beat) a *= 1 - ease(1.6, 1.79, p)
      if (!a) return
      const phi = beat ? film * 2 * Math.PI + i * 1.0472 : t * 0.94 + i * 3
      if (mobile && !beat && i === 2) x = 0.097
      const xx = beat
        ? 0.5 + cos(phi) * (0.416 + 0.02 * sin(i * 4))
        : x + active * 0.009 * sin(phi) - px * 0.021
      const yy = beat ? 0.327 + 0.257 * sin(phi) : y + active * 0.015 * cos(phi) + py * 0.017
      draw(
        'dust' + i,
        key,
        xx * w,
        yy * h,
        size * u * (beat ? 1.1 : mobile ? 0.78 : 1),
        roll + sin(phi) * 14,
        0.13 + i * 0.02,
        a,
      )
    })
    for (; used < shadows.length; used++) shadows[used].style.opacity = 0
    stage.end()
  }
}

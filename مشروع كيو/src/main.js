import gsap from 'gsap'
import ScrollTrigger from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { makeStage } from './render'
import { assetNames, makeWorld, ease, windowed, marks, clamp } from './world'

const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)]
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const state = {
  p: 0,
  w: innerWidth,
  h: innerHeight,
  t: 0,
  px: 0,
  py: 0,
  tab: 0,
  split: 1,
  ask: 0,
  still: reduced.matches,
}
const record = import.meta.env.DEV && location.search === '?film'
const sections = all('section'),
  buttons = all('[data-go]'),
  tabs = all('.switch button')
const dialog = $('dialog'),
  video = $('video'),
  pause = $('.pause'),
  scroll = $('.scroll'),
  nav = $('nav'),
  menu = $('#menu')
let splitTimeline,
  initialized = false,
  stage,
  paint,
  lenis,
  chapter = 0,
  progress = 0,
  mouseX = 0,
  mouseY = 0,
  dirty = true,
  cache = -1,
  slow = 0,
  maxScroll
const numbers = all('.digits span')
const end = marks.at(-1)
const qrLink = 'https://link-to.app/qeu'
gsap.registerPlugin(ScrollTrigger)
function layout() {
  state.w = innerWidth
  state.h = innerHeight
  maxScroll = document.documentElement.scrollHeight - innerHeight
  const dpr = record
    ? 1
    : Math.min(devicePixelRatio, state.w < 800 ? 1.45 : 1.75, Math.sqrt(3950000 / (state.w * state.h)))
  stage.resize(state.w, state.h, dpr)
  dirty = true
  cache = -1
}
function go(n) {
  toggleMenu(false)
  if (n === 5 && chapter === 5) {
    window.open(qrLink, '_blank', 'noopener')
    return
  }
  lenis.scrollTo((marks[n] / end) * maxScroll, {
    duration: 0.65 + Math.abs(n - chapter) * 0.19,
    immediate: state.still,
  })
}
function toggleMenu(show) {
  nav.classList.toggle('open', show)
  menu.setAttribute('aria-expanded', show)
}
function sync(p) {
  if (p === cache) return
  cache = p
  const n = [0.68, 1.94, 3.19, 4.51, 5.97].filter((v) => p > v).length
  const changed = n !== chapter || !initialized
  initialized = true
  chapter = n
  const v = state.still ? marks[n] : p
  state.p = v
  $('#veil').style.opacity = Math.max(
    windowed(v, 0.23, 0.46, 0.79, 1.02),
    windowed(v, 1.59, 1.77, 2.32, 2.49),
  )
  const fades = [
    1 - ease(0.04, 0.54, v),
    windowed(v, 1.035, 1.28, 1.54, 1.86),
    windowed(v, 2.32, 2.56, 2.98, 3.19),
    windowed(v, 3.19, 3.54, 4.16, 4.49),
    windowed(v, 4.49, 4.84, 5.61, 5.94),
    ease(5.94, 6.44, v),
  ]
  const signs = [1, -1, 1, -1, 1, 1]
  sections.forEach((s, i) => {
    const a = fades[i],
      d = (1 - a) * Math.sign(marks[i] - v)
    s.inert = a < 0.55
    s.style.visibility = a > 0 ? 'visible' : 'hidden'
    if (!a) return
    s.style.opacity = a
    s.style.transform =
      i === 0
        ? `translateY(${d * 20}%) scale(${1 - d * 0.24})`
        : i === 1
          ? `translateY(${d * 42}%) scale(${1 + d * 0.12})`
          : `translate3d(${d * signs[i] * 18}%,${d * 7}%,0)`
  })
  const promo = $('.digits')
  promo.style.visibility = fades[3] ? 'visible' : 'hidden'
  promo.style.opacity = fades[3]
  promo.style.transform = 'scale(' + (1 - (1 - fades[3]) * 0.52) + ')'
  $('.meter b').style.transform = 'scaleX(' + (1 + (5 * p) / end) / 6 + ')'
  if (!changed) return
  buttons.forEach((b) => {
    if (+b.dataset.go === (n === 1 ? 0 : n)) b.setAttribute('aria-current', 'page')
    else b.removeAttribute('aria-current')
  })
  $('.meter strong').textContent = '0' + (n + 1)
  scroll.children[1].textContent = n === 5 ? 'ارجع للبداية' : n === 0 ? 'مرّر للاستكشاف' : 'كمّل الرحلة'
  scroll.lastElementChild.style.transform = n === 5 ? 'rotate(180deg)' : ''
}
function setPause(value) {
  state.still = value
  document.body.classList.toggle('paused', value)
  pause.setAttribute('aria-pressed', value)
  pause.title = value ? 'تشغيل الحركة' : 'إيقاف الحركة'
  pause.setAttribute('aria-label', pause.title)
  if (value) {
    state.px = 0
    state.py = 0
  }
  cache = -1
  dirty = true
}
function tween(options) {
  gsap.to(state, {
    ...options,
    duration: state.still ? 0 : options.duration,
    overwrite: 'auto',
    onUpdate: () => (dirty = true),
  })
}
function interactions() {
  buttons.forEach((btn) => (btn.onclick = () => go(+btn.dataset.go)))
  menu.onclick = () => toggleMenu(!nav.classList.contains('open'))
  document.addEventListener('click', (e) => {
    if (!e.target.closest('header')) toggleMenu(false)
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') toggleMenu(false)
  })
  scroll.onclick = () => go((chapter + 1) % 6)
  pause.onclick = () => setPause(!state.still)
  reduced.onchange = () => setPause(reduced.matches)
  setPause(state.still)
  tabs.forEach(
    (btn, i) =>
      (btn.onclick = () => {
        tabs.forEach((b, j) => b.setAttribute('aria-pressed', i === j))
        tween({ tab: i, duration: 0.36, ease: 'power2.inOut' })
      }),
  )
  $('#ask').onclick = () => {
    const request = state.ask < 0.5
    tween({ ask: request ? 1 : 0, duration: 0.72, ease: 'power3.inOut' })
    $('.assistant small').textContent = request
      ? 'اقتراح توضيحي • دجاج، أرز، طماطم وبهارات'
      : 'تجربة توضيحية للمساعد الذكي'
    $('#ask').firstChild.textContent = request ? 'جرّب مرّة ثانية ' : 'أبي أسوي كبسة دجاج '
  }
  $('#split').onclick = () => {
    if (state.still) {
      state.split = 1 - state.split
      dirty = true
      return
    }
    splitTimeline?.kill()
    splitTimeline = gsap
      .timeline()
      .to(state, { split: 0, duration: 0.34, ease: 'power2.inOut' })
      .to(state, { split: 1, duration: 0.86, ease: 'back.out(1.9)' })
  }
  $('#watch').onclick = () => {
    dialog.showModal()
    lenis.stop()
    video.currentTime = 0
    video.play().catch(() => {})
  }
  $('.close').onclick = () => dialog.close()
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close()
  }
  dialog.onclose = () => {
    video.pause()
    lenis.start()
    dirty = true
    ScrollTrigger.refresh()
  }
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || state.still) return
    mouseX = (e.clientX / innerWidth) * 2 - 1
    mouseY = (e.clientY / innerHeight) * 2 - 1
  })
  window.addEventListener('resize', layout)
  document.addEventListener('visibilitychange', () => (dirty = true))
}
function tick(time, delta) {
  lenis.raf(time * 1000)
  if (document.hidden || dialog.open) return
  const p = progress * end
  if (state.still && !dirty && cache === p) return
  if (!state.still) {
    const blend = 1 - Math.exp(-delta * 0.006)
    state.t += Math.min(delta, 50) / 1000
    state.px += (mouseX - state.px) * blend
    state.py += (mouseY - state.py) * blend
  }
  if (stage.gpu && !state.still && delta < 120 && stage.quality > 0.85) {
    slow = Math.max(0, slow + (delta > 26 ? 1 : -0.5))
    if (slow > 32) {
      stage.resize(state.w, state.h, Math.max(0.84, stage.quality * 0.8))
      slow = 0
    }
  }
  sync(p)
  if (chapter === 3)
    numbers.forEach(
      (num, i) => (num.style.transform = 'translateX(' + (1 - state.split) * (i ? -105 : 105) + '%)'),
    )
  paint(state)
  dirty = false
}
async function boot() {
  const images = {}
  await Promise.all(
    assetNames.map(async (name) => {
      const img = new Image()
      img.src = '/' + name + '.webp'
      await img.decode()
      images[name] = img
    }),
  )
  stage = makeStage($('#scene'), images, record)
  paint = makeWorld(stage, $('#scene'))
  layout()
  if (record) {
    $('header').hidden = true
    document.body.classList.add('record')
    window.frame = (phase) => {
      state.film = phase
      state.t = phase * Math.PI * 2
      state.p = 1.4
      paint(state)
    }
    window.frame(0)
    return
  }
  lenis = new Lenis({ lerp: 0.112, smoothWheel: !reduced.matches, autoRaf: false })
  lenis.on('scroll', ScrollTrigger.update)
  const journey = ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => (progress = self.progress),
  })
  progress = journey.progress
  interactions()
  stage.warm()
  gsap.ticker.lagSmoothing(0)
  gsap.ticker.add(tick)
  document.fonts.ready.then(() => ScrollTrigger.refresh())
  if (!state.still && scrollY < 4) {
    gsap.from('h1 span', { opacity: 0, y: 24, stagger: 0.09, duration: 0.7, ease: 'power3.out' })
    gsap.from('#scene', { scale: 1.09, opacity: 0, duration: 0.76, ease: 'power3.out' })
  }
  window.addEventListener('pagehide', (e) => {
    if (e.persisted) return
    gsap.ticker.remove(tick)
    journey.kill()
    lenis.destroy()
    stage.dispose()
  })
}
boot()

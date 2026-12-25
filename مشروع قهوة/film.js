// Each contact sheet contains 36 consecutive frames from the same shot.
// Keep it attached while scrubbing so a network delay cannot interrupt a shot.
export function createFilm(box, reduced) {
  const phone=(innerWidth<=innerHeight||innerWidth<=760)&&!(innerHeight<=530&&innerWidth>innerHeight)
  const base=phone?'/phone-v1/motion/':'/motion/'
  const poster = box.querySelector('.poster')
  const sheets = ['roast','bloom','pour'].map(name => {
    const image = new Image()
    image.alt = ''
    image.fetchPriority = name==='roast'?'auto':'low'
    image.hidden = true
    image.className = 'sequence'
    image.decoding = 'async'
    box.append(image)
    return {name, image, ready:false}
  })
  let chapter = 0, target = 0, last = -1, active = null
  let paused = reduced, offset = 0, idleStart = 0
  function label() {
    box.setAttribute('aria-label', document.documentElement.lang === 'ar'
      ? (paused ? 'تشغيل حركة التحضير' : 'إيقاف حركة التحضير')
      : (paused ? 'Play preparation' : 'Pause preparation'))
    box.classList.toggle('paused',paused)
  }
  label()
  box.onclick = () => {
    paused = !paused
    target=(target+offset)%36
    offset=0
    if(paused && sheets[chapter].failed)poster.src='/film/'+String(chapter*18).padStart(2,'0')+'.webp'
    idleStart = 0
    label()
  }
  function fit() {
    const width = Math.max(box.clientWidth,box.clientHeight*400/264)*6.06
    for(const {image} of sheets) image.style.width = width+'px'
  }
  new ResizeObserver(fit).observe(box)
  fit()
  function load(index) {
    const sheet = sheets[index]
    if(sheet.started)return
    sheet.started = true
    const image = sheet.image
    image.onload = async () => {
      try { await image.decode() } catch { if (!image.naturalWidth) return }
      sheet.ready = true
    }
    image.onerror = () => {
      if (!sheet.retried) {
        sheet.retried = true
        image.src = base+sheet.name+'.webp?retry=1'
      } else sheet.failed = true
    }
    image.src = base+sheet.name+'.webp'
  }
  // First sheet only up front; seek() loads the rest and prefetches the next chapter.
  function prepare() { load(0) }
  function seek(p, n) {
    const next = reduced ? 20 : Math.min(35,Math.floor(p*108)%36)
    const frame = p>=1 && !reduced ? 35 : next
    if(n!==chapter || target!==frame) {
      chapter = n
      target = frame
      offset = 0
      idleStart = 0
    }
    if(p>0){
      sheets[chapter].image.fetchPriority = 'high'
      load(chapter)
      if(frame>18&&chapter<2)load(chapter+1)
    }
  }
  function draw(time) {
    const sheet = sheets[chapter]
    if(active!==sheet) {
      if(active) active.image.hidden = true
      active = sheet
      last = -1
      if(!sheet.ready) {
        poster.src = '/film/'+String(chapter*18).padStart(2,'0')+'.webp'
        poster.hidden = false
      }
    }
    if(!sheet.ready) {
      // Stay on the poster frame. The 5MB GIF must never auto-load mid-scroll.
      return
    }
    if (!idleStart) idleStart = time+.32
    if(!paused)offset = Math.floor(Math.max(0,time-idleStart)*24)
    const frame = (target+offset)%36
    if(last===frame)return
    last = frame
    const x = ((frame%6)+.5)*100/6
    const y = (Math.floor(frame/6)+.5)*100/6
    sheet.image.style.transform = 'translate3d(-'+x+'%,-'+y+'%,0)'
    sheet.image.dataset.frame = String(chapter*36+frame)
    sheet.image.hidden = false
    poster.hidden = true
  }
  return {prepare,seek,draw,label}
}

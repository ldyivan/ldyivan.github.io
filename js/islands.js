import { wardrobe, outfit, outfitKey, savedOutfit } from './town-wardrobe.js'

// The title and journal work without WebGL. Load the world only on departure.
(() => {
  const sky = document.getElementById('sky')
  const explore = document.querySelector('.explore')
  if (!sky?.showModal || !explore) return
  const map = document.querySelector('.route-key')
  const record = document.querySelector('.travel-record')
  const loading = sky.querySelector('.town-loading')
  const journal = loading.querySelector('button')
  const sheet = document.getElementById('town-sheet')
  const prefix = `sprout:${document.body.dataset.root}:`
  const destinations = ['#town', '#map', '#bag', '#nest']
  let game, boot

  function progress() {
    let count = 0, saved = false
    try {
      count = new Set(JSON.parse(localStorage.getItem(prefix + 'town-stars') || '[]')).size
      saved = !!localStorage.getItem(prefix + 'position')
    } catch (_) {}
    record.querySelector('[data-stars]').textContent = `${count} / 5`
    record.hidden = false
    explore.querySelector('span').textContent = game || saved || count ? '继续冒险' : '开始冒险'
  }

  function load() {
    const css = document.createElement('link')
    css.rel = 'stylesheet'
    css.href = sky.dataset.css
    const ready = new Promise((resolve, reject) => {
      css.onload = resolve
      css.onerror = reject
      document.head.append(css)
    })
    return Promise.all([import('./town.js'), ready]).then(([town]) => town.start(sky, unavailable))
  }

  function unavailable(error) {
    game?.pause()
    sky.classList.remove('live')
    loading.hidden = journal.hidden = false
    loading.querySelector('p').textContent = '暂时无法启用 3D 小镇。你仍可阅读全部文章。'
    console.warn('星芽小镇', error)
  }

  async function route() {
    if (!destinations.includes(location.hash)) {
      if (sheet.open) sheet.close()
      if (sky.open) sky.close()
      return
    }
    if (!sky.open) {
      document.documentElement.classList.add('in-town')
      sky.showModal()
      try {
        boot ||= load()
        game = await boot
        if (!sky.open || !journal.hidden) return
        loading.hidden = true
        sky.classList.add('live')
        game.resume()
      } catch (error) { unavailable(error); return }
    }
    if (!game || !sky.classList.contains('live')) return
    const target = location.hash
    if (target === '#map' || target === '#bag' || target === '#nest') {
      history.replaceState(history.state, '', '#town')
      if (target === '#bag') game.character()
      else if (target === '#nest') game.goHome()
      else game.mapPanel()
    }
  }

  const cover=document.getElementById('start')
  const header=document.querySelector('.port-header')
  const motion=matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{
      header.classList.toggle('over-journal',!entry.isIntersecting)
      cover.classList.toggle('out-of-view',!entry.isIntersecting)
    },{root:document,rootMargin:'-90px 0px 0px'}).observe(cover)
  }
  // Mouse movement changes two depth planes. No continuous frame loop on the blog.
  const courier=cover.querySelector('.messenger')
  // Same atlas layout as draw-islands: one body row, then four strips of ten.
  function dress() {
    const index=slot=>wardrobe[slot].findIndex(([id])=>id===outfit[slot])
    const coat=index('coat')
    const cells={hat:7+index('hat'),wings:17+index('wings'),coat:27+coat,sleeve:37+coat}
    for(const layer of courier.querySelectorAll('[data-layer]')) {
      const i=cells[layer.dataset.layer]
      layer.setAttribute('viewBox',`${i%7*300} ${Math.floor(i/7)*300} 300 300`)
    }
  }
  function restoreOutfit() {Object.assign(outfit,savedOutfit());dress()}
  restoreOutfit()
  window.addEventListener('sprout:outfit',dress)
  window.addEventListener('pageshow',event=>{if(event.persisted)restoreOutfit()})
  window.addEventListener('storage',event=>{if(!event.key||event.key===outfitKey())restoreOutfit()})
  let driftFrame
  cover.addEventListener('pointermove',event=>{
    if(!motion.matches || event.pointerType!=='mouse' || driftFrame || document.body.classList.contains('still') || document.documentElement.matches('.quiet-scenery,[data-mood=memorial]'))return
    driftFrame=requestAnimationFrame(()=>{
      driftFrame=0
      const box=courier.getBoundingClientRect()
      const dx=event.clientX-box.left-box.width*.5,dy=event.clientY-box.top-box.height*.43
      const reach=Math.max(100,Math.hypot(dx,dy))
      courier.style.setProperty('--look-x',`${dx*2/reach}px`)
      courier.style.setProperty('--look-y',`${dy*1.6/reach}px`)
      cover.style.setProperty('--wind-x',`${(event.clientX/innerWidth-.5)*23}px`)
      cover.style.setProperty('--wind-y',`${(event.clientY/innerHeight-.5)*14}px`)
    })
  })
  cover.addEventListener('pointerleave',()=>{
    cancelAnimationFrame(driftFrame);driftFrame=0
    courier.style.removeProperty('--look-x');courier.style.removeProperty('--look-y')
    cover.style.removeProperty('--wind-x');cover.style.removeProperty('--wind-y')
  })
  explore.hidden = map.hidden = cover.querySelector('.nest-key').hidden = false
  explore.onclick = () => { location.hash = 'town' }
  map.onclick = () => { location.hash = 'map' }
  journal.onclick = () => { location.hash = 'journal' }
  sky.querySelector('.return-blog').onclick = () => sky.close()
  sky.addEventListener('close', () => {
    if (sky.open) return
    document.documentElement.classList.remove('in-town')
    game?.pause()
    progress()
    if (destinations.includes(location.hash)) history.replaceState(history.state, '', '#start')
    if (location.hash !== '#journal') explore.focus({preventScroll:true})
  })
  document.addEventListener('keydown', event => {
    if (header.classList.contains('over-journal') || event.target !== document.body || event.repeat || event.altKey || event.ctrlKey || event.metaKey || !explore.offsetWidth || document.querySelector('dialog[open]')) return
    if (event.key === 'Enter') explore.click()
    if (event.key.toLowerCase() === 'm') map.click()
  })
  window.addEventListener('hashchange', route)
  window.addEventListener('pageshow', progress)
  progress()
  route()
})()

import { outfit, outfitKey, savedOutfit } from './town-wardrobe.js'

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
  const courier=cover.querySelector('.messenger')
  const canvas=courier.querySelector('canvas'),poster=courier.querySelector('img')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const quiet=()=>reduced.matches || document.body.classList.contains('still') || document.documentElement.matches('.quiet-scenery,[data-mood=memorial]')
  let visible=!('IntersectionObserver' in window),draw,loadingModel=false
  let frame=0,last=0,time=.53,x=0,y=0,lookX=0,lookY=0,greeting=0
  const onStage=()=>visible && !document.hidden && !sky.open

  // The title has its own small scene. Don't update it behind the game or the journal.
  function paint(now) {
    frame=0
    if(!onStage())return
    const still=quiet()
    if(!still)frame=requestAnimationFrame(paint)
    if(last && now-last<32 && !still)return
    const dt=last?Math.min(.08,(now-last)/1000):0
    time=still ? .53 : time+dt
    last=now
    const ease=1-Math.exp(-10*dt)
    x=still?0:x+(lookX-x)*ease
    y=still?0:y+(lookY-y)*ease
    greeting=still?0:greeting+((courier.matches(':hover,:focus-visible')?1:0)-greeting)*ease
    draw(outfit,time,x,y,greeting)
  }
  function refresh() {
    cancelAnimationFrame(frame);frame=0;last=0
    if(!onStage())return
    if(!draw) {
      if(!loadingModel)loadModel()
      return
    }
    const height=Math.min(896,Math.round(courier.offsetHeight*Math.max(1.75,devicePixelRatio)))
    if(!height)return
    if(canvas.height!==height){canvas.width=Math.round(height*55/64);canvas.height=height}
    paint(performance.now())
    canvas.hidden=false;poster.hidden=true
  }
  async function loadModel() {
    loadingModel=true
    try {
      const gl=canvas.getContext('webgl',{alpha:true,antialias:true})
      if(!gl)return
      const {createCourier}=await import('./courier.js')
      draw=createCourier(gl)
      refresh()
    } catch(error) {
      cancelAnimationFrame(frame);draw=null
      console.warn('小芽使用静态预览',error)
    }
  }
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();cancelAnimationFrame(frame);draw=null
    canvas.hidden=true;poster.hidden=false
  })
  canvas.addEventListener('webglcontextrestored',()=>{loadingModel=false;refresh()})
  if('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting
      header.classList.toggle('over-journal',!visible)
      cover.classList.toggle('out-of-view',!visible)
      refresh()
    },{root:document,rootMargin:'-90px 0px 0px'}).observe(cover)
  }
  const scenery=new MutationObserver(refresh)
  scenery.observe(document.documentElement,{attributeFilter:['class','data-mood']})
  scenery.observe(document.body,{attributeFilter:['class']})
  reduced.addEventListener('change',refresh)
  document.addEventListener('visibilitychange',refresh)
  window.addEventListener('resize',refresh)
  function restoreOutfit() {Object.assign(outfit,savedOutfit());refresh()}
  restoreOutfit()
  window.addEventListener('sprout:outfit',refresh)
  window.addEventListener('pageshow',event=>{if(event.persisted)restoreOutfit()})
  window.addEventListener('storage',event=>{if(!event.key||event.key===outfitKey())restoreOutfit()})
  let driftFrame
  cover.addEventListener('pointermove',event=>{
    if(!motion.matches || event.pointerType!=='mouse' || driftFrame || quiet())return
    driftFrame=requestAnimationFrame(()=>{
      driftFrame=0
      const box=courier.getBoundingClientRect()
      const dx=event.clientX-box.left-box.width*.5,dy=event.clientY-box.top-box.height*.265
      const reach=Math.max(100,Math.hypot(dx,dy))
      lookX=dx/reach;lookY=dy/reach
      cover.style.setProperty('--wind-x',`${(event.clientX/innerWidth-.5)*23}px`)
      cover.style.setProperty('--wind-y',`${(event.clientY/innerHeight-.5)*14}px`)
    })
  })
  cover.addEventListener('pointerleave',()=>{
    cancelAnimationFrame(driftFrame);driftFrame=0
    lookX=lookY=0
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

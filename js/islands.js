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
    if (!['#town', '#map'].includes(location.hash)) {
      if (sheet.open) sheet.close()
      if (sky.open) sky.close()
      return
    }
    if (sky.open) return
    document.documentElement.classList.add('in-town')
    sky.showModal()
    try {
      boot ||= load()
      game = await boot
      if (!sky.open || !journal.hidden) return
      loading.hidden = true
      sky.classList.add('live')
      game.resume()
      if (location.hash === '#map') {
        history.replaceState(history.state, '', '#town')
        game.mapPanel()
      }
    } catch (error) { unavailable(error) }
  }

  explore.hidden = map.hidden = false
  explore.onclick = () => { location.hash = 'town' }
  map.onclick = () => { location.hash = 'map' }
  journal.onclick = () => { location.hash = 'journal' }
  sky.querySelector('.return-blog').onclick = () => sky.close()
  sky.addEventListener('close', () => {
    if (sky.open) return
    document.documentElement.classList.remove('in-town')
    game?.pause()
    progress()
    if (['#town', '#map'].includes(location.hash)) history.replaceState(history.state, '', '#start')
    if (location.hash !== '#journal') explore.focus({preventScroll:true})
  })
  document.addEventListener('keydown', event => {
    if (event.target !== document.body || event.repeat || event.altKey || event.ctrlKey || event.metaKey || !explore.offsetWidth || document.querySelector('dialog[open]')) return
    if (event.key === 'Enter') explore.click()
    if (event.key.toLowerCase() === 'm') map.click()
  })
  window.addEventListener('hashchange', route)
  window.addEventListener('pageshow', progress)
  progress()
  route()
})()

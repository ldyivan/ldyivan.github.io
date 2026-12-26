// Keep the reading path free of the game, including its stylesheet and GPU work.
(() => {
  const sky = document.getElementById('sky')
  if (!sky?.showModal) return
  const explore = document.querySelector('.explore')
  const loading = sky.querySelector('.town-loading')
  const journal = loading.querySelector('button')
  let game, boot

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

  explore.hidden = false
  explore.addEventListener('click', async () => {
    document.documentElement.classList.add('in-town')
    sky.showModal()
    try {
      boot ||= load()
      game = await boot
      if (!sky.open || !journal.hidden) return
      loading.hidden = true
      sky.classList.add('live')
      game.resume()
    } catch (error) { unavailable(error) }
  })
  journal.addEventListener('click', () => {
    sky.close()
    document.getElementById('journal').scrollIntoView()
  })
  sky.querySelector('.return-blog').addEventListener('click', () => sky.close())
  sky.addEventListener('close', () => {
    document.documentElement.classList.remove('in-town')
    game?.pause()
    explore.focus({preventScroll:true})
  })
})()

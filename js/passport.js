// Article paths are shared by Hexo's index, archive and article templates.
(() => {
  const key = `sprout:${document.body.dataset.root}:stamps`
  const passport = document.querySelector('.passport')
  const record = document.querySelector('.travel-record')
  const links = document.querySelectorAll('.entry .post-link, .archive-post-item .post-title, .post-info .post-title a')
  let stamps = new Set()
  let offline = false

  function restore() {
    if (offline) return
    try { stamps = new Set(JSON.parse(localStorage.getItem(key) || '[]')) } catch (_) {}
  }

  function fillPassport(panel) {
    const n = stamps.size, left = 3 - n % 3
    panel.querySelector('[data-level]').textContent = `Lv.${Math.floor(n / 3) + 1}`
    panel.querySelector('[data-count]').textContent = `${n} 枚印章`
    panel.title = `再读 ${left} 篇即可升级`
    const bar = panel.querySelector('.level-track i')
    if (bar) bar.style.width = `${n % 3 / 3 * 100}%`
    const hint = panel.querySelector('[data-next]')
    if (hint) hint.textContent = panel.title
  }

  function render() {
    if (passport) { passport.hidden = false; fillPassport(passport) }
    if (record) fillPassport(record)
    for (const link of links) {
      const read = stamps.has(link.pathname)
      link.classList.toggle('has-stamp', read)
      const card = link.closest('.entry')
      if (card) card.querySelector('.stamped').hidden = !read
    }
  }

  restore()
  render()
  window.addEventListener('pageshow', event => {
    if (event.persisted) { restore(); render() }
  })
  window.addEventListener('storage', event => {
    if (!event.key || event.key === key) { restore(); render() }
  })
  function stamp(finish, path, earned = false) {
    restore()
    const fresh = earned && !stamps.has(path)
    if (fresh) {
      stamps.add(path)
      try { localStorage.setItem(key, JSON.stringify([...stamps])) } catch (_) { offline = true }
      render()
    }
    if (!stamps.has(path)) return
    finish.classList.toggle('earned', fresh)
    finish.querySelector('strong').textContent = fresh ? '获得印章 +1' : '已盖章'
    const level = finish.querySelector('[data-level]')
    if (level) level.textContent = `Lv.${Math.floor(stamps.size / 3) + 1}`
  }
  window.sproutReading = { stamp, fillPassport, hasStamp: path => stamps.has(path), count: () => stamps.size }
})()

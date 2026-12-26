// Article paths are shared by Hexo's index, archive and article templates.
(() => {
  const key = `sprout:${document.body.dataset.root}:stamps`
  const finish = document.querySelector('.finish-log')
  const passport = document.querySelector('.passport')
  const record = document.querySelector('.travel-record')
  const links = document.querySelectorAll('.entry .post-link, .archive-post-item .post-title, .post-info .post-title a')
  let stamps = new Set()

  function restore() {
    try { stamps = new Set(JSON.parse(localStorage.getItem(key) || '[]')) } catch (_) {}
  }

  function render() {
    const level = Math.floor(stamps.size / 3) + 1
    if (passport) {
      passport.hidden = false
      passport.querySelector('[data-level]').textContent = `Lv.${level}`
      passport.querySelector('[data-count]').textContent = `${stamps.size} 枚印章`
      passport.querySelector('i').style.width = `${stamps.size % 3 / 3 * 100}%`
      passport.title = `再读 ${3 - stamps.size % 3} 篇即可升级`
      if (record) {
        record.querySelector('[data-level]').textContent = `Lv.${level}`
        record.querySelector('[data-count]').textContent = passport.querySelector('[data-count]').textContent
        record.title = passport.title
      }
    }
    for (const link of links) {
      const read = stamps.has(link.pathname)
      link.classList.toggle('has-stamp', read)
      const card = link.closest('.entry')
      if (card) card.querySelector('.stamped').hidden = !read
    }
    if (finish && stamps.has(location.pathname)) {
      finish.querySelector('strong').textContent = `已盖章 · Lv.${level}`
    }
  }

  restore()
  render()
  window.addEventListener('pageshow', event => {
    if (event.persisted) { restore(); render() }
  })
  if (!finish || stamps.has(location.pathname) || !('IntersectionObserver' in window)) return
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return
    observer.disconnect()
    restore()
    if (stamps.has(location.pathname)) return render()
    stamps.add(location.pathname)
    try { localStorage.setItem(key, JSON.stringify([...stamps])) } catch (_) {}
    render()
    finish.classList.add('earned')
    finish.querySelector('strong').textContent = `获得印章 +1 · Lv.${Math.floor(stamps.size / 3) + 1}`
  })
  observer.observe(finish)
})()

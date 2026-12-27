(() => {
  const drawer = document.querySelector('.keeper-drawer')
  const profile = document.querySelector('.log-side .profile')
  const save = document.querySelector('.save-page')
  const key = `sprout:${document.body.dataset.root}:favorites`
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  if (profile && drawer.showModal) {
    drawer.querySelector('.keeper-slot').append(profile.cloneNode(true))
    document.body.classList.add('has-drawer')
  }
  function favorites() {
    try {
      return JSON.parse(localStorage.getItem(key) || '[]').filter(item => typeof item.title === 'string' && new URL(item.path, location.href).origin === location.origin)
    } catch (_) { return [] }
  }
  function mark(control,path) {
    const saved = favorites().some(item => item.path === path)
    control.setAttribute('aria-pressed', String(saved))
    control.querySelector('span').textContent = saved ? '已收藏' : '收藏文章'
  }
  function bindFavorite(control,path,title) {
    mark(control,path)
    control.onclick = () => {
      const posts = favorites()
      const index = posts.findIndex(item => item.path === path)
      if (index >= 0) posts.splice(index, 1)
      else posts.unshift({path,title})
      try { localStorage.setItem(key, JSON.stringify(posts)); mark(control,path); update() }
      catch (_) { control.querySelector('span').textContent = '无法保存' }
    }
  }
  Object.assign(window.sproutReading,{favorites,bindFavorite})
  function update() {
    const posts = favorites()
    const list = drawer.querySelector('.saved-list')
    list.replaceChildren()
    for (const post of posts) {
      const a = document.createElement('a')
      a.href = post.path
      a.textContent = post.title
      list.append(a)
    }
    if (!posts.length) list.textContent = '在文章标题下点亮星星，就能在这里找到它。'
    if (save) mark(save,location.pathname)
  }
  if (drawer.showModal) {
    for (const trigger of document.querySelectorAll('[data-open-keeper]')) {
      trigger.hidden = false
      trigger.onclick = () => { update(); drawer.showModal() }
    }
    drawer.onclick = event => {
      if (event.target === drawer && event.clientX < drawer.getBoundingClientRect().left) drawer.close()
    }
  }
  if (save) {
    bindFavorite(save,location.pathname,document.querySelector('.article-title a').textContent.trim())
    window.addEventListener('pageshow', update)
    window.addEventListener('storage', update)
  }

  const courier = document.querySelector('.messenger')
  const books = [...document.querySelectorAll('.entry .post-link')]
  if (courier) {
    courier.hidden = false
    if (!books.length) {
      courier.disabled = true
      courier.removeAttribute('title')
    } else courier.onclick = () => {
      const unread = books.filter(book => !book.classList.contains('has-stamp'))
      const choices = unread.length ? unread : books
      const book = choices[Math.floor(Math.random() * choices.length)]
      const sheet = document.getElementById('town-sheet')
      sheet.querySelector('.window-head use').setAttribute('href', `${document.body.dataset.root}sky/ui.svg#journal`)
      sheet.querySelector('h2').textContent = '小芽的推荐信'
      const title = document.createElement('strong')
      title.textContent = book.textContent
      const summary = document.createElement('p')
      summary.textContent = book.closest('.entry').querySelector('.summary').textContent
      const link = document.createElement('a')
      link.className = 'play-key'
      link.href = book.href
      link.textContent = '打开文章'
      sheet.querySelector('.sheet-body').replaceChildren(title, summary, link)
      sheet.showModal()
    }
  }

  // Keep effects in the current top layer; never intercept clicks, selection or drags.
  document.addEventListener('click', event => {
    if (!event.detail || reduced.matches || document.body.classList.contains('still') || document.documentElement.dataset.mood === 'memorial' || !Element.prototype.animate) return
    if (event.target.closest('input,textarea,pre,code,.fancybox__container,.view,.stick,[contenteditable]') || !window.getSelection()?.isCollapsed) return
    const layer = event.target.closest('dialog[open]') || document.body
    if (layer.querySelectorAll('.star-dust').length >= 30) return
    for (let i = 0; i < 6; i++) {
      const angle = Math.PI * (i / 3 + .1)
      const distance = 22 + Math.random() * 22
      const star = document.createElement('i')
      star.className = 'star-dust'
      star.setAttribute('aria-hidden','true')
      star.style.left = `${event.clientX - 6}px`
      star.style.top = `${event.clientY - 6}px`
      star.style.color = ['#f1ae37','#38b7a0','#ffcc61'][i % 3]
      layer.append(star)
      const flight = star.animate([
        {transform:'scale(.4)',opacity:1},
        {transform:`translate(${Math.cos(angle)*distance}px,${Math.sin(angle)*distance - 9}px) scale(1.1) rotate(65deg)`,opacity:.95,offset:.55},
        {transform:`translate(${Math.cos(angle)*distance*1.25}px,${Math.sin(angle)*distance + 5}px) scale(0) rotate(140deg)`,opacity:0}
      ], {duration:480, easing:'ease-out'})
      flight.onfinish = flight.oncancel = () => star.remove()
    }
  })
})()

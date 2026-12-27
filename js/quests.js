// The passport owns stamps. Re-reading counts for today, never as a new stamp.
(() => {
  const root = document.body.dataset.root || '/'
  const prefix = `sprout:${root}:`
  const key = prefix + 'quests'
  const reading = window.sproutReading
  const tasks = ['翻开一篇文章', '找到段落间的小宝箱', '读到文末的印章处']
  const buddy = document.createElement('button')
  buddy.className = 'quest-buddy'
  buddy.type = 'button'
  buddy.setAttribute('aria-haspopup', 'dialog')
  buddy.setAttribute('aria-controls', 'quest-book')
  buddy.innerHTML = '<img alt="" width="58" height="58"><span>✦</span>'
  buddy.querySelector('img').src = root + 'sky/courier.webp'

  const book = document.createElement('dialog')
  book.id = 'quest-book'
  book.setAttribute('aria-labelledby', 'quest-title')
  book.innerHTML = `
    <header><div><small>风铃图书馆</small><h2 id="quest-title">小芽的阅读手帐</h2></div>
      <button type="button" aria-label="关闭手帐" autofocus>×</button></header>
    <section><h3>每日任务 <span></span></h3><ul></ul><small></small></section>
    <h3>阅读成就 <span></span></h3><ul class="quest-medals"></ul>
    <footer><button type="button"></button><small></small></footer>`
  document.body.append(buddy, book)

  // Stay off the title screen, including on short landscape displays.
  const journal = document.querySelector('#journal')
  if (journal && document.querySelector('#start') && 'IntersectionObserver' in window) {
    buddy.hidden = true
    new IntersectionObserver(([entry]) => {
      buddy.hidden = !entry.isIntersecting
    }, { rootMargin: '0px 0px -100px' }).observe(journal)
  }

  const chests = new Map()
  function mount(container, path, onFinish) {
    const finish = container.querySelector('.finish-log')
    const content = container.querySelector('.article-content')
    if (!finish || !content) return () => {}
    const chest = document.createElement('button')
    chest.type = 'button'
    chest.className = 'quest-chest'
    chest.innerHTML = `<svg aria-hidden="true" viewBox="0 0 40 40" fill="#af5a39" stroke="#623b30" stroke-width="2" stroke-linejoin="round">
      <g><path d="M4 19v-3q0-8 8-8h16q8 0 8 8v3z"/><path fill="#ffd877" d="M10 19V9l4-1v11zm16 0V8l4 1v10z"/></g>
      <path d="M4 19h32v13H4z"/><path fill="#ffd877" d="M3 18h34v4H3zm0 12h34v4H3zm13-13h8v9h-8z"/>
      <circle cx="20" cy="21" r="1"/><path fill="#fff3ab" stroke="#de9633" d="M33 2l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/>
    </svg><span aria-live="polite"></span>`
    // Vary the hiding spot by post without splitting code, lists or quotations.
    const spots = content.querySelectorAll(':scope > :is(p,ul,ol,blockquote,figure)')
    const seed = [...path].reduce((n, c) => (31 * n + c.charCodeAt(0)) >>> 0, 0)
    const spot = spots[Math.floor(spots.length * (0.35 + seed % 45 / 100))]
    if (spot) spot.after(chest)
    else content.append(chest)
    chests.set(chest, path)
    chest.onclick = () => record('chest', path)
    reading.stamp(finish, path)
    record('visit')
    let observer
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting || !finish.isConnected || !chests.has(chest)) return
        reading.stamp(finish, path, true)
        record('read')
        onFinish?.(finish)
      })
      observer.observe(finish)
    }
    return () => { observer?.disconnect(); chests.delete(chest); chest.remove() }
  }

  const today = () => new Date(Date.now() + 8*3600000).toISOString().slice(0,10)
  let memory = {}
  let offline = false
  function read(name, fallback) {
    try { return JSON.parse(localStorage.getItem(name)) ?? fallback }
    catch (_) { return fallback }
  }
  function state() {
    const saved = offline ? memory : read(key, {})
    const day = today()
    return {
      day,
      opened: saved.day === day && Array.isArray(saved.opened) ? saved.opened : [],
      visited: saved.day === day && !!saved.visited,
      read: saved.day === day && !!saved.read,
      chests: Array.isArray(saved.chests) ? saved.chests : [],
      days: Number.isSafeInteger(saved.days) ? saved.days : 0,
      folded: !!saved.folded
    }
  }
  const complete = s => s.visited && s.opened.length > 0 && s.read
  function record(action, path) {
    const s = state()
    const wasComplete = complete(s)
    if (action === 'fold') s.folded = !s.folded
    else {
      s.visited = true
      if (action === 'read') s.read = true
      if (action === 'chest') {
        if (!s.chests.includes(path)) s.chests.push(path)
        if (!s.opened.includes(path)) s.opened.push(path)
      }
    }
    if (!wasComplete && complete(s)) s.days++
    memory = s
    try { localStorage.setItem(key, JSON.stringify(s)) }
    catch (_) { offline = true }
    render()
  }

  const fold = book.querySelector('footer button')
  function render() {
    const s = state()
    const done = [s.visited, s.opened.length > 0, s.read]
    const count = done.filter(Boolean).length
    buddy.classList.toggle('is-folded', s.folded)
    buddy.title = `阅读手帐 · 每日任务 ${count}/3`
    buddy.setAttribute('aria-label', buddy.title)
    buddy.querySelector('span').textContent = count === 3 ? '✓' : '✦'
    for (const [chest, path] of chests) {
      const found = s.chests.includes(path)
      chest.disabled = s.opened.includes(path)
      chest.title = chest.disabled ? '今天已开启' : '打开隐藏宝箱'
      chest.setAttribute('aria-label', chest.title)
      chest.querySelector('span').textContent = chest.disabled ? `已开启 · 余额 ${wallet.balance()} 枚星砂` : found ? '再访宝箱' : ''
    }
    fold.textContent = s.folded ? '唤醒小芽' : '收起小芽'
    if (offline || ledgerMemory) book.querySelector('footer small').textContent = '手帐暂时无法保存'
    book.querySelector('section small').textContent = complete(s)
      ? `今日全勤！累计完成 ${s.days} 天` : '北京时间零点刷新，重读也算。每篇可收集一枚星砂。'
    book.querySelector('section ul').innerHTML = tasks.map((task, i) =>
      `<li class="${done[i] ? 'unlocked' : ''}"><b>${done[i] ? '✓' : '○'}</b>${task}</li>`).join('')
    const n = reading.count()
    for (const label of document.querySelectorAll('[data-wallet]')) label.textContent = `${wallet.balance()} 星砂`
    const medals = [
      ['初次靠岸', '印章', n, 1], ['书海漫游', '印章', n, 3], ['图书馆长', '印章', n, 10],
      ['拾星人', '星砂', s.chests.length, 1], ['寻宝大师', '星砂', s.chests.length, 5], ['常驻旅人', '全勤', s.days, 3]
    ]
    const totals = book.querySelectorAll('h3 span')
    totals[0].textContent = `${count} / 3`
    totals[1].textContent = `${medals.filter(([, , value, goal]) => value >= goal).length} / ${medals.length}`
    book.querySelector('.quest-medals').innerHTML = medals.map(([title, type, value, goal]) =>
      `<li class="${value >= goal ? 'unlocked' : ''}"><b>${value >= goal ? '★' : '☆'}</b>${title}<small>${type} ${Math.min(value, goal)}/${goal}</small></li>`).join('')
  }

  // Lifetime finds and gifts fund the purse. Never deduct from achievement counts.
  const ledgerKey = prefix + 'wallet'
  let ledgerMemory
  function ledger() {
    const saved = ledgerMemory || read(ledgerKey, {})
    return { purchases: {...saved.purchases}, gifts: {...saved.gifts} }
  }
  function commit(value) {
    try { localStorage.setItem(ledgerKey, JSON.stringify(value)); ledgerMemory = null }
    catch (_) { ledgerMemory = value }
    render()
    return true
  }
  const sum = items => Object.values(items).reduce((total, value) => total + (Number.isSafeInteger(value) && value > 0 ? value : 0), 0)
  const wallet = window.sproutWallet = {
    balance() {
      const {purchases, gifts} = ledger()
      return Math.max(0, new Set(state().chests).size + sum(gifts) - sum(purchases))
    },
    owns(id) { return Object.hasOwn(ledger().purchases, id) },
    buy(id, price) {
      const value = ledger()
      if (!id || !Number.isSafeInteger(price) || price < 1 || price > wallet.balance() || wallet.owns(id)) return false
      value.purchases[id] = price
      return commit(value)
    },
    rewarded(id) { return Object.hasOwn(ledger().gifts, id) },
    reward(id, amount) {
      const value = ledger()
      if (!id || !Number.isSafeInteger(amount) || amount < 1 || Object.hasOwn(value.gifts, id)) return false
      value.gifts[id] = amount
      return commit(value)
    }
  }
  book.querySelector('header small').setAttribute('data-wallet', '')
  buddy.onclick = () => { render(); book.showModal() }
  book.querySelector('header button').onclick = () => book.close()
  fold.onclick = () => { record('fold'); book.close() }
  book.onclick = event => {
    if (event.target !== book) return
    const r = book.getBoundingClientRect()
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) book.close()
  }
  window.addEventListener('storage', event => {
    if (!event.key || [key, ledgerKey, prefix + 'stamps'].includes(event.key)) render()
  })
  window.addEventListener('pageshow', render)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render() })
  function scheduleReset() {
    const untilMidnight = 86400000 - (Date.now() + 8*3600000) % 86400000
    setTimeout(() => { render(); scheduleReset() }, untilMidnight + 100)
  }
  scheduleReset()
  reading.mount = mount
  reading.foundChests = () => state().chests
  reading.openJournal = buddy.onclick
  mount(document, location.pathname)
  render()
})()

// The passport owns stamps. Re-reading counts for today, never as a new stamp.
(() => {
  const root = document.body.dataset.root || '/'
  const prefix = `sprout:${root}:`
  const key = prefix + 'quests'
  const reading = window.sproutReading
  const tasks = ['翻开一篇文章', '找到段落间的小宝箱', '读到文末的印章处']
  const icon = name => `<svg class="relic" aria-hidden="true"><use href="${root}sky/ui.svg#${name}"/></svg>`
  const buddy = document.createElement('button')
  buddy.className = 'quest-buddy'
  buddy.type = 'button'
  buddy.setAttribute('aria-haspopup', 'dialog')
  buddy.setAttribute('aria-controls', 'quest-book')
  buddy.innerHTML = '<img alt="" width="58" height="58"><span></span>'
  buddy.querySelector('img').src = root + 'sky/courier.webp'

  const book = document.createElement('dialog')
  book.id = 'quest-book'
  book.setAttribute('aria-labelledby', 'quest-title')
  book.innerHTML = `
    <header class="window-head">${icon('journal')}<h2 id="quest-title">小芽手账</h2>
      <div class="quest-purse">${icon('sand')}<span data-wallet></span></div>
      <button class="close-key" type="button" aria-label="关闭手账" autofocus>×</button></header>
    <div class="quest-pass">
      <img alt="" src="${root}sky/courier.webp" width="62" height="62">
      <div class="quest-rank">
        <div><span data-worn-title>游客</span> <b data-level></b><span data-count></span></div>
        <div class="level-track" aria-hidden="true"><i></i></div>
        <small data-next></small>
      </div>
    </div>
    <section><h3>每日任务 <span></span></h3><ul></ul><small></small></section>
    <h3>旅行成就 <span></span><a class="quest-bag" href="${root}#bag">${icon('bag')}角色背包</a></h3>
    <ul class="quest-medals"></ul>
    <footer><button type="button"></button><small></small></footer>`
  book.querySelector('.quest-bag').onclick = () => book.close()
  document.body.append(buddy, book)

  // Move the post's actual link. Town book pages have their own close controls.
  const finishLog = document.querySelector('.article-inner > .finish-log')
  const townLink = finishLog?.querySelector('a.play-key')
  if (townLink) {
    const mobile = matchMedia('(max-width: 860px)')
    const pass = book.querySelector('.quest-pass')
    const position = () => (mobile.matches ? pass : finishLog).append(townLink)
    townLink.insertAdjacentHTML('afterbegin', icon('town'))
    mobile.addEventListener('change', position)
    position()
  }

  // Stay off the title screen, including on short landscape displays.
  const journal = document.querySelector('#journal')
  if (journal && document.querySelector('#start') && 'IntersectionObserver' in window) {
    buddy.hidden = true
    new IntersectionObserver(([entry]) => {
      buddy.hidden = !entry.isIntersecting
    }, { root: document, rootMargin: '0px 0px -100px' }).observe(journal)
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
      // Follow the actual reading viewport: the post document or the scrollable town page.
      observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting || !finish.isConnected || !chests.has(chest)) return
        reading.stamp(finish, path, true)
        record('read')
        onFinish?.(finish)
      }, { root: container })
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
      title: saved.title,
      folded: !!saved.folded
    }
  }
  // The journal and wardrobe use the same lifetime progress, not the spendable balance.
  function achievements(s = state()) {
    const stamps = reading.count(), finds = s.chests.length
    const {purchases, gifts} = ledger(), rewards = Object.keys(gifts)
    const gear = Object.keys(purchases).filter(id => !id.startsWith('nest:')).length
    const furniture = Object.keys(purchases).length - gear
    const friends = rewards.filter(k => k.startsWith('bond:') && k.endsWith(':2')).length
    const close = rewards.filter(k => k.startsWith('bond:') && k.endsWith(':4')).length
    const shared = rewards.filter(k => k.startsWith('together:')).length
    const stars = read(prefix + 'town-stars', [])?.length || 0
    const memories = reading.memories(), sent = memories.filter(e => e.kind === 'give')
    const letters = memories.filter(e => e.kind === 'letter').length
    const home = read(prefix + 'nest', {}), seeds = Array.isArray(home.planted) ? home.planted.filter(Number.isInteger) : []
    const blooms = seeds.filter(n => stamps >= n + 2).length
    return [
      ['sprig', '初次靠岸', '印章', stamps, 1], ['journal', '书海漫游', '印章', stamps, 3],
      ['crown', '图书馆长', '印章', stamps, 10], ['sand', '拾星人', '宝箱', finds, 1],
      ['bag', '寻宝大师', '宝箱', finds, 5], ['stamp', '常驻旅人', '全勤', s.days, 3],
      ['pages', '拾页诗人', '印章', stamps, 6, 'journal'], ['shelf', '典藏学者', '印章', stamps, 24, 'journal'],
      ['treasure', '宝藏猎手', '宝箱', finds, 12, 'sand'], ['week', '七日之约', '全勤', s.days, 7, 'stamp'],
      ['star', '夜空向导', '星星', stars, 1, 'atlas'], ['beacon', '灯塔守望', '星星', stars, 5, 'crown'],
      ['outfit', '初试新装', '新装', gear, 1, 'bag'], ['tailor', '衣橱达人', '新装', gear, 9, 'bag'],
      ['maker', '木作学徒', '家具', furniture, 1, 'town'], ['builder', '筑梦匠人', '家具', furniture, 4, 'town'],
      ['sow', '新芽园丁', '播种', seeds.length, 1, 'sprig'], ['bloom', '满园花开', '开花', blooms, 3, 'sprig'],
      ['pals', '小镇熟客', '朋友', friends, 3, 'chat'], ['soul', '知音难觅', '知己', close, 1, 'chat'],
      ['circle', '八方知己', '知己', close, 8, 'crown'], ['readers', '灯下共读', '共读', shared, 1, 'journal'],
      ['give', '暖心手作', '送礼', sent.length, 1, 'bag'], ['exchange', '礼尚往来', '送礼', sent.length, 12, 'bag'],
      ['post', '见字如面', '来信', letters, 1, 'stamp'], ['postbox', '满箱心意', '来信', letters, 8, 'stamp']
    ].map(([badge, title, type, value, goal, icon = badge]) => ({
      badge, icon, title, type, value, goal, unlocked: value >= goal, equipped: value >= goal && badge === s.title
    }))
  }
  const complete = s => s.visited && s.opened.length > 0 && s.read
  function record(action, item) {
    const s = state()
    const wasComplete = complete(s)
    if (action === 'fold') s.folded = !s.folded
    else if (action === 'title') {
      const medal = achievements(s).find(m => m.badge === item && m.unlocked)
      if (!medal) return
      s.title = medal.equipped ? '' : medal.badge
    } else {
      s.visited = true
      if (action === 'read') s.read = true
      if (action === 'chest') {
        if (!s.chests.includes(item)) s.chests.push(item)
        if (!s.opened.includes(item)) s.opened.push(item)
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
    buddy.title = `小芽手账 · 每日任务 ${count}/3`
    buddy.setAttribute('aria-label', buddy.title)
    buddy.querySelector('span').innerHTML = icon(count === 3 ? 'check' : 'journal')
    for (const [chest, path] of chests) {
      const found = s.chests.includes(path)
      chest.disabled = s.opened.includes(path)
      chest.title = chest.disabled ? '今天已开启' : '打开隐藏宝箱'
      chest.setAttribute('aria-label', chest.title)
      chest.querySelector('span').textContent = chest.disabled ? `已开启 · 余额 ${wallet.balance()} 枚星砂` : found ? '再访宝箱' : ''
    }
    fold.textContent = s.folded ? '唤醒小芽' : '收起小芽'
    if (offline || ledgerMemory) book.querySelector('footer small').textContent = '手账暂时无法保存'
    reading.fillPassport(book.querySelector('.quest-rank'))
    book.querySelector('section small').textContent = complete(s)
      ? `今日全勤！累计完成 ${s.days} 天` : '每日零点刷新（北京时间）。重读也算，首次开箱得 1 星砂。'
    book.querySelector('section ul').innerHTML = tasks.map((task, i) =>
      `<li class="${done[i] ? 'unlocked' : ''}"><b aria-label="${done[i] ? '已完成' : '未完成'}">${done[i] ? icon('check') : ''}</b>${task}</li>`).join('')
    const medals = achievements(s)
    const worn = medals.find(m => m.equipped)
    for (const label of document.querySelectorAll('[data-worn-title]')) {
      label.textContent = worn?.title || label.dataset.wornTitle || '游客'
    }
    const balance = wallet.balance()
    for (const label of document.querySelectorAll('[data-wallet]')) label.textContent = `${balance} 星砂`
    const totals = book.querySelectorAll('h3 span')
    totals[0].textContent = `${count} / 3`
    totals[1].textContent = `${medals.filter(m => m.unlocked).length} / ${medals.length}`
    book.querySelector('.quest-medals').innerHTML = medals.map(({title, type, value, goal, icon: token, unlocked, equipped}) =>
      `<li class="${unlocked ? 'unlocked' : ''}">${icon(token)}<b>${title}</b><small>${equipped ? '佩戴中' : `${type} ${Math.min(value, goal)}/${goal}`}</small></li>`).join('')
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
  buddy.onclick = () => { render(); book.showModal(); book.scrollTop = 0 }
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
  reading.achievements = achievements
  reading.refreshJournal = render
  reading.wearTitle = badge => record('title', badge)
  reading.mount = mount
  reading.foundChests = () => state().chests
  reading.openJournal = buddy.onclick
  mount(document, location.pathname)
  render()
})()

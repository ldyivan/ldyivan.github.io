// All dates are civil dates in China, independent of the visitor's time zone.
(() => {
  const lookup = window.sproutCalendar
  if (!lookup) return
  const overrides = JSON.parse(document.currentScript.dataset.overrides)
  const root = document.documentElement
  const key = `sprout:${document.body.dataset.root}:quiet-scenery`
  const day = 86400000
  const dateAt = epoch => new Date(epoch).toISOString().slice(0,10)
  const header = document.querySelector('.port-header')
  const mark = document.querySelector('.town-mark')
  const town = document.querySelector('.town-world')
  const sky = document.getElementById('sky')
  const drawer = document.querySelector('.keeper-drawer')
  const calendar = document.createElement('dialog')
  calendar.className = 'game-dialog season-book'
  calendar.setAttribute('aria-label','小镇岁时历')
  calendar.innerHTML = '<form method="dialog"><button class="close-key" aria-label="关闭">×</button></form><small>小镇岁时历 · 北京时间</small><h2></h2><p></p><h3>接下来 30 天</h3><ol></ol><button class="play-key" type="button"></button>'
  document.body.append(calendar)
  const toggle = calendar.querySelector('.play-key')
  function quiet(value) {
    root.classList.toggle('quiet-scenery', value)
    toggle.textContent = value ? '显示飘落装饰' : '隐藏飘落装饰'
  }
  try { quiet(localStorage.getItem(key) === '1') } catch (_) { quiet(false) }
  toggle.onclick = () => {
    quiet(!root.classList.contains('quiet-scenery'))
    try { localStorage.setItem(key, root.classList.contains('quiet-scenery') ? '1' : '0') } catch (_) {}
  }
  function openCalendar() {
    const list = calendar.querySelector('ol')
    list.replaceChildren()
    for (let i=1; i<=30; i++) {
      const date = dateAt(Date.parse(today) + i*day)
      const event = lookup(date, overrides)
      if (!event) continue
      const row = document.createElement('li')
      const when = document.createElement('time')
      when.dateTime = date
      when.textContent = date.slice(5).replace('-', '.')
      row.append(when, event.names.join(' · '))
      list.append(row)
    }
    if (!list.children.length) list.textContent = '暂无节日记录'
    calendar.showModal()
    calendar.scrollTop = 0
  }
  function badge(event) {
    const button = document.createElement('button')
    button.className = 'season-badge'
    button.setAttribute('aria-haspopup','dialog')
    button.title = `${event.names.join(' · ')} · 查看岁时历`
    button.textContent = `${event.icon || ''} ${event.name}`
    button.onclick = openCalendar
    return button
  }
  if (drawer) {
    const key = document.createElement('button')
    key.className = 'calendar-key'
    key.setAttribute('aria-haspopup','dialog')
    key.textContent = '小镇岁时历　›'
    key.onclick = openCalendar
    drawer.querySelector('.keeper-slot').after(key)
  }
  function atmosphere(event) {
    const layer = document.createElement('div')
    layer.className = 'season-air'
    layer.setAttribute('aria-hidden','true')
    // Keep the centre clear for reading and the player. No per-frame JS.
    for (let i = 0; i < 12; i++) {
      const fleck = document.createElement('i')
      if (i % 3 === 0 && event.icon && event.icon !== '🇨🇳') fleck.textContent = event.icon
      const inset = 1 + (i*7 % 13)
      fleck.style[i % 2 ? 'left' : 'right'] = `${inset}%`
      fleck.style.animationDelay = `${-i * 2.83}s`
      fleck.style.animationDuration = `${11 + (i*5 % 8)}s`
      fleck.style.width = `${7 + i%5}px`
      layer.append(fleck)
    }
    if (/春节|元宵|除夕|小年|国庆|元旦|新春|中秋|破五/.test(event.name)) {
      layer.classList.add('lanterns')
      layer.append(document.createElement('b'), document.createElement('b'))
    }
    return layer
  }
  let today, timer
  function refresh() {
    clearTimeout(timer)
    const local = Date.now() + 8*3600000
    timer = setTimeout(refresh, day - local%day + 250)
    const date = dateAt(local)
    if (date === today) return
    today = date
    calendar.close()
    document.querySelectorAll('.season-air,.season-badge,.season-strip').forEach(el => el.remove())
    const event = lookup(today, overrides)
    delete root.dataset.mood
    delete root.dataset.festival
    if (mark) mark.textContent = 'SPROUT TOWN'
    if (!event) {
      calendar.querySelector('h2').textContent = '小镇岁时历'
      calendar.querySelector('p').textContent = `${today}　今天没有节日安排。`
      toggle.hidden = true
      document.dispatchEvent(new Event('sprout:season'))
      return
    }
    root.dataset.mood = event.mood
    root.dataset.festival = event.name
    const restrained = ['memorial','quiet'].includes(event.mood)
    calendar.querySelector('h2').textContent = `${event.icon || ''} ${event.name}`
    calendar.querySelector('p').textContent = `${today}　${event.names.join(' · ')}`
    toggle.hidden = restrained
    const strip = document.createElement('div')
    strip.className = 'season-strip'
    strip.append(badge(event))
    header.after(strip)
    mark?.replaceChildren(badge(event))
    if (town) {
      // An inert label won't take movement keys away from the game.
      const note = document.createElement('span')
      note.className = 'season-badge'
      note.textContent = `${event.icon || ''} ${event.name}`
      sky.querySelector('.town-compass').append(note)
    }
    if (!restrained) {
      const air = atmosphere(event)
      document.body.append(air)
      town?.append(air.cloneNode(true))
    }
    document.dispatchEvent(new Event('sprout:season'))
  }
  refresh()
  window.addEventListener('pageshow', refresh)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh() })
})()

(() => {
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch (_) {
      const input = document.createElement('textarea')
      const focus = document.activeElement
      input.style.cssText = 'position:fixed;top:0;left:0;opacity:0'
      input.value = text
      input.readOnly = true
      ;(focus?.closest('dialog') || document.body).append(input)
      input.select()
      try { return document.execCommand('copy') }
      catch (_) { return false }
      finally { input.remove(); focus?.focus({preventScroll:true}) }
    }
  }

  function enhanceCode(block, observers) {
    const code = block.matches('pre') ? block : block.querySelector('td.code pre, pre:not(.gutter pre)')
    if (!code) return
    const box = document.createElement('div')
    box.className = 'code-box'
    const bar = document.createElement('div')
    bar.className = 'code-tools'
    const label = document.createElement('strong')
    const language = [...block.classList, ...(code.querySelector('code')?.classList || [])].find(c => c !== 'highlight' && c !== 'hljs')
    label.textContent = language?.replace(/^lang(uage)?-/, '') || 'Code'
    const toggle = document.createElement('button')
    toggle.textContent = '展开'
    toggle.setAttribute('aria-expanded', 'false')
    toggle.onclick = () => {
      const expanded = box.classList.toggle('expanded')
      toggle.textContent = expanded ? '收起' : '展开'
      toggle.setAttribute('aria-expanded', String(expanded))
    }
    const button = document.createElement('button')
    button.textContent = '复制代码'
    button.setAttribute('aria-live', 'polite')
    let timer
    button.onclick = async () => {
      // Hexo separates lines with <br>, which textContent otherwise discards.
      const content = code.cloneNode(true)
      content.querySelectorAll('br').forEach(br => br.replaceWith('\n'))
      const ok = await copy(content.textContent)
      clearTimeout(timer)
      button.textContent = ok ? '✓ 已复制' : '请手动复制'
      if (!ok) window.getSelection()?.selectAllChildren(code)
      timer = setTimeout(() => { button.textContent = '复制代码' }, 2000)
    }
    bar.append(label, toggle, button)
    block.before(box)
    box.append(bar, block)
    block.tabIndex = 0
    const measure = () => { toggle.hidden = !box.classList.contains('expanded') && block.scrollHeight <= block.clientHeight + 1 }
    measure()
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(measure)
      observer.observe(block)
      observers.push(observer)
    }
  }

  const gallery = document.querySelector('[data-fancybox-src]')
  let ready
  function loadGallery() {
    if (!ready) ready = new Promise((resolve, reject) => {
      const css = document.createElement('link')
      css.rel = 'stylesheet'
      css.href = gallery.dataset.css
      const script = document.createElement('script')
      script.src = gallery.dataset.fancyboxSrc
      script.onload = resolve
      script.onerror = reject
      document.head.append(css, script)
    })
    return ready
  }
  function enhancePhoto(img) {
    if (img.closest('button,pre,code,[data-no-preview]')) return
    let link = img.closest('a')
    if (link && !link.matches('[data-fancybox],.fancybox') && !/\.(png|jpe?g|webp|avif|gif|svg)$/i.test(link.pathname)) return
    if (!link) {
      const node = img.closest('picture') || img
      link = document.createElement('a')
      link.href = img.currentSrc || img.src
      node.before(link)
      link.append(node)
      link.dataset.inlinePhoto = ''
    }
    link.classList.add('preview-link')
    link.setAttribute('aria-label', `预览图片：${img.alt || img.title || '正文插图'}`)
    link.setAttribute('aria-haspopup','dialog')
  }
  async function preview(event) {
    const article = event.currentTarget
    const link = event.target.closest('.preview-link')
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const links = [...article.querySelectorAll('.preview-link')]
    const slides = links.map(a => {
      const img = a.querySelector('img')
      const caption = document.createElement('span')
      caption.textContent = a.dataset.caption || img.alt || a.title || ''
      return {type:'image', src:a.hasAttribute('data-inline-photo') ? img.currentSrc || img.src : a.href, caption:caption.innerHTML}
    })
    try {
      await loadGallery()
      Fancybox.show(slides, {
        startIndex:links.indexOf(link),
        l10n:{CLOSE:'关闭', NEXT:'下一张', PREV:'上一张', MODAL:'图片预览，按 Esc 关闭',
          ITERATEZOOM:'缩放', TOGGLEZOOM:'缩放', TOGGLE_THUMBS:'缩略图', TOGGLE_SLIDESHOW:'自动播放',
          TOGGLE_FULLSCREEN:'切换全屏', DOWNLOAD:'下载', IMAGE_ERROR:'图片加载失败'}
      })
    } catch (_) { location.href = link.href }
  }

  function fonts(article, kit) {
  if (!kit) return
  const key = `sprout:${document.body.dataset.root}:font`
  const steps = kit.querySelectorAll('.font-step')
  let size = 16
  function setSize(value) {
    size = Math.min(22, Math.max(14, value))
    article.style.fontSize = `${size}px`
    kit.querySelector('output').textContent = `${size}px`
    steps[0].disabled = size === 14
    steps[1].disabled = size === 22
    try { localStorage.setItem(key, size) } catch (_) {}
  }
  try { size = Number(localStorage.getItem(key)) || size } catch (_) {}
  steps[0].onclick = () => setSize(size - 1)
  steps[1].onclick = () => setSize(size + 1)
  setSize(size)
  kit.hidden = false
  }

  function mount(container, showPhoto) {
    const article = container.querySelector('.article-content')
    if (!article) return
    const observers = []
    function enhance() {
      for (const block of article.querySelectorAll('figure.highlight, pre')) {
        if (!block.closest('.code-box') && !block.matches('figure.highlight pre')) enhanceCode(block, observers)
      }
      if (gallery || showPhoto) article.querySelectorAll('img').forEach(enhancePhoto)
    }
    const click = showPhoto || preview
    enhance()
    fonts(article, container.querySelector('.reading-kit'))
    article.addEventListener('click', click)
    if (container === document) window.addEventListener('hexo-blog-decrypt', enhance)
    return () => {
      article.removeEventListener('click', click)
      window.removeEventListener('hexo-blog-decrypt', enhance)
      observers.forEach(observer => observer.disconnect())
    }
  }
  window.sproutReader = {mount}
  if (document.currentScript) mount(document)
})()

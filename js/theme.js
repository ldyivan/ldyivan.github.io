// 代码块复制功能
function initCodeCopy() {
  // console.log('初始化代码复制功能')
  const highlights = document.querySelectorAll('.highlight')
  
  highlights.forEach(highlight => {
    // 创建复制按钮
    const copyButton = document.createElement('button')
    copyButton.className = 'copy-button'
    copyButton.textContent = '复制代码'
    highlight.appendChild(copyButton)
    
    // 点击复制事件
    copyButton.addEventListener('click', async () => {
      // 获取代码内容 - 修复获取方式
      const codeElement = highlight.querySelector('td.code pre') || highlight.querySelector('pre code') || highlight.querySelector('pre')
      if (!codeElement) {
        // console.error('未找到代码元素')
        return
      }
      
      // 获取纯文本内容，移除多余的行号
      const code = codeElement.textContent || codeElement.innerText
      
      try {
        // 尝试使用现代 Clipboard API
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(code)
          showCopyResult(copyButton, true)
        } else {
          // 回退方案：创建临时textarea
          const textArea = document.createElement('textarea')
          textArea.value = code
          textArea.style.position = 'fixed'
          textArea.style.left = '0'
          textArea.style.top = '0'
          textArea.style.opacity = '0'
          document.body.appendChild(textArea)
          textArea.focus()
          textArea.select()
          
          try {
            const successful = document.execCommand('copy')
            if (successful) {
              showCopyResult(copyButton, true)
            } else {
              showCopyResult(copyButton, false)
            }
          } catch (err) {
            console.error('复制失败:', err)
            showCopyResult(copyButton, false)
          }
          
          document.body.removeChild(textArea)
        }
      } catch (err) {
        console.error('复制失败:', err)
        showCopyResult(copyButton, false)
      }
    })
  })
}

// 显示复制结果
function showCopyResult(button, success) {
  const originalText = button.textContent
  button.textContent = success ? '已复制!' : '复制失败'
  button.classList.toggle('copied', success)
  
  setTimeout(() => {
    button.textContent = originalText
    button.classList.remove('copied')
  }, 2000)
}

  // 初始化文章目录
  function initArticleToc() {
    const tocButton = document.querySelector('.toc-toggle')
    const articleToc = document.getElementById('article-toc')
    
    if (!tocButton || !articleToc) {
      // console.log('目录元素未找到')
      return
    }
    
    // console.log('初始化目录功能')
    
    // 切换目录显示状态
    const toggleToc = (show) => {
      if (show === undefined) {
        show = articleToc.classList.contains('collapsed')
      }
      articleToc.classList.toggle('collapsed', !show)
      tocButton.classList.toggle('active', show)
    }
    
    // 点击按钮切换目录显示状态
    tocButton.addEventListener('click', () => {
      // console.log('点击目录按钮')
      toggleToc()
    })
    
    // 点击文档其他地方关闭目录
    document.addEventListener('click', (e) => {
      if (!articleToc.classList.contains('collapsed') && // 目录展开状态
          !articleToc.contains(e.target) && // 点击不在目录内
          e.target !== tocButton && // 点击不是目录按钮
          !tocButton.contains(e.target)) { // 点击不在目录按钮内
        toggleToc(false)
      }
    })
    
    // 点击目录项时滚动到对应位置
    const tocLinks = articleToc.getElementsByTagName('a')
    Array.from(tocLinks).forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault()
        const targetId = decodeURIComponent(link.getAttribute('href').slice(1))
        const targetElement = document.getElementById(targetId)
        
        if (targetElement) {
          // 计算目标位置，考虑固定导航栏的高度
          const offset = 80 // 根据实际导航栏高度调整
          const targetPosition = targetElement.getBoundingClientRect().top + window.scrollY - offset
          
          // 平滑滚动到目标位置
          window.scrollTo({
            top: targetPosition,
            behavior: 'smooth'
          })
          
          // 关闭目录
          toggleToc(false)
        }
      })
    })
    
    // 监听滚动事件，更新目录项的激活状态
    const updateActiveLink = () => {
      const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4'))
      const scrollPosition = window.scrollY + 100 // 添加偏移量以提前激活
      
      let currentHeading = null
      for (const heading of headings) {
        if (heading.offsetTop <= scrollPosition) {
          currentHeading = heading
        } else {
          break
        }
      }
      
      Array.from(tocLinks).forEach(link => {
        link.classList.remove('active')
        if (currentHeading && link.getAttribute('href') === `#${currentHeading.id}`) {
          link.classList.add('active')
        }
      })
    }
    
    window.addEventListener('scroll', updateActiveLink)
    updateActiveLink() // 初始化时执行一次
    
    // 初始状态为收起
    toggleToc(false)
  }

// 站点导航和阅读工具。脚本使用 defer，不依赖 window.load 或第三方资源。
const menuButton = document.getElementById('menu-toggle')
const menu = document.getElementById('site-menu')
function toggleMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open))
  menu.classList.toggle('open', open)
}
menuButton.addEventListener('click', () => toggleMenu(!menu.classList.contains('open')))
document.addEventListener('click', event => {
  if (menu.classList.contains('open') && !menuButton.contains(event.target)) toggleMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    toggleMenu(false)
    menuButton.focus()
  }
})

document.querySelector('.dark-mode-toggle')?.addEventListener('click', () => {
  const html = document.documentElement
  html.dataset.theme = html.dataset.theme === 'dark' ? 'light' : 'dark'
  try { localStorage.setItem('theme', html.dataset.theme) } catch (_) {}
})

const topButton = document.querySelector('.back-to-top')
const progressBar = document.getElementById('reading-progress-bar')
const articleBody = document.querySelector('.article-content')
function updateReading() {
  if (topButton) topButton.hidden = scrollY < 300
  if (!progressBar || !articleBody) return
  const { top, height } = articleBody.getBoundingClientRect()
  const fraction = (innerHeight - top) / height
  progressBar.style.width = `${Math.min(1, Math.max(0, fraction)) * 100}%`
}
window.addEventListener('scroll', updateReading, { passive: true })
window.addEventListener('resize', updateReading)
updateReading()
topButton?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }))

// Only custom Font Awesome icons need the font on the map.
if (document.getElementById('sky') && document.querySelector('.custom-icon')) {
  const css = document.createElement('link')
  css.rel = 'stylesheet'
  css.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css'
  document.head.append(css)
}

const gallery = document.querySelector('[data-fancybox-src]')
const photos = [...document.querySelectorAll('.article-content a[data-fancybox], .article-content a.fancybox')]
if (gallery && photos.length) {
  let ready
  photos.forEach((photo, startIndex) => photo.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return
    event.preventDefault()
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
    ready.then(() => Fancybox.show(photos.map(a => ({src: a.href, caption: a.title})), {startIndex}))
      .catch(() => { location.href = photo.href })
  }))
}
if (articleBody) {
  initArticleToc()
  initCodeCopy()
}

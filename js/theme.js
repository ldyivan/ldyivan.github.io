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
      tocButton.setAttribute('aria-expanded', String(show))
      tocButton.setAttribute('aria-label', show ? '收起目录' : '显示目录')
    }
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !articleToc.classList.contains('collapsed')) {
        toggleToc(false)
        tocButton.focus({preventScroll:true})
      }
    })
    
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
          targetElement.scrollIntoView({behavior:'smooth'})
          
          // 关闭目录
          toggleToc(false)
        }
      })
    })
    
    // 监听滚动事件，更新目录项的激活状态
    const updateActiveLink = () => {
      const headings = articleBody.querySelectorAll('h1, h2, h3, h4')
      
      let currentHeading = null
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top <= 100) {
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
// The menu may wrap after a resize or a font change. Keep anchors and the profile clear of it.
const masthead = document.querySelector('.port-header')
if ('ResizeObserver' in window) {
  let headerHeight
  new ResizeObserver(() => {
    const height = masthead.offsetHeight
    if (height === headerHeight) return
    headerHeight = height
    requestAnimationFrame(() => document.documentElement.style.setProperty('--port-height', `${headerHeight}px`))
  }).observe(masthead, {box:'border-box'})
}
const menuButton = document.getElementById('menu-toggle')
const menu = document.getElementById('site-menu')
// Move the actual controls, so keyboard focus and dialog handlers survive rotation.
const compactNav = matchMedia('(max-width: 860px)')
const dock = document.querySelector('.reading-dock')
if (dock) {
  const controls = [...document.querySelectorAll('.port-tools .tool-key:not(.menu-toggle)')]
  const position = () => {
    if (compactNav.matches) dock.prepend(...controls)
    else menuButton.before(...controls)
  }
  position()
  compactNav.addEventListener('change', position)
}
function toggleMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open))
  menu.classList.toggle('open', open)
}
compactNav.addEventListener('change', () => toggleMenu(false))
menuButton.addEventListener('click', event => {
  const open = !menu.classList.contains('open')
  toggleMenu(open)
  if (open && !event.detail) menu.querySelector('a')?.focus({preventScroll:true})
})
document.addEventListener('click', event => {
  if (menu.classList.contains('open') && !menuButton.contains(event.target) &&
      (!menu.contains(event.target) || event.target.closest('a'))) toggleMenu(false)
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

if (articleBody) initArticleToc()

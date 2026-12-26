// Only the shelf uses this module. The town stays paused behind its open sheet.
let styles
function paper() {
  return styles ||= Promise.all(['reader','town-book'].map(name => new Promise((resolve,reject) => {
    const link=document.createElement('link')
    link.rel='stylesheet';link.href=new URL(`../css/${name}.css`,import.meta.url)
    link.onload=resolve
    link.onerror=()=>{link.remove();reject(new Error('stylesheet'))}
    document.head.append(link)
  }))).catch(error=>{styles=null;throw error})
}

function url(value,base) {
  if(!value?.trim())return
  try {
    const target=new URL(value,base)
    if(/^https?:$/.test(target.protocol))return target
  } catch (_) {}
}
async function fetchPage(target,controller) {
  const timer=setTimeout(()=>controller.abort(),15000)
  try {
    const response=await fetch(target,{mode:'same-origin',signal:controller.signal})
    if(!response.ok || !response.headers.get('content-type')?.includes('text/html'))throw new Error('page')
    // A template keeps even image/frame loads inert. Never adopt untrusted nodes.
    const template=document.createElement('template')
    template.innerHTML=await response.text()
    return {root:template.content,base:new URL(response.url)}
  } finally { clearTimeout(timer) }
}
function external(link,target) {
  link.href=target.href;link.target='_blank';link.rel='noopener noreferrer'
  return link
}

const tags=new Set('p br hr h1 h2 h3 h4 h5 h6 a img div span pre code kbd samp var blockquote q cite abbr em b i strong s u del ins small mark sub sup ruby rt rp ul ol li dl dt dd figure figcaption table caption colgroup col thead tbody tfoot tr th td details summary time section article aside center wbr'.split(' '))
function articleFrom(root,base) {
  const source=root.querySelector('.article-content')
  if(!source || !root.querySelector('.finish-log') || source.querySelector('#hexo-blog-encrypt,.hbe-content,.hbe-input,[type=password]'))return
  if(!source.textContent.trim() && !source.querySelector('img'))return
  const content=document.createElement('div'), anchors=new Map()
  content.className='article-content'
  function copy(parent,input) {
    for(const node of input.childNodes) {
      if(node.nodeType===Node.TEXT_NODE) {parent.append(node.data);continue}
      if(node.nodeType!==Node.ELEMENT_NODE)continue
      const tag=node.localName
      if(!tags.has(tag))throw new Error('interactive content')
      const out=document.createElement(tag)
      if(node.id)anchors.set(node.id,out)
      if(node.title)out.title=node.title
      if(tag==='a') {
        const href=url(node.getAttribute('href'),base)
        if(href)external(out,href)
      } else if(tag==='img') {
        const src=url(node.getAttribute('src') || node.getAttribute('data-src'),base)
        if(!src)throw new Error('image')
        out.alt=node.alt;out.loading='lazy';out.src=src.href
      } else if(['td','th','ol','li'].includes(tag)) {
        for(const attr of ['rowspan','colspan','start','value']) {
          if(node.hasAttribute(attr))out.setAttribute(attr,node.getAttribute(attr))
        }
      }
      // Preserve Hexo syntax highlighting, not site UI classes, inline CSS or handlers.
      if(node.closest('figure.highlight,pre'))out.className=node.className
      copy(out,node);parent.append(out)
    }
  }
  copy(content,source)
  content.addEventListener('click',event=>{
    const link=event.target.closest('a[href]')
    if(!link?.hash || link.origin!==base.origin || link.pathname!==base.pathname)return
    let anchor
    try {anchor=anchors.get(decodeURIComponent(link.hash.slice(1)))} catch (_) {}
    if(anchor) {event.preventDefault();anchor.scrollIntoView()}
  })
  return content
}

// Fancybox on the document would be inert behind a native modal.
function photo(event) {
  const link=event.target.closest('a.preview-link')
  if(!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return
  event.preventDefault()
  const dialog=document.createElement('dialog'), image=new Image(),close=document.createElement('button')
  dialog.className='book-photo';dialog.setAttribute('aria-label','正文插图')
  image.alt=link.querySelector('img').alt;image.src=link.href
  close.textContent='关闭图片';close.onclick=()=>dialog.close()
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
  dialog.onclose=()=>dialog.remove()
  dialog.append(image,close);link.closest('dialog').append(dialog);dialog.showModal()
}

export function shelf({sky,sheet,body,cards,archive,element,button}) {
  const session=new AbortController(),{signal}=session
  sheet.addEventListener('close',()=>session.abort(),{once:true,signal})
  sky.addEventListener('close',()=>session.abort(),{once:true,signal})

  async function read(target,title,date,refresh) {
    const book=element('dialog',null,'town-book'),request=new AbortController()
    book.setAttribute('aria-label',title)
    const close=()=>book.close(),bar=element('div',null,'book-bar'),page=element('div',null,'book-page content-inner')
    page.tabIndex=0
    const kit=element('div',null,'reading-kit')
    kit.hidden=true
    kit.innerHTML='<button class="font-step" aria-label="减小字号">A−</button><output></output><button class="font-step" aria-label="增大字号">A+</button>'
    bar.append(button('合上',close,'book-close'),kit,external(element('a','查看原文'),target))
    const status=element('p','正在翻开书页…');status.setAttribute('role','status')
    page.append(element('small',`风铃图书馆 · ${date}`),element('h1',title),status)
    book.append(bar,page);document.body.append(book)
    let unmount,disconnect
    signal.addEventListener('abort',close,{once:true})
    book.onclose=()=>{
      signal.removeEventListener('abort',close)
      request.abort();unmount?.();disconnect?.();book.remove();refresh()
    }
    book.showModal()
    try {
      const [{root,base}]=await Promise.all([fetchPage(target,request),paper(),import('./reader.js')])
      if(!book.open || signal.aborted)return
      status.textContent='这篇文章包含加密或特殊内容，请查看原文。'
      const article=articleFrom(root,base)
      if(!article)return
      const finish=element('div',null,'finish-log');finish.setAttribute('role','status')
      finish.append(element('strong','本篇完'),button('返回书架',close,'play-key'))
      status.replaceWith(article,finish)
      disconnect=window.sproutReader.mount(book,photo)
      unmount=window.sproutReading?.mount(page,target.pathname)
      page.focus({preventScroll:true})
    } catch (_) {
      if(book.open && status.isConnected && !status.textContent.includes('特殊内容'))status.textContent='暂时无法加载书页，请查看原文。'
    }
  }

  async function turn(target) {
    const request=new AbortController(),abort=()=>request.abort()
    signal.addEventListener('abort',abort,{once:true})
    const loading=element('p','正在翻页…')
    body.replaceChildren(loading);sheet.scrollTop=0
    try {
      const {root,base}=await fetchPage(target,request)
      const entries=root.querySelectorAll('.journal .entry')
      if(!entries.length)throw new Error('entries')
      if(!signal.aborted && loading.isConnected)render(entries,root,base)
    } catch (_) {
      if(signal.aborted || !loading.isConnected)return
      loading.textContent='暂时无法翻页。'
      body.append(external(element('a','查看原页','play-key'),target),button('返回书架',initial,'sheet-back'))
    } finally {signal.removeEventListener('abort',abort)}
  }
  function render(entries,root,base) {
    body.replaceChildren()
    for(const card of entries) {
      const link=card.querySelector('.post-link'),target=url(link?.getAttribute('href'),base)
      if(!target)continue
      const date=card.querySelector('time')?.textContent || '',label=element('small')
      const refresh=()=>{label.textContent=date+(window.sproutReading?.hasStamp(target.pathname)?'　✓ 已读':'')}
      const item=target.origin===location.origin ? button('',()=>read(target,link.textContent,date,refresh),'book-row') : external(element('a',null,'book-row'),target)
      refresh();item.append(label,element('strong',link.textContent));body.append(item)
    }
    if(!body.children.length)body.append(element('p','书架还在等第一篇文章。'))
    if(archive)body.append(external(element('a','全部归档','play-key'),archive))
    const pages=root.querySelector('.journal .pagination')
    if(!pages)return
    const nav=element('nav',null,'pagination');nav.setAttribute('aria-label','书架分页')
    for(const part of pages.children) {
      const href=url(part.getAttribute('href'),base)
      const item=element(href?'a':'span',part.textContent,part.matches('.current')?'current':'')
      if(href) {
        external(item,href)
        if(href.origin===location.origin)item.onclick=event=>{event.preventDefault();turn(href)}
      }
      nav.append(item)
    }
    body.append(nav)
  }
  function initial(){render(cards,document,location.href)}
  initial()
}

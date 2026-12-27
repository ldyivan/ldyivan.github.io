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

let catalogue
const today=()=>Math.floor((Date.now()+8*3600000)/86400000)
async function entriesFor(cards,source) {
  const reading=window.sproutReading
  if(source==='bench')return reading.favorites().map(p=>({...p,date:'星标收藏',topics:[]}))
  try {
    catalogue ||= fetch(new URL('../town-posts.json',import.meta.url),{mode:'same-origin'}).then(response=>{
      if(!response.ok)throw Error('catalogue')
      return response.json()
    })
    return await catalogue
  } catch (_) {
    catalogue=null
    return cards.map(card=>({title:card.querySelector('.post-link').textContent,path:card.querySelector('.post-link').pathname,
      date:card.querySelector('time').textContent,topics:[...card.querySelectorAll('.entry-meta a,.entry-tags a')].map(a=>a.textContent)}))
  }
}

// The book and its stamps are shared by the library, residents and street props.
export function shelf({sky,sheet,body,cards,archive,element,button,discovery,back}) {
  const session=new AbortController(),{signal}=session
  sheet.addEventListener('close',()=>session.abort(),{once:true,signal})
  sky.addEventListener('close',()=>session.abort(),{once:true,signal})

  const day=today(),gift=`together:${day}`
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
      const save=element('button',null,'save-page book-save')
      save.append('★ ',element('span'))
      window.sproutReading.bindFavorite(save,target.pathname,title)
      page.querySelector('h1').before(save)
      const finish=element('div',null,'finish-log');finish.setAttribute('role','status')
      finish.append(element('strong','本篇完'),button(discovery ? '合上书页' : '返回书架',close,'play-key'))
      status.replaceWith(article,finish)
      disconnect=window.sproutReader.mount(book,photo)
      function sharedReading() {
        if(discovery?.source!=='daily' || today()!==day)return
        if(window.sproutWallet.reward(gift,1)) {
          const thanks=element('p',`${discovery.person.name}收到了你的读书印章。今日共读完成 · 星砂 +1`,'shared-reward')
          thanks.setAttribute('role','status');finish.before(thanks)
        }
      }
      unmount=window.sproutReading.mount(page,target.pathname,sharedReading)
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
  async function discover() {
    const {source,person}=discovery,reading=window.sproutReading
    const pending=body.firstElementChild
    const posts=await entriesFor(cards,source)
    if(signal.aborted || !pending.isConnected)return
    const note=element('div',null,'field-notes'),list=element('div',null,'discovery-books')
    const topics=element('div',null,'topic-keys')
    const introductions={
      stall:['今日到刊','按发布日期翻看最近的五篇文章。'],
      well:['井底的漂流瓶','优先捞起没有印章的文章。'],
      bench:['随身书签','这里收着你在博客和小镇点亮的星星。'],
      globe:['转一转，去别处看看','选一个分类或标签，翻到它的文章。'],
      shelf:['盖过章的故事','读完一篇博客文章，小屋的书架就会多一本藏书。'],
      tea:['温一壶旧时光','泡一壶茶，重读盖过印章的文章。'],
      sewing:['用星砂缝一件新衣','这些文章里还有宝箱，第一次打开可得到 1 星砂。'],
      daily:['每日共读',[
        '今天的信封里夹了这篇文章，读完记得盖章。',
        '我把今天最想留在相册里的这一页，分享给你。',
        '这是我今天从书架上挑出来的，要一起读吗？',
        '出发前，先陪我读完地图背面这篇故事吧。',
        '花开以前，我喜欢在苗圃边读这一篇。',
        '等面包出炉的这会儿，来读个热乎的故事。',
        '开船前还有点时间，这一页送给你。',
        '夜空不只有星星，还有没读完的故事。'
      ][person?.index]]
    }
    const [title,text]=introductions[source],hint=element('small')
    note.append(element('strong',title),element('p',text),hint)
    body.replaceChildren(note,topics,list,button(person ? `回去找${person.name}` : '打开完整书架',()=>{session.abort();back()},'sheet-back'))
    let topic,drawn,limit=6
    const stamped=post=>reading.hasStamp(post.path)
    function refresh() {
      if(!list.isConnected || signal.aborted)return
      let rows=posts
      list.replaceChildren();hint.textContent=''
      if(source==='daily' && posts.length) {
        rows=[posts[(day+person.index)%posts.length]]
        hint.textContent=today()!==day ? '新的一天到了，去找伙伴领取新的荐读吧。' :
          window.sproutWallet.rewarded(gift) ? '✓ 今天已共读 · 明天再来' : '读到文末 · 星砂 +1　每天可领一次'
      } else if(source==='well' && posts.length) {
        const unread=posts.filter(post=>!stamped(post))
        const pool=unread.length ? unread : posts
        drawn ||= pool[Math.floor(Math.random()*pool.length)]
        rows=[drawn];hint.textContent=unread.length ? `还有 ${unread.length} 篇未读` : '印章集齐了，再捞一篇回味吧。'
        if(pool.length>1 || drawn!==pool[0]) {
          const choices=pool.filter(post=>post!==drawn)
          list.append(button('再捞一篇',()=>{drawn=choices[Math.floor(Math.random()*choices.length)];refresh()},'sheet-back'))
        }
      } else if(source==='stall')rows=posts.slice(0,5)
      else if(source==='tea'||source==='shelf') {
        rows=posts.filter(stamped)
        if(source==='shelf')hint.textContent=`藏书 ${rows.length} 本`
      }
      else if(source==='bench')rows=reading.favorites().map(p=>({...p,date:'星标收藏',topics:[]}))
      else if(source==='globe' && topic)rows=posts.filter(p=>p.topics.includes(topic))
      else if(source==='sewing') {
        const found=new Set(reading.foundChests())
        rows=posts.filter(p=>!found.has(p.path))
      }
      if(!rows.length) {
        const empty={shelf:'书架还是空的。打开完整书架，读到文末就能收下第一本。',bench:'还没有书签。翻开任意文章，点标题旁的「收藏文章」。',tea:'还没有印章，读到文末再来喝杯茶吧。',sewing:'宝箱都找齐了，去试衣镜看看吧！'}
        list.append(element('p',empty[source] || '书架正等着第一篇文章。'))
      }
      for(const post of rows.slice(0,limit)) {
        const target=url(post.path,location.href)
        if(!target)continue
        const item=target.origin===location.origin ? button('',()=>read(target,post.title,post.date,refresh),'book-row') : external(element('a',null,'book-row'),target)
        item.append(element('small',[post.date,...post.topics.slice(0,3),stamped(post) ? '✓ 已读' : '未读'].join(' · ')),element('strong',post.title))
        list.append(item)
      }
      if(rows.length>limit)list.append(button(`再看 ${Math.min(6,rows.length-limit)} 篇`,()=>{limit+=6;refresh()},'sheet-back'))
    }
    if(source==='globe') {
      for(const value of [null,...new Set(posts.flatMap(p=>p.topics))]) {
        const key=button(value || '全部',()=>{
          topic=value;limit=6
          for(const chip of topics.children)chip.setAttribute('aria-pressed',String(chip===key))
          refresh()
        })
        key.setAttribute('aria-pressed',String(value===null));topics.append(key)
      }
    } else topics.hidden=true
    refresh()
  }
  function initial(){render(cards,document,location.href)}
  if(discovery)return discover()
  initial()
}

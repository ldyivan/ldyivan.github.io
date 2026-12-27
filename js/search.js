// Do not fetch or parse the full-site search index until a visitor searches.
(() => {
  const dialog = document.getElementById('search-popup')
  const results = dialog.querySelector('.search-results')
  const input = dialog.querySelector('input')
  let posts
  document.querySelector('.search-toggle').addEventListener('click', () => dialog.showModal())
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close() })
  dialog.querySelector('.search-form').addEventListener('submit', async event => {
    event.preventDefault()
    const term = input.value.trim().toLowerCase()
    if (!term) return
    const submit = event.target.querySelector('button')
    submit.disabled = true
    results.textContent = '搜索中…'
    try {
      if (!posts) {
        const response = await fetch(dialog.dataset.path)
        if (!response.ok) throw new Error()
        const xml = new DOMParser().parseFromString(await response.text(), 'text/xml')
        if (xml.querySelector('parsererror')) throw new Error()
        posts = [...xml.querySelectorAll('entry')]
      }
      const list = document.createDocumentFragment()
      for (const post of posts) {
        const title = post.querySelector('title')?.textContent || '无标题'
        if (!title.toLowerCase().includes(term) && !post.querySelector('content')?.textContent.toLowerCase().includes(term)) continue
        const url = post.querySelector('url')?.textContent
        if (!url) continue
        const link = document.createElement('a')
        link.href = new URL(url, new URL(document.body.dataset.root, location.origin))
        if (link.origin !== location.origin) continue
        const date = link.pathname.match(/\d{4}\/\d{2}\/\d{2}/)?.[0]
        const meta = document.createElement('small')
        const tags = [...post.querySelectorAll('category, tags tag')].map(node => node.textContent.trim())
        meta.textContent = [date, ...tags].filter(Boolean).join(' · ')
        link.append(title, meta)
        list.append(link)
      }
      results.replaceChildren(list.childElementCount ? list : '没有找到相关文章，换个关键词试试。')
    } catch (_) {
      results.textContent = '暂时无法读取搜索索引。'
    } finally { submit.disabled = false }
  })
})()

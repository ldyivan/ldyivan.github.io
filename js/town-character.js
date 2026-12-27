import { wardrobe, stars } from './town-art.js'
import { labels, itemIcon } from './town-shop.js'

// The pack has no second inventory: read the shop, journal and friend book on open.
export function openCharacter({sheet,body,show,element,button,shop,chat,preview,starCount,perform,sitting,photo}) {
  show('角色与背包','bag')
  body.append(sheet.querySelector('#character-profile').content.cloneNode(true))
  const q=selector=>body.querySelector(selector)
  const reading=window.sproutReading, model=q('.shop-model')
  const tabs=body.querySelectorAll('[data-pocket]')
  const list=q('.pocket-items'), hint=q('.pocket-hint'), more=q('.pocket-head button')
  reading.fillPassport(q('.character-stats'))
  q('[data-found]').textContent=`${starCount} / ${stars.length}`
  q('[data-wallet]').textContent=`${window.sproutWallet.balance()} 星砂`
  q('[data-worn-title]').textContent=reading.achievements().find(m=>m.equipped)?.title || '游客'

  const actions=element('div',null,'character-actions')
  actions.setAttribute('role','group');actions.setAttribute('aria-label','小芽的动作')
  for(const [id,label] of [['wave','挥手'],['happy','开心'],['shy','害羞'],['sit',sitting?'起身':'坐下']]) {
    const key=button(label,()=>perform(id,label))
    key.dataset.action=id;actions.append(key)
  }
  actions.append(button('拍照 · 邀请伙伴',()=>photo(),'photo-invite'))
  q('.character-pass').append(actions)

  function portrait() {
    const worn=Object.entries(wardrobe).map(([slot,items])=>items.find(([id])=>id===shop.outfit[slot])[1])
    model.setAttribute('aria-label',`当前穿搭：${worn.join('、')}`)
    preview(shop.outfit)
  }
  function heading(text,link,open) {
    q('.pocket-head b').textContent=text
    more.textContent=link+' ›'
    more.onclick=open
  }
  function gear() {
    const cards=[]
    function mark() {
      for(const card of cards) {
        const {slot,id}=card.dataset, active=shop.outfit[slot]===id
        card.setAttribute('aria-pressed',String(active))
        card.lastChild.textContent=active ? '穿戴中' : '换穿'
      }
    }
    for(const [slot,items] of Object.entries(wardrobe)) {
      const group=element('section',null,'gear-slot')
      group.append(element('h3',labels[slot]))
      for(const [id,name] of items) {
        if(!shop.owns(id)) continue
        const card=button('',()=>{
          if(shop.outfit[slot]===id)return
          hint.textContent=shop.wear(slot,id)
          mark();portrait()
        })
        card.dataset.slot=slot;card.dataset.id=id
        card.append(itemIcon(`${slot}-${id}`),element('strong',name),element('small'))
        group.append(card);cards.push(card)
      }
      list.append(group)
    }
    mark()
    heading(`已拥有 ${cards.length} / ${Object.values(wardrobe).flat().length}`,'星砂商店',shop.open)
    hint.textContent='点选装备即可换穿，不消耗星砂。'
  }
  function titles() {
    const medals=reading.achievements()
    heading(`已解锁 ${medals.filter(m=>m.unlocked).length} / ${medals.length}`,'小芽手账',reading.openJournal)
    hint.textContent='完成手账成就解锁称号，再点一次可卸下。'
    function mark(items) {
      items.forEach(({equipped,unlocked,type,value,goal},index)=>{
        const card=list.children[index]
        card.disabled=!unlocked
        card.setAttribute('aria-pressed',String(equipped))
        card.lastChild.textContent=equipped ? '卸下称号' : unlocked ? '佩戴' : `${type} ${value}/${goal}`
      })
    }
    for(const {badge,icon,title} of medals) {
      const card=button('',()=>{
        reading.wearTitle(badge)
        const current=reading.achievements()
        mark(current)
        const worn=current.find(m=>m.equipped)
        hint.textContent=worn ? `已佩戴「${worn.title}」，小镇与手账同步显示。` : '已卸下称号。'
      })
      card.append(itemIcon(icon,'ui'),element('strong',title),element('small'))
      list.append(card)
    }
    mark(medals)
  }
  function gifts() {
    const gifts=chat.souvenirs()
    heading(`已收藏 ${gifts.filter(g=>g.inscription).length} / ${gifts.length}`,'友人册',()=>chat.album())
    for(const {id,from,gift,inscription,n,goal,task} of gifts) {
      const card=element('div',null,inscription ? 'keepsake' : 'keepsake locked')
      card.append(itemIcon(id),element('strong',inscription ? gift : '神秘礼物'),
        element('small',inscription ? `${from} ·「${inscription}」` : `${from} · ${task} ${n}/${goal}`))
      list.append(card)
    }
    hint.textContent='成为知己或送出手作礼物可得到纪念品，最多同时展示四件。'
  }
  const pockets={gear,titles,gifts}
  function select(tab) {
    for(const key of tabs) key.setAttribute('aria-pressed',String(key===tab))
    list.replaceChildren()
    list.dataset.view=tab.dataset.pocket
    pockets[tab.dataset.pocket]()
  }
  for(const tab of tabs)tab.onclick=()=>select(tab)
  select(tabs[0]);portrait()
}

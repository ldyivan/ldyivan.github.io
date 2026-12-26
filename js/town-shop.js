import { wardrobe } from './town-art.js'

const labels={hat:'帽子',wings:'翅膀',coat:'服装'}

export function createShop({body,show,element,button,preview}) {
  const key=`sprout:${document.body.dataset.root}:town-outfit`
  const outfit={hat:'base',wings:'base',coat:'base'}
  const owns=id=>id==='base'||window.sproutWallet?.owns(id)
  try {
    const saved=JSON.parse(localStorage.getItem(key))
    for(const [slot,items] of Object.entries(wardrobe)) {
      const id=saved?.[slot]
      if(items.some(([item])=>item===id)&&owns(id)) outfit[slot]=id
    }
  } catch (_) { /* A blocked or damaged save must not prevent entering town. */ }

  function open() {
    show('星砂商店')
    const shop=element('div',null,'shop-fitting')
    const mirror=element('div',null,'shop-mirror'),model=element('canvas',null,'shop-model')
    const balance=element('b',null,'shop-balance'),hint=element('div',null,'shop-hint')
    const tabs=element('div',null,'shop-tabs'),cards=element('div',null,'shop-cards')
    const action=button('',equip,'shop-action')
    hint.setAttribute('role','status')
    model.setAttribute('role','img')
    mirror.append(model,balance)
    shop.append(mirror,tabs,cards,action,hint)
    body.append(shop)
    let slot,selected
    for(const [type,label] of Object.entries(labels)) {
      tabs.append(button(label,()=>select(type)))
    }
    function select(type) {
      slot=type
      selected=wardrobe[slot].find(([id])=>id===outfit[slot])
      Array.from(tabs.children).forEach((tab,i)=>tab.setAttribute('aria-pressed',Object.keys(labels)[i]===slot))
      cards.replaceChildren()
      for(const item of wardrobe[slot]) {
        const card=button('',()=>{selected=item;refresh()})
        card.append(element('strong',item[1]),element('small'))
        cards.append(card)
      }
      refresh()
    }
    function refresh(message) {
      const wallet=window.sproutWallet,coins=wallet?.balance()??0
      const [id,name,price]=selected,active=id===outfit[slot],owned=owns(id)
      balance.textContent=`✦ 星砂 ${coins}`
      model.setAttribute('aria-label',`${active?'穿戴':'试穿'}：${name}`)
      wardrobe[slot].forEach(([item,,cost],i)=>{
        const card=cards.children[i]
        card.setAttribute('aria-pressed',item===id)
        card.lastChild.textContent=item===outfit[slot] ? '✓ 穿戴中' : !cost ? '原装' : owns(item) ? '已拥有' : `✦ ${cost} 星砂`
      })
      action.disabled=active||(!owned&&(!wallet||coins<price))
      action.textContent=active ? '已穿戴' : !price ? `卸下${labels[slot]} · 恢复原装` : owned ? `穿戴${name}` :
        !wallet ? '钱包暂不可用' : coins<price ? `还差 ${price-coins} 星砂` : `购买并穿戴 · ${price} 星砂`
      hint.textContent=message||(active ? '点选试穿，拖动角色转身。文章宝箱可得星砂。' : !owned&&coins<price ? '每篇文章的宝箱可领取 1 星砂。' : `正在试穿${name}，关闭商店不会改变穿搭。`)
      preview({...outfit,[slot]:id})
    }
    function equip() {
      const [id,name,price]=selected
      if(outfit[slot]===id)return
      if(!owns(id)&&!window.sproutWallet?.buy(id,price)) {
        refresh('购买未成功，请检查余额后重试。')
        return
      }
      outfit[slot]=id
      let message=price ? `已穿戴${name}，可随时免费换穿。` : '已恢复原装。'
      try {localStorage.setItem(key,JSON.stringify(outfit))}
      catch (_) {message='浏览器禁止存档，本次穿搭仅在当前页面有效。'}
      refresh(message)
    }
    select('hat')
  }
  return {open,outfit}
}

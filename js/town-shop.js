import { wardrobe } from './town-art.js'
import { exchanges } from './town-keepsakes.js'

// The original hand-painted tokens stay in gear.svg. New pieces use the model atlas.
export const tokens=[
  ...Object.entries(wardrobe).flatMap(([slot,items])=>items.slice(3).map(([id])=>`${slot}-${id}`)),
  ...Object.keys(exchanges).slice(4),...Object.values(exchanges).flat().map(([id])=>id)
]
export const columns=7

export const labels={hat:'帽子',wings:'翅膀',coat:'服装'}

export function itemIcon(id,sprite='gear') {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  const token=sprite==='gear' ? tokens.indexOf(id) : -1
  if(token>=0) {
    const image=document.createElementNS(svg.namespaceURI,'image')
    svg.setAttribute('viewBox',`${token%columns} ${Math.floor(token/columns)} 1 1`)
    svg.setAttribute('overflow','hidden')
    image.setAttribute('href',`${document.body.dataset.root}sky/tokens.webp`)
    image.setAttribute('width',columns);image.setAttribute('height',Math.ceil(tokens.length/columns))
    svg.append(image)
  } else {
    const use=document.createElementNS(svg.namespaceURI,'use')
    use.setAttribute('href',`${document.body.dataset.root}sky/${sprite}.svg#${id}`)
    svg.append(use)
  }
  svg.setAttribute('aria-hidden','true')
  return svg
}

export function createShop({body,show,element,button,preview,character}) {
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

  // Only checkout spends star sand. Both views use this same saved outfit.
  function wear(slot,id) {
    const item=wardrobe[slot]?.find(([key])=>key===id)
    if(!item || !owns(id))return '尚未拥有这件装备。'
    outfit[slot]=id
    try {localStorage.setItem(key,JSON.stringify(outfit))}
    catch (_) {return '已换装，穿搭暂时无法保存。'}
    return `已穿戴${item[1]}。`
  }

  function open() {
    show('星砂商店','bag')
    const shop=element('div',null,'shop-fitting')
    const mirror=element('div',null,'shop-mirror'),model=element('canvas',null,'shop-model')
    const balance=element('b',null,'shop-balance'),hint=element('div',null,'shop-hint')
    const tabs=element('div',null,'shop-tabs'),cards=element('div',null,'shop-cards')
    const action=button('',equip,'shop-action')
    hint.setAttribute('role','status')
    model.setAttribute('role','img')
    mirror.append(model,balance,button('我的背包',character,'shop-pack'))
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
        card.append(itemIcon(`${slot}-${item[0]}`),element('strong',item[1]),element('small'))
        cards.append(card)
      }
      refresh()
      const current=cards.querySelector('[aria-pressed=true]')
      cards.scrollTop=current.offsetTop-cards.offsetTop-8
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
      const [id,,price]=selected
      if(outfit[slot]===id)return
      if(!owns(id)&&!window.sproutWallet?.buy(id,price)) {
        refresh('购买未成功，请检查余额后重试。')
        return
      }
      refresh(wear(slot,id))
    }
    select('hat')
  }
  return {open,outfit,owns,wear}
}

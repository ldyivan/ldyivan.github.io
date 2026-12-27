import { wardrobe, outfit, owns, outfitKey } from './town-wardrobe.js'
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

const looks=[
  ['白帆远航','skipper','koi','mariner'],['春日花房','straw','fern','apron'],
  ['樱花来信','bunny','sakura','petal'],['初雪旅人','frost','crystal','fleece'],
  ['午夜舞会','silk','bat','moon'],['草莓茶会','chef','dawn','berry'],
  ['发条仪仗','crown','brass','parade'],['雨后森林','toadstool','kite','rain'],
  ['翡翠游侠','sprout','lagoon','mantle']
].map(([name,hat,wings,coat])=>({name,pieces:{hat,wings,coat}}))

export function createShop({body,show,element,button,preview,character}) {
  function putOn(pieces,name) {
    if(!Object.values(pieces).every(owns))return '尚未拥有这套装备。'
    Object.assign(outfit,pieces)
    window.dispatchEvent(new Event('sprout:outfit'))
    try {localStorage.setItem(outfitKey(),JSON.stringify(outfit))}
    catch (_) {return '已换装，穿搭暂时无法保存。'}
    return `已穿戴${name}。`
  }
  function wear(slot,id) {
    const item=wardrobe[slot]?.find(([key])=>key===id)
    return item ? putOn({[slot]:id},item[1]) : '没有这件装备。'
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
    tabs.append(button('套装',()=>select('set')))
    function select(type,id=outfit[type]) {
      slot=type
      Array.from(tabs.children).forEach((tab,i)=>tab.setAttribute('aria-pressed',[...Object.keys(labels),'set'][i]===slot))
      cards.replaceChildren()
      if(slot==='set') {
        selected=looks.find(worn)||looks[0]
        for(const look of looks) {
          const card=button('',()=>{selected=look;refresh()})
          const row=element('span',null,'look-icons')
          for(const [part,key] of Object.entries(look.pieces))row.append(itemIcon(`${part}-${key}`))
          card.append(row,element('strong',look.name),element('small'));cards.append(card)
        }
      } else {
        selected=wardrobe[slot].find(([key])=>key===id)
        for(const item of wardrobe[slot]) {
          const card=button('',()=>{selected=item;refresh()})
          card.append(itemIcon(`${slot}-${item[0]}`),element('strong',item[1]),element('small'))
          cards.append(card)
        }
      }
      refresh()
      const current=cards.querySelector('[aria-pressed=true]')
      cards.scrollTop=current.offsetTop-cards.offsetTop-8
    }
    function worn(look) {return Object.entries(look.pieces).every(([part,id])=>outfit[part]===id)}
    function missing(look) {return Object.entries(look.pieces).filter(([,id])=>!owns(id))}
    function pieceName([part,id]) {return wardrobe[part].find(([key])=>key===id)[1]}
    function refresh(message) {
      if(slot==='set') {
        const active=worn(selected),next=missing(selected)[0]
        looks.forEach((look,i)=>{
          const card=cards.children[i]
          card.setAttribute('aria-pressed',String(look===selected))
          card.lastChild.textContent=worn(look) ? '✓ 穿戴中' : `拥有 ${3-missing(look).length} / 3`
        })
        action.disabled=active
        action.textContent=active ? '已穿戴' : next ? `查看缺少的单品 · ${pieceName(next)}` : '穿戴整套'
        model.setAttribute('aria-label',`${active?'穿戴':'试穿'}：${selected.name}`)
        hint.textContent=message||Object.entries(selected.pieces).map(pieceName).join(' · ')
        preview(selected.pieces);return
      }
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
      if(slot==='set') {
        const next=missing(selected)[0]
        if(next)return select(...next)
        refresh(putOn(selected.pieces,selected.name));return
      }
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

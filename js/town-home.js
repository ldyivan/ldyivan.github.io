import { rooms, furnishings } from './town-rooms.js'
import { itemIcon } from './town-shop.js'

// Purchases live in the shared purse, gifts in the friend book. Only placement is saved here.
export function createHome({show,element,body,button,chat,arrange}) {
  const key=`sprout:${document.body.dataset.root}:nest`
  const room={...rooms.nest}
  const wallet=window.sproutWallet
  let placed=new Set(),unsaved=false
  function refresh() {
    if(!unsaved) {
      try {
        const items=JSON.parse(localStorage.getItem(key)||'[]')
        if(Array.isArray(items))placed=new Set(items)
      } catch (_) { /* Keep the last layout if storage is unavailable. */ }
    }
    const additions=furnishings.filter(item=>placed.has(item.type)&&wallet.owns(`nest:${item.type}`))
    room.furniture=rooms.nest.furniture.concat(additions)
    const gifts=chat.souvenirs().filter(g=>g.inscription&&placed.has(g.species)).map(g=>g.species)
    arrange(room.furniture,gifts)
  }
  function open(display) {
    show(display ? '纪念品展示柜' : '布置我的小屋',display ? 'stamp' : 'town')
    const status=element('div',null,'nest-overview'),list=element('div',null,'nest-list')
    const count=element('strong'),balance=element('span'),note=element('p')
    note.setAttribute('role','status')
    status.append(count,balance);body.append(status,list,note)
    const items=display ? chat.souvenirs() : furnishings
    const rows=[]
    for(const item of items) {
      const {species,from,inscription,goal,n,type,area,price}=item
      const id=species||type, name=display ? inscription ? item.gift : '神秘礼物' : item.name
      const row=element('div'),label=element('div'),control=button('',()=>{
        const purchase=`nest:${id}`
        const owned=display ? !!inscription : wallet.owns(purchase)
        if(!owned && (display||!wallet.buy(purchase,price))) {render();return}
        const remove=owned&&placed.has(id)
        if(remove)placed.delete(id)
        else placed.add(id)
        try {localStorage.setItem(key,JSON.stringify([...placed]));unsaved=false}
        catch (_) {unsaved=true}
        refresh();render()
        note.textContent=`${name}已${remove ? '收起' : display ? '放进展示柜' : `摆在${area}`}。${unsaved ? '布置暂时无法保存。' : ''}`
      })
      control.dataset.piece=id
      label.append(element('strong',name),element('small',display ? `${from} · ${inscription ? `「${inscription}」` : `好感度 ${n}/${goal}`}` : area))
      row.append(itemIcon(id,display ? 'gear' : 'furniture'),label,control)
      list.append(row);rows.push({id,control,name,price,inscription})
    }
    function render() {
      const coins=wallet.balance()
      balance.textContent=`${coins} 星砂`
      let total=0
      for(const {id,control,name,price,inscription} of rows) {
        const owned=display ? !!inscription : wallet.owns(`nest:${id}`)
        const active=owned&&placed.has(id)
        if(active)total++
        control.disabled=!owned&&(display||coins<price)
        control.textContent=active ? '收起' : owned ? '摆放' : display ? '未收到' : `兑换 · ${price} 星砂`
        control.setAttribute('aria-label',`${name} · ${control.textContent}`)
        control.classList.toggle('placed',active)
      }
      count.textContent=`已摆放 ${total} / ${items.length}`
    }
    render()
    note.textContent=display ? '和伙伴成为知己，收到的纪念品就可以摆在这里。' : '兑换后直接摆放，收起后可免费摆回。打开文章宝箱可以获得星砂。'
    if(display)body.append(button('查看友人册',()=>chat.album(),'sheet-back'))
  }
  return {room,refresh,open}
}

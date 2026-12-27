import { dist, pathTo } from './town-path.js'
import { rooms, furnishings, halfWidth, halfDepth } from './town-rooms.js'
import { flowers } from './town-art.js'
import { positioned, layoutError, editLayout, decorate } from './town-layout.js'
import { itemIcon } from './town-shop.js'

// The purse owns purchases and the friend book owns gifts. Only their placement lives here.
export function createHome({show,element,body,button,player,chat,arrange,library}) {
  const key=`sprout:${document.body.dataset.root}:nest`
  const room={...rooms.nest},wallet=window.sproutWallet
  let placed=new Set(),poses={},finishes=[0,0,0,0,0],planted=[],unsaved=false
  let movable=[],vase=-1
  function restore() {
    if(unsaved)return
    try {
      const saved=JSON.parse(localStorage.getItem(key)||'[]')
      // The original workshop saved just an array of furniture and gift IDs.
      const ids=Array.isArray(saved) ? saved : saved.placed
      if(Array.isArray(ids))placed=new Set(ids)
      poses={...saved.poses}
      finishes=[0,1,2,3,4].map(i=>[1,2].includes(saved.finishes?.[i]) ? saved.finishes[i] : 0)
      planted=Array.isArray(saved.planted) ? saved.planted : []
      vase=Number.isInteger(saved.vase) ? saved.vase : -1
    } catch (_) { /* Keep the in-memory room when storage is unavailable. */ }
  }
  function apply() {
    const owned=furnishings.filter(item=>placed.has(item.type)&&wallet.owns(`nest:${item.type}`))
    movable=owned.map(item=>positioned(item,poses[item.type]))
    room.furniture=rooms.nest.furniture.concat(movable)
    const earned=chat.souvenirs().filter(g=>g.inscription).map(g=>g.id)
    const gifts=[...placed].filter(id=>earned.includes(id)).slice(0,4)
    grow()
    arrange(room.furniture,gifts,finishes,growth[vase]===3 ? vase : -1)
  }
  function save() {
    try {
      localStorage.setItem(key,JSON.stringify({placed:[...placed],poses,finishes,planted,vase}))
      unsaved=false
    } catch (_) {unsaved=true}
    if(player.room==='nest')apply()
    return !unsaved
  }
  function refresh() {
    restore()
    apply()
  }
  function remember({type,x,z,turn}) {poses[type]={x,z,turn}}
  function workshop(tab) {
    const tabs=element('div',null,'shop-tabs nest-tabs')
    tabs.setAttribute('role','group');tabs.setAttribute('aria-label','木匠桌')
    let edit
    for(const label of ['家具','自由摆放','装潢']) {
      const choice=button(label,()=>{if(label!==tab)open(false,label)})
      choice.setAttribute('aria-pressed',String(label===tab))
      if(label==='自由摆放') {edit=choice;edit.disabled=!movable.length}
      tabs.append(choice)
    }
    body.append(tabs)
    if(tab==='自由摆放')editLayout({body,element,button,player,guest:chat.guest,items:movable,
      save(draft){draft.forEach(remember);return save()}})
    if(tab==='装潢')decorate({body,element,button,style:finishes,save})
    return edit
  }
  function open(display,tab='家具') {
    show(display ? '纪念品展示柜' : '布置我的小屋',display ? 'stamp' : 'town')
    const edit=!display&&workshop(tab)
    if(tab!=='家具')return
    const status=element('div',null,'nest-overview'),list=element('div',null,'nest-list')
    const count=element('strong'),balance=element('span'),note=element('p')
    note.setAttribute('role','status')
    status.append(count,balance);body.append(status,note,list)
    const items=display ? chat.souvenirs().sort((a,b)=>Number(!!b.inscription)-Number(!!a.inscription)) : furnishings
    if(display) {
      list.classList.add('cabinet-list')
    }
    const rows=[]
    for(const item of items) {
      const {from,inscription,goal,n,type,area,price}=item
      const id=item.id||type, name=display ? inscription ? item.gift : '神秘礼物' : item.name
      const row=element('div'),label=element('div'),control=button('',()=>{
        const purchase=`nest:${id}`
        const owned=display ? !!inscription : wallet.owns(purchase)
        const remove=owned&&placed.has(id)
        if(!remove&&!display) {
          // A moved piece may now occupy another's old spot. Find space before charging.
          const candidates=[poses[id],undefined,...furnishings.map(({x,z})=>({x,z,turn:0})),
            ...[-1,1].flatMap(k=>[-1.04,1.14].map(z=>({x:k*(5.78-item.d/2),z,turn:k>0?1:3})))]
          const piece=candidates.map(p=>positioned(item,p)).find(p=>!layoutError([...movable,p],player,chat.guest))
          if(!piece) {note.textContent='没有合适的空位，请先在「自由摆放」中挪一挪家具。';return}
          if(!owned&&!wallet.buy(purchase,price)) {render();return}
          remember(piece)
        }
        if(remove)placed.delete(id)
        else placed.add(id)
        save();render()
        note.textContent=`${name}已${remove ? '收起' : display ? '放进展示柜' : '摆好'}。${unsaved ? '布置暂时无法保存。' : ''}`
      })
      control.dataset.piece=id
      const detail=element('small',display ? `${from} · ${inscription ? `「${inscription}」` : `${item.task} ${n}/${goal}`}` : area)
      label.append(element('strong',name),detail)
      row.append(itemIcon(id,display ? 'gear' : 'furniture'),label,control)
      list.append(row);rows.push({id,control,name,price,inscription,detail,item})
    }
    function render() {
      const coins=wallet.balance()
      balance.textContent=display ? `已收藏 ${items.filter(i=>i.inscription).length} / ${items.length}` : `${coins} 星砂`
      let total=0
      for(const {id,control,name,price,inscription,detail,item} of rows) {
        const owned=display ? !!inscription : wallet.owns(`nest:${id}`)
        const active=owned&&placed.has(id)
        if(active)total++
        if(!display&&owned) {
          const p=poses[id]
          detail.textContent=!active ? '已收入仓库' : p&&(p.x!==item.x||p.z!==item.z||p.turn) ? `自选位置 · ${p.turn*90}°` : item.area
        }
        control.disabled=!owned&&(display||coins<price)
        control.textContent=active ? '收起' : owned ? '摆放' : display ? '未收到' : `兑换 · ${price} 星砂`
        control.setAttribute('aria-label',`${name} · ${control.textContent}`)
        control.classList.toggle('placed',active)
      }
      count.textContent=`已摆放 ${total} / ${display ? 4 : items.length}`
      if(display&&total>=4)for(const {id,control,inscription} of rows)if(inscription&&!placed.has(id)) {
        control.disabled=true;control.textContent='柜已满';control.setAttribute('aria-label','展示柜已满，请先收起一件')
      }
      if(edit)edit.disabled=!total
    }
    render()
    note.textContent=display ? '送礼或成为知己可收到纪念品。柜满时请先收起一件。' : '开文章宝箱可获得星砂。摆好家具后就能自由摆放，收起后可免费摆回。'
    if(display)body.append(button('查看友人册',()=>chat.album(),'sheet-back'))
    else body.insertBefore(button('翻开小屋纪念册',diary,'diary-key'),list)
  }

  function diary() {
    show('小屋纪念册','journal')
    const records=window.sproutReading.memories(),list=element('div',null,'diary-pages')
    const labels={read:'阅读',give:'送礼',bloom:'花期',visit:'来访',letter:'来信'}
    const tabs=element('div',null,'diary-tabs')
    const pages=[]
    for(const record of records) {
      pages.push(record)
      // Only the second new stamp after planting opens a flower, even outside town.
      if(record.kind==='read')flowers.forEach(({name},i)=>{
        if(planted[i]>0&&planted[i]+2===record.number)pages.push({kind:'bloom',date:record.date,text:`${name}第一次开花了。`})
      })
    }
    pages.reverse()
    function select(kind) {
      for(const node of tabs.children)node.setAttribute('aria-pressed',String(node.dataset.page===kind))
      list.replaceChildren();list.scrollTop=0
      for(const entry of pages) {
        if(kind&&kind!==entry.kind)continue
        const row=element('article',null,'memory-'+entry.kind)
        row.append(element('small',`${entry.date}　${labels[entry.kind]}`))
        if(entry.kind==='letter')row.append(element('strong',`小芽，见字如面：`))
        row.append(element('div',entry.text))
        if(entry.from)row.append(element('b',`—— ${entry.from}`))
        list.append(row)
      }
      if(!list.children.length)list.append(element('p',kind==='letter' ? '知己第一次来家里做客后，会留下亲笔信。' : '下一次阅读、开花或拜访，会在这里留下日期。'))
    }
    for(const [kind,title] of Object.entries({'':'全部',...labels})) {
      const key=button(title,()=>select(kind));key.dataset.page=kind;tabs.append(key)
    }
    body.append(tabs,list,button('回到木匠桌',()=>open(false),'sheet-back'))
    select('')
  }

  // A stamp is unique per article. Store the count at sowing, not another reading log.
  const growth=[]
  function grow() {
    const stamps=window.sproutReading.count()
    flowers.forEach((_,i)=>{
      const start=planted[i]
      growth[i]=Number.isSafeInteger(start)&&start>i&&start<=stamps ? Math.min(3,1+stamps-start) : 0
    })
    return stamps
  }
  function garden() {
    restore()
    show('我的花园','sprig')
    const status=element('div',null,'nest-overview'),bed=element('div',null,'garden-bed')
    const list=element('div',null,'nest-list'),note=element('p','前三枚印章各解锁一种花。播种后，每读完一篇新文章，花就长大一阶段。')
    bed.setAttribute('aria-hidden','true');note.setAttribute('role','status')
    body.append(status,bed,list,note,button('去读文章',()=>library(),'play-key'))
    const rows=flowers.map(({name,color},i)=>{
      const plot=element('div'),row=element('div'),label=element('div'),detail=element('small')
      plot.style.setProperty('--petal',`#${color.toString(16)}`)
      plot.append(element('i'));bed.append(plot)
      const plant=button('播种',()=>{
        if(growth[i]===3) {
          vase=vase===i ? -1 : i
          note.textContent=save() ? vase===i ? `${name}已插进小屋展示柜顶的花瓶，花园里仍然有花。` : '已收起花瓶。' : '暂时无法保存花瓶。'
        } else {
          planted[i]=window.sproutReading.count()
          note.textContent=save() ? `${name}发芽了！再读两篇不同的新文章就能开花。` : '已播种，暂时无法保存。'
        }
        render()
      })
      label.append(element('strong',name),detail)
      row.append(itemIcon('sprig','ui'),label,plant);list.append(row)
      return {name,plot,detail,plant}
    })
    function render() {
      const stamps=grow()
      status.replaceChildren(element('strong',`已开花 ${growth.filter(n=>n===3).length} / ${flowers.length}`),element('span',`${stamps} 枚印章`))
      rows.forEach(({name,plot,detail,plant},i)=>{
        const stage=growth[i]
        plot.dataset.stage=stage
        detail.textContent=stage ? ['','新芽 · 再读 2 篇','花苞 · 再读 1 篇','花朵已绽放'][stage] : stamps>i ? '已获得花种' : `第 ${i+1} 枚印章解锁`
        plant.disabled=stage===1||stage===2||stamps<=i
        plant.textContent=stage ? ['','已发芽','已结苞',vase===i ? '收起花瓶' : '插花入瓶'][stage] : stamps>i ? '播种' : '未解锁'
        plant.setAttribute('aria-label',`${name} · ${plant.textContent}`)
      })
    }
    render()
  }
  restore()
  return {room,refresh,open,garden,grow,growth}
}

// Keep collision and navigation on the floor, even while the model rests on the bed.
// The shader rotates a placed piece in XZ, so its front is (-sin(yaw), cos(yaw)).
const uses={sofa:['坐一会儿',2.12],bed:['躺下休息',2.32],tea:['喝杯茶',1.97],aquarium:['看金鱼',2.58],scope:['眺望小镇',3.12]}
export function furnitureStops(room,player,guest) {
  const stops=[]
  for(const object of room.furniture) {
    const {type,turn,x,z,yaw,w,d,name}=object
    if(!object.price||!uses[type])continue
    const [topic,height]=uses[type],s=Math.sin(yaw),c=Math.cos(yaw)
    const front=(turn%2?w:d)/2+.57,side=(turn%2?d:w)/2+.57
    const candidates=[[0,front],[side,0],[-side,0],[0,-front]]
    const spot=candidates.map(([u,v])=>({x:x+u*c-v*s,z:z+u*s+v*c})).find(p=>
      Math.abs(p.x)<=halfWidth-.34&&Math.abs(p.z)<=halfDepth-.34&&(!guest||dist(p,guest)>.8)&&pathTo(player,p,room).length)
    stops.push({...spot,blocked:!spot,source:type,name,topic,height,object,action:'use'})
  }
  return stops
}

export function furnitureView(stop,player,house) {
  const {object,source}=stop,{x,z,yaw}=object
  const view={...player,action:source,using:source,gait:0,dash:0,y:0,pitch:.23}
  if(source==='scope') {
    return {...view,x:house.x*.88,z:house.z*.88,room:undefined,yaw:Math.PI+house.a,pitch:.19}
  }
  if(source==='sofa'||source==='bed') {
    const sofa=source==='sofa',offset=sofa ? .29 : .12
    return {...view,x:x-Math.sin(yaw)*offset,z:z+Math.cos(yaw)*offset,facing:-yaw,
      action:sofa?'sit':'sleep',height:sofa ? .73 : 1.51,yaw:yaw+(sofa ? .36 : 1.32),pitch:sofa ? .21 : .61}
  }
  const facing=Math.atan2(x-player.x,z-player.z)
  return {...view,facing,yaw:Math.PI-facing+(source==='tea'?1.94:.53),pitch:source==='tea' ? .26 : .16}
}

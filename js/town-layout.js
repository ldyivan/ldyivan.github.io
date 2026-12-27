import { rooms, halfWidth, halfDepth, exit } from './town-rooms.js'
import { props } from './town-art.js'
import { pathTo } from './town-path.js'
import { itemIcon } from './town-shop.js'

const entry={x:0,z:3.18}
const stops=[exit,rooms.nest.focus,...props.filter(p=>p.roomKey==='nest')]

// Positive turns are clockwise both on the plan (down = +Z) and in the shader.
export function positioned(item,pose) {
  if(!Number.isFinite(pose?.x)||!Number.isFinite(pose.z)||![0,1,2,3].includes(pose.turn))return {...item,turn:0}
  const {x,z,turn}=pose
  return {...item,x,z,turn,yaw:turn*Math.PI/2,w:turn%2 ? item.d : item.w,d:turn%2 ? item.w : item.d}
}

export function layoutError(items,player,guest) {
  const furniture=[...rooms.nest.furniture,...items]
  for(const p of items) {
    const dx=p.w/2,dz=p.d/2
    if(Math.abs(p.x)+dx>halfWidth-.14||Math.abs(p.z)+dz>halfDepth-.14)return '家具超出墙面了。'
    if(Math.abs(p.x)<dx+1.1 && p.z+dz>3.72)return '请留出门口的通道。'
    if(furniture.some(other=>other!==p && Math.abs(p.x-other.x)<dx+other.w/2+.04 && Math.abs(p.z-other.z)<dz+other.d/2+.04))return '家具不能重叠。'
    if([player,guest].some(a=>a && Math.abs(p.x-a.x)<dx+.34 && Math.abs(p.z-a.z)<dz+.34))return '这里有人，换个位置吧。'
  }
  // Use the game's own clearance rules. No layout may strand the courier or a visitor.
  for(const target of [...stops,player,guest]) {
    if(target && !pathTo(entry,target,{furniture}).length)return `请留出通往${target.name||'门口'}的路。`
  }
  return ''
}

export function editLayout({body,element,button,player,guest,items,save}) {
  const plan=element('div',null,'floor-plan'),legend=element('div',null,'plan-tools')
  const name=element('strong'),note=element('div',null,'nest-note'),actions=element('div',null,'plan-actions')
  const rotate=button('旋转 90°',()=>move(active.x,active.z,(active.turn+1)%4))
  const commit=button('保存布局',()=>{
    if(error)return
    note.textContent=save(draft) ? '布局已保存。' : '已调整位置，暂时无法保存。'
    items=draft.map(p=>({...p}))
  },'play-key')
  const reset=button('还原',()=>{
    for(let i=0;i<items.length;i++)Object.assign(draft[i],items[i])
    select(active)
  })
  plan.setAttribute('role','group')
  plan.setAttribute('aria-label','小屋俯视图，拖动家具或用方向键移动')
  note.setAttribute('role','status')
  legend.append(name,rotate);actions.append(reset,commit);body.append(plan,legend,note,actions)
  const draft=items.map(p=>({...p})),nodes=new Map()
  let active,drag,error
  function locate(node,p) {
    node.style.left=`${50+p.x*50/halfWidth}%`;node.style.top=`${50+p.z*50/halfDepth}%`
    if(p.w) {
      node.style.width=`${p.w*50/halfWidth}%`;node.style.height=`${p.d*50/halfDepth}%`
    }
  }
  for(const fixed of rooms.nest.furniture) {
    const label={desk:'木匠桌',shelf:'书架',cabinet:'展示柜',fern:'盆栽'}[fixed.type]
    const node=element('span',label,'plan-fixed');locate(node,fixed);plan.append(node)
  }
  for(const actor of [player,guest])if(actor) {
    const dot=element('span',actor.name||'我','plan-person');locate(dot,actor);plan.append(dot)
  }
  function select(piece) {
    active=piece
    for(const [item,node] of nodes) {
      locate(node,item)
      node.style.setProperty('--turn',`${item.turn*90}deg`)
      node.setAttribute('aria-pressed',String(item===active))
    }
    name.textContent=`${active.name} · ${active.turn*90}°`
    error=layoutError(draft,player,guest)
    commit.disabled=!!error
    plan.classList.toggle('invalid',!!error)
    note.textContent=error||'拖动家具，或选中后点地面。方向键可微调。'
  }
  function move(x,z,turn=active.turn) {
    const swap=(turn-active.turn)%2!==0
    const w=swap ? active.d : active.w,d=swap ? active.w : active.d
    const snap=(n,limit)=>Math.max(-limit,Math.min(limit,Math.round(n*10)/10))
    if(x!==active.x)x=snap(x,halfWidth-w/2)
    if(z!==active.z)z=snap(z,halfDepth-d/2)
    Object.assign(active,{x,z,w,d,turn,yaw:turn*Math.PI/2})
    select(active)
  }
  function position(event) {
    const r=plan.getBoundingClientRect()
    return {x:((event.clientX-r.left)/r.width*2-1)*halfWidth,z:((event.clientY-r.top)/r.height*2-1)*halfDepth}
  }
  for(const item of draft) {
    const node=button('',()=>select(item),'plan-piece')
    node.dataset.piece=item.type
    node.setAttribute('aria-label',item.name)
    node.append(itemIcon(item.type,'furniture'));plan.append(node);nodes.set(item,node)
    node.onfocus=()=>select(item)
    node.onpointerdown=event=>{
      if(event.button!==0||drag)return
      select(item)
      const p=position(event)
      drag={id:event.pointerId,x:p.x-item.x,z:p.z-item.z}
      node.setPointerCapture(event.pointerId)
    }
    node.onpointermove=event=>{
      if(drag?.id!==event.pointerId)return
      const p=position(event);move(p.x-drag.x,p.z-drag.z)
    }
    node.onlostpointercapture=()=>{drag=null}
    node.onkeydown=event=>{
      const step={ArrowUp:[0,-.1],ArrowDown:[0,.1],ArrowLeft:[-.1,0],ArrowRight:[.1,0]}[event.key]
      if(!step)return
      event.preventDefault();active=item;move(item.x+step[0],item.z+step[1])
    }
  }
  plan.onclick=event=>{
    if(event.target!==plan)return
    const p=position(event);move(p.x,p.z)
  }
  select(draft[0])
}

const finishes=[['墙纸','暖杏','薄荷菱格','星夜'],['地板','蜂蜜木','奶油方砖','胡桃木'],['窗帘','松石绿','蔷薇红','暮紫'],['地毯','碧湖','莓果','藏蓝'],['壁画','留白','落日','星月']]
export function decorate({body,element,button,style,save}) {
  const preview=element('div',null,'decor-sample')
  preview.setAttribute('aria-hidden','true')
  preview.innerHTML='<div class="sample-window"></div><div class="sample-floor"></div><div class="sample-curtain"></div><div class="sample-art"></div>'
  body.append(preview)
  const note=element('div','选择花色即可应用到小屋。','nest-note')
  note.setAttribute('role','status')
  finishes.forEach(([part,...choices],index)=>{
    const group=element('div',null,'decor-options'),kind=['wall','floor','curtain','rug','painting'][index]
    group.dataset.kind=kind
    group.append(element('strong',part));body.append(group)
    function mark() {
      preview.dataset[kind]=style[index]
      group.querySelectorAll('button').forEach((node,i)=>node.setAttribute('aria-pressed',String(style[index]===i)))
    }
    choices.forEach((label,i)=>{
      const node=button(label,()=>{
        style[index]=i;mark()
        note.textContent=save() ? `${part}已换成「${label}」。` : '装潢暂时无法保存。'
      })
      node.dataset.choice=i;group.append(node)
    })
    mark()
  })
  body.append(note)
}

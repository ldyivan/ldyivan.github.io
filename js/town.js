import { sites, obstacles, stars, edge, props } from './town-art.js'
import { halfWidth, halfDepth, exit } from './town-rooms.js'
import { constrain, constrainRoom, pathTo, dist } from './town-path.js'
import { createScene } from './town-scene.js'
import { createPeople, walkPeople, localChat } from './town-social.js'
import { createHome, furnitureStops, furnitureView } from './town-home.js'
import { photoMode } from './town-photo.js'
import { createShop } from './town-shop.js'
import { openCharacter } from './town-character.js'
import { createWeather } from './town-weather.js'

const {hypot,abs,sin,cos,atan2,PI,min,max}=Math
const clamp=(x,a,b)=>max(a,min(b,x))
const rotate=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*min(1,t)
export function start(sky,fail) {
  const q=selector=>sky.querySelector(selector)
  const canvas=q('.view'),scene=createScene(canvas)
  const sheet=document.getElementById('town-sheet'),body=sheet.querySelector('.sheet-body')
  const approaching=q('.approach'),note=q('.town-message'),stick=q('.stick'),nub=stick.firstElementChild
  const cards=[...document.querySelectorAll('.entry')]
  const key=`sprout:${document.body.dataset.root}:town-stars`
  const saveKey=`sprout:${document.body.dataset.root}:position`
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('still')
  const player={x:0,z:10.27,y:0,yaw:0,pitch:.121,facing:PI,stride:0,gait:0,dash:0}
  try {
    const save=JSON.parse(localStorage.getItem(saveKey))
    if(save && [save.x,save.z,save.yaw].every(Number.isFinite) && hypot(save.x,save.z)<=edge+.01) {
      player.x=save.x;player.z=save.z;player.yaw=save.yaw;player.facing=Number.isFinite(save.facing) ? save.facing : PI-save.yaw
      constrain(player)
    }
  } catch (_) {}
  const held=new Set(),collected=new Set()
  let path=[],destination,near,burst,clock=0,velocity=0,dashTime=0,cooldown=0
  let joy,look,jx=0,jz=0,frame,last=0,active=false,w,h,quality=1,slow=0,quiet=0
  let audio,sound=true,messageTimer
  try {
    for(const i of JSON.parse(localStorage.getItem(key)||'[]')) if(stars[i]) collected.add(i)
  } catch (_) {}
  function element(tag,text,cls) {
    const node=document.createElement(tag)
    if(text) node.textContent=text
    if(cls) node.className=cls
    return node
  }
  function button(title,action,cls) {
    const node=element('button',title,cls);node.onclick=action;return node
  }
  function report(message) {
    note.textContent=message;note.hidden=false;clearTimeout(messageTimer)
    messageTimer=setTimeout(()=>{note.hidden=true},2200)
  }
  // A brief synthesized bell on pickup, unlocked only by a game control.
  function unlock() {
    if(!sound || !window.AudioContext) return
    try {audio ||= new AudioContext(); if(audio.state==='suspended') audio.resume().catch(()=>{})} catch (_) {}
  }
  function bell() {
    if(!audio || !sound || document.documentElement.dataset.mood==='memorial') return
    const t=audio.currentTime, g=audio.createGain()
    g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.052,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.61)
    g.connect(audio.destination)
    for(const hz of [987,1981]) {
      const source=audio.createOscillator();source.frequency.value=hz;source.connect(g);source.start(t);source.stop(t+.62)
    }
  }
  const panel={sky,sheet,body,show,element,button,wake}
  const weather=createWeather(panel)
  const people=createPeople()
  const doors=sites.filter(site=>site.room)
  let inside,street,seeking,mode,stops=[]
  const nearbyProps=()=>props.filter(prop=>prop.roomKey===player.room).concat(stops)
  function updatePeople(dt) {
    walkPeople(people,player,seeking||destination,dt,sky.dataset.routine,still)
  }
  updatePeople(0)
  const chat=localChat({...panel,people,photo,
    go:site=>{sheet.close();navigate(site)},visit:p=>{sheet.close();visit(p)},
    recommend:person=>library({source:'daily',name:`${person.name}的今日荐读`,person})})
  const home=createHome({...panel,player,chat,library,arrange:(pieces,gifts,finishes,vase)=>{
    scene.arrange(pieces,gifts,finishes,vase)
    if(sheet.open)refreshStops()
    if(sheet.open) {chart();paintTown()}
  }})
  const house=sites.find(site=>site.key==='nest')
  const plan=()=>inside===house ? home.room : inside?.room
  function goHome() {navigate(house)}
  for(const p of people) {
    p.pin=button(p.name,()=>visit(p),'local-person');p.pin.dataset.kind=p.kind
    p.pin.append(element('small',p.kind));p.pin.hidden=true;q('.town-pins').append(p.pin)
  }
  const pins=sites.map((site,i)=>{
    site.link=document.querySelector(`[data-menu="${site.key}"]`)
    const pin=button(site.name,()=>navigate(site),'town-pin')
    pin.dataset.site=site.key
    pin.prepend(element('b',String(i+1)))
    pin.hidden=true;q('.town-pins').append(pin);return pin
  })
  function pinFor(prop) {
    const pin=prop.pin=button(prop.name,()=>navigate(prop),'prop-pin')
    pin.dataset.prop=prop.source;pin.hidden=true
    pin.setAttribute('aria-label',`${prop.name} · ${prop.topic}`)
    q('.town-pins').append(pin)
  }
  props.forEach(pinFor)
  function refreshStops() {
    for(const stop of stops)stop.pin?.remove()
    stops=player.room==='nest' ? furnitureStops(home.room,player,chat.guest) : []
    for(const stop of stops)if(!stop.blocked)pinFor(stop)
  }
  const roomPin=button('',()=>navigate(inside.room.focus),'town-pin room-pin')
  const back=button('回到街道',leave,'objective room-back')
  roomPin.hidden=back.hidden=true
  q('.town-pins').append(roomPin);q('.mission').append(back)
  const map=q('.mini-map canvas'),ctx=map.getContext('2d'),arrow=q('.mini-map i')
  function chart() {
    const scale=inside ? 18 : 9
    ctx.fillStyle=inside ? '#284259' : '#5eabaf';ctx.fillRect(0,0,320,320)
    const spot=(x,z,r,color)=>{
      ctx.beginPath();ctx.arc(160+x*scale,160+z*scale,r,0,PI*2);ctx.fillStyle=color;ctx.fill()
    }
    if(inside) {
      const {furniture,focus}=plan()
      function tile(x,z,w,d,color) {
        ctx.fillStyle=color;ctx.fillRect(160+(x-w/2)*scale,160+(z-d/2)*scale,w*scale,d*scale)
      }
      tile(0,0,halfWidth*2+.5,halfDepth*2+.5,'#fff1c8')
      tile(0,0,halfWidth*2,halfDepth*2,'#dca973')
      tile(0,0,4,8.6,'#'+inside.room.accent.toString(16).padStart(6,'0'))
      for(const p of furniture)tile(p.x,p.z,p.w,p.d,'#6d3d47')
      tile(0,exit.z,2.4,1.5,'#fff1ba')
      spot(focus.x,focus.z,14,'#53424f');spot(focus.x,focus.z,10,'#ffdf6a')
      ctx.fillStyle='#fff1c8';ctx.font='bold 20px sans-serif';ctx.textAlign='center';ctx.fillText('出口',160,286)
    } else {
      spot(0,0,149,'#e6d1a1');spot(0,0,144,'#8bb679');spot(0,0,112,'#fff1c9');spot(0,0,93,'#8bb679')
      ctx.strokeStyle='#ffefbe';ctx.lineWidth=18
      for(const {x,z,sideStreet} of sites) {
        ctx.beginPath();ctx.moveTo(160+(sideStreet ? x*6.8 : 0),160+(sideStreet ? z*6.8 : 0));ctx.lineTo(160+x*9,160+z*9);ctx.stroke()
      }
      spot(0,0,43,'#f8dfab');spot(0,0,28,'#62aca5');spot(0,0,23,'#fff3c9')
      for(const {x,z,r} of obstacles) spot(x,z,8*r,'#408c73')
      sites.forEach(({x,z,color},i)=>{
        spot(x,z,19,'#fff7dc');spot(x,z,16,'#'+color.toString(16).padStart(6,'0'))
        ctx.fillStyle='white';ctx.font='bold 24px sans-serif';ctx.textAlign='center';ctx.fillText(i+1,160+x*9,168+z*9)
      })
      stars.forEach(({x,z},i)=>{if(!collected.has(i)) {spot(x,z,12,'#a9601b');spot(x,z,9,'#ffef57')}})
    }
    for(const {object:{x,z}} of nearbyProps()) {
      spot(x,z,9,'#713e2b');spot(x,z,6,'#ffce7a')
    }
    if(path.length) {
      ctx.strokeStyle=inside ? '#fff7db' : '#186496';ctx.lineWidth=5;ctx.setLineDash([5,6]);ctx.beginPath();ctx.moveTo(160+player.x*scale,160+player.z*scale)
      for(const p of path) ctx.lineTo(160+p.x*scale,160+p.z*scale)
      ctx.stroke();ctx.setLineDash([])
    }
    q('#stars').textContent=`${collected.size} / ${stars.length}`
    if(collected.size===stars.length) {
      q('.goal-text').textContent='星灵同行';q('.objective').title='查看成就';q('.objective').setAttribute('aria-label','查看成就')
    }
  }
  function reset() {
    held.clear();jx=jz=0;joy=look=null;nub.style.transform='';stick.classList.remove('held');dashTime=0
  }
  function changePlace(site,pose) {
    if(inside===house)chat.farewell()
    player.action=null
    inside=site
    reset();path=[];seeking=near=destination=burst=null;velocity=0
    Object.assign(player,pose,{room:site?.key,y:0,dash:0,gait:0})
    note.hidden=approaching.hidden=roomPin.hidden=true
    for(const pin of q('.town-pins').children)pin.hidden=true
    back.hidden=!site;q('.mission .objective').hidden=!!site
    q('.mission strong').textContent=site?.name || '星芽小镇'
    if(site) {
      sky.dataset.room=site.key
      const {focus}=site.room
      roomPin.textContent=focus.topic
      roomPin.setAttribute('aria-label',`${focus.name} · ${focus.topic}`)
    } else delete sky.dataset.room
    if(site===house) {
      home.refresh()
      // A visitor needs a reachable patch of floor even after redecorating.
      const spot=[{x:-1.45,z:.1},{x:1.45,z:.1},{x:-1.45,z:1.85},{x:1.45,z:1.85}]
        .find(p=>pathTo(player,p,home.room).length)
      const friend=chat.welcomeGuest(spot)
      if(friend)report(`${friend.name}来家里做客了！`)
    }
    refreshStops()
    if(!still)sky.classList.add('changing')
    chart();wake()
  }
  canvas.addEventListener('animationend',()=>sky.classList.remove('changing'))
  function enter(site) {
    street={x:12.61*sin(site.a),z:-12.61*cos(site.a),yaw:site.a+PI,pitch:.16,facing:-site.a}
    const person=seeking
    changePlace(site,{x:0,z:3.18,yaw:0,pitch:.36,facing:PI})
    if(person)visit(person)
  }
  function leave() {
    if(inside)changePlace(null,street)
  }
  sky.addEventListener('cancel',event=>{
    if(mode) {event.preventDefault();finishMode()}
    else if(inside) {event.preventDefault();leave()}
  })
  function stopRoute() {
    seeking=null
    if(!path.length) return
    path=[];destination=null;chart()
  }
  function show(title,icon='town') {
    pause();stopRoute()
    sheet.querySelector('.window-head use').setAttribute('href',`${document.body.dataset.root}sky/ui.svg#${icon}`)
    sheet.querySelector('h2').textContent=title;body.replaceChildren()
    if(!sheet.open) sheet.showModal()
    sheet.scrollTop=0
  }
  const shop=createShop({...panel,preview:tryOn,character})
  function character() {
    spin=-.37
    openCharacter({...panel,shop,chat,photo,preview:tryOn,starCount:collected.size,
      sitting:player.action==='sit',perform(action,label) {
        player.action=action==='sit'&&player.action==='sit' ? null : action
        player.actionTime=2.6
        player.facing=-player.yaw
        sheet.close();report(player.action==='sit' ? '坐下来歇一会儿 · 移动即可起身' : label)
      }})
  }
  let spin=-.37, sample, drag
  const controls=element('div',null,'moment-controls')
  sky.append(controls)
  function beginMode(id,label) {
    stopRoute();reset();note.hidden=true
    sky.dataset.moment=id
    const top=element('div',null,'moment-head')
    top.append(element('b',label),button('退出 ×',finishMode,'moment-close'))
    controls.replaceChildren(top)
    controls.append(element('small','拖动画面调整视角','moment-tip'))
    if(sheet.open)sheet.close()
    canvas.focus({preventScroll:true});wake()
  }
  function finishMode() {
    mode=null;delete sky.dataset.moment;controls.replaceChildren();reset()
    if(sky.open){canvas.focus({preventScroll:true});wake()}
  }
  sky.addEventListener('close',()=>{if(mode)finishMode()})
  function photo(partner) {
    beginMode('photo','小镇合影')
    mode=photoMode({...panel,controls,canvas,player,partner,people,paint:paintTown})
  }
  function paintTown() {
    const restrained=still || document.documentElement.dataset.mood==='memorial'
    const [actor,cast]=mode?.frame ? mode.frame() : [mode?.camera||player,people]
    scene.render(actor,collected,restrained ? 0 : clock,restrained||mode ? null : burst,cast,shop.outfit,home.growth)
  }
  function tryOn(outfit) {
    const portrait=body.querySelector('.shop-model')
    if(!portrait || !portrait.clientWidth)return
    sample=outfit
    scene.portrait(portrait,outfit,spin)
    paintTown()
  }
  body.addEventListener('pointerdown',event=>{
    if(!event.target.matches('.shop-model'))return
    drag={id:event.pointerId,x:event.clientX,heading:spin}
    event.target.setPointerCapture(event.pointerId)
  })
  body.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return
    spin=drag.heading+(event.clientX-drag.x)*.032
    tryOn(sample)
  })
  body.addEventListener('lostpointercapture',()=>{drag=null})
  const shopKey=q('.town-shop'), weatherKey=q('.town-weather')
  q('.town-character').onclick=character
  shopKey.onclick=()=>{spin=-.37;shop.open()}
  weatherKey.onclick=()=>weather.open()
  window.addEventListener('resize',()=>{if(sheet.open && sample)tryOn(sample)})
  function mapPanel() {
    show(inside ? inside.name : '选择目的地','atlas')
    if(inside) {
      const controls=element('div',null,'room-directions')
      for(const point of [inside.room.focus,exit]) controls.append(button(point.topic,()=>{sheet.close();navigate(point)},'play-key'))
      body.append(controls,element('small','小镇地图 · 选择地点后从门口出发'))
    }
    const tools=element('div',null,'prop-list')
    const closest=new Map()
    for(const prop of nearbyProps()) {
      if(!closest.has(prop.source) || dist(player,prop)<dist(player,closest.get(prop.source)))closest.set(prop.source,prop)
    }
    for(const prop of closest.values()) {
      const key=button(prop.name,()=>{sheet.close();navigate(prop)})
      key.append(element('small',prop.blocked?'请挪出空位':prop.topic));key.dataset.prop=prop.source
      key.disabled=!!prop.blocked;tools.append(key)
    }
    body.append(element('small',inside===house ? '我的收藏' : '拾光道具'),tools)
    const list=element('div',null,'site-list')
    sites.forEach((site,i)=>{
      const item=button('',()=>{sheet.close();navigate(site)})
      item.dataset.site=site.key
      if(site.room)item.dataset.inside=''
      const info=site===inside ? '当前地点' : `${site.room ? '进屋 · ' : ''}${site.topic} · ${Math.round(dist(inside ? street : player,site))} m`
      item.append(element('b',String(i+1)),element('strong',site.name),element('small',info));list.append(item)
    })
    body.append(list,element('p','选择地点自动前往，移动摇杆或按方向键可中断。'))
  }
  async function library(discovery) {
    show(discovery?.name || sites[0].name,'journal')
    const loading=element('p','正在整理书架…')
    body.append(loading)
    try {
      const {shelf}=await import('./town-book.js')
      if(sheet.open && loading.isConnected) await shelf({...panel,cards,archive:sites[0].link,discovery,
        back:()=>discovery.person ? chat.open(discovery.person) : library()})
    } catch (_) {
      if(!loading.isConnected)return
      loading.textContent='暂时无法打开书架，请在新标签页阅读。'
      for(const card of cards) {
        const link=card.querySelector('.post-link').cloneNode(true)
        link.target='_blank';link.rel='noopener';link.className='book-row';body.append(link)
      }
    }
  }
  function interact(site) {
    if(!site) return mapPanel()
    if(site.kind)return chat.open(site)
    if(site.room)return enter(site)
    if(site.action==='exit')return leave()
    if(site.action==='read')return library()
    if(site.action==='shop')return shopKey.onclick()
    if(site.action==='decorate'||site.action==='display')return home.open(site.action==='display')
    if(site.action==='garden')return home.garden()
    if(site.action==='use') {
      if(dist(player,site)>.12)return navigate(site)
      beginMode(site.source,`${site.name} · ${site.topic}`)
      mode={camera:furnitureView(site,player,house)}
      return
    }
    if(site.action==='discover')return library(site)
    if(site.action==='talk') {
      const residents=people.filter(p=>p.room==='cottage').sort((a,b)=>dist(a,site)-dist(b,site))
      if(residents.length)return chat.open(residents[0])
      show('壁炉上的便笺')
      body.append(element('p','我送信去了，茶桌上放着你读过的故事。晚上七点，炉边见！　—— 枫叶'),
        button('去茶桌选书',()=>{sheet.close();navigate(props.find(p=>p.source==='tea'))},'play-key'),
        button('去找枫叶',()=>{sheet.close();visit(people[0])},'sheet-back'))
      return
    }
    show(site.name,site.key==='guild' ? 'crown' : 'town')
    if(site.key==='guild') {
      const rank=document.querySelector('#quest-book .quest-rank').cloneNode(true)
      window.sproutReading.fillPassport(rank)
      body.append(rank,element('p',collected.size===stars.length?'灯塔已点亮 · 星灵已加入队伍':`再找 ${stars.length-collected.size} 颗星，点亮白帆港的灯塔。`),
        button('角色与背包',character,'play-key'),button('小芽手账',window.sproutReading.openJournal,'play-key'),button('星砂商店',shopKey.onclick,'play-key'),button('去读文章',()=>library(),'sheet-back'))
    } else if(site.link) {
      const link=element('a',`打开${site.link.textContent.trim()||site.topic}`,'play-key');link.href=site.link.href
      body.append(link)
    } else body.append(element('p',`博客菜单暂未配置「${site.topic}」。`))
    body.append(button('小镇地图',mapPanel,'sheet-back'))
  }
  function guide() {
    show('小芽的旅行手册','journal');body.append(sheet.querySelector('#guide').content.cloneNode(true))
    body.prepend(button('小芽手账',window.sproutReading.openJournal,'play-key'),button('天气',weatherKey.onclick,'sheet-back'))
    const toggle=body.querySelector('.sound-toggle')
    function label(){toggle.textContent=sound?'关闭拾星音效':'开启拾星音效'}
    toggle.onclick=()=>{sound=!sound;label()};label()
  }
  sheet.addEventListener('click',e=>{if(e.target===sheet)sheet.close()})
  sheet.addEventListener('close',()=>{if(sky.open)resume()})
  q('.mini-map').onclick=mapPanel;q('.town-read').onclick=()=>library();q('.help-key').onclick=guide
  q('.objective').onclick=()=>{
    const next=stars.filter((_,i)=>!collected.has(i)).sort((a,b)=>dist(a,player)-dist(b,player))[0]
    if(next) navigate(next);else interact(sites[3])
  }
  approaching.onclick=()=>interact(near)
  function visit(p) {
    if(p.room!==player.room) {
      leave()
      if(p.room) {
        seeking=p
        return navigate(doors.find(site=>site.key===p.room),p)
      }
    }
    if(dist(player,p)<2.3)return interact(p)
    navigate(p)
    if(path.length) {
      // Stop short of the companion along the final unobstructed leg.
      const from=path.at(-2)||player,k=min(.9,1.42/dist(from,p))
      path[path.length-1]={x:p.x+(from.x-p.x)*k,z:p.z+(from.z-p.z)*k}
      report(`去找${p.name}`);chart()
    }
  }
  function navigate(target,person) {
    seeking=person
    if(inside && target===inside)target=inside.room.focus
    if(target.key)leave()
    if(dist(player,target)<1 && (target.key||target.action)&&target.action!=='use') return interact(target)
    reset();destination=target
    path=pathTo(player,target,plan())
    if(!path.length) {seeking=destination=null;report('这里过不去，换个方向试试')}
    else if(target.key||target.source)report(person ? `去${target.name}找${person.name}` : `前往${target.name}`)
    chart();wake()
  }
  function jump() {if(player.y===0 && !velocity)velocity=6.5}
  function dash() {if(cooldown<=0){dashTime=.27;cooldown=1.12;q('.dash').classList.add('cooling')}}
  q('.jump').onclick=jump;q('.dash').onclick=dash
  const keys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
  sky.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||sheet.open) return
    if(mode) {
      if(e.code==='KeyF'||(!mode.camera.photo&&keys.includes(e.code))) {e.preventDefault();finishMode()}
      return
    }
    if(![...keys,'KeyQ','KeyE','KeyF','KeyM','KeyB','Space','ShiftLeft','ShiftRight','Enter'].includes(e.code)) return
    if(e.target.closest('button') && (e.code==='Enter'||e.code==='Space')) return
    e.preventDefault();if(e.repeat)return
    unlock();wake()
    if(e.code==='KeyM') return mapPanel()
    if(e.code==='KeyB') return character()
    if(e.code==='KeyF'||e.code==='Enter') return interact(near)
    if(e.code==='Space') return jump()
    if(e.code.startsWith('Shift'))return dash()
    stopRoute();held.add(e.code);canvas.focus({preventScroll:true})
  })
  window.addEventListener('keyup',e=>held.delete(e.code))
  window.addEventListener('blur',reset)
  function steer(e) {
    const box=stick.getBoundingClientRect(),r=box.width*.35
    const x=(e.clientX-box.left-box.width/2)/r,z=(e.clientY-box.top-box.height/2)/r,d=max(1,hypot(x,z))
    jx=x/d;jz=z/d;nub.style.transform=`translate(${jx*r}px,${jz*r}px)`
  }
  sky.addEventListener('pointerdown',()=>{unlock();wake()},true)
  stick.addEventListener('pointerdown',e=>{
    if(joy!=null)return
    joy=e.pointerId;stick.setPointerCapture(joy);stick.classList.add('held');stopRoute();steer(e)
  })
  stick.addEventListener('pointermove',e=>{if(e.pointerId===joy)steer(e)})
  canvas.addEventListener('pointerdown',e=>{
    if(look || e.button!==0)return
    look={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0};canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==look?.id)return
    const dx=e.clientX-look.x,dy=e.clientY-look.y
    look.travel+=abs(dx)+abs(dy);look.x=e.clientX;look.y=e.clientY
    const camera=mode?.camera||player
    camera.yaw-=dx*3.15/min(850,w);camera.pitch=clamp(camera.pitch-dy*1.67/h,mode ? .02 : inside ? .2 : .034,.774)
    wake()
  })
  function release(e) {
    if(e.pointerId===joy) {joy=null;jx=jz=0;nub.style.transform='';stick.classList.remove('held')}
    if(e.pointerId===look?.id) {
      const tap=e.type==='pointerup' && look.travel<7
      look=null
      if(tap&&!mode) {
        const ground=scene.ground(e.clientX,e.clientY)
        if(ground) navigate(inside ? constrainRoom(ground,plan()) : constrain(ground))
      }
    }
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture']) sky.addEventListener(type,release)

  function move(dt) {
    const p=player
    const press=(a,b)=>Number(held.has(a)||held.has(b))
    p.yaw+=(press('KeyE')-press('KeyQ'))*dt*2.09
    const u=jx+press('KeyD','ArrowRight')-press('KeyA','ArrowLeft')
    const v=jz+press('KeyS','ArrowDown')-press('KeyW','ArrowUp')
    const yaw=p.yaw, goal=path[0]
    let dx=u*cos(yaw)-v*sin(yaw),dz=u*sin(yaw)+v*cos(yaw)
    if(goal) {
      dx=goal.x-p.x;dz=goal.z-p.z
      if(!look) p.yaw=rotate(yaw,atan2(dx,-dz),still ? 1 : dt*4.1)
    } else if(dashTime>0 && hypot(dx,dz)<.08) {
      dx=sin(yaw);dz=-cos(yaw)
    }
    const d=hypot(dx,dz),speed=dashTime>0 ? 12.6 : goal ? 6.7 : 5.21*min(d,1)
    const moving=d>.072
    if(p.action && (moving||velocity||dashTime>0||(p.action!=='sit'&&(p.actionTime-=dt)<=0)))p.action=null
    const step=moving ? min(goal ? d : Infinity,speed*dt) : 0
    if(moving) {
      p.x+=dx*step/d;p.z+=dz*step/d
      if(inside)constrainRoom(p,plan())
      else constrain(p)
      p.facing=rotate(p.facing,atan2(dx,dz),dt*16)
      p.stride+=step*3.1
    }
    p.gait+=((moving ? 1 : 0)-p.gait)*min(1,dt*15)
    p.dash+=((dashTime>0 && !still ? 1 : 0)-p.dash)*min(1,dt*14)
    dashTime-=dt
    if(cooldown>0 && (cooldown-=dt)<=0) q('.dash').classList.remove('cooling')
    velocity-=dt*16.2;p.y=max(0,p.y+velocity*dt)
    if(!p.y)velocity=0
    updatePeople(dt)
    let place
    if(inside) {
      if(p.z>4.71 && abs(p.x)<1.04) {leave();return true}
      const {focus,furniture}=plan()
      const byFurniture=furniture.some(item=>{
        if(!['books','reading','desk','dress','rack','mirror'].includes(item.type))return false
        if(item.type==='books' && inside.key!=='archives')return false
        return hypot(max(0,abs(p.x-item.x)-item.w/2),max(0,abs(p.z-item.z)-item.d/2))<1.19
      })
      if(dist(p,exit)<1.24)place=exit
      else if(dist(p,focus)<1.46 || byFurniture)place=focus
    } else {
      const door=doors.find(site=>dist(p,site)<.66 && (!destination || destination===site || (!destination.key && !destination.kind)))
      if(door && (!goal || goal===destination)) {enter(door);return true}
      stars.forEach((star,i)=>{
        if(collected.has(i)||dist(p,star)>1.06)return
        collected.add(i);chart();bell();burst={...star,at:clock}
        try {localStorage.setItem(key,JSON.stringify([...collected]))} catch (_) {}
        report(collected.size===stars.length?'灯塔亮起了！星灵加入队伍':`拾到星星　${collected.size} / ${stars.length}`)
      })
      place=sites.find(site=>dist(p,site)<2.32)
    }
    const prop=nearbyProps().find(site=>{
      if(site.action==='use')return !site.blocked&&dist(p,site)<1.18
      const o=site.object
      return o.r ? dist(p,o)<o.r+1.49 : hypot(max(0,abs(p.x-o.x)-o.w/2),max(0,abs(p.z-o.z)-o.d/2))<1.21
    })
    const person=people.filter(friend=>friend.room===p.room && dist(friend,p)<2.3).sort((a,b)=>dist(p,a)-dist(p,b))[0]
    if(place!==exit)place=prop || place || person
    chat.tick(dt)
    if(place!==near) {
      near=place;approaching.hidden=!near
      if(near) approaching.querySelector('span').textContent=near.room && near.key ? `进入${near.name}` : `${near.name} · ${near.topic}`
    }
    if(goal && dist(p,goal)<.09) {
      path.shift();chart()
      if(!path.length) {
        const target=destination;destination=null
        if(target?.action) {
          if(target.action!=='use') {
            p.yaw=target.object ? atan2(target.object.x-p.x,p.z-target.object.z) : 0
            p.facing=PI-p.yaw
          }
          interact(target)
        } else if(target?.key||target?.kind) {
          p.yaw=target.kind ? atan2(target.x-p.x,p.z-target.z) : target.a;p.facing=PI-p.yaw
          interact(target)
        }
      }
    }
    return (p.action&&p.action!=='sit') || people.some(friend=>friend.cheer>0) || moving || held.size || p.y || cooldown>0 || look || joy!=null || path.length
  }
  function hud() {
    const unit=(inside ? 18 : 9)*map.clientWidth/320
    arrow.style.left=`calc(50% + ${player.x*unit}px)`;arrow.style.top=`calc(50% + ${player.z*unit}px)`
    // Model forward is +Z (south); the icon starts north and turns clockwise.
    arrow.style.transform=`translate(-50%,-50%) rotate(${PI-player.facing}rad)`
    const used=[],limit=w<600 ? 2 : 3
    // Reserve space for the two rows of controls (stacked on phones).
    const underTools=(x,y)=>h<=500 ? y<128 && x>w-426 : w<=740 ? y<292 && x>w-150 : y<162 && x>w-475
    const overlaps=(x,top)=>used.some(pt=>abs(x-pt.x)<122 && abs(top-pt.top)<46)
    function marker(pin,x,top) {
      used.push({x,top});pin.style.transform=`translate3d(${Math.round(x)}px,${Math.round(top)}px,0) translate(-50%,-50%)`
    }
    if(inside) {
      const focus=inside.room.focus
      const {x,y,depth}=scene.screen(focus.x,2.47,focus.z)
      // Leave a second row for the visitor's name on the walk in from the door.
      const top=max(y-(chat.guest ? 24 : 0),h<500 ? 109 : 153)
      roomPin.hidden=near===focus || depth<2 || x<57 || x>w-57 || underTools(x,top) || top>h*.64
      if(!roomPin.hidden)marker(roomPin,x,top)
    }
    for(const prop of nearbyProps()) {
      if(prop.blocked)continue
      const {pin,object}=prop,{x,y,depth}=scene.screen(object.x,prop.height,object.z)
      pin.hidden=near===prop || depth<4.9 || depth>14 || x<51 || x>w-51 || y<(h<500 ? 97 : 144) || y>h*.72 ||
        underTools(x,y) || overlaps(x,y) || used.length>=limit
      if(!pin.hidden)marker(pin,x,y)
    }
    for(const person of people) {
      const {pin}=person,{x,y,depth}=scene.screen(person.x,2.14,person.z)
      const label=person.saying||person.activity||(person.visiting?'来做客':person.kind)
      if(pin.lastChild.textContent!==label)pin.lastChild.textContent=label
      pin.classList.toggle('talking',!!person.saying)
      pin.hidden=!person.visible || underTools(x,y) || depth<3 || depth>15 || x<55 || x>w-55 || y<(h<500 ? 94 : 135) || y>h*.7 ||
        used.length>=limit+1 || overlaps(x,y)
      if(!pin.hidden)marker(pin,x,y)
    }
    if(inside)return
    let shown=0
    const points=sites.map((site,i)=>({site,pin:pins[i],...scene.screen(site.x,3.593,site.z)}))
    // The chase camera sits behind the courier. An entrance between them
    // would otherwise project directly over a building across the square.
    points.sort((a,b)=>abs(a.x-w/2)-abs(b.x-w/2))
    for(const {pin,x,y,depth,site} of points) {
      const top=max(h<500 ? 84 : w<700 ? 144 : 119,y)
      const forward=(site.x-player.x)*sin(player.yaw)-(site.z-player.z)*cos(player.yaw)
      pin.hidden=forward<=0 || underTools(x,top) || depth<2 || site===near || x<61 || x>w-61 || top>h*.61 || shown>=limit ||
        used.some(pt=>abs(x-pt.x)<137 && abs(top-pt.top)<46)
      if(!pin.hidden) {shown++;marker(pin,x,top)}
    }
  }
  function resize() {
    if(!active)return
    w=canvas.clientWidth;h=canvas.clientHeight
    if(!w||!h)return
    scene.resize(w,h,quality);wake()
  }
  function wake() {
    quiet=0
    if(active && !frame) {last=performance.now();frame=requestAnimationFrame(tick)}
  }
  function tick(now) {
    frame=0
    if(!active)return
    const elapsed=now-last
    if(elapsed<(quiet>.6 ? 63 : 15)) {frame=requestAnimationFrame(tick);return}
    last=now
    const dt=min(.065,elapsed/1000)
    clock+=dt
    const busy=mode ? !!look : move(dt)
    if(!active)return
    quiet=busy ? 0 : quiet+dt
    // Drop resolution on sustained slow frames, never scale touch coordinates.
    if(busy && quality>.65) {
      slow=elapsed>34 ? slow+1 : max(0,slow-1)
      if(slow>16) {quality*=.79;slow=0;scene.resize(w,h,quality)}
    }
    paintTown();if(!mode)hud()
    if(!frame && (!still || quiet<.25)) frame=requestAnimationFrame(tick)
  }
  function pause() {
    if(active) {
      const {x,z,yaw,facing}=inside ? street : player
      try {localStorage.setItem(saveKey,JSON.stringify({x,z,yaw,facing}))} catch (_) {}
    }
    active=false;cancelAnimationFrame(frame);frame=0;reset()
  }
  function resume() {
    if(!sky.open || sheet.open || document.hidden || !sky.classList.contains('live'))return
    home.grow()
    active=true;resize();canvas.focus({preventScroll:true});wake()
  }
  canvas.addEventListener('webglcontextlost',()=>fail('WebGL context lost'))
  new ResizeObserver(resize).observe(canvas)
  document.addEventListener('visibilitychange',()=>document.hidden ? pause() : resume())
  document.addEventListener('sprout:season', wake)
  window.addEventListener('pagehide',pause)
  window.addEventListener('pageshow',resume)
  chart()
  return {pause,resume,mapPanel,character,goHome}
}

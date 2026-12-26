import { sites, obstacles, stars, edge } from './town-art.js'
import { createScene } from './town-scene.js'
import { createPeople, walkPeople, localChat } from './town-social.js'
import { createShop } from './town-shop.js'
import { createWeather } from './town-weather.js'

const {hypot,abs,sin,cos,atan2,PI,min,max}=Math
const clamp=(x,a,b)=>max(a,min(b,x))
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const rotate=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*min(1,t)
const radius=.34
function constrain(p) {
  const scale=min(1,edge/hypot(p.x,p.z))
  p.x*=scale; p.z*=scale
  for(const rock of obstacles) {
    const d=dist(p,rock)
    if(d<rock.r+radius) {
      const a=atan2(p.x-rock.x,p.z-rock.z)
      p.x=rock.x+sin(a)*(rock.r+radius)
      p.z=rock.z+cos(a)*(rock.r+radius)
    }
  }
  return p
}
// Straight segments between open points on the square, ring road and promenades.
const waypoints=[4.47,10.83,14.48].flatMap(r=>Array.from({length:16},(_,i)=>({x:r*sin(i*PI/8),z:r*cos(i*PI/8)})))
function clear(a,b) {
  const x=b.x-a.x,z=b.z-a.z
  return obstacles.every(o=>{
    const t=clamp(((o.x-a.x)*x+(o.z-a.z)*z)/(x*x+z*z||1),0,1)
    return hypot(a.x+x*t-o.x,a.z+z*t-o.z)>=o.r+radius-.001
  })
}
function route(start,end) {
  if(clear(start,end)) return [end]
  const nodes=[start,end,...waypoints], open=new Set(nodes), cost=new Map([[start,0]]), previous=new Map()
  while(open.size) {
    let from,best=Infinity
    for(const p of open) if(cost.get(p)+dist(p,end)<best) {from=p;best=cost.get(p)+dist(p,end)}
    if(!from) return []
    if(from===end) {
      const path=[]
      for(let at=end;at!==start;at=previous.get(at)) path.unshift(at)
      return path
    }
    open.delete(from)
    for(const to of open) {
      const d=cost.get(from)+dist(from,to)
      if(d<(cost.get(to)??Infinity) && clear(from,to)) {cost.set(to,d);previous.set(to,from)}
    }
  }
  return []
}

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
  const people=createPeople()
  const chat=localChat({sky,body,show,button,element,people,
    go:site=>{sheet.close();navigate(site)},visit:p=>{sheet.close();visit(p)}})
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
  const map=q('.mini-map canvas'),ctx=map.getContext('2d'),arrow=q('.mini-map i')
  function chart() {
    ctx.fillStyle='#5eabaf';ctx.fillRect(0,0,320,320)
    const spot=(x,z,r,color)=>{
      ctx.beginPath();ctx.arc(160+x*9,160+z*9,r,0,PI*2);ctx.fillStyle=color;ctx.fill()
    }
    spot(0,0,149,'#e6d1a1');spot(0,0,144,'#8bb679');spot(0,0,112,'#fff1c9');spot(0,0,93,'#8bb679')
    ctx.strokeStyle='#ffefbe';ctx.lineWidth=18
    for(const {x,z} of sites) {
      ctx.beginPath();ctx.moveTo(160,160);ctx.lineTo(160+x*9,160+z*9);ctx.stroke()
    }
    spot(0,0,43,'#f8dfab');spot(0,0,28,'#62aca5');spot(0,0,23,'#fff3c9')
    for(const {x,z,r} of obstacles) spot(x,z,8*r,'#408c73')
    sites.forEach(({x,z,color},i)=>{
      spot(x,z,19,'#fff7dc');spot(x,z,16,'#'+color.toString(16).padStart(6,'0'))
      ctx.fillStyle='white';ctx.font='bold 24px sans-serif';ctx.textAlign='center';ctx.fillText(i+1,160+x*9,168+z*9)
    })
    if(path.length) {
      ctx.strokeStyle='#186496';ctx.lineWidth=5;ctx.setLineDash([5,6]);ctx.beginPath();ctx.moveTo(160+player.x*9,160+player.z*9)
      for(const p of path) ctx.lineTo(160+p.x*9,160+p.z*9)
      ctx.stroke();ctx.setLineDash([])
    }
    stars.forEach(({x,z},i)=>{if(!collected.has(i)) {spot(x,z,12,'#a9601b');spot(x,z,9,'#ffef57')}})
    q('#stars').textContent=`${collected.size} / ${stars.length}`
    if(collected.size===stars.length) {
      q('.goal-text').textContent='星灵同行';q('.objective').title='查看成就';q('.objective').setAttribute('aria-label','查看成就')
    }
  }
  function reset() {
    held.clear();jx=jz=0;joy=look=null;nub.style.transform='';stick.classList.remove('held');dashTime=0
  }
  function stopRoute() {
    if(!path.length) return
    path=[];destination=null;chart()
  }
  function show(title) {
    pause();stopRoute()
    sheet.querySelector('h2').textContent=title;body.replaceChildren()
    if(!sheet.open) sheet.showModal()
    sheet.scrollTop=0
  }
  const panel={sky,sheet,body,show,element,button,wake}
  const weather=createWeather(panel)
  const shop=createShop({...panel,preview:tryOn})
  let spin=-.37, sample, drag
  function paintTown() {
    const restrained=still || document.documentElement.dataset.mood==='memorial'
    scene.render(player,collected,restrained ? 0 : clock,restrained ? null : burst,people,shop.outfit)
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
  shopKey.onclick=()=>{spin=-.37;shop.open()}
  weatherKey.onclick=()=>weather.open()
  window.addEventListener('resize',()=>{if(sheet.open && sample)tryOn(sample)})
  function mapPanel() {
    show('选择目的地')
    const list=element('div',null,'site-list')
    sites.forEach((site,i)=>{
      const item=button('',()=>{sheet.close();navigate(site)})
      item.dataset.site=site.key
      item.append(element('b',String(i+1)),element('strong',site.name),element('small',`${site.topic} · ${Math.round(dist(player,site))} m`));list.append(item)
    })
    body.append(list,element('p','选择地点自动前往，移动摇杆或按方向键可中断。'))
  }
  async function library() {
    show(sites[0].name)
    const loading=element('p','正在整理书架…')
    body.append(loading)
    try {
      const {shelf}=await import('./town-book.js')
      if(sheet.open && loading.isConnected) shelf({sky,sheet,body,cards,archive:sites[0].link,element,button})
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
    if(site.key==='archives') return library()
    show(site.name)
    if(site.key==='guild') {
      const passport=document.querySelector('.passport')
      body.append(button('星砂商店',shopKey.onclick,'play-key'),button('阅读手帐',window.sproutReading.openJournal,'sheet-back'))
      body.append(element('p',`${passport?.querySelector('[data-level]').textContent}　${passport?.querySelector('[data-count]').textContent} · ${passport?.title}`),element('p',collected.size===stars.length?'灯塔已点亮 · 星灵已加入队伍':`再找 ${stars.length-collected.size} 颗星，点亮白帆港的灯塔。`),button('去读文章',library,'play-key'))
    } else if(site.link) {
      const link=element('a',`打开${site.link.textContent.trim()||site.topic}`,'play-key');link.href=site.link.href
      body.append(link)
    } else body.append(element('p',`博客菜单暂未配置「${site.topic}」。`))
    body.append(button('小镇地图',mapPanel,'sheet-back'))
  }
  function guide() {
    show('小芽的旅行手册');body.append(sheet.querySelector('#guide').content.cloneNode(true))
    body.prepend(button('阅读手帐',window.sproutReading.openJournal,'play-key'),button('天气',weatherKey.onclick,'sheet-back'))
    const toggle=body.querySelector('.sound-toggle')
    function label(){toggle.textContent=sound?'关闭拾星音效':'开启拾星音效'}
    toggle.onclick=()=>{sound=!sound;label()};label()
  }
  sheet.addEventListener('click',e=>{if(e.target===sheet)sheet.close()})
  sheet.addEventListener('close',()=>{if(sky.open)resume()})
  q('.mini-map').onclick=mapPanel;q('.town-read').onclick=library;q('.help-key').onclick=guide
  q('.objective').onclick=()=>{
    const next=stars.filter((_,i)=>!collected.has(i)).sort((a,b)=>dist(a,player)-dist(b,player))[0]
    if(next) navigate(next);else interact(sites[3])
  }
  q('.town-time')?.addEventListener('click',()=>{document.querySelector('.dark-mode-toggle').click();wake()})
  approaching.onclick=()=>interact(near)
  function visit(p) {
    if(dist(player,p)<2.3)return interact(p)
    navigate(p)
    if(path.length) {
      // Stop short of the companion along the final unobstructed leg.
      const from=path.at(-2)||player,k=min(.9,1.42/dist(from,p))
      path[path.length-1]={x:p.x+(from.x-p.x)*k,z:p.z+(from.z-p.z)*k}
      report(`去找${p.name}`);chart()
    }
  }
  function navigate(target) {
    if(dist(player,target)<1 && target.key) return interact(target)
    reset();destination=target;path=route(player,target)
    if(!path.length) {destination=null;report('这里过不去，换个方向试试')}
    else if(target.key) report(`前往${target.name}`)
    chart();wake()
  }
  function jump() {if(player.y===0 && !velocity)velocity=6.5}
  function dash() {if(cooldown<=0){dashTime=.27;cooldown=1.12;q('.dash').classList.add('cooling')}}
  q('.jump').onclick=jump;q('.dash').onclick=dash
  const keys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
  sky.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||sheet.open) return
    if(![...keys,'KeyQ','KeyE','KeyF','KeyM','Space','ShiftLeft','ShiftRight','Enter'].includes(e.code)) return
    if(e.target.closest('button') && (e.code==='Enter'||e.code==='Space')) return
    e.preventDefault();if(e.repeat)return
    unlock();wake()
    if(e.code==='KeyM') return mapPanel()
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
    player.yaw-=dx*3.15/min(850,w);player.pitch=clamp(player.pitch-dy*1.67/h,.034,.774)
  })
  function release(e) {
    if(e.pointerId===joy) {joy=null;jx=jz=0;nub.style.transform='';stick.classList.remove('held')}
    if(e.pointerId===look?.id) {
      const tap=e.type==='pointerup' && look.travel<7
      look=null
      if(tap) {
        const ground=scene.ground(e.clientX,e.clientY)
        if(ground) navigate(constrain(ground))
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
    const step=moving ? min(goal ? d : Infinity,speed*dt) : 0
    if(moving) {
      p.x+=dx*step/d;p.z+=dz*step/d;constrain(p)
      p.facing=rotate(p.facing,atan2(dx,dz),dt*16)
      p.stride+=step*3.1
    }
    p.gait+=((moving ? 1 : 0)-p.gait)*min(1,dt*15)
    p.dash+=((dashTime>0 && !still ? 1 : 0)-p.dash)*min(1,dt*14)
    dashTime-=dt
    if(cooldown>0 && (cooldown-=dt)<=0) q('.dash').classList.remove('cooling')
    velocity-=dt*16.2;p.y=max(0,p.y+velocity*dt)
    if(!p.y)velocity=0
    stars.forEach((star,i)=>{
      if(collected.has(i)||dist(p,star)>1.06)return
      collected.add(i);chart();bell();burst={...star,at:clock}
      try {localStorage.setItem(key,JSON.stringify([...collected]))} catch (_) {}
      report(collected.size===stars.length?'灯塔亮起了！星灵加入队伍':`拾到星星　${collected.size} / ${stars.length}`)
    })
    if(!still)walkPeople(people,p,destination,dt)
    chat.tick(dt)
    const place=sites.find(site=>dist(p,site)<2.32)||people.filter(person=>dist(person,p)<2.3).sort((a,b)=>dist(p,a)-dist(p,b))[0]
    if(place!==near) {
      near=place;approaching.hidden=!near
      if(near) approaching.querySelector('span').textContent=`${near.name} · ${near.topic}`
    }
    if(goal && dist(p,goal)<.09) {
      path.shift();chart()
      if(!path.length) {
        const target=destination;destination=null
        if(target?.key||target?.kind) {
          p.yaw=target.kind ? atan2(target.x-p.x,p.z-target.z) : target.a;p.facing=PI-p.yaw
          interact(target)
        }
      }
    }
    return moving || held.size || p.y || cooldown>0 || look || joy!=null || path.length
  }
  function hud() {
    arrow.style.left=`${50+player.x*2.8125}%`;arrow.style.top=`${50+player.z*2.8125}%`
    // Model forward is +Z (south); the icon starts north and turns clockwise.
    arrow.style.transform=`translate(-50%,-50%) rotate(${PI-player.facing}rad)`
    const used=[],limit=w<600 ? 2 : 3
    // Reserve space for the two rows of controls (stacked on phones).
    const underTools=(x,y)=>h<=500 ? y<123 && x>w-298 : w<=615 ? y<226 && x>w-136 : y<162 && x>w-350
    for(const person of people) {
      const {pin}=person,{x,y,depth}=scene.screen(person.x,2.14,person.z)
      pin.hidden=!person.visible || underTools(x,y) || depth<3 || depth>15 || x<55 || x>w-55 || y<(h<500 ? 94 : 135) || y>h*.7 ||
        used.length>=2 || used.some(pt=>abs(x-pt.x)<108 && abs(y-pt.top)<43)
      if(!pin.hidden) {
        used.push({x,top:y});pin.style.transform=`translate3d(${Math.round(x)}px,${Math.round(y)}px,0) translate(-50%,-50%)`
      }
    }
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
      if(!pin.hidden) {
        shown++;used.push({x,top});pin.style.transform=`translate3d(${Math.round(x)}px,${Math.round(top)}px,0) translate(-50%,-50%)`
      }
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
    const busy=move(dt)
    if(!active)return
    quiet=busy ? 0 : quiet+dt
    // Drop resolution on sustained slow frames, never scale touch coordinates.
    if(busy && quality>.65) {
      slow=elapsed>34 ? slow+1 : max(0,slow-1)
      if(slow>16) {quality*=.79;slow=0;scene.resize(w,h,quality)}
    }
    paintTown();hud()
    if(!still || quiet<.25) frame=requestAnimationFrame(tick)
  }
  function pause() {
    if(active) {
      const {x,z,yaw,facing}=player
      try {localStorage.setItem(saveKey,JSON.stringify({x,z,yaw,facing}))} catch (_) {}
    }
    active=false;cancelAnimationFrame(frame);frame=0;reset()
  }
  function resume() {
    if(!sky.open || sheet.open || document.hidden || !sky.classList.contains('live'))return
    active=true;resize();canvas.focus({preventScroll:true});wake()
  }
  canvas.addEventListener('webglcontextlost',()=>fail('WebGL context lost'))
  new ResizeObserver(resize).observe(canvas)
  document.addEventListener('visibilitychange',()=>document.hidden ? pause() : resume())
  document.addEventListener('sprout:season', wake)
  window.addEventListener('pagehide',pause)
  window.addEventListener('pageshow',resume)
  chart()
  return {pause,resume,mapPanel}
}

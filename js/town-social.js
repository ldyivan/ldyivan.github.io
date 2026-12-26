import {sites} from './town-art.js'

// Short promenades down the spokes and across the open square. No network peers.
export function createPeople() {
  return [
    ['fox','枫叶','居民',7,[-1.38,7.1],[-1.38,3.2],'我是邮差枫叶。想给博主留封信吗？我可以带你去红叶邮局。'],
    ['rabbit','米粒','模拟玩家',2,[1.35,5.4],[1.35,-3.4],'我在收集庭院里的花影。你喜欢拍照吗？'],
    ['cat','墨团','居民',0,[-1.1,-10.7],[-1.1,-5.8],'我是图书管理员墨团。想翻翻镇上新到的文章吗？'],
    ['bear','栗子','模拟玩家',3,[6.3,.91],[-7.6,.91],'我还差一颗星。去冒险者协会看看进度吧。']
  ].map(([species,name,kind,site,a,b,greeting],i)=>({
    species,name,kind,site:sites[site],greeting,x:a[0],z:a[1],ends:[a,b],end:1,
    topic:'交谈',speed:kind==='居民' ? .68 : 1.34,wait:i*.45,facing:0,stride:i,gait:0,history:[]
  }))
}

export function walkPeople(people,player,following,dt) {
  for(const p of people) {
    const close=Math.hypot(player.x-p.x,player.z-p.z)<2.3
    const [x,z]=p.ends[p.end],dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
    const walking=!close && following!==p && (p.wait-=dt)<=0
    if(walking) {
      const step=Math.min(d,dt*p.speed)
      p.x+=dx*step/(d||1);p.z+=dz*step/(d||1);p.stride+=step*4
      if(d<=step) {p.end=1-p.end;p.wait=2.7}
    }
    const angle=close ? Math.atan2(player.x-p.x,player.z-p.z) : walking ? Math.atan2(dx,dz) : p.facing
    p.facing+=Math.atan2(Math.sin(angle-p.facing),Math.cos(angle-p.facing))*Math.min(1,dt*8)
    p.gait+=(Number(walking)-p.gait)*Math.min(1,dt*10)
  }
}

export function localChat({sky,body,show,button,element,people,go,visit}) {
  const today=document.documentElement.dataset
  const solemn=()=>today.mood==='memorial'||today.mood==='quiet'
  const welcome=()=>solemn() ? '今天，让我们静静走一走，寄托思念。' : today.festival ? `今天是${today.festival}，一起去广场看看新挂的彩旗吧。` : '刚才路过白帆港，海风把帽子吹跑了。'
  const square=[]
  let turn=0,elapsed=0,view
  const toggle=button('公共聊天',()=>open(),'town-chat')
  toggle.append(element('small','本地模拟'))
  toggle.setAttribute('aria-haspopup','dialog');sky.append(toggle)
  function post(history,who,text) {
    history.push([who,text]);if(history.length>40)history.shift()
    if(view?.history===history && view.log.isConnected && body.closest('dialog').open) render()
  }
  function render() {
    const {history,log}=view
    log.replaceChildren()
    for(const [who,text] of history) {
      const line=element('div',null,who ? '' : 'my-line')
      line.append(element('b',who ? `${who.name} · ${who.kind}` : '我'),element('span',text))
      log.append(line)
    }
    log.scrollTop=log.scrollHeight
  }
  function answer(p,text) {
    if(/节日|今天|纪念/.test(text) && today.festival)return welcome()
    if(/星|灯塔|任务/.test(text))return '点左上角的星星就能自动寻路。找齐五颗，灯塔就会亮起来。'
    if(/你好|嗨|早安|晚安|hello|^hi/i.test(text))return `你好，我叫${p.name}。${p.greeting}`
    if(/文章|读|书/.test(text))return '风铃图书馆在正北。点右上角「文章」也能直接读。'
    if(/真人|在线|联机/.test(text))return '我们都是本地模拟角色。这里的消息不会发送给其他人。'
    if(/再见|拜拜/.test(text))return '下次路过，记得来找我。'
    if(/谢谢|感谢/.test(text))return '不客气，路上小心。'
    if(/去哪|带路|怎么走|地图/.test(text))return `打开小地图，选 ${p.site.name} 就能自动走过去。`
    return [p.greeting,`有空来${p.site.name}找我吧。`,solemn() ? welcome() : '走累了的话，来广场歇一歇吧。'][p.replies++%3]
  }
  for(const p of people) {p.replies=0;post(p.history,p,solemn() ? welcome() : p.greeting)}
  post(square,people[1],welcome())
  post(square,people[2],solemn() ? '图书馆留了一处安静的座位。' : '沿着广场往北走，图书馆就在路的尽头。')
  document.addEventListener('sprout:season',()=>post(square,people[1],welcome()))
  function open(person) {
    show(person ? `和${person.name}交谈` : '公共聊天')
    const history=person ? person.history : square
    const log=element('div',null,'chat-log'),form=element('form',null,'chat-form'),input=element('input')
    log.setAttribute('role','log');log.setAttribute('aria-label','本地对话')
    input.maxLength=100;input.placeholder=person ? `对${person.name}说…` : '和大家聊聊…';input.autocomplete='off'
    input.setAttribute('aria-label',input.placeholder);input.enterKeyHint='send'
    form.append(input,element('button','发送'))
    form.onsubmit=e=>{
      e.preventDefault()
      const text=input.value.trim()
      if(!text)return
      input.value='';post(history,null,text)
      const p=person||people.find(p=>text.includes(p.name))||people[turn++%people.length]
      setTimeout(()=>post(history,p,answer(p,text)),550)
    }
    body.append(element('small','本地模拟 · 非真人联机，消息仅在此页面可见'),log,form)
    if(person) {
      body.append(button(`带我去${person.site.name}`,()=>go(person.site),'play-key'),button('公共聊天',()=>open(),'sheet-back'))
    } else {
      const roster=element('div',null,'chat-roster')
      for(const p of people)roster.append(button(`${p.name} · ${p.kind}`,()=>visit(p)))
      body.append(element('small','点名字走近交谈'),roster)
    }
    view={history,log};render()
  }
  const lines=['今天的信都送完了。我去白帆港看船。','我在花镜庭院拍到了一只小蝴蝶。','读完文章记得翻到末尾，那里可以盖章。','在冒险者协会可以查看收集进度。']
  let line=0
  return {open,tick(dt){
    if(solemn() || (elapsed+=dt)<19)return
    elapsed=0
    post(square,people[line],lines[line]);line=(line+1)%people.length
  }}
}

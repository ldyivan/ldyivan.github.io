import {sites} from './town-art.js'
import {rooms,exit} from './town-rooms.js'
import {dist,pathTo} from './town-path.js'

const point=(x,z,activity,room)=>({x,z,activity,room})
const doors=Object.fromEntries(sites.filter(s=>s.room).map(s=>[s.key,s]))

export function createPeople() {
  return [
    ['fox','枫叶','居民',7,'我是邮差枫叶。想给博主留封信吗？我可以带你去红叶邮局。',
      [point(-1.38,7.1,'送信'),point(-8.7,-8.7,'取信'),point(-3.3,0,'逛广场')],
      point(.86,-3.15,'添柴','cottage')],
    ['rabbit','米粒','旅人',2,'我在收集庭院里的花影。你喜欢拍照吗？',
      [point(1.35,5.4,'拍照'),point(11.85,.08,'赏花'),point(1.35,-3.4,'散步')],
      point(-2.5,-1.63,'整理相片','cottage'),point(-1.92,-2.17,'挑布料','tailor')],
    ['cat','墨团','居民',0,'我是图书管理员墨团。想翻翻镇上新到的文章吗？',
      [point(-1.1,-10.7,'收书'),point(3.45,-3.45,'找书签'),point(-1.1,-5.8,'散步')],
      point(-2.06,2.83,'读夜书','cottage'),point(2.25,-2.63,'理书','archives')],
    ['bear','栗子','旅人',3,'我还差一颗星。去冒险者协会看看进度吧。',
      [point(6.3,.91,'散步'),point(7.7,7.7,'赶集'),point(0,10.54,'看船'),point(-7.6,.91,'看风车')],
      point(2.95,1.18,'画地图','cottage'),point(-1.82,-.78,'看地图','archives')]
  ].map(([species,name,kind,site,greeting,patrol,home,shelter=home],i)=>({
    species,name,kind,site:sites[site],greeting,patrol,home,shelter,index:i,stop:0,
    topic:'交谈',wait:0,facing:0,stride:i,gait:0,history:[],path:'',steps:[]
  }))
}

export function whereabouts(p) {
  if(p.visiting)return '我的小屋 · 做客'
  const place=p.room ? doors[p.room].name : '街上'
  if(p.room!==p.goal.room)return p.room ? `${place} · 准备出门` : `前往${doors[p.goal.room].name}`
  return `${place} · ${p.mode==='rain' ? '避雨' : p.goal.activity}`
}

// Keep a single actor per friend. On a change of schedule, finish a route to
// this room's door, step through, then plan the next leg in the new space.
function plan(p) {
  const target=p.room===p.goal.room ? p.goal : p.room ? exit : doors[p.goal.room]
  p.steps=pathTo(p,target,rooms[p.room])
}
function arrive(p) {
  if(p.room!==p.goal.room) {
    const door=p.room ? doors[p.room] : exit
    p.room=p.room ? undefined : p.goal.room
    p.x=door.x;p.z=door.z
    plan(p)
  } else if(!p.room) p.wait=2.8+p.index*.63
}
export function walkPeople(people,player,following,dt,mode,still=false) {
  for(const p of people) {
    if(p.visiting) {
      p.facing=Math.atan2(player.x-p.x,player.z-p.z)
      continue
    }
    const first=!p.mode
    if(p.mode!==mode) {
      p.mode=mode;p.wait=0
      p.goal=mode==='day' ? p.patrol[p.stop] : mode==='rain' ? p.shelter : p.home
      if(first || still) {
        const {x,z,room}=p.goal
        Object.assign(p,{x,z,room,steps:[],wait:room ? 0 : 1+p.index*.6,gait:0,facing:room ? -x*.19 : 0})
      } else plan(p)
    }
    if(still)continue
    const close=player.room===p.room && dist(player,p)<2.3
    const paused=following===p || (close && p.room===p.goal.room)
    if(!paused && !p.steps.length && p.wait>0 && (p.wait-=dt)<=0) {
      p.stop=(p.stop+1)%p.patrol.length
      p.goal=p.patrol[p.stop];plan(p)
    }
    const goal=p.steps[0],walking=!!goal && !paused
    let angle=close ? Math.atan2(player.x-p.x,player.z-p.z) : p.room ? -p.x*.19 : p.facing
    if(walking) {
      const dx=goal.x-p.x,dz=goal.z-p.z,d=Math.hypot(dx,dz)
      const step=Math.min(d,dt*(p.room!==p.goal.room ? 3.04 : 1.16+.14*p.index))
      angle=Math.atan2(dx,dz)
      p.x+=dx*step/(d||1);p.z+=dz*step/(d||1);p.stride+=step*4
      if(d<=step) {p.steps.shift();if(!p.steps.length)arrive(p)}
    }
    p.facing+=Math.atan2(Math.sin(angle-p.facing),Math.cos(angle-p.facing))*Math.min(1,dt*8)
    p.gait+=(Number(walking)-p.gait)*Math.min(1,dt*10)
  }
}

// Each chapter offers two replies. Save only the branch indices, never the chat log.
const stories={
  fox:{
    gift:'红叶邮戳',mark:'✉',
    chapters:[
      ['我第一天送信就迷了路。你猜是谁带我回来的？',['是海鸥吗','海鸥只顾着追船呢。是一只叼着信封的小狗。'],['是小狗吗','你也见过它？它连每家的门牌都认得。']],
      ['它现在跑不远了。我想寄封信给它，怎么开头呢？',['致老搭档','对，我们一起走过整座岛。要把它的名字写在我前面。'],['谢谢你带路','第一次有人等我慢慢认路。我一直想跟它说声谢谢。']],
      ['一起印张邮票吧。给老搭档画个什么图案？',['印个爪印','四个小圆点，一个小桃心。它也在信上签了名。'],['画条小路','这段弯路画得真像。拐过去，就是它家门口。']],
      ['信送到了。给你的这枚铜邮戳，想刻下哪句话？',['一路有伴','一路有伴。下回出发，记得算我一个。'],['见字如面','见字如面。哪怕隔着海，也能坐下来说说话。']]
    ]
  },
  rabbit:{
    gift:'花影底片',mark:'❀',
    chapters:[
      ['我在同一个花架下拍了三十张照片。想先看哪张？',['第一张','那时种子还没发芽，满眼都是泥。你看，角落里有双小靴子。'],['最后一张','花都爬上屋檐了。花架下的小靴子，已经穿不下了。']],
      ['靴子是妹妹的。她搬去海那头了，最想念院子里的什么呢？',['花开的样子','她总给每朵花起名字。等她收到照片，一定还能认出来。'],['一起玩的时光','我们常常在这里捉迷藏。她的耳朵每回都露在外面。']],
      ['陪我拍第三十一张吧。你来选取景的位置。',['蹲到花下','原来从她的高度看，花架就像一片小森林。'],['靠近水洼','倒影里两双耳朵挤在一起。还好，你也入镜了。']],
      ['我多洗了一份留给你。在底片袋上写什么？',['小小森林','小小森林。只要低下头，就能回到小时候。'],['同框的我们','同框的我们。谢谢你，让拍照的人也有了合影。']]
    ]
  },
  cat:{
    gift:'风铃书签',mark:'❧',
    chapters:[
      ['还书箱里有本没有字的书。翻开第一页，你听见什么？',['纸页沙沙','像风穿过树梢吧？这是一本用树叶抄成的书。'],['细小的铃声','你听见了夹在书脊里的小铃铛。它比图书馆还老。']],
      ['这是爷爷留给我的。我一直没敢写下第一行。',['怕写错吗','嗯。爷爷说最好的故事都改过好几遍，我却总是忘记。'],['想念他吗','很想。他念到有趣的地方，胡子会一翘一翘的。']],
      ['能和我一起续写吗？从前有一座图书馆，建在……',['鲸鱼背上','每当鲸鱼浮出水面，就有一船孩子来借书。'],['榕树顶上','小鸟用绒毛换书，再把故事唱给树下的人听。']],
      ['终于写完第一页了。这枚书签上的铃铛，该挂在哪里？',['挂在开头','给每一个开始。轻轻一响，就有勇气落笔。'],['留在末尾','给每一个未完待续。合上书，故事还在路上。']]
    ]
  },
  bear:{
    gift:'白帆罗盘',mark:'✧',
    chapters:[
      ['我的探险地图有个空白角落。你觉得那里藏着什么？',['一座小岛','我也这么想。每逢退潮，白帆港外就会露出一小片沙地。'],['一条近路','退潮时会露出一条沙洲，像是大海偷偷搭了一座桥。']],
      ['我走到沙洲前就折回来了。冒险家怕水，很奇怪吧？',['我也会怕','原来不只我一个。说出来，好像就不那么害怕了。'],['不必逞强','谢谢。知道什么时候回头，也算是探险的本事吧。']],
      ['当我的领航员吧。站在岸上，怎么把那片沙洲画下来？',['用望远镜','看清了，尽头有块像熊掌的石头。我把它描在地图上。'],['对照潮汐表','你看，潮线刚好圈出一弯月牙。地图补齐了。']],
      ['送你我的备用罗盘。我们给沙洲起个名字吧。',['熊掌湾','熊掌湾。地图上最大的一只脚印，是我们一起留下的。'],['月牙滩','月牙滩。无论海水涨得多高，地图都记得它的形状。']]
    ]
  }
}
const levels=['初见','相识','朋友','默契','知己']

export function localChat({sky,body,show,button,element,people,go,visit,recommend}) {
  const today=document.documentElement.dataset
  const solemn=()=>today.mood==='memorial'||today.mood==='quiet'
  const night=()=>sky.dataset.period==='night'
  const welcome=()=>solemn() ? '今天，让我们静静走一走，寄托思念。' : today.festival ? `今天是${today.festival}，一起去广场看看${night()?'灯火':'彩旗'}吧。` : night() ? '晚风很轻，白帆港的灯映在海面上。' : '刚才路过白帆港，海风把帽子吹跑了。'
  const key=p=>`sprout:${document.body.dataset.root}:bond:${p.species}`
  let temporary=false
  function progress(p) {
    try {
      const saved=localStorage.getItem(key(p))
      if(typeof saved==='string' && /^[01]{1,4}$/.test(saved) && saved.length>=p.path.length)p.path=saved
    } catch {temporary=true}
    return p.path.length
  }
  function status(p) {
    const n=progress(p)
    return `好感度 ${n}/4 · ${levels[n]}`
  }
  function bondMeter(p) {
    const meter=element('span',null,'bond-meter')
    meter.setAttribute('aria-hidden','true')
    for(let i=0;i<4;i++) meter.append(element('i','♥',i<p.path.length ? 'filled' : ''))
    return meter
  }
  function album(person) {
    show('小镇友人册','journal')
    const list=element('div',null,'bond-list')
    for(const p of people) {
      const {gift,mark,chapters}=stories[p.species]
      const card=element('details',null,'bond-card'),head=element('summary')
      head.append(element('b',`${p.name} · ${p.kind}`),element('small',status(p)),bondMeter(p))
      card.append(head)
      const n=p.path.length
      card.append(element('strong',n===4 ? `${mark} ${gift}` : n<2 ? '成为朋友后解锁合作互动' : '成为知己后收到专属纪念品'))
      for(let i=0;i<n;i++) {
        const [question,...choices]=chapters[i], [choice,reply]=choices[p.path[i]]
        card.append(element('div',`${question} → ${choice}`),element('blockquote',reply))
      }
      card.append(button(n===4?'再去聊聊':'走近交谈',()=>visit(p),'sheet-back'))
      card.open=p===person
      list.append(card)
    }
    body.append(element('small',`私聊选择不同回应，留下自己的故事。成为朋友、知己分别获得 1、2 星砂，每人各一次。`),list,button('返回聊天',()=>open(person),'sheet-back'))
  }
  function bondPanel(p,panel,notice='') {
    const {chapters,gift,mark}=stories[p.species],n=progress(p)
    const heading=element('div',null,'bond-heading')
    heading.append(element('b',status(p)),bondMeter(p),button('友人册 ›',()=>album(p)))
    panel.replaceChildren(heading)
    const hint=solemn()?'静静相伴':today.festival || (night()?'夜话':'闲谈')
    if(temporary)notice+=' 友人册暂时无法保存'
    if(notice)panel.append(element('small',notice))
    if(n===4) {
      panel.append(element('strong',`${mark} ${gift} · 已收入友人册`))
      return
    }
    const [question,...choices]=chapters[n]
    panel.append(element('div',`${hint} · ${n===2?'一起动手':n===3?'临别赠礼':'深入交谈'}｜${question}`))
    const actions=element('div',null,'bond-choices')
    choices.forEach(([label,reply],i)=>{
      actions.append(button(label,()=>{
        if(!actions.isConnected || p.busy)return
        if(progress(p)!==n)return bondPanel(p,panel)
        p.path+=i
        try {localStorage.setItem(key(p),p.path)} catch {temporary=true}
        const stage=n+1
        let change=['','好感度 +1','已解锁合作互动','已解锁临别赠礼','成为知己'][stage]
        if(stage===2 || stage===4) {
          const amount=stage/2
          if(window.sproutWallet?.reward(`bond:${p.species}:${stage}`,amount))change+=` · 星砂 +${amount}`
        }
        post(p.history,null,label);post(p.history,p,reply)
        bondPanel(p,panel,change)
        pauseReplies(p)
      }))
    })
    panel.append(actions)
    syncButtons()
  }
  // A pending reply follows its conversation, even across dialog switches.
  function syncButtons() {
    if(!view)return
    for(const control of body.querySelectorAll('.bond-choices button,.chat-form button'))control.disabled=!!view.channel.busy
  }
  function pauseReplies(channel,reply) {
    channel.busy=true;syncButtons()
    setTimeout(()=>{
      channel.busy=false;syncButtons();reply?.()
    },750)
  }
  const square=[],publicChannel={}
  let turn=0,elapsed=0,view
  sky.querySelector('.town-chat').onclick=()=>open()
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
    if(/节日|今天|纪念|晚上|夜景/.test(text))return welcome()
    if(/星|灯塔|任务/.test(text))return '在街上点左上角的星星就能自动寻路。找齐五颗，灯塔就会亮起来。'
    if(/你好|嗨|早安|晚安|hello|^hi/i.test(text)) {
      if(solemn())return welcome()
      const n=progress(p)
      if(n===4)return `老朋友，${stories[p.species].gift}还在你手里吧？那天的事，我一直记得。`
      return `${night()?'晚上好':'你好'}，${n>=2?'朋友。还想和我聊聊上回的事吗？':p.greeting}`
    }
    if(/文章|读|书/.test(text))return '风铃图书馆在正北。点右上角「文章」也能直接读。'
    if(/真人|在线|联机/.test(text))return '这里是小镇居民和旅人的频道。想给博主写信的话，去红叶邮局吧。'
    if(/再见|拜拜/.test(text))return '下次路过，记得来找我。'
    if(/谢谢|感谢/.test(text))return '不客气，路上小心。'
    if(/去哪|带路|怎么走|地图/.test(text))return `打开小地图，选 ${p.site.name} 就能自动走过去。`
    return [p.greeting,`有空来${p.site.name}找我吧。`,solemn() ? welcome() : '走累了的话，来广场歇一歇吧。'][p.replies++%3]
  }
  for(const p of people) {p.replies=0;post(p.history,p,solemn() ? welcome() : p.greeting)}
  post(square,people[1],welcome())
  post(square,people[2],solemn() ? '图书馆留了一处安静的座位。' : '沿着广场往北走，图书馆就在路的尽头。')
  document.addEventListener('sprout:season',()=>{
    const text=welcome()
    if(square.at(-1)?.[1]!==text)post(square,people[1],text)
    if(view?.person && view.panel.isConnected)bondPanel(view.person,view.panel)
  })
  function open(person) {
    show(person ? `和${person.name}交谈` : '广场频道','chat')
    const history=person ? person.history : square,channel=person||publicChannel
    const log=element('div',null,'chat-log'),form=element('form',null,'chat-form'),input=element('input')
    log.setAttribute('role','log');log.setAttribute('aria-label',person ? `与${person.name}的对话` : '广场频道')
    input.maxLength=100;input.placeholder=person ? `对${person.name}说…` : '和大家聊聊…';input.autocomplete='off'
    input.setAttribute('aria-label',input.placeholder);input.enterKeyHint='send'
    form.append(input,element('button','发送'))
    form.onsubmit=e=>{
      e.preventDefault()
      const text=input.value.trim()
      if(!text || channel.busy)return
      input.value='';post(history,null,text)
      const p=person||people.find(p=>text.includes(p.name))||people[turn++%people.length]
      pauseReplies(channel,()=>post(history,p,answer(p,text)))
    }
    body.append(log,form)
    const panel=element('section',null,'bond-panel')
    view={history,log,person,panel,channel}
    if(person) {
      panel.setAttribute('aria-live','polite')
      const pick=button(`${person.name}的今日荐读`,()=>recommend(person),'reading-invite')
      pick.append(element('small','一起读到文末 ›'))
      body.append(pick,panel,button(`带我去${person.site.name}`,()=>go(person.site),'play-key'),button('广场频道',()=>open(),'sheet-back'))
      bondPanel(person,panel)
    } else {
      const roster=element('div',null,'chat-roster')
      for(const p of people) {
        const item=button(`${p.name} · ${p.kind}`,()=>visit(p))
        item.append(element('small',whereabouts(p)),element('small',status(p)),bondMeter(p))
        item.dataset.friend=p.species;roster.append(item)
      }
      body.append(element('small','点名字走近交谈'),roster,button('友人册 · 查看纪念品',()=>album(),'sheet-back'))
    }
    syncButtons();render()
  }
  const lines=['今天的信都送完了。我去白帆港看船。','我在花镜庭院拍到了一只小蝴蝶。','读完文章记得翻到末尾，那里可以盖章。','在冒险者协会可以查看收集进度。']
  let line=0
  function souvenirs() {
    return people.map(p=>{
      const {gift,chapters}=stories[p.species], n=progress(p)
      const inscription=n===chapters.length ? chapters[n-1][1+Number(p.path[n-1])][0] : ''
      return {species:p.species,from:p.name,gift,inscription,n,goal:chapters.length}
    })
  }
  // A visiting friend keeps their outdoor route, story and chat history. No duplicate actor.
  let guest,away,visits=0
  const visitKey=`sprout:${document.body.dataset.root}:visits`
  try {visits=Math.max(0,parseInt(localStorage.getItem(visitKey),10)||0)} catch (_) {}
  function welcomeGuest(spot) {
    const friends=people.filter(p=>progress(p)===4)
    if(!friends.length||!spot)return
    const turn=visits++
    try {localStorage.setItem(visitKey,String(visits))} catch (_) {}
    if(turn%2)return
    guest=friends[(turn/2)%friends.length]
    const {x,z,room,facing,gait}=guest
    away={x,z,room,facing,gait}
    Object.assign(guest,{...spot,room:'nest',gait:0,facing:0,visiting:true})
    guest.pin.querySelector('small').textContent='来做客'
    post(guest.history,guest,{
      fox:'我来串门啦！门口的小花园让我想起第一次送信的路。',
      rabbit:'窗边的光真好，可以让我给你的小屋拍张照片吗？',
      cat:'我来还书了。今天也一起挑本书读吧。',
      bear:'从你家的窗户望出去，正好能看到白帆港呢。'
    }[guest.species])
    return guest
  }
  function farewell() {
    if(!guest)return
    Object.assign(guest,away,{visiting:false})
    guest.pin.querySelector('small').textContent=guest.kind
    guest=null
  }
  return {open,album,souvenirs,welcomeGuest,farewell,get guest(){return guest},tick(dt){
    if(solemn() || (elapsed+=dt)<19)return
    elapsed=0
    post(square,people[line],lines[line]);line=(line+1)%people.length
  }}
}

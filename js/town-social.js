import {sites,edge} from './town-art.js'
import {exchanges} from './town-keepsakes.js'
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
      point(2.95,1.18,'画地图','cottage'),point(-1.82,-.78,'看地图','archives')],
    ['deer','鹿铃','居民',2,'我是园丁鹿铃。想知道花架上那串铃铛是谁挂的吗？',
      [point(10.75,1.34,'浇水'),point(5.45,3.3,'采花'),point(6.87,-4.52,'浇水')],
      point(1.36,2.85,'画花谱','cottage'),point(1.67,1.14,'挑缎带','tailor')],
    ['panda','糯米','居民',3,'炉火正旺！我是面包师糯米，想尝尝星星面包吗？',
      [point(-6.59,-1.64,'揉面'),point(-4.3,3.13,'送面包'),point(1.89,6.91,'买麦子')],
      point(-.24,.32,'揉面','cottage')],
    ['pup','浪花','居民',4,'我是浪花，掌舵的小狗。今天的风很适合出航。',
      [point(-1.86,11.75,'钓鱼'),point(5.24,7.57,'晒渔网'),point(-4.52,6.7,'收帆')],
      point(-2.14,-2.64,'打绳结','cottage'),point(1.36,3.41,'缝船帆','tailor')],
    ['owl','星墨','居民',5,'我是星墨，月见占星屋的守夜人。你见过白天的月亮吗？',
      [point(-8.49,8.49,'校星表'),point(-9.9,2.86,'看云'),point(-4.06,-5.12,'找羽毛')],
      point(1.6,-.41,'记星历','cottage'),point(-3.84,-2.46,'查星图','archives')]
  ].map(([species,name,kind,site,greeting,patrol,home,shelter=home],i)=>({
    species,name,kind,site:sites[site],greeting,patrol,home,shelter,index:i,stop:0,
    topic:'交谈',wait:0,facing:0,stride:i,gait:0,history:[],path:'',steps:[]
  }))
}

export function whereabouts(p) {
  if(p.visiting)return '我的小屋 · 做客'
  if(p.meeting)return `和${p.partner.name}${p.activity}`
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
// A short shared detour belongs to both walkers. Their individual goals stay intact.
const smallTalk={
  fox:['有你的信！','帮我捎句谢谢。'],rabbit:['一起拍张照？','等我理理头发！'],
  cat:['借你一本书。','下次一起读吧！'],bear:['去海边走走？','等潮水退了就去。'],
  deer:['花圃开花了！','闻到花香啦。'],panda:['尝尝新面包？','给我留一块！'],
  pup:['海风真舒服！','下回带我出海吧。'],owl:['今晚看星星？','屋顶见！']
}
function partWays(pair) {
  for(const p of pair.members) {
    p.meeting=p.partner=p.action=null;p.activity=p.saying='';p.breakTime=18+p.index
    if(pair.moved) {p.wait=0;plan(p)}
  }
}
function encounters(people,player,following,dt,mode,still) {
  const free=p=>!still&&p.goal&&!p.visiting&&p.mode===mode&&p.room===p.goal.room&&p!==following&&
    !(p.room===player.room&&dist(player,p)<2.3)&&!(p.cheer>0)
  for(const p of people) {
    if(p.breakTime>0)p.breakTime-=dt
    if(!p.meeting||p.meeting.members[0]!==p)continue
    const pair=p.meeting,q=p.partner
    if(!free(p)||!free(q)) {partWays(pair);continue}
    const t=pair.elapsed+=dt
    const walking=pair.stroll&&t>1.6&&t<4.6,chatAt=pair.stroll ? 4.6 : 1.6
    if(t>chatAt+5.8) {partWays(pair);continue}
    for(const [i,actor] of pair.members.entries()) {
      const other=actor.partner
      const angle=walking ? Math.atan2(pair.dx,pair.dz) : Math.atan2(other.x-actor.x,other.z-actor.z)
      actor.facing+=Math.atan2(Math.sin(angle-actor.facing),Math.cos(angle-actor.facing))*Math.min(1,dt*9)
      actor.gait+=(Number(walking)-actor.gait)*Math.min(1,dt*10)
      actor.action=walking ? 'walk' : t<chatAt ? 'wave' : 'sit'
      actor.activity=walking ? '散步' : t<chatAt ? '打招呼' : '闲聊'
      actor.saying=t<chatAt ? '' : (t-chatAt<2.9?0:1)===i ? smallTalk[p.species][i] : ''
      if(walking) {
        const k=(t-1.6)/3
        actor.x=pair.start[i].x+pair.dx*k;actor.z=pair.start[i].z+pair.dz*k
        actor.stride+=dt*4;pair.moved=true
      }
    }
  }
  for(const p of people) {
    if(p.meeting||p.breakTime>0||!free(p)||people.some(q=>q.room===p.room&&q.meeting))continue
    const q=people.find(q=>q.index>p.index&&!q.meeting&&!(q.breakTime>0)&&q.room===p.room&&free(q)&&dist(p,q)>1.38&&dist(p,q)<3.28)
    if(!q)continue
    p.breakTime=2
    if(pathTo(p,q,rooms[p.room]).length!==1)continue
    const pair={members:[p,q],elapsed:0,start:[{x:p.x,z:p.z},{x:q.x,z:q.z}]}
    // Parallel segments preserve separation. Never walk through a stall or off the island.
    if(!p.room)for(const sign of [1,-1]) {
      const k=sign*3/dist(p,q),dx=(p.z-q.z)*k,dz=(q.x-p.x)*k
      if(pair.members.every(a=>{
        const end={x:a.x+dx,z:a.z+dz}
        return Math.hypot(end.x,end.z)<edge-.7&&(player.room||dist(player,end)>2.5)&&pathTo(a,end).length===1
      })) {Object.assign(pair,{dx,dz,stroll:true});break}
    }
    p.meeting=q.meeting=pair;p.partner=q;q.partner=p
    p.activity=q.activity='打招呼'
  }
}
export function walkPeople(people,player,following,dt,mode,still=false) {
  encounters(people,player,following,dt,mode,still)
  for(const p of people) {
    if(p.meeting)continue
    if(p.cheer>0)p.cheer=Math.max(0,p.cheer-dt)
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
  },
  deer:{gift:'晨露盆栽',mark:'❀',chapters:[
    ['花圃边出现了一串小脚印。去看看吗？',['顺着脚印走','原来是只小刺猬，背上挂着一颗种子。'],['放一碟水','它喝完水，给我们留了一颗种子。']],
    ['这颗种子该住在哪里？',['树荫下','清晨的光会从树叶缝里漏进来。'],['小径边','这样每个路过的人都能见到它。']],
    ['小芽长出了第一对叶子，要挂个什么？',['一串铃铛','有风的时候，它就能跟朋友打招呼。'],['写张木牌','我会写上你的名字，你也是它的园丁。']],
    ['它结籽了！这盆小苗送给你，给它起个名字吧。',['风来时','好啊，风一吹就叫它的名字。'],['小朝露','记得清早和它打个招呼。']]
  ]},
  panda:{gift:'暖炉可可杯',mark:'☕',chapters:[
    ['我在做一种像云的面包，要加什么？',['蜂蜜','烤出来会像傍晚的云。'],['一撮盐','海边的云就是这个味道！']],
    ['面团发得比我想象中还大。',['分成小朵','正好，做一篮子给广场的孩子。'],['烤成一大片','我们来分一片能吃的天空。']],
    ['面包出炉了，配什么喝？',['热可可','在奶泡上画颗小星星吧。'],['红茶','我要拿出那套小茶杯。']],
    ['送你常来喝茶的杯子。杯底印什么？',['云朵出炉','喝完以后，就能看见那片云了。'],['趁热分享','下次来，我们还坐这张小桌。']]
  ]},
  pup:{gift:'白浪救生圈',mark:'⚓',chapters:[
    ['退潮了，码头边露出一只瓶子。',['捡起来','里面有张没有署名的航线图。'],['喊我来帮忙','我够到啦！里面居然有张地图。']],
    ['图上的岛是个圈。会是什么？',['一座环礁','你看，海鸥也往那边飞。'],['一只泳圈','哈哈，海图也可以是个谜语。']],
    ['我们找到一只挂在礁石上的旧救生圈！',['挂回港口','出海的人会看见它的。'],['修好带回来','补上这处破洞，又能用了。']],
    ['我给你编了个小救生圈，绳结下面绣什么？',['平安归港','只要灯还亮着，就能找到家。'],['乘风破浪','船头留给你，下回一起出海。']]
  ]},
  owl:{gift:'守夜木雕',mark:'☾',chapters:[
    ['我画了星图，却少了一颗最亮的星。',['望远镜借我','在屋檐旁边，是不是那一点光？'],['等云散开','你看，它从云后探出头了。']],
    ['那点光竟然在移动。',['是流星吗','慢吞吞的流星，真少见。'],['会是萤火虫吗','猜中了！它停在望远镜上了。']],
    ['要把这只小虫也画进星图吗？',['留个小点','星图的角落有了新居民。'],['画一对翅膀','现在整张星图都会飞了。']],
    ['这只木雕会替你守夜。给它一句暗号吧。',['星光未眠','听见这句话，它就睁开眼睛。'],['晚安小镇','它会替你把灯调暗一点。']]
  ]}
}
const levels=['初见','相识','朋友','默契','知己']

export function localChat({sky,body,show,button,element,people,go,visit,recommend,photo}) {
  const reading=window.sproutReading
  const handmade=['纸帆船','蜂蜜饼','刺绣手帕']
  // Favourites are derived from the existing gift history, including older saves.
  const favorites={
    fox:[2,'这针脚像极了老搭档的脚印。我想把它缝在邮袋上。'],
    rabbit:[0,'船停在倒影里，像泊在云上。这张照片，我想叫它《等风》。'],
    cat:[2,'爷爷总把书签藏在手帕里。等我写完第一页，念给你听。'],
    bear:[1,'第一回独自出海，我就揣着这样的饼干。连碎屑都舍不得丢。'],
    deer:[2,'是我小时候花圃里的花！下次开花，我给你留第一束。'],
    panda:[1,'小时候奶奶会在饼干背面压一颗小星星。你瞧，我的模具还在。'],
    pup:[0,'我学会掌舵之前，在洗脸盆里开了整整一夏天的纸船！'],
    owl:[0,'悄悄告诉你，我在星图上藏了一艘纸船，船头指着北极星。']
  }
  const responses={
    fox:['我会把船放进第一封海上来信里。','跑完最后一趟邮路正好吃它！','太好了，铜邮戳终于有了软布袋。'],
    rabbit:['它在水洼里的倒影真漂亮。','让我先给饼干拍一张肖像。','我会用它包好最珍贵的底片。'],
    cat:['我会让它停在书页的海洋上。','读到半夜的点心有了。','书脊落灰时就靠它啦。'],
    bear:['等涨潮，我领它去那座小岛。','下次探险我会带着它。','我想把它系在登山杖上。'],
    deer:['小池塘有了第一位船长。','花园里的小蜜蜂也会喜欢你。','绣的花比我种的还漂亮！'],
    panda:['它能装下几颗巧克力豆呢？','好香！可以教教我配方吗？','我要把热面包裹在里面。'],
    pup:['好船！明天跟我的船一起出港。','这就是水手最好的口粮。','我用它给小船做面新旗。'],
    owl:['你看，窗台上也能航行。','今晚观星时我慢慢吃。','它能包好我的小星盘。']
  }
  const letters={
    fox:'离开时我数了数，从你家到邮局只要一百二十七步。下回不等有信，我也会来。',
    rabbit:'光在你的窗台上停了好久。我留了一张空白底片，等下一次我们一起合影。',
    cat:'书页之间落了一丝花香。下次来，我想知道你刚读完的故事。',
    bear:'我在地图上画了一间有灯的小屋。以后不管走多远，总能找到回来的路。',
    deer:'窗边的阳光很适合养花。碰见第一场春雨，记得打开窗。',
    panda:'今天带来的面包少了一角，是路上忍不住尝的。下次给你烤一整盘！',
    pup:'你窗外那盏灯，和港口的灯塔一样温暖。等潮水退了，一起去捡贝壳吧。',
    owl:'刚出门，北边的天空就亮起了第一颗星。抬头看看，我们看的是同一片天。'
  }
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
  function sent(p,entries=reading.memories()) {
    return new Set(entries.filter(e=>e.kind==='give'&&e.species===p.species).map(e=>e.item))
  }
  function favoriteNote(p,given) {
    const [i,story]=favorites[p.species]
    return given.has(i) ? `♥ 最爱${handmade[i]} · ${story}` : `小提示：${p.name}最喜欢${handmade[i]}。`
  }
  function giftPanel(p) {
    const group=element('details',null,'gift-exchange'),head=element('summary'),note=element('small')
    const choices=element('div',null,'gift-options'),rewards=exchanges[p.species]
    note.setAttribute('role','status')
    const secret=element('div',null,'gift-secret')
    group.append(head,choices,secret,note)
    function update(message) {
      const given=sent(p)
      secret.textContent=favoriteNote(p,given)
      secret.classList.toggle('revealed',given.has(favorites[p.species][0]))
      head.textContent=`送一份手作礼物 · ${given.size} / ${handmade.length}`
      Array.from(choices.children).forEach((node,i)=>{
        node.disabled=given.has(i)
        node.textContent=given.has(i) ? `✓ ${handmade[i]}` : handmade[i]
      })
      note.textContent=message||'不用星砂。每种可送一次，送出第 1、3 份时会收到回礼。'
    }
    handmade.forEach((name,i)=>choices.append(button(name,()=>{
      const given=sent(p)
      if(!group.isConnected||given.has(i))return update()
      const reward=given.size===0 ? rewards[0] : given.size===2 ? rewards[1] : null
      const text=`送给${p.name}一份${name}`+(reward ? `，收到了「${reward[1]}」` : '')
      if(!reading.remember('give',text,{species:p.species,item:i}))temporary=true
      post(p.history,null,`送出 · ${name}`)
      post(p.history,p,responses[p.species][i]+(reward ? ` 给你「${reward[1]}」作为回礼！` : ''))
      const [favorite,story]=favorites[p.species]
      if(i===favorite) {
        p.cheer=2.6
        post(p.history,p,`♥ ${story}`)
      }
      update(text+(temporary ? '。进度暂时无法保存。' : '。'))
    })))
    update();return group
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
      const given=sent(p)
      card.append(element('small',`已送 ${given.size}/3 · `+exchanges[p.species].map(([,name],i)=>given.size>i*2?name:`送 ${1+i*2} 份解锁`).join(' / ')))
      card.append(element('div',favoriteNote(p,given),'gift-secret'))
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
      body.append(pick,giftPanel(person),panel,button(`和${person.name}合影`,()=>photo(person),'photo-invite'),button(`带我去${person.site.name}`,()=>go(person.site),'play-key'),button('广场频道',()=>open(),'sheet-back'))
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
  const lines=['今天的信都送完了。我去白帆港看船。','我在花镜庭院拍到了一只小蝴蝶。','读完文章记得翻到末尾，那里可以盖章。','在冒险者协会可以查看收集进度。','早上浇的花开了，要来看看吗？','面包出炉啦，新鲜的蜂蜜味！','白帆港的风向变了。','有人想一起去看星星吗？']
  let line=0
  function souvenirs() {
    const entries=reading.memories()
    return people.flatMap(p=>{
      const {gift,chapters}=stories[p.species], n=progress(p)
      const inscription=n===chapters.length ? chapters[n-1][1+Number(p.path[n-1])][0] : ''
      const given=sent(p,entries).size
      const replies=exchanges[p.species].map(([id,gift,text],i)=>{
        const goal=i*2+1
        return {id,from:p.name,gift,inscription:given>=goal ? text : '',n:given,goal,task:'送礼'}
      })
      return [{id:p.species,from:p.name,gift,inscription,n,goal:chapters.length,task:'好感度'},...replies]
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
    if(guest.meeting)partWays(guest.meeting)
    const {x,z,room,facing,gait}=guest
    away={x,z,room,facing,gait}
    Object.assign(guest,{...spot,room:'nest',gait:0,facing:0,visiting:true})
    guest.pin.querySelector('small').textContent='来做客'
    reading.remember('visit',`${guest.name}来到小屋做客。`,{species:guest.species})
    post(guest.history,guest,{
      fox:'我来串门啦！门口的小花园让我想起第一次送信的路。',
      rabbit:'窗边的光真好，可以让我给你的小屋拍张照片吗？',
      cat:'我来还书了。今天也一起挑本书读吧。',
      bear:'从你家的窗户望出去，正好能看到白帆港呢。',
      deer:'这扇窗前适合摆一瓶花。',panda:'我带了刚烤好的面包来串门。',
      pup:'从码头走过来，海风一直跟到你家门口。',owl:'你的屋子是看星星的好地方！'
    }[guest.species])
    return guest
  }
  function farewell() {
    if(!guest)return
    const {species,name}=guest
    if(!reading.memories().some(e=>e.kind==='letter'&&e.species===species)) {
      reading.remember('letter',letters[species],{species,from:name})
    }
    Object.assign(guest,away,{visiting:false})
    guest.pin.querySelector('small').textContent=guest.kind
    guest=null
  }
  return {open,album,souvenirs,welcomeGuest,farewell,get guest(){return guest},tick(dt){
    if(solemn())return
    for(const p of people)if(p.saying!==p.spoken) {
      p.spoken=p.saying
      if(p.saying)post(square,p,`对${p.partner.name}说：${p.saying}`)
    }
    if((elapsed+=dt)<19)return
    elapsed=0
    post(square,people[line],lines[line]);line=(line+1)%people.length
  }}
}

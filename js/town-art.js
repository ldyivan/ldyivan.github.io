// North is -Z. One plan drives the streets, map, camera, collision and destinations.
import { shapes } from './archipelago.js'
import { rooms, roomArt } from './town-rooms.js'

const {sin, cos, PI, hypot} = Math
const tau = 2*PI, step = PI/4
export const edge = 14.85
export const wardrobe = {
  hat:[['base','风铃尖帽',0],['sprout','新芽贝雷帽',1],['crown','蔷薇王冠',3],['skipper','白帆船长帽',2],['bunny','长耳软帽',3],['straw','向日葵草帽',2],['chef','云朵厨师帽',1],['silk','夜幕礼帽',4],['toadstool','蘑菇伞帽',2],['frost','绒球雪帽',3]],
  wings:[['base','白羽',0],['dawn','朝霞羽翼',2],['lagoon','琉璃蝶翼',5],['fern','薄荷叶翼',1],['bat','夜行蝠翼',3],['kite','纸鸢风翼',2],['crystal','霜晶羽翼',4],['koi','锦鲤流鳍',3],['brass','发条飞翼',4],['sakura','樱瓣蝶翼',3]],
  coat:[['base','邮差制服',0],['berry','莓果短裙',2],['moon','月光礼服',4],['mariner','海盐水手服',2],['apron','花房围裙',1],['mantle','枫林斗篷',3],['fleece','初雪绒袄',3],['parade','鼓手礼服',4],['rain','柠檬雨衣',2],['petal','铃兰花裙',4]]
}
export const sites = [
  ['archives','风铃图书馆','文章与归档',0x3372a8], ['categories','翡翠城堡','分类',0x209f94],
  ['photos','花镜庭院','相册',0xea897c], ['guild','冒险者协会','成就',0xb44550],
  ['friends','白帆港','友链',0x4287af], ['random','月见占星屋','随机阅读',0x665094],
  ['about','风车小屋','关于',0xc94c44], ['guestbook','红叶邮局','留言',0xd95641],
  ['tailor','星砂服装店','试穿与换装',0xd34c76,1.5], ['cottage','居民小屋','炉边闲谈',0x41876a,6.5],
  ['nest','我的小屋','藏书与布置',0x248789,3.5]
].map(([key,name,topic,color,spoke], i) => {
  const a = (spoke ?? i)*step, room=rooms[key], r=room ? 14.56 : 13.25
  return {key,name,topic,color,a,room,sideStreet:spoke!=null,x:r*sin(a),z:-r*cos(a)}
})
export const stars = [[.88,6.55],[7.7,0],[6.6,-6.6],[-3.6,-4.2],[-9.4,0]].map(([x,z])=>({x,z}))
const sideStreet=a=>sites.some(site=>site.sideStreet && site.a===a)
export const obstacles = []
for(let i=0;i<8;i++) {
  const a = (i+.5)*step
  for(const [r,size] of [[8.55,i===2 ? 1.84 : 1.02],[12.7,.81],[5.93,.43]]) {
    if(r===12.7 && sideStreet(a)) continue
    const type=r===5.93 ? 'lamp' : r===12.7 ? 'tree' : ['well','flowers','beacon','stall','bench','stall','flowers','bench'][i]
    obstacles.push({x:sin(a)*r,z:-cos(a)*r,r:type==='stall' ? 1.31 : size,type,a})
  }
}

// The raised bed sits beside the path, not across the entrance to the house.
const porch=sites.find(site=>site.key==='nest').a
const besidePath=r=>({x:r*sin(porch)-2.67*cos(porch),z:-r*cos(porch)-2.67*sin(porch)})
const bed={...besidePath(13.77),a:porch,r:1.22,type:'garden'}
obstacles.push(bed)
export const flowers=[
  {name:'落日金盏',color:0xffae37}, {name:'莓红雏菊',color:0xff6087}, {name:'蓝雪花',color:0x7e9bff}
]

// Props retain a point on the object for its marker and a clear spot for the visitor.
const discoveries={
  stall:['新刊摊','浏览新文',3.25],well:['许愿井','捞一篇未读',3.34],bench:['星标长椅','翻开收藏',1.66],
  shelf:['我的书架','翻阅藏书',4.28],cabinet:['展示柜','摆放纪念品',3.89],
  globe:['地球仪','按主题选读',2.64],tea:['茶桌','重读旧文',1.76],sewing:['线轴台','寻找宝箱',2.14]
}
export const props=[{...besidePath(11.95),object:bed,height:2.02,name:'我的花园',topic:'种花与成长',source:'garden',action:'garden'}]
function addProp(object,roomKey) {
  const info=discoveries[object.type]
  if(!info)return
  const [name,topic,height]=info
  const {x,z,a}=object
  const spot=roomKey==='nest' ? {x,z:z+object.d/2+.83} : roomKey ? {x:x+object.w/2+.74,z} : {x:6.64*sin(a)+.98*cos(a),z:-6.64*cos(a)+.98*sin(a)}
  props.push({...spot,object,roomKey,height,name,topic,source:object.type,action:object.type==='cabinet' ? 'display' : 'discover'})
}
for(const object of obstacles)addProp(object)
for(const [key,room] of Object.entries(rooms))for(const object of room.furniture)addProp(object,key)

const chalk=0xfff2d1, white=0xfffcf1, sand=0xe2b589, stone=0x9491a2, slate=0x435574
const wood=0x744148, oak=0xb96645, copper=0xe8884c, gold=0xffc450, glow=0xffdf81, ink=0x273451
const red=0xe95151, teal=0x158882, mint=0x64e6db, blue=0x3974ae, lilac=0xac94df
const green=0x7cc754, leaf=0x4aaf61, pine=0x1e7a68, pink=0xff91b0
const paving=1, water=2, foliage=3, light=4, cloud=5, peaks=6, sail=7, fabric=8, grass=9

export function townArt() {
  // Pack xyz + RGB and a material/bone byte. No meshes or texture atlases to download.
  let data = new ArrayBuffer(4608*1024), floats = new Float32Array(data), bytes = new Uint8Array(data)
  let count=0, material=0, cx=0, cy=0, cz=0, scale=1, s=0, c=1, seed=227
  const random=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
  const pick=xs=>xs[Math.floor(random()*xs.length)]
  const sections=[]
  function place(x=0,y=0,z=0,yaw=0,k=1) {
    cx=x; cy=y; cz=z; s=sin(yaw); c=cos(yaw); scale=k
  }
  function vertex(p,r,g,b) {
    const i=count++ * 4
    floats[i]=cx+(p[0]*c+p[2]*s)*scale
    floats[i+1]=cy+p[1]*scale
    floats[i+2]=cz+(-p[0]*s+p[2]*c)*scale
    const j=i*4+12
    bytes[j]=r; bytes[j+1]=g; bytes[j+2]=b; bytes[j+3]=material
  }
  function face(color,a,b,d,e) {
    if((count+6)*4>floats.length) {
      data=new ArrayBuffer(data.byteLength*2)
      const copy=new Uint8Array(data); copy.set(bytes); bytes=copy; floats=new Float32Array(data)
    }
    const x=b[0]-a[0], y=b[1]-a[1], z=b[2]-a[2], u=d[0]-a[0],v=d[1]-a[1],w=d[2]-a[2]
    const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u
    const sun=(-(nx*c+nz*s)*.54+ny-(nz*c-nx*s)*.32)/(hypot(nx,ny,nz)||1)
    let k=sun>.75 ? 1.06 : sun>.24 ? .99 : sun>-.09 ? .925 : sun>-.48 ? .823 : .705
    if(material===light || material===paving || material===grass || material===water) k=1
    if(material===cloud) k=.85+.15*Math.max(0,sun)
    if(material>=16 && color===0xffd1b3) k=.94
    const r=Math.min(255,(color>>16)*k+(1-k)*19)
    const g=Math.min(255,((color>>8)&255)*k+(1-k)*35)
    const t=Math.min(255,(color&255)*k+(1-k)*99)
    vertex(a,r,g,t); vertex(b,r,g,t); vertex(d,r,g,t)
    if(e) {vertex(a,r,g,t); vertex(d,r,g,t); vertex(e,r,g,t)}
  }
  const models=shapes(face)
  const {ball,loft,pillar,box,rod,jewel,courier,sails,tower}=models
  function section(first,x,z,r) {return {first,count:count-first,x,z,r}}
  function disc(color,x,y,z,rx,rz=rx,n=16) {
    for(let i=0;i<n;i++) {
      const a=i*tau/n,b=(i+1)*tau/n
      face(color,[x,y,z],[x+sin(a)*rx,y,z+cos(a)*rz],[x+sin(b)*rx,y,z+cos(b)*rz])
    }
  }
  function ring(color,r,width,y,n=96) {
    const p=(a,d)=>[sin(a)*d,y,cos(a)*d]
    for(let i=0;i<n;i++) {
      const a=tau*i/n,b=tau*(i+1)/n
      face(color,p(a,r),p(a,r+width),p(b,r+width),p(b,r))
    }
  }
  function needle(x,z,y,h,r,roof) {
    pillar(chalk,x,y,z,r,h,r*.93,12)
    pillar(sand,x,y,z,r*1.1,.35,r,12)
    for(let i=0;i<8;i++) {
      const a=tau*i/8
      const p=(v,u)=>[x+sin(a)*r*.95+cos(a)*u,y+h+v,z+cos(a)*r*.95-sin(a)*u]
      face(ink,p(-1.62,-.15),p(-1.62,.15),p(-.57,.15),p(-.57,-.15))
      material=light; face(glow,p(-1.5,-.084),p(-1.5,.084),p(-.8,.084),p(-.8,-.084)); material=0
    }
    pillar(wood,x,y+h-.35,z,r,.34,1.13*r)
    pillar(gold,x,y+h-.048,z,1.15*r,.088)
    loft(roof,[[x,y+h,z,1.32*r],[x,y+h+r*.53,z,.93*r],[x,y+h+r*1.71,z,.466*r],[x,y+h+r*3,z,0]],16)
    pillar(gold,x,y+h+1.64*r,z,.5*r,.12,.46*r)
    pillar(wood,x,y+h+2.85*r,z,.056,1.15,.023,6)
    ball(gold,x,y+h+2.96*r,z,.161,.226,.161,6)
    material=fabric
    const t=y+h+2.85*r+.91
    face(red,[x,t,z],[x,t-.48,z],[x+1.41,t-.291,z+.211]); material=0
  }
  function windowAt(x,y,z,wide=.5) {
    box(wood,x,y,z,wide*2+.21,1.763,.156)
    ball(wood,x,y+.83,z,wide+.1,.44,.079,8)
    material=light
    box(glow,x,y,z+.088,wide*2,1.519,.052)
    ball(glow,x,y+.691,z+.086,wide,.414,.028,8)
    material=0
    box(wood,x,y+.076,z+.142,.081,1.773,.069)
    box(wood,x,y+.186,z+.143,wide*2,.071,.068)
    box(oak,x,y-.889,z+.11,wide*2+.45,.156,.442)
    box(leaf,x,y-.717,z+.22,wide*2+.183,.243,.266)
    for(let j=-2;j<=2;j++) ball(j%2 ? red : white,x+j*wide*.41,y-.564+random()*.09,z+.28,.127,.114,.11,5)
  }
  function cottage(key,roof) {
    const big=key==='archives' || key==='categories'
    const height=big ? 5.95 : 4.35, top=height+2.97
    box(chalk,0,height/2,0,6.3,height,4.8)
    box(stone,0,.26,0,6.47,.52,4.89)
    for(const y of [3.06,height-.169]) box(wood,0,y,0,6.55,.242,5.06)
    for(const k of [-1,1]) {
      const apex=[0,top,2.94*k], eave=[3.72*k,height-.14,2.94*k]
      face(chalk,[-3.16,height-.19,k*2.4],[3.16,height-.19,k*2.4],[0,top,k*2.4])
      for(let i=0;i<8;i++) {
        const x=i*.465*k, y=top-i*.389
        face(roof, [x,y,-2.94*k],[x,y,2.94*k],[x+.466*k,y-.39,2.94*k],[x+.466*k,y-.39,-2.94*k])
        box(i===7 ? wood : roof,x+.45*k,y-.39,0,.145,.142,5.98)
      }
      rod(wood,apex,eave,.197,.178,6)
      rod(wood,[0,top,2.94*k],[-3.72*k,height-.14,2.94*k],.197,.178,6)
      rod(gold,[0,top+.046,3.066],[3.72*k,height-.071,3.066],.065,.052,5)
      box(wood,3.053*k,height/2,0,.26,height,4.953)
      for(const z of [-1.24,1.24]) {
        box(oak,k*3.191,1.728,z,.192,1.735,1.16)
        material=light; box(glow,k*3.291,1.728,z,.044,1.447,.98); material=0
        box(wood,k*3.335,1.728,z,.111,.122,.977)
      }
      box(wood,k*1.19,height/2,2.422,.166,height,.194)
      rod(wood,[k*3.1,height-.16,2.49],[k*1.29,height+1.364,2.49],.084,.084,5)
      windowAt(k*2.11,1.59,2.452)
      if(big) windowAt(k*2.11,4.321,2.452)
      box(slate,k*1.19,.521,2.59,.364,1.03,.46)
      pillar(gold,k*1.19,1.012,2.596,.213,.133,.196,8)
      // Striped fabric awnings and hanging pennants.
      if(!big) for(let j=0;j<6;j++) {
        const x=1.268+j*.294, color=j%2 ? chalk : roof
        face(color,[x*k,3.126,2.49],[(x+.294)*k,3.126,2.49],[(x+.294)*k,2.786,3.31],[x*k,2.786,3.31])
        box(color,(x+.147)*k,2.693,3.31,.295,.186,.051)
      }
      if(big) {
        needle(k*3.13,-.79,0,k===1 ? 7.66 : 6.68,1.18,roof)
        const x=k*3.041
        material=fabric
        face(roof,[x-.33,5.807,2.718],[x+.33,5.807,2.718],[x+.33,3.45,2.718],[x-.33,3.45,2.718]);face(roof,[x-.33,3.46,2.718],[x+.33,3.46,2.718],[x,2.985,2.718])
        jewel(x,4.6,2.768,.332,gold); material=0
      }
    }
    box(wood,0,(top+height)/2,2.413,.16,top-height,.16)
    box(copper,-1.93,top-1.33,-1.23,.74,2.561,.656); box(slate,-1.93,top-.02,-1.23,.88,.21,.789)
    box(wood,0,top,0,.318,.321,6.341)
    // Recessed round door with brass studs, coloured transom, clock and gable jewel.
    ball(wood,0,2.039,2.479,1.143,1.12,.234,14)
    box(wood,0,1.051,2.524,2.256,2.102,.32)
    material=light; ball(glow,0,2.058,2.624,.914,.922,.149,12); material=0
    if(rooms[key]) {
      // Open double doors: a lantern-lit threshold and two brass-inlaid runners.
      box(ink,0,1.21,2.762,1.98,2.42,.13)
      material=light;box(0xffd274,0,1.16,2.84,1.74,2.32,.053)
      box(0xffefbb,0,1.07,2.89,1.33,2.14,.052);material=0
      for(const k of [-1,1]) {
        const u=k*.97,v=k*1.38
        face(oak,[u,0,2.91],[v,0,3.67],[v,2.42,3.67],[u,2.42,2.91])
        for(const y of [.2,1.93,2.36])rod(wood,[u,y,2.91],[v,y,3.67],.058)
        rod(wood,[v,0,3.67],[v,2.43,3.67],.058);ball(gold,v,1.1,3.7,.093)
        rod(wood,[k*1.21,3.27,2.48],[k*1.21,3.27,3.41],.055)
        pillar(gold,k*1.21,2.9,3.39,.06,.42)
        material=light;ball(glow,k*1.21,2.66,3.39,.21,.32,.21,8);material=0
        jewel(k*1.21,2.32,3.39,.13,red)
      }
      material=paving
      box(gold,0,.047,4.04,2.19,.05,2.53);box(roof,0,.077,4.04,1.98,.019,2.52)
      for(const k of [-1,1]) face(white,[0,.09,4.23],[.52*k,.09,4.72],[0,.09,4.48])
      material=0
    } else {
      box(oak,0,1.12,2.735,1.847,2.084,.14)
      for(let j=-3;j<=3;j++) box(wood,j*.255,1.136,2.81,.033,2.059,.024)
      for(const y of [.42,1.893,2.188]) box(wood,0,y,2.81,1.849,.097,.064)
      for(const k of [-1,1]) {
        ball(gold,k*.167,1.132,2.944,.112,.119,.125,7)
        box(sand,0,k*.077+.104,3.02-k*.199,2.695,.146,.802)
      }
    }
    const y=height+.894
    ball(wood,0,y,2.493,.912,.916,.182,18);ball(gold,0,y,2.563,.817,.818,.161,18)
    ball(big ? chalk : roof,0,y,2.636,.715,.719,.143,18)
    if(key==='archives') {
      for(let i=0;i<12;i++) jewel(.58*sin(i*PI/6),y+.58*cos(i*PI/6),2.794,.072,wood)
      for(const [u,v] of [[.4,.29],[-.33,.157]]) rod(ink,[0,y,2.813],[u,y+v,2.813],.061,.022)
      needle(.49,-1.84,0,10.89,1.188,roof)
    } else if(key==='tailor') {
      // Brass coat hanger crest and a pair of dresses in the shop windows.
      for(const k of [-1,1]) {
        rod(white,[0,y+.12,2.814],[.55*k,y-.29,2.814],.044)
        const x=k*2.11
        loft(k>0 ? blue : pink,[[x,1.03,2.73,.45,.11],[x,1.64,2.73,.19,.11],[x,2,2.73,.32,.12],[x,2.14,2.73,.12,.11]],10,.13)
        jewel(x,1.67,2.868,.123)
      }
      rod(white,[-.55,y-.29,2.814],[.55,y-.29,2.814],.046)
      rod(white,[0,y+.13,2.814],[0,y+.41,2.814],.049);ball(gold,0,y+.42,2.83,.112)
    } else if(key==='nest') {
      // A sprouting star over the front door and flowering vines on both pillars.
      jewel(0,y-.14,2.837,.4,gold)
      for(const k of [-1,1]) {
        ball(mint,k*.22,y+.27,2.85,.23,.136,.07,7)
        rod(pine,[0,y,2.85],[k*.33,y+.32,2.85],.025)
        for(let j=0;j<11;j++) {
          const u=k*(2.97+.16*sin(1.2*j)),v=4.35-.34*j
          ball(j%2 ? leaf : pine,u,v,2.68,.23,.29,.21,6)
          if(j%2)ball(j%3 ? pink : white,u,v,2.865,.145,.147,.098,6)
        }
      }
    } else if(key==='cottage') {
      ball(chalk,0,y-.05,2.816,.36,.31,.067)
      for(let i=-1;i<=1;i++) ball(chalk,i*.348,y+.377-.12*Math.abs(i),2.816,.122,.167,.069)
      for(let j=0;j<16;j++) {
        const u=-2.83+.29*sin(j*.66),v=4.69-j*.244
        ball(j%2 ? leaf : green,u,v,2.77,.31,.245,.19,6)
        if(j%3===1)ball(white,u,v,2.95,.138,.142,.11,6)
      }
    } else if(key==='guestbook') {
      box(white,0,y,2.799,1.057,.67,.064)
      for(const k of [-1,1]) rod(red,[k*.526,y+.323,2.841],[0,y-.079,2.841],.037)
      box(wood,1.68,.625,3.551,.166,1.25,.166);box(red,1.68,1.367,3.551,.839,.683,.629)
      box(ink,1.68,1.47,3.881,.614,.098,.054);box(chalk,1.68,1.249,3.881,.337,.167,.059)
    } else jewel(0,y,2.839,.593,gold)
    if(key==='random') {
      ball(roof,0,top-.472,.11,1.682,1.852,1.674,16)
      for(let i=0;i<3;i++) pillar(gold,0,top-.176+i*.447,.11,1.68-i*.171,.092,1.672-i*.171,20)
      jewel(0,top+1.745,.11,.626)
      rod(slate,[-.6,top,.61],[2.417,top+1.562,1.393],.275,.512,12)
      rod(gold,[2.317,top+1.51,1.37],[2.532,top+1.62,1.425],.563,.563,12)
    }
  }

  function tree(h,blossom) {
    pillar(wood,0,0,0,.276,h*.67,.142,7)
    for(let j=0;j<8;j++) {
      const a=j*2.4, x=sin(a)*h*.223, z=cos(a)*h*.223, y=h*(.59+j*.048)
      rod(wood,[0,h*.416,0],[x,y,z],.134,.065,5)
      material=foliage
      ball(blossom ? 0xd56291 : pine,x,y,z,h*.274,h*.159,h*.24,7)
      for(let k=0;k<4;k++) {
        const tint=blossom ? pick([0xffabbe,0xffc5ca,pink,0xffdfd0]) : pick([green,leaf,0xabc951,0x80d774])
        ball(tint,x+sin(k*1.57)*h*.131,y+h*(.087+random()*.065),z+cos(k*1.57)*h*.127,h*.164,h*.139,h*.162,6)
      }
      material=0
    }
  }
  function photoGarden() {
    for(const k of [-1,1]) {
      box(sand,k*2,1.438,1, .542,2.876,.652)
      box(chalk,k*2,2.93,1,.831,.29,.826)
      for(let j=0;j<10;j++) {
        const a=j*.15, x=k*2*cos(a), y=3+2*sin(a)
        rod(chalk,[x,y,1],[k*2*cos(a+.16),3+2*sin(a+.16),1],.281,.281,6)
        ball(pine,x,y+.251,1,.576,.483,.479,6)
        for(let m=0;m<3;m++) ball(pick([pink,white,lilac]),x+random()*.483-.241,y+random()*.53,1.466,.176,.178,.172,5)
      }
    }
    pillar(white,0,0,0,1.834,.562,1.988,20)
    material=water; disc(0x60d4ed,0,.58,0,1.847,1.847,20);material=0
    pillar(sand,0,.58,0,.448,1.16,.168); pillar(chalk,0,1.65,0,.282,.32,1.15)
    jewel(0,2.565,0,.763,mint)
    place(19.916,0,.1,-PI/2); tree(7.85,true)
  }
  function pier() {
    for(let i=0;i<19;i++) box(i%2 ? oak : 0xbc8058,0,.044,3.34-.36*i,5.82,.164,.341)
    for(const k of [-1,1]) for(let j=0;j<5;j++) {
      const z=j*1.66-3.32
      pillar(wood,k*2.7,-1.52,z,.18,2.68,.151,7)
      pillar(gold,k*2.7,.919,z,.176,.097,.174,7)
      if(j<4) rod(sand,[k*2.7,.814,z],[k*2.7,.814,z+1.66],.066)
    }
    loft(wood,[[0,-1.3,-4.49,2.131,.57],[0,.54,-4.49,5.31,1.804]],10)
    pillar(oak,0,0,-4.62,.141,8.72,.098)
    for(const k of [-1,1]) {
      const p=[k*.15,7.8,-4.5],q=[k*4.53,1.026,-4.49],d=[.15*k,1.058,-4.413]
      face(white,d,q,p); face(k>0 ? teal : red,q,[k*4.936,1.087,-4.503],p)
    }
    material=fabric;face(red,[0,7.94,-4.55],[0,8.87,-4.55],[2.86,8.45,-4.55]);material=0
  }
  function market(tint) {
    box(wood,0,.54,0,2.36,1,.96);box(oak,0,1.06,0,2.56,.11,1.18)
    for(const k of [-1,1]) {
      pillar(wood,k*1.13,0,0,.073,2.72,.069,6)
      for(let j=-1;j<=1;j++) box(copper,k*.59,.56+j*.284,0,1.11,.245,1.03)
      for(const j of [-1,1]) rod(wood,[k*1.03,.13,j*.54],[0,.94,j*.54],.048,.048,5)
      for(let j=0;j<8;j++) {
        const x=j*.354-1.416,color=j%2 ? chalk : tint
        face(color,[x,2.92,0],[x+.356,2.92,0],[x+.356,2.39,k*.95],[x,2.39,k*.95])
        ball(color,x+.178,2.37,k*.95,.182,.209,.072,6)
      }
    }
    for(let i=-1;i<=1;i++) {
      const x=i*.79
      if(!i) {
        // A little open journal on a sloping stand, between the fruit trays.
        box(wood,0,1.37,-.16,.73,.54,.19)
        for(const k of [-1,1]) {
          face(chalk,[0,1.21,.32],[k*.41,1.28,.32],[k*.41,1.78,-.14],[0,1.7,-.14])
          for(let j=0;j<4;j++)rod(oak,[k*.08,1.34+j*.09,.223-j*.083],[k*.34,1.39+j*.09,.223-j*.083],.014,.014,4)
        }
        jewel(0,1.89,-.104,.168,gold)
        continue
      }
      box(sand,x,1.174,0,.756,.165,.88)
      for(let j=0;j<7;j++) {
        const u=x+.219*sin(j*1.047),v=.238*cos(j*1.047)
        ball([red,gold,green][i+1],u,j===6 ? 1.51 : 1.316,v,.148,.147,.15,6)
        if(j===6)ball(leaf,u+.06,1.66,v,.106,.055,.068,5)
      }
    }
  }
  function well() {
    for(const k of [-1,1]) {
      pillar(wood,k*.846,0,0,.101,2.41,.088,7)
      face(teal,[-1.19,2.97,0],[1.19,2.97,0],[1.19,2.28,k*1.09],[-1.19,2.28,k*1.09])
      rod(gold,[-1.19,2.28,k*1.09],[1.19,2.28,k*1.09],.066)
    }
    rod(oak,[-1.07,1.92,0],[1.07,1.92,0],.106);pillar(sand,.12,.74,0,.034,1.15)
    pillar(stone,0,0,0,1,.72,.96);pillar(chalk,0,.72,0,1.09,.129)
    material=water;disc(mint,0,.856,0,.88);material=0
    pillar(wood,.12,.95,0,.159,.34,.216);pillar(gold,.12,1.22,0,.228,.046)
  }
  function bench() {
    for(const k of [-1,1]) {
      box(slate,k*.813,.58,-.311,.127,1.156,.13);box(slate,k*.813,.27,.287,.127,.55,.13)
      box(oak,0,.552,k*.176,2.22,.105,.327);box(oak,0,.942+k*.134,-.319,2.22,.212,.1)
      ball(gold,k*.813,1.21,-.311,.092)
    }
  }
  // Sea, distant mountain ridges, high clouds and the outer ring of rooftops.
  material=water; disc(0x48bdd5,0,-.86,0,95,95,64);material=0
  pillar(0xb7877d,0,-1.2,0,21.8,1.171,22.34,64)
  for(let i=0;i<36;i++) {
    const a=i*tau/36, r=55+random()*19, h=6+random()*17
    place(sin(a)*r,0,cos(a)*r,a)
    material=peaks
    pillar(pick([0x4f94b7,0x64b2c9,0x72a9cc]),0,-1,0,17,h,0,7)
    if(h>14) pillar(0xbcf1ff,0,h*.719-1,0,4.837,h*.281,0,7)
    if(i%3===1) {
      material=cloud
      for(let j=0;j<8;j++) ball(white,(j-4)*3,16+random()*4+4*sin(j*.46),0,6,2+random()*3.2,4,7)
    }
    material=0
    if(i%9===0 || i%9===1) continue
    place(sin(a)*29,0,cos(a)*29,a)
    const size=3+random()*8
    if(i%3===0) needle(0,0,0,size,1.72,i%2 ? blue : red)
    else for(let j=0;j<3;j++) pillar([pine,leaf,green][j],0,size*(.16+j*.226),0,size*(.372-j*.069),size*.531,.014,7)
  }
  place()
  // Pale cobbles cut through eight wedges of meadow, with an inlaid compass in the square.
  material=paving;disc(0x92ce67,0,0,0,22.34,22.34,64)
  ring(0xd8c49b,10.45,1.91,.012);ring(0xffedbc,10.38,.135,.016);ring(0xffedbc,12.29,.135,.016)
  for(const {a,sideStreet} of sites) {
    place(0,0,0,-a)
    if(sideStreet) {
      for(const [w,y,tint] of [[1.54,.02,0xffedbc],[1.39,.026,0xdbb894]])
        face(tint,[-w,y,-15.5],[w,y,-15.5],[w,y,-11.38],[-w,y,-11.38])
      continue
    }
    for(const [w,y,tint] of [[1.84,.021,0xcfae87],[1.72,.024,0xffedc1],[1.514,.027,0xead5b1]]) {
      face(tint,[-w,y,-15.5],[w,y,-15.5],[w,y,-3.82],[-w,y,-3.82])
    }
  }
  place();disc(0xe9d3ac,0,.038,0,4.8,4.8,72)
  for(const [r,w,tint] of [[4.64,.16,0xfef7d7],[4.44,.19,0x568e91],[3.08,.062,0xb88359],[2.85,.203,0xfff5cd],[.78,.18,0x238b8a]]) ring(tint,r,w,.044)
  for(let i=0;i<16;i++) {
    place(0,0,0,i*step/2)
    const tip=[0,.052,i%2 ? 2.49 : 4.37]
    face(i%2 ? sand : teal,[0,.052,.59],[.418,.052,1.191],tip)
    face(i%2 ? chalk : 0x85cfbc,[-.418,.052,1.191],[0,.052,.59],tip)
  }
  place(); material=grass
  for(let j=0;j<4600;j++) {
    const a=random()*tau, r=4.83+random()*11.48
    if((r>10.32 && r<12.46) || Math.abs(sin(a-Math.round(a/step)*step))*r<1.84) continue
    if(r>12.4 && sites.some(site=>site.sideStreet && cos(a+site.a)<-.99))continue
    const x=r*sin(a),z=r*cos(a),h=.098+random()*.299
    for(let k=-1;k<=1;k++) face(pick([0xafd961,green,0xd2ee78,leaf]),[x-.052,.012,z],[x+.054,.012,z+.049],[x+k*.202,h*(1-.32*Math.abs(k)),z+.096])
    if(j%6===0) ball(pick([white,gold,pink,lilac]),x,h,z,.108,.093,.11,4)
  }
  material=0
  const base=section(0)
  const mood=globalThis.document?.documentElement?.dataset.mood
  const pennants=({memorial:[slate,white,stone,chalk],quiet:[slate,chalk,stone,white],festive:[red,gold,red,glow],
    spring:[leaf,pink,white,mint],summer:[blue,mint,white,teal],autumn:[copper,red,glow,gold],winter:[blue,white,lilac,mint]})[mood]||[red,glow,teal,white]
  sites.forEach(({a,key,color,sideStreet:side},i)=>{
    const r=side ? 17.19 : 17.67,first=count,x=sin(a)*r,z=-cos(a)*r
    place(x,0,z,-a,side ? .82 : 1)
    if(key==='photos') photoGarden()
    else if(key==='friends') pier()
    else if(key==='about') {
      place(x,0,z,-a,2.23); tower(false); material=sail; sails();material=0
    } else cottage(key,color)
    sections.push(section(first,x,z,5.55))
    if(side) return
    const flags=count
    // Silk pennants sag between the trees above each approach.
    place(x,0,z,-a)
    for(let j=0;j<14;j++) {
      const u=j*.88-6.16, p=t=>[t,4.84+.036*t*t,3.68]
      rod(wood,p(u),p(u+.88),.024,.024,4)
      material=fabric;face(pennants[j%4],p(u+.06),p(u+.818),[u+.43,p(u+.43)[1]-.825,3.651]); material=0
    }
    sections.push(section(flags,x,z,7))
    const t=(i+.5)*step, start=count
    if(sideStreet(t)) return
    place(17*sin(t),0,-17*cos(t),-t)
    tree(6.86+random()*2,i%3!==1)
    sections.push(section(start,17*sin(t),-17*cos(t),4))
  })
  for(const {x,z,r,type,a} of obstacles) {
    const first=count
    place(x,0,z,-a)
    if(type==='garden') {
      box(wood,0,.23,0,2.43,.43,1.04);box(0x674048,0,.48,0,2.28,.09,.95)
      for(const k of [-1,1]) {
        box(copper,k*1.19,.49,0,.09,.14,1.17)
        box(copper,0,.49,k*.53,2.45,.14,.1)
        for(const j of [-1,1]) {
          pillar(wood,1.18*k,0,j*.52,.1,.67,.1,6);ball(gold,1.18*k,.68,j*.52,.098)
        }
      }
      for(let j=-3;j<=3;j++)box(oak,j*.34,.23,.53,.315,.4,.05)
      for(let i=-1;i<=1;i++)jewel(i*.78,.24,.58,.132,flowers[i+1].color)
    } else if(type==='well')well()
    else if(type==='stall')market(x>0 ? red : teal)
    else if(type==='bench')bench()
    else if(type==='lamp') {
      pillar(slate,0,0,0,.327,.342,.23,8);pillar(wood,0,.312,0,.148,2.31,.086,7)
      pillar(gold,0,2.5,0,.182,.218,.429,6);material=light;pillar(glow,0,2.69,0,.391,.787,.447,6);material=0
      pillar(slate,0,3.452,0,.637,.593,.08,6);jewel(0,4.054,0,.2)
    } else if(type==='beacon') {
      place(x,0,z,-2.5*step,1.31); tower(true)
    } else {
      pillar(sand,0,0,0,r+.112,.361,r+.062,12); pillar(chalk,0,.326,0,r+.119,.124,r+.092,12)
      if(type==='tree') tree(4.61+random()*1.2,x>0)
      for(let j=0;j<10;j++) {
        const a=tau*j/10, u=sin(a)*r*.77,v=cos(a)*r*.77
        ball(j%2 ? pine : leaf,u,.59,v,.414,.363,.379,6)
        for(let k=0;k<3;k++) ball(pick([pink,gold,white,red]),u+random()*.4-.21,.915+random()*.097,v,.124,.132,.121,4)
      }
    }
    const part=section(first,x,z,type==='tree' ? 2.77 : r+.241)
    if(type==='garden')part.garden=true
    sections.push(part)
  }
  place()
  const worldCount=count,interiors={}
  function range(build) {
    const start=count
    build()
    return section(start)
  }
  // Sprout, bud and bloom are small independent ranges; the sun bake covers the bed alone.
  place(bed.x,0,bed.z,-bed.a)
  const garden=flowers.map(({color},i)=>[1,2,3].map(stage=>range(()=>{
    const x=(i-1)*.775,h=.58+stage*.23+(i===1 ? .13 : 0)
    material=foliage
    rod(pine,[x,.49,0],[x,h,0],.038,.026)
    for(const k of [-1,1]) {
      const y=.63+.04*k
      loft(k===1?green:leaf,[[x,y,0,0],[x+k*.14,y+.09,.03,.14,.125],[x+k*.31,y+.19,.04,0]],7)
    }
    if(stage===2)ball(color,x,h,0,.13,.195,.13,8)
    if(stage===3) {
      for(let j=0;j<6;j++) {
        const a=j*PI/3
        ball(j%2 ? color : chalk,x+.207*sin(a),h+.185*cos(a),-.05*cos(a),.142,.136,.11,7)
      }
      ball(gold,x,h,.121,.14,.14,.099,9)
    }
    material=0
  })))
  place()
  for(const key of Object.keys(rooms)) {
    interiors[key]=roomArt(key,{models,face,place,disc,range,flowers,paint:id=>{material=id}})
  }
  let first=count
  const rig=id=>{material=16+id}
  courier(rig,false)
  const hero=section(first)
  const wear={}
  for(const [slot,items] of Object.entries(wardrobe)) {
    wear[slot]={}
    for(const [id] of items) {
      first=count
      models[slot](rig,id)
      wear[slot][id]=section(first)
    }
  }
  // Pocket-sized companions share the courier's hip and shoulder pivots.
  const companions={}
  for(const [species,fur,coat,trim] of [
    ['fox',0xed8944,red,chalk],['rabbit',white,blue,pink],
    ['cat',slate,teal,chalk],['bear',oak,0x7254a9,gold],
    ['deer',0xce8053,leaf,0xffcea1],['panda',chalk,0xe4693e,white],
    ['pup',0xffc470,blue,white],['owl',0x8469a0,0x333770,gold]
  ]) {
    first=count
    for(const k of [-1,1]) {
      material=k<0 ? 17 : 18
      rod(ink,[k*.22,-.94,0],[k*.24,-2.12,0],.163,.13)
      ball(wood,k*.24,-2.14,.058,.184,.167,.252)
      material=k<0 ? 19 : 20
      rod(coat,[k*.26,-.38,0],[k*.78,-.66,.13],.168,.21)
      ball(fur,k*.836,-.69,.16,.164)
      material=16
      const long=species==='rabbit', round=species==='bear'
      if(long||round) {
        const h=long ? .683 : .315, y=long ? 1.13 : .866
        ball(fur,k*.508,y,0,.28,h,.202)
        ball(trim,k*.508,y,.109,.192,h*.79,.122)
      } else {
        loft(fur,[[k*.5,.53,0,.368],[k*.746,1.338,-.04,0]],8)
        face(trim,[k*.311,.693,.25],[k*.766,.721,.185],[k*.721,1.16,.067])
      }
    }
    loft(coat,[[0,-1.46,0,.63,.53],[0,-.69,0,.419],[0,-.29,0,.33]],14,.089)
    pillar(gold,0,-1.473,0,.677,.066,.647)
    pillar(trim,0,-.513,0,.521,.192,.55)
    jewel(0,-.576,.533,.151)
    ball(fur,0,.216,0,.869,.754,.71,16)
    ball(chalk,0,-.067,.587,.478,.252,.172,12)
    ball(ink,0,.016,.746,.099,.062,.067)
    for(const k of [-1,1]) {
      if(species==='panda')ball(ink,k*.354,.253,.606,.233,.233,.12)
      if(species==='owl') {
        ball(gold,k*.343,.243,.632,.305,.299,.11)
        ball(chalk,k*.343,.243,.661,.26,.26,.106)
      }
      const z=species==='owl' ? .777 : species==='panda' ? .742 : .651
      ball(ink,k*.324,.247,z,.095,.139,.056)
      ball(white,k*.324-.021,.294,z+.054,.031)
      ball(pink,k*.53,.081,.551,.107,.054,.04)
    }
    if(species==='owl')jewel(0,.047,.79,.184,gold)
    if(species==='panda') {
      pillar(chalk,0,.79,0,.47,.24,.42)
      for(let i=0;i<5;i++)ball(chalk,.31*sin(i*tau/5),1.18,.31*cos(i*tau/5),.28)
      box(chalk,0,-.947,.49,.716,.757,.164)
    }
    if(species==='pup') {pillar(blue,0,.829,0,.578,.28,.66);pillar(chalk,0,.79,0,.674,.12);jewel(0,.976,.655,.142)}
    box(wood,0,-.904,-.49,.669,.579,.32)
    box(trim,0,-.763,-.666,.695,.245,.079)
    jewel(0,-.886,-.727,.102)
    companions[species]=section(first)
  }
  first=count; material=light
  for(let j=0;j<4;j++) {
    const a=PI*j/2
    const p=(x,y,z)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z]
    face(0xffad26,p(.47,0,0),p(.111,.111,0),[0,0,.17])
    face(0xffec82,p(.47,0,0),p(.111,-.111,0),[0,0,.17])
    face(white,p(.275,0,.09),p(.053,.06,.126),[0,0,.181])
    face(white,p(.275,0,.09),p(.053,-.06,.126),[0,0,.181])
  }
  const star=section(first)
  return {buffer:bytes.subarray(0,count*16),base,sections,worldCount,interiors,hero,wear,companions,star,garden}
}

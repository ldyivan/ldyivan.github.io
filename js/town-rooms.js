import { exchanges, keepsake } from './town-keepsakes.js'

// A room is a walkable cutaway. Furniture footprints also drive collision, routes and the inset map.
export const halfWidth=6, halfDepth=5.4
export const exit={x:0,z:5,name:'门口',topic:'回到街道',action:'exit'}
const item=(type,x,z,w,d,yaw=0)=>({type,x,z,w,d,yaw})
export const rooms={
  archives:{
    accent:0x27758c, wall:0x93c9c7,
    focus:{x:0,z:-2.43,name:'风铃书桌',topic:'翻阅文章',action:'read'},
    furniture:[item('desk',0,-3.6,3,1.18),item('books',-3.75,-4.84,3.44,.86),item('books',3.75,-4.84,3.44,.86),
      item('books',-5.46,-1.64,.86,3.44,Math.PI/2),item('books',5.46,-1.64,.86,3.44,-Math.PI/2),
      item('globe',-3.62,1.87,1.56,1.56),item('reading',3.62,2,2.52,1.14)]
  },
  tailor:{
    accent:0xbc4869, wall:0xffd1bd,
    focus:{x:0,z:-2.65,name:'试衣镜',topic:'试穿与换装',action:'shop'},
    furniture:[item('mirror',0,-4.34,3.11,1.06),item('rack',-3.87,-4.31,3.2,1.05),item('rack',3.87,-4.31,3.2,1.05),
      item('dress',-3.1,-.62,1.34,1.34),item('dress',3.1,-.62,1.34,1.34),
      item('sewing',-3.93,2.62,2.56,1.12),item('rolls',4.42,2.55,1.49,1.19)]
  },
  cottage:{
    accent:0xae5239, wall:0xffdf9c,
    focus:{x:0,z:-2.04,name:'壁炉',topic:'炉边闲谈',action:'talk'},
    furniture:[item('hearth',0,-4.69,3.45,1.34),item('books',-3.87,-4.84,3.44,.86),
      item('bed',4.16,-2.6,2.32,3.78),item('tea',-3.31,.29,2.32,1.34),item('seat',-3.31,1.67,2.45,.6),
      item('fern',4.53,2.58,1.08,1.08),item('fern',-4.89,3.78,1.08,1.08)]
  },
  nest:{
    accent:0x227579, wall:0xffe4b1,
    focus:{x:0,z:-2.14,name:'木匠桌',topic:'布置小屋',action:'decorate'},
    furniture:[item('desk',0,-3.54,2.93,1.21),item('shelf',-3.82,-4.8,3.44,.86),
      item('cabinet',3.82,-4.68,3.37,1.1),item('fern',-4.97,4.53,1.02,1.02),item('fern',4.97,4.53,1.02,1.02)]
  }
}

// Initial positions for new purchases. Rotations swap the shared map and collision footprint.
export const furnishings=[
  {...item('starlamp',-4.62,-1.86,1.19,1.19),name:'星穗落地灯',area:'书架旁',price:1},
  {...item('sofa',4.24,-1.61,2.69,1.45),name:'云朵沙发',area:'展示柜前',price:2},
  {...item('blossom',-4.11,1.56,1.44,1.44),name:'春樱盆栽',area:'左窗下',price:2},
  {...item('scope',4.06,1.68,1.88,1.62),name:'黄铜望远镜',area:'右窗下',price:3},
  {...item('bed',-4.42,.02,2.36,3.81),name:'松林软床',area:'绣金双枕',price:3},
  {...item('tea',2.04,.02,2.28,1.24),name:'午茶餐桌',area:'双人茶具',price:2},
  {...item('books',-3.44,3.13,3.58,.97),name:'胡桃书柜',area:'彩色精装本',price:3},
  {...item('aquarium',2.17,3.3,2.02,1.02),name:'珊瑚鱼缸',area:'金鱼与海草',price:2},
  {...item('hearth',3.53,-1.72,3.58,1.42),name:'暖冬壁炉',area:'壁灯与山景画',price:4}
]

const {sin,cos,PI}=Math
const ink=0x3c2b41,wood=0x75404a,oak=0xb96949,honey=0xdf9454,gold=0xffc765,ivory=0xffefcb
const glass=0x8ce1e9,mint=0x73ead0,green=0x2d8a75,blue=0x3a5897,berry=0xd24b67
const dyes=[berry,blue,green,0xff9262,0x8b63ae,0x4caec4,0xf5cb76]

export function roomArt(key,{models,face,place,disc,range,paint,flowers}) {
  const {box,ball,pillar,rod,loft,jewel}=models
  const {accent,wall,furniture}=rooms[key]
  const shop=key==='tailor',home=key==='cottage'
  const W=halfWidth,D=halfDepth
  const sides=[-1,1]
  // Piped cushions and quilted bedding have broad flat tops and soft corners.
  function cushion(tint,x,y,z,w,h,d) {
    for(const [c,from,to] of [[tint,-1,1],[ivory,-.08,.05]]) {
      const point=(i,t)=>{
        const a=PI*i/10,r=Math.sqrt(Math.max(.0001,1-t**4))*(c===ivory?1.012:1)
        const edge=f=>Math.sign(f)*Math.sqrt(Math.abs(f))*r*.5
        return [x+edge(sin(a))*w,y+h*.5*t,z+edge(cos(a))*d]
      }
      const layers=c===ivory?[from,to]:[from,-.9,-.59,0,.59,.9,to]
      for(let i=0;i<20;i++)for(let j=1;j<layers.length;j++) {
        const a=layers[j-1],b=layers[j]
        face(c,point(i,a),point(i+1,a),point(i+1,b),point(i,b))
      }
    }
  }
  function blossom(x,y,z,r,tint) {
    for(let i=0;i<5;i++) {
      const a=i*PI*.4,u=sin(a),v=cos(a)
      const p=(d,b,h)=>[x+(d*u+b*v)*r,y+(d*v-b*u)*r,z+h*r]
      face(tint,[x,y,z],p(.63,-.4,.22),p(1,0,.03),p(.63,.4,.22))
    }
    jewel(x,y,z+.031,r*.32,gold)
  }
  function pane(x,y,z,w,h) {
    box(wood,x,y,z,w+.24,h+.2,.16)
    paint(4);box(glass,x,y,z+.09,w,h,.05);paint(0)
    for(const i of [-1,0,1]) box(ivory,x+i*w*.31,y,z+.14,.052,h,.054)
    for(const i of sides) box(ivory,x,y+i*h*.195,z+.14,w,.06,.055)
    box(honey,x,y-h/2-.06,z+.15,w+.46,.13,.38)
    for(const k of sides) {
      const u=x+k*w/2
      if(key==='nest')paint(12)
      loft(accent,[[u,y-h/2,z+.22,.42,.17],[u,y-.36,z+.22,.17,.14],[u,y+h/2+.17,z+.22,.52,.22]],10,.18)
      paint(0)
      pillar(gold,u,y-.47,z+.22,.21,.14,.21,12)
      rod(gold,[u,y-.39,z+.367],[u-.158*k,y-.796,z+.412],.024)
      jewel(u-.16*k,y-.819,z+.419,.129,gold)
      rod(ivory,[u,y+h*.445,z+.439],[x,y+h*.329,z+.399],.029)
      for(let j=0;j<4;j++)ball(gold,u-k*j*w/8,y+h*(.446-j*.029),z+.439,.046)
    }
    rod(gold,[x-w*.72,y+h/2+.16,z+.22],[x+w*.72,y+h/2+.16,z+.22],.073)
  }
  function lamp(x,y,z) {
    pillar(wood,x,y-.45,z,.26,.13,.16,8)
    paint(4);pillar(0xffde7c,x,y-.32,z,.17,.59,.24,8);paint(0)
    pillar(gold,x,y+.27,z,.28,.19,.08,8);jewel(x,y+.5,z,.12,gold)
    for(const k of sides) box(wood,x+k*.17,y,z+.105,.033,.61,.052)
  }
  function wallPanel(i,span) {
    if(key==='nest')paint(11)
    box(wall,0,3.21,-.1,span*2+.2,6.42,.2)
    paint(0)
    box(wood,0,6.19,.065,span*2,.37,.2)
    box(honey,0,5.98,.082,span*2,.064,.22)
    for(let j=-4;j<=4;j++)jewel(span*j/5,5.74,.046,j%2 ? .083 : .166,gold)
    box(oak,0,.67,.02,span*2,1.34,.08)
    for(let j=-4;j<=4;j++) box(wood,j*span/4.5,.64,.087,.1,1.26,.12)
    for(const y of [.12,1.33,5.41]) box(wood,0,y,.092,span*2,.21,.24)
    box(gold,0,1.44,.146,span*2,.042,.18)
    for(const k of sides) {
      box(wood,k*(span-.14),2.72,.13,.27,5.49,.27)
      rod(oak,[k*(span-.14),4.1,.21],[k*(span-1.56),5.39,.21],.119,.119,6)
    }
    if(i===0) {
      if(!home && !shop) {
        // A sunburst of stained glass above the open book.
        for(const [r,tint,z] of [[1.72,wood,.1],[1.59,gold,.16],[1.46,glass,.22]]) {
          paint(tint===glass ? 4 : 0);ball(tint,0,3.45,z,r,r,.076,24)
        }
        paint(0)
        for(let j=0;j<12;j++) {
          const a=j*PI/6,x=sin(a),y=cos(a)
          rod(wood,[x*.36,3.45+y*.36,.33],[x*1.5,3.45+y*1.5,.33],.038,.045,5)
          jewel(x*1.16,3.45+y*1.16,.34,.126,j%2 ? gold : ivory)
        }
        ball(gold,0,3.45,.33,.44,.44,.09);jewel(0,3.45,.45,.33,ivory)
      }
      for(const k of sides) lamp(k*1.82,2.48,.31)
    } else if(i===2) {
      box(wood,0,1.64,.13,2.82,3.28,.2)
      paint(4);box(0xffedac,0,1.53,.27,2.42,3.06,.09);paint(0)
      box(gold,0,3.29,.25,2.98,.08,.32)
      for(const k of sides) {
        box(oak,k*1.24,1.52,.34,.2,3.04,.23)
        pane(k*3.66,2.79,.14,1.89,2.04)
      }
    } else {
      const offset=home ? 0 : shop ? -2.36 : 2.36
      pane(i===1 ? offset : -offset,3,.15,home ? 3.31 : 2.56,2.5)
      for(const k of sides) lamp(k*4.27,2.77,.34)
    }
  }
  const base=range(()=>{
    place();box(ink,0,-.29,0,W*2+.4,.48,D*2+.4)
    paint(key==='nest' ? 13 : 10)
    for(let j=0;j<20;j++) {
      const row=-D+(j+.5)*D/10
      if(shop) for(let col=0;col<20;col++) box((col+j)%2 ? ivory : 0xf4c3b7,-W+(col+.5)*W/10,-.03,row,W/10,.06,D/10)
      else {
        const seam=(j*7%9)-4
        for(const k of sides) box([0xc58057,0xd38e5b,0xc98358,0xd39266][(j+(k+1))%4],(seam+k*W)/2,-.03,row,W-seam*k-.014,.06,D/10-.013)
      }
    }
    paint(10);box(gold,0,.03,D-.6,2.4,.025,.75)
    for(const k of sides) face(wood,[0,.048,5.08],[k*.53,.048,4.65],[0,.048,4.86])
    paint(0)
    box(oak,0,6.48,0,W*2,.16,D*2)
    for(let j=-2;j<=2;j++)box(wood,j*2.56,6.3,0,.22,.24,D*2)
  })
  function runner(tint) {
    place()
    paint(10)
    // Layered woven runner with a brass star and stitched edge.
    for(const [y,w,d,color] of [[.004,4.2,8.76,wood],[.009,4,8.62,tint],[.014,3.67,8.24,gold],[.019,3.55,8.13,tint]])
      face(color,[-w/2,y,d/2],[w/2,y,d/2],[w/2,y,-d/2],[-w/2,y,-d/2])
    for(const k of sides) for(let j=-6;j<=6;j++) {
      const x=k*1.57,z=j*.61
      face(ivory,[x,.022,z-.12],[x+.067,.022,z],[x,.022,z+.12],[x-.067,.022,z])
    }
    for(let i=0;i<8;i++) {
      place(0,0,.12,i*PI/4)
      const tip=[0,.029,i%2 ? .83 : 1.31]
      face(gold,[-.22,.029,.44],[0,.029,.21],tip);face(ivory,[0,.029,.21],[.22,.029,.44],tip)
    }
    place();disc(gold,0,.023,.12,.24)
    paint(0)
  }
  const rugs=(key==='nest' ? [accent,berry,blue] : [accent]).map(tint=>range(()=>runner(tint)))
  function picture(night,x) {
    box(wood,x,3.26,.14,2.34,1.79,.19);box(gold,x,3.26,.25,2.18,1.63,.047)
    box(night?blue:0xfba076,x,3.26,.28,2.04,1.5,.04)
    ball(ivory,x+.43,3.58,.31,.245,.245,.025,14)
    if(night)for(let j=0;j<6;j++)jewel(x-.79+.17*j,3.6+.19*sin(j*4),.34,.069)
    face(night?ink:green,[x-1,2.54,.32],[x-.45,3.51,.32],[x+.6,2.54,.32])
    face(night?0x7953ab:0x6baa84,[x-.31,2.54,.34],[x+.56,3.21,.34],[x+1,2.54,.34])
  }
  // Only the walls between the lens and the player lift away, even mid-turn.
  const walls=[[0,-1],[1,0],[0,1],[-1,0]].map(([nx,nz],i)=>{
    place(nx*W,0,nz*D,-i*PI/2)
    const wall={nx,nz,limit:nx ? W : D,...range(()=>wallPanel(i,nx ? D : W))}
    if(key==='nest'&&nx)wall.pictures=[false,true].map(night=>range(()=>picture(night,-nx*1.54)))
    return wall
  })
  function table(w,d,h) {
    for(const a of sides) for(const b of sides) pillar(wood,a*(w/2-.16),0,b*(d/2-.14),.11,h,.074,8)
    box(wood,0,h-.12,0,w,.14,d);box(honey,0,h-.04,0,w+.05,.08,d+.05)
    box(gold,0,h-.094,0,w+.027,.032,d+.027)
    for(const k of sides)for(const j of sides) {
      const x=k*(w/2-.16),z=j*(d/2-.14)
      pillar(gold,x,.054,z,.126,.079,.109,9)
      pillar(oak,x,h-.35,z,.094,.164,.158,9)
      pillar(gold,x,h-.339,z,.112,.056,.126,9)
    }
  }
  function spine(i,j) {
    const x=(i-7)*.207,y=.17+j*.75,h=.39+((i*7+j*3)%11)*.023
    box(dyes[(i*5+j*j)%7],x,y+.078+h/2,.079,.19,h,.55)
    // Every spine still occupies the same number of triangles on the shelf.
    for(const v of [y+h,y+.151])face(gold,[x-.081,v,.359],[x+.081,v,.359],[x+.081,v+.023,.359],[x-.081,v+.023,.359])
    const v=y+.075+h*.5
    face(ivory,[x,v-.069,.363],[x+.043,v,.363],[x,v+.069,.363],[x-.043,v,.363])
  }
  function books(empty) {
    box(ink,0,2,-.34,3.42,4,.14)
    for(const k of sides) box(wood,k*1.65,2,0,.14,4,.82)
    for(let j=0;j<=5;j++) {
      const y=.17+j*.75
      box(wood,0,y,0,3.42,.15,.86);box(honey,0,y+.053,.44,3.42,.05,.05)
      if(!empty && j<5)for(let i=0;i<15;i++)spine(i,j)
    }
    box(oak,0,4,0,3.58,.15,.94);jewel(0,4.096,.45,.22,gold)
    for(const k of sides) {
      rod(gold,[0,4.28,.441],[k*1.523,4.081,.445],.039,.024)
      box(gold,k*1.642,2,.419,.028,3.732,.028)
      for(const y of [.16,3.85])box(honey,k*1.645,y,0,.224,.173,.94)
    }
  }
  function gown(x,y,z,tint,size) {
    loft(tint,[[x,y,z,size*.72],[x,y+.12,z,size],[x,y+.85,z,size*.48],[x,y+1.27,z,size*.69,.28],[x,y+1.42,z,.16]],12,.14)
    pillar(gold,x,y+.84,z,size*.59,.091,size*.6)
    jewel(x,y+1.18,z+.32,.144,ivory)
    for(const k of sides) {
      ball(tint,x+k*size*.68,y+1.23,z,.17,.18,.2,10)
      rod(ivory,[x+k*size*.488,y+1.29,z+.199],[x,y+1.15,z+.338],.042)
      ball(berry,x+k*.073,y+1.074,z+.334,.099,.052,.045)
    }
    loft(ivory,[[x,y+.065,z,size*.908],[x,y+.139,z,size*1.02]],12,.14)
    loft(gold,[[x,y+.151,z,size*1.01],[x,y+.191,z,size*.99]],12,.14)
  }
  function fern(x,y,z) {
    pillar(green,x,y,z,.33,.69,.49,9);pillar(gold,x,y+.62,z,.54,.109,.49,9)
    for(let j=0;j<9;j++) {
      const a=j*2.4,dx=.58*sin(a),dz=.58*cos(a),h=y+1.17+(j%3)*.26
      const point=(t,w)=>[x+dx*t-w*dz,y+.58+(h-y-.58)*t+.185*sin(PI*t)-.061*Math.abs(w),z+dz*t+w*dx]
      const tint=j%2?0x4aaf61:0x8acc64
      for(const k of sides) {
        face(tint,point(0,0),point(.36,k*.32),point(.688,k*.23),point(.51,0))
        face(tint,point(.51,0),point(.688,k*.23),point(1,0))
      }
      rod(0xb1d961,point(.21,0),point(.52,0),.016,.011,4);rod(0xb1d961,point(.52,0),point(1,0),.011,.003,4)
    }
  }
  function furnish({type,x,w,d}) {
    if(type==='books'||type==='shelf')books(type==='shelf')
    if(type==='cabinet') {
      box(wood,0,1.8,-.46,w,3.6,.15)
      box(0x255269,0,1.94,-.35,w-.13,3.14,.09)
      for(const k of [-1,0,1])box(wood,k*1.62,1.84,0,.14,3.56,1.05)
      for(const y of [.34,1.96,3.58]) {
        box(oak,0,y,0,w+.15,.19,1.15);box(gold,0,y,.59,w+.16,.042,.035)
      }
      for(const k of sides)for(const y of [.46,2.08]) {
        pillar(honey,k*.81,y,0,.51,.12,.46,12);pillar(ivory,k*.81,y+.1,0,.44,.048)
        paint(4);box(gold,k*.81,y+1.37,0,.85,.06,.41);paint(0)
      }
      jewel(0,3.79,.36,.24,mint)
      for(const k of sides) {
        rod(gold,[0,3.91,.49],[k*1.59,3.663,.49],.044,.026)
        for(const j of [1.17,2.82]) {
          const x=k*.81
          for(let i=0;i<8;i++)jewel(x+.578*sin(i*PI/4),j+.553*cos(i*PI/4),-.273,.052,i%2?gold:mint)
        }
      }
    }
    if(type==='starlamp') {
      pillar(wood,0,0,0,.55,.18,.45);pillar(gold,0,.16,0,.13,2.44,.069)
      pillar(gold,0,.134,0,.492,.059,.462);pillar(green,0,.185,0,.331,.337,.123)
      for(let i=0;i<5;i++) {
        const a=i*PI*.4
        rod(gold,[0,2.841,0],[.561*sin(a),2.21,.561*cos(a)],.022)
        jewel(.561*sin(a),2.188,.561*cos(a),.092,mint)
      }
      for(const k of [-1,0,1]) {
        const u=k*.43,h=2.61-Math.abs(k)*.44
        rod(wood,[0,2.37,0],[u,h+.51,0],.056);rod(gold,[u,h+.5,0],[u,h,0],.029)
        paint(4);jewel(u,h,0,k ? .24 : .4,0xffdc77);paint(0)
        ball(gold,u,h-.35,0,.064)
      }
    }
    if(type==='sofa') {
      for(const k of sides)for(const m of sides) pillar(wood,k*1.01,0,m*.51,.097,.34)
      cushion(green,0,.47,0,2.4,.47,1.28)
      for(let i=-2;i<=2;i++)ball(gold,.426*i,1.363-.06*Math.abs(i),-.197,.053)
      for(const k of [-1,0,1])ball(0x6bcabd,k*.73,1.08,-.49,.67,k ? .64 : .85,.34,12)
      for(const k of sides) {
        cushion(0xb5ead4,k*.523,.75,.1,1.096,.349,1.175);ball(green,k*1.19,.79,0,.24,.42,.74,10)
        cushion(k>0?berry:honey,k*.714,1.18,-.083,.639,.578,.352);blossom(k*.714,1.18,.101,.173,ivory)
      }
    }
    if(type==='blossom') {
      pillar(blue,0,0,0,.4,.75,.64,10);pillar(gold,0,.64,0,.66,.12,.67,10)
      rod(wood,[0,.68,0],[.15,2.6,0],.154,.056)
      for(let j=0;j<10;j++) {
        const u=.66*sin(j*2.4),z=.57*cos(j*2.4),h=1.84+j*.122
        rod(wood,[0,1.14+j*.1,0],[u,h,z],.075,.035)
        ball(j%2 ? 0xf887a0 : 0xfaa1c7,u,h,z,.56,.39,.54,8)
        ball(0xffcedc,u-.11,h+.18,z+.1,.39,.32,.45,7)
        for(const k of sides)blossom(u+k*.197,h+.096*k,z+.514,.146,ivory)
      }
    }
    if(type==='aquarium') {
      table(w,d,.91)
      box(0x26799a,0,1.52,-.36,1.88,1.15,.12)
      box(0xf9d186,0,.99,0,1.84,.14,.85)
      for(const k of sides) {
        for(const j of sides)pillar(gold,k*.91,.96,j*.41,.05,1.13)
        const y=1.55+.19*k
        paint(k>0?31:32)
        ball(k>0?0xff9043:ivory,k*.34,y,0,.29,.155,.107)
        for(const j of sides){
          face(berry,[k*.513,y,0],[k*.794,y+j*.215,0],[k*.731,y+j*.036,.082])
          face(0xffb66a,[k*.277,y,.091],[k*.469,y+.109*j,.066],[k*.493,y+.179*j,.107])
        }
        ball(ivory,k*.194,y+.051,.091,.055,.056,.021)
        ball(ink,k*.19,y+.048,.103,.036);paint(0)
        for(let i=0;i<3;i++) {
          ball(glass,k*(.09+.05*sin(i)),y+.1+.093*i,.12,.035)
          loft(green,[[k*.72,1,i*.12,0],[k*(.66+i*.04),1.21,i*.12,.08,.05],[k*(.56+i*.1),1.4+.19*i,i*.12,0]],6)
        }
      }
      for(let i=-5;i<=5;i++)ball(i%2?ivory:honey,i*.157,1.046,.221+.093*sin(i),.118,.076,.106,8)
      for(const k of sides) {
        rod(berry,[k*.56,1.039,.234],[k*.557,1.364,.253],.037,.025)
        for(const j of sides)rod(0xff8878,[k*.563,1.229,.245],[k*.564+j*.107,1.336,.241],.03,.021)
      }
      box(wood,0,2.14,0,w,.14,d);box(glass,0,2.04,0,w-.08,.047,d-.09)
    }
    if(type==='scope') {
      for(let i=0;i<3;i++) {
        const a=i*PI*2/3
        rod(oak,[.84*sin(a),.06,.84*cos(a)],[0,1.65,0],.088,.071)
      }
      ball(gold,0,1.64,0,.21)
      const axis=t=>[t*.8,1.95+t*.55,-t*.37]
      rod(wood,axis(-1.1),axis(-.42),.12,.18);rod(honey,axis(-.61),axis(.98),.2,.37)
      for(const t of [-.65,0,.83])rod(gold,axis(t),axis(t+.18),.3+t*.13,.31+t*.13)
      rod(glass,axis(1),axis(1.05),.32,.32,18)
      rod(ink,axis(-1.16),axis(-1.057),.158,.179,12)
      for(const t of [-.39,.221,.66])rod(gold,axis(t),axis(t+.041),.287+.139*t,.292+.139*t,14)
      ball(ivory,.894,2.474,-.264,.068)
    }
    if(type==='desk'||type==='reading') {
      table(w,d,1);lamp(.97,1.51,-.12)
      for(let i=0;i<4;i++) box(dyes[i],-.94,1.08+i*.137,sin(i)*.08,.51,.124,.66)
      for(const k of sides) {
        face(ivory,[0,1.066,.38],[.54*k,1.18,.38],[.54*k,1.18,-.31],[0,1.066,-.31])
        for(let j=0;j<4;j++) rod(oak,[k*.1,1.09,.15-j*.107],[k*.423,1.16,.15-j*.107],.009,.009,4)
      }
      box(berry,.06,1.066,.37,.083,.012,.33)
      pillar(ink,.664,1.011,.173,.123,.178,.097);pillar(gold,.664,1.164,.173,.106,.029)
      rod(ivory,[.664,1.165,.173],[.515,1.798,.083],.013,.021)
      loft(ivory,[[.618,1.307,.15,0],[.528,1.593,.114,.091,.038],[.466,1.893,.053,0]],8)
    }
    if(type==='globe') {
      pillar(wood,0,0,0,.53,.25,.24);pillar(gold,0,.19,0,.11,1.21,.079)
      ball(blue,0,1.47,0,.69,.69,.69,24)
      for(let i=-1;i<=1;i++)pillar(gold,0,1.461+i*.341,0,i?.61:.699,.019,i?.61:.699,24)
      for(let j=0;j<8;j++) {
        const a=j*2.39
        ball(green,.56*sin(a),1.52+.25*cos(j),.56*cos(a),.21,.23,.21,7)
      }
      for(let j=0;j<24;j++) {
        const p=a=>[.844*sin(a),1.47+.844*cos(a),0]
        rod(gold,p(j*PI/12),p((j+1)*PI/12),.046,.046,5)
      }
    }
    if(type==='mirror') {
      for(const k of sides) {
        loft(accent,[[k*1.3,.12,0,.48,.33],[k*1.48,1.68,0,.18],[k*1.26,4.49,0,.69,.42]],12,.16)
        pillar(gold,k*1.48,1.6,0,.24,.15,.24)
      }
      box(wood,0,.15,0,3.06,.28,1.06)
      for(const [r,c,z] of [[1.4,wood,0],[1.32,gold,.072],[1.2,glass,.134]]) ball(c,0,2.37,z,r,r*1.55,.196,24)
      for(let i=0;i<18;i++) {const a=i*PI/9;ball(ivory,1.27*sin(a),2.37+1.97*cos(a),.282,.06)}
      for(const k of sides) {
        jewel(k*.61,2.65+k*.59,.34,.29,ivory)
        for(let i=0;i<4;i++)blossom(k*(.35+i*.238),4.353-.146*i,.35,.161,i%2?ivory:berry)
      }
      for(const v of [.08,.22])face(0xcffcff,[-.69,2.307+v,.342],[.627,3.39+v,.342],[.67,3.334+v,.342],[-.654,2.241+v,.342])
    }
    if(type==='rack') {
      for(const k of sides) pillar(wood,k*1.49,0,0,.078,2.97)
      rod(gold,[-1.55,2.88,0],[1.55,2.88,0],.089)
      for(let i=-2;i<=2;i++) {
        rod(wood,[i*.56,2.91,0],[i*.56,2.37,0],.035)
        gown(i*.56,.98,0,dyes[i+(x>0 ? 4 : 2)],.34)
      }
    }
    if(type==='dress') {
      pillar(wood,0,0,0,.7,.21,.64);pillar(gold,0,.21,0,.095,2.37)
      gown(0,.68,0,x>0 ? blue : berry,.62);ball(honey,0,2.31,0,.23,.29,.21)
      pillar(gold,0,2.56,0,.49,.06);ball(accent,0,2.64,0,.35,.19,.34)
    }
    if(type==='rolls'||type==='sewing') {
      table(w,d,.89)
      for(let j=-2;j<=2;j++) {
        const u=j*w*.18,h=.25+(j+2)%3*.21+(type==='rolls' ? .81 : 0)
        pillar(dyes[j+3],u,.9,0,w*.08,h);pillar(wood,u,.89,0,w*.089,.069);pillar(gold,u,.91+h,0,w*.092,.044);pillar(ivory,u,.92+h,0,w*.052,.08)
      }
    }
    if(type==='hearth') {
      box(wood,0,2.76,-.4,w-.38,5.52,.58);box(ink,0,.98,0,2.24,1.88,.29)
      for(const k of sides) for(let j=0;j<6;j++) box(j%2 ? oak : honey,k*1.32,.18+j*.354,0,.66,.337,1.27)
      box(wood,0,2.2,0,w+.15,.27,1.32);box(honey,0,2.37,0,w+.27,.13,1.38)
      for(const k of sides) {lamp(k*1.21,2.9,.34);rod(oak,[k*.84,.17,.46],[-k*.76,.28,.31],.126)}
      for(const k of sides) {
        rod(gold,[k*1.01,.129,.587],[k*1.01,1.186,.587],.053);jewel(k*1.01,1.236,.587,.107)
        for(let i=0;i<4;i++)rod(ink,[k*.242*i,.166,.592],[k*.242*i+.053,.591,.594],.026)
      }
      rod(ink,[-1.046,.584,.599],[1.046,.584,.599],.048)
      paint(4)
      for(let j=-3;j<=3;j++) loft(j%2 ? 0xff8437 : gold,[[j*.18,.22,.38,.23],[j*.17,.64,.39,.147],[j*.157+.12,1.47-.15*Math.abs(j),.36,0]],6)
      paint(0);box(gold,0,3.67,-.051,1.96,1.46,.16);box(blue,0,3.67,.04,1.8,1.31,.06)
      ball(ivory,.37,3.89,.09,.23,.23,.023)
      face(green,[-.88,3.04,.09],[-.28,4.08,.09],[.54,3.04,.09])
      face(0x43af87,[-.25,3.04,.11],[.31,3.66,.11],[.86,3.04,.11])
    }
    if(type==='bed') {
      box(wood,0,.43,0,w,.72,d);box(oak,0,.94,-1.81,w,1.8,.15)
      cushion(ivory,0,.86,0,w-.08,.24,d-.07);cushion(green,0,1,.54,w,.158,2.63)
      for(let j=-3;j<=3;j++) {
        const x=j*.274
        jewel(x,1.609,-1.701,j%2?.076:.133,gold)
        face(ivory,[x-.099,1.085,.149],[x,1.085,.036],[x+.099,1.085,.149],[x,1.085,.261])
      }
      cushion(0x5fbaab,0,1.089,-.634,w-.092,.122,.337)
      for(const k of sides) {
        cushion(ivory,k*.5,1.1,-1.26,.94,.324,.641)
        box(gold,k*.88,1.09,.54,.08,.02,2.6);pillar(wood,k*1.04,0,-1.79,.095,2.06);ball(gold,k*1.04,2.11,-1.79,.14)
      }
      for(const z of [1.27,1.53]) box(ivory,0,1.093,z,w,.023,.14)
    }
    if(type==='tea'||type==='seat') {
      table(w,d,type==='seat' ? .5 : .85)
      if(type==='seat') {box(accent,0,.58,0,w,.17,d);return}
      box(ivory,0,.865,0,1.26,.023,d)
      ball(green,0,1.13,0,.34,.31,.31);pillar(gold,0,1.41,0,.19,.098,.12)
      rod(green,[.19,1.14,0],[.54,1.46,0],.13,.069)
      for(const k of sides) {
        const x=k*.77
        disc(ivory,x,.873,.14,.223);pillar(ivory,x,.88,.14,.109,.218,.159,16)
        pillar(gold,x,1.085,.14,.164,.026,.164,16);disc(wood,x,1.113,.14,.137)
        ball(gold,x+.147*k,1.012,.142,.077,.063,.024);jewel(x,.99,.282,.056,green)
        rod(green,[-.227,1.151+.156*k,0],[-.489,1.157,0],.049)
      }
      jewel(0,1.146,.317,.131,gold)
    }
    if(type==='fern') fern(0,0,0)
  }
  const pieces=key==='nest' ? [...furniture,...furnishings] : furniture
  const props=pieces.map(item=>{
    if(item.price)place() // Movable pieces are transformed at draw time.
    else place(item.x,0,item.z,item.yaw)
    const part={...range(()=>furnish(item)),...item}
    if(item.type==='shelf') {
      // The spines are contiguous: one draw call even when all five rows are full.
      const volumes=range(()=>{for(let j=0;j<5;j++)for(let i=0;i<15;i++)spine(i,j)})
      part.volumes={...volumes,perBook:volumes.count/75}
    }
    if(item.type==='cabinet') {
      place()
      part.gifts={}
      for(const [species,pair] of Object.entries(exchanges)) {
        for(const id of [species,...pair.map(([key])=>key)])part.gifts[id]=range(()=>keepsake(id,models))
      }
      // A cut stem stays on the cabinet, leaving its plant in the garden.
      place(item.x,3.69,item.z)
      part.vases=flowers.map(({color})=>range(()=>{
        loft(glass,[[0,0,0,.23],[0,.29,0,.315],[0,.59,0,.134]],13)
        pillar(gold,0,.58,0,.156,.082)
        for(const k of [-1,0,1]) {
          const x=k*.38,y=1.23-k*k*.21
          rod(green,[0,.58,0],[x,y,0],.031)
          for(let i=0;i<6;i++)ball(i%2?color:ivory,x+.16*sin(i*PI/3),y+.16*cos(i*PI/3),0,.112)
          ball(gold,x,y,.09,.118)
        }
      }))
    }
    return part
  })
  place();paint(0)
  return {base,walls,props,rugs}
}

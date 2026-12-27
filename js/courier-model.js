// A dedicated close-up mesh for the title. +Y up, +Z towards the lens.
// Each smooth section is sampled once on equip; the vertex shader animates it.
import {shapes} from './archipelago.js'
const {sin,cos,PI,hypot}=Math, tau=2*PI
const ink=0x212039,navy=0x273253,teal=0x087979,aqua=0x56eddb,cream=0xfff6dc,white=0xfffaff
const gold=0xf7ba57,light=0xffe3a0,brass=0xb36637,leather=0x75373c,red=0xc63243,rose=0xff6973
const skin=0xffdfca,flax=0xffe7b6,honey=0xefaa73,pearl=0xfff3d4
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const d=hypot(...a)||1;return [a[0]/d,a[1]/d,a[2]/d]}
const front=[0,0,1]
function at(path,t) {
  const x=Math.max(0,Math.min(1,t))*(path.length-1),i=Math.min(path.length-2,Math.floor(x)),f=x-i
  const b=path[i],c=path[i+1],a=path[i-1]||b,d=path[i+2]||c
  return b.map((v,j)=>{
    const prev=a[j]??a[3],next=c[j]??c[3],end=d[j]??d[3]
    return v+.5*f*(next-prev+f*(2*prev-5*v+4*next-end+f*(3*(v-next)+end-prev)))
  })
}

export function courierMesh({hat,wings,coat}) {
  const verts=[],indices=[]
  let bone=0
  // material: 0 silk, 1 skin, 2 gilding, 3 hair, 4 face, 5 glass, 6 leather.
  function vertex(p,n,c,m) {
    verts.push(...p,...n,(c>>16)/255,((c>>8)&255)/255,(c&255)/255,m,bone)
  }
  function surface(color,material,rings,sides,point) {
    const base=verts.length/11,rows=[]
    for(let j=0;j<=rings;j++) {
      const row=[]
      for(let i=0;i<sides;i++)row.push(point(tau*i/sides,j/rings))
      rows.push(row)
    }
    for(let j=0;j<=rings;j++)for(let i=0;i<sides;i++) {
      const row=rows[j],next=(i+1)%sides,k=base+j*sides+i,l=base+j*sides+next
      const tangent=sub(row[next],row[(i+sides-1)%sides])
      const along=sub((rows[j+1]||row)[i],(rows[j-1]||row)[i])
      vertex(row[i],unit(cross(tangent,along)),color,material)
      if(j<rings)indices.push(k,l,k+sides,l,l+sides,k+sides)
    }
  }
  // Elliptic profiles are in local XZ. Twist and pleating follow the hem, not the skeleton.
  function form(c,m,path,n=24,modify,steps=2) {
    surface(c,m,(path.length-1)*steps,n,(a,t)=>{
      const [x,y,z,r,d=r]=at(path,t),p=[x+sin(a)*Math.max(.0002,r),y,z+cos(a)*Math.max(.0002,d)]
      return modify ? modify(p,a,t) : p
    })
  }
  function oval(c,m,x,y,z,w,h=w,d=w,n=10) {
    surface(c,m,Math.ceil(n*.61),n,(a,t)=>{
      const v=(t-.5)*(PI-.003)
      return [x+w*cos(v)*sin(a),y+h*sin(v),z+d*cos(v)*cos(a)]
    })
  }
  // Tapered spline sections keep locks, cloth ribbons and fingers continuous at bends.
  function sweep(c,m,path,n=9,steps=3,axis=front) {
    let center,u,v
    surface(c,m,(path.length-1)*steps,n,(a,t)=>{
      if(!a) {
        center=at(path,t)
        const dir=unit(sub(at(path,t+.002),at(path,t-.002)))
        u=unit(cross(dir,axis));v=cross(u,dir)
      }
      const r=cos(a)*Math.max(.00015,center[3]),d=sin(a)*Math.max(.00015,center[4]??center[3])
      return [center[0]+r*u[0]+d*v[0],center[1]+r*u[1]+d*v[1],center[2]+r*u[2]+d*v[2]]
    })
  }
  function pipe(c,r,...points){sweep(c,2,points.map(p=>[...p,r]),6,2)}
  function gem(x,y,z,r,c=aqua) {
    form(gold,2,[[x,y-r,z,0],[x,y,z,.73*r],[x,y+r,z,0]],6,null,1)
    form(c,5,[[x,y-r*.78,z+.36*r,0],[x,y,z+.55*r,r*.5],[x,y+.78*r,z+.36*r,0]],6,null,1)
  }
  function panel(c,m,a,b,d,e) {
    const i=verts.length/11,n=unit(cross(sub(b,a),sub(d,a)))
    for(const p of [a,b,d])vertex(p,n,c,m)
    indices.push(i,i+1,i+2)
    if(e){vertex(e,n,c,m);indices.push(i,i+2,i+3)}
  }
  const sides=[-1,1]
  const [dress,trim,accent]=({
    base:[teal,navy,aqua],berry:[0xd52c50,cream,rose],moon:[0x5445ae,0x9cf2ff,0xa88bff],
    mariner:[0x315c98,cream,red],apron:[0x267c58,0xa0df78,cream],mantle:[0x9f2435,red,gold],
    fleece:[0x5ba1d8,cream,0xc6f5ff],parade:[navy,red,gold],rain:[0xffaf23,teal,navy],petal:[0xf689ac,0x469967,0xffcedb]
  })[coat]

  // Sculpted cheeks, shallow brow ridge, narrow chin and a small nose bridge.
  bone=1
  form(skin,4,[[0,-.528,.256,0,0],[0,-.494,.217,.119,.145],[0,-.38,.114,.299,.324],
    [0,-.235,.04,.422,.45],[0,-.055,.014,.483,.488],[0,.188,.004,.492,.486],
    [0,.418,-.014,.419,.395],[0,.563,-.018,.23,.25],[0,.615,-.015,0,0]],48,([x,y,z],a)=>{
    if(cos(a)>0) {
      z+=.042*Math.exp(-x*x*335-(y+.213)**2*215)+.015*Math.exp(-x*x*170-(y+.12)**2*48)
      z+=.052*Math.pow(sin(a),2)*cos(a)*Math.exp(-y*y*4)
    }
    return [x,y,z]
  },5)
  for(const k of sides) {
    oval(skin,1,k*.461,-.143,.006,.082,.126,.062)
    oval(gold,2,k*.503,-.229,.052,.039)
    pipe(light,.011,[k*.5,-.22,.055],[k*.518,-.394,.09]);gem(k*.519,-.447,.09,.098)
  }
  // Inner mass fades into fine, individually curved fringe and wind-swept twin tails.
  form(honey,3,[[0,-.58,-.21,.27,.18],[0,-.25,-.178,.533,.405],[0,.185,-.13,.593,.593],[0,.45,-.072,.477,.463],[0,.67,-.07,.15,.158]],36)
  for(const k of sides) {
    for(let i=0;i<5;i++) {
      const a=.18*i
      sweep(i%2?flax:pearl,3,[[k*(.28-a*.15),.56,.223,.12,.081],[k*(.456+a*.14),.28,.289-a*.4,.166,.135],
        [k*(.48+a*.19),-.12,.24-a*.54,.088,.078],[k*(.532+a*.24),-.44,.154-a*.48,.082,.057],
        [k*(.454+a*.27),-.71-a*.41,.252-a*.83,.058,.047],[k*(.514+a*.37),-.88-a*.44,.295-a*.94,.001,.001]],10,4)
    }
    // The long sections have their own hinge below the gold hair clasp.
    oval(trim,0,k*.56,-.057,-.29,.17,.146,.16)
    gem(k*.654,-.107,-.14,.111)
    bone=k<0 ? 2 : 3
    for(let i=0;i<9;i++) {
      const f=i/8,h=sin(i*2.42),l=cos(i*1.35),wide=i%3===2?.072:.146
      sweep([flax,0xffdda8,pearl,0xf9c791][i%4],3,[
        [k*.54,-.025,-.31,.074,.062],[k*(.66+.165*f),-.273,-.417+l*.104,wide,.122],
        [k*(.76+.49*f),-.78+h*.17,-.582+.18*l,wide*1.32,.109],
        [k*(.616+.69*f),-1.39+h*.18,-.615+l*.287,wide,.079],
        [k*(.86+.68*f),-1.89+h*.18,-.59+.397*l,wide*.86,.056],
        [k*(1.52+.36*f+.21*h),-2.08+.24*h,-.723+l*.311,wide*.5,.03],
        [k*(1.73+.33*f+.18*h),-1.67+.4*h,-.79+l*.39,.0004,.001]],9,4)
    }
    bone=1
    sweep(pearl,3,[[k*.404,.33,.273,.105,.102],[k*.409,.092,.355,.082,.074],
      [k*.442,-.18,.322,.056,.054],[k*.36,-.538,.37,.038,.031],[k*.399,-.704,.44,0,0]],10,4)
  }
  for(const [x,y,z,width,wind] of [[-.42,-.065,.33,.13,-.1],[-.302,.114,.45,.118,-.12],[-.205,.126,.503,.105,-.085],[-.111,.034,.538,.071,-.08],[.026,-.031,.555,.067,.046],[.187,.088,.514,.098,.135],[.35,.066,.4,.098,.116],[.435,-.14,.285,.11,.068]]) {
    sweep(flax,3,[[x*.43,.585,.258,width*.74,.122],[x*.72-wind*.55,.382,z*.92,width*1.23,.113],
      [x-wind*.69,.222,z+.034,width,.085],[x-wind*.22,y+.085,z+.028,width*.5,.042],[x,y,z+.024,.001,.001]],12,4)
  }
  for(const k of sides) {
    sweep(cream,3,[[k*.15,.43,.489,.018],[k*.319,.19,.508,.012],[k*.452,.073,.373,.007],[k*.487,-.177,.33,.001]],5,5)
    for(const [x,y] of [[.476,.056],[.479,-.032]])gem(k*x,y,.335,.055,light)
  }

  // Hats and wings share item IDs and silhouettes with the tailor's mirror.
  const metal=c=>[0xffc25c,0xffefad,0xc26a44].includes(c)?2:0
  if(hat==='base') {
    const tilt=([x,y,z])=>[x,y+.124*x+.064*x*x+.032*z,z]
    const brim=[[0,.371,0,.55,.56],[0,.325,0,.778,.743],[0,.294,0,.94,.848],[0,.333,0,.996,.875],[0,.365,0,.965,.866],[0,.413,0,.591,.583]]
    form(navy,0,brim,56,tilt)
    form(gold,2,[[0,.315,0,.988,.88],[0,.344,0,1.01,.887],[0,.372,0,.979,.878]],56,tilt)
    form(teal,0,[[0,.38,0,.646,.648],[0,.601,0,.556,.557],[-.045,.814,0,.415,.448],[-.203,1.046,-.051,.312,.319],[-.55,1.114,-.132,.176,.17],[-.813,1.023,-.172,.084,.06],[-.99,.884,-.138,0,0]],40,tilt,4)
    form(ink,6,[[0,.41,0,.657,.656],[0,.55,0,.604,.608],[0,.627,0,.565,.568]],44,tilt)
    form(gold,2,[[0,.578,0,.589,.593],[0,.608,0,.582,.581]],44,tilt)
    for(let i=0;i<6;i++) {
      const a=i*.205-.57
      gem(.62*sin(a),.5+a*.073,.62*cos(a),i%2?.052:.031,light)
    }
    for(let i=0;i<3;i++) {
      const x=.783+.113*i,y=1.297-i*.216
      sweep(i===1?0xbefff0:cream,0,[[.36,.581,.496,.025,.022],[.536,.81-i*.061,.471,.082,.042],[x-.048,y-.125,.345,.067,.032],[x,y,.3,0,0]])
      pipe(gold,.009,[.385,.611,.519],[.5,.761-i*.083,.513],[x,y,.306])
    }
    gem(.391,.575,.547,.216)
    pipe(gold,.01,[-.973,.838,-.13],[-1,.698,-.086]);gem(-1,.614,-.08,.105,light)
  } else {
    const m=shapes((c,...points)=>panel(c,metal(c),...points.map(([x,y,z])=>[x*.665,.367+(y-.79)*.662+.081*x,z*.69])))
    m.hat(()=>{},hat,false)
  }
  bone=4
  if(wings==='base'||wings==='dawn') {
    for(const k of sides) {
      for(let i=0;i<9;i++) {
        const a=i/8,x=2.26-1.27*a,y=.43-2.52*a+1.11*a*a
        sweep(wings==='base'?(i%2?white:0xe2ecff):(i%2?0xffc870:0xff8063),0,[[k*.28,-1.32,-.32,.06,.026],[k*.927,-1.14-.3*a,-.49-.14*a,.139,.071],
          [k*(x-.255),y-.423,-.86-a*.33,.137-.06*a,.055],[k*x,y,-1-a*.4,0,0]],10,4)
      }
      sweep(cream,0,[[k*.308,-1.24,-.294,.052,.031],[k*.939,-1.05,-.448,.174,.092],[k*1.66,-.589,-.569,.113,.062],[k*1.939,-.136,-.74,.001,.001]],12,5)
      pipe(gold,.017,[k*.494,-1.11,-.23],[k*1,-.925,-.361],[k*1.58,-.61,-.499],[k*1.919,-.155,-.698])
      gem(k*1.34,-.763,-.328,.108)
    }
  } else shapes((c,...points)=>panel(c,metal(c),...points.map(([x,y,z])=>[.97*x,.894*y-.54,z-.583]))).wings(()=>{},wings)

  bone=0
  form(skin,1,[[0,-.89,0,.235,.186],[0,-.654,0,.146,.15],[0,-.297,.039,.169,.174]])
  form(dress,0,[[0,-1.903,-.025,.49,.33],[0,-1.571,0,.342,.249],[0,-1.34,0,.377,.269],[0,-1.062,.044,.462,.328],[0,-.848,0,.499,.265],[0,-.736,0,.26,.19]],36)
  for(const k of sides) {
    sweep(cream,0,[[k*.23,-.747,.089,.077,.073],[k*.212,-.949,.31,.137,.085],[k*.202,-1.205,.299,.093,.044],[k*.07,-1.493,.246,.037,.028]])
    pipe(gold,.019,[k*.335,-.776,.133],[k*.338,-1.04,.307],[k*.29,-1.27,.256],[k*.14,-1.541,.251])
  }
  for(let j=0;j<3;j++) {
    const y=-1.226-j*.092,z=.367-.045*j
    pipe(gold,.013,[-.139,y+.029,z],[0,y-.014,z+.011],[.139,y+.029,z]);oval(gold,2,0,y,z+.019,.032)
  }
  form(trim,0,[[0,-.966,0,.671,.424],[0,-.814,0,.606,.373],[0,-.686,0,.32,.253],[0,-.607,0,.191,.196]],36,([x,y,z],a,t)=>[x,y-.17*(1-t)*cos(a*2),z])
  form(gold,2,[[0,-.984,0,.68,.434],[0,-.94,0,.676,.432]],36,([x,y,z],a)=>[x,y-.17*cos(a*2),z])
  for(const k of sides) {
    sweep(coat==='base'?red:accent,0,[[0,-.918,.436,.02,.03],[k*.145,-.88,.447,.105,.059],[k*.236,-.845,.416,.104,.043],[k*.195,-.919,.412,.042,.016]])
    sweep(coat==='base'?rose:accent,0,[[0,-.896,.403,.03,.019],[k*.118,-1.074,.467,.071,.028],[k*.24,-1.234,.416,.071,.016],[k*.236,-1.36,.33,0,0]])
  }
  gem(0,-.913,.518,.158,accent)
  form(leather,6,[[0,-1.724,0,.435,.322],[0,-1.571,0,.397,.296]],36)
  for(const [y,x,z] of [[-1.718,.443,.328],[-1.58,.404,.309]])form(gold,2,[[0,y,0,x,z],[0,y+.024,0,x,z]],36)
  gem(0,-1.647,.322,.108)

  const hem=({moon:-2.66,berry:-2.27,petal:-2.393,rain:-2.503,fleece:-2.461})[coat]||-2.357
  const pleat=([x,y,z],a)=>{
    const w=Math.min(1,Math.max(0,(-y-1.72)*1.5)),wave=1+w*(.059*cos(12*a)+.021*sin(6*a))
    return [x*wave,y+w*(.086*sin(3*a)-.055*cos(a*6)+.129*cos(a)),z*wave]
  }
  bone=9
  for(const [y,tint,r] of [[hem-.151,navy,.862],[hem-.092,cream,.912],[hem,dress,.936]]) {
    form(tint,0,[[0,y,.025,r,.756],[0,y+.191,.021,r-.135,.659],[0,-1.947,.01,.574,.468],[0,-1.719,0,.423,.32]],72,pleat)
    form(tint===dress?gold:light,2,[[0,y-.005,.025,r+.009,.77],[0,y+.032,.025,r-.009,.755]],72,pleat)
  }
  for(let i=-5;i<=5;i++) {
    const a=i*PI/6,pt=pleat([.942*sin(a),hem,.025+.779*cos(a)],a),[x,y,z]=pt
    gem(x,y+.055,z,.067,i%2?light:accent)
    if(coat==='berry'||coat==='fleece')oval(cream,0,x,y,z,.117,.094,.115)
    if(coat==='petal')sweep(i%2?cream:accent,0,[[x*.47,-1.766,z*.47,.09,.07],[x*.92,y+.21,z*.94,.273,.16],[x,y-.16,z,0,0]])
  }
  for(const k of sides) {
    // Split overskirt and streamers, with the same embroidery as the jacket.
    const length=coat==='mantle'||coat==='moon'?1.35:1
    sweep(trim,0,[[k*.282,-1.653,-.141,.104,.08],[k*.61,-1.975,-.182,.263,.177],[k*.896,-2.29,-.31,.211,.09],
      [k*1.07,-2.06-.584*length,-.62,.164,.065],[k*1.32,-2.09-.674*length,-.919,.001,.001]],12,4)
    pipe(gold,.019,[k*.349,-1.699,-.062],[k*.675,-1.99,.017],[k*.977,-2.39,-.25],[k*1.135,-2.06-.58*length,-.547],[k*1.313,-2.09-.674*length,-.912])
    sweep(accent,0,[[k*.33,-1.63,-.165,.057,.025],[k*.948,-2.165,-.472,.12,.041],[k*1.207,-2.663,-.684,.071,.041],[k*1.665,-2.571,-1.081,.001,.001]])
  }
  if(coat==='apron') {
    sweep(cream,0,[[0,-1.226,.392,.147,.03],[0,-1.629,.35,.186,.036],[0,-2.119,.739,.395,.061],[0,-2.28,.886,.374,.019]])
    gem(0,-2.08,.79,.129,red)
  }
  if(coat==='mariner')form(cream,0,[[0,hem+.083,.035,.895,.732],[0,hem+.117,.035,.875,.717]],72,pleat)
  if(coat==='rain')for(const k of sides)oval(trim,0,k*.385,-2.09,.567,.136,.136,.065)
  if(coat==='mantle')form(red,0,[[0,-2.89,-.851,1.102,.43],[0,-1.41,-.519,.553,.192],[0,-.787,-.163,.4,.088]],32)
  if(coat==='parade')for(const k of sides)oval(gold,2,k*.535,-.821,.01,.23,.09,.248)
  bone=0
  // Cross-body strap, mail pouch and inset enamel seal.
  sweep(leather,6,[[-.385,-.83,.307,.05,.021],[-.255,-1.06,.462,.048,.028],[.034,-1.349,.39,.048,.022],[.367,-1.626,.256,.048,.021],[.577,-1.895,.277,.048,.031]])
  const pouch=([x,y,z])=>[x,y-.262*(x-.652),z-.32*(x-.652)]
  form(leather,6,[[.645,-2.16,.34,.202,.101],[.645,-2.06,.34,.289,.151],[.645,-1.761,.33,.276,.127],[.645,-1.746,.33,.133,.057]],16,pouch)
  form(0xb95b36,6,[[.654,-1.989,.41,.246,.128],[.654,-1.857,.4,.284,.135],[.654,-1.73,.352,.265,.116]],16,pouch)
  gem(.659,-1.979,.521,.103,light)

  for(const k of sides) {
    const back=k<0
    bone=back?5:6
    const x=back?-.43:.238,z=back?.257:.209
    sweep(navy,0,[[k*.229,-1.96,.026,.232],[k*.25,-2.425,.113,.214],[x*.9,-2.842,z,.152],[x,-3.037,z,.134],[x,-3.139,z-.028,.124]],15,3)
    const shin=(t,r)=>[x+(back?-.613:.113)*t,-3.04-(back?.743:1.253)*t,z-(back?.73:.365)*t,r]
    sweep(ink,6,[shin(-.055,.136),shin(.12,.152),shin(.34,.153),shin(.76,.089),shin(1.03,.098)],14)
    sweep(0x653142,6,[shin(.185,.182),shin(.367,.158),shin(.817,.104),shin(1.044,.12)],14)
    for(const t of [.18,.26,.82])sweep(gold,2,[shin(t,t<.4?.186:.126),shin(t+.032,t<.4?.183:.125)],14,1)
    const [u,y,v]=shin(1,.129)
    const toe=[u+k*.099,y-.282,v+.189]
    sweep(leather,6,[[u,y+.076,v,.116],[u,y-.089,v,.149],[u+k*.065,y-.228,v+.107,.143],[...toe,.103],[toe[0]+k*.034,toe[1]-.067,toe[2]+.064,0]],14,3)
    const [a,b,d]=shin(.255,.15);gem(a,b,d+.169,.117)
    pipe(gold,.017,[u-k*.099,y-.164,v+.186],[u+k*.061,y-.23,v+.243],[u+k*.19,y-.323,v+.235])
  }

  // Sleeves follow the two posed arms. The hand pivots at the glove cuff, not the shoulder.
  for(const k of sides) {
    const giving=k<0
    const elbow=giving?[-.794,-1.448,.198]:[.958,-1.365,.113]
    const wrist=giving?[-.865,-1.128,.762]:[1.31,-.774,.348]
    const sleeve=coat==='base'||coat==='apron'?cream:dress
    sweep(sleeve,0,[[k*.422,-.818,.018,.141],[k*.599,-.918,.028,.224],[k*.69,-1.093,.048,.201],[k*.716,-1.207,.081,.13],[...elbow,.104]],14,4)
    const joint=(t,r)=>[...elbow.map((v,i)=>v+(wrist[i]-v)*t),r]
    bone=giving?8:7
    sweep(sleeve,0,[joint(-.103,.101),joint(.145,.164),joint(.409,.137),joint(.8,.081),joint(1,.08)],15,4)
    sweep(trim,6,[joint(.39,.175),joint(.73,.121),joint(.971,.094)],15)
    for(const [t,r] of [[.39,.187],[.83,.126],[.955,.114]])sweep(gold,2,[joint(t-.042,r),joint(t,r)],15,1)
    const [a,b,d]=joint(.61,0);gem(a,b,d+.133,.077)
    if(!giving) {
      sweep(cream,0,[joint(.894,.076),[1.329,-.726,.367,.082,.052],[1.345,-.617,.401,.11,.044],[1.353,-.54,.403,.086,.03]],12)
      for(let i=0;i<4;i++) {
        const u=i-1.5,top=[-.356,-.312,-.336,-.405][i],x=1.354+u*.054
        sweep(white,0,[[x,-.566,.406,.032],[x+u*.02,-.476,.426,.027],[x+u*.044,top,.446,.021],[x+u*.043,top+.015,.449,.001]],8,2)
      }
      sweep(cream,0,[[1.31,-.683,.394,.056],[1.22,-.596,.433,.044],[1.17,-.505,.453,.027],[1.168,-.488,.453,0]],8)
    } else {
      const p=(x,y,z=0)=>[-.904+x*.89-y*.314,-.98+x*.283+y*.913,.765+x*.337+z]
      panel(light,0,p(-.398,-.245),p(.398,-.245),p(.398,.245),p(-.398,.245))
      panel(cream,0,p(-.374,-.218,.012),p(.374,-.218,.012),p(.374,.218,.012),p(-.374,.218,.012))
      panel(white,0,p(-.386,.231,.021),p(0,-.068,.021),p(.386,.231,.021))
      for(const j of sides)pipe(brass,.009,p(.378*j,.218,.03),p(0,-.07,.03))
      oval(red,6,...p(0,-.035,.046),.089,.086,.023,14);gem(...p(0,-.035,.074),.055,light)
      oval(cream,0,-.861,-1.182,.828,.129,.113,.086,14)
      for(let i=0;i<4;i++)sweep(white,0,[[-.923+.057*i,-1.231,.848,.036],[-.904+.053*i,-1.16,.92,.034],[-.879+.048*i,-1.077+i*.014,.896,.024],[-.874+.048*i,-1.06+i*.015,.887,0]],8,2)
    }
  }
  return {vertices:new Float32Array(verts),indices:new Uint16Array(indices)}
}

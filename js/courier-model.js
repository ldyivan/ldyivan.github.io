// One mesh for the title, town, mirror and photos. +Y up, +Z towards the lens.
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
// Catmull–Rom interpolation. Expand circular knots before blending with elliptical ones.
function spline(path) {
  const knots=path.map(([x,y,z,r,d=r])=>[x,y,z,r,d])
  return t=>{
    const x=Math.max(0,Math.min(1,t))*(knots.length-1),i=Math.min(knots.length-2,Math.floor(x)),f=x-i
    const b=knots[i],c=knots[i+1],a=knots[i-1]||b,d=knots[i+2]||c
    return b.map((v,j)=>v+.5*f*(c[j]-a[j]+f*(2*a[j]-5*v+4*c[j]-d[j]+f*(3*(v-c[j])+d[j]-a[j]))))
  }
}

export function courierMesh({hat,wings,coat},walking=false) {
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
    const at=spline(path)
    surface(c,m,(path.length-1)*steps,n,(a,t)=>{
      const [x,y,z,r,d]=at(t),p=[x+sin(a)*Math.max(.0002,r),y,z+cos(a)*Math.max(.0002,d)]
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
    const at=spline(path)
    let center,u,v
    surface(c,m,(path.length-1)*steps,n,(a,t)=>{
      if(!a) {
        center=at(t)
        const dir=unit(sub(at(t+.002),at(t-.002)))
        u=unit(cross(dir,axis));v=cross(dir,u)
      }
      const r=cos(a)*Math.max(.00015,center[3]),d=sin(a)*Math.max(.00015,center[4])
      return [center[0]+r*u[0]+d*v[0],center[1]+r*u[1]+d*v[1],center[2]+r*u[2]+d*v[2]]
    })
  }
  function pipe(c,r,...points){sweep(c,2,points.map(p=>[...p,r]),6,2)}
  function gem(x,y,z,r,c=aqua) {
    form(gold,2,[[x,y-r,z,0],[x,y,z,.73*r],[x,y+r,z,0]],6,null,1)
    form(c,5,[[x,y-r*.78,z+.36*r,0],[x,y,z+.55*r,r*.5],[x,y+.78*r,z+.36*r,0]],6,null,1)
  }
  function star(x,y,z,r) {
    const tip=i=>{const a=i*PI/4,s=i%2?.328:1;return [x+sin(a)*r*.78*s,y+cos(a)*r*s,z]}
    for(let i=0;i<8;i++)panel(i%2?gold:light,2,tip(i),tip(i+1),[x,y,z+.42*r])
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
      z+=.048*Math.exp(-x*x*280-(y+.211)**2*215)+.016*Math.exp(-x*x*170-(y+.12)**2*48)
      z+=.052*Math.pow(sin(a),2)*cos(a)*Math.exp(-y*y*4)
    }
    return [x,y,z]
  },5)
  for(const k of sides) {
    oval(skin,1,k*.461,-.143,.006,.082,.126,.062)
    oval(gold,2,k*.503,-.229,.052,.039)
    pipe(light,.011,[k*.5,-.22,.055],[k*.518,-.394,.09]);gem(k*.519,-.447,.09,.098)
  }
  // A dark inner cap supports the fringe, cheek locks and loose flyaways.
  form(honey,3,[[0,-.65,-.31,.042,.013],[0,-.48,-.23,.416,.28],[0,-.21,-.169,.543,.403],
    [0,.185,-.13,.593,.593],[0,.45,-.072,.477,.463],[0,.664,-.07,.15,.158]],36)
  for(const k of sides) {
    sweep(flax,3,[[k*.37,.46,.137,.135,.144],[k*.533,.196,.127,.137,.2],
      [k*.556,-.171,.065,.115,.195],[k*.642,-.502,-.02,.153,.114],
      [k*.711,-.772,-.12,.105,.052],[k*.627,-1.1,-.169,0,0]],12,5)
    sweep(pearl,3,[[k*.344,.432,.216,.124,.138],[k*.466,.12,.275,.124,.109],
      [k*.493,-.216,.23,.084,.081],[k*.573,-.516,.179,.089,.053],
      [k*.547,-.817,.282,.062,.043],[k*.461,-.961,.356,0,0]],12,5)
    sweep(flax,3,[[k*.32,.39,.279,.09,.075],[k*.414,.092,.361,.078,.087],
      [k*.448,-.18,.334,.056,.057],[k*.399,-.459,.385,.046,.031],[k*.427,-.718,.453,0,0]],12,5)
    sweep(cream,3,[[k*.43,.2,.349,.01],[k*.499,-.132,.332,.018],[k*.477,-.414,.374,.012],[k*.54,-.613,.403,0]],6,5)
    // Twin tails arch forward of the wings, then peel apart at the ends.
    oval(trim,0,k*.56,-.057,-.29,.17,.146,.16)
    gem(k*.654,-.107,-.14,.111)
    bone=k<0 ? 2 : 3
    for(let i=0;i<7;i++) {
      const f=i/6,w=[.115,.142,.062,.144,.106,.123,.021][i]
      const drop=[.07,.31,.4,.18,-.02,.09,-.32][i],depth=[-.23,-.43,-.09,-.235,-.14,-.31,-.07][i]
      sweep([flax,0xf7bf8b,pearl,flax,pearl,0xffd39b,cream][i],3,[
        [k*.54,-.025,-.31,.072,.052],[k*(.67+.124*f),-.25,depth,w,.087],
        [k*(.811+.331*f),-.74+f*.135,depth-.074,w*1.4,.099],
        [k*(.784+.45*f),-1.27+f*.123,depth-.046,w*1.24,.092],
        [k*(.922+.454*f),-1.71-drop*.67,depth,w,.071],
        [k*(1.302+.355*f),-1.963-drop,depth-.075,w*.714,.049],
        [k*(1.646+.31*f),-1.958-drop*.79+f*.19,depth-.178,w*.365,.019],
        [k*(1.876+.25*f),-1.702-drop*.33+f*.22,depth-.236,0,0]],10,4)
    }
    sweep(flax,3,[[k*.76,-.335,-.22,.045],[k*1.113,-.76,-.055,.053],[k*1.265,-1.27,-.086,.055],
      [k*1.638,-1.65,-.15,.029],[k*1.932,-1.443,-.094,.012],[k*1.965,-1.223,-.05,0]],8,6)
    bone=1
  }
  // The chase camera sees overlapping nape locks, not the inside of the cap.
  for(let i=-4;i<=4;i++) {
    const x=i*.112,z=-.636+x*x*.84
    sweep(i%2?flax:pearl,3,[[x*.63,.51,-.343,.106,.083],[x,.193,z,.124,.122],
      [x*1.07,-.161,z+.046,.107,.093],[x,-.473,z+.144,.096,.055],
      [x+.061,-.72+Math.abs(x)*.275+.046*sin(i*3.7),z+.27,0,0]],10,4)
  }
  // Unequal swept sections leave a clear line of sight to both eyes.
  for(const [x,y,z,w,part] of [[-.439,-.14,.329,.123,-.19],[-.382,.013,.411,.117,-.113],
    [-.259,.147,.49,.127,-.065],[-.132,.071,.55,.105,-.014],
    [.018,-.051,.555,.102,-.056],[.16,.119,.54,.113,.012],[.378,.006,.4,.137,.063],[.442,-.14,.295,.084,.213]]) {
    sweep(flax,3,[[part,.567,.302,w,.108],[part*.64+x*.36,.367,.507-.416*x*x,w*1.32,.108],
      [part*.36+x*.64,y+(.359-y)*.467,z+.046,w*.914,.073],
      [part*.14+x*.86,y+(.31-y)*.2,z+.037,w*.398,.031],[x,y,z+.023,0,0]],12,5)
  }
  sweep(pearl,3,[[-.083,.424,.464,.041],[-.158,.232,.622,.021],[-.205,.135,.594,.01],[-.251,.073,.55,0]],6,5)
  sweep(cream,3,[[.093,.359,.555,.019],[.271,.171,.536,.013],[.423,.07,.436,.01],[.527,-.07,.348,.001]],6,5)
  for(const k of sides) {
    pipe(gold,.01,[k*.401,.101,.444],[k*.507,.001,.373])
    star(k*.456,.061,.455,.088);star(k*.506,-.049,.397,.05)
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
      const x=.741+.16*i,y=1.248-i*.226
      sweep(i===1?0x8ff6e5:cream,0,[[.36,.581,.496,.027,.021],[.53+i*.077,.81-i*.072,.461,.081,.034],
        [x-.104,y-.122,.382,.072,.028],[x,y,.295,0,0]],12,5)
      sweep(gold,2,[[.384,.596,.519,.012],[.532+i*.077,.807-i*.072,.502,.008],[x-.096,y-.132,.41,.005],[x,y,.295,0]],6,5)
    }
    for(const k of sides) {
      pipe(gold,.013,[.392,.42,.65],[.39+.142*k,.57,.618-.081*k],[.393,.751,.556])
      star(.393+k*.141,.57,.635-.083*k,.067)
    }
    gem(.391,.575,.598,.182)
    for(const k of sides) {
      sweep(red,0,[[0,.518,-.658,.026,.038],[k*.237,.565,-.666,.14,.069],
        [k*.341,.477,-.648,.12,.053],[k*.113,.455,-.658,.032,.036]])
      sweep(rose,0,[[0,.484,-.672,.045,.03],[k*.208,.263,-.89,.122,.042],
        [k*.398,-.13,-.829,.104,.04],[k*.514,-.438,-.71,.075,.03],[k*.462,-.596,-.72,0,0]])
    }
    gem(0,.514,-.716,.158);star(0,.514,-.816,.104)
    pipe(gold,.01,[-.977,.842,-.13],[-1,.693,-.086]);star(-1,.604,-.08,.13)
  } else {
    const m=shapes((c,...points)=>panel(c,metal(c),...points.map(([x,y,z])=>[x*.665,.367+(y-.79)*.662+.081*x,z*.69])))
    m.hat(()=>{},hat,false)
  }
  bone=4
  if(wings==='base'||wings==='dawn') {
    for(const k of sides) {
      const sunrise=wings==='dawn'
      for(let i=0;i<6;i++) {
        const x=2.114+.205*sin(i*.771)-i*.058,y=.574-i*.344
        sweep(sunrise?(i%2?0xffc870:0xff8063):(i%2?white:0xd8e9ff),0,[
          [k*.339,-1.26,-.65,.04,.041],[k*1.13,-.793-i*.111,-.985,.188,.076],
          [k*(x-.421),y-.51+.071*i,-1.249,.195-.01*i,.057],
          [k*(x-.116),y-.193+.032*i,-1.28,.082,.026],[k*x,y,-1.284,0,0]],10,4)
      }
      for(let i=0;i<4;i++) {
        const x=1.861-.088*i,y=.04-i*.32
        sweep(sunrise?0xffde99:cream,0,[[k*.31,-1.234,-.516,.057,.036],[k*.982,-.826-i*.118,-.732,.171,.061],
          [k*(x-.267),y-.395+i*.044,-.968,.145,.045],[k*x,y,-1.095,0,0]],12,4)
      }
      pipe(gold,.017,[k*.494,-1.11,-.426],[k*1,-.69,-.639],[k*1.44,-.437,-.86],[k*1.845,.023,-1.077])
      gem(k*1.461,-.479,-.798,.097)
    }
  } else if(wings==='sakura'||wings==='fern') {
    const blossom=wings==='sakura'
    for(const k of sides)for(let j=0;j<(blossom?5:3);j++) {
      const a=.936-j*(blossom?.372:.53),len=blossom?1.978:2.307-j*.28
      const leaf=(t,w,d)=>[k*(.433+t*cos(a)),-1.25+t*sin(a),-.745-t*.175-j*.057,w,d]
      sweep(blossom?j%2?0xff94bb:0xffcadb:j%2?0x50dca7:0x99e979,0,[leaf(0,.051,.024),
        leaf(len*.51,.251,.08),leaf(len*.794,blossom?.397:.267,.103),leaf(len,0,0)],16,6)
      const vein=[leaf(.31,.029,0),leaf(len*.56,.019,0),leaf(len*.914,0,0)]
      sweep(blossom?gold:light,2,vein.map(([x,y,z,r])=>[x,y,z+.112,r]))
    }
  } else shapes((c,...points)=>panel(c,metal(c),...points.map(([x,y,z])=>[.97*x,.894*y-.54,z-.92]))).wings(()=>{},wings)

  bone=0
  form(skin,1,[[0,-.89,0,.235,.186],[0,-.654,0,.138,.15],[0,-.297,.039,.16,.174]])
  form(trim,0,[[0,-.671,0,.171,.17],[0,-.597,0,.158,.163]])
  form(gold,2,[[0,-.618,0,.162,.166],[0,-.604,0,.162,.166]])
  form(dress,0,[[0,-1.802,-.025,.426,.28],[0,-1.56,0,.329,.241],[0,-1.34,0,.377,.269],
    [0,-1.062,.044,.462,.328],[0,-.848,0,.499,.265],[0,-.736,0,.26,.19]],36)
  for(const k of sides) {
    sweep(cream,0,[[k*.213,-.747,.089,.069,.053],[k*.225,-.951,.31,.135,.062],[k*.226,-1.2,.299,.098,.038],[k*.112,-1.601,.241,.036,.028]])
    pipe(gold,.015,[k*.335,-.776,.133],[k*.338,-1.04,.307],[k*.305,-1.27,.256],[k*.14,-1.57,.257])
  }
  for(let j=0;j<3;j++) {
    const y=-1.301-j*.103,z=.324-.027*j
    pipe(gold,.011,[-.128,y+.027,z],[0,y-.009,z+.011],[.128,y+.027,z]);oval(gold,2,0,y,z+.018,.025)
  }
  const collar=([x,y,z],a,t)=>[x,y-.111*(1-t)*cos(a*2),z]
  form(trim,0,[[0,-.94,0,.681,.442],[0,-.814,0,.606,.373],[0,-.717,0,.327,.248],[0,-.651,0,.169,.167]],40,collar)
  for(const [y,w,d] of [[-.956,.691,.453],[-.896,.68,.437]]) {
    form(gold,2,[[0,y,0,w,d],[0,y+.023,0,w-.003,d-.012]],40,([x,y,z],a)=>[x,y-.111*cos(a*2),z])
  }
  for(const k of sides) {
    sweep(coat==='base'?red:accent,0,[[0,-.913,.459,.015,.046],[k*.162,-.856,.463,.106,.071],
      [k*.264,-.831,.436,.121,.053],[k*.292,-.926,.42,.06,.024],[k*.175,-.957,.429,.021,.017]],12,4)
    sweep(coat==='base'?rose:accent,0,[[0,-.908,.418,.029,.018],[k*.112,-1.038,.473,.065,.021],
      [k*.21,-1.15,.42,.077,.019],[k*.217,-1.311,.322,.04,.012],[k*.255,-1.35,.305,0,0]])
    pipe(gold,.01,[k*.08,-.855,.498],[k*.192,-.792,.531],[k*.267,-.758,.441])
    star(k*.415,-.808,.35,.066)
  }
  gem(0,-.899,.538,.154,accent)
  form(leather,6,[[0,-1.724,0,.435,.322],[0,-1.571,0,.397,.296]],36)
  for(const [y,x,z] of [[-1.718,.443,.328],[-1.58,.404,.309]])form(gold,2,[[0,y,0,x,z],[0,y+.024,0,x,z]],36)
  gem(0,-1.647,.322,.108)

  const hem=({moon:-2.66,berry:-2.27,petal:-2.393,rain:-2.503,fleece:-2.461})[coat]||-2.357
  const pleat=([x,y,z],a)=>{
    const w=Math.min(1,Math.max(0,(-y-1.72)*1.5)),wave=1+w*(.059*cos(12*a)+.021*sin(6*a))
    return [x*wave,y+w*(.086*sin(3*a)-.055*cos(a*6)+.129*cos(a)),z*wave]
  }
  bone=9
  // The braid, piping and little stars follow the same fold as the skirt.
  for(const [y,tint,r] of [[hem-.175,navy,.849],[hem-.096,cream,.906],[hem,dress,.941]]) {
    form(tint,0,[[0,y,.025,r,.754],[0,y+.111,.023,r-.061,.706],[0,-1.929,.013,.573,.439],[0,-1.713,0,.412,.314]],72,pleat,3)
    form(tint===dress?gold:light,2,[[0,y-.006,.025,r+.01,.766],[0,y+.023,.025,r-.003,.755]],72,pleat)
  }
  form(gold,2,[[0,hem+.067,.025,.916,.74],[0,hem+.081,.025,.908,.737]],72,pleat)
  for(let i=-5;i<=5;i++) {
    const a=i*PI/6,pt=pleat([.931*sin(a),hem,.025+.757*cos(a)],a),[x,y,z]=pt
    if(coat==='berry'||coat==='fleece')oval(cream,0,x,y,z,.104,.092,.099)
    else if(coat==='petal')sweep(i%2?cream:accent,0,[[x*.47,-1.766,z*.47,.069,.052],[x*.87,y+.189,z*.89,.231,.096],[x,y-.124,z,0,0]])
    else if(Math.abs(i)<=3) {
      const seam=(u,h,w,d)=>pleat([w*sin(u),hem+h,.025+d*cos(u)],u)
      pipe(gold,.009,seam(a-.239,.083,.914,.746),seam(a,.198,.826,.663),seam(a+.239,.083,.914,.746))
      star(...seam(a,.142,.889,.735),.054)
    }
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
  sweep(leather,6,[[-.431,-.811,.34,.053,.025],[-.231,-1.104,.507,.049,.026],[.032,-1.373,.39,.049,.026],[.365,-1.651,.303,.048,.021],[.606,-1.895,.382,.05,.029]])
  const pouch=([x,y,z])=>[x,y-.262*(x-.643),z-.218*(x-.643)]
  form(leather,6,[[.649,-2.211,.455,0,0],[.649,-2.17,.455,.232,.126],[.649,-2.025,.455,.292,.147],
    [.649,-1.764,.439,.272,.147],[.649,-1.745,.43,0,0]],20,pouch)
  form(0xb95532,6,[[.65,-1.968,.509,.271,.133],[.65,-1.799,.482,.301,.155],[.65,-1.732,.471,.237,.123],[.65,-1.72,.456,0,0]],20,
    (p,a,t)=>pouch([p[0],p[1]+.164*(1-t)*Math.abs(sin(a)),p[2]]))
  pipe(gold,.017,...[[-.257,-1.824,.574],[-.137,-1.918,.631],[0,-1.97,.657],[.137,-1.918,.631],[.257,-1.824,.574]].map(([u,y,z])=>pouch([.65+u,y,z])))
  star(.65,-1.969,.69,.102)

  // Back of the shoulder strap, cape clasp and braided edging.
  sweep(leather,6,[[-.431,-.811,.34,.054,.028],[-.492,-.754,-.036,.055,.029],
    [-.39,-.908,-.344,.05,.032],[.098,-1.345,-.297,.054,.028],[.463,-1.693,-.186,.049,.03],
    [.59,-1.794,.138,.052,.028],[.606,-1.895,.382,.051,.031]])
  for(const k of sides) {
    pipe(gold,.016,[0,-.778,-.381],[k*.226,-.902,-.441],[k*.48,-.821,-.331])
    star(k*.237,-1.997,-.493,.097)
  }
  gem(0,-.897,-.476,.137);star(0,-.898,-.571,.096)
  for(const k of sides) {
    const back=!walking && k<0
    bone=back?5:6
    const x=back?-.46:k*.216,z=back?.123:walking?.042:.234
    const shin=(t,r)=>[x+(back?-.957:k*.117)*t,-3.035-(back?.585:1.291)*t,z-(back?.741:walking?.081:.371)*t,r]
    sweep(navy,0,[[k*.237,-1.96,.026,.232],[k*.25,-2.425,.113,.219],[x*.866,-2.842,z,.161],
      [x,-3,z,.133],shin(.054,.129),shin(.186,.146)],16,4)
    sweep(ink,6,[shin(.065,.139),shin(.14,.159),shin(.33,.151),shin(.769,.091),shin(1.02,.104)],16)
    sweep(0x733746,6,[shin(.198,.168),shin(.39,.146),shin(.811,.095),shin(1.034,.114)],16)
    for(const t of [.129,.215,.84])sweep(gold,2,[shin(t,t<.4?.174:.109),shin(t+.023,t<.4?.172:.112)],16,1)
    const [a,b,d]=shin(.203,.15);gem(a,b,d+.166,.096)
    const [u,y,v]=shin(1,.121)
    // The raised boot points back; both soles wrap around a rounded toe.
    const boot=([dx,dy,dz])=>{
      const angle=walking?0:back?-.829:.158
      return [u+dx*cos(angle)-dy*sin(angle),y+dy*cos(angle)+dx*sin(angle),v+dz]
    }
    form(leather,6,[[0,-.34,.142,.087,.092],[0,-.285,.106,.141,.221],[0,-.219,.078,.146,.231],
      [0,-.164,.006,.142,.158],[0,-.017,0,.119,.124],[0,.084,0,.097,.094]],18,boot)
    form(ink,6,[[0,-.361,.085,0],[0,-.334,.084,.133,.231],[0,-.291,.086,.144,.246]],18,boot)
    form(gold,2,[[0,-.311,.086,.146,.249],[0,-.286,.086,.144,.251]],18,boot)
    pipe(gold,.014,boot([-.129,-.159,.112]),boot([0,-.224,.321]),boot([.129,-.159,.112]))
    star(...boot([0,-.219,.331]),.054)
  }

  // Sleeves follow the two posed arms. The hand pivots at the glove cuff, not the shoulder.
  for(const k of sides) {
    const giving=k<0
    const elbow=walking?[k*.683,-1.501,.064]:giving?[-.794,-1.448,.198]:[.958,-1.365,.113]
    const wrist=walking?[k*.788,-2.096,.208]:giving?[-.865,-1.128,.762]:[1.31,-.774,.348]
    const sleeve=coat==='base'||coat==='apron'?cream:dress
    const upper=[[k*.422,-.818,.018,.141],[k*.599,-.918,.028,.224],[k*.69,-1.093,.048,.201]]
    const joint=(t,r)=>[...elbow.map((v,i)=>v+(wrist[i]-v)*t),r]
    const forearm=[joint(.409,.137),joint(.8,.081),joint(1,.08)]
    if(!walking && !giving) {
      // One uninterrupted sleeve around the waving elbow, with a rounded inside fold.
      bone=7
      sweep(sleeve,0,[...upper,[.797,-1.214,.074,.148],[.938,-1.302,.113,.131],joint(.27,.143),...forearm],16,5)
    } else {
      bone=walking?(giving?10:11):0
      sweep(sleeve,0,[...upper,[k*(walking?.665:.716),-1.207,.081,.135],[...elbow,.104]],14,4)
      bone=giving?8:7
      sweep(sleeve,0,[joint(-.103,.101),joint(.145,.164),...forearm],15,4)
    }
    sweep(trim,6,[joint(.39,.175),joint(.73,.121),joint(.971,.094)],15)
    for(const [t,r] of [[.39,.187],[.83,.126],[.955,.114]])sweep(gold,2,[joint(t-.042,r),joint(t,r)],15,1)
    const [a,b,d]=joint(.61,0);gem(a,b,d+.133,.077)
    if(walking) {
      sweep(cream,0,[joint(.94,.077),[k*.79,-2.169,.229,.087,.054],[k*.821,-2.248,.24,.099,.061],[k*.832,-2.298,.252,.082,.05]],12)
      for(let j=0;j<4;j++) {
        const x=k*(.824+.046*(j-1.5)),y=-2.46+.016*(j-1)**2
        sweep(white,0,[[x,-2.262,.246,.029],[x,-2.347,.274,.027],[x-k*.028,y,.321,.021],[x-k*.043,y-.012,.348,0]],7,2)
      }
      sweep(cream,0,[[k*.779,-2.161,.24,.036],[k*.709,-2.259,.31,.039],[k*.69,-2.326,.363,.025],[k*.699,-2.337,.367,0]],8)
    } else if(!giving) {
      sweep(cream,0,[joint(.894,.076),[1.329,-.726,.367,.082,.052],[1.345,-.617,.401,.11,.044],[1.353,-.54,.403,.086,.03]],12)
      for(let i=0;i<4;i++) {
        const u=i-1.5,top=[-.356,-.312,-.336,-.405][i],x=1.354+u*.054
        sweep(white,0,[[x,-.566,.406,.032],[x+u*.02,-.476,.426,.027],[x+u*.037-.021,top,.408,.02],[x+u*.037-.024,top+.016,.399,.001]],8,2)
      }
      sweep(cream,0,[[1.31,-.683,.394,.056],[1.22,-.596,.433,.044],[1.17,-.505,.453,.027],[1.168,-.488,.453,0]],8)
    } else {
      const p=(x,y,z=0)=>[-.947+x*.92-y*.169,-.975+x*.149+y*.967,.765-x*.321+z]
      panel(light,0,p(-.398,-.245),p(.398,-.245),p(.398,.245),p(-.398,.245))
      panel(cream,0,p(-.374,-.218,.012),p(.374,-.218,.012),p(.374,.218,.012),p(-.374,.218,.012))
      panel(white,0,p(-.386,.231,.021),p(0,-.068,.021),p(.386,.231,.021))
      for(const j of sides)pipe(brass,.009,p(.378*j,.218,.03),p(0,-.07,.03))
      oval(red,6,...p(0,-.035,.046),.089,.086,.023,14);star(...p(0,-.035,.074),.063)
      oval(cream,0,-.861,-1.182,.828,.129,.113,.086,14)
      for(let i=0;i<4;i++)sweep(white,0,[[-.923+.057*i,-1.231,.848,.036],[-.904+.053*i,-1.16,.92,.034],[-.879+.048*i,-1.077+i*.014,.896,.024],[-.874+.048*i,-1.06+i*.015,.887,0]],8,2)
    }
  }
  return {vertices:new Float32Array(verts),indices:new Uint16Array(indices)}
}

// Character-space origin is just above the collar. The eye, ear, tail and
// limb ranges keep the same pivots as the hand props in town-life.
const {sin,cos,PI}=Math
const ink=0x252039,cream=0xfff2d3,white=0xfffcf5,gold=0xffc765,wood=0x75404a
const rose=0xf97486,red=0xbc3544,navy=0x293763,green=0x207861,mint=0x73ead0
const residents={
  fox:[0xf58a45,red,cream,0x1fa697],rabbit:[0xfff4f1,0x598dd2,0xff9ca7,0x9f589b],
  cat:[0x51547b,0x167f85,cream,0xe69d36],bear:[0xb96842,0x6d54a2,0xffd36d,0x53cbb9],
  deer:[0xd88254,green,0xffdbaf,0x448a61],panda:[white,0xe76942,cream,0x975446],
  pup:[0xffc779,0x2566a7,white,0x5589b3],owl:[0x9470a6,navy,gold,0x53cbdc]
}
const sides=[-1,1]
export function companionArt({loft,ball,rod,pillar,box,jewel},face,range,paint) {
  function arc(color,x,y,z,r,start,end,width,n=10) {
    const p=i=>[x+r*cos(start+(end-start)*i/n),y+r*sin(start+(end-start)*i/n),z]
    for(let i=0;i<n;i++)rod(color,p(i),p(i+1),width,width,5)
  }
  function buddy(id,[fur,coat,trim,iris]) {
    const panda=id==='panda',owl=id==='owl',rabbit=id==='rabbit',pup=id==='pup'
    const fox=id==='fox',cat=id==='cat',bear=id==='bear',deer=id==='deer'
    const paw=panda?ink:fur
    paint(16)
    // Short muzzle, tapered jaw and a continuous brow rather than a sphere.
    loft(fur,[[0,-.43,.09,0],[0,-.382,.05,.35,.34],[0,-.272,.024,.615,.513],
      [0,-.099,0,.812,.659],[0,.184,0,.872,.713],[0,.481,-.009,.824,.692],
      [0,.724,-.033,.679,.598],[0,.921,-.047,.39,.357],[0,1.01,-.05,0]],24)
    for(const k of sides) {
      paint(22)
      if(panda||bear||rabbit) {
        const h=rabbit?.703:.279,y=rabbit?1.254:.887,x=k*(rabbit?.427:.589)
        ball(paw,x,y,-.071,.258,h,.193,14)
        ball(panda?0x594664:0xf29392,x,y,.03,.168,h*.77,.118,12)
        ball(0xffc9b3,x,y-.076,.104,.098,h*.45,.051,9)
      }else if(pup){
        loft(0xb36540,[[k*.878,-.165,.058,0],[k*.896,-.029,.032,.224,.235],
          [k*.867,.451,-.022,.217,.314],[k*.691,.811,-.06,.192,.231],[k*.484,.883,-.118,0]],14)
      }else if(deer){
        loft(fur,[[k*.507,.47,0,0],[k*.797,.667,-.056,.26,.148],[k*1.089,.92,-.047,0]],12)
        ball(0xffbd9a,k*.825,.706,.063,.159,.081,.045)
        rod(wood,[k*.34,.68,-.16],[k*.538,1.201,-.19],.098,.065)
        for(const [dx,dy] of [[.162,.212],[-.085,.282]]) {
          rod(wood,[k*.517,1.143,-.19],[k*(.525+dx),1.15+dy,-.168],.065,.047)
          ball(wood,k*(.525+dx),1.15+dy,-.168,.051)
        }
      }else{
        const tip=owl?1.013:fox?1.416:1.211
        loft(fur,[[k*.471,.499,0,.332,.295],[k*.582,.793,-.041,.268,.222],[k*.737,tip,-.064,0]],12)
        face(owl?gold:0xf79d93,[k*.407,.734,.182],[k*.777,.676,.129],[k*.711,tip-.119,.027])
        if(fox)loft(ink,[[k*.69,1.221,-.054,.097,.084],[k*.737,tip+.015,-.064,0]],9)
      }
      paint(16)
      if(fox||owl||cat)for(let j=0;j<2;j++) {
        loft(j?fur:cream,[[k*.604,-.218+j*.193,.203,0],[k*.701,-.132+j*.196,.188,.172,.113],[k*(.94+j*.052),-.013+j*.191,.134,0]],8)
      }
      if(panda||owl)ball(owl?cream:ink,k*.353,.252,.552,.329,.31,.154,16)
      if(deer||pup)for(let i=0;i<3;i++)ball(cream,k*(.582-.062*i),.546+.054*i,.473+.034*i,.043)
      // Iris, catchlights, lash and a darker lower pupil, all on the eyelid bone.
      const z=owl||panda?.712:.673,x=k*.321
      paint(24)
      ball(ink,x,.248,z,.151,.201,.085,16)
      ball(white,x,.243,z+.021,.136,.176,.086,14)
      ball(iris,x-k*.012,.252,z+.045,.111,.164,.085,14)
      ball(ink,x-k*.012,.278,z+.091,.079,.129,.055,12)
      ball(white,x-.043,.337,z+.141,.038,.042,.021)
      ball(cream,x+.036,.157,z+.131,.019)
      rod(ink,[x+.101*k,.369,z+.035],[x+.192*k,.427,z+.01],.032,.003)
      paint(25);ball(rose,k*.551,.011,.543,.105,.043,.038)
      paint(16)
      if(cat||owl)arc(gold,x,.24,z+.107,.222,0,PI*2,.016,18)
      if(!owl) {
        ball(cream,k*.111,-.084,.621,.222,.166,.126,12)
        arc(wood,k*.063,-.048,.754,.066,PI+.13,2*PI-.14,.012,6)
      }
      if(cat||fox)for(const j of [-1,1])rod(ink,[k*.478,-.08,.591],[k*.897,-.064+j*.089,.492],.011,.002,4)
    }
    if(cat||owl)rod(gold,[-.112,.252,.811],[.112,.252,.811],.022)
    if(owl)jewel(0,.008,.733,.171,0xffb237)
    else {ball(rabbit?rose:ink,0,.011,.755,.087,.057,.057);ball(white,-.022,.032,.808,.016)}
    for(const k of sides) {
      paint(k<0?17:18)
      rod(navy,[k*.22,-.94,0],[k*.24,-2.09,0],.168,.124,10)
      pillar(wood,k*.24,-2.159,0,.163,.439,.178,10)
      pillar(gold,k*.24,-1.793,0,.187,.043,.185,10)
      ball(wood,k*.241,-2.133,.077,.19,.156,.255,12)
      ball(ink,k*.241,-2.238,.071,.196,.072,.262,10)
      paint(k<0?19:20)
      rod(coat,[k*.26,-.38,0],[k*.769,-.659,.13],.161,.201,12)
      rod(trim,[k*.574,-.544,.085],[k*.723,-.639,.117],.197,.21,12)
      rod(gold,[k*.695,-.62,.109],[k*.731,-.641,.119],.216,.214,12)
      ball(paw,k*.836,-.69,.16,.172,.169,.178,12)
      ball(cream,k*.839,-.703,.302,.089,.096,.05)
    }
    paint(16)
    const skirt=rabbit||deer
    loft(coat,[[0,-1.517,0,skirt?.638:.566,.508],[0,-1.236,0,.5,.467],[0,-.955,0,.417,.386],
      [0,-.584,0,.483,.411],[0,-.304,0,.31,.277]],24,skirt?.082:0)
    pillar(gold,0,-1.521,0,skirt?.691:.568,.048,skirt?.674:.549,24)
    pillar(wood,0,-1.159,0,.497,.112,.48,16);jewel(0,-1.103,.5,.097)
    loft(trim,[[0,-.693,0,.561,.506],[0,-.462,0,.518,.491],[0,-.342,0,.399]],20)
    for(const k of sides) {
      rod(gold,[k*.369,-.691,.378],[0,-.87,.457],.021,.015)
      ball(fox||pup?red:coat,k*.107,-.664,.52,.151,.081,.052)
    }
    jewel(0,-.671,.577,.118,iris);ball(gold,0,-.925,.448,.036)
    paint(21)
    if(cat||fox) {
      const colors=fox?[fur,fur,cream]:[fur,fur,ink]
      const path=[[0,-1.27,-.36],[.336,-1.265,-.793],[.741,-.865,-.896],[.958,-.488,-.828]]
      for(let i=0;i<3;i++) {
        const r=fox?[.127,.28,.221,0]:[.094,.094,.084,.047]
        rod(colors[i],path[i],path[i+1],r[i],r[i+1],10);ball(colors[i],...path[i],r[i])
      }
    } else ball(rabbit||deer?cream:paw,0,-1.319,-.517,.234,.234,.198,12)
    paint(16)
    // Occupational silhouettes remain recognizable from the chase camera.
    if(fox||pup){
      pillar(navy,0,.814,0,.6,.157,.604,20)
      loft(pup?cream:red,[[0,.922,0,.6],[0,1.097,0,.657],[0,1.189,.026,.298],[0,1.198,0,0]],20)
      ball(navy,0,.84,.46,.47,.058,.294,12);jewel(0,1.01,.623,.149)
    }else if(panda){
      pillar(cream,0,.8,0,.482,.261,.453,16)
      for(let i=0;i<6;i++)ball(white,.317*sin(i*PI/3),1.191,.317*cos(i*PI/3),.299,.32,.299,12)
      box(cream,0,-1.112,.489,.619,.709,.111);box(red,0,-1.221,.547,.412,.265,.046);jewel(0,-1.174,.584,.078)
    }else if(owl){
      loft(navy,[[0,.78,0,.819],[0,.844,0,.81],[0,.913,0,.52],[-.082,1.236,0,.283],[-.492,1.393,0,0]],20)
      pillar(gold,0,.864,0,.593,.086,.548,18);jewel(-.471,1.314,0,.125)
    }else if(rabbit||deer){
      for(let j=0;j<5;j++)ball(rabbit?rose:white,-.493+.137*sin(j*PI*.4),.784+.137*cos(j*PI*.4),.436,.104,.106,.059)
      ball(gold,-.493,.784,.491,.094)
    }else if(bear){
      ball(green,0,.836,-.036,.673,.298,.582,16)
      pillar(wood,0,.784,0,.745,.074,.795,20)
      rod(cream,[.297,.809,.504],[.591,1.339,.401],.092,.002);jewel(.31,.891,.581,.135)
    }else {
      for(let i=-1;i<=1;i++)ball(cream,i*.139,.774-.071*Math.abs(i),.465,.068,.116,.038)
    }
    box(wood,0,-.868,-.493,.709,.539,.219)
    box(trim,0,-.751,-.614,.742,.246,.066)
    for(const k of sides)box(gold,k*.253,-.914,-.643,.039,.414,.051)
    jewel(0,-.86,-.677,.113)
  }
  return Object.fromEntries(Object.entries(residents).map(([id,palette])=>[id,range(()=>buddy(id,palette))]))
}

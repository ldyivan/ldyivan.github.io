// First and third handmade exchanges; the story's final choice gives the third keepsake.
export const exchanges={
  fox:[['postbox','枫叶信箱','写给明天'],['plane','乘风纸飞机','一路顺风']],
  rabbit:[['lens','晨雾镜头','收好清晨'],['frame','樱木相框','定格花期']],
  cat:[['inkpot','松烟墨水','落笔生花'],['scroll','月白手卷','展卷有光']],
  bear:[['tent','松林帐篷','山间一夜'],['peak','雪峰摆件','一起登顶']],
  deer:[['watering','青铜水壶','留一滴露'],['daisy','金心雏菊','向阳而生']],
  panda:[['bread','蜂蜜吐司','温暖出炉'],['cake','莓果蛋糕','分你一半']],
  pup:[['boat','远航帆船','顺着潮汐'],['beacon','港湾灯塔','等你归来']],
  owl:[['orb','星云水晶球','星河入梦'],['crescent','弯月吊灯','长夜常明']]
}

// The cabinet's brass plinths share a local origin, with the bottom at y = 0.
export function keepsake(id,{ball,box,rod,loft,pillar,jewel}) {
  const gold=0xffc45a,ivory=0xffefc7,teal=0x228283,sky=0x93e2ed,red=0xdc4859,ink=0x403554,wood=0x975044,green=0x67a955,pink=0xff8caa,blue=0x526bc1
  const sides=[-1,1]
  // A dark enamel foot and a scalloped gilt rim frame the collection in the cabinet.
  pillar(ink,0,-.013,0,.424,.049,.407,18)
  pillar(gold,0,.027,0,.418,.028,.406,18)
  for(const k of sides)jewel(.215*k,.052,.353,.055,sky)
  if(id==='fox') {
    pillar(red,0,0,0,.38,.18);pillar(gold,0,.18,0,.34,.13,.17)
    pillar(wood,0,.31,0,.13,.41);ball(wood,0,.71,0,.237);jewel(0,.71,.24,.1)
  } else if(id==='rabbit'||id==='frame') {
    box(id==='rabbit'?ink:wood,0,.49,0,.92,.96,.17);box(sky,0,.49,.1,.76,.58,.05)
    for(let i=0;i<5;i++) {
      if(id==='rabbit')for(const y of [.1,.88])box(ivory,-.32+i*.16,y,.11,.093,.08,.028)
      ball(pink,.146*Math.sin(i*1.26),.49+.146*Math.cos(i*1.26),.16,.1)
    }
    for(const k of sides)box(gold,k*.404,.49,.091,.023,.937,.032)
    ball(gold,0,.49,.225,.083)
    if(id==='frame')for(const k of sides)jewel(k*.38,.89,.15,.109)
  } else if(id==='cat') {
    box(blue,0,.52,0,.53,1.04,.12)
    for(const k of sides)box(gold,k*.21,.52,.076,.023,1.04,.03)
    ball(gold,0,.77,.153,.123);pillar(gold,0,.41,.1,.233,.32,.121);ball(ivory,0,.38,.16,.085)
  } else if(id==='bear') {
    ball(gold,0,.45,0,.454,.454,.11,18);ball(blue,0,.45,.056,.379,.379,.092,18)
    for(let i=0;i<12;i++)jewel(.308*Math.sin(i*.524),.45+.308*Math.cos(i*.524),.146,i%3?.029:.055)
    ball(gold,0,.94,0,.102);jewel(0,.45,.16,.32,ivory);jewel(0,.59,.22,.18,red)
  } else if(id==='deer'||id==='watering') {
    pillar(teal,0,0,0,.32,.46,.28);pillar(gold,0,.44,0,.305,.06)
    if(id==='deer') {
      for(const k of [-1,0,1]){rod(green,[0,.45,0],[k*.29,.9-k*k*.17,0],.025);ball(k?green:gold,k*.29,.9-k*k*.17,0,.14,.18,.14)}
    } else {
      rod(teal,[-.21,.18,0],[-.53,.62,0],.08,.13)
      for(const k of sides)rod(gold,[.22,.26+k*.21,0],[.5,.26,0],.053)
    }
  } else if(id==='panda'||id==='cake'||id==='bread') {
    if(id==='panda') {
      pillar(ivory,0,0,0,.29,.54,.385);pillar(red,0,.35,0,.37,.095,.39)
      ball(ivory,.328,.31,0,.218,.19,.078);pillar(wood,0,.546,0,.32,.02);jewel(0,.235,.36,.11)
    } else if(id==='cake') {
      pillar(pink,0,0,0,.43,.48);pillar(ivory,0,.46,0,.445,.16)
      for(const k of [-1,0,1])ball(red,k*.22,.73,0,.11,.16,.11)
      for(let i=0;i<12;i++)ball(ivory,.381*Math.sin(i*.524),.459,.381*Math.cos(i*.524),.092,.107,.092,7)
    } else {
      box(gold,0,.39,0,.69,.73,.34);box(ivory,0,.39,.179,.56,.56,.04)
      for(const k of sides)ball(gold,k*.156,.75,0,.252,.19,.2)
      box(gold,0,.45,.23,.22,.15,.05)
    }
  } else if(id==='pup'||id==='boat'||id==='plane') {
    if(id==='pup') {
      for(let i=0;i<12;i++){const a=i*Math.PI/6;ball(i%3?ivory:red,.33*Math.cos(a),.46+.33*Math.sin(a),0,.15)}
    } else if(id==='boat') {
      loft(wood,[[0,0,0,.3,.11],[0,.26,0,.54,.24]],8);pillar(gold,0,.23,0,.03,.79)
      for(const k of sides)loft(k<0?ivory:red,[[k*.21,.29,0,.19,.072],[k*.04,k<0?.99:.78,0,0]],6)
    } else {
      pillar(gold,0,0,0,.048,.5)
      for(const k of sides)loft(k<0?sky:ivory,[[k*.35,.32,0,.23,.14],[0,.98,0,0]],5)
    }
  } else if(id==='owl'||id==='beacon') {
    if(id==='owl') {
      ball(ink,0,.5,0,.412,.49,.29);jewel(0,.43,.31,.12)
      for(const k of sides){ball(gold,k*.17,.62,.273,.18,.18,.07);ball(ink,k*.17,.62,.33,.109)}
    } else {
      pillar(ivory,0,0,0,.29,.66,.195);pillar(red,0,.29,0,.26,.145,.233)
      pillar(gold,0,.66,0,.222,.26);pillar(red,0,.92,0,.3,.218,.012)
    }
  } else if(id==='postbox') {
    pillar(wood,0,0,0,.075,.58);box(red,0,.65,0,.736,.49,.48);ball(red,0,.89,0,.366,.19,.237)
    box(ink,0,.74,.25,.51,.09,.03);box(ivory,0,.546,.25,.28,.103,.05)
  } else if(id==='lens'||id==='inkpot') {
    pillar(ink,0,0,0,.344,.45);pillar(gold,0,.352,0,.36,.1)
    if(id==='lens') {pillar(ink,0,.45,0,.31,.25,.422);ball(sky,0,.69,0,.42,.166,.42)}
    else {rod(ivory,[0,.45,0],[.38,1.15,0],.111,.017);jewel(0,.19,.34,.14,blue)}
  } else if(id==='scroll') {
    box(ivory,0,.51,0,.74,.92,.12)
    for(const k of sides)rod(wood,[-.49,.51+k*.44,0],[.49,.51+k*.44,0],.078)
    for(let j=0;j<4;j++)box(ink,0,.37+j*.098,.09,.474,.03,.022)
  } else if(id==='tent'||id==='peak') {
    const tent=id==='tent'
    pillar(tent?gold:blue,0,0,0,.59,.93,0,tent?4:7)
    if(tent)loft(red,[[0,0,.37,.21,.15],[0,.62,.16,0]],5)
    else pillar(ivory,0,.54,0,.26,.43,0,7)
  } else if(id==='daisy') {
    pillar(green,0,0,0,.045,.71)
    for(let i=0;i<7;i++)ball(ivory,.26*Math.cos(i*.898),.68+.26*Math.sin(i*.898),0,.154)
    ball(gold,0,.68,.088,.187)
  } else if(id==='orb') {
    pillar(gold,0,0,0,.34,.21,.23);ball(blue,0,.58,0,.44,.44,.44,18);jewel(0,.58,.44,.24,ivory)
    for(let j=0;j<12;j++) {
      const p=i=>[.512*Math.sin(i*.524),.58+.193*Math.sin(i*.524),.486*Math.cos(i*.524)]
      rod(gold,p(j),p(j+1),.017)
    }
  } else if(id==='crescent') {
    for(let i=-4;i<=4;i++)ball(gold,-.34*Math.cos(i*.56),.53+.382*Math.sin(i*.56),0,.178-Math.abs(i)*.026)
    jewel(.19,.52,0,.213,sky)
  }
}

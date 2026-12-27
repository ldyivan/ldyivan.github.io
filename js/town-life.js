// Hand props live in the actor's local frame, with their grips at the origin.
export function workTools({box,ball,rod,pillar,jewel},face,range,paint) {
  const gold=0xffbd54,cream=0xfff4cb,wood=0x98503c,red=0xdf5151,teal=0x1c8f84,navy=0x253956,blue=0x7bedff
  paint(27)
  const tools={
    mail:range(()=>{
      box(cream,0,0,0,.89,.55,.053)
      for(const k of [-1,1])rod(wood,[k*.43,.25,.036],[0,-.04,.036],.015)
      for(const k of [-1,1])rod(gold,[k*.436,-.261,.031],[k*.11,.011,.031],.01)
      ball(red,0,-.058,.056,.092,.092,.03);jewel(0,-.057,.093,.062)
    }),
    photo:range(()=>{
      box(navy,0,0,0,.85,.44,.26);box(gold,0,.1,.01,.87,.07,.28)
      box(cream,-.25,.242,0,.21,.103,.16)
      ball(gold,0,-.018,.135,.2,.2,.099);ball(navy,0,-.018,.19,.169,.169,.099)
      ball(blue,-.044,.04,.27,.06,.059,.032)
      for(const k of [-1,1])box(wood,k*.348,0,.136,.103,.396,.044)
      pillar(gold,.26,.208,0,.083,.079)
      paint(28);jewel(-.23,.28,.16,.21,cream);paint(27)
    }),
    book:range(()=>{
      for(const k of [-1,1]) {
        face(teal,[0,-.33,.18],[k*.52,-.33,-.08],[k*.52,.35,-.08],[0,.35,.18])
        for(const y of [-.27,.27])rod(gold,[0,y,.19],[k*.51,y,-.07],.023)
        rod(cream,[0,.32,.13],[k*.48,.32,-.13],.043)
        for(const j of [-1,0,1])rod(gold,[k*.088,.139*j,.144],[k*.417,.139*j,-.013],.008)
      }
      box(wood,0,0,.175,.11,.68,.09);jewel(.21,.01,.1,.13)
    }),
    map:range(()=>{
      box(cream,0,0,0,.96,.7,.055)
      for(const k of [-1,1])pillar(wood,k*.5,-.41,0,.052,.82)
      for(let i=0;i<8;i++)ball(teal,i*.09-.37,.12*Math.sin(i),.033,.026)
      for(const k of [-1,1])box(gold,0,k*.304,.036,.922,.013,.018)
      jewel(.32,.17,.049,.119,red)
    }),
    water:range(()=>{
      pillar(teal,0,-.29,0,.32,.57);pillar(gold,0,.22,0,.33,.065)
      for(const k of [-1,1])rod(wood,[k*.29,.18,0],[0,.51,0],.045)
      rod(teal,[0,-.17,.19],[0,.12,.79],.11,.075);rod(gold,[0,.12,.79],[0,.13,.91],.09,.18)
      pillar(gold,0,-.274,0,.331,.059)
      for(const k of [-1,1])jewel(k*.19,.011,.25,.087,cream)
      paint(29)
      for(let i=0;i<4;i++)ball(blue,0,-i*.33,1.03,.055,.092,.053,6)
      paint(27)
    }),
    dough:range(()=>{
      box(wood,0,-.29,0,1.13,.086,.72);box(gold,0,-.24,.01,1.14,.035,.74)
      paint(30);ball(cream,0,-.05,0,.47,.27,.31,12)
      for(const k of [-1,0,1])rod(0xe6b779,[k*.19-.067,.09,.25],[k*.19+.067,.212,.083],.014)
      paint(27)
    }),
    fish:range(()=>{
      rod(wood,[0,-.21,-.18],[.38,1.22,2.12],.056,.028)
      rod(gold,[.38,1.22,2.12],[.46,1.32,2.54],.04,.02)
      rod(cream,[.46,1.32,2.54],[.46,-1.39,2.54],.011)
      ball(gold,.109,.19,.401,.129,.117,.069);ball(navy,.109,.19,.461,.077,.074,.054)
      ball(red,.46,-1.35,2.54,.09,.16,.09);pillar(cream,.46,-1.37,2.54,.097,.05)
    }),
    tea:range(()=>{
      pillar(cream,0,-.16,0,.16,.31,.22);pillar(gold,0,.14,0,.23,.038)
      pillar(wood,0,.178,0,.188,.008);pillar(gold,0,-.151,0,.17,.041)
      for(const k of [-1,1])rod(cream,[k*.21,.092,0],[k*.27,.172,0],.029)
      for(const k of [-1,1])rod(gold,[.18,k*.105,0],[.31,0,0],.034)
      jewel(0,.014,.21,.085,teal)
    }),
    scope:range(()=>{
      const axis=t=>[.15,.25+t*.35,t]
      rod(navy,axis(-.14),axis(1.15),.12,.25)
      for(const t of [0,.54,1.1])rod(gold,axis(t),axis(t+.1),.17+t*.1)
      rod(blue,axis(1.2),axis(1.22),.203);ball(cream,.094,.703,1.225,.047)
      rod(wood,axis(.29),axis(.53),.209,.231)
    })
  }
  paint(0)
  return tools
}

const jobs={送信:'mail',取信:'mail',拍照:'photo',整理相片:'photo',赏花:'photo',收书:'book',找书签:'book',读夜书:'book',理书:'book',
  看船:'map',赶集:'map',画地图:'map',看地图:'map',浇水:'water',采花:'water',画花谱:'book',揉面:'dough',送面包:'dough',
  钓鱼:'fish',晒渔网:'fish',校星表:'scope',看云:'scope',记星历:'book',查星图:'book'}

// One pose per visible actor, not per vertex. Time is frozen in quiet mode.
export function animateActor(gl,u,p,time) {
  const {sin,cos}=Math
  const act=p.cheer>0 ? 'happy' : p.action
  const t=time ? time+(p.index||0)*1.72 : 0
  const beat=sin(t*3),blink=time ? Math.max(0,1-Math.abs(t%4.6-3.4)*11) : 0
  let left=0,right=0,reach=0,sit=0,eyes=blink,blush=0,lean=0,lift=0
  const job=act==='tea' ? 'tea' : !act&&!p.visiting&&!p.steps?.length&&p.gait<.12&&jobs[p.goal?.activity]
  if(act==='wave') {
    right=1.96+.36*sin(t*10);lean=-.075
  } else if(act==='happy') {
    left=right=1.76+.22*beat;eyes=1;blush=.8;lift=.27*Math.abs(sin(t*6))
  } else if(act==='shy') {
    left=right=-.57;reach=2.04;eyes=.76;blush=1;lean=.115+.055*beat
  } else if(act==='sleep') {
    eyes=1;left=right=-.39;reach=1.16
  } else if(act==='aquarium') {
    lean=.09*sin(t*1.25);right=.97+.08*beat
  } else if(act==='sit') {
    sit=1;left=right=-.42;reach=.92
  } else if(job) {
    left=right=-.6;reach=1.25;let tilt=0,phase=0
    if(job==='tea') {
      const sip=Math.max(0,sin(t*1.6))
      reach=1.09+.85*sip;tilt=-.43*sip;eyes=Math.max(eyes,sip*sip)
    }
    if(job==='mail') {tilt=.15*beat;reach+=.21*beat}
    if(job==='book'||job==='map') {tilt=.28+.09*beat;lean=.045*sin(t*1.7)}
    if(job==='photo') {phase=Math.max(0,sin(t*2));reach+=.85*phase;phase=Math.max(0,phase*24-23)}
    if(job==='water') {tilt=.47+.46*beat;reach+=.21*beat;phase=t*1.5}
    if(job==='dough') {phase=.5+.5*sin(t*6);reach=1.17-.34*phase}
    if(job==='fish') {tilt=-.11-.1*beat;reach+=.11*beat}
    if(job==='scope') {reach=1.86+.09*beat;tilt=-.14+.12*beat}
    const grip=job==='dough' ? 1 : reach
    if(u.tool)gl.uniform4f(u.tool,-.38-.65*cos(grip)+.16*sin(grip),.65*sin(grip)+.16*cos(grip)+.18,tilt,phase)
  }
  gl.uniform1f(u.sleeping,Number(act==='sleep'))
  gl.uniform4f(u.pose,left,right,reach,sit)
  gl.uniform4f(u.expression,eyes,blush,lean,lift)
  return job
}

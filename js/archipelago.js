// Shared by the WebGL map and the offline cover painter. +Y up, +Z towards the reader.
// Each model is a single interleaved buffer. Bake the cel tones in model space once.
const { sin, cos, PI } = Math
const tau = PI * 2
const ink = 0x293455, plum = 0x543e60, timber = 0x75444a, copper = 0xc26a44
const gold = 0xffc25c, light = 0xffefad, ivory = 0xfff5df, rose = 0xeb5556
const tide = 0x11868e, mint = 0x42d8b7, blue = 0x326491, night = 0x264368
const leaf = 0x44ac69, lime = 0x9ada5f, pine = 0x227d62, shadow = 0x436964
const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]]
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]
const unit = v => { const n = Math.hypot(...v) || 1; return v.map(x => x/n) }

// The offline painter and the town share silhouettes, not a rendering context.
export function shapes(face, smooth=false) {
  // Loft a silhouette from bottom to top, allowing off-centre rings and folded hems.
  function loft(c, rows, count = 12, fold = 0, radii) {
    let prev
    for (const [j,[x,y,z,rx,rz=rx]] of rows.entries()) {
      const row = []
      for (let i=0; i<count; i++) {
        const a = tau*i/count, f = 1 + (i%2 ? fold : 0)
        const point=[x+sin(a)*rx*f, y, z+cos(a)*rz*f]
        // Keep the curved normal independent of triangle count. Flat caps and
        // deliberately folded fabrics keep their own planar normals.
        if(smooth && radii) {
          const b=PI*(j/(rows.length-1)-.5)
          point.push(sin(a)*cos(b)/radii[0],sin(b)/radii[1],cos(a)*cos(b)/radii[2])
        } else if(smooth && !fold && count>=9 && rx>0 && rz>0) {
          const lo=rows[j-1]?.[1]!==y && rows[j-1] || rows[j]
          const hi=rows[j+1]?.[1]!==y && rows[j+1] || rows[j]
          const rise=hi[1]-lo[1]
          if(rise)point.push(sin(a)*rz/rx,(lo[3]-hi[3])/rise,cos(a))
        }
        row.push(point)
      }
      if (prev) for (let i=0; i<count; i++) {
        const j = (i+1)%count
        if (rx === 0) face(c,prev[i],prev[j],row[j])
        else if (prev[i][0] === prev[j][0] && prev[i][2] === prev[j][2]) face(c,prev[i],row[j],row[i])
        else face(c,prev[i],prev[j],row[j],row[i])
      }
      prev = row
    }
  }
  function ball(c,x,y,z,w,h=w,d=w,n=9) {
    const rings = [], steps = Math.max(3,Math.round(n/2))
    for (let i=0; i<=steps; i++) {
      const a = PI*(i/steps-.5), k = i===0 || i===steps ? 0 : cos(a)
      rings.push([x,y+h*sin(a),z,w*k,d*k])
    }
    loft(c,rings,n,0,[w,h,d])
  }
  function pillar(c,x,y,z,r,h,t=r,n=12) {
    loft(c,[[x,y,z,0],[x,y,z,r],[x,y+h,z,t],[x,y+h,z,0]],n)
  }
  function rod(c,a,b,r,s=r,n=6) {
    const axis = unit(sub(b,a)), u = unit(cross(axis,Math.abs(axis[2])<.8 ? [0,0,1] : [0,1,0])), v = cross(axis,u)
    const ring = (p,rad,angle) => p.map((x,i) => x+rad*(u[i]*cos(angle)+v[i]*sin(angle)))
    let p=ring(a,r,0), q=ring(b,s,0)
    for (let i=1; i<=n; i++) {
      const m=ring(a,r,tau*i/n), k=ring(b,s,tau*i/n)
      face(c,p,m,k,q)
      face(c,b,q,k)
      p=m; q=k
    }
  }
  function box(c,x,y,z,w,h,d) {
    const corners = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v]) => [x+u*w/2,y+v*h/2,z+d/2])
    const back = corners.map(([a,b])=>[a,b,z-d/2])
    face(c,...corners)
    for(let i=0; i<4; i++) {
      const j = (i+1)%4
      face(c,corners[i],back[i],back[j],corners[j])
    }
    face(c,...back.reverse())
  }
  function jewel(x,y,z,r,c=gold) {
    loft(c,[[x,y-r,z,0],[x,y,z,r*.67,r*.41],[x,y+r,z,0]],6)
  }
  function wing(x,y,z,side) {
    for (let i=0; i<4; i++) {
      const u = x+side*(1.09-i*.122), v = y+.815-i*.273
      const base = [x,y-.2,z], tip = [u,v,z-.32], mid=[u-side*.26,v-.21,z-.05]
      face(0xaddef2,base,mid,tip)
      face(ivory,base,tip,[u-side*.22,v+.01,z+.03])
      rod(i===0 ? gold : ivory,[x,y-.1,z],tip,.082,.006)
    }
    jewel(x,y,z+.04,.14)
  }

  function courier(part, dressed=true) {
    const rig = part || (() => {})
    const hair = 0xfff1d6, strand = 0xf0bc99, skin = 0xffd1b3, dress = 0x197d87
    // Boots, short riding coat and its pleated petticoat.
    for (const side of [-1,1]) {
      rig(side < 0 ? 1 : 2)
      const hip=[side*.19,-.94,0], knee=[side*.24,part ? -1.56 : -1.33,.06], foot=[side*.28,part ? -2.16 : -1.75,part ? 0 : side*.18-.12]
      rod(ink,hip,knee,.14,.105,10)
      rod(timber,knee,foot,.135,.11,10)
      rod(gold,knee,[knee[0],knee[1]-.07,knee[2]],.149)
      ball(timber,foot[0],foot[1],foot[2]+.06,.14,.119,.21)
      ball(ink,foot[0],foot[1]-.07,foot[2]+.06,.15,.067,.22)
      jewel(foot[0],foot[1]+.08,foot[2]+.139,.055)
      rig(side < 0 ? 3 : 4)
      const hand=[side*.83,-.66,.24]
      ball(skin,...hand,.109,.099,.112)
    }
    rig(0)
    // Warm ivory hair and the face. Eyes are inlaid, not a screen-facing decal.
    ball(strand,0,.3,-.14,.835,.79,.72,24)
    ball(skin,0,.29,.075,.674,.63,.6,32)
    for (const side of [-1,1]) {
      const x = side*.282
      rig(8)
      ball(0x442d44,x,.238,.654,.164,.211,.071,16)
      ball(ivory,x,.211,.663,.159,.19,.071,16)
      rig(10)
      ball(0x18354b,x-side*.015,.231,.683,.124,.181,.078,16)
      ball(0x15a8a2,x-side*.015,.179,.734,.098,.119,.038,14)
      ball(0x154258,x-side*.015,.248,.755,.065,.1,.022,12)
      ball(0xffffff,x-.047,.32,.77,.044,.047,.018)
      ball(0xfcffd0,x+.029,.131,.774,.023)
      rig(8)
      rod(0x442d44,[x+side*.085,.363,.673],[x+side*.22,.398,.6],.043,.001)
      rig(9)
      ball(0xff9486,side*.428,.047,.561,.102,.039,.044)
      rig(6)
      // Long curling twin tails, the smaller locks curling in the opposite direction.
      for (let j=0; j<3; j++) {
        const u = .69+j*.134, v = -.39-j*.125
        loft(j===2 ? strand : hair,[[side*(u+.43),v-.54,.04,0],[side*(u+.19),v-.44,.04,.12],
          [side*(u+.04),v-.12,-.16,.215],[side*(u+.24),v+.35,-.35,.226],
          [side*(u+.11),.41,-.32,.22],[side*.64,.73,-.23,.085]],10)
      }
      rig(0)
      ball(dress,side*.796,.4,-.16,.21,.22,.25)
      loft(hair,[[side*.5,-.38,.49,0],[side*.65,-.13,.42,.107],[side*.71,.246,.35,.156],
        [side*.62,.79,.3,.205],[side*.33,.98,.21,.15]],12)
      jewel(side*.721,-.128,.554,.166,gold); jewel(side*.721,-.13,.604,.094,tide)
    }
    if (part) {
      rig(11)
      // From the chase camera the back of the hat, mail bag and silk tails tell the story.
      for (let i=-3;i<=3;i++) {
        const x=i*.182, z=-.83+x*x*.62
        loft(i%2 ? hair : 0xffdbb6,[[x-.09,-.445+Math.abs(i)*.047,z+.32,0],
          [x,-.19,z+.079,.147,.113],[x,.21,z,.176,.119],[x*.9,.63,z+.05,.159,.12],[x*.65,.88,z+.24,.142]],10)
      }
      box(timber,0,-.687,-.442,.709,.529,.288)
      box(copper,0,-.609,-.598,.739,.289,.089)
      for (const k of [-1,1]) {
        box(gold,k*.26,-.691,-.637,.053,.508,.033)
        ball(gold,k*.26,-.81,-.663,.042)
      }
      jewel(0,-.716,-.68,.144)
      rig(0)
    }
    for (const k of [-1,1]) rod(0x99464c,[0,-.073,.592],[k*.074,-.039,.603],.015,.009)
    for (let i=-3; i<=3; i++) {
      const x=i*.176, z=.69-.64*x*x
      loft(i%2 ? hair : 0xffdbb6,[[x+.081,.414+Math.abs(i%2)*.119,z,0],[x,.655,z-.06,.159,.118],
        [x*.83,.85,z-.174,.17],[x*.46,.991,.25,.17]],12)
    }
    // Keep standalone cover artwork dressed; the town draws swappable ranges.
    if(dressed) {coat(rig); wings(rig); hat(rig,'base',!!part)}
  }

  function coat(rig,id='base') {
    const berry=id==='berry', moon=id==='moon'
    const [dress,trim,hem,width]={
      base:[0x197d87,night,-1.115,.65],berry:[0xdc375b,ivory,-1.31,.81],moon:[0x6250c5,0x8fefff,-1.57,.74],
      mariner:[blue,ivory,-1.22,.74],apron:[pine,lime,-1.43,.77],mantle:[0xa33141,rose,-1.33,.61],
      fleece:[0x68a7dc,ivory,-1.43,.72],parade:[night,rose,-1.22,.61],rain:[0xffbb28,tide,-1.47,.72],petal:[0xf886b4,leaf,-1.53,.89]
    }[id]
    for(const side of [-1,1]) {
      rig(side<0 ? 3 : 4)
      rod(id==='base'||id==='apron' ? ivory : dress,[side*.25,-.38,0],[side*.69,-.59,.15],.128,.185,10)
      rod(trim,[side*.61,-.56,.14],[side*.74,-.62,.18],.188,.195,10)
      rod(gold,[side*.71,-.61,.18],[side*.742,-.622,.185],.199)
    }
    rig(0)
    loft(ivory,[[0,hem-.075,0,width-.07,width-.16],[0,-.82,0,.32]],32,.1)
    loft(dress,[[0,hem,0,width,width-.12],[0,-.66,0,.29],[0,-.39,0,.34],[0,-.21,0,.21]],32,.11)
    loft(gold,[[0,hem-.015,0,width+.01,width-.11],[0,hem+.035,0,width-.02,width-.13]],32,.11)
    pillar(timber,0,-.79,0,.407,.12,.34,20)
    jewel(0,-.74,.422,.084)
    loft(trim,[[0,-.56,0,.47,.42],[0,-.32,0,.34],[0,-.2,0,.2]],16)
    jewel(0,-.49,.48,.17); jewel(0,-.49,.53,.12,berry ? rose : mint)
    if(id==='mariner') {
      for(const y of [hem+.06,hem+.16])pillar(ivory,0,y,0,width-(y-hem)*.8+.06,.043)
      for(const k of [-1,1])rod(rose,[0,-.52,.5],[k*.17,-.81,.48],.065,.098)
    } else if(id==='apron') {
      loft(ivory,[[0,hem+.1,.4,.45,.29],[0,-.79,.22,.26,.19],[0,-.47,.33,.19,.13]],14)
      box(copper,0,-1.09,.644,.38,.23,.08);jewel(0,-1.09,.7,.1,rose)
      for(const k of [-1,1])ball(ivory,k*.17,-.8,-.67,.2,.135,.08)
    } else if(id==='mantle') {
      loft(rose,[[0,-1.63,-.53,.94,.54],[0,-.56,-.22,.56,.48],[0,-.23,0,.31]],20,.13)
      loft(0xcb423a,[[0,-.77,0,.79,.58],[0,-.27,0,.4]],20,.16);jewel(0,-.55,.6,.186)
    } else if(id==='fleece') {
      for(let i=0;i<16;i++) {
        const a=i*tau/16
        ball(ivory,.74*sin(a),hem,.65*cos(a),.16,.134,.16,6)
        ball(ivory,.48*sin(a),-.42,.43*cos(a),.115,.15,.113,6)
      }
      for(const k of [-1,1])ball(ivory,k*.12,-.72,.49,.103)
    } else if(id==='parade') {
      for(const k of [-1,1]) {
        ball(gold,k*.45,-.38,.08,.21,.105,.26)
        for(let j=0;j<3;j++)rod(gold,[0,-.5-j*.115,.54],[k*.28,-.45-j*.115,.38],.025,.046)
      }
      rod(rose,[-.29,-.82,.36],[.36,-.36,.36],.067)
    } else if(id==='rain') {
      loft(gold,[[0,-.67,0,.6,.51],[0,-.36,0,.48,.44],[0,-.28,0,.32]],16)
      for(const k of [-1,1])box(tide,k*.31,-1.19,.44,.19,.24,.13)
      for(let i=0;i<4;i++)ball(night,0,-.69-i*.17,.46+i*.04,.052)
    } else if(id==='petal') {
      for(let i=0;i<10;i++) {
        const a=i*tau/10,u=sin(a),v=cos(a)
        loft(i%2 ? ivory : 0xffbdd4,[[u*.91,hem-.13,v*.82,0],[u*.72,hem+.15,v*.64,.27],[u*.34,-.8,v*.28,0]],8)
      }
    }
    if(berry||moon) for(let i=0;i<12;i++) {
      const a=i*tau/12, x=sin(a)*(width-.04), z=cos(a)*(width-.16)
      if(berry) ball(ivory,x,hem+.045,z,.117,.104,.104,6)
      else jewel(x,hem+.128,z,.167,trim)
    }
  }

  function wings(rig,id='base') {
    rig(5)
    for(const side of [-1,1]) {
      if(id==='base') { wing(side*.66,-.809,.079,side); continue }
      // Folded facets around a raised spine; the town shader flaps bone 5.
      const p=(x,y,z=0)=>[side*x,y,z]
      const dawn=id==='dawn', root=p(.39,-.74,.03)
      if(id==='fern'||id==='sakura') {
        const blossom=id==='sakura'
        for(let j=0;j<(blossom?5:3);j++) {
          const a=.92-j*(blossom ? .39:.55),len=blossom?1.95:2.35-j*.28
          const leafPoint=(t,w)=>p(.47+t*cos(a)-w*sin(a),-.74+t*sin(a)+w*cos(a),.28*sin(t*1.42)-j*.08)
          const tip=leafPoint(len,0),mid=leafPoint(len*.56,0)
          for(const sign of [-1,1]) {
            const rim=leafPoint(len*.66,sign*(blossom ? .46:.32))
            face(blossom ? 0xf590b0 : pine,root,mid,rim);face(blossom ? 0xffd4d9 : j%2?mint:lime,rim,mid,tip)
            if(blossom)ball(0xffc5cd,...leafPoint(len-.29,sign*.15),.27,.3,.11,7)
          }
          rod(blossom?gold:light,root,mid,.045,.02);rod(light,mid,tip,.02,.006)
        }
        continue
      }
      if(id==='bat'||id==='kite') {
        const bat=id==='bat',edge=bat?[[1.67,.73],[2.18,.93],[2.65,-.65],[2.05,-.48],[1.85,-1.07],[1.34,-.87],[1.1,-1.43]]:[[1.57,.9],[2.57,.4],[2.17,-.79],[1.05,-1.01]]
        for(let j=0;j<edge.length-1;j++) {
          const b=p(...edge[j],-.23),c=p(...edge[j+1],-.23)
          face(bat?(j%2?0x55386d:0x825da2):[rose,ivory,blue][j],root,b,c)
          rod(bat?ink:copper,b,c,.044,.02);rod(bat?plum:gold,root,b,.051,.028)
        }
        if(!bat) {
          rod(rose,p(2.17,-.79,-.23),p(2.3,-1.51,0),.041,.017)
          jewel(side*2.3,-1.51,0,.16)
        }
        continue
      }
      if(id==='crystal') {
        for(let i=0;i<5;i++) {
          const x=1.91+.55*sin(i*.8),y=1.02-i*.6
          const a=p(x,y,-.29),b=p(x-.6,y-.37,.1),c=p(x-.67,y+.08,.13),d=p(x-.55,y-.08,.36)
          face(0x6899e9,root,b,d);face(0x93edff,root,d,c);face(0xdcefff,c,a,d);face(mint,b,d,a)
        }
        continue
      }
      if(id==='koi') {
        for(let i=0;i<7;i++) {
          const a=p(1.23,-.24-i*.115,.12),b=p(2.39-i*.12,.72-i*.35,-.17),c=p(2.27-i*.12,.37-i*.35,-.17)
          face(i%3 ? rose : ivory,root,a,b,c);rod(gold,a,b,.037,.01)
        }
        for(let j=0;j<3;j++)ball(ivory,...p(1.65+j*.15,-.33-j*.07,.18),.09)
        continue
      }
      if(id==='brass') {
        for(let j=0;j<4;j++) {
          const end=p(2.54-j*.172,.37-j*.46,-.18)
          rod(j%2?copper:blue,p(1.32,-.4-j*.16,0),end,.245,.113,5)
          rod(gold,root,end,.089,.036)
        }
        for(let j=0;j<8;j++)box(gold,...p(1.58+.4*sin(j*PI/4),-.49+.4*cos(j*PI/4),.15),.19,.19,.16)
        ball(copper,...p(1.58,-.49,.18),.39,.39,.15);ball(mint,...p(1.58,-.49,.33),.23,.23,.08)
        continue
      }
      const tips=dawn ? [[2.5,.92],[2.43,.4],[2.28,-.07],[2.11,-.51],[1.79,-.9]]
        : [[2.41,.79],[2.55,-.04],[2.03,-.45],[2.23,-1.19],[1.57,-1.57]]
      tips.forEach(([x,y],i)=>{
        const tip=p(x,y,-.25), top=p(x-.49,y+.12,.03), low=p(x-.24,y-.35,-.06)
        const ridge=p(x-.72,y*.74-.26,.21)
        const a=dawn ? 0xffdc7a : 0x71fff2, b=dawn ? 0xff7656 : 0x6270e5
        face(b,root,low,ridge);face(a,root,ridge,top)
        face(i%2 ? a : ivory,top,ridge,tip);face(b,ridge,low,tip)
        rod(dawn ? gold : night,root,top,.064,.025)
        rod(dawn ? light : mint,top,tip,.04,.005)
        if(!dawn) jewel(side*(x-.35),y-.115,.092,.125,ivory)
      })
    }
    rig(0)
  }

  function hat(rig,id='base',ribbon=true) {
    rig(0)
    if(id==='skipper') {
      pillar(night,0,.747,0,.86,.32,.9,24);ball(night,0,.86,.65,.78,.095,.57,16)
      loft(ivory,[[0,.98,0,.91],[0,1.3,.1,1.02],[0,1.46,.18,.78],[0,1.5,.19,0]],24)
      pillar(gold,0,.976,0,.925,.057);jewel(0,1.21,1.11,.242,blue);jewel(0,1.21,1.19,.142)
      return
    }
    if(id==='bunny') {
      ball(0xf29aaa,0,.91,0,.92,.6,.87,18);pillar(ivory,0,.781,0,.989,.19,.973,24)
      for(const k of [-1,1]) {
        ball(ivory,k*.43,1.66,0,.235,.542,.17);ball(0xf79099,k*.43,1.67,.112,.125,.382,.084)
        ball(rose,k*.78,.96,.41,.17)
      }
      return
    }
    if(id==='straw') {
      loft(0xf9be69,[[0,.77,0,1.44],[0,.88,0,1.4],[0,1.02,0,.79],[0,1.38,0,.71],[0,1.44,0,0]],30,.04)
      pillar(rose,0,.993,0,.848,.158,.81,28)
      for(let i=0;i<9;i++)ball(light,.5+.196*sin(i*tau/9),1.183+.19*cos(i*tau/9),.705,.105,.11,.063)
      ball(timber,.5,1.18,.75,.14);return
    }
    if(id==='chef') {
      pillar(ivory,0,.782,0,.881,.55,.845,24);pillar(rose,0,.82,0,.9,.11,.89,24)
      for(let i=0;i<7;i++)ball(ivory,.62*sin(i*tau/7),1.395,.62*cos(i*tau/7),.45,.46,.47,12)
      ball(ivory,0,1.56,0,.736,.45,.685,12);jewel(0,1,.895,.143);return
    }
    if(id==='silk') {
      pillar(ink,0,.79,0,1.158,.135,1.22,24);pillar(plum,0,.9,0,.746,.932,.869,24)
      pillar(gold,0,1.81,0,.885,.046,.89,24);pillar(rose,0,.92,0,.797,.25,.82,24)
      for(let i=0;i<2;i++)rod(i?mint:ivory,[.46,1.09,.72],[1.09,1.89-i*.36,.54],.136,.01,7)
      jewel(.46,1.06,.757,.231);return
    }
    if(id==='toadstool') {
      pillar(ivory,0,.738,0,1.12,.16,1.2,24)
      loft(rose,[[0,.858,0,1.214],[0,1.28,0,.966],[0,1.55,0,.663],[0,1.68,0,0]],24)
      for(let i=0;i<11;i++) {
        const r=i%2 ? .78:1.039
        ball(ivory,sin(i*2.4)*r,i%2?1.44:1.107,cos(i*2.4)*r,.157,.154,.156)
      }
      return
    }
    if(id==='frost') {
      loft(blue,[[0,.9,0,.88],[0,1.38,0,.763],[.198,1.72,0,.155]],18,.08)
      for(let i=0;i<17;i++)ball(ivory,.907*sin(i*tau/17),.88,.885*cos(i*tau/17),.219,.172,.147,7)
      ball(ivory,.225,1.79,0,.289);jewel(-.24,1.29,.818,.17,light);return
    }
    if(id==='sprout') {
      pillar(pine,0,.773,0,.886,.152,.925,24)
      loft(leaf,[[0,.9,0,.93],[.086,1.08,0,1.025,.94],[.16,1.34,0,.697],[.17,1.41,0,0]],24)
      rod(pine,[.13,1.31,0],[.08,1.68,0],.066,.047)
      for(const k of [-1,1]) {
        const tip=k<0 ? 1.95 : 1.83
        loft(k<0 ? lime : mint,[[.08,1.52,0,0],[k*.32,1.69,0,.29,.21],[k*.69,tip,0,0]],10)
      }
      for(let j=0;j<5;j++) ball(ivory,-.5+.157*sin(j*tau/5),1.117+.157*cos(j*tau/5),.805,.121)
      ball(gold,-.5,1.117,.91,.115)
      return
    }
    if(id==='crown') {
      ball(0x80296d,0,.905,0,.818,.518,.8,20)
      pillar(gold,0,.797,0,.859,.198,.806,24)
      pillar(0x923368,0,.852,0,.866,.081,.847,24)
      for(let i=0;i<8;i++) {
        const a=i*tau/8,h=i%2 ? 1.46 : 1.72
        loft(gold,[[sin(a)*.56,.97,cos(a)*.56,.32],[sin(a)*.81,h,cos(a)*.81,0]],8)
        ball(light,sin(a)*.81,h,cos(a)*.81,.098)
        jewel(sin(a)*.847,1.058,cos(a)*.847,.173,i%2 ? mint : rose)
      }
      return
    }
    if(ribbon) {
      for(const k of [-1,1]) {
        ball(rose,k*.291,1.021,-.837,.34,.161,.114)
        rig(7)
        const p=(x,y,z)=>[k*x,y,z]
        face(rose,p(.096,1.07,-.89),p(.38,.86,-1.11),p(.65,.148,-1.15),p(.363,-.061,-1.09))
        face(0xff9863,p(.363,-.061,-1.09),p(.65,.148,-1.15),p(.99,-.733,-1.26),p(.53,-.594,-1.14))
        face(gold,p(.53,-.594,-1.14),p(.99,-.733,-1.26),p(1.04,-.821,-1.28),p(.54,-.681,-1.15))
        rig(0)
      }
      jewel(0,1.048,-.966,.241); jewel(0,1.048,-1.016,.16,tide)
    }
    // Upturned brim, silk hat, ribbon and a gold-edged enamel brooch.
    loft(night,[[0,.74,0,.74],[0,.823,0,1.15,.99],[0,.935,0,1.238,1.056],[0,.946,0,.61]],36)
    loft(gold,[[0,.896,0,1.223,1.04],[0,.949,0,1.248,1.06]],36)
    loft(0x197d87,[[0,.941,0,.832],[0,1.24,0,.709],[-.18,1.55,-.052,.481],[-.468,1.698,-.09,.278],
      [-.786,1.702,-.119,.145],[-1.09,1.617,-.1,0]],24)
    for(let i=0; i<4; i++) jewel(-.25-.095*i,1.349+.062*i,.533-i*.053,.091-i*.01,light)
    jewel(-1.095,1.55,-.105,.127)
    pillar(ink,0,.93,0,.863,.196,.778,28)
    pillar(gold,0,1.111,0,.796,.042,.78,28)
    jewel(.461,1.146,.742,.301,gold); jewel(.461,1.146,.847,.217,mint)
    for (let i=0; i<3; i++) rod(ivory,[.518,1.109,.718],[.848+i*.136,1.764-i*.229,.593],.109,.002,9)
  }

  function sails() {
    const y=3.61, z=1.08
    for (let i=0; i<4; i++) {
      const a=PI*(i/2+.178)
      const p=(u,v)=>[u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),z]
      rod(timber,p(0,0),p(2.557,0),.078,.046,7)
      face(ivory,p(.585,0),p(2.47,0),p(2.47,.563),p(.585,.298))
      rod(copper,p(.585,.298),p(2.47,.563),.024)
      for (let j=0; j<7; j++) {
        const u=.585+j*.311
        rod(j===5 ? rose : copper,p(u,0),p(u,.305+j*.043),j===5 ? .054 : .022)
      }
    }
    ball(timber,0,y,z,.25);ball(gold,0,y,z+.19,.17)
  }
  function tower(beacon) {
    pillar(ivory,0,.04,0,1.16,4.265,.702,20)
    for (let i=0; i<4; i++) {
      const h=1+i*.932,r=1.09-i*.099
      pillar(beacon ? rose : timber,0,h,0,r,beacon ? .423 : .094,r-(beacon ? .046 : .01),20)
      box(night,0,h+.533,r-.029,.243,.533,.116)
      box(gold,0,h+.524,r+.036,.136,.377,.035)
      if(smooth)for(const k of [-1,1]) {
        box(timber,k*(r-.02),h+.492,0,.087,.48,.25)
        box(light,k*(r+.034),h+.511,0,.036,.37,.147)
        box(copper,k*(r+.043),h+.245,0,.143,.065,.342)
      }
    }
    box(timber,0,.6,1.128,.566,1.09,.127)
    ball(timber,0,1.1,1.126,.284,.249,.105)
    pillar(timber,0,2.094,0,1.323,.146)
    for(let i=0;i<16;i++){
      const a=i*tau/16
      pillar(timber,sin(a)*1.24,2.146,cos(a)*1.24,.029,.453,.03,5)
      rod(timber,[sin(a)*1.24,2.574,cos(a)*1.24],[sin(a+tau/16)*1.24,2.574,cos(a+tau/16)*1.24],.032)
    }
    if (beacon) {
      pillar(night,0,4.19,0,1.13,.161)
      pillar(light,0,4.3,0,.604,.8)
      for (let i=0;i<8;i++) pillar(night,.657*sin(i*PI/4),4.3,.657*cos(i*PI/4),.049,.86)
    }
    const y=beacon ? 5.1 : 4.19
    pillar(beacon ? night : rose,0,y,0,1.02,1.28,.029,20)
    pillar(timber,0,y-.059,0,1.057,.086)
    ball(gold,0,y+1.271,0,.101)
    if(smooth) {
      // Copper ribs, carved balcony corbels and the tower's glazed cupola.
      for(let j=0;j<8;j++) {
        const a=j*PI/4,x=sin(a),z=cos(a)
        rod(gold,[x*1.024,y,z*1.024],[x*.038,y+1.261,z*.038],.037,.014)
        rod(timber,[x*.92,1.714,z*.92],[x*1.246,2.12,z*1.246],.054,.071)
        jewel(1.239*x,2.578,1.239*z,.073)
      }
      pillar(gold,0,y+.34,0,.783,.045,.752,24)
      for(const k of [-1,1]) {
        rod(copper,[k*.269,.039,1.211],[k*.269,1.078,1.211],.032)
        ball(gold,k*.073,.548,1.219,.043)
      }
    }
    if (!beacon) {
      pillar(timber,0,5.46,0,.023,.71)
      face(rose,[0,5.769,0],[1.086,5.82,.185],[0,6.156,0])
    }
  }
  return {loft, ball, pillar, rod, box, jewel, courier, hat, wings, coat, sails, tower}
}

export function model(name) {
  const vertices = []
  let seed = 143
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const pick = xs => xs[Math.floor(random()*xs.length)]

  function face(c, a, b, d, e) {
    const n = unit(cross(sub(b,a), sub(d,a)))
    const sun = -.46*n[0] + .71*n[1] + .52*n[2]
    const tone = c === 0xffd1b3 ? (sun < -.12 ? .906 : 1.045)
      : sun > .72 ? 1.05 : sun > .14 ? .94 : sun > -.32 ? .76 : .61
    const r = (c >> 16) * tone, g = ((c >> 8) & 255) * tone, z = (c & 255) * tone
    const color = [Math.min(255,r + (1-tone)*8), Math.min(255,g + (1-tone)*30), Math.min(255,z + (1-tone)*79)]
    vertices.push(...a,...color,...b,...color,...d,...color)
    if (e) vertices.push(...a,...color,...d,...color,...e,...color)
  }

  const models=shapes(face)
  if(typeof name==='function') {
    name(models)
    return vertices
  }
  const {loft, ball, pillar, rod, box, jewel, courier, sails, tower} = models
  function rock() {
    // Hanging strata, turf and hanging greenery.
    pillar(0x536782,0,-2.95,0,.8,2.83,4.16,17)
    for (let i=0; i<28; i++) {
      const a = i*2.4, d=2.6+random()*.91, x=sin(a)*d, z=cos(a)*d, h=1+random()*1.54
      const c=pick([0x61748b,0x667386,0x857b88,0x977d78,0x778590])
      loft(c,[[x*.52,-h-1,z*.58,0],[x*.85,-h,z*.84,.54],[x,-.74,z,.807],[x,-.21,z,.63]],6)
      ball(pick([leaf,pine,lime]),x*1.1,-.34,z*1.1,.64,.38,.57,6)
      if(i%3) rod(pine,[x*1.2,-.37,z*1.2],[x*1.16,-.8-random(),z*1.16],.146,.01,5)
    }
    pillar(leaf,0,-.52,0,4.06,.45,4.33,30)
    pillar(lime,0,-.11,0,4.34,.17,4.23,30)
    for (let i=0; i<170; i++) {
      const a=random()*tau,d=3+random()*1.32,x=sin(a)*d,z=cos(a)*d
      face(pick([leaf,pine,lime,0xd3ec74]),[x-.09,.048,z],[x+.089,.048,z],[x-.11,.126+random()*.18,z])
      if (i%2) ball(pick([ivory,0xff989e,gold]),x,.195,z,.073,.058,.073,4)
    }
    for (let i=0; i<12; i++) {
      const x=random()*10-5,z=random()*4-2
      jewel(x,-1.7-random()*1.72,z,.11+random()*.22, i%2 ? mint : blue)
    }
  }
  function tree(x,z,h,blossom=false) {
    ball(shadow,x+.24,.06,z,.75,.02,.55,8)
    pillar(timber,x,0,z,.13,h*.72,.067,7)
    if (!blossom) {
      for(let i=0; i<4; i++) pillar([pine,0x239269,leaf,0x7ecf64][i],x,h*(.21+i*.175),z,h*(.244-i*.036),h*.35,.01,8)
      return
    }
    for (let i=0; i<7; i++) {
      const a=i*2.4, dx=sin(a)*h*.23, dz=cos(a)*h*.23
      const y=h*(.64+random()*.3)
      rod(timber,[x,h*.31,z],[x+dx,y,z+dz],.122,.045,5)
      ball(0xeb80a0,x+dx,y,z+dz,h*.256,h*.154,h*.234,8)
      for (let j=0; j<5; j++) {
        const angle=j*2.4
        ball(pick([0xffb5bf,0xffc6c3,0xffa1bb]),x+dx+sin(angle)*.41,y+.148+random()*.2,z+dz+cos(angle)*.41,.5,.363,.5,6)
      }
    }
  }
  function home(x,z,s,roof) {
    box(ivory,x,.74*s,z,1.8*s,1.46*s,1.44*s)
    const point=(u,v,w)=>[x+u*s,v*s,z+w*s]
    for(const k of [-1,1]) {
      const a=point(0,2.66,k*.88),b=point(-1.17,1.254,k*.88),d=point(1.17,1.254,k*.88)
      face(ivory,point(-1,1.354,k*.721),point(1,1.354,k*.721),point(0,2.65,k*.721))
      rod(timber,a,b,.088*s); rod(timber,a,d,.088*s)
      box(timber,...point(.841*k,.7,.728),.127*s,1.4*s,.1*s)
      const p=point(0,2.66,k*.936),t=point(1.17*k,1.254,k*.936)
      face(roof,p,t,point(1.17*k,1.254,-k*.936),point(0,2.66,-k*.936))
      for (let j=0; j<5; j++) rod(copper,point(k*j*.236,2.66-j*.28,-.936),point(k*j*.236,2.66-j*.28,.936),.045*s)
      box(timber,...point(.574*k,.857,.77),.38*s,.59*s,.06*s)
      box(gold,...point(.574*k,.857,.815),.27*s,.438*s,.04*s)
      box(timber,...point(.574*k,.857,.841),.298*s,.046*s,.042*s)
    }
    box(timber,...point(0,.583,.78),.515*s,1.1*s,.129*s)
    box(timber,...point(0,1.429,.77),1.924*s,.13*s,.134*s)
    ball(timber,...point(0,1.88,.76),.24*s,.24*s,.04*s)
    ball(light,...point(0,1.88,.801),.16*s,.16*s,.036*s)
    box(copper,...point(-.514,2.16,-.319),.298*s,.985*s,.289*s)
    box(timber,...point(-.514,2.66,-.319),.374*s,.141*s,.357*s)
  }
  function spire(x,z,h,r,c) {
    pillar(ivory,x,.06,z,r,h,r*.91,14)
    pillar(timber,x,h-.22,z,r*1.06,.27,r*1.06)
    pillar(c,x,h,z,r*1.3,r*1.51,r*.33,16)
    pillar(c,x,h+r*1.51,z,r*.34,r*.79,.006)
    ball(gold,x,h+r*2.31,z,.082)
    for(const k of [-1,1]) box(night,x+k*r*.34,h-.73,z+r*.869,.146,.456,.098)
  }
  if (name==='courier') courier()
  else if (name==='sails') sails()
  else {
    rock()
    ball(shadow,.33,.063,.16,2.5,.018,1.66,14)
    for (let i=0; i<6; i++) ball(0xffdf99,.3*sin(i*.746),.089,1.36+i*.48,.418,.036,.334,7)
    if (name==='orchard') {
      home(0,.694,1.44,rose)
      spire(-1.21,-.52,3.42,.893,rose); spire(.67,-1.145,4.556,.715,blue)
      tree(2.46,.31,3.14,true);tree(-2.624,.81,2.468,true)
    } else {
      tower(name==='cape')
      home(1.723,.247,.863,name==='mill' ? rose : blue)
      tree(-2.399,-.329,3.436,name==='mill')
      tree(-2.888,1.647,1.731); tree(2.918,-.387,2.56)
      tree(2.343,1.988,1.546);tree(-1.74,-1.426,3.16)
      if (name==='cape') home(-1.922,1.025,.676,blue)
    }
    for (let i=0;i<8;i++) {
      const a=1.74+i*.407
      tree(sin(a)*3.443,cos(a)*3.443,1.7+random()*1.95)
    }
    // Splashes of light at the edges of the meadow and little fence posts.
    for(let i=0; i<42; i++) {
      const a=random()*tau, d=3.1+random()*.75
      const x=sin(a)*d,z=cos(a)*d
      if(z>0 && x> -2.03 && x<.8) continue
      ball(pick([0xc8e960,0xc9e776,0x87c851]),x,.076,z,.1+random()*.31,.022,.231,6)
      if (i%4===0) {
        ball(leaf,x,.24,z,.46,.26,.32,7)
        for (let j=0; j<6; j++) ball(pick([ivory,0xff7379,gold]),x+cos(j)*.27,.469,z+sin(j)*.18,.079,.068,.079,5)
      }
    }
    for (let j=0; j<6; j++) {
      const a=.25+j*.18,p=[sin(a)*3.79,.46,cos(a)*3.79]
      rod(timber,[p[0],0,p[2]],p,.054)
      ball(gold,...p,.077)
      if(j<5) rod(copper,p,[sin(a+.18)*3.79,.46,cos(a+.18)*3.79],.042)
    }
    // Crystal brook spilling down the near cliff.
    for(let i=0; i<8; i++) {
      const x=-1.85+i*.122,z=Math.sqrt(4.32*4.32-x*x),y=-2.1-random()*.61
      const c=pick([0x58caf3,0xb8ffff,0x9ff8f9,0x50cbee])
      box(c,x,.12,(z+1)/2,.131,.097,z-1)
      box(c,x,y/2+.084,z,.13,.163-y,.171)
      jewel(x,y-.246,z,.08,0xa2edff)
    }
  }
  return new Float32Array(vertices)
}

import { bindCourier, courierFragment } from './courier.js'
import { townCourier } from './town-courier.js'
import { animateActor } from './town-life.js'
import { townArt, stars, obstacles, sites, vertexBytes } from './town-art.js'
import { halfWidth, halfDepth } from './town-rooms.js'

// Camera basis shared by rendering, the HTML signs and click-to-walk raycasts.
const projection = `
  uniform vec3 eye;
  uniform vec4 view; // yaw and downward pitch, sine/cosine pairs
  uniform vec2 lens;
  uniform float time, night;
  mat2 turn(float a){ return mat2(cos(a),sin(a),-sin(a),cos(a)); }
  vec4 project(vec3 p) {
    vec3 d=p-eye;
    float z=dot(d.xz,vec2(view.x,-view.y));
    float w=z*view.w-d.y*view.z;
    return vec4(vec2(dot(d.xz,view.yx),d.y*view.w+z*view.z)*lens,1.002*w-.20,w);
  }
`
const sceneVertex = projection + `
  attribute vec3 pos;
  attribute vec4 paint,surface;
  uniform vec4 actor; // world position, yaw
  uniform vec4 pose, expression, tool;
  uniform vec4 motion; // stride, gait, jump, dash
  uniform float pass, indoors, sleeping,outline;
  varying vec3 world;
  varying lowp vec4 color;
  varying mediump float kind;
  varying mediump vec4 finish;
  void main(){
    vec3 p=pos, rgb=paint.rgb/255.,n=surface.xyz/127.;
    kind=paint.w;
    if(pass<-.5){
      if(kind==31. || kind==32.) {
        float phase=kind==31. ? time*1.4 : time*1.15+2.8;
        p.x+=sin(phase)*.126;
        p.y+=cos(phase*1.8)*.073;
      }
      p.xz=turn(actor.w)*p.xz;n.xz=turn(actor.w)*n.xz;
      p+=actor.xyz;
    } else if(pass>1.5){
      p.xy=turn(actor.w)*p.xy;
      p.xz=mat2(view.y,view.x,-view.x,view.y)*p.xz;
      p+=actor.xyz;
    } else if(pass>.5){
      float gait=sin(motion.x)*motion.y;
      float jump=min(1.,motion.z*3.);
      if(kind==17. || kind==18.){
        float leg=kind==17. ? 1. : -1.;
        mat2 r=turn(leg*(gait*.73+jump*.48)-1.26*pose.w);
        p.yz=r*(p.yz+vec2(.94,0.))-vec2(.94,0.);n.yz=r*n.yz;
      } else if(kind==19. || kind==20.){
        float side=kind==19. ? 1. : -1.;
        float raise=kind==19. ? pose.x : pose.y;
        mat2 roll=turn(side*(.52-.79*jump-raise)),pitch=turn(-side*gait*.97+.41*motion.w-pose.z);
        p.xy=roll*(p.xy+vec2(side*.26,.38))-vec2(side*.26,.38);n.xy=roll*n.xy;
        p.yz=pitch*(p.yz+vec2(.38,0.))-vec2(.38,0.);n.yz=pitch*n.yz;
      } else if(kind==21.) {
        mat2 wag=turn(.23*sin(time*3.1+actor.x)+.16*gait);
        p.xz=wag*(p.xz+vec2(0.,.36))-vec2(0.,.36);n.xz=wag*n.xz;
      } else if(kind==22.) {
        p.y+=.035*sin(time*2.7+actor.z+p.x*4.)*smoothstep(.73,1.5,p.y);
      } else if(kind==24. || kind==26.) {
        float curve=.27-abs(abs(p.x)-.3)*.44;
        p.y=mix(p.y,curve+(p.y-.23)*.12,expression.x);
      } else if(kind==25.) {
        p.y=.06+(p.y-.06)*(1.+expression.y);
        rgb=mix(rgb,vec3(1.,.28,.32),expression.y*.86);
      } else if(kind>=27. && kind<=30.) {
        if(kind==28.)p=vec3(-.23,.28,.16)+(p-vec3(-.23,.28,.16))*tool.w;
        if(kind==30.) {
          p.y=(p.y+.24)*(1.-.48*tool.w)-.24;
          p.x*=1.+.23*tool.w;
        }
        if(kind==29.) {
          float drop=fract(tool.w-floor(p.y/.33+.5)*.25);
          p.yz=turn(-tool.z)*vec2(.13,.91)+(p.yz-vec2(floor(p.y/.33+.5)*.33,1.03))+vec2(-drop*drop*1.37,drop*.45);
          if(tool.z<.34)p=vec3(0.);
        } else p.yz=turn(-tool.z)*p.yz;
        p.yz+=tool.xy;
      }
      p+=n*outline;
      p.y+=2.31;
      p.xy=turn(expression.z)*p.xy;
      p.y+=expression.w-.72*pose.w;
      p.z+=p.y*(.039*motion.y+.093*motion.w);
      p.y+=.138*gait*gait+.024*sin(time*3.)*smoothstep(.1,1.6,p.y);
      if(sleeping>.5)p.yz=vec2(p.z,-p.y);
      n.xy=turn(expression.z)*n.xy;
      p.xz=turn(-actor.w)*p.xz;n.xz=turn(-actor.w)*n.xz;
      p=p*.465+actor.xyz;

    } else if(kind==7.) {
      vec2 hub=vec2(0.,3.61*2.23);
      p.zy=turn(time*.624)*(p.zy-hub)+hub;n.zy=turn(time*.624)*n.zy;
    } else if(kind==8.) {
      p.z+=.089*sin(time*3.+p.y*2.+p.x);
    } else if(kind==3. || kind==9.) {
      p.x+=sin(time*2.2+p.x*.726+p.z*1.153)*min(.054,p.y*.25);
    }
    float d=distance(p,eye);
    float fog=kind==5. ? .08 : kind==6. ? .52 : .695*smoothstep(9.,46.,d);
    vec3 dusk=rgb*vec3(.43,.53,.81)+vec3(.034,.025,.093);
    if(kind==4.) dusk=rgb*1.13;
    if(kind>=16.) dusk=mix(dusk,rgb,.49);
    if(indoors>.5){
      fog=0.;
      dusk=rgb*vec3(.83,.74,.86)+vec3(.037,.018,.073);
      if(kind==4.)dusk=rgb*1.08;
    }
    color=vec4(mix(rgb,dusk,night),fog);
    finish=vec4(n,surface.w);world=p;
    gl_Position=project(p);gl_Position.z+=outline*.001;
  }
`
const sceneFragment = `
  precision highp float;
  uniform sampler2D heights,stone;
  uniform vec4 footprints[4];
  uniform vec3 player, finishes; // wall, floor, curtain indices for the guest house
  uniform float night,time,indoors,outline;
  uniform vec3 eye;
  varying vec3 world;
  varying lowp vec4 color;
  varying mediump float kind;
  varying mediump vec4 finish;
  void main(){
    vec3 rgb=color.rgb;
    vec2 p=world.xz;
    if(outline>0.){
      gl_FragColor=vec4(rgb*vec3(.31,.19,.26)+vec3(.085,.047,.119),1.);return;
    }
    // Smooth sculpted normals, two shadow tones and a thin sky-facing rim.
    if(kind==0. || kind==3. || (kind>=5. && kind<=8.) || kind==11. || kind==12. || kind>=14.){
      vec3 V=normalize(eye-world), N=normalize(finish.xyz+vec3(.00001));
      if(dot(N,V)<0.)N=-N;
      vec3 L=normalize(indoors>.5?vec3(-.48,.84,.38):vec3(-.54,1.,-.32));
      float nl=dot(N,L),fres=clamp(1.-dot(N,V),0.,1.);
      float spec=max(0.,dot(N,normalize(L+V)));
      float light=.57*smoothstep(-.075,.044,nl)+.43*smoothstep(-.58,.87,nl);
      vec3 shadow=rgb*vec3(.59,.615,.79)+vec3(.027,.017,.061);
      rgb=mix(shadow,rgb*(.955+.084*nl),light);
      float rim=pow(fres,3.)*smoothstep(-.23,.62,N.y-.33*N.x);
      if(finish.w==1.){
        rgb*=mix(vec3(.948,.69,.59),vec3(1.15,1.06,.96),light);
        rgb+=vec3(.38,.397,.318)*(pow(spec,20.)+.43*smoothstep(.57,.61,abs(N.y)));
      }else if(finish.w==2.){
        float grain=abs(N.y)>.56?p.y:world.y;
        float mark=sin(grain*58.+2.*sin(p.x*3.9+p.y*2.8+grain*11.));
        rgb*=1.+.056*mark;rgb+=vec3(.132,.103,.084)*pow(spec,17.);
      }else if(finish.w==3.){
        rgb+=vec3(.19,.249,.23)*fres+vec3(.389)*smoothstep(.89,.975,spec);
      }else if(kind==14.){
        float row=world.y*2.571;
        float joint=abs(fract((p.x+p.y)*1.69+floor(row)*.5)-.5);
        rgb*=.87+.13*smoothstep(.008,.062,joint)+.055*fract(row);
      }else if(kind==15.){
        float row=world.y*2.72;
        float joint=abs(fract((p.x+p.y)*1.24+floor(row)*.5)-.5);
        rgb*=.826+.174*smoothstep(.009,.047,min(joint,fract(row)));
      }else if(kind==3.){
        rgb*=.85+.22*smoothstep(-.68,.75,N.y);
        rgb+=vec3(.11,.082,.018)*max(0.,N.y);
      }else if(kind>=16.){
        rgb+=vec3(.109,.089,.111)*pow(spec,16.);
      }
      rgb+=vec3(.313,.264,.167)*rim*(1.-.48*night);
      rgb=mix(rgb,vec3(.128,.078,.174),.41*smoothstep(.833,.999,fres));
    }
    if(kind==11. && finishes.x>.5){
      vec2 cell=abs(fract(vec2(p.x+p.y,world.y)*1.48)-.5);
      if(finishes.x<1.5){
        float diamond=1.-smoothstep(.03,.055,abs(cell.x+cell.y-.48));
        rgb=mix(vec3(.55,.79,.71),vec3(.88,.94,.77),diamond*.5);
      } else {
        float star=1.-smoothstep(.17,.23,length(cell)+min(cell.x,cell.y)*4.);
        rgb=mix(vec3(.24,.31,.51),vec3(1.,.8,.45),star);
      }
      rgb*=mix(1.,.78,night);
    }
    if(kind==12. && finishes.z>.5){
      vec3 tint=finishes.z<1.5 ? vec3(.85,.29,.41) : vec3(.42,.32,.72);
      float trim=1.-smoothstep(.016,.04,abs(fract(world.y*2.)-.5));
      rgb=mix(tint,vec3(1.,.81,.51),trim*.62)*(.56+.86*rgb.g);
    }
    if(kind==13. && finishes.y>.5){
      vec2 tile=(p+vec2(6.,5.4))/vec2(.6,.54);
      if(finishes.y<1.5) {
        rgb=mix(vec3(.95,.71,.58),vec3(.99,.9,.73),mod(floor(tile.x)+floor(tile.y),2.));
      } else {
        float stagger=fract(tile.y*.5);
        rgb=mix(vec3(.26,.17,.19),vec3(.49,.31,.235),fract(sin(floor(tile.y)*2.3+floor(tile.x*.2+stagger))*27.));
      }
      rgb*=mix(1.,.81,night);
    }
    if(kind==1. || kind==10. || kind==13.){
      if(kind==1.){
        vec3 block=texture2D(stone,p*.203).rgb;
        rgb*=mix(block.g*1.06,block.r*1.09,step(color.g,color.r));
        rgb+=night*vec3(.066,.039,.003)*block.b;
      } else {
        float grain=sin(p.y*167.+4.*sin(p.x*1.6+p.y*24.));
        float contact=texture2D(stone,p/vec2(${(halfWidth*2).toFixed(1)},${(halfDepth*2).toFixed(1)})+.5).r;
        rgb*=(.98+.02*grain)*mix(vec3(.58,.51,.64),vec3(1.),contact);
      }
      // Paired centres keep the eight soft foot shadows in one ground pass.
      float nearest=1.;
      for(int i=0;i<4;i++){
        vec4 d=(p.xyxy-footprints[i])*vec4(1.,1.36,1.,1.36);
        nearest=min(nearest,min(dot(d.xy,d.xy),dot(d.zw,d.zw)));
      }
      rgb*=1.-.315*(1.-smoothstep(.012,.297,nearest));
      vec2 offset=p-player.xz-vec2(.106,.075);
      rgb*=1.-.36*(1.-smoothstep(.09,.86+player.y*.27,length(offset*vec2(1.,1.38))))/(1.+player.y);
    }
    if(indoors>.5 && kind!=4.){
      // Window light across the boards; soft ambient occlusion at the base of the walls.
      float edge=min(6.-abs(p.x),5.4-abs(p.y));
      rgb*=.76+.24*smoothstep(0.,1.15,edge+world.y*.48);
      float beam=p.y+p.x*.48-world.y*.86;
      float shafts=(1.-smoothstep(.72,1.8,abs(beam)))*(.8+.2*sin(beam*11.));
      rgb+=vec3(.18,.164,.103)*shafts*(1.-night*.78);
      vec3 lamp=world-vec3(0.,1.3,-4.);
      rgb+=vec3(.28,.143,.056)*(1.+.12*sin(time*4.))/(1.+.32*dot(lamp,lamp));
    }
    if(kind==2.){
      float ripple=sin(p.y*14.+time*1.8+sin(p.x*2.+time))+sin(p.y*7.-time+p.x);
      float wave=sin(9.*p.x+time*1.76+sin(4.*p.y))+sin(p.y*8.-time*2.);
      rgb=mix(rgb,vec3(.73,.95,.98),.15+.08*wave);
      rgb+=smoothstep(1.48,1.91,ripple)*vec3(.34,.23,.147)+.16*smoothstep(1.73,1.91,wave);
      rgb+=vec3(.24,.29,.27)*(1.-smoothstep(.08,.53,abs(length(p)-22.44+.08*wave)));
    }
    if(indoors<.5 && kind!=4. && (kind<5. || kind==14. || kind==15.) && abs(world.x)<22. && abs(world.z)<22.){
      vec2 uv=(p+vec2(.54,.32)*world.y)/50.+.5;
      float high=texture2D(heights,uv).r*20.;
      float shade=smoothstep(.115,.37,high-world.y);
      rgb*=mix(vec3(1.),vec3(.677,.767,.913),shade*(1.-.39*night));
    }
    vec3 mist=mix(vec3(.78,.92,.996),vec3(.263,.293,.556),night);
    gl_FragColor=vec4(mix(rgb,mist,color.w),1.);
  }
`

// A small mipmapped paving tile keeps seams quiet in the distance.
function paving() {
  const tile=document.createElement('canvas'); tile.width=tile.height=256
  const ctx=tile.getContext('2d')
  ctx.fillStyle='#a7e200';ctx.fillRect(0,0,256,256)
  for(let row=0;row<12;row++) for(let col=-1;col<8;col++) {
    const v=221+Math.floor(20*Math.abs(Math.cos(col*37+row*19)))
    const x=col*32+(row%2)*16, y=row*256/12
    ctx.fillStyle=`rgb(${v},230,104)`
    ctx.beginPath();ctx.moveTo(x+3,y);ctx.lineTo(x+29,y);ctx.lineTo(x+31,y+3);ctx.lineTo(x+31,y+18);ctx.lineTo(x+28,y+20.5);ctx.lineTo(x+3,y+20.5);ctx.lineTo(x,y+18);ctx.lineTo(x,y+3);ctx.fill()
    ctx.fillStyle='#ffe577';ctx.fillRect(x+3,y,26,1.17)
  }
  for(let j=0;j<700;j++) {
    ctx.fillStyle=j%2?'#bae46d3b':'#ffffbb72'
    ctx.fillRect(128+127*Math.cos(j*4.41),128+127*Math.sin(j*1.53),2+(j%6),2)
  }
  return tile
}

// Indoor boards use the paving sampler for a small baked contact-shadow map.
function floorShadows({props}) {
  const tile=document.createElement('canvas');tile.width=tile.height=128
  const ctx=tile.getContext('2d')
  ctx.fillStyle='white';ctx.fillRect(0,0,128,128)
  ctx.translate(64,64);ctx.scale(64/halfWidth,64/halfDepth)
  for(const {x,z,w,d} of props) {
    ctx.save();ctx.translate(x+.08,z+.06);ctx.scale(w*.81+.21,d*.84+.23)
    const shade=ctx.createRadialGradient(0,0,0,0,0,1)
    shade.addColorStop(0,'#09001c');shade.addColorStop(.48,'#190824b3');shade.addColorStop(1,'#25102400')
    ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  return tile
}

export function createScene(canvas) {
  const gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'low-power'})
  if(!gl) throw Error('WebGL unavailable')
  function program(vertex,fragment) {
    const p=gl.createProgram()
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader=gl.createShader(type)
      gl.shaderSource(shader,src);gl.compileShader(shader)
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(p,shader);gl.deleteShader(shader)
    }
    gl.bindAttribLocation(p,0,'pos');gl.bindAttribLocation(p,1,'paint');gl.bindAttribLocation(p,2,'surface')
    gl.linkProgram(p)
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p))
    const u={}
    for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++) {
      const key=gl.getActiveUniform(p,i).name
      u[key.replace(/\[0\]$/,'')]=gl.getUniformLocation(p,key)
    }
    return {p,u}
  }
  const scene=program(sceneVertex,sceneFragment)
  const hero=program(projection+townCourier,courierFragment)
  const courier=bindCourier(gl,hero.p,true)
  const sky=program(`attribute vec2 pos; varying mediump vec2 uv;
    void main(){uv=pos;gl_Position=vec4(pos,1.,1.);}`,`
    precision mediump float;
    varying mediump vec2 uv;
    uniform vec2 lens;uniform vec4 view;uniform float night, sunset;
    void main(){
      vec2 t=uv/lens;
      vec3 ray=normalize(vec3(t.x,t.y*view.w-view.z,t.y*view.z+view.w));
      ray.xz=mat2(view.y,-view.x,view.x,view.y)*ray.xz;
      float h=smoothstep(-.06,.61,ray.y);
      vec3 col=mix(mix(vec3(.99,.966,.817),vec3(.18,.59,.934),sqrt(h)),mix(vec3(.715,.445,.639),vec3(.058,.088,.269),sqrt(h)),night);
      col=mix(col,mix(vec3(1.,.59,.32),vec3(.36,.28,.64),smoothstep(0.,.66,ray.y)),sunset*.88);
      float sun=length(ray-normalize(vec3(-.54,.49,1.)));
      col+=vec3(.96,.812,.536)*(1.-smoothstep(.054,.058,sun)+.444*exp(-5.*sun));
      vec2 pixel=ray.xy*109.;
      float star=fract(sin(dot(floor(pixel),vec2(33.72,16.31)))*517.);
      col+=night*step(.971,star)*(1.-smoothstep(.024,.166,length(fract(pixel)-.5)));
      gl_FragColor=vec4(col,1.);
    }`)
  const fx=program(projection+`
    attribute vec4 pos,paint;
    varying lowp vec4 color;uniform float unit;
    void main(){gl_Position=project(pos.xyz);gl_PointSize=clamp(pos.w*unit/max(.1,gl_Position.w),1.,190.);color=paint;}`,`
    precision mediump float;varying lowp vec4 color;
    void main(){vec2 p=gl_PointCoord-.5;float d=dot(p,p)*4.;
      gl_FragColor=vec4(color.rgb,color.a*max(0.,1.-d)*(1.-smoothstep(0.,1.,d)));}`)
  const art=townArt()
  const beacon=obstacles.find(p=>p.type==='beacon'),lamps=obstacles.filter(p=>p.type==='lamp')
  const doors=sites.filter(site=>site.room)
  function buffer(array,usage=gl.STATIC_DRAW) {
    const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,array,usage);return b
  }
  const triangle=buffer(new Float32Array([-1,-1,3,-1,-1,3]))
  const lights=new Float32Array(8*180), particles=buffer(lights,gl.DYNAMIC_DRAW)
  const mesh=buffer(art.buffer)
  // Only the flag colours change at midnight. Geometry and the shadow map stay valid.
  document.addEventListener('sprout:season',()=>{
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh)
    gl.bufferSubData(gl.ARRAY_BUFFER,0,townArt().buffer)
  })
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,vertexBytes,0)
  function draw({first,count}) {gl.drawArrays(gl.TRIANGLES,first,count)}
  // Bake a single orthographic sun pass, including tree crowns and roof silhouettes.
  const bake=program(`attribute vec3 pos;varying lowp float height;
    void main(){height=pos.y/20.;gl_Position=vec4((pos.xz+vec2(.54,.32)*pos.y)/25.,-height,1.);}`,`
    precision mediump float;varying lowp float height;void main(){gl_FragColor=vec4(height,0.,0.,1.);}`)
  const size=1024, fb=gl.createFramebuffer(), depth=gl.createRenderbuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
  gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size,size)
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
  const shadow=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,shadow)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,shadow,0)
  gl.enable(gl.DEPTH_TEST);gl.useProgram(bake.p);gl.viewport(0,0,size,size)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,art.worldCount)
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);gl.deleteRenderbuffer(depth);gl.deleteProgram(bake.p)
  gl.activeTexture(gl.TEXTURE1)
  function floorTexture(tile) {
    const texture=gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tile);gl.generateMipmap(gl.TEXTURE_2D)
    return texture
  }
  const cobbles=floorTexture(paving())
  const nest=art.interiors.nest, pieces=nest.props
  for(const room of Object.values(art.interiors))if(room!==nest)room.floor=floorTexture(floorShadows(room))
  // Geometry is baked once. Repaint only the small shadow tile when a footprint changes.
  function arrange(furniture,gifts,finishes,vase) {
    nest.vase=vase
    nest.gifts=gifts
    nest.finishes=finishes.slice(0,3)
    nest.rug=finishes[3];nest.picture=finishes[4]
    const visible=pieces.filter(p=>!p.price)
    for(const item of furniture)if(item.price) {
      const part=pieces.find(p=>p.type===item.type)
      visible.push({...part,...item})
    }
    const unchanged=nest.floor && visible.length===nest.props.length && visible.every((p,i)=>{
      const old=nest.props[i]
      return p.x===old.x && p.z===old.z && p.w===old.w && p.d===old.d
    })
    nest.props=visible
    if(unchanged)return
    if(nest.floor)gl.deleteTexture(nest.floor)
    nest.floor=floorTexture(floorShadows(nest))
  }
  gl.useProgram(scene.p);gl.uniform1i(scene.u.stone,1)
  let w,h,f,sy,cy,sp,cp,ex,ey,ez,time,night,n
  function camera({p,u}) {
    gl.useProgram(p);gl.uniform4f(u.view,sy,cy,sp,cp);gl.uniform2f(u.lens,2*f/w,2*f/h)
    if(u.eye)gl.uniform3f(u.eye,ex,ey,ez)
    if(u.time)gl.uniform1f(u.time,time)
    if(u.night)gl.uniform1f(u.night,night)
  }
  function glow(x,y,z,r,g,b,size,opacity) {
    lights[n++]=x;lights[n++]=y;lights[n++]=z;lights[n++]=size
    lights[n++]=r;lights[n++]=g;lights[n++]=b;lights[n++]=opacity
  }
  function screen(x,y,z) {
    const ahead=(x-ex)*sy-(z-ez)*cy, depth=ahead*cp-(y-ey)*sp
    return {x:w/2+((x-ex)*cy+(z-ez)*sy)*f/depth,y:h/2-((y-ey)*cp+ahead*sp)*f/depth,depth}
  }
  const {sin,cos}=Math
  const footprints=new Float32Array(16)
  const weather = canvas.closest('.sky').dataset
  function drawRoom(room,distance,subject) {
    if(room===nest)gl.uniform3fv(scene.u.finishes,room.finishes)
    draw(room.base)
    draw(room.rugs[room.rug||0])
    for(const wall of room.walls) {
      if(ex*wall.nx+ez*wall.nz>=wall.limit-.42)continue
      draw(wall)
      if(wall.pictures&&room.picture)draw(wall.pictures[room.picture-1])
    }
    for(const prop of room.props) {
      if(!prop.count)continue
      const dx=prop.x-ex,dz=prop.z-ez
      const clearance=subject.photo ? 1.22 : .24
      if(prop.type!==subject.using && dx*sy-dz*cy<distance-(subject.photo ? 0 : .53) &&
        Math.abs(dx*cy+dz*sy)<(prop.w*Math.abs(cy)+prop.d*Math.abs(sy))*.5+clearance)continue
      if(prop.price) {
        gl.uniform1f(scene.u.pass,-1)
        gl.uniform4f(scene.u.actor,prop.x,0,prop.z,prop.yaw)
        draw(prop)
        gl.uniform1f(scene.u.pass,0)
      } else draw(prop)
      if(prop.volumes) {
        const {first,count,perBook}=prop.volumes
        const length=Math.min(count,window.sproutReading.count()*perBook)
        if(length)gl.drawArrays(gl.TRIANGLES,first,length)
      }
      if(prop.gifts) {
        gl.uniform1f(scene.u.pass,-1)
        room.gifts.forEach((id,i)=>{
          gl.uniform4f(scene.u.actor,prop.x+(i%2 ? .81 : -.81),i<2 ? 2.23 : 1.12,prop.z,0)
          draw(prop.gifts[id])
        })
        gl.uniform1f(scene.u.pass,0)
        if(prop.vases[room.vase])draw(prop.vases[room.vase])
      }
    }
  }
  return {
    screen,arrange,
    // The scene is paused while the shop is open. Render a portrait in a small
    // viewport, copy it synchronously, then restore the town before compositing.
    portrait(target,outfit,angle) {
      const density=Math.min(2,devicePixelRatio,canvas.width/target.clientWidth,canvas.height/target.clientHeight)
      const width=target.width=Math.max(1,Math.floor(target.clientWidth*density))
      const height=target.height=Math.max(1,Math.floor(target.clientHeight*density))
      gl.viewport(0,0,width,height)
      gl.clearColor(.75,.89,.89,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.enable(gl.DEPTH_TEST);gl.useProgram(hero.p)
      const u=hero.u,zoom=Math.min(height/2.45,width/2.1)*4.7
      gl.uniform4f(u.view,0,1,0,1);gl.uniform2f(u.lens,2*zoom/width,2*zoom/height)
      gl.uniform3f(u.eye,0,1.02,4.7);gl.uniform1f(u.time,0);gl.uniform1f(u.night,0)
      gl.uniform4f(u.actor,0,0,0,angle);gl.uniform4f(u.motion,0,0,0,0)
      gl.uniform1f(u.sleeping,0);gl.uniform4f(u.pose,0,0,0,0);gl.uniform4f(u.expression,0,0,0,0)
      courier(outfit,true)
      target.getContext('2d').drawImage(canvas,0,canvas.height-height,width,height,0,0,width,height)
      gl.viewport(0,0,canvas.width,canvas.height)
    },
    ground(x,y) {
      const u=(x-w/2)/f,v=(h/2-y)/f
      if(sp-v*cp<=.01) return null
      const r=ey/(sp-v*cp), forward=cp+v*sp
      return {x:ex+(u*cy+forward*sy)*r,z:ez+(u*sy-forward*cy)*r}
    },
    resize(width,height,quality) {
      w=width; h=height
      const density=Math.min(devicePixelRatio||1,1.8,Math.sqrt(1560000/(w*h)))*quality
      canvas.width=Math.round(w*density);canvas.height=Math.round(h*density)
      gl.viewport(0,0,canvas.width,canvas.height)
    },
    render(player,collected,clock,burst,people=[],outfit,growth=[]) {
      const {x,z,y,yaw,pitch,facing,gait,stride,dash}=player
      const room=art.interiors[player.room]
      time=clock;night=weather.period==='night' ? 1 : 0
      if(weather.weather==='sunset')night=Math.max(night,.48)
      if(weather.weather==='rain')night=Math.max(night,.28)
      if(weather.weather==='snow')night=Math.max(night,.14)
      sy=sin(yaw);cy=cos(yaw);sp=sin(pitch);cp=cos(pitch)
      f=Math.min(h*.94,Math.max(h*.724,w*.69))*(1-.079*dash)
      const scope=player.using==='scope',center=player.center||player
      const distance=scope ? 0 : (room ? 5.4 : w<h ? 5.75 : 6.03)*cp
      if(room)f*=.88
      if(player.photo)f=Math.min(w/(people.length ? 3.8 : 2.8),h/4.65)*distance/cp*player.zoom
      if(scope)f*=2.18
      if(player.using==='aquarium')f=Math.min(w/3.6,h/3.9)*distance/cp
      ex=center.x-sy*distance;ez=center.z+cy*distance
      const height=player.photo ? (player.action==='sit' ? .85 : 1.16) : player.using ? 1.27 : room ? 1.54 : 2.061
      ey=scope ? 6.6 : height+distance*sp/cp+y*.43
      if(room) {
        gl.clearColor(.163,.105,.212,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      } else {
        gl.clear(gl.DEPTH_BUFFER_BIT)
        gl.disable(gl.DEPTH_TEST);gl.disableVertexAttribArray(1)
        camera(sky);gl.uniform1f(sky.u.sunset,weather.weather==='sunset'?1:0)
        gl.bindBuffer(gl.ARRAY_BUFFER,triangle);gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0);gl.drawArrays(gl.TRIANGLES,0,3)
      }
      gl.enable(gl.DEPTH_TEST);gl.enableVertexAttribArray(1)
      camera(scene);gl.bindBuffer(gl.ARRAY_BUFFER,mesh)
      gl.vertexAttribPointer(0,3,gl.FLOAT,false,vertexBytes,0);gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,false,vertexBytes,12)
      gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.BYTE,false,vertexBytes,16)
      const u=scene.u
      gl.bindTexture(gl.TEXTURE_2D,room ? room.floor : cobbles)
      gl.uniform1f(u.indoors,room ? 1 : 0)
      gl.uniform3f(u.player,x,y,z);gl.uniform1f(u.pass,0)
      footprints.fill(80)
      let index=0
      for(const friend of people) {
        if(friend.room!==player.room) {friend.visible=false;continue}
        const dx=friend.x-ex,dz=friend.z-ez,forward=dx*sy-dz*cy,right=dx*cy+dz*sy
        friend.visible=player.photo || (forward>1 && !(forward<distance && Math.abs(right)<.64))
        if(friend.visible){footprints[index++]=friend.x+.064;footprints[index++]=friend.z+.042}
      }
      gl.uniform4fv(u.footprints,footprints)
      if(room)drawRoom(room,distance,player)
      else {
        draw(art.base)
        for(const part of art.sections) {
          const dx=part.x-ex,dz=part.z-ez, forward=dx*sy-dz*cy,right=dx*cy+dz*sy
          if(forward < -part.r || Math.abs(right)>Math.max(0,forward)*w/(2*f)+part.r*1.7+2) continue
          // Cut away only intervening scenery, not the town beyond the character.
          if(forward<distance-.31 && Math.abs(right)<part.r*.81+(player.photo ? 1.3 : .28)) continue
          draw(part)
          if(part.garden)for(let i=0;i<growth.length;i++)if(growth[i])draw(art.garden[i][growth[i]-1])
        }
      }
      gl.uniform1f(u.pass,1)
      if(!scope) {
        const prop=animateActor(gl,u,player,time)
        gl.uniform4f(u.actor,x,y+.045+(player.height||0),z,facing)
        gl.uniform4f(u.motion,stride,gait,y,dash)
        if(prop)draw(art.tools[prop])
      }
      for(const friend of people) {
        if(!friend.visible)continue
        const forward=(friend.x-ex)*sy-(friend.z-ez)*cy
        gl.uniform4f(u.actor,friend.x,.052,friend.z,friend.facing)
        gl.uniform4f(u.motion,friend.stride,friend.gait,0,0)
        const job=animateActor(gl,u,friend,time)
        const part=art.companions[friend.species]
        draw(part)
        if(forward<9 || player.photo) {
          gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);gl.uniform1f(u.outline,.014)
          draw(part);gl.disable(gl.CULL_FACE);gl.uniform1f(u.outline,0)
        }
        if(job)draw(art.tools[job])
      }
      gl.uniform1f(u.pass,2);n=0
      function sparkle(a,b,d,i) {
        gl.uniform4f(u.actor,a,b,d,.152*sin(time*2.2+i));draw(art.star)
        glow(a,b,d,1,.692,.127,2.36,.69)
        for(let j=0;j<6;j++) {
          const angle=j*2.39+time*1.6
          glow(a+.39*sin(angle),b+.682*cos(angle*1.75+i),d+.39*cos(angle),1,.91,.536,.123,.97)
        }
      }
      if(room) {
        for(const k of [-1,1]) {
          glow(k*1.82,2.49,-4.78,1,.67,.24,2.22,.32)
          glow(k*5.33,2.74,4.27,1,.67,.24,2.52,.48)
        }
        for(let i=0;i<33;i++) {
          const a=time*.36+i*2.4
          glow(4*sin(i*4.57)+.38*sin(a),2+.9*sin(a*.93),3.4*cos(i*3.9),1,.83,.52,.062+.02*sin(a),.74)
        }
        if(room===nest) {
          for(const prop of room.props)if(prop.type==='starlamp') {
            glow(prop.x,2.64,prop.z,1,.78,.26,3.2+.16*sin(time*2),.79)
            glow(prop.x,.12,prop.z,1,.66,.24,3.8,.34)
          }
        }
        if(player.room==='cottage') {
          glow(0,.94,-3.97,1,.32,.036,3.1+.22*sin(time*5),.94)
          for(let j=0;j<12;j++) {
            const a=(time*.77+j*.43)%1
            glow(.51*sin(j*4+time*.75),.49+a*1.57,-4.15,1,.55,.19,.14*(1.-a),1.-a)
          }
        }
      } else {
        if(!player.photo)stars.forEach((p,i)=>{if(!collected.has(i))sparkle(p.x,1.11+.126*sin(time*2.72+i),p.z,i)})
        if(collected.size===stars.length&&!scope&&!player.photo) {
          sparkle(x+cy*1.07,1.645+y+.16*sin(time*3.),z+sy*1.07,0)
          glow(beacon.x,6.19,beacon.z,1,.694,.185,8,.9)
          sparkle(beacon.x,8.852,beacon.z,1)
        }
        for(const {x,z} of doors) glow(x,1.25,z,1,.65,.29,3.48,.34+night*.34)
        if(night) for(const {x,z} of lamps) {
          glow(x,3.05,z,1,.543,.196,3.1,.8*night);glow(x,.121,z,1,.5,.136,4,.36*night)
        }
        for(let i=0;i<68;i++) {
          const t=time+i*4.73
          glow(14*sin(i*7.78)+sin(t),7-(i*2.12+time*.561)%7,14*cos(i*7.19)+cos(t),1,night ? .74 : .956,.694,.086+.052*sin(t),.863)
        }
        if(burst && time-burst.at<.83) {
          const t=(time-burst.at)/.83
          for(let j=0;j<23;j++) glow(burst.x+sin(j*2.4)*t*1.667,1+t*(2+cos(j*4.41)*1.76)-1.28*t*t,burst.z+cos(j*2.4)*t*1.667,1,.753,.188,.29*(1-t),1-t)
        }
      }
      gl.disableVertexAttribArray(2)
      if(!scope) {
        camera(hero)
        const body=hero.u
        animateActor(gl,body,player,time)
        gl.uniform4f(body.actor,x,y+.045+(player.height||0),z,facing)
        gl.uniform4f(body.motion,stride,gait,y,dash)
        courier(outfit)
      }
      camera(fx);gl.uniform1f(fx.u.unit,f*canvas.height/h)
      gl.bindBuffer(gl.ARRAY_BUFFER,particles);gl.bufferSubData(gl.ARRAY_BUFFER,0,lights.subarray(0,n))
      gl.vertexAttribPointer(0,4,gl.FLOAT,false,32,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,16)
      gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE)
      gl.drawArrays(gl.POINTS,0,n/8);gl.disable(gl.BLEND);gl.depthMask(true)
    }
  }
}

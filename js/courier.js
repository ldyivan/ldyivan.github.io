import {courierMesh} from './courier-model.js'

// Paint the face once in its own UV space; never flatten the head or the clothes.
function makeup() {
  const map=document.createElement('canvas');map.width=map.height=1024
  const ctx=map.getContext('2d');ctx.scale(1.024,1.024)
  function path(c,d){ctx.fillStyle=c;ctx.fill(new Path2D(d))}
  function dot(c,x,y,w,h=w){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,2*Math.PI);ctx.fill()}
  function wash(x,y,w,h,color) {
    ctx.save();ctx.translate(x,y);ctx.scale(w,h)
    const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(1,'#ff779000')
    dot(g,0,0,1);ctx.restore()
  }
  for(const side of [1,-1]) {
    ctx.save();if(side<0){ctx.translate(1000,0);ctx.scale(-1,1)}
    wash(767,666,138,69,'#ff636990');wash(730,477,183,93,'#ed786f85')
    for(let i=0;i<3;i++)path('#e86b7169',`M${745+i*21} 679l13-22-6-1-13 20Z`)
    path('#aa5852','M597 426Q719 354 814 415Q726 380 600 443Z')
    path('#c15753','M600 498Q719 398 817 487Q724 420 600 498')
    ctx.save()
    const eye=new Path2D('M582 556Q655 462 764 474Q835 499 799 587Q759 632 678 627Q607 608 582 556')
    ctx.clip(eye);ctx.fillStyle='#fffaf4';ctx.fillRect(543,425,316,220)
    path('#e5d9ee','M563 587Q678 475 834 548V427H574Z')
    const iris=ctx.createLinearGradient(0,489,0,630)
    for(const [t,c] of [[0,'#1c1434'],[.46,'#18415c'],[.75,'#11b4b3'],[1,'#88ffd9']])iris.addColorStop(t,c)
    dot('#231d37',689,543,87,97);dot(iris,689,538,79,94)
    dot('#161c39',689,537,42,64);dot('#0d5269',689,573,25,34)
    path('#8dffe8','M621 566Q640 604 686 604Q726 603 749 566Q725 633 686 625Q639 623 621 566Z')
    path('#ffe692','M688 548 696 566 713 572 696 577 688 597 681 577 663 572 681 566Z')
    dot('#ffffff',side===1?639:726,518,21);dot('#c4ffff',side===1?731:637,555,8);dot('#ffffff',660,602,6)
    ctx.restore()
    path('#361e39','M574 566C626 482 707 445 780 467Q823 476 847 438Q840 478 821 489L861 473Q845 508 820 508L831 520 809 555C795 471 654 464 574 566Z')
    path('#46203a','M760 479Q789 469 805 445L797 482 825 475 799 499Z')
    path('#6d323f','M709 628Q786 615 804 581Q800 612 788 616L804 620 780 621 778 631 767 624Z')
    dot('#fff1e3',788,655,12,5);ctx.restore()
  }
  wash(502,709,57,34,'#ee89657c');path('#bc6654','M492 704 503 697 509 711Z');dot('#fff6dd',495,688,8,5)
  wash(502,797,109,33,'#eb796b75')
  path('#853447','M422 778Q490 802 578 776Q539 822 499 821Q456 820 422 778Z')
  path('#fb8187','M457 802Q489 785 543 801 509 831 457 802Z');dot('#fffaec',494,828,18,4)
  return map
}

const vertex=`
attribute vec3 position,normal,albedo;
attribute vec2 group;
uniform vec4 motion;
uniform vec2 fit;
uniform float outline;
varying vec3 tint,N,local;
varying float material;
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
  vec3 p=position,n=normal;
  local=p;tint=albedo;material=group.x;
  float bone=group.y,t=motion.x,wind=sin(t*2.1),side=sign(position.x);
  if(bone==2.||bone==3.){
    float f=smoothstep(.13,2.2,-p.y);
    p.x+=f*(.122*sin(t*2.3+p.y+side)+.075*wind);
    p.z+=f*.187*cos(t*1.91+p.y);
    p.y+=f*.072*wind;
  }
  if(bone>=1.&&bone<=3.){
    float yaw=.153+.119*sin(t*1.34)+motion.y*.237;
    float tilt=.066*sin(t*1.72)-.036+motion.z*.16;
    p.y+=.476;
    p.yz=turn(tilt)*p.yz;n.yz=turn(tilt)*n.yz;
    p.xz=turn(-yaw)*p.xz;n.xz=turn(-yaw)*n.xz;
    p.xy=turn(.074+.038*wind)*p.xy;n.xy=turn(.074+.038*wind)*n.xy;
    p.y-=.507;
  }else if(bone==4.){
    float flap=.15*sin(t*5.6)+.039*wind;
    p.y+=1.21;
    p.xy=turn(side*flap)*p.xy;n.xy=turn(side*flap)*n.xy;
    p.z+=abs(p.x)*(.12*wind-.09);
    p.y-=1.21;
  }else if(bone==5.||bone==6.){
    float kick=side*.095*sin(t*2.39);
    p.y+=2.;p.yz=turn(kick)*p.yz;n.yz=turn(kick)*n.yz;p.y-=2.;
  }else if(bone==7.||bone==8.){
    float wave=max(motion.w,smoothstep(.67,.94,sin(t*1.33)));
    vec2 elbow=bone==7.?vec2(.958,-1.365):vec2(-.794,-1.448);
    float swing=bone==7.?(.075*wind+wave*(.32+.241*sin(t*10.))):(.087*sin(t*2.15));
    // Keep the shoulder still and blend the sleeve into the rotating cuff.
    if(bone==7. && material==0.)swing*=smoothstep(-.184,.108,p.x-elbow.x+.34*(p.z-.113));
    p.xy=elbow+turn(swing)*(p.xy-elbow);n.xy=turn(swing)*n.xy;
  }else if(bone==9.){
    p.y+=.039*sin(t*2.6+p.x*3.)*smoothstep(1.72,2.5,-p.y);
  }
  float angle=.315+.079*cos(t*1.08)-.148*motion.y;
  p.xz=turn(angle)*p.xz;n.xz=turn(angle)*n.xz;
  p.y+=1.63;
  float bank=.081+.028*sin(t*1.8);
  p.xy=turn(bank)*p.xy;n.xy=turn(bank)*n.xy;
  p.y+=.081*wind;p.x+=.12+.047*cos(t*1.4);
  N=n;
  p.xy+=n.xy*outline;
  gl_Position=vec4(p.xy*fit,-p.z*.13+outline*.39,1.-p.z*.068);
}`

export const courierFragment=`
precision highp float;
uniform sampler2D makeup;
uniform vec4 expression;
uniform vec2 gaze;
uniform float outline,night;
varying vec3 tint,N,local;
varying float material;
void main(){
  // A fine tinted outline separates the silhouette from the clouds.
  if(outline>0.){
    gl_FragColor=vec4(tint*vec3(.37,.24,.28)+vec3(.108,.047,.128),1.);
    return;
  }
  vec3 n=normalize(N);
  if(n.z<0.)n=-n;
  vec3 key=normalize(vec3(-.51,.73,.48));
  float l=dot(n,key),edge=clamp(1.-n.z,0.,1.);
  float band=smoothstep(.16,.25,l);
  float spec=max(0.,dot(n,normalize(key+vec3(0.,0.,1.))));
  vec3 lit=tint*(.935+.093*l);
  vec3 shade=tint*vec3(.586,.562,.764)+vec3(.043,.017,.064);
  vec3 col=mix(shade,lit,.73*band+.27*smoothstep(-.21,.81,l));
  float rim=pow(edge,3.5)*smoothstep(-.23,.45,n.y-n.x*.4);
  float m=floor(material+.5);
  if(m==4.){
    vec2 uv=vec2(.5+local.x/1.1,.5-local.y/1.1);
    float cheek=smoothstep(.313,.469,abs(local.x)+.08*local.y);
    col=mix(vec3(1.,.891,.81),vec3(1.,.677,.571),cheek*.62+.34*(1.-smoothstep(.17,.4,local.z)));
    float shadeLine=local.y+.048*cos(local.x*29.)+.04*cos(local.x*11.);
    col-=vec3(.037,.152,.101)*smoothstep(.041,.062,shadeLine);
    col-=vec3(.015,.081,.064)*smoothstep(.339,.357,abs(local.x)+local.y*.206);
    if(uv.y>.44&&uv.y<.646){
      float eye=smoothstep(.47,.527,uv.y)*(1.-smoothstep(.581,.627,uv.y));
      uv-=gaze*vec2(.014,.011)*eye;
      uv.y=.547+(uv.y-.547)/max(.067,1.-expression.x);
      if(uv.y<.44||uv.y>.655)uv.y=.29;
    }
    vec4 face=texture2D(makeup,uv);
    if(local.z>.126){
      float blush=1.-smoothstep(.015,.151,length(vec2(abs(local.x)-.292,(local.y+.188)*1.8)));
      col=mix(col,vec3(1.,.329,.327),.59*blush*expression.y);
      col=mix(col,face.rgb,face.a);
      if(expression.x>.78) {
        float lid=abs(local.y+.058+2.5*pow(abs(abs(local.x)-.216),2.));
        float lash=1.-smoothstep(.008,.019,lid);
        col=mix(col,vec3(.19,.1,.18),lash*(1.-smoothstep(.098,.136,abs(abs(local.x)-.216))));
      }
    }
  }else if(m==1.){
    col=mix(vec3(1.,.823,.723),vec3(.846,.469,.473),.82*smoothstep(-.684,-.638,local.y+.18*local.x));
  }else if(m==3.){
    float roots=smoothstep(.19,.43,local.y);
    float ends=smoothstep(.44,2.11,-local.y);
    vec3 hair=mix(tint,vec3(1.,.598,.408),.47*ends);
    float light=smoothstep(.035,.12,l+.08*n.z);
    col=hair*mix(vec3(.832,.607,.656),vec3(1.,.979,.945),.69*light+.31*(.5+l*.5));
    col*=1.-vec3(.126,.245,.302)*roots;
    col*=1.-vec3(.095,.209,.182)*smoothstep(.28,.55,-local.z);
    float sheen=local.y-.172+.177*local.x*local.x+.028*sin(49.*local.x);
    col+=vec3(.185,.183,.159)*(1.-smoothstep(.016,.044,abs(sheen)))*n.z;
    col+=vec3(.09,.083,.068)*pow(spec,17.);
  }else if(m==2.){
    col=tint*mix(vec3(.704,.397,.259),vec3(1.12,1.08,.97),smoothstep(-.38,.42,l));
    col+=vec3(.41,.479,.42)*(pow(spec,18.)+.38*smoothstep(.53,.58,abs(n.y)));
  }else if(m==5.){
    col=tint*(.7+.44*band)+vec3(.156,.28,.241)*pow(edge,2.)+vec3(.44)*smoothstep(.87,.97,spec);
  }else{
    col+=vec3(.121,.116,.133)*pow(spec,m==6.?26.:12.);
    col+=vec3(.024,.042,.073)*edge;
  }
  col+=vec3(.372,.317,.246)*rim;
  col=mix(col,vec3(.158,.094,.191),.51*smoothstep(.79,.995,edge));
  col=mix(col,col*vec3(.68,.736,.886)+vec3(.039,.033,.09)+rim*vec3(.053,.109,.194),night);
  gl_FragColor=vec4(col,1.);
}`

// Separate buffer pairs for the worn set and the fitting mirror: spinning a
// preview repaints the world, but never rebuilds or equips either mesh.
export function bindCourier(gl,program,walking) {
  const attributes=[['position',3,0],['normal',3,12],['albedo',3,24],['group',2,36]]
    .map(([name,size,offset])=>[gl.getAttribLocation(program,name),size,offset])
  const sets=Array.from({length:walking?2:1},()=>({vertices:gl.createBuffer(),indices:gl.createBuffer()}))
  const outline=gl.getUniformLocation(program,'outline')
  gl.useProgram(program)
  const active=gl.getParameter(gl.ACTIVE_TEXTURE)
  gl.activeTexture(gl.TEXTURE2)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,makeup())
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.uniform1i(gl.getUniformLocation(program,'makeup'),2)
  gl.activeTexture(active)
  return function draw(outfit,preview=false) {
    const set=sets[Number(preview)]
    gl.bindBuffer(gl.ARRAY_BUFFER,set.vertices)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,set.indices)
    const key=outfit.hat+':'+outfit.coat+':'+outfit.wings
    if(set.key!==key) {
      const mesh=courierMesh(outfit,walking)
      gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW)
      set.count=mesh.indices.length;set.key=key
    }
    for(const [loc,size,offset] of attributes) {
      gl.vertexAttribPointer(loc,size,gl.FLOAT,false,44,offset);gl.enableVertexAttribArray(loc)
    }
    gl.uniform1f(outline,0)
    gl.drawElements(gl.TRIANGLES,set.count,gl.UNSIGNED_SHORT,0)
    gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT)
    gl.uniform1f(outline,walking ? .014 : .0096)
    gl.drawElements(gl.TRIANGLES,set.count,gl.UNSIGNED_SHORT,0)
    gl.disable(gl.CULL_FACE)
    if(walking)for(const [loc] of attributes)if(loc>1)gl.disableVertexAttribArray(loc)
  }
}

export function createCourier(gl) {
  const program=gl.createProgram()
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,courierFragment]]) {
    const shader=gl.createShader(type)
    gl.shaderSource(shader,source);gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
  const draw=bindCourier(gl,program,false)
  const loc=name=>gl.getUniformLocation(program,name)
  const fit=loc('fit'),motion=loc('motion'),expression=loc('expression'),gaze=loc('gaze')
  return (outfit,t,x,y,greeting)=>{
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,scale=Math.min(w/2.86,h/3.415)
    gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniform2f(fit,scale/w,scale/h);gl.uniform4f(motion,t,x,y,greeting);gl.uniform2f(gaze,x,y)
    gl.uniform4f(expression,Math.max(0,1-Math.abs(t%4.9-3.27)*8.6),0,0,0)
    draw(outfit)
  }
}

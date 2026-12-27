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
    wash(778,668,142,74,'#fc6f7499');wash(730,477,183,93,'#f3998599')
    for(let i=0;i<3;i++)path('#e86b7169',`M${745+i*21} 679l13-22-6-1-13 20Z`)
    path('#924b48','M592 426Q712 353 814 419Q736 385 593 436Z')
    path('#c15753','M600 498Q719 398 817 487Q724 420 600 498')
    ctx.save()
    const eye=new Path2D('M577 564Q646 464 758 484Q849 505 802 598Q764 635 678 629Q590 613 577 564')
    ctx.clip(eye);ctx.fillStyle='#fffaf4';ctx.fillRect(543,425,316,220)
    path('#e5d9ee','M563 587Q678 475 834 548V427H574Z')
    const iris=ctx.createLinearGradient(0,489,0,630)
    for(const [t,c] of [[0,'#1c1434'],[.46,'#18415c'],[.75,'#11b4b3'],[1,'#88ffd9']])iris.addColorStop(t,c)
    dot('#231d37',684,543,87,96);dot(iris,684,538,79,94)
    dot('#161c39',684,537,44,64);dot('#0d5269',684,573,24,35)
    path('#8dffe8','M621 566Q640 604 686 604Q726 603 749 566Q725 633 686 625Q639 623 621 566Z')
    path('#ffe692','M688 548 696 566 713 572 696 577 688 597 681 577 663 572 681 566Z')
    dot('#ffffff',side===1?639:726,518,21);dot('#c4ffff',side===1?731:637,555,8);dot('#ffffff',660,602,6)
    ctx.restore()
    path('#361e39','M571 564C616 489 686 449 776 468Q821 480 845 441Q844 475 822 491L860 475Q844 508 821 509L835 519 811 554C793 464 650 465 571 564Z')
    path('#46203a','M760 479Q789 469 805 445L797 482 825 475 799 499Z')
    path('#6d323f','M738 630Q796 619 811 583L796 620 809 622 786 625 781 634 774 628Z')
    dot('#fff1e3',788,655,12,5);ctx.restore()
  }
  wash(502,709,57,34,'#ee89657c');path('#bc6654','M488 706 505 693 510 714Z');dot('#fff6dd',495,688,8,5)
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
    float yaw=.184+.108*sin(t*1.34)+motion.y*.25;
    float tilt=.066*sin(t*1.72)-.036+motion.z*.16;
    p.y+=.476;
    p.yz=turn(tilt)*p.yz;n.yz=turn(tilt)*n.yz;
    p.xz=turn(-yaw)*p.xz;n.xz=turn(-yaw)*n.xz;
    p.xy=turn(.074+.038*wind)*p.xy;n.xy=turn(.074+.038*wind)*n.xy;
    p.y-=.476;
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
    p.xy=elbow+turn(swing)*(p.xy-elbow);n.xy=turn(swing)*n.xy;
  }else if(bone==9.){
    p.y+=.039*sin(t*2.6+p.x*3.)*smoothstep(1.72,2.5,-p.y);
  }
  float angle=.386+.084*cos(t*1.08)-.138*motion.y;
  p.xz=turn(angle)*p.xz;n.xz=turn(angle)*n.xz;
  p.y+=1.63;
  float bank=.081+.028*sin(t*1.8);
  p.xy=turn(bank)*p.xy;n.xy=turn(bank)*n.xy;
  p.y+=.081*wind;p.x+=.12+.047*cos(t*1.4);
  N=n;
  gl_Position=vec4(p.xy*fit,-p.z*.13,1.-p.z*.068);
}`

const fragment=`
precision highp float;
uniform sampler2D makeup;
uniform vec4 motion;
uniform float blink;
varying vec3 tint,N,local;
varying float material;
void main(){
  vec3 n=normalize(N);
  if(n.z<0.)n=-n;
  vec3 key=normalize(vec3(-.51,.73,.48));
  float l=dot(n,key),edge=1.-n.z;
  float band=smoothstep(.16,.25,l);
  float spec=max(0.,dot(n,normalize(key+vec3(0.,0.,1.))));
  vec3 lit=tint*(.971+.085*l);
  vec3 shade=tint*vec3(.62,.607,.78)+vec3(.038,.013,.052);
  vec3 col=mix(shade,lit,.73*band+.27*smoothstep(-.21,.81,l));
  float rim=pow(edge,3.5)*smoothstep(-.23,.45,n.y-n.x*.4);
  if(material==4.){
    vec2 uv=vec2(.5+local.x/1.1,.5-local.y/1.1);
    float cheek=smoothstep(.42,.51,abs(local.x)+.08*local.y);
    col=mix(vec3(1.,.891,.81),vec3(1.,.677,.571),cheek*.62+.34*(1.-smoothstep(.17,.4,local.z)));
    col-=vec3(.015,.103,.083)*smoothstep(.092,.16,local.y+.012*sin(local.x*42.));
    if(uv.y>.44&&uv.y<.65){
      float eye=smoothstep(.47,.527,uv.y)*(1.-smoothstep(.581,.627,uv.y));
      uv-=motion.yz*vec2(.021,.012)*eye;
      uv.y=.547+(uv.y-.547)/max(.067,1.-blink);
      if(uv.y<.44||uv.y>.655)uv.y=.29;
    }
    vec4 face=texture2D(makeup,uv);
    if(local.z>.126)col=mix(col,face.rgb,face.a);
  }else if(material==3.){
    float roots=smoothstep(.21,.42,local.y);
    float ends=smoothstep(.5,2.12,-local.y);
    vec3 hair=mix(tint,vec3(.991,.588,.434),.52*ends);
    float light=smoothstep(-.1,.04,l+.096*n.z);
    col=hair*mix(vec3(.863,.681,.667),vec3(1.05,1.024,1.01),.71*light+.29*(.5+l*.5));
    col*=1.-vec3(.096,.19,.216)*roots;
    float sheen=local.y-.195+.188*local.x*local.x+.024*sin(45.*local.x);
    col+=vec3(.16,.138,.109)*(1.-smoothstep(.013,.065,abs(sheen)))*n.z;
    col+=vec3(.1,.077,.042)*pow(spec,17.);
  }else if(material==2.){
    col=tint*mix(vec3(.704,.397,.259),vec3(1.12,1.08,.97),smoothstep(-.38,.42,l));
    col+=vec3(.41,.479,.42)*(pow(spec,18.)+.38*smoothstep(.53,.58,abs(n.y)));
  }else if(material==5.){
    col=tint*(.7+.44*band)+vec3(.156,.28,.241)*pow(edge,2.)+vec3(.44)*smoothstep(.87,.97,spec);
  }else{
    col+=vec3(.104,.096,.127)*pow(spec,material==6.?26.:12.);
    col+=vec3(.024,.042,.073)*edge;
  }
  col+=vec3(.44,.354,.237)*rim;
  col=mix(col,vec3(.158,.094,.191),.86*smoothstep(.795,.997,edge));
  gl_FragColor=vec4(col,1.);
}`

export function createCourier(gl) {
  const program=gl.createProgram()
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(type)
    gl.shaderSource(shader,source);gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
  const uniform=name=>gl.getUniformLocation(program,name)
  const fit=uniform('fit'),motion=uniform('motion'),blink=uniform('blink')
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  for(const [name,size,offset] of [['position',3,0],['normal',3,12],['albedo',3,24],['group',2,36]]) {
    const loc=gl.getAttribLocation(program,name)
    gl.vertexAttribPointer(loc,size,gl.FLOAT,false,44,offset);gl.enableVertexAttribArray(loc)
  }
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,makeup())
  gl.generateMipmap(gl.TEXTURE_2D)
  let worn,count
  return function draw(outfit,t,x,y,greeting) {
    const key=outfit.hat+':'+outfit.coat+':'+outfit.wings
    if(worn!==key) {
      const mesh=courierMesh(outfit)
      gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW)
      count=mesh.indices.length;worn=key
    }
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,scale=Math.min(w/2.86,h/3.415)
    gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniform2f(fit,scale/w,scale/h);gl.uniform4f(motion,t,x,y,greeting)
    gl.uniform1f(blink,Math.max(0,1-Math.abs(t%4.9-3.27)*8.6))
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)
  }
}

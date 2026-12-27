// The shared courier is rigged in head units. Move knees before hips and
// elbows before shoulders, and rotate normals with the same bones.
export const townCourier=`
  attribute vec3 position,normal,albedo;
  attribute vec2 group;
  uniform vec4 actor,motion,pose,expression;
  uniform float sleeping,outline;
  varying vec3 tint,N,local;
  varying float material;
  void bend(inout vec2 p,inout vec2 n,vec2 pivot,float a){
    mat2 r=turn(a);p=pivot+r*(p-pivot);n=r*n;
  }
  void main(){
    vec3 p=position,n=normal;
    local=position;tint=albedo;material=group.x;
    float b=group.y,k=sign(p.x),stepCycle=sin(motion.x)*motion.y;
    float jump=min(1.,motion.z*3.),run=motion.w,seat=pose.w;
    float breeze=sin(time*2.32);
    if(b==1.||b==2.||b==3.){
      if(b!=1.){
        float tail=smoothstep(.09,2.1,-p.y);
        p.x+=tail*(.109*sin(time*2.25+p.y+k)-.33*k);
        p.z-=tail*(.264+.36*motion.y+.096*breeze);
        p.y+=tail*.075*breeze;
      }
      bend(p.xz,n.xz,vec2(0.),.074*sin(time*1.7));
      bend(p.yz,n.yz,vec2(-.497,0.),-.048+.039*breeze+.16*expression.y);
    }else if(b==4.){
      float fold=1.-max(jump,run);
      bend(p.xz,n.xz,vec2(.32*k,-.55),-k*(.31*fold+.106*sin(time*5.2)));
      bend(p.xy,n.xy,vec2(.31*k,-1.22),k*(.132*sin(time*5.2)-.12*fold));
      p.z+=.24*sleeping;
    }else if(b==5.||b==6.){
      float stride=k*stepCycle;
      float knee=smoothstep(2.91,3.19,-p.y)*(.63*max(0.,-k*cos(motion.x))*motion.y+.45*jump+.77*seat);
      bend(p.yz,n.yz,vec2(-3.04,.04),knee);
      bend(p.yz,n.yz,vec2(-1.94,0.),-.61*stride-.54*jump-1.31*seat);
    }else if(b==7.||b==8.||b==10.||b==11.){
      float raise=k<0.?pose.x:pose.y;
      float fold=smoothstep(.4,1.25,pose.z);
      if(b<9.){
        bend(p.yz,n.yz,vec2(-1.501,.064),-.15-.53*run-.72*fold);
        bend(p.xy,n.xy,vec2(k*.683,-1.501),k*.36*max(raise,0.));
      }
      float opening=.103+.05*breeze+.28*jump+.8*raise-.35*fold;
      bend(p.xy,n.xy,vec2(.43*k,-.828),k*opening);
      bend(p.yz,n.yz,vec2(-.828,0.),.65*k*stepCycle+.23*run-.69*pose.z);
    }else if(b==9.){
      float hem=smoothstep(1.73,2.53,-p.y);
      p.z-=hem*(.157*motion.y+.162*run);
      p.y+=hem*(.046*sin(time*2.6+3.*p.x)+.12*motion.y+.329*seat);
      p.z+=seat*hem*.35;
    }
    p.y+=4.68;
    bend(p.xy,n.xy,vec2(0.),expression.z);
    p.y+=expression.w*1.46-2.17*seat+.164*stepCycle*stepCycle+.028*sin(time*3.)*smoothstep(.2,2.,p.y);
    p.z+=p.y*(.037*motion.y+.091*run);
    if(sleeping>.5)bend(p.yz,n.yz,vec2(0.),-1.570796);
    bend(p.xz,n.xz,vec2(0.),-actor.w);
    p=actor.xyz+(p+n*outline)*.335;
    N=vec3(dot(n.xz,view.yx),n.y,dot(n.xz,vec2(-view.x,view.y)));
    N.yz=mat2(view.w,view.z,-view.z,view.w)*N.yz;
    gl_Position=project(p);
    gl_Position.z+=outline*.001;
  }
`

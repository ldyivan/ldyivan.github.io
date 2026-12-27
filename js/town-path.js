import { obstacles, edge } from './town-art.js'
import { halfWidth, halfDepth } from './town-rooms.js'

const {hypot,abs,sin,cos,atan2,PI,min,max}=Math
const clamp=(x,a,b)=>max(a,min(b,x))
export const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const radius=.34
// Walk and tap-to-walk share the same expanded footprints. The island is round;
// indoors we can also use the corners of the furniture as steering points.
export function constrainRoom(p,room) {
  const X=halfWidth-radius,Z=halfDepth-radius
  p.x=clamp(p.x,-X,X);p.z=clamp(p.z,-Z,Z)
  for(const {x,z,w,d} of room.furniture) {
    const u=w/2+radius,v=d/2+radius,dx=p.x-x,dz=p.z-z
    if(abs(dx)>=u || abs(dz)>=v)continue
    const ax=x+(dx<0 ? -u : u),az=z+(dz<0 ? -v : v)
    if(abs(ax)<=X && (abs(az)>Z || u-abs(dx)<v-abs(dz)))p.x=ax
    else if(abs(az)<=Z)p.z=az
    else if(abs(x)>abs(z))p.x=x>0 ? x-u : x+u
    else p.z=z>0 ? z-v : z+v
  }
  return p
}
function indoorRoute(start,end,room) {
  const corners=[]
  for(const {x,z,w,d} of room.furniture) for(const i of [-1,1]) for(const j of [-1,1]) {
    const point={x:x+i*(w/2+radius+.015),z:z+j*(d/2+radius+.015)}
    if(abs(point.x)<=halfWidth-radius && abs(point.z)<=halfDepth-radius)corners.push(point)
  }
  // A separating axis exists along X, Z or the segment normal.
  function clear(a,b) {
    const dx=(b.x-a.x)/2,dz=(b.z-a.z)/2
    return room.furniture.every(({x,z,w,d})=>{
      const u=w/2+radius-.001,v=d/2+radius-.001,m=a.x+dx-x,n=a.z+dz-z
      return abs(m)>u+abs(dx)||abs(n)>v+abs(dz)||abs(m*dz-n*dx)>u*abs(dz)+v*abs(dx)
    })
  }
  return route(start,end,corners,clear)
}
export function constrain(p) {
  const scale=min(1,edge/hypot(p.x,p.z))
  p.x*=scale; p.z*=scale
  for(const rock of obstacles) {
    const d=dist(p,rock)
    if(d<rock.r+radius) {
      const a=atan2(p.x-rock.x,p.z-rock.z)
      p.x=rock.x+sin(a)*(rock.r+radius)
      p.z=rock.z+cos(a)*(rock.r+radius)
    }
  }
  return p
}
// Straight segments between open points on the square, ring road and promenades.
const waypoints=[4.47,10.83,14.48].flatMap(r=>Array.from({length:16},(_,i)=>({x:r*sin(i*PI/8),z:r*cos(i*PI/8)})))
function clear(a,b) {
  const x=b.x-a.x,z=b.z-a.z
  return obstacles.every(o=>{
    const t=clamp(((o.x-a.x)*x+(o.z-a.z)*z)/(x*x+z*z||1),0,1)
    return hypot(a.x+x*t-o.x,a.z+z*t-o.z)>=o.r+radius-.001
  })
}
function route(start,end,points,visible) {
  if(visible(start,end)) return [end]
  const nodes=[start,end,...points], open=new Set(nodes), cost=new Map([[start,0]]), previous=new Map()
  while(open.size) {
    let from,best=Infinity
    for(const p of open) if(cost.get(p)+dist(p,end)<best) {from=p;best=cost.get(p)+dist(p,end)}
    if(!from) return []
    if(from===end) {
      const path=[]
      for(let at=end;at!==start;at=previous.get(at)) path.unshift(at)
      return path
    }
    open.delete(from)
    for(const to of open) {
      const d=cost.get(from)+dist(from,to)
      if(d<(cost.get(to)??Infinity) && visible(from,to)) {cost.set(to,d);previous.set(to,from)}
    }
  }
  return []
}

// Characters and the courier use exactly the same paths around buildings and furniture.
export function pathTo(start,end,room) {
  return room ? indoorRoute(start,end,room) : route(start,end,waypoints,clear)
}

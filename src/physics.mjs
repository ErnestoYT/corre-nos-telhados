import {inside} from './tracks.mjs'
export const stepTime=1/120
const radius=0.24
const approach=(current,target,max)=>current+Math.max(-max,Math.min(max,target-current))
export function runner(position){
 const [x,y,z]=position
 return {x,y,z,vx:0,vy:0,vz:0,grounded:true,coyote:0.1,buffer:0,facing:0,landed:false}
}
export function step(p, roofs, dx, dz, jump){
 const dt=stepTime
 p.landed=false
 p.buffer=jump ? 0.135 : Math.max(0,p.buffer-dt)
 p.coyote=p.grounded ? 0.1 : Math.max(0,p.coyote-dt)
 const acceleration=p.grounded ? (dx||dz ? 33 : 43) : 8
 p.vx=approach(p.vx,dx*10.5,acceleration*dt)
 p.vz=approach(p.vz,dz*10.5,acceleration*dt)
 const speed=Math.hypot(p.vx,p.vz)
 if(speed>10.5){p.vx*=10.5/speed;p.vz*=10.5/speed}
 if(speed>0.3)p.facing=Math.atan2(p.vx,p.vz)
 if(p.coyote>0 && p.buffer>0){
  p.vy=8.25;p.coyote=0;p.buffer=0;p.grounded=false
 }
 for(const axis of ['x','z']){
  const velocity=axis==='x'?'vx':'vz'
  const next=p[axis]+p[velocity]*dt
  const x=axis==='x'?next:p.x
  const z=axis==='z'?next:p.z
  const wall=roofs.some(r=>p.y<r.y-0.045 && inside(r,x,z,radius) && !inside(r,p.x,p.z,radius-0.001))
  if(wall)p[velocity]=0
  else p[axis]=next
 }
 const wasGrounded=p.grounded
 p.vy-=18.5*dt
 const nextY=p.y+p.vy*dt
 let top=-Infinity
 if(p.vy<=0){
  for(const r of roofs){
   if(p.y>=r.y-0.001 && nextY<=r.y && inside(r,p.x,p.z,radius*0.65))top=Math.max(top,r.y)
  }
 }
 p.grounded=top!==-Infinity
 if(p.grounded){
  p.landed=!wasGrounded
  p.y=top;p.vy=0
 }else p.y=nextY
}

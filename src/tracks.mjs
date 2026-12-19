export const roof = (x,z,w,d,y,kind='roof') => ({x,z,w,d,y,kind})
export const courses = [
 {name:'Quarteirão do Cinema', roofs:[
  roof(0,0,9,12,0),roof(0,13,8,8,0.5),roof(0,25,9,9,1),roof(0,36,9,8,1,'walk'),
  roof(0,48,10,9,1.65),roof(0,61,11,9,2.1),roof(0,74,14,12,2.5,'cinema')
 ], gates:[2,4,6], spawn:[0,0,-2]},
 {name:'Por cima das Antenas', roofs:[
  roof(0,0,9,12,0),roof(2,12,8,8,0.65),roof(4,23,8,8,1.3),roof(6,34,8,8,2.1),
  roof(3,45,8,8,2.7,'walk'),roof(0,56,8,8,3.15),roof(-3,67,8,8,3.75),roof(0,80,14,13,4.1,'cinema')
 ],gates:[2,4,6,7],spawn:[0,0,-2]}
]
export const inside = (r,x,z,pad=0) => Math.abs(r.x-x)<=r.w/2+pad && Math.abs(r.z-z)<=r.d/2+pad
export const onRoof = (r,p) => inside(r,p.x,p.z) && Math.abs(r.y-p.y)<0.15
export const checkpoint = (track,index) => {
 const r=track.roofs[track.gates[index-1]]
 return r ? [r.x,r.y,r.z] : track.spawn
}

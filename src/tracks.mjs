export const roof = (x,z,w,d,y,kind='roof') => ({x,z,w,d,y,kind})
export const courses = [
 {name:'Quarteirão do Cinema', roofs:[
  roof(0,0,9,12,0),roof(0,13,8,8,0.5),roof(0,25,9,9,1),roof(0,36,9,8,1,'walk'),
  roof(0,48,10,9,1.65),roof(0,61,11,9,2.1),roof(0,74,14,12,2.5,'cinema')
 ], gates:[2,4,6], spawn:[0,0,-2]},
 {name:'Por cima das Antenas', roofs:[
  roof(0,0,9,12,0),roof(2,12,8,8,0.65),roof(4,23,8,8,1.3),roof(6,34,8,8,2.1),
  roof(3,45,8,8,2.7,'walk'),roof(0,56,8,8,3.15),roof(-3,67,8,8,3.75),roof(0,80,14,13,4.1,'cinema')
 ],gates:[2,4,6,7],spawn:[0,0,-2]},
 {name:'Encontro no Morro · Difícil', roofs:[
  roof(0,0,9,12,0,'concrete'),roof(2.8,13,6.2,8,0.55,'tile'),
  roof(5.4,25.5,6,9,1.05,'garden'),roof(1,37,5.8,8,1.6,'metal'),
  roof(-3.2,48,6.6,8,2.15,'walk'),roof(-5.7,59.8,6,8.5,2.7,'tile'),
  roof(-2.2,71.7,5.9,8,3.35,'metal'),roof(1.7,83.2,5.8,8,3.95,'garden'),
  roof(5.15,94.7,6,8.8,4.55,'walk'),roof(1.3,107.2,6.4,8.5,5.18,'metal'),
  roof(-3,119.5,13,11,5.75,'cinema')
 ],gates:[2,4,6,8,10],spawn:[0,0,-2]},
 {name:'Passarelas da Enseada', roofs:[
  roof(0,0,10,12,0,'walk'),roof(-3,12,7,8,0.35,'metal'),
  roof(-6,23,7.5,9,.65,'walk'),roof(-9,35,7.5,9,1.30,'metal'),
  roof(-5,47,8,10,.8,'garden'),roof(-1.5,59,7.5,8,1.55,'metal'),
  roof(2,71,8,9,2.0,'tile'),roof(-1,84,13,12,2.5,'cinema')
 ],gates:[2,4,6,7],spawn:[0,0,-2]}
]
export const inside = (r,x,z,pad=0) => Math.abs(r.x-x)<=r.w/2+pad && Math.abs(r.z-z)<=r.d/2+pad
export const onRoof = (r,p) => inside(r,p.x,p.z) && Math.abs(r.y-p.y)<0.15
export const checkpoint = (track,index) => {
 const r=track.roofs[track.gates[index-1]]
 return r ? [r.x,r.y,r.z] : track.spawn
}

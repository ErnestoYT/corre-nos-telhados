import test from 'node:test'
import assert from 'node:assert/strict'
import {runner,step,stepTime} from '../src/physics.mjs'
import {roof,courses,onRoof} from '../src/tracks.mjs'

function jumpAt(fps){
 const roofs=[roof(0,0,8,40,0)]
 const p=runner([0,0,0])
 let accumulator=0, frame=0, tick=0, highest=0, launch=0
 for(;frame<fps*2;frame++){
  accumulator+=1/fps
  while(accumulator+1e-10>=stepTime){
   accumulator-=stepTime
   const jump=tick===55
   if(jump)launch=p.z
   step(p,roofs,0,1,jump)
   highest=Math.max(highest,p.y)
   if(tick>55&&p.landed)return {highest,distance:p.z-launch,seconds:(tick-55)*stepTime}
   tick++
  }
 }
 throw new Error('Sem aterrissagem')
}
test('30 e 60 quadros entregam o mesmo salto de passo fixo',()=>{
 const a=jumpAt(30)
 assert.deepEqual(a,jumpAt(60))
 assert.ok(a.highest>1.7&&a.highest<1.95)
 assert.ok(a.distance>8&&a.distance<10)
 console.log(a)
})
test('emenda coplanar mantém o pé apoiado e parede elevada bloqueia',()=>{
 const roofs=[roof(0,0,8,10,0),roof(0,10,8,10,0),roof(0,18,8,6,2)]
 const p=runner([0,0,1])
 for(let i=0;i<158;i++){step(p,roofs,0,1,false);assert.equal(p.grounded,true)}
 assert.ok(p.z>12&&p.z<15)
 for(let i=0;i<150;i++)step(p,roofs,0,1,false)
 assert.ok(p.z<15&&p.z>14.4)
})
test('tolerância de borda e comando em fila funcionam',()=>{
 const ledge=[roof(0,0,6,10,0)]
 const p=runner([0,0,4.9])
 while(p.grounded)step(p,ledge,0,1,false)
 for(let i=0;i<5;i++)step(p,ledge,0,1,false)
 step(p,ledge,0,1,true)
 assert.ok(p.vy>7)
 const floor=[roof(0,0,6,10,0)]
 const q=runner([0,0.14,0]);q.grounded=false;q.coyote=0;q.vy=-3
 step(q,floor,0,0,true)
 for(let i=0;i<10;i++)step(q,floor,0,0,false)
 assert.ok(q.vy>6)
})
test('corrida do Cinema pode atravessar todas as quinas e pousar nos checkpoints',()=>{
 const course=courses[0],p=runner(course.spawn)
 let trackIndex=0,gate=0
 for(let tick=0;tick<1500;tick++){
  const r=course.roofs[trackIndex]
  const ready=p.grounded&&onRoof(r,p)&&p.z>=r.z+r.d/2-.8&&trackIndex<course.roofs.length-1
  if(ready)trackIndex++
  step(p,course.roofs,0,1,ready)
  if(p.grounded&&gate<course.gates.length&&onRoof(course.roofs[course.gates[gate]],p))gate++
  if(gate===course.gates.length)break
 }
 assert.equal(gate,course.gates.length)
})

test('a segunda pista é transitável em todas as mudanças de direção',()=>{
 const course=courses[1],p=runner(course.spawn)
 let index=0,gate=0
 for(let tick=0;tick<1800;tick++){
  const r=course.roofs[index]
  const next=course.roofs[index+1]
  const jump=Boolean(next&&p.grounded&&onRoof(r,p)&&p.z>=r.z+r.d/2-1)
  if(jump)index++
  const target=course.roofs[index]
  const x=Math.max(-.52,Math.min(.52,(target.x-p.x)*.34))
  step(p,course.roofs,x,Math.sqrt(1-x*x),jump)
  if(p.grounded&&gate<course.gates.length&&onRoof(course.roofs[course.gates[gate]],p))gate++
  if(gate===course.gates.length)break
 }
 assert.equal(gate,course.gates.length)
})

test('as duas pistas novas são alcançáveis usando aceleração e mudanças laterais',()=>{
 for(const course of courses.slice(2)){
  const p=runner(course.spawn)
  let index=0,gate=0
  for(let i=0;i<2500;i++){
   const r=course.roofs[index]
   const jump=index<course.roofs.length-1&&p.grounded&&onRoof(r,p)&&p.z>=r.z+r.d/2-1.25
   if(jump)index++
   const diff=course.roofs[index].x-p.x
   const x=Math.abs(diff)>.85?Math.sign(diff)*Math.SQRT1_2:0
   step(p,course.roofs,x,x?Math.SQRT1_2:1,jump)
   if(p.grounded&&gate<course.gates.length&&onRoof(course.roofs[course.gates[gate]],p))gate++
   if(gate===course.gates.length||p.y< -5)break
  }
  assert.equal(gate,course.gates.length,course.name)
 }
})

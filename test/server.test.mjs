import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
import test from 'node:test'
import {io} from 'socket.io-client'
import {courses,onRoof} from '../src/tracks.mjs'
import {runner,step} from '../src/physics.mjs'

const port=process.env.CORRE_TEST_PORT||'3302'
const base='http://127.0.0.1:'+port
const course=courses[0]

function trajectory(){
 const frames=[]
 const p=runner(course.spawn)
 let roof=0
 for(let i=0;i<930;i++){
  const r=course.roofs[roof]
  const jump=p.grounded&&roof<course.roofs.length-1&&onRoof(r,p)&&p.z>=r.z+r.d/2-.8
  if(jump)roof++
  step(p,course.roofs,0,1,jump)
  if(i%6===0)frames.push({x:p.x,y:p.y,z:p.z,facing:p.facing,grounded:p.grounded})
 }
 return frames
}
test('dois sockets completam a corrida e iniciam revanche na mesma sala', {timeout:23000}, async t=>{
 const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:port},stdio:'inherit'})
 const nsp=[]
 t.after(async()=>{
  for(const s of nsp)s.disconnect()
  server.kill()
  await once(server,'exit')
 })
 for(let attempt=0;attempt<35;attempt++){
  try{if((await fetch(base+'/saude')).ok)break}catch{}
  await delay(80)
 }
 const connect=async()=>{
  const s=io(base,{transports:['websocket'],reconnection:false})
  nsp.push(s)
  await once(s,'connect')
  return s
 }
 const [a,b,c]=await Promise.all([connect(),connect(),connect()])
 let ra,rb,air=false
 a.on('room',v=>ra=v)
 b.on('room',v=>rb=v)
 a.on('opponent',v=>{if(!v.grounded&&v.y>.5)air=true})
 assert.deepEqual(await a.emitWithAck('join',{name:'Lia',create:true}),{ok:true})
 while(!ra)await delay(10)
 const code=ra.code
 assert.deepEqual(await b.emitWithAck('join',{name:'Caio',code}),{ok:true})
 assert.match((await c.emitWithAck('join',{name:'Ivo',code})).error,/cheia/)
 assert.match((await c.emitWithAck('join',{name:'Ivo',code:'XXXXX'})).error,/expirado/)
 for(const track of [2,3,0]){
  a.emit('track',track)
  while(ra.track!==track||rb?.track!==track)await delay(10)
 }
 a.emit('ready');b.emit('ready')
 while(!ra.start)await delay(10)
 assert.equal(ra.start,rb.start)
 await delay(Math.max(0,ra.start-Date.now()+20))
 const frames=trajectory()
 for(let i=0;i<frames.length+7;i++){
  if(i<frames.length)a.emit('motion',{...frames[i],round:1})
  if(i>=7)b.emit('motion',{...frames[i-7],round:1})
  await delay(50)
  if(ra.phase==='results')break
 }
 assert.equal(ra.phase,'results')
 assert.deepEqual(ra,rb)
 assert.ok(air)
 assert.ok(ra.players[0].time<ra.players[1].time)
 assert.ok(ra.players.every(p=>p.gate===3))
 assert.deepEqual(ra.players.map(p=>p.wins),[1,0])
 a.emit('ready');b.emit('ready')
 while(ra.round!==2)await delay(10)
 assert.equal(ra.code,code)
 assert.ok(ra.players.every(p=>p.time===null&&p.gate===0))
 assert.deepEqual(ra.players.map(p=>p.wins),[1,0])
 b.disconnect()
 while(ra.phase!=='lobby')await delay(10)
 assert.match(ra.message,/saiu/)
})

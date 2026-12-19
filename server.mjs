import express from 'express'
import compression from 'compression'
import {createServer} from 'node:http'
import {randomInt} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {Server} from 'socket.io'
import {courses,checkpoint,onRoof} from './src/tracks.mjs'
const app=express()
const http=createServer(app)
const io=new Server(http,{maxHttpBufferSize:4096})
const dist=new URL(process.env.GAME_DIST==='checks'?'./dist-check/':'./dist/',import.meta.url)
app.use(compression())
app.get('/saude',(_req,res)=>res.json({ok:true}))
app.get('/',(req,res)=>{
 const query=new URL(req.originalUrl,'http://localhost').search
 res.redirect(new URLSearchParams(query).has('sala')?'/telhados/'+query:'/corta-chapa/'+query)
})
app.get('/telhados',(_req,res)=>res.sendFile(fileURLToPath(new URL('index.html',dist))))
app.use('/assets',express.static(fileURLToPath(new URL('assets/',dist)),{immutable:true,maxAge:'1y'}))
app.use(express.static(fileURLToPath(dist)))
const rooms=new Map()
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const maxIdle=30*60_000
const players=room=>[...room.players.values()]
function broadcast(room){
 room.activity=Date.now()
 io.to(room.code).emit('room',{
  code:room.code, track:room.track, host:room.host, start:room.start, round:room.round,
  phase:room.phase, message:room.message, players:players(room).map(({id,name,color,ready,time,gate,wins})=>({id,name,color,ready,time,gate,wins}))
 })
}
function leave(socket){
 const room=rooms.get(socket.data.code)
 if(!room)return
 socket.leave(room.code)
 socket.data.code=null
 room.players.delete(socket.id)
 if(!room.players.size){rooms.delete(room.code);return}
 room.host=players(room)[0].id
 room.phase='lobby'
 room.start=0
 room.message='O outro corredor saiu. Compartilhe o convite para jogar de novo.'
 for(const p of players(room)){p.ready=false;p.time=null;p.gate=0;p.wins=0}
 broadcast(room)
}
io.on('connection',socket=>{
 socket.on('clock',reply=>{if(typeof reply==='function')reply(Date.now())})
 socket.on('join',(payload,reply)=>{
  if(typeof reply!=='function' || !payload || typeof payload!=='object')return
  const name=typeof payload.name==='string'?payload.name.trim().slice(0,18):''
  if(!name)return reply({error:'Escolha um apelido.'})
  let room
  if(payload.create===true){
   if(rooms.size>=200)return reply({error:'Servidor cheio. Tente novamente em alguns minutos.'})
   let code
   do{code=Array.from({length:5},()=>alphabet[randomInt(alphabet.length)]).join('')}while(rooms.has(code))
   const track=Number.isInteger(payload.track)&&courses[payload.track]?payload.track:0
   room={code,track,host:socket.id,phase:'lobby',round:0,start:0,activity:Date.now(),players:new Map()}
   rooms.set(code,room)
  }else{
   room=rooms.get(typeof payload.code==='string'?payload.code.trim().toUpperCase():'')
   if(!room || Date.now()-room.activity>=maxIdle)return reply({error:'Sala inexistente ou convite expirado.'})
   if(room.code===socket.data.code)return reply({ok:true})
   if(room.players.size>=2)return reply({error:'Esta sala está cheia.'})
  }
  leave(socket)
  socket.data.code=room.code
  socket.join(room.code)
  room.players.set(socket.id,{id:socket.id,name,color:players(room)[0]?.color===0?1:0,ready:false,time:null,gate:0,last:0,wins:0})
  room.message=''
  reply({ok:true})
  broadcast(room)
 })
 socket.on('leave',()=>leave(socket))
 socket.on('disconnect',()=>leave(socket))
 socket.on('track',track=>{
  const room=rooms.get(socket.data.code)
  if(!room || room.host!==socket.id || room.phase!=='lobby' || !Number.isInteger(track) || !courses[track])return
  room.track=track
  for(const p of players(room))p.ready=false
  broadcast(room)
 })
 socket.on('ready',()=>{
  const room=rooms.get(socket.data.code)
  if(!room || room.phase==='race')return
  const p=room.players.get(socket.id)
  p.ready=!p.ready
  room.message=''
  if(room.players.size===2 && players(room).every(p=>p.ready)){
   room.phase='race';room.start=Date.now()+3300;room.round++
   for(const p of players(room)){p.gate=0;p.time=null;p.last=0;p.ready=false;p.pos=null}
  }
  broadcast(room)
 })
 socket.on('motion',data=>{
  const room=rooms.get(socket.data.code)
  const now=Date.now()
  if(!room || room.phase!=='race' || now<room.start || !data || data.round!==room.round)return
  const p=room.players.get(socket.id)
  if(p.time!==null)return
  const {x,y,z,facing}=data
  if(![x,y,z,facing].every(Number.isFinite)||Math.abs(x)>220||Math.abs(z)>220||y>30||y< -18)return
  const track=courses[room.track]
  const [cx,cy,cz]=checkpoint(track,p.gate)
  const reset=data.reset===true && Math.hypot(x-cx,y-cy,z-cz)<0.4
  if(!reset && now-p.last<24)return
  if(p.pos && !reset && Math.hypot(x-p.pos.x,z-p.pos.z)>2.5+Math.min(2,(now-p.last)/1000)*12)return
  p.last=now;p.pos={x,y,z};room.activity=now
  socket.to(room.code).volatile.emit('opponent',{x,y,z,facing,grounded:data.grounded===true,reset,color:p.color,round:room.round})
  if(data.grounded===true && onRoof(track.roofs[track.gates[p.gate]],p.pos)){
   p.gate++
   if(p.gate===track.gates.length){
    p.time=now-room.start
    const [a,b]=players(room)
    if(a&&b&&a.time!==null&&b.time!==null){
     room.phase='results'
     if(a.time<b.time)a.wins++
     if(b.time<a.time)b.wins++
    }
   }
   broadcast(room)
  }
 })
})
setInterval(()=>{
 for(const [code,room] of rooms){
  if(Date.now()-room.activity<maxIdle)continue
  io.to(code).emit('expired')
  for(const p of players(room)){
   const s=io.sockets.sockets.get(p.id)
   if(s){s.leave(code);s.data.code=null}
  }
  rooms.delete(code)
 }
},30_000).unref()
http.listen(Number(process.env.PORT||3000),'0.0.0.0')

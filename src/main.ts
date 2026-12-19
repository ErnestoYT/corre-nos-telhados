/// <reference types="vite/client" />
import "@fontsource/barlow-condensed/latin-900.css"
import "@fontsource/dm-sans/latin-600.css"
import "@fontsource/dm-sans/latin-800.css"
import {io} from 'socket.io-client'
import {World} from './world'
import {courses, checkpoint, onRoof} from './tracks.mjs'
import {runner,step,stepTime} from './physics.mjs'
import './style.css'

type Track=typeof courses[number]
type Mode='story'|'finale'|'training'|'online'
type Person={id:string;name:string;color:number;ready:boolean;time:number|null;gate:number;wins?:number}
type Room={code:string;track:number;host:string;start:number;round:number;phase:'lobby'|'race'|'results';message?:string;players:Person[]}
type Remote={x:number;y:number;z:number;facing:number;grounded:boolean;reset:boolean;color:number;round:number}
type Progress={chapter:number;gate:number;complete:boolean;version?:number;pending?:boolean}
const app=document.querySelector<HTMLDivElement>('#app')!
app.innerHTML=`
 <canvas id="world" aria-label="Bairro em 3D"></canvas>
 <div id="shade"></div>
 <header class="brand"><span class="logo">↑</span><strong>Corre nos Telhados</strong></header>
 <main id="panel"></main>
 <aside id="hud" hidden><div id="task"></div><div id="race-info"><strong id="timer"></strong><span id="counter"></span></div>
 <div class="tools"><button id="again" aria-label="Voltar ao checkpoint" title="Voltar ao checkpoint">↻</button><button id="gear" aria-label="Configurações" title="Configurações">⚙</button></div></aside>
 <div id="fps" hidden></div><div id="countdown" aria-live="polite"></div>
 <div id="touch" hidden><div id="look"></div><div id="stick" aria-label="Analógico virtual"><i></i></div><button id="jump" aria-label="Pular">↑<small>PULAR</small></button></div>
 <div id="dialog" hidden><div><strong id="speaker" hidden></strong><p></p></div><button>Avançar <span>↵</span></button></div>
 <div id="notice" role="status"></div>`
const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id)! as T
const panel=el('panel'),canvas=el<HTMLCanvasElement>('world'),touch=el('touch')
const get=<T>(key:string,fallback:T):T=>{try{return JSON.parse(localStorage.getItem(key)??'null')??fallback}catch{return fallback}}
const set=(key:string,value:unknown)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
const escape=(value:string)=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))
const invite=(new URLSearchParams(location.search).get('sala')??'').slice(0,5).toUpperCase()
const prefs=get('ct-prefs',{quality:'auto',controls:'auto',fps:false})
let progress=get<Progress>('ct-story',{chapter:0,gate:0,complete:false,version:2})
let story:typeof import('./story')|undefined
const finaleTrack=courses[2]
const emptyFinale={gate:0,elapsed:0,complete:false}
let finale=get('ct-finale',emptyFinale)
if(!Number.isInteger(finale.gate)||finale.gate<0||finale.gate>finaleTrack.gates.length||!Number.isFinite(finale.elapsed)||finale.elapsed<0)finale={...emptyFinale}
let world:World
try{world=new World(canvas)}catch{
 panel.innerHTML='<section class="card"><h1>O bairro precisa de WebGL</h1><p>Ative a aceleração gráfica do navegador e tente abrir o jogo de novo.</p></section>'
 throw new Error('WebGL indisponível')
}
const socket=io({autoConnect:false,reconnection:true})
let room:Room|undefined
let route=0, track:Track=courses[0], mode:Mode='training'
let p=runner(track.spawn), gate=0, currentRoof=0, yaw=0, pitch=.43, jump=false, active=false, finished=false
let phase='menu', modal=false, back:()=>void=home
let started=0, finalTime=0, clockOffset=0, bestPing=Infinity, accumulator=0,lastSend=0
let remote:Remote|undefined, displayed:Remote|undefined, rivalColor=-1
let localColor=-1
let keys=new Set<string>()
let joyX=0,joyY=0
let dialog:string[]=[]
let dialogDone:(()=>void)|undefined
let quality=1, average=60, measurement=0, slow=0, fast=0, sinceAdjust=0
let notification=0
const state=()=>room?.players.find(person=>person.id===socket.id)
const controls=matchMedia('(pointer: coarse)')
let usedTouch=false
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!usedTouch){usedTouch=true;updateTouch()}},{capture:true})
const gpu=(()=>{
 try{
  const context=document.createElement('canvas').getContext('webgl')
  const debug=context?.getExtension('WEBGL_debug_renderer_info')
  const name=debug?String(context?.getParameter(debug.UNMASKED_RENDERER_WEBGL)??''):''
  context?.getExtension('WEBGL_lose_context')?.loseContext()
  return name
 }catch{return ''}
})()
const memory=(navigator as Navigator & {deviceMemory?:number}).deviceMemory
const lowHint=(memory!==undefined&&memory<=4)||(/Mali|Adreno|PowerVR/i.test(gpu)&&controls.matches)||(/SwiftShader|llvmpipe/i.test(gpu))
const labels=['Baixo','Médio','Alto']
function selectQuality(){
 const initial=lowHint?0:2
 quality=prefs.quality==='auto'?initial:Math.max(0,labels.indexOf(prefs.quality))
 world.setQuality(quality)
}
selectQuality()
world.rebuild(track.roofs)
world.pose(world.player,p,track.roofs,0)
world.follow(p,-.26,.48,1,true)
world.target(track.roofs[2])
const clockFormat=new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:false})
const elapsed=(ms:number)=>clockFormat.format(ms/1000)+' s'
const liveNow=()=>Date.now()+clockOffset
const raceNow=()=>mode==='online'?liveNow():performance.now()
const onlineMe=()=>mode==='online'?state():undefined
function ping(){
 if(!socket.connected)return
 const mark=Date.now()
 socket.timeout(2500).emit('clock',(err:Error|null,server:number)=>{
  const returnAt=Date.now()
  if(err||!Number.isFinite(server))return
  const rtt=returnAt-mark
  if(rtt<=bestPing+25){bestPing=Math.min(rtt,bestPing);clockOffset=server-(returnAt+mark)/2}
 })
}
socket.on('connect',()=>{bestPing=Infinity;ping();setTimeout(ping,350);setTimeout(ping,950)})
setInterval(()=>{bestPing=Infinity;ping()},15000)
function toast(text:string){
 el('notice').textContent=text
 clearTimeout(notification)
 notification=window.setTimeout(()=>{el('notice').textContent=''},4200)
}
function show(content:string,kind=''){
 panel.className=kind
 panel.innerHTML=content
 panel.hidden=false
 document.body.classList.add('overlay')
 updateTouch()
}
function hide(){
 panel.hidden=true
 document.body.classList.remove('overlay')
 updateTouch()
}
function button(id:string,action:()=>void){
 el(id).addEventListener('click',action)
}
function leave(){
 socket.emit('leave')
 room=undefined;active=false;remote=undefined;displayed=undefined
 world.rival.root.setEnabled(false);world.rival.ground.setEnabled(false)
}
function home(){
 leave();phase='menu';modal=false
 el('dialog').hidden=true;dialog=[];dialogDone=undefined
 el('hud').hidden=true;el('countdown').textContent=''
 show(`<section class="home-card"><div class="kicker"><i></i> PARKOUR NO BAIRRO</div>
 <h1>Corre nos<br><em>Telhados</em></h1><p>Corra pelo bairro, salte entre telhados e devolva o sinal à Rádio Maré.</p>
 <nav><button class="primary" id="story">${progress.complete&&progress.version!==2?'Nova história':progress.chapter||progress.gate||progress.complete?'Continuar história':'Modo história'} <span>↑</span></button>
 <button id="online">Corrida online <span>⇄</span></button><button id="train">Treino <span>→</span></button>
 <button id="settings">Configurações <span>⚙</span></button></nav></section>
 <div class="menu-note"><span>WASD / SETAS &nbsp; MOVER</span><span>ESPAÇO &nbsp; PULAR</span></div>`,'home')
 button('story',()=>void loadStory());button('online',()=>onlineForm(''));button('train',training)
 button('settings',()=>settings(home))
}
const wrap=(heading:string,body:string)=>`<section class="card"><h2>${heading}</h2>${body}</section>`
const tracks=()=>courses.map((c,i)=>`<option value="${i}">${c.name}</option>`).join('')
function training(){
 phase='trainingMenu';active=false
 const records=courses.map((c,i)=>{const time=get('ct-best-'+i,0);return `<li>${c.name}<strong>${time?elapsed(time):'—'}</strong></li>`}).join('')
 show(wrap('Treino',`<label>Pista<select id="track">${tracks()}</select></label>
 <h3>Melhores tempos</h3><ul class="scores">${records}</ul>
 <div class="row"><button id="play" class="primary">Correr</button><button id="home">Voltar</button></div>`))
 button('play',()=>{route=Number(el<HTMLSelectElement>('track').value);begin(courses[route],'training',0,performance.now()+3000)})
 button('home',home)
}
function onlineForm(code:string, name=get('ct-name','')){
 phase='onlineForm';active=false;el('hud').hidden=true
 show(wrap('Corrida online',`<p>${code?'Você recebeu um convite para correr.':'Crie uma sala para duas pessoas ou entre pelo convite.'}</p>
 <label>Apelido<input id="name" maxlength="18" autocomplete="nickname" placeholder="Seu apelido" value="${escape(name)}"></label>
 <label>Código da sala<input id="code" maxlength="5" autocapitalize="characters" placeholder="Ex. AB2CD" value="${escape(code)}"></label>
 <p id="form-status" role="status"></p>
 <div class="row"><button id="join" class="primary">Entrar com código</button><button id="create">Criar sala</button><button id="home">Voltar</button></div>`))
 const join=(create:boolean)=>{
  const name=el<HTMLInputElement>('name').value.trim()
  const code=el<HTMLInputElement>('code').value.trim().toUpperCase()
  const status=el('form-status')
  if(!name){status.textContent='Escolha um apelido.';return}
  if(!create && code.length!==5){status.textContent='Digite o código de cinco caracteres.';return}
  set('ct-name',name)
  status.textContent='Conectando… O servidor pode levar um momento para acordar.'
  const buttons=[el<HTMLButtonElement>('join'),el<HTMLButtonElement>('create')]
  buttons.forEach(btn=>btn.disabled=true)
  if(!socket.connected)socket.connect()
  socket.timeout(75_000).emit('join',{name,code,create,track:0},(err:Error|null,response:{error?:string})=>{
   buttons.forEach(btn=>btn.disabled=false)
   if(err||response?.error)status.textContent=response?.error??'A conexão demorou demais. Tente de novo.'
   else if(phase!=='onlineForm' && phase!=='lobby')leave()
  })
 }
 button('join',()=>join(false));button('create',()=>join(true));button('home',home)
 el('name').addEventListener('keydown',e=>{if((e as KeyboardEvent).key==='Enter')join(!el<HTMLInputElement>('code').value)})
}
function lobby(){
 if(!room)return
 phase='lobby';active=false;finished=false
 el('hud').hidden=true;el('countdown').textContent=''
 world.rival.root.setEnabled(false);world.rival.ground.setEnabled(false)
 const list=room.players.map(person=>`<li><span><i class="dot c${person.color}"></i>${escape(person.name)}</span><strong>${person.ready?'Pronto':'Aguardando'}</strong></li>`).join('')
 show(wrap('Sala '+room.code,`<p>${room.message||'Duas vagas para a corrida. Convide alguém e marque Pronto.'}</p>
 <ul class="scores">${list}${room.players.length===1?'<li>Vaga livre <strong>—</strong></li>':''}</ul>
 <label>Pista<select id="room-track" ${room.host!==socket.id?'disabled':''}>${tracks()}</select></label>
 <div class="row"><button class="primary" id="ready">${state()?.ready?'Cancelar pronto':'Pronto'}</button><button id="copy">Copiar convite</button><button id="home">Sair</button></div>
 <input id="invite-box" readonly hidden aria-label="Link do convite">`))
 const select=el<HTMLSelectElement>('room-track')
 select.value=String(room.track);select.onchange=()=>socket.emit('track',Number(select.value))
 button('ready',()=>socket.emit('ready'));button('home',home)
 button('copy',()=>void copyInvite())
}
async function copyInvite(){
 if(!room)return
 const url=new URL('/telhados/',location.origin)
 url.searchParams.set('sala',room.code)
 try{await navigator.clipboard.writeText(url.href);toast('Convite copiado. Cole no WhatsApp.')}
 catch{
  const field=el<HTMLInputElement>('invite-box')
  field.hidden=false;field.value=url.href;field.focus();field.select()
  toast('Selecione e copie o link do convite.')
 }
}
function lost(text:string){
 if(!room)return
 const code=room.code
 leave();modal=false;el('hud').hidden=true;el('countdown').textContent=''
 show(wrap('Corrida interrompida',`<p>${text}</p><div class="row"><button class="primary" id="return-room">Entrar de novo</button><button id="home">Menu principal</button></div>`))
 button('return-room',()=>onlineForm(code));button('home',home)
}
socket.on('disconnect',()=>lost('A conexão caiu. Se o amigo ainda estiver na sala, você pode entrar com o mesmo código.'))
socket.on('expired',()=>lost('O convite expirou. Crie outra sala para correr.'))
socket.on('opponent',(data:Remote)=>{
 if(room?.round===data.round){remote=data;if(data.reset||!displayed)displayed={...data}}
})
socket.on('room',(next:Room)=>{
 if(!room && phase!=='onlineForm' && phase!=='lobby'){socket.emit('leave');return}
 const changed=next.round!==room?.round||next.phase==='race'&&room.phase!=='race'
 room=next
 if(next.phase==='lobby'){modal=false;lobby();return}
 if(next.phase==='race' && changed){
  route=next.track;begin(courses[route],'online',0,next.start)
 }
 const me=state()
 if(me){gate=me.gate;updateTarget();if(me.time!==null){finished=true;finalTime=me.time}}
 if(next.phase==='results' && !modal)results()
})
function settings(returnTo:()=>void){
 leavePointer()
 modal=true;back=returnTo;keys.clear();jump=false;joyX=joyY=0
 el('dialog').hidden=true
 const option=(v:string,label:string)=>`<option value="${v}">${label}</option>`
 show(wrap('Configurações',`
 <label>Controles<select id="control-choice">${option('auto','Automático')}${option('keyboard','Teclado e mouse')}${option('touch','Toque')}</select></label>
 <label>Gráficos<select id="quality-choice">${option('auto','Automático')}${labels.map(q=>option(q,q)).join('')}</select></label>
 <p id="quality-use"></p><label class="toggle"><input id="fps-choice" type="checkbox"> Mostrar FPS</label>
 <details><summary>Detalhes do aparelho</summary><dl>
 <dt>Resolução da tela</dt><dd>${screen.width} × ${screen.height} px</dd>
 <dt>Janela do jogo</dt><dd>${innerWidth} × ${innerHeight} px</dd>
 ${navigator.hardwareConcurrency?'<dt>Processadores lógicos</dt><dd>'+navigator.hardwareConcurrency+'</dd>':''}
 ${memory?'<dt>Memória aproximada</dt><dd>'+memory+' GB</dd>':''}
 ${gpu?'<dt>GPU</dt><dd>'+escape(gpu)+'</dd>':''}
 </dl></details><div class="row"><button class="primary" id="close-settings">Voltar</button>${active?'<button id="exit-race">Sair da partida</button>':''}</div>`))
 const q=el<HTMLSelectElement>('quality-choice'), c=el<HTMLSelectElement>('control-choice'), f=el<HTMLInputElement>('fps-choice')
 q.value=prefs.quality;c.value=prefs.controls;f.checked=prefs.fps
 q.onchange=()=>{prefs.quality=q.value;selectQuality();sinceAdjust=slow=fast=0;refresh();set('ct-prefs',prefs)}
 c.onchange=()=>{prefs.controls=c.value;updateTouch();set('ct-prefs',prefs)}
 f.onchange=()=>{prefs.fps=f.checked;refresh();set('ct-prefs',prefs)}
 button('close-settings',closeSettings);if(active)button('exit-race',home)
 refresh()
}
function closeSettings(){modal=false;back();el('dialog').hidden=!dialog.length}
function refresh(){
 const label=(prefs.quality==='auto'?'Automático · ':'')+labels[quality]
 const settingsLabel=document.getElementById('quality-use')
 if(settingsLabel)settingsLabel.textContent=label
 el('fps').hidden=!prefs.fps
 el('fps').textContent=Math.round(average)+' FPS · '+label
}
function updateTouch(){
 touch.hidden=!active||modal||finished||!!dialog.length||!(prefs.controls==='touch'||(prefs.controls==='auto'&&(controls.matches||usedTouch)))
}
controls.addEventListener('change',updateTouch)

function begin(next:Track,newMode:Mode,nextGate:number,start:number){
 mode=newMode;track=next;gate=nextGate;started=start
 phase='play';active=true;finished=false;modal=false;finalTime=0;dialog=[];dialogDone=undefined
 el('dialog').hidden=true
 remote=displayed=undefined;rivalColor=-1
 world.rival.root.setEnabled(false);world.rival.ground.setEnabled(false)
 world.rebuild(track.roofs,route)
 spawn(false)
 el('hud').hidden=false
 updateTarget();hide()
}
function spawn(tell=true){
 p=runner(checkpoint(track,gate));currentRoof=gate>0?track.gates[gate-1]:0;yaw=0;pitch=.43;accumulator=0
 world.follow(p,yaw,pitch,1,true)
 if(tell&&mode==='online'&&room&&liveNow()>=started){
  socket.emit('motion',{x:p.x,y:p.y,z:p.z,facing:p.facing,grounded:true,round:room.round,reset:true})
  lastSend=performance.now()
 }
}
function updateTarget(){
 world.target(track.roofs[track.gates[gate]])
 const task=el('task')
 if(mode==='story'){
  const c=progress.chapter
  const chapter=story?.chapters[c]
  task.innerHTML=`<small>CAPÍTULO ${c+1} · ${chapter?.title??''}</small><strong>${chapter?.objectives[gate]??(progress.complete?'Rádio Maré no ar':'Sintonize a Rádio Maré')}</strong>`
 }else task.innerHTML=`<small>${mode==='online'?'CORRIDA ONLINE':mode==='finale'?'CAPÍTULO FINAL · PRIMEIRA LARGADA':'TREINO'}</small><strong>${track.name}</strong>`
}
function saveStory(){set('ct-story',{...progress,version:2})}
async function loadStory(){
 if(!progress||!Number.isInteger(progress.chapter)||!Number.isInteger(progress.gate)||progress.chapter<0||progress.chapter>2||progress.gate<0||progress.gate>(progress.chapter===2?2:1))progress={chapter:0,gate:0,complete:false}
 if(progress.complete&&progress.version!==2)progress={chapter:0,gate:0,complete:false,version:2}
 story??=await import('./story')
 if(progress.complete&&finale.gate>0&&!finale.complete){startFinale(true);return}
 const chapter=story.chapters[progress.chapter]
 route=progress.chapter
 begin({name:chapter.title,...chapter},'story',progress.complete?2:progress.gate,performance.now())
 if(progress.complete){showEnding();return}
 if(progress.gate===2){radioConsole();return}
 world.radioMarker(track.roofs[track.gates[0]],progress.chapter,progress.gate===1&&!progress.pending)
 if(progress.pending)storyAction()
 else if(progress.gate===0)lines(chapter.opening)
}
const dialogButton=el('dialog').querySelector<HTMLButtonElement>('button')!
function lines(next:string[],done?:()=>void,label='Avançar'){
 dialog=[...next];dialogDone=done;leavePointer();keys.clear();jump=false
 el('dialog').hidden=false
 dialogButton.textContent=label
 writeDialogLine(dialog[0])
 updateTouch()
}
function writeDialogLine(line:string){
 const [name,...rest]=line.split(' · ')
 const speaker=el('speaker')
 speaker.hidden=!rest.length;speaker.textContent=rest.length?name:''
 el('dialog').querySelector('p')!.textContent=rest.length?rest.join(' · '):line
}
function advance(){
 if(!dialog.length)return
 dialog.shift()
 if(dialog.length){writeDialogLine(dialog[0]);return}
 el('dialog').hidden=true
 const cb=dialogDone;dialogDone=undefined;cb?.();updateTouch()
}
dialogButton.onclick=advance
function storyAction(){
 if(!story)return
 const chapter=story.chapters[progress.chapter]
 lines([chapter.prompt],()=>{
  progress.pending=false;saveStory()
  world.activateRadio()
  sound()
  lines(chapter.found)
 },chapter.interaction)
}
async function storyGate(){
 if(!story)return
 if(gate===1){
  progress.gate=1;progress.pending=true;saveStory()
  storyAction()
 }else if(progress.chapter<2){
  progress.chapter++;progress.gate=0;saveStory()
  await loadStory()
 }else{
  progress.gate=2;saveStory();radioConsole()
 }
}
function radioConsole(){
 if(!story)return
 finished=true;leavePointer();keys.clear();updateTouch()
 show(wrap('Central de transmissão',`<p>O transmissor está ligado. Em qual frequência você coloca a Rádio Maré?</p>
  <div class="row dial"><button id="freq-low">85,1 FM</button><button id="freq-main">87,5 FM</button><button id="freq-high">91,3 FM</button></div>
  <p id="radio-status" role="status"></p><details><summary>Conferir o rádio da marquise</summary><p>Adesivo no rádio reserva · MARÉ FM ${story.frequency}</p></details>`))
 for(const [id,frequency] of [['freq-low','85,1'],['freq-main','87,5'],['freq-high','91,3']]){
  button(id,()=>{
   if(frequency!==story?.frequency){el('radio-status').textContent='Só chiado. Tente outra frequência.';return}
   progress.complete=true;progress.version=2;saveStory();hide();showEnding()
  })
 }
}
function showEnding(){
 if(!story)return
 finished=true
 updateTarget();updateTouch()
 world.broadcastLights()
 lines(story.ending,()=>{
  active=false;el('hud').hidden=true
  show(wrap('Rádio Maré no ar',`<p>O sinal voltou. Agora falta disputar a corrida do bairro, da marquise até o alto do morro.</p>
   <div class="row"><button class="primary" id="finale">${finale.complete?'Disputar a final de novo':'Disputar a final'}</button><button id="home">Menu principal</button><button id="replay">Recomeçar história</button></div>`))
  button('finale',()=>startFinale())
  button('home',home)
  button('replay',()=>{finale={...emptyFinale};set('ct-finale',finale);progress={chapter:0,gate:0,complete:false,version:2};saveStory();void loadStory()})
 })
}
function startFinale(resume=false){
 route=2
 if(!resume){finale={...emptyFinale};set('ct-finale',finale)}
 begin(finaleTrack,'finale',finale.gate,performance.now()-finale.elapsed)
 if(!resume)lines([
  'Caio · Essa é a última corrida da noite. No morro, as passarelas são mais estreitas. Procure as faixas claras e alinhe antes da beirada.',
  'Lia · Se a frente tá fora do eixo, eu ajusto ainda no telhado. Na rua já tem gente gritando o meu nome.'
 ],()=>{started=performance.now()+3000})
}
function finishFinale(){
 finished=true;active=false;leavePointer();updateTouch()
 el('hud').hidden=true
 const medal=finalTime<=18000?'Ouro':finalTime<=28000?'Prata':'Bronze'
 const best=get('ct-best-finale',0)
 if(!best||finalTime<best)set('ct-best-finale',finalTime)
 show(wrap('O bairro cruzou a linha',`<p class="big-time">${elapsed(finalTime)}</p>
  <p>Medalha de ${medal}. Na subida, Lia ouve o bairro inteiro repetindo a transmissão da Maré.</p>
  <p>Ouro até 18 s · Prata até 28 s · Bronze na chegada</p>
  <div class="row"><button class="primary" id="retry">Correr de novo</button><button id="home">Menu principal</button></div>`))
 button('retry',()=>startFinale());button('home',home)
}
function results(){
 leavePointer();finished=true;updateTouch()
 if(mode==='training'){
  const best=get('ct-best-'+route,0)
  const record=!best||finalTime<best
  if(record)set('ct-best-'+route,finalTime)
  show(wrap('Chegada',`<p class="big-time">${elapsed(finalTime)}</p><p>${record?'Novo recorde pessoal.':'Melhor tempo: '+elapsed(best)}</p>
   <div class="row"><button class="primary" id="retry">Correr de novo</button><button id="home">Menu principal</button></div>`))
  button('retry',()=>begin(courses[route],'training',0,performance.now()+3000));button('home',home);return
 }
 if(!room)return
 const sorted=[...room.players].sort((a,b)=>(a.time??Infinity)-(b.time??Infinity))
 const a=sorted[0],b=sorted[1]
 if(a?.time==null||b?.time==null)return
 show(wrap(a.time===b.time?'Empate':escape(a.name)+' venceu',`<ul class="scores">
 <li>${escape(a.name)} <strong>${elapsed(a.time)}</strong></li><li>${escape(b.name)} <strong>${elapsed(b.time)}</strong></li></ul>
 <p>Diferença de ${elapsed(b.time-a.time)}</p><p class="series">Vitórias na sala · ${escape(a.name)} ${a.wins??0} × ${b.wins??0} ${escape(b.name)}</p><div class="row"><button class="primary" id="rematch">${state()?.ready?'Cancelar revanche':'Revanche'}</button><button id="home">Sair</button></div>`))
 button('rematch',()=>socket.emit('ready'));button('home',home)
}

let dragged:number|null=null, stickId:number|null=null
let lookX=0,lookY=0
const stick=el('stick'), look=el('look'), jumpButton=el('jump')
const mouseLook=(dx:number,dy:number)=>{yaw+=dx*.0037;pitch=Math.min(1.0,Math.max(.12,pitch+dy*.0035))}
function leavePointer(){if(document.pointerLockElement)document.exitPointerLock()}
canvas.onpointerdown=e=>{
 if(!active||modal||dialog.length||e.pointerType==='touch')return
 try{const result=canvas.requestPointerLock();if(result)void result.catch(()=>{})}catch{}
}
document.addEventListener('mousemove',e=>{
 if(active&&!modal&&document.pointerLockElement===canvas)mouseLook(e.movementX,e.movementY)
})
function joystick(e:PointerEvent){
 const bounds=stick.getBoundingClientRect(), radius=bounds.width*.38
 let x=(e.clientX-bounds.left-bounds.width/2)/radius, y=(e.clientY-bounds.top-bounds.height/2)/radius
 const length=Math.max(1,Math.hypot(x,y))
 x/=length;y/=length;joyX=x;joyY=-y
 stick.style.setProperty('--x',x*radius+'px');stick.style.setProperty('--y',y*radius+'px')
}
stick.onpointerdown=e=>{if(stickId!==null)return;stickId=e.pointerId;stick.setPointerCapture(e.pointerId);joystick(e)}
stick.onpointermove=e=>{if(stickId===e.pointerId)joystick(e)}
stick.onlostpointercapture=e=>{if(stickId===e.pointerId){stickId=null;joyX=joyY=0;stick.style.removeProperty('--x');stick.style.removeProperty('--y')}}
look.onpointerdown=e=>{if(dragged===null){dragged=e.pointerId;lookX=e.clientX;lookY=e.clientY;look.setPointerCapture(e.pointerId)}}
look.onpointermove=e=>{if(dragged===e.pointerId){mouseLook(e.clientX-lookX,e.clientY-lookY);lookX=e.clientX;lookY=e.clientY}}
look.onlostpointercapture=e=>{if(dragged===e.pointerId)dragged=null}
jumpButton.onpointerdown=e=>{e.preventDefault();jump=true}
const moveKeys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyR']
addEventListener('keydown',e=>{
 if(['INPUT','SELECT','BUTTON'].includes((e.target as HTMLElement)?.tagName)&&!panel.hidden)return
 if(e.code==='Escape'&&modal){closeSettings();return}
 if(dialog.length&&['Enter','Space'].includes(e.code)){e.preventDefault();if(!e.repeat)advance();return}
 if(!active||modal||!moveKeys.includes(e.code))return
 e.preventDefault();keys.add(e.code)
 if(e.code==='Space'&&!e.repeat)jump=true
 if(e.code==='KeyR'&&!e.repeat&&!finished)spawn()
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{keys.clear();joyX=joyY=0})
addEventListener('resize',()=>world.setQuality(quality))
button('again',()=>{if(!finished)spawn()})
button('gear',()=>settings(()=>{if(room?.phase==='results')results();else if(active)hide();else home()}))
let audio:AudioContext|undefined
const footsteps=new Map<string,AudioBuffer>()
let nextFootfall=0
function rooftopStep(landed=false){
 if(!audio||audio.state!=='running')return
 const roof=track.roofs.find(r=>onRoof(r,p))
 const kind=roof?.kind==='walk'?'wood':roof?.kind==='metal'?'metal':roof?.kind==='garden'?'gravel':'masonry'
 let footstep=footsteps.get(kind)
 if(!footstep){
  const tail=kind==='metal'?.19:kind==='wood'?.13:.095
  const count=Math.floor(audio.sampleRate*tail)
  footstep=audio.createBuffer(1,count,audio.sampleRate)
  const samples=footstep.getChannelData(0)
  let low=0
  for(let i=0;i<count;i++){
   const t=i/audio.sampleRate, noise=Math.random()*2-1, decay=(1-i/count)**3
   low=(low*2+noise)/3
   const ring=kind==='metal'?.26*Math.sin(t*2*Math.PI*540)+.14*Math.sin(t*2*Math.PI*773):
    kind==='wood'?.35*Math.sin(t*2*Math.PI*153):
    kind==='gravel'?.36*noise*Math.max(0,Math.cos(t*470)):.15*Math.sin(t*2*Math.PI*111)
   samples[i]=(low*.57+ring)*decay
  }
  footsteps.set(kind,footstep)
 }
 const source=audio.createBufferSource(),gain=audio.createGain()
 source.buffer=footstep
 source.playbackRate.value=(landed?.83:1.19)+Math.random()*.17
 gain.gain.value=landed?.14:.07
 source.connect(gain).connect(audio.destination);source.start()
}
function sound(){
 try{
  audio??=new AudioContext()
  if(audio.state!=='running')return
  const osc=audio.createOscillator(),volume=audio.createGain(),now=audio.currentTime
  osc.type='sine';osc.frequency.setValueAtTime(510,now)
  osc.frequency.exponentialRampToValueAtTime(780,now+.12)
  volume.gain.setValueAtTime(.045,now);volume.gain.exponentialRampToValueAtTime(.001,now+.14)
  osc.connect(volume).connect(audio.destination);osc.start();osc.stop(now+.15)
 }catch{}
}
addEventListener('pointerdown',()=>{try{audio??=new AudioContext();if(audio.state==='suspended')void audio.resume().catch(()=>{})}catch{}},{once:true})

let last=performance.now()
world.engine.runRenderLoop(()=>{
 const now=performance.now(), raw=(now-last)/1000, dt=Math.min(.25,raw);last=now
 if(raw>0&&raw<.5)average+=(Math.min(120,1/raw)-average)*Math.min(1,dt*1.2)
 measurement+=dt
 if(measurement>.6){measurement=0;refresh()}
 if(active){
  const time=raceNow()-started
  const me=onlineMe()
  const color=me?.color??0
  if(localColor!==color){localColor=color;for(const part of world.player.jacket)part.material=world.mat(color===0?'#F9BE56':'#49D8DF')}
  el('countdown').textContent=time<0?String(Math.min(3,Math.ceil(-time/1000))):time<650&&!finished&&mode!=='story'?'VAI!':''
  el('timer').textContent=mode==='story'?'':elapsed(finished?finalTime:Math.max(0,time))
  el('counter').textContent=finished&&mode==='online'&&room?.phase==='race'?'Acompanhando o adversário':gate+' / '+track.gates.length
  if(time>=0&&!finished&&!dialog.length&&(!modal||mode==='online')){
   const down=(...codes:string[])=>codes.some(c=>keys.has(c))?1:0
   const x=modal?0:joyX+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')
   const z=modal?0:joyY+down('KeyW','ArrowUp')-down('KeyS','ArrowDown')
   const scale=Math.max(1,Math.hypot(x,z))
   const dx=(x*Math.cos(yaw)+z*Math.sin(yaw))/scale
   const dz=(z*Math.cos(yaw)-x*Math.sin(yaw))/scale
   accumulator+=dt
   while(accumulator>=stepTime){
    accumulator-=stepTime
    step(p,track.roofs,dx,dz,jump&&!modal);jump=false
    if(p.landed){
     rooftopStep(true);nextFootfall=now+140
    }
    if(p.y< -5){spawn();break}
    if(mode!=='online'&&p.grounded&&gate<track.gates.length&&onRoof(track.roofs[track.gates[gate]],p)){
     gate++;updateTarget();sound()
     if(mode==='story'){void storyGate();break}
     if(mode==='finale'){
      finale={gate,elapsed:time,complete:gate===track.gates.length}
      set('ct-finale',finale)
      if(finale.complete){finalTime=time;finishFinale();break}
     }else if(gate===track.gates.length){finalTime=time;results();break}
    }
   }
   if(mode==='online'&&room&&now-lastSend>42){
    socket.emit('motion',{x:p.x,y:p.y,z:p.z,facing:p.facing,grounded:p.grounded,round:room.round})
    lastSend=now
   }
  }
  if(remote&&displayed){
   const mix=1-Math.exp(-dt*13)
   const moving=Math.hypot(remote.x-displayed.x,remote.z-displayed.z)>.07
   displayed.x+=(remote.x-displayed.x)*mix;displayed.y+=(remote.y-displayed.y)*mix;displayed.z+=(remote.z-displayed.z)*mix
   displayed.facing=remote.facing;displayed.grounded=remote.grounded
   if(rivalColor!==remote.color){rivalColor=remote.color;for(const part of world.rival.jacket)part.material=world.mat(rivalColor===0?'#F9BE56':'#49D8DF')}
   world.rival.root.setEnabled(true);world.rival.ground.setEnabled(true)
   world.pose(world.rival,displayed,track.roofs,dt,moving)
  }
  if(!finished&&!modal&&!dialog.length&&p.grounded&&Math.hypot(p.vx,p.vz)>2&&now>=nextFootfall){
   rooftopStep();nextFootfall=now+265
  }
  if(p.grounded){
   const index=track.roofs.findIndex(r=>onRoof(r,p))
   if(index>=0)currentRoof=index
  }
  const railBranch=mode==='story'&&progress.chapter===1&&currentRoof===5
  const nextRoof=railBranch?(p.x< -1.1?6:8):currentRoof+1
  world.nextLanding(finished?undefined:track.roofs[nextRoof])
  world.pose(world.player,p,track.roofs,dt)
  const spectator=finished&&mode==='online'&&displayed
  const endView=finished&&mode==='story'
  world.follow(spectator||p,spectator?spectator.facing:endView?-.18:yaw,endView?.60:pitch,dt)
  if(prefs.quality==='auto'&&time>0&&!modal&&!dialog.length&&!finished){
   sinceAdjust+=dt
   slow=average<35?slow+dt:Math.max(0,slow-dt)
   fast=average>56?fast+dt:Math.max(0,fast-dt)
   const next=slow>3.5?Math.max(0,quality-1):fast>16?Math.min(2,quality+1):quality
   if(next!==quality&&sinceAdjust>8){quality=next;sinceAdjust=slow=fast=0;world.setQuality(quality);refresh()}
  }
 }
 if(import.meta.env.VITE_GAME_CHECKS==='1'){
  app.dataset.check=JSON.stringify({p, gate, active, finished, elapsed:raceNow()-started, fps:average, remote:displayed, roofs:track.roofs, mode, yaw, pitch, quality})
 }
 world.scene.render()
})
if(invite)onlineForm(invite)
else home()

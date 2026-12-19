'use strict';
(() => {
  const {levels, same, inside, key, initial, split, solver}=CutPuzzle;
  const $=id=>document.getElementById(id);
  const store='corta-chapa-v1';
  function load() {
    try {return JSON.parse(localStorage.getItem(store)) || {};} catch {return {};}
  }
  const saved=load();
  let records=Array.isArray(saved.records)?saved.records.slice(0,levels.length):[];
  records=Array.from({length:levels.length},(_,i)=>Number.isInteger(records[i])&&records[i]>0?records[i]:null);
  let unlocked=Math.min(levels.length-1,records.findIndex(value=>value===null));
  if(unlocked<0)unlocked=levels.length-1;
  const urlIndex=Number(new URLSearchParams(location.search).get('fase'))-1;
  let index=Number.isInteger(urlIndex)&&urlIndex>=0&&urlIndex<=unlocked?urlIndex:
    Number.isInteger(saved.index)&&saved.index>=0&&saved.index<=unlocked?saved.index:0;
  let audio, muted=saved.muted===true, level, solve, segments, selected, axis, history, moves, hint, message, messageType, complete, winningRecord;
  function persist(){
    try {localStorage.setItem(store,JSON.stringify({index,muted,records,moves:complete?[]:moves}));} catch {}
  }
  function tone(kind){
    if(muted)return;
    try {
      audio??=new AudioContext();
      if(audio.state==='suspended')void audio.resume().catch(()=>{});
      const notes=kind==='finish'?[392,523,659]:kind==='bad'?[135]:[780,280];
      for(const [index,note] of notes.entries()){
        const osc=audio.createOscillator(), gain=audio.createGain(), time=audio.currentTime+index*.065;
        osc.type=kind==='finish'?'sine':'triangle';
        osc.frequency.setValueAtTime(note,time);osc.frequency.exponentialRampToValueAtTime(note*.75,time+.12);
        gain.gain.setValueAtTime(.0001,time);gain.gain.exponentialRampToValueAtTime(.035,time+.008);gain.gain.exponentialRampToValueAtTime(.0001,time+.15);
        osc.connect(gain).connect(audio.destination);osc.start(time);osc.stop(time+.16);
      }
    } catch {}
  }
  function start(next,replay=[]){
    index=next;level=levels[index];solve=solver(level);
    segments=[initial(level)];selected=segments[0];axis='x';history=[];moves=[];hint=null;complete=false;winningRecord=false;
    message=index===0?'Primeiro corte: toque na linha vertical entre a área amarela e a sobra.':'Toque em um trecho de metal e escolha a linha de corte.';
    messageType='';
    for(const move of replay.slice(0,level.w*level.h)){
      if(!move||!['x','y'].includes(move.axis)||!Number.isInteger(move.line))break;
      const rect=segments.find(r=>key(r)===move.rect);
      const pair=rect&&split(rect,move.axis,move.line,level.parts);
      if(!pair)break;
      selected=rect;axis=move.axis;apply(pair,move.line);
    }
    if(moves.length)message='Pedido retomado no último corte.';
    complete=level.parts.every(done);
    persist();render();
  }
  function position(node,r){
    node.style.left=`${100*r.x/level.w}%`;node.style.top=`${100*r.y/level.h}%`;
    node.style.width=`${100*r.w/level.w}%`;node.style.height=`${100*r.h/level.h}%`;
  }
  function add(tag,cls,label,parent){
    const node=document.createElement(tag);node.className=cls;
    if(label!==undefined)node.textContent=label;
    if(tag==='button')node.type='button';
    parent.append(node);return node;
  }
  const done=part=>segments.some(rect=>same(rect,part));
  const rectName=r=>`Trecho ${r.w} por ${r.h}, coluna ${r.x+1}, linha ${r.y+1}`;
  function render(){
    const board=$('board');
    board.style.setProperty('--w',level.w);board.style.setProperty('--h',level.h);
    const frame=document.createDocumentFragment();
    const ready=level.parts.filter(done).length;
    for(const rect of segments){
      const part=level.parts.find(part=>same(rect,part));
      const piece=add('button',`sheet${rect===selected?' selected':''}${part?' finished':''}`,undefined,frame);
      position(piece,rect);piece.setAttribute('aria-label',rectName(rect));piece.setAttribute('aria-pressed',rect===selected);
      piece.disabled=complete||Boolean(part)||solve(rect).cost===0;
      piece.onclick=()=>{selected=rect;hint=null;message='Escolha uma linha tracejada dentro do trecho marcado.';messageType='';render();};
    }
    for(const [i,part] of level.parts.entries()){
      const tag=add('div',`part${done(part)?' done':''}`,undefined,frame);
      position(tag,part);tag.setAttribute('aria-hidden','true');
      add('small','part-letter',done(part)?'✓':String.fromCharCode(65+i),tag);
      add('span','part-size',`${part.w} × ${part.h}`,tag);
    }
    if(selected&&!complete){
      const dimension=axis==='x'?'w':'h';
      for(let i=selected[axis]+1;i<selected[axis]+selected[dimension];i++){
        const line=add('button',`cut ${axis}${hint===i?' hint':''}`,undefined,frame);
        line.setAttribute('aria-label',`Cortar ${axis==='x'?'na vertical, coluna':'na horizontal, linha'} ${i}`);
        line.dataset.line=i;
        if(axis==='x'){
          line.style.left=`${i/level.w*100}%`;line.style.top=`${selected.y/level.h*100}%`;line.style.height=`${selected.h/level.h*100}%`;
        }else{
          line.style.top=`${i/level.h*100}%`;line.style.left=`${selected.x/level.w*100}%`;line.style.width=`${selected.w/level.w*100}%`;
        }
        line.onclick=()=>cut(i);
      }
    }
    board.replaceChildren(frame);
    $('title').textContent=level.title;
    $('collection').textContent=`${index<12?'Campanha':'Turno extra'} · Fase ${index+1} de ${levels.length}`;
    $('vertical').setAttribute('aria-pressed',axis==='x');$('horizontal').setAttribute('aria-pressed',axis==='y');
    $('hint').disabled=complete;$('undo').disabled=!history.length;
    $('message').textContent=message;$('message').dataset.kind=messageType;
    $('cut-count').textContent=history.length;$('par').textContent=solve(initial(level)).cost;
    $('quantity').textContent=`${ready} de ${level.parts.length} ${level.parts.length===1?'peça pronta':'peças prontas'}`;
    $('bar').style.width=`${ready/level.parts.length*100}%`;
    $('parts').replaceChildren(...level.parts.map((part,i)=>{
      const li=document.createElement('li');
      const mark=add('span',done(part)?'check':'letter',done(part)?'✓':String.fromCharCode(65+i),li);
      mark.setAttribute('aria-hidden','true');
      add('strong','',`${part.w} × ${part.h}`,li);add('small','',done(part)?'Pronta':'Na chapa',li);return li;
    }));
    $('success').hidden=!complete;
    if(complete){
      const optimal=history.length===solve(initial(level)).cost;
      $('result').textContent=optimal?`${history.length} ${history.length===1?'corte':'cortes'}, na meta da oficina!`:
        `${history.length} cortes.${winningRecord?' Novo recorde.':''} Dá para tentar a meta de ${solve(initial(level)).cost}.`;
      $('next').textContent=index===levels.length-1?'Rever fases':'Próxima fase →';
    }
  }
  function apply(pair,line){
    moves.push({rect:key(selected),axis,line});
    history.push({segments,selected,axis});
    segments=segments.flatMap(rect=>rect===selected?pair:[rect]);
    selected=pair.find(rect=>solve(rect).cost>0)??segments.find(rect=>solve(rect).cost>0)??null;
    if(selected&&selected[axis==='x'?'w':'h']===1)axis=axis==='x'?'y':'x';
  }
  function cut(line){
    if(!selected||complete)return;
    const pair=split(selected,axis,line,level.parts);
    if(!pair){
      message='Esse corte atravessaria uma peça do pedido. Tente pela borda amarela.';messageType='error';tone('bad');render();
      document.querySelector(`.cut[data-line="${line}"]`)?.focus({preventScroll:true});return;
    }
    const count=level.parts.filter(done).length;
    apply(pair,line);
    hint=null;messageType='';
    const ready=level.parts.filter(done).length;
    if(ready===level.parts.length){
      complete=true;message='Todas as peças estão prontas.';winningRecord=records[index]===null||history.length<records[index];
      if(winningRecord)records[index]=history.length;
      unlocked=Math.max(unlocked,Math.min(index+1,levels.length-1));
      persist();tone('finish');render();$('next').focus({preventScroll:true});return;
    }
    message=ready>count?'Peça pronta! Continue com o metal restante.':'Corte feito. Escolha a próxima linha.';
    persist();tone('cut');render();
    (document.querySelector('.cut')||$('undo')).focus({preventScroll:true});
  }
  function chooseAxis(next){
    if(complete)return;
    axis=next;hint=null;message=next==='x'?'Escolha a linha vertical.':'Escolha a linha horizontal.';messageType='';render();
  }
  function undo(){
    if(!history.length)return;
    const last=history.pop();moves.pop();segments=last.segments;selected=last.selected;axis=last.axis;
    complete=false;hint=null;message='Último corte desfeito.';messageType='';persist();render();
  }
  function showHint(){
    if(complete)return;
    const target=selected&&solve(selected).cost>0?selected:segments.find(rect=>solve(rect).cost>0);
    if(!target)return;
    const next=solve(target);
    selected=target;axis=next.axis;hint=next.line;
    message='A linha mais clara separa material sem estragar as peças.';messageType='';render();
    document.querySelector('.cut.hint')?.focus({preventScroll:true});
  }
  function showOrders(){
    const list=$('levels');list.replaceChildren();
    $('catalog-progress').textContent=`${records.filter(Boolean).length} de ${levels.length} pedidos completos`;
    for(const [i,level] of levels.entries()){
      const btn=add('button',i===index?'current':'',undefined,list);
      add('span','number',String(i+1).padStart(2,'0'),btn);
      add('span','',level.title,btn);
      add('small','',records[i]?`${records[i]} ${records[i]===1?'corte':'cortes'}`:i<=unlocked?'Jogar':'Bloqueada',btn);
      btn.disabled=i>unlocked;
      btn.onclick=()=>{$('catalog').close();start(i);$('title').tabIndex=-1;$('title').focus();};
    }
    $('catalog').showModal();
  }
  function audioLabel(){
    $('sound').textContent=muted?'Som desligado':'Som ligado';
    $('sound').setAttribute('aria-pressed',String(!muted));
  }
  $('orders').onclick=showOrders;
  $('vertical').onclick=()=>chooseAxis('x');$('horizontal').onclick=()=>chooseAxis('y');
  $('hint').onclick=showHint;$('undo').onclick=undo;$('restart').onclick=()=>start(index);
  $('next').onclick=()=>{if(index<levels.length-1){start(index+1);$('title').tabIndex=-1;$('title').focus();}else showOrders();};
  $('sound').onclick=()=>{muted=!muted;persist();audioLabel();if(!muted)tone('cut');};
  addEventListener('keydown',event=>{
    if(event.ctrlKey||event.metaKey||event.altKey||$('catalog').open)return;
    switch(event.key.toLowerCase()){
      case 'v':chooseAxis('x');break;
      case 'h':chooseAxis('y');break;
      case 'z':undo();break;
    }
  });
  audioLabel();start(index,saved.index===index&&Array.isArray(saved.moves)?saved.moves:[]);
})();

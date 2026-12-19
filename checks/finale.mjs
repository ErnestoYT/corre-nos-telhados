import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from '@playwright/test'
const browser=await chromium.launch({
 executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
 args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']
})
const context=await browser.newContext({viewport:{width:1000,height:560}})
const page=await context.newPage()
const errors=[]
page.on('pageerror',error=>errors.push(error.message))
const shots=process.env.CORRE_SHOTS
const milestones=[
 [3,'01-aproximacao'],[8,'02-primeiro-salto'],[13.05,'03-primeiro-pouso'],
 [24,'04-jardim-no-alto'],[36.7,'05-passarela-de-metal']
]
let capture
try{
 if(shots)await mkdir(shots,{recursive:true})
 const base=process.env.GAME_URL||'http://127.0.0.1:3303/telhados/'
 // The campaign itself has its own end-to-end test. This starts at the unlocked epilogue.
 await page.addInitScript(()=>{
  if(!localStorage.getItem('ct-story'))localStorage.setItem('ct-story',JSON.stringify({chapter:2,gate:2,complete:true,version:2}))
 })
 await page.goto(base)
 await page.locator('#story').click()
 await page.locator('#dialog button').click()
 await page.locator('#dialog button').click()
 await page.locator('#finale').click()
 await page.locator('#dialog button').click()
 await page.locator('#dialog button').click()
 const state=()=>page.evaluate(()=>JSON.parse(document.querySelector('#app').dataset.check))
 await page.waitForFunction(()=>JSON.parse(document.querySelector('#app').dataset.check).elapsed>=0)
 async function steer(fromRoof){
  await page.evaluate(index=>{
   let roof=index,direction='',previousZ=0,gate=-1
   const checkpoints=[0,2,4,6,8,10]
   const key=(code,pressed)=>window.dispatchEvent(new KeyboardEvent(pressed?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
   key('KeyW',true)
   function frame(){
    const s=JSON.parse(document.querySelector('#app').dataset.check)
    if(s.finished||!s.active){
     key('KeyW',false)
     if(direction)key(direction,false)
     return
    }
    if(s.p.z<previousZ-3&&s.gate>=gate)roof=checkpoints[s.gate]
    previousZ=s.p.z;gate=s.gate
    const r=s.roofs[roof]
    const edge=r.z+r.d/2
    const jump=roof<s.roofs.length-1&&s.p.z>=edge-1.7&&s.p.z<=edge+.95&&(s.p.grounded||s.p.coyote>.035)
    if(jump)roof++
    const diff=s.roofs[roof].x-s.p.x
    const next=Math.abs(diff)>.85?(diff>0?'KeyD':'KeyA'):''
    if(next!==direction){
     if(direction)key(direction,false)
     if(next)key(next,true)
     direction=next
    }
    if(jump){key('Space',true);key('Space',false)}
    requestAnimationFrame(frame)
   }
   requestAnimationFrame(frame)
  },fromRoof)
 }
 await steer(0)
 let number=0,restartDone=false
 const deadline=Date.now()+67000
 while(Date.now()<deadline){
  const s=await state()
  if(s.finished){
   await page.getByRole('heading',{name:'O bairro cruzou a linha'}).waitFor()
   const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('ct-finale')))
   assert.equal(save.complete,true)
   assert.equal(save.gate,5)
   break
  }
  if(shots&&number<milestones.length&&s.p.z>=milestones[number][0]&&!capture){
   const file=join(shots,milestones[number++][1]+'.png')
   capture=page.screenshot({path:file}).finally(()=>{capture=undefined})
  }
  if(process.env.CORRE_RESUME==='1'&&!restartDone&&s.gate===2&&s.p.grounded){
   await page.reload()
   await page.locator('#story').click()
   await page.waitForFunction(()=>{
    const s=JSON.parse(document.querySelector('#app').dataset.check)
    return s.mode==='finale'&&s.gate===2
   })
   restartDone=true
   await steer(4)
  }
  await page.waitForTimeout(25)
 }
 if(capture)await capture
 const final=await state()
 assert.ok(final.finished,JSON.stringify({position:final.p,gate:final.gate}))
 if(process.env.CORRE_RESUME==='1')assert.equal(restartDone,true)
 if(shots)assert.equal(number,5)
 assert.deepEqual(errors,[])
 console.log('Final do morro concluída pelo teclado'+(shots?' com cinco capturas em sequência':restartDone?' e retomada no terceiro trecho':'')+'.')
}finally{
 await browser.close()
}

import assert from 'node:assert/strict'
import {chromium} from '@playwright/test'
const browser=await chromium.launch({
 executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
 args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']
})
const base=process.env.GAME_URL||'http://127.0.0.1:3303/telhados/'
const aContext=await browser.newContext({viewport:{width:560,height:320},permissions:['clipboard-read','clipboard-write']})
const bContext=await browser.newContext({viewport:{width:480,height:285},hasTouch:true,isMobile:true})
const a=await aContext.newPage(), b=await bContext.newPage()
const errors=[]
for(const page of [a,b])page.on('pageerror',e=>errors.push(e.message))
const inspect=page=>page.evaluate(()=>JSON.parse(document.querySelector('#app').dataset.check))
const until=(page,predicate,arg)=>page.waitForFunction(
 ([code,value])=>Function('s','value','return ('+code+')(s,value)')(JSON.parse(document.querySelector('#app').dataset.check),value),
 [predicate.toString(),arg],{timeout:6300}
)
async function run(page,jump){
 for(const edge of [6,17,29.5,40,52.5,65.5]){
  await until(page,(s,z)=>s.p.grounded&&s.p.z>=z-2.2&&s.p.z<z,edge)
  await jump()
 }
 await until(page,s=>s.finished)
}
try{
 await a.goto(base)
 await a.locator('#online').click()
 await a.locator('#name').fill('Lia')
 await a.locator('#create').click()
 await a.locator('#copy').click()
 const link=await a.evaluate(()=>navigator.clipboard.readText()).catch(()=>a.locator('#invite-box').inputValue())
 assert.equal(new URL(link).origin,new URL(base).origin)
 await b.goto(link)
 assert.equal(await b.locator('#code').inputValue(),new URL(link).searchParams.get('sala'))
 await b.locator('#name').fill('Caio')
 await b.locator('#join').tap()
 await b.locator('#ready').tap()
 await a.locator('#ready').click()
 await Promise.all([until(a,s=>s.active&&s.elapsed>=0),until(b,s=>s.active&&s.elapsed>=0)])
 const touch=await bContext.newCDPSession(b)
 const stick=await b.locator('#stick').boundingBox(), jump=await b.locator('#jump').boundingBox()
 const joy={x:Math.round(stick.x+stick.width/2),y:Math.round(stick.y+stick.height*.1),id:1}
 const cam={x:Math.round(jump.x-45),y:Math.round(jump.y-50),id:2}
 const btn={x:Math.round(jump.x+jump.width/2),y:Math.round(jump.y+jump.height/2),id:3}
 const send=(type,touchPoints)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints})
 await send('touchStart',[joy])
 await send('touchStart',[joy,cam])
 await send('touchMove',[joy,{...cam,y:cam.y+10}])
 await send('touchStart',[joy,{...cam,y:cam.y+10},btn])
 await until(b,s=>!s.p.grounded&&s.pitch>.44&&s.p.vz>0)
 await send('touchEnd',[joy,{...cam,y:cam.y+10}])
 await send('touchEnd',[joy])
 await until(b,s=>s.p.z>0&&s.p.vz>1)
 await send('touchEnd',[])
 await b.locator('#again').tap()
 await b.locator('#gear').tap()
 await b.locator('#quality-choice').selectOption('Baixo')
 await b.locator('#close-settings').tap()
 assert.equal((await inspect(b)).quality,0)
 await a.bringToFront()
 await a.keyboard.down('KeyW')
 // Miss a lip on purpose and confirm only this client is returned to spawn.
 await until(a,s=>s.p.y<-1.5)
 await a.keyboard.up('KeyW')
 await until(a,s=>s.p.z<0&&s.p.grounded)
 assert.equal((await inspect(b)).gate,0)
 await a.keyboard.down('KeyW')
 await run(a,()=>a.keyboard.press('Space'))
 await a.keyboard.up('KeyW')
 assert.equal((await inspect(b)).remote?.color,0)
 await a.getByText('Acompanhando o adversário',{exact:true}).waitFor()
 await b.bringToFront()
 await b.keyboard.down('KeyW')
 await run(b,()=>b.keyboard.press('Space'))
 await b.keyboard.up('KeyW')
 const heading=await a.locator('#panel h2').innerText()
 assert.equal(heading,'LIA VENCEU')
 assert.equal(await b.locator('#panel h2').innerText(),heading)
 assert.equal(await a.locator('#panel .scores').innerText(),await b.locator('#panel .scores').innerText())
 console.log('Dois navegadores concluíram a mesma corrida e exibiram os mesmos tempos')
 await a.locator('#rematch').click()
 await b.locator('#rematch').tap()
 await until(a,s=>s.active&&!s.finished&&s.gate===0&&s.elapsed<0)
 await until(b,s=>s.active&&!s.finished&&s.gate===0&&s.elapsed<0)
 for(const page of [b,a]){
  await page.bringToFront()
  await until(page,s=>s.elapsed>=0)
  await page.keyboard.down('KeyW')
  await run(page,()=>page.keyboard.press('Space'))
  await page.keyboard.up('KeyW')
 }
 assert.equal(await b.locator('#panel h2').innerText(),'CAIO VENCEU')
 assert.equal(await a.locator('#panel .scores').innerText(),await b.locator('#panel .scores').innerText())
 await b.reload()
 await a.getByText('O outro corredor saiu.',{exact:false}).waitFor()
 assert.equal(await b.evaluate(()=>JSON.parse(localStorage.getItem('ct-prefs')).quality),'Baixo')
 assert.deepEqual(errors,[])
 console.log('Toques simultâneos, queda, revanche, desconexão e persistência do gráfico validados')
}catch(error){
 console.log('Desktop',await inspect(a).catch(()=>null))
 console.log('Celular',await inspect(b).catch(()=>null))
 throw error
}finally{
 await browser.close()
}

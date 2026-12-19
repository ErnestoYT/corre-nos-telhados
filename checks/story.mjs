import assert from 'node:assert/strict'
import {chromium} from '@playwright/test'
const browser=await chromium.launch({
 executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
 args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']
})
const context=await browser.newContext({viewport:{width:2560,height:1080}})
const base=process.env.GAME_URL||'http://127.0.0.1:3303/telhados/'
let page=await context.newPage()
const errors=[]
const watch=p=>p.on('pageerror',e=>errors.push(e.message))
watch(page)
const until=(predicate,arg)=>page.waitForFunction(
 ([code,value])=>Function('s','value','return ('+code+')(s,value)')(JSON.parse(document.querySelector('#app').dataset.check),value),
 [predicate.toString(),arg],{timeout:7000}
)
async function talk(n){
 for(let i=0;i<n;i++)await page.locator('#dialog button').click()
}
async function jumpAt(edge,margin=2.05){
 await until((s,{z,m})=>s.p.grounded&&s.p.z>=z-m&&s.p.z<z,{z:edge,m:margin})
 await page.keyboard.press('Space')
}
try{
 await page.addInitScript(()=>{
  const old=WebGLRenderingContext.prototype.getExtension
  WebGLRenderingContext.prototype.getExtension=function(name){
   return name==='WEBGL_debug_renderer_info'?null:old.call(this,name)
  }
 })
 await page.goto(base)
 await page.locator('#settings').click()
 await page.locator('#quality-choice').selectOption('Baixo')
 await page.locator('#fps-choice').check()
 assert.equal(await page.locator('dt').getByText('GPU',{exact:true}).count(),0)
 assert.equal(await page.evaluate(()=>innerWidth),2560)
 await page.setViewportSize({width:820,height:346})
 await page.locator('#close-settings').click()
 await page.locator('#story').click()
 await talk(2)
 await page.keyboard.down('KeyW')
 await jumpAt(6)
 await page.locator('#dialog').waitFor()
 await page.keyboard.up('KeyW')
 await page.close()
 page=await context.newPage()
 await page.setViewportSize({width:820,height:346})
 watch(page)
 await page.goto(base)
 assert.match(await page.locator('#story').innerText(),/Continuar história/)
 await page.locator('#story').click()
 await until(s=>s.active&&s.gate===1&&s.p.z===13)
 await page.getByRole('button',{name:'Pegar rádio'}).click()
 await talk(1)
 await page.keyboard.down('KeyW')
 await jumpAt(17)
 await jumpAt(29.5)
 await page.locator('#dialog').getByText(/acima das antenas/).waitFor()
 await page.keyboard.up('KeyW')
 await talk(1)
 await page.keyboard.down('KeyW')
 await jumpAt(40)
 await jumpAt(52.5)
 await page.getByRole('button',{name:'Ligar repetidor'}).click()
 await page.locator('#dialog').getByText(/passarela/).waitFor()
 await page.keyboard.up('KeyW')
 await talk(1)
 const shortcut=process.env.STORY_ROUTE!=='safe'
 const branchStart=performance.now()
 if(shortcut){
  await page.keyboard.down('KeyW')
  await jumpAt(64.5,.95)
  await until(s=>s.p.grounded&&s.p.z>73&&s.p.z<81)
 }else{
  await page.keyboard.down('KeyA')
  await until(s=>s.p.x < -6)
  await page.keyboard.up('KeyA')
  await page.keyboard.down('KeyW')
  await until(s=>s.p.z > 74)
  await page.keyboard.up('KeyW')
  await page.keyboard.down('KeyD')
  await until(s=>s.p.x < 0 && s.p.x > -2)
  await page.keyboard.up('KeyD')
  await page.keyboard.down('KeyW')
 }
 await jumpAt(82)
 await page.locator('#dialog').getByText(/alto do cinema/).waitFor()
 console.log("Tempo da bifurcação: "+((performance.now()-branchStart)/1000).toFixed(2)+" s")
 await page.keyboard.up('KeyW')
 await talk(1)
 await page.keyboard.down('KeyW')
 await jumpAt(91.5)
 await jumpAt(103.5)
 await page.getByRole('button',{name:'Religar energia'}).click()
 await page.locator('#dialog').getByText(/Energia ligada/).waitFor()
 await page.keyboard.up('KeyW')
 await talk(1)
 await page.keyboard.down('KeyW')
 await jumpAt(115.5)
 await page.getByRole('heading',{name:'Central de transmissão'}).waitFor()
 await page.keyboard.up('KeyW')
 await page.locator('#freq-low').click()
 assert.match(await page.locator('#radio-status').innerText(),/chiado/)
 await page.reload()
 await page.locator('#story').click()
 await page.getByRole('heading',{name:'Central de transmissão'}).waitFor()
 await page.locator('#freq-main').click()
 await talk(2)
 await page.getByRole('heading',{name:'Rádio Maré no ar'}).waitFor()
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('ct-story')).complete),true)
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('ct-prefs')).quality),'Baixo')
 assert.deepEqual(errors,[])
 console.log('Campanha concluída pela rota '+(shortcut?'do atalho':'segura')+'. Salvamento e GPU oculta verificados.')
}catch(err){
 console.log(await page.evaluate(()=>document.querySelector('#app').dataset.check).catch(()=>null))
 console.log(await page.locator('#dialog').innerText().catch(()=>null))
 throw err
}finally{
 await browser.close()
}

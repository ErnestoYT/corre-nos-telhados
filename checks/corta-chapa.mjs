import assert from 'node:assert/strict'
import {chromium} from '@playwright/test'
const browser=await chromium.launch({
 executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
 args:['--no-sandbox'],
 ...(process.env.CORTE_PROXY==='1'?{proxy:{server:process.env.HTTPS_PROXY}}:{})
})
const errors=[]
const base=process.env.GAME_URL||'http://127.0.0.1:3000/corta-chapa/'
try{
 const page=await browser.newPage({viewport:{width:1150,height:760}})
 page.on('pageerror',error=>errors.push(error.message))
 await page.goto(base)
 await page.getByRole('heading',{name:'O primeiro pedido'}).waitFor()
 await page.locator('.cut[data-line="1"]').click()
 assert.match(await page.locator('#message').innerText(),/atravessaria/)
 assert.equal(await page.locator('#cut-count').innerText(),'0')
 const solve=async (view,touch=false)=>{
  const par=Number(await view.locator('#par').innerText())
  for(let i=0;i<par;i++){
   await view.locator('#hint')[touch?'tap':'click']()
   await view.locator('.cut.hint')[touch?'tap':'click']()
  }
  await view.getByRole('heading',{name:'Pedido pronto'}).waitFor()
  assert.match(await view.locator('#result').innerText(),/na meta/)
 }
 await solve(page)
 await page.locator('#undo').click()
 assert.equal(await page.locator('#cut-count').innerText(),'0')
 await solve(page)
 await page.locator('#next').click()
 await page.reload()
 await page.getByRole('heading',{name:'Placa de identificação'}).waitFor()
 await page.locator('#hint').click()
 await page.locator('.cut.hint').click()
 await page.reload()
 assert.equal(await page.locator('#cut-count').innerText(),'1')
 assert.match(await page.locator('#message').innerText(),/retomado/)
 await page.locator('#undo').click()
 for(let index=1;index<30;index++){
  await solve(page)
  if(index<29)await page.locator('#next').click()
 }
 await page.locator('#next').click()
 assert.match(await page.locator('#catalog-progress').innerText(),/30 de 30/)
 const mobile=await browser.newPage({viewport:{width:390,height:730},hasTouch:true,isMobile:true})
 mobile.on('pageerror',error=>errors.push(error.message))
 await mobile.goto(base)
 await mobile.locator('#clock').tap()
 await mobile.locator('#clock-status').waitFor()
 await solve(mobile,true)
 assert.match(await mobile.locator('#time-result').innerText(),/dentro do tempo/)
 assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth===innerWidth),true)
 assert.deepEqual(errors,[])
 console.log('30 fases concluídas, progresso reaberto, corte inválido e desfazer verificados. Primeira fase concluída por toque.')
}finally{await browser.close()}

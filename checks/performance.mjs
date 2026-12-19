import {chromium} from '@playwright/test'
const browser=await chromium.launch({
 executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
 args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']
})
const base=process.env.GAME_URL||'http://127.0.0.1:3303/telhados/'
try{
 for(const [label,viewport,hasTouch] of [
  ['Ultrawide', {width:2560,height:1080},false],
  ['Celular em paisagem', {width:800,height:380},true]
 ]){
  const ctx=await browser.newContext({viewport,hasTouch,isMobile:hasTouch})
  const page=await ctx.newPage()
  await page.setViewportSize({width:680,height:320})
  await page.goto(base)
  await page.locator('#settings').click()
  await page.locator('#quality-choice').selectOption('Baixo')
  await page.locator('#close-settings').click()
  await page.locator('#train').click()
  await page.locator('#play').click()
  await page.waitForFunction(()=>JSON.parse(document.querySelector('#app').dataset.check).elapsed>=0)
  await page.keyboard.down('KeyW')
  for(const edge of [6,17]){
   await page.waitForFunction(z=>{
    const {p}=JSON.parse(document.querySelector('#app').dataset.check)
    return p.grounded&&p.z>z-2.3&&p.z<z
   },edge)
   await page.keyboard.press('Space')
  }
  await page.waitForFunction(()=>{
   const {p}=JSON.parse(document.querySelector('#app').dataset.check)
   return p.grounded&&p.z>24
  })
  await page.keyboard.up('KeyW')
  await page.setViewportSize(viewport)
  await page.waitForTimeout(350)
  const measurement=page.evaluate(()=>new Promise(resolve=>{
   const begin=performance.now()
   let frames=0, air=0
   const frame=now=>{
    frames++
    const {p}=JSON.parse(document.querySelector('#app').dataset.check)
    if(!p.grounded)air++
    if(now-begin<1350)requestAnimationFrame(frame)
    else resolve({fps:Math.round(1000*frames/(now-begin)),air,frames,internal:[document.querySelector('#world').width,document.querySelector('#world').height]})
   }
   requestAnimationFrame(frame)
  }))
  await page.keyboard.press('Space')
  console.log(label,viewport,'Baixo, Chromium/SwiftShader, salto no checkpoint central',await measurement)
  await ctx.close()
 }
}finally{
 await browser.close()
}

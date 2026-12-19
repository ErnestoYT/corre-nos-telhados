import assert from 'node:assert/strict'
import {chromium} from '@playwright/test'
const base=new URL(process.env.GAME_URL||'http://127.0.0.1:3000/telhados/')
const health=await fetch(new URL('/saude',base))
assert.deepEqual(await health.json(),{ok:true})
const browser=await chromium.launch({
 executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
 args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']
})
const aContext=await browser.newContext({viewport:{width:520,height:320}})
const bContext=await browser.newContext({viewport:{width:480,height:285},isMobile:true,hasTouch:true})
const a=await aContext.newPage(),b=await bContext.newPage()
const errors=[],positions=new Map(),transports=new Map()
for(const page of [a,b]){
 page.on('pageerror',err=>errors.push(err.message))
 page.on('websocket',socket=>{
  if(!socket.url().includes('/socket.io/'))return
  transports.set(page,new URL(socket.url()).protocol)
  socket.on('framereceived',({payload})=>{
   if(typeof payload!=='string'||!payload.startsWith('42["opponent",'))return
   const [,position]=JSON.parse(payload.slice(2))
   const list=positions.get(page)??[]
   list.push(position)
   positions.set(page,list)
  })
 })
}
try{
 await a.goto(base.href)
 await a.locator('#online').click()
 await a.locator('#name').fill('Lia')
 await a.locator('#create').click()
 await a.locator('#copy').click({timeout:90000})
 const code=(await a.locator('.card h2').textContent()).trim().split(' ').at(-1)
 const invite=new URL('/',base);invite.searchParams.set('sala',code)
 await b.goto(invite.href)
 await b.locator('#name').fill('Caio')
 await b.locator('#join').tap()
 await b.locator('#ready').tap()
 await a.locator('#ready').click()
 await a.locator('#countdown').getByText('VAI!',{exact:true}).waitFor({timeout:10000})
 for(const page of [a,b]){
  await page.bringToFront()
  await page.keyboard.down('KeyW')
  await page.keyboard.press('Space')
  await page.waitForTimeout(420)
  await page.keyboard.up('KeyW')
 }
 const end=Date.now()+5000
 const moved=page=>positions.get(page)?.some(p=>p.y>.4&&p.z>-1.95)
 while(Date.now()<end&&!(moved(a)&&moved(b)))await a.waitForTimeout(150)
 assert.equal(transports.get(a),base.protocol==='https:'?'wss:':'ws:')
 assert.equal(transports.get(b),transports.get(a))
 assert.ok(moved(a)&&moved(b),'Os dois clientes precisam receber movimento no ar do adversário.')
 assert.deepEqual(errors,[])
 console.log('Convite, contagem, salto do adversário e transporte '+transports.get(a)+' verificados em '+base.origin)
}finally{
 await browser.close()
}

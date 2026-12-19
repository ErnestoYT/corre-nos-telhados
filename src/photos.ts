const photos=[
 {caption:'Dona Nair e Seu Dito na marquise · 1986',sky:'#cfb39b',wall:'#c89572',shirt:'#8c4e38',tank:'#357e95'},
 {caption:'Os vizinhos construindo as passarelas · 1994',sky:'#d0b88f',wall:'#c28769',shirt:'#657c64',tank:'#347c96'},
 {caption:'Uma noite de cinema no bairro · 1999',sky:'#6c6c79',wall:'#e4b77b',shirt:'#657269',tank:'#42778d'}
]
export function drawPhoto(ctx:CanvasRenderingContext2D,index:number){
 const photo=photos[index%photos.length]
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{
  ctx.fillStyle=color;ctx.fillRect(x,y,w,h)
 }
 rect(0,0,640,384,'#e9d9b6')
 rect(19,18,602,322,photo.sky)
 rect(19,163,602,177,'#695e58')
 for(let n=0;n<8;n++){
  const h=45+n*17%92
  rect(19+n*75,199-h,69,h, n%3===0?'#aa8174':n%3===1?'#ae9986':'#728479')
  rect(27+n*75,207-h,12,18,'#514e4a')
  rect(53+n*75,207-h,12,18,'#514e4a')
 }
 rect(38,183,565,145,photo.wall)
 rect(38,178,565,12,'#784e41')
 rect(366,194,205,99,'#725b54')
 rect(375,199,187,85,index===2?'#f0d99e':'#473f3b')
 rect(443,110,88,62,photo.tank)
 rect(438,104,96,10,'#6c9ca6')
 rect(480,92,9,12,index===0?'#ffda70':'#e0bb86')
 for(const [n,x] of [130,233].entries()){
  rect(x+12,220,39,54,n?photo.shirt:'#e0b979')
  rect(x+16,192,31,35,n?'#925f4c':'#ae7754')
  rect(x+12,188,36,13,'#574336')
  rect(x+15,270,13,42,'#574b49')
  rect(x+33,270,13,42,'#574b49')
 }
 const shade=ctx.createRadialGradient(320,178,95,320,178,340)
 shade.addColorStop(0,'#2d211700');shade.addColorStop(1,'#2d211778')
 ctx.fillStyle=shade;ctx.fillRect(19,18,602,322)
 ctx.font='700 18px Georgia'
 ctx.fillStyle='#594634';ctx.textAlign='center'
 ctx.fillText(photo.caption,320,367)
}

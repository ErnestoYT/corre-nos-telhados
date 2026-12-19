import {Engine} from '@babylonjs/core/Engines/engine'
import {VertexBuffer} from '@babylonjs/core/Buffers/buffer'
import {Scene} from '@babylonjs/core/scene'
import {Vector3} from '@babylonjs/core/Maths/math.vector'
import {Color3,Color4} from '@babylonjs/core/Maths/math.color'
import {UniversalCamera} from '@babylonjs/core/Cameras/universalCamera'
import {Mesh} from '@babylonjs/core/Meshes/mesh'
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder'
import {CreateCylinder} from '@babylonjs/core/Meshes/Builders/cylinderBuilder'
import {CreateGround} from '@babylonjs/core/Meshes/Builders/groundBuilder'
import {CreateDisc} from '@babylonjs/core/Meshes/Builders/discBuilder'
import {CreatePlane} from '@babylonjs/core/Meshes/Builders/planeBuilder'
import {CreateSphere} from '@babylonjs/core/Meshes/Builders/sphereBuilder'
import {CreateTorus} from '@babylonjs/core/Meshes/Builders/torusBuilder'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {HemisphericLight} from '@babylonjs/core/Lights/hemisphericLight'
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight'
import {ShadowGenerator} from '@babylonjs/core/Lights/Shadows/shadowGenerator'
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent'
import {Texture} from '@babylonjs/core/Materials/Textures/texture'
import tilesMap from './assets/telhas.webp?url'
import woodMap from './assets/madeira.webp?url'
import concreteMap from './assets/concreto.webp?url'
import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture'
import {Ray} from '@babylonjs/core/Culling/ray'
import {roof} from './tracks.mjs'

type Roof=ReturnType<typeof roof>
type Pose={x:number;y:number;z:number;facing:number;grounded:boolean;vx?:number;vz?:number}
const palette=['#B65C4B','#B59463','#69928B','#AE7482','#D1B589','#7585A1']
const shades=['#8D493E','#9C5443','#A25D47','#854A40']
export class World {
 engine:Engine
 scene:Scene
 camera:UniversalCamera
 sun:DirectionalLight
 shadow:ShadowGenerator
 player:ReturnType<World['avatar']>
 rival:ReturnType<World['avatar']>
 level:TransformNode
 detail:TransformNode
 marker:TransformNode
 landing:TransformNode
 materials=new Map<string,StandardMaterial>()
 qualities=1
 blockers:Mesh[]=[]
 radioLed?:Mesh
 constructor(canvas:HTMLCanvasElement){
  this.engine=new Engine(canvas,false,{stencil:false,preserveDrawingBuffer:false})
  this.scene=new Scene(this.engine)
  this.scene.clearColor=new Color4(.94,.68,.48,1)
  this.scene.fogMode=Scene.FOGMODE_EXP2
  this.scene.fogDensity=.008
  this.scene.fogColor=new Color3(.79,.59,.52)
  this.scene.skipPointerMovePicking=true
  this.camera=new UniversalCamera('Câmera',new Vector3(0,5,-10),this.scene)
  this.camera.minZ=.12;this.camera.maxZ=215;this.camera.fov=.92
  const sky=new HemisphericLight('Céu',new Vector3(.25,1,.1),this.scene)
  sky.intensity=.8;sky.diffuse=new Color3(.94,.93,1);sky.groundColor=new Color3(.39,.43,.54)
  this.sun=new DirectionalLight('Sol',new Vector3(.62,-.68,.39),this.scene)
  this.sun.position.set(-25,35,-25)
  this.sun.intensity=.92;this.sun.diffuse=new Color3(1,.81,.61)
  this.sun.autoCalcShadowZBounds=true
  this.shadow=new ShadowGenerator(1024,this.sun)
  this.shadow.usePercentageCloserFiltering=true
  this.shadow.darkness=.45
  this.level=new TransformNode('Bairro',this.scene)
  this.detail=new TransformNode('Detalhes da rua',this.scene)
  this.detail.parent=this.level
  this.marker=new TransformNode('Objetivo',this.scene)
  this.landing=new TransformNode('Seta de pouso',this.scene)
  for(const side of [-1,1]){
   const stroke=this.box('Pouso',side*.25,.024,0,.16,.025,.78,'#FFE4A7',this.landing,true)
   stroke.rotation.y=side*.72
  }
  this.landing.setEnabled(false)
  this.player=this.avatar('#F9BE56','Lia')
  this.rival=this.avatar('#49D8DF','Caio')
  this.rival.root.setEnabled(false)
  this.setQuality(1)
 }
 mat(hex:string, glow=false){
  const key=hex+glow
  let m=this.materials.get(key)
  if(!m){
   m=new StandardMaterial(key,this.scene)
   m.diffuseColor=Color3.FromHexString(hex)
   m.specularColor.set(glow?0:.09,glow?0:.09,glow?0:.09)
   if(glow)m.emissiveColor=m.diffuseColor.scale(.7)
   this.materials.set(key,m)
  }
  return m
 }
 box(name:string,x:number,y:number,z:number,w:number,h:number,d:number,color:string,parent?:TransformNode,glow=false){
  const m=CreateBox(name,{width:w,height:h,depth:d},this.scene)
  m.position.set(x,y,z);m.material=this.mat(color,glow)
  m.parent=parent??this.level;m.isPickable=false
  return m
 }
 avatar(color:string,name:string){
  const root=new TransformNode(name,this.scene)
  const body=CreateCylinder('Jaqueta',{diameterTop:.57,diameterBottom:.39,height:.59,tessellation:8},this.scene)
  body.parent=root;body.position.set(0,1.08,0);body.scaling.z=.68
  body.isPickable=false;body.material=this.mat(color)
  const jacket:Mesh[]=[body]
  this.ball('Costas da mochila',0,1.13,-.21,.43,.49,.22,'#293843',root)
  this.box('Bolso da mochila',0,1.03,-.313,.28,.19,.07,'#416470',root)
  for(const side of [-1,1]){
   this.box('Alça da mochila',side*.187,1.16,-.163,.065,.41,.052,'#2E3943',root)
   this.ball('Orelha',side*.164,1.59,.012,.064,.095,.072,'#A96549',root)
  }
  this.ball('Cabeça',0,1.57,0,.34,.38,.33,'#A96549',root)
  this.ball('Cabelo',0,1.7,-.035,.37,.22,.37,'#2E2430',root)
  this.box('Faixa refletiva da mochila',0,1.07,-.307,.29,.047,.035,'#F5D883',root,true)
  const limbs:TransformNode[]=[]
  const lower:TransformNode[]=[]
  for(const x of [-1,1]){
   for(const arm of [true,false]){
    const joint=new TransformNode('Articulação',this.scene)
    joint.parent=root;joint.position.set(x*(arm?.35:.15),arm?1.31:.79,0)
    const sleeve=arm?color:'#243747'
    const length=arm?.25:.35
    const upper=CreateCylinder('Membro superior',{diameterTop:arm?.205:.257,diameterBottom:arm?.148:.192,height:length,tessellation:8},this.scene)
    upper.parent=joint;upper.position.y=-length*.48
    upper.material=this.mat(sleeve);upper.isPickable=false
    const hinge=new TransformNode('Dobra',this.scene)
    hinge.parent=joint;hinge.position.y=-length*.90
    this.ball('Articulação',0,0,0,arm?.148:.192,arm?.133:.176,arm?.148:.192,sleeve,hinge)
    const shin=CreateCylinder('Membro inferior',{diameterTop:arm?.143:.195,diameterBottom:arm?.108:.157,height:arm?.215:.33,tessellation:8},this.scene)
    shin.parent=hinge;shin.position.y=arm?-.10:-.15
    shin.material=this.mat(sleeve);shin.isPickable=false
    if(arm){
     jacket.push(upper,shin)
     this.ball('Mão',0,-.225,.018,.137,.17,.128,'#A96549',hinge)
    }else{
     this.ball('Tênis',0,-.325,.079,.233,.155,.348,'#EFE2C9',hinge)
     this.box('Solado',0,-.386,.077,.225,.055,.32,'#56616B',hinge)
    }
    lower.push(hinge)
    limbs.push(joint)
   }
  }
  for(const part of root.getChildMeshes())this.shadow.addShadowCaster(part)
  const ground=CreateDisc('Sombra de contato',{radius:.48,tessellation:20},this.scene)
  ground.rotation.x=Math.PI/2
  ground.material=this.mat('#54382F')
  ground.visibility=.37;ground.isPickable=false
  return {root,limbs,lower,ground,jacket,phase:0}
 }
 rebuild(roofs:Roof[], route=0){
  this.level.dispose(false,false)
  this.level=new TransformNode('Bairro',this.scene)
  this.detail=new TransformNode('Detalhes da rua',this.scene)
  this.detail.parent=this.level
  this.detail.setEnabled(this.qualities>0)
  this.blockers=[];this.radioLed=undefined
  const maxZ=Math.max(...roofs.map(r=>r.z))
  const shore=route===3
  this.landing.setEnabled(false)
  this.sky(maxZ)
  this.box('Rua',0,-8.4,maxZ/2,200,.75,maxZ+135,'#766D6A')
  if(shore){
   this.box('Baía',-58,-7.87,maxZ/2,91,.25,maxZ+120,'#60879B')
   this.box('Mureta do cais',-13.06,-7.56,maxZ/2,.56,.58,maxZ+75,'#8B827D')
   for(let i=0;i<13;i++){
    const x=-19-i%4*7,z=-19+i*11.4
    this.box('Reflexo da baía',x,-7.73,z,7+i%4*2,.02,.11,'#82A5AE')
    if(i%4===1){
     this.box('Casco',x,-7.36,z,1.65,.65,3.9,i%2?'#AD6C61':'#CBBB98')
     this.box('Cabine do barco',x,-6.88,z+.55,1.26,.46,1.45,'#E0CFB3')
     this.box('Mastro do barco',x,-6.3,z-.62,.06,1.9,.06,'#586971')
    }
   }
  }
  for(const side of [-1,1]){
   const x=side===-1?-10:12
   this.box('Calçada',x-3,-7.93,maxZ/2,1.3,.14,maxZ+75,'#A49686')
   this.box('Calçada',x+3,-7.93,maxZ/2,1.3,.14,maxZ+75,'#A49686')
   for(let z=-12;z<maxZ+18;z+=21){
    this.box('Poste',x+2.63,-5.45,z,.12,4.9,.12,'#514F52',this.detail)
    this.box('Luminária',x+2.23,-3.05,z,.9,.12,.19,'#E6BA76',this.detail,true)
    if(z%2===0)this.tree(x-3.1,-7.9,z+3.1)
    this.box('Carro estacionado',x-1.5,-7.61,z+6,1.48,.64,2.9,side===1?'#537884':'#AD664D',this.detail)
    this.box('Vidro do carro',x-1.5,-7.15,z+6.2,1.28,.39,1.48,'#51576C',this.detail)
   }
  }
  this.box('Asfalto',-10,-7.99,maxZ/2,5,.08,maxZ+70,'#514E58')
  this.box('Asfalto',12,-7.99,maxZ/2,5,.08,maxZ+70,'#514E58')
  for(let z=-33;z<maxZ+37;z+=12){
   this.box('Faixa da rua',12,-7.93,z,.12,.05,3.7,'#CDB999')
   this.box('Faixa da rua',-10,-7.93,z,.12,.05,3.7,'#CDB999')
  }
  const city=[]
  for(let i=0;i<Math.min(17,Math.ceil(maxZ/9)+4);i++){
   for(const side of [-1,1]){
    if(shore&&side===-1)continue
    const n=i*2+(side===1?1:0)
    city.push(roof(side*(19+n%3*1.8),i*9.5-17,6+n%4,7+n%2,-3.7+n%7*.73))
    if(i%2===0)city.push(roof(side*(34+n%5),i*9.5-14,11,12,-2+n%6*1.2))
   }
  }
  for(const [i,r] of [...roofs,...city].entries()){
   const playable=i<roofs.length
   const building=this.box('Fachada',r.x,(r.y-8)/2,r.z,r.w-.08,r.y+8,r.d-.08,palette[(i+route)%palette.length])
   if(playable){building.isPickable=true;this.blockers.push(building)}
   const skirtingY=r.y-2.55
   if(playable || i%2===0){
    this.box('Friso de fachada',r.x,skirtingY,r.z,r.w+.04,.18,r.d+.04,'#A79588')
    this.box('Sombra do beiral',r.x,r.y-.54,r.z,r.w-.01,.25,r.d-.01,'#70616B')
   }
   this.box('Laje',r.x,r.y-.14,r.z,r.w,.28,r.d,r.kind==='walk'?'#997A60':shades[i%shades.length]).receiveShadows=true
   this.box('Beiral',r.x,r.y-.33,r.z,r.w+.15,.12,r.d+.15,'#53464B')
   if(playable){
    const floor=CreateGround('Cobertura', {width:r.w-.08,height:r.d-.08},this.scene)
    floor.parent=this.level;floor.position.set(r.x,r.y+.002,r.z)
    floor.material=this.roofMaterial(r.kind==='walk'||r.kind==='metal'||r.kind==='tile'?r.kind:r.kind==='roof'&&i%2?'tile':'slab')
    floor.isPickable=false;floor.receiveShadows=true
    for(const side of [-1,1]){
     const innerX=r.x+side*(r.w/2+.15)
     if(r.kind!=='walk'&&i%3!==0){
      for(const turn of [-1,1]){
       const anchorZ=r.z+turn*r.d*.27
       this.box('Mureta lateral',innerX,r.y+.25,anchorZ,.21,.5,r.d*.27,'#BD9980')
       this.box('Capa da mureta',innerX,r.y+.52,anchorZ,.29,.10,r.d*.28,'#E5BC92')
      }
     }
    }
   }else{
    this.box('Casa de escada',r.x+.7,r.y+.37,r.z+.5,2,.8,2.4,palette[(i+2)%palette.length],this.detail)
    this.box('Topo da escada',r.x+.7,r.y+.79,r.z+.5,2.2,.16,2.6,shades[(i+2)%shades.length],this.detail)
   }
   if(playable){
    for(const side of [-1,1]){
     this.box('Borda de pouso',r.x,r.y+.005,r.z+side*(r.d/2-.25),r.w-.25,.012,.34,'#FAD58D',undefined,true)
     for(let n=1;n<=3;n++){
      const stripe=this.box('Telha',r.x+side*(r.w/2-n*.36),r.y+.007,r.z,.13,.014,r.d-.78,shades[(i+1)%4])
      stripe.receiveShadows=true
     }
    }
    if(r.kind==='tank')this.tank(r.x+3,r.y,r.z+1)
    if(r.kind==='garden'){
     for(const side of [-1,1]){
      const x=r.x+side*(r.w/2+.34)
      this.box('Canteiro',x,r.y+.30,r.z,1.1,.6,r.d*.73,'#8D5D49')
      for(const offset of [-2,0,2])this.ball('Horta comunitária',x,r.y+.79,r.z+offset,.98,.73,1.35,offset===0?'#688658':'#78906D')
     }
    }
    if(r.kind==='metal'){
     for(const side of [-1,1]){
      const x=r.x+side*(r.w/2+.22)
      this.box('Viga da passarela',x,r.y-.43,r.z,.36,.51,r.d,'#4A6471')
      this.box('Corrimão',x,r.y+.91,r.z,.071,.09,r.d*.85,'#94A5A7')
      for(const offset of [-.39,0,.39])this.box('Montante',x,r.y+.45,r.z+r.d*offset,.095,.92,.095,'#768E94')
     }
    }
   }else if(i%4===0)this.tank(r.x,r.y,r.z)
   if(playable || i%2===0){
    for(let row=0;row<(playable?2:1);row++){
     const y=r.y-1.3-row*2.65
     for(let j=0;j<3;j++){
      const detail=playable&&row===0?undefined:this.detail
      const x=r.x+(j-1)*r.w*.28
      const z=r.z-r.d/2-.017
      this.box('Moldura',x,y,z,1.15,1.28,.13,'#D2BCA0',detail)
      this.box('Vidraça',x,y,z-.078,.91,1.03,.04,(i+j+row)%5===0?'#D6A663':'#42546A',detail)
      this.box('Caixilho',x,y,z-.114,.05,1.03,.026,'#806B61',detail)
      this.box('Peitoril',x,y-.63,z-.14,1.24,.13,.33,'#D2BCA0',detail)
      if(j===1&&i%3===0){
       this.box('Sacada',x,y-.79,z-.48,1.78,.17,.93,'#D2BCA0',this.detail)
       this.box('Guarda-corpo',x,y-.34,z-.91,1.7,.62,.07,'#5D5C69',this.detail)
       this.box('Vaso',x+.45,y-.52,z-.68,.31,.42,.33,'#A65444',this.detail)
       this.ball('Folhagem',x+.45,y-.21,z-.68,.54,.47,.5,'#5D8063',this.detail)
      }
     }
    }
    for(const side of [-1,1]){
     const x=r.x+side*(r.w/2+.01)
     for(let j=0;j<2;j++){
      const z=r.z+(j-.5)*r.d*.43
      this.box('Janela lateral',x,r.y-1.52,z,.08,1.22,1.21,'#4D5B6B',this.detail)
      this.box('Peitoril lateral',x+side*.11,r.y-2.2,z,.31,.12,1.32,'#D2BCA0',this.detail)
     }
    }
   }
   if(playable && i%3===1){
    const x=r.x-r.w/2+.38
    this.box('Antena',x,r.y+1.05,r.z, .06,2.1,.06,'#3F434C')
    this.box('Antena',x,r.y+1.98,r.z,1.12,.05,.05,'#3F434C')
    this.box('Varal',x,r.y+.97,r.z+1,.04,.04,2.2,'#56494D')
    this.box('Roupa',x,r.y+.77,r.z+1,.045,.4,.5,'#EEE1C4')
    this.box('Roupa',x,r.y+.74,r.z+1.7,.045,.46,.56,'#629BA1')
   }
   if(r.kind==='cinema'){
    this.box('Casa da rádio',r.x,r.y+1.15,r.z+r.d/2+.06,7.4,2.3,.36,'#385968')
    this.sign('RÁDIO MARÉ',r.x,r.y+2.38,r.z+r.d/2-.19,7.4,1.26)
    this.sign('CINE DO BAIRRO',r.x,r.y+1.27,r.z+r.d/2-.20,5.3,.7)
    for(const side of [-1,1]){
     const x=r.x+3.2*side
     this.box('Torre da rádio',x,r.y+3.4,r.z+r.d/2,.12,6.8,.12,'#D6AE86')
     this.box('Travessa',x,r.y+5.3,r.z+r.d/2,1.47,.09,.09,'#D6AE86')
    }
   }
  }
  const previous=this.marker
  this.marker=new TransformNode('Objetivo',this.scene)
  previous.dispose(false,false)
  const ring=CreateTorus('Checkpoint',{diameter:2.15,thickness:.12,tessellation:28},this.scene)
  ring.parent=this.marker; ring.rotation.x=Math.PI/2;ring.position.y=1.25
  ring.material=this.mat('#6DF1DC',true);ring.isPickable=false
  this.box('Base do checkpoint',0,.025,0,1.7,.045,1.1,'#63D6C9',this.marker,true)
  const groups=new Map<string,Mesh[]>()
  const painted=this.mat('#FFFFFF')
  for(const mesh of this.level.getChildMeshes()){
   if(!(mesh instanceof Mesh)||mesh.isPickable||!mesh.material)continue
   const material=mesh.material
   if(material instanceof StandardMaterial&&!material.diffuseTexture&&!material.emissiveTexture&&material.emissiveColor.equalsFloats(0,0,0)){
    const {r,g,b}=material.diffuseColor
    const color=new Float32Array(mesh.getTotalVertices()*4)
    for(let i=0;i<color.length;i+=4){color[i]=r;color[i+1]=g;color[i+2]=b;color[i+3]=1}
    mesh.setVerticesData(VertexBuffer.ColorKind,color)
    mesh.material=painted
   }
   const id=mesh.material.id+':'+mesh.receiveShadows+':'+(mesh.parent===this.detail)
   const list=groups.get(id)??[]
   list.push(mesh);groups.set(id,list)
  }
  for(const meshes of groups.values()){
   if(meshes.length<2)continue
   const parent=meshes[0].parent
   const merged=Mesh.MergeMeshes(meshes,true,true)
   if(merged){merged.parent=parent;merged.isPickable=false;merged.receiveShadows=meshes[0].receiveShadows}
  }
  for(const mesh of this.level.getChildMeshes())mesh.freezeWorldMatrix()
 }
 tank(x:number,y:number,z:number){
  const m=CreateCylinder('Caixa-d’água azul',{diameter:1.7,height:1.5,tessellation:12},this.scene)
  m.parent=this.level;m.position.set(x,y+.78,z);m.material=this.mat('#397C9D');m.isPickable=false
  this.box('Base da caixa',x,y+.12,z,1.9,.24,1.9,'#474B56')
 }
 sign(label:string,x:number,y:number,z:number,w:number,h:number){
  const m=CreatePlane(label,{width:w,height:h,sideOrientation:Mesh.DOUBLESIDE},this.scene)
  m.parent=this.level;m.position.set(x,y,z);m.isPickable=false
  const key='placa:'+label
  let material=this.materials.get(key)
  if(!material){
   const texture=new DynamicTexture(label,{width:768,height:160},this.scene,true)
   texture.drawText(label,null,112,'900 89px sans-serif','#FFE5A0','#24434A',true)
   material=new StandardMaterial(key,this.scene)
   material.diffuseTexture=texture;material.emissiveTexture=texture
   this.materials.set(key,material)
  }
  m.material=material
  return m
 }
 ball(name:string,x:number,y:number,z:number,w:number,h:number,d:number,color:string,parent?:TransformNode){
  const mesh=CreateSphere(name,{diameter:1,segments:6},this.scene)
  mesh.parent=parent??this.level;mesh.position.set(x,y,z);mesh.scaling.set(w,h,d)
  mesh.material=this.mat(color);mesh.isPickable=false
  return mesh
 }
 tree(x:number,y:number,z:number){
  this.box('Tronco',x,y+1.17,z,.25,2.35,.25,'#705348',this.detail)
  this.ball('Copa',x,y+2.72,z,2.1,2.5,2.14,'#4F7561',this.detail)
  this.ball('Copa',x-.61,y+2.45,z+.34,1.53,1.72,1.65,'#65836A',this.detail)
 }
 sky(maxZ:number){
  const sky=CreateSphere('Céu do pôr do sol',{diameter:305,segments:24,sideOrientation:Mesh.BACKSIDE},this.scene)
  sky.parent=this.level;sky.position.set(0,2,maxZ/2);sky.isPickable=false
  let material=this.materials.get('sky')
  if(!material){
   const tex=new DynamicTexture('Céu',{width:512,height:256},this.scene,false)
   const ctx=tex.getContext() as CanvasRenderingContext2D
   const gradient=ctx.createLinearGradient(0,51,0,165)
   gradient.addColorStop(0,'#384F7C');gradient.addColorStop(.52,'#847989')
   gradient.addColorStop(.76,'#D99583');gradient.addColorStop(1,'#F2B985')
   ctx.fillStyle=gradient;ctx.fillRect(0,0,512,256)
   for(let i=0;i<36;i++){
    const x=(i*143+37)%512,y=102+(i*73)%31
    ctx.fillStyle=i%3===0?'#FFE2B77F':'#CA868276'
    ctx.beginPath();ctx.ellipse(x,y,12+i%24,1+i%3,0,0,Math.PI*2);ctx.fill()
   }
   tex.update()
   material=new StandardMaterial('Céu',this.scene)
   material.emissiveTexture=tex;material.disableLighting=true;material.fogEnabled=false
   this.materials.set('sky',material)
  }
  sky.material=material
  const far=this.ball('Sol poente',-38,16,maxZ+57,9.8,9.8,9.8,'#FFE39F')
  far.material=this.mat('#FFD29B',true)
  for(let i=0;i<12;i++){
   this.ball('Morro',-88+i*15,-8,maxZ+55+i%3*7,37,15+i%4*3,25,i%2?'#888098':'#777C94')
  }
 }
 roofMaterial(kind:string){
  const key='superfície:'+kind
  const cached=this.materials.get(key)
  if(cached)return cached
  const material=new StandardMaterial(key,this.scene)
  if(kind==='metal'){
   const tex=new DynamicTexture(key,{width:128,height:128},this.scene,true)
   const ctx=tex.getContext() as CanvasRenderingContext2D
   ctx.fillStyle='#77848C';ctx.fillRect(0,0,128,128)
   for(let row=0;row<8;row++)for(let col=0;col<8;col++){
    const x=col*16+(row%2?5:0),y=row*16
    ctx.fillStyle='#4D5C68';ctx.fillRect(x+2,y+3,8,2)
    ctx.fillStyle='#B1BEC1';ctx.fillRect(x+1,y+2,8,1)
   }
   tex.update();material.diffuseTexture=tex
  }else{
   const tex=new Texture(kind==='tile'?tilesMap:kind==='walk'?woodMap:concreteMap,this.scene)
   tex.uScale=kind==='tile'?3:2;tex.vScale=kind==='tile'?3:2
   tex.anisotropicFilteringLevel=4
   material.diffuseTexture=tex
  }
  material.diffuseColor=Color3.FromHexString(kind==='walk'?'#F0D3AA':kind==='tile'?'#E1A189':'#E3CFB8')
  material.specularColor.set(.04,.04,.04)
  this.materials.set(key,material)
  return material
 }
 radioMarker(r:Roof,chapter:number,enabled:boolean){
  const x=r.x+Math.min(2.6,r.w/2-.65)
  this.box(chapter===2?'Quadro de energia':'Rádio',x,r.y+.34,r.z,.52,.64,.37,'#385968')
  this.radioLed=this.box('LED do rádio',x,r.y+.44,r.z-.2,.32,.14,.045,enabled?'#89FFD9':'#E7A15F',undefined,true)
 }
 activateRadio(){
  if(this.radioLed)this.radioLed.material=this.mat('#89FFD9',true)
 }
 broadcastLights(){
  const roof=this.level.getChildMeshes().find(mesh=>mesh.name==='RÁDIO MARÉ')
  if(!roof)return
  const {x,y,z}=roof.position
  this.sign('87,5 FM  •  NO AR',x,y+1.65,z-.08,8,1.28)
  for(const side of [-1,1]){
   const beacon=this.ball('Luz no ar',x+side*3.2,y+3.8,z+.16,.5,.5,.5,'#A0FFE2')
   beacon.material=this.mat('#A0FFE2',true)
  }
 }
 nextLanding(r?:Roof){
  this.landing.setEnabled(Boolean(r))
  if(r)this.landing.position.set(r.x,r.y,r.z-r.d/2+.68)
 }
 target(r?:Roof){
  this.marker.setEnabled(Boolean(r))
  if(r)this.marker.position.set(r.x,r.y,r.z)
 }
 setQuality(q:number){
  this.qualities=q
  this.detail.setEnabled(q>0)
  const budget=[460_000,2_000_000,4_500_000][q]
  const density=Math.min(devicePixelRatio||1,q===2?1.5:q===1?1.05:.72,Math.sqrt(budget/Math.max(1,innerWidth*innerHeight)))
  this.engine.setHardwareScalingLevel(1/density)
  this.sun.shadowEnabled=q>0
  this.shadow.usePercentageCloserFiltering=q===2
  this.shadow.usePoissonSampling=q===1
  this.engine.resize()
 }
 pose(avatar:World['player'],p:Pose,roofs:Roof[],dt:number,moving?:boolean){
  avatar.root.position.set(p.x,p.y,p.z)
  const delta=Math.atan2(Math.sin(p.facing-avatar.root.rotation.y),Math.cos(p.facing-avatar.root.rotation.y))
  avatar.root.rotation.y+=delta*Math.min(1,dt*17)
  const run=moving??Math.hypot(p.vx??0,p.vz??0)>.4
  avatar.phase+=dt*(run?15:0)
  avatar.root.position.y+=p.grounded&&run?Math.abs(Math.sin(avatar.phase))*.07:0
  const lean=p.grounded?(run?.14:0):.24
  avatar.root.rotation.x+=(lean-avatar.root.rotation.x)*Math.min(1,dt*12)
  for(const [i,limb] of avatar.limbs.entries()){
   const target=p.grounded?(run?Math.sin(avatar.phase)*.67*(i===0||i===3?1:-1):0):(i%2===0?-.65:.43)
   limb.rotation.x+=(target-limb.rotation.x)*Math.min(1,dt*14)
   const hinge=avatar.lower[i]
   const bend=p.grounded?(run?(i%2===0?-.29:Math.max(0,-target)*1.2):0):(i%2===0?-.67:.79)
   hinge.rotation.x+=(bend-hinge.rotation.x)*Math.min(1,dt*14)
  }
  let surface=-8
  for(const r of roofs)if(Math.abs(p.x-r.x)<r.w/2 && Math.abs(p.z-r.z)<r.d/2 && r.y<=p.y+.005)surface=Math.max(surface,r.y)
  avatar.ground.position.set(p.x,surface+.021,p.z)
  avatar.ground.visibility=surface===-8?0:Math.max(.1,.34-(p.y-surface)*.06)
 }
 follow(p:Pose,yaw:number,pitch:number,dt:number,snap=false){
  const target=new Vector3(p.x,p.y+1.32,p.z)
  const forward=new Vector3(Math.sin(yaw),0,Math.cos(yaw))
  const cameraWide=this.engine.getRenderWidth()/Math.max(1,this.engine.getRenderHeight())
  const length=cameraWide<1?7.2:6.3
  const wanted=target.subtract(forward.scale(Math.cos(pitch)*length))
  wanted.y+=Math.sin(pitch)*length
  wanted.x+=Math.cos(yaw)*.49
  wanted.z-=Math.sin(yaw)*.49
  const rayDirection=wanted.subtract(target)
  const rayLength=rayDirection.length()
  const ray=new Ray(target,rayDirection.normalize(),rayLength)
  const hit=this.scene.pickWithRay(ray,m=>this.blockers.includes(m as Mesh))
  if(hit?.hit)wanted.copyFrom(target.add(ray.direction.scale(Math.max(.75,hit.distance-.35))))
  const amount=snap||hit?.hit?1:1-Math.exp(-dt*15)
  Vector3.LerpToRef(this.camera.position,wanted,amount,this.camera.position)
  this.camera.setTarget(target.add(forward.scale(2.15)))
 }
}

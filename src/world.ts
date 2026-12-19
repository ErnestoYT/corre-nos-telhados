import {Engine} from '@babylonjs/core/Engines/engine'
import {Scene} from '@babylonjs/core/scene'
import {Vector3} from '@babylonjs/core/Maths/math.vector'
import {Color3,Color4} from '@babylonjs/core/Maths/math.color'
import {UniversalCamera} from '@babylonjs/core/Cameras/universalCamera'
import {Mesh} from '@babylonjs/core/Meshes/mesh'
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder'
import {CreateCylinder} from '@babylonjs/core/Meshes/Builders/cylinderBuilder'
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
import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture'
import {Ray} from '@babylonjs/core/Culling/ray'
import {roof} from './tracks.mjs'

type Roof=ReturnType<typeof roof>
type Pose={x:number;y:number;z:number;facing:number;grounded:boolean;vx?:number;vz?:number}
const palette=['#C97F67','#D9AD72','#8FAB9D','#B88880','#C8B798']
const shades=['#9D4836','#AD5843','#BE6950','#A45443']
export class World {
 engine:Engine
 scene:Scene
 camera:UniversalCamera
 sun:DirectionalLight
 shadow:ShadowGenerator
 player:ReturnType<World['avatar']>
 rival:ReturnType<World['avatar']>
 level:TransformNode
 marker:TransformNode
 projectors:Mesh[]=[]
 materials=new Map<string,StandardMaterial>()
 qualities=1
 blockers:Mesh[]=[]
 constructor(canvas:HTMLCanvasElement){
  this.engine=new Engine(canvas,false,{stencil:false,preserveDrawingBuffer:false})
  this.scene=new Scene(this.engine)
  this.scene.clearColor=new Color4(.94,.68,.48,1)
  this.scene.fogMode=Scene.FOGMODE_EXP2
  this.scene.fogDensity=.009
  this.scene.fogColor=new Color3(.94,.68,.48)
  this.scene.skipPointerMovePicking=true
  this.camera=new UniversalCamera('Câmera',new Vector3(0,5,-10),this.scene)
  this.camera.minZ=.12;this.camera.maxZ=215;this.camera.fov=.92
  const sky=new HemisphericLight('Céu',new Vector3(.25,1,.1),this.scene)
  sky.intensity=.92;sky.groundColor=new Color3(.31,.38,.47)
  this.sun=new DirectionalLight('Sol',new Vector3(.62,-.68,.39),this.scene)
  this.sun.position.set(-25,35,-25)
  this.sun.intensity=1.05;this.sun.diffuse=new Color3(1,.81,.61)
  this.sun.autoCalcShadowZBounds=true
  this.shadow=new ShadowGenerator(1024,this.sun)
  this.shadow.usePercentageCloserFiltering=true
  this.shadow.darkness=.45
  this.level=new TransformNode('Bairro',this.scene)
  this.marker=new TransformNode('Objetivo',this.scene)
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
  const body=this.box('Casaco',0,1.07,0,.53,.62,.34,color,root)
  this.box('Mochila',0,1.12,-.21,.38,.46,.17,'#253343',root)
  this.box('Cabeça',0,1.58,0,.32,.35,.31,'#A96549',root)
  this.box('Cabelo',0,1.74,-.025,.35,.14,.34,'#2E2430',root)
  const limbs:TransformNode[]=[]
  for(const x of [-1,1]){
   for(const arm of [true,false]){
    const joint=new TransformNode('Articulação',this.scene)
    joint.parent=root;joint.position.set(x*(arm?.35:.15),arm?1.31:.79,0)
    this.box('Membro',0,arm?-.22:-.35,0,arm?.15:.21,arm?.49:.63,.2,arm?color:'#243747',joint)
    if(!arm)this.box('Tênis',0,-.68,.045,.22,.12,.31,'#F9EFDD',joint)
    limbs.push(joint)
   }
  }
  for(const part of root.getChildMeshes())this.shadow.addShadowCaster(part)
  const ground=CreateDisc('Sombra de contato',{radius:.48,tessellation:20},this.scene)
  ground.rotation.x=Math.PI/2
  ground.material=this.mat('#54382F')
  ground.visibility=.37;ground.isPickable=false
  return {root,limbs,ground,body,phase:0}
 }
 rebuild(roofs:Roof[], route=0){
  this.level.dispose(false,false)
  this.level=new TransformNode('Bairro',this.scene)
  this.blockers=[];this.projectors=[]
  const maxZ=Math.max(...roofs.map(r=>r.z))
  this.box('Rua',0,-8.4,maxZ/2,200,.75,maxZ+135,'#74696A')
  this.box('Asfalto',-10,-7.99,maxZ/2,5,.08,maxZ+70,'#514E58')
  this.box('Asfalto',12,-7.99,maxZ/2,5,.08,maxZ+70,'#514E58')
  for(let z=-33;z<maxZ+37;z+=12){
   this.box('Faixa da rua',12,-7.93,z,.12,.05,3.7,'#CDB999')
   this.box('Faixa da rua',-10,-7.93,z,.12,.05,3.7,'#CDB999')
  }
  const city=[]
  for(let i=0;i<Math.min(17,Math.ceil(maxZ/9)+4);i++){
   for(const side of [-1,1]){
    const n=i*2+(side===1?1:0)
    city.push(roof(side*(19+n%3*1.8),i*9.5-17,6+n%4,7+n%2,-3.7+n%7*.73))
    if(i%2===0)city.push(roof(side*(34+n%5),i*9.5-14,11,12,-2+n%6*1.2))
   }
  }
  for(const [i,r] of [...roofs,...city].entries()){
   const playable=i<roofs.length
   const building=this.box('Fachada',r.x,(r.y-8)/2,r.z,r.w-.08,r.y+8,r.d-.08,palette[(i+route)%palette.length])
   if(playable){building.isPickable=true;this.blockers.push(building)}
   this.box('Laje',r.x,r.y-.14,r.z,r.w,.28,r.d,r.kind==='walk'?'#997A60':shades[i%shades.length]).receiveShadows=true
   if(playable){
    for(const side of [-1,1]){
     this.box('Borda de pouso',r.x,r.y+.005,r.z+side*(r.d/2-.25),r.w-.25,.012,.34,'#FAD58D',undefined,true)
     for(let n=1;n<=3;n++){
      const stripe=this.box('Telha',r.x+side*(r.w/2-n*.36),r.y+.007,r.z,.13,.014,r.d-.78,shades[(i+1)%4])
      stripe.receiveShadows=true
     }
    }
    if(r.kind==='tank')this.tank(r.x+3,r.y,r.z+1)
   }else if(i%4===0)this.tank(r.x,r.y,r.z)
   if(playable || i%3===0){
    for(let j=0;j<3;j++){
     const x=r.x+(j-1)*r.w*.28
     this.box('Janela',x,r.y-1.6,r.z-r.d/2-.012,.93,1.04,.09,'#3D4D5D')
     this.box('Peitoril',x,r.y-2.18,r.z-r.d/2-.12,1.12,.15,.30,'#F2D3A1')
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
    this.sign('CINEMA',r.x,r.y+2.1,r.z+r.d/2-.26,9,1.45)
    this.box('Marquise',r.x,r.y+.13,r.z+r.d/2-.27,9,.3,.65,'#23404A')
    this.projectors.push(this.sign('CINE DO BAIRRO',r.x,r.y+1.12,r.z+r.d/2-.25,6,.8))
   }
  }
  const far=CreateSphere('Sol poente',{diameter:13,segments:12},this.scene)
  far.parent=this.level;far.position.set(-50,24,maxZ+47);far.material=this.mat('#FFD47E',true);far.isPickable=false
  const previous=this.marker
  this.marker=new TransformNode('Objetivo',this.scene)
  previous.dispose(false,false)
  const ring=CreateTorus('Checkpoint',{diameter:2.15,thickness:.12,tessellation:28},this.scene)
  ring.parent=this.marker; ring.rotation.x=Math.PI/2;ring.position.y=1.25
  ring.material=this.mat('#6DF1DC',true);ring.isPickable=false
  this.box('Base do checkpoint',0,.025,0,1.7,.045,1.1,'#63D6C9',this.marker,true)
  const groups=new Map<string,Mesh[]>()
  for(const mesh of this.level.getChildMeshes()){
   if(!(mesh instanceof Mesh)||mesh.isPickable||!mesh.material)continue
   const id=mesh.material.id+':'+mesh.receiveShadows
   const list=groups.get(id)??[]
   list.push(mesh);groups.set(id,list)
  }
  for(const meshes of groups.values()){
   if(meshes.length<2)continue
   const merged=Mesh.MergeMeshes(meshes,true,true)
   if(merged){merged.parent=this.level;merged.isPickable=false}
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
 projection(draw:(ctx:CanvasRenderingContext2D)=>void,z:number){
  const plane=CreatePlane('Fotografia projetada',{width:10.5,height:6.3,sideOrientation:Mesh.DOUBLESIDE},this.scene)
  plane.parent=this.level;plane.position.set(0,8.95,z);plane.isPickable=false
  const texture=new DynamicTexture('Álbum',{width:640,height:384},this.scene,true)
  draw(texture.getContext() as CanvasRenderingContext2D);texture.update()
  const material=new StandardMaterial('Tela do cinema',this.scene)
  material.emissiveTexture=texture;material.disableLighting=true
  plane.material=material
  plane.onDisposeObservable.add(()=>material.dispose(false,true))
 }
 target(r?:Roof){
  this.marker.setEnabled(Boolean(r))
  if(r)this.marker.position.set(r.x,r.y,r.z)
 }
 setQuality(q:number){
  this.qualities=q
  const budget=[650_000,2_000_000,4_500_000][q]
  const density=Math.min(devicePixelRatio||1,q===2?1.5:q===1?1.05:.8,Math.sqrt(budget/Math.max(1,innerWidth*innerHeight)))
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
  for(const [i,limb] of avatar.limbs.entries()){
   const target=p.grounded?(run?Math.sin(avatar.phase)*.67*(i===0||i===3?1:-1):0):(i%2===0?-.65:.43)
   limb.rotation.x+=(target-limb.rotation.x)*Math.min(1,dt*14)
  }
  let surface=-8
  for(const r of roofs)if(Math.abs(p.x-r.x)<r.w/2 && Math.abs(p.z-r.z)<r.d/2 && r.y<=p.y+.005)surface=Math.max(surface,r.y)
  avatar.ground.position.set(p.x,surface+.021,p.z)
  avatar.ground.visibility=surface===-8?0:Math.max(.1,.34-(p.y-surface)*.06)
 }
 follow(p:Pose,yaw:number,pitch:number,dt:number,snap=false){
  const target=new Vector3(p.x,p.y+1.32,p.z)
  const forward=new Vector3(Math.sin(yaw),0,Math.cos(yaw))
  const length=6.3
  const wanted=target.subtract(forward.scale(Math.cos(pitch)*length))
  wanted.y+=Math.sin(pitch)*length
  const rayDirection=wanted.subtract(target)
  const ray=new Ray(target,rayDirection.normalize(),length)
  const hit=this.scene.pickWithRay(ray,m=>this.blockers.includes(m as Mesh))
  if(hit?.hit)wanted.copyFrom(target.add(ray.direction.scale(Math.max(.75,hit.distance-.35))))
  const amount=snap||hit?.hit?1:1-Math.exp(-dt*15)
  Vector3.LerpToRef(this.camera.position,wanted,amount,this.camera.position)
  this.camera.setTarget(target.add(forward.scale(2.15)))
 }
}

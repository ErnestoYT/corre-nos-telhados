import assert from 'node:assert/strict'
import test from 'node:test'
import '../public/corta-chapa/puzzles.js'
const {levels,inside,initial,same,split,solver}=globalThis.CutPuzzle

test('todos os pedidos cabem na chapa e têm solução com cortes retos',()=>{
 for(const level of levels){
  const board=initial(level),solve=solver(level)
  const used=new Set()
  for(const part of level.parts){
   assert.ok(inside(part,board),level.title)
   for(let x=part.x;x<part.x+part.w;x++)for(let y=part.y;y<part.y+part.h;y++){
    const cell=x+','+y
    assert.ok(!used.has(cell),level.title)
    used.add(cell)
   }
  }
  const optimal=solve(board).cost
  assert.ok(Number.isInteger(optimal)&&optimal>0,level.title)
  let cuts=0
  const finish=rect=>{
   const move=solve(rect)
   if(!move.cost)return [rect]
   const pair=split(rect,move.axis,move.line,level.parts)
   assert.ok(pair,level.title)
   cuts++
   return pair.flatMap(finish)
  }
  const pieces=finish(board)
  assert.equal(cuts,optimal)
  assert.ok(level.parts.every(part=>pieces.some(rect=>same(rect,part))))
 }
})

test('cortar uma peça do pedido é inválido e a sobra pode ser separada',()=>{
 const level=levels[0],board=initial(level)
 assert.equal(split(board,'x',1,level.parts),null)
 assert.equal(split(board,'y',2,level.parts),null)
 const [piece,remaining]=split(board,'x',3,level.parts)
 assert.ok(same(piece,level.parts[0]))
 assert.equal(remaining.w,3)
 assert.equal(solver(level)(board).cost,1)
})

test('as fases de reaproveitamento reservam um retalho que conta como peça inteira',()=>{
 assert.equal(levels.length,30)
 for(const level of levels.slice(15)){
  const reuse=level.parts.filter(part=>part.reuse)
  assert.equal(reuse.length,1,level.title)
  assert.ok(reuse[0].w*reuse[0].h>=8,level.title)
  assert.ok(solver(level)(initial(level)).cost>=1,level.title)
 }
})

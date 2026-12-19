'use strict';
const CutPuzzle = (() => {
  const make = (title, w, h, parts, reuse) => ({
    title,w,h,parts:parts.map(([x,y,w,h])=>({x,y,w,h}))
      .concat(reuse ? [{x:reuse[0],y:reuse[1],w:reuse[2],h:reuse[3],reuse:true}] : [])
  });
  const levels = [
    make('O primeiro pedido',6,5,[[0,0,3,5]]),
    make('Placa de identificação',6,5,[[1,0,4,3]]),
    make('Duas dobradiças',7,5,[[0,1,2,3],[2,1,3,3]]),
    make('Acerto de bordas',7,6,[[1,1,3,3],[4,4,3,2]]),
    make('Peças de prateleira',8,6,[[0,0,3,2],[3,2,3,4],[6,0,2,3]]),
    make('Encomenda de sábado',8,7,[[1,0,2,3],[0,3,3,2],[4,1,2,5],[6,4,2,2]]),
    make('Reforços de canto',8,7,[[0,1,3,4],[3,0,2,2],[3,3,2,2],[6,2,2,4]]),
    make('Molduras da feira',8,7,[[0,0,4,2],[1,2,3,2],[4,1,2,3],[4,4,4,2]]),
    make('Painel da estação',9,7,[[1,0,2,4],[0,4,3,2],[3,1,3,2],[6,0,2,3],[5,4,4,2]]),
    make('Dia de montagem',9,7,[[0,1,2,3],[2,0,3,2],[2,2,2,2],[6,1,3,3],[1,5,3,2],[5,5,2,2]]),
    make('Galpão da esquina',9,8,[[1,0,3,2],[0,3,3,2],[4,0,2,3],[6,1,3,2],[2,6,2,2],[5,4,3,3]]),
    make('Último molde',9,8,[[1,1,2,3],[3,0,3,2],[3,2,2,2],[7,0,2,4],[0,5,2,3],[3,4,2,2],[6,5,2,2]]),
    make('Turno extra · Treliça',10,8,[[1,0,2,3],[3,1,2,2],[6,0,2,3],[8,0,2,2],[0,4,2,3],[3,4,3,2],[7,5,2,3]]),
    make('Turno extra · Letreiro',10,8,[[0,0,3,2],[3,0,2,4],[0,3,2,2],[6,0,4,3],[6,3,2,2],[1,6,4,2],[7,6,2,2]]),
    make('Turno extra · Peça única',10,9,[[0,0,2,3],[2,1,2,2],[1,3,3,2],[5,0,3,3],[8,1,2,3],[0,6,4,2],[5,5,2,3],[8,6,2,3]]),
    make('Reuso · Uma sobra inteira',6,5,[[0,0,3,5]],[3,0,3,5]),
    make('Reuso · Porta-recados',7,5,[[0,0,3,3],[0,3,3,2]],[3,0,4,5]),
    make('Reuso · Suporte de vaso',7,6,[[0,0,2,4],[2,1,2,3]],[4,0,3,6]),
    make('Reuso · Caixa de ferramentas',8,6,[[0,0,3,2],[1,2,2,3],[3,0,2,4]],[5,0,3,6]),
    make('Reuso · Bancada compartilhada',8,7,[[1,0,2,3],[0,3,3,2],[3,2,2,5]],[5,0,3,7]),
    make('Projeto · Suporte dobrável',8,7,[[0,0,2,3],[2,0,2,2],[0,3,4,2],[4,1,2,3]],[6,0,2,7]),
    make('Projeto · Placas do jardim',9,7,[[0,1,2,4],[2,0,2,2],[2,3,2,3],[4,0,3,2],[4,4,3,3]],[7,0,2,7]),
    make('Projeto · Estante de discos',9,8,[[0,0,2,2],[2,1,2,2],[0,3,2,4],[2,4,2,2],[4,0,2,3],[4,4,2,2]],[6,0,3,8]),
    make('Projeto · Painel da praça',9,8,[[0,1,2,2],[2,0,3,2],[2,2,2,2],[0,4,3,2],[5,1,2,3],[4,5,2,3]],[7,0,2,8]),
    make('Projeto · Janela do ateliê',10,8,[[0,0,3,2],[3,0,2,2],[1,2,4,2],[0,4,2,3],[3,5,2,2],[5,1,3,2],[5,4,3,3]],[8,0,2,8]),
    make('Oficina avançada · Escada',10,8,[[0,0,2,3],[2,1,2,2],[4,0,2,3],[1,3,2,2],[0,5,3,3],[3,4,3,3],[6,0,2,4]],[8,0,2,8]),
    make('Oficina avançada · Expositor',10,8,[[0,1,2,3],[2,0,3,2],[2,2,3,2],[0,5,3,2],[3,4,2,3],[5,0,3,3],[6,4,2,2]],[8,0,2,8]),
    make('Oficina avançada · Farol',10,9,[[0,0,4,2],[1,2,2,2],[0,4,2,3],[2,4,2,2],[4,1,2,3],[6,0,2,3],[5,5,3,3]],[8,0,2,9]),
    make('Oficina avançada · Cobertura',10,9,[[0,0,2,3],[2,1,2,2],[4,0,3,2],[4,2,2,2],[1,3,3,2],[0,5,2,3],[2,6,2,2],[5,5,3,3]],[8,0,2,9]),
    make('Oficina avançada · Pedido final',10,9,[[0,0,2,3],[2,1,2,2],[4,0,2,3],[6,1,2,2],[0,3,3,2],[3,3,3,2],[0,6,2,3],[2,5,3,3],[5,6,3,2]],[8,0,2,9])
  ];
  const same = (a,b) => a.x===b.x && a.y===b.y && a.w===b.w && a.h===b.h;
  const inside = (a,b) => a.x>=b.x && a.y>=b.y && a.x+a.w<=b.x+b.w && a.y+a.h<=b.y+b.h;
  const key = r => [r.x,r.y,r.w,r.h].join(',');
  const initial = level => ({x:0,y:0,w:level.w,h:level.h});
  function split(rect, axis, line, parts) {
    const a = axis==='x' ? 'x' : 'y';
    const d = axis==='x' ? 'w' : 'h';
    if (line<=rect[a] || line>=rect[a]+rect[d]) return null;
    if (parts.some(part => inside(part,rect) && part[a]<line && part[a]+part[d]>line)) return null;
    return [{...rect,[d]:line-rect[a]},{...rect,[a]:line,[d]:rect[a]+rect[d]-line}];
  }
  function solver(level){
    const memo = new Map();
    function solve(rect) {
      const id=key(rect);
      if(memo.has(id))return memo.get(id);
      const parts=level.parts.filter(part=>inside(part,rect));
      if(!parts.length||(parts.length===1&&same(parts[0],rect)))return {cost:0};
      let best={cost:Infinity};
      for(const axis of ['x','y']){
        const dim=axis==='x'?'w':'h';
        // At least one side of an optimal cut can be aligned with an edge of a requested piece.
        const candidates=new Set(parts.flatMap(part=>[part[axis],part[axis]+part[dim]]));
        for(const line of candidates){
          const pair=split(rect,axis,line,parts);
          if(!pair)continue;
          const cost=1+solve(pair[0]).cost+solve(pair[1]).cost;
          if(cost<best.cost)best={cost,axis,line};
        }
      }
      memo.set(id,best);
      return best;
    }
    return solve;
  }
  return {levels,same,inside,key,initial,split,solver};
})();
globalThis.CutPuzzle=CutPuzzle;

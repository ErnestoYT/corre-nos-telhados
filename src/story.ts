import {roof} from './tracks.mjs'

const a = [
 roof(0,0,10,12,0),roof(0,13,8,8,0.45,'walk'),roof(0,25,9,9,0.9),
 roof(0,36,10,8,1.05,'walk')
]
const b = [
 roof(0,48,10,9,1.5),roof(0,60,10,9,2.25,'tank'),
 roof(-7.5,65,7,15,2.25,'walk'),roof(-7.5,77,7,10,2.25,'walk'),
 roof(0,77,8,10,2.25,'walk'),roof(0,87,12,9,3.45)
]
const c = [
 roof(0,99,10,9,4),roof(0,111,11,9,4.55),roof(0,124,15,13,5.2,'cinema')
]
export const chapters = [
 {title:'O sinal caiu', roofs:a, gates:[1,3], spawn:[0,0,-2],
  objectives:['Vá até a marquise da rádio','Leve o rádio à passarela'],
  opening:['Caio · Central pra Lia, câmbio. A Rádio Maré saiu do ar bem no dia da corrida. Sem o sinal, ninguém sabe por onde largar.','Lia · Eu vou pelos telhados. Deixa o rádio reserva na marquise.'],
  interaction:'Pegar rádio', prompt:'O rádio reserva está na marquise. A bateria ainda está carregada.',
  found:['Lia · Peguei o rádio. Tem um adesivo no fundo: MARÉ FM • 87,5. Se a torre perdeu a sintonia, já sabemos o canal.']},
 {title:'Acima do chiado', roofs:[...a,...b], gates:[5,9], spawn:[0,1.05,36],
  objectives:['Alcance o repetidor da caixa azul','Atravesse até o prédio da torre'],
  opening:['Caio · Seu rádio chegou fraquinho. Tenta o repetidor da caixa azul, acima das antenas.'],
  interaction:'Ligar repetidor', prompt:'O repetidor está desligado. Reconecte a caixa azul à Rádio Maré.',
  found:['Lia · Repetidor ligado. Daqui dá pra ver a torre. Vou pela passarela da esquerda ou salto direto com embalo.']},
 {title:'A Maré no ar', roofs:[...a,...b,...c], gates:[11,12], spawn:[0,3.45,87],
  objectives:['Passe pelo terraço da torre','Chegue à central de transmissão'],
  opening:['Caio · Tô te ouvindo! A central fica no alto do cinema. O pessoal já encheu a praça.'],
  interaction:'Religar energia', prompt:'O quadro de energia da torre está aberto. Ligue a transmissão.',
  found:['Lia · Energia ligada. Falta chegar à central e sintonizar a rádio.']},
]
export const frequency='87,5'
export const ending=[
 'Lia · Aqui é a Rádio Maré. A transmissão voltou. Quem tá na praça, olha pra torre!',
 'Caio · Tô vendo a luz! Corredores, alinhem na marquise. Três, dois, um… valendo!'
]

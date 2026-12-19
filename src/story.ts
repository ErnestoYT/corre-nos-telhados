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
 {title:'A primeira foto', roofs:a, gates:[1,3], spawn:[0,0,-2],
  opening:['Lia: A ventania arrancou as páginas do álbum! Olha, uma caiu na marquise à frente.','Caio: Pega embalo, pula e mira na faixa clara do outro lado. O cinema precisa dessas fotos hoje.'],
  found:['Lia: Na foto da Dona Nair, a caixa-d’água é azul. As outras ainda eram de metal naquela época.','Caio: É a mesma caixa atrás das antenas! Vamos por cima.']},
 {title:'A caixa-d’água azul', roofs:[...a,...b], gates:[5,9], spawn:[0,1.05,36],
  opening:['Caio: A caixa azul ainda fica acima das antenas. De lá dá pra ver onde a página caiu.'],
  found:['Lia: O Seu Dito montou essas passarelas com tábuas do cinema. À esquerda, dá pra contornar. Em frente, só com bastante embalo.']},
 {title:'A última sessão', roofs:[...a,...b,...c], gates:[11,12], spawn:[0,3.45,87],
  opening:['Lia: A última foto está perto da cabine. Daqui já dá pra ver a marquise por onde começamos.'],
  found:['Caio: O Seu Dito e a Dona Nair estão juntos na foto. Vem, a cabine fica logo adiante.']}
]
export const ending=[
 'Caio: Lá embaixo, a primeira foto está projetada na parede do cinema.',
 'Lia: Agora entendi. A caixa azul servia de sinal. Quando acendiam a luz ali, o bairro sabia que ia ter sessão.',
 'Caio: Hoje a luz voltou. E o bairro inteiro veio assistir.'
]

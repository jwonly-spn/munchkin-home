// 놀이마다 자기 그림 한 장(320×200, 8:5). 놀이 목록과 자동 미니게임 창이 같이 써요.
// 2차 시안 '작은칸-9'(기획\무무-모션-20261222\리듬-8\작은칸-9\game-pics.mjs)를 그대로 옮겼어요.
// 바탕은 모든 놀이가 같은 옅은 색(밝은 칸)이고, 등급·이름표는 왼쪽 위가 비어 있어 앱이 그 위에 그려요.
// 화면에서 같은 놀이 그림을 두 번 그릴 때는 gamePic(id, 위치별 고유 접미사)로 불러 defs의 id가 안 겹치게 해요.
const join=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const ink='#212227',white='#fffefa',gray='#999ca7',coral='#ff705d',mint='#55d3ae',blue='#6683ff',gold='#ffc255',pink='#ff8cae',lilac='#ac98f3'
const rect=(x,y,w,h,r,f)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`
const el=(x,y,a,f,b=a)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"/>`
const p=(d,f)=>`<path d="${d}" fill="${f}"/>`
const l=(d,f,w=5)=>`<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const g=(x,y,ang,body,s=1)=>`<g transform="translate(${x} ${y}) rotate(${ang}) scale(${s})">${body}</g>`
const url=x=>'url(#'+x+')',W=url('porcelain'),B=url('graphite'),G=url('brass'),A=url('tint'),D='#111218'
const grad=(id,a,b,c)=>`<linearGradient id="${id}" x1="0" y1="0" x2=".32" y2="1"><stop stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`
const shine=(x,y,s=1,f=white)=>g(x,y,0,p('M0 -16Q2 -2 14 0Q2 2 0 16Q-2 2 -14 0Q-2 -2 0 -16',f),s)
const plate=(x,y,w,h,r,f=W)=>rect(x,y+6,w,h,r,f===B?D:'#15152632')+rect(x,y+3,w,h,r,f===B?'#111216':'#0000001f')+rect(x,y,w,h,r,f)+l('M'+(x+r)+' '+(y+1)+'h'+(w-2*r),'#ffffff65',2)
const ring=(x,y,r,f,w)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${f}" stroke-width="${w}"/>`
const cat=(x,y,s,f=ink,eye=white)=>g(x,y,0,p('M-28 -3L-25 -24Q-23 -31 -10 -14Q0 -17 10 -14Q24 -29 25 -23L28 -3C34 27 -34 27 -28 -3',f)+p('M-17 -2Q-6 -3 -5 5Q-14 6 -17 -2M17 -2Q6 -3 5 5Q14 6 17 -2',eye),s)
const paw=(x,y,s,f)=>g(x,y,-10,el(0,11,21,f,16)+[-1,1].map(d=>el(d*10,-15,8,f,11)+el(d*26,-2,7,f,10)).join(''),s)
const heart=(x,y,s,f)=>g(x,y,0,p('M0 37C-5 33 -45 6 -40 -18C-37 -38 -13 -40 0 -25C14 -40 37 -38 40 -18C45 6 5 33 0 37',f),s)
const star=(x,y,s,f)=>g(x,y,0,p('M0 -28L8 -10L28 -8L13 6L17 26L0 16L-17 26L-13 6L-28 -8L-8 -10Z',f),s)
const num=(x,y,i,s,f)=>g(x,y,0,l(['M0 -12Q9 -12 9 0Q9 12 0 12Q-9 12 -9 0Q-9 -12 0 -12','M-6 -7L2 -12V12','M-8 -6C-5 -17 12 -13 7 -3L-8 12H9','M-8 -12H7L-3 -2C13 -6 12 17 -8 10','M4 12V-12L-10 5H9','M8 -12H-7V-1Q10 -8 8 6Q6 15 -8 10','M6 -12Q-8 -10 -8 5C-8 15 9 15 9 5C9 -5 -8 -5 -8 5','M-9 -12H9L-3 12','M0 0C-10 0 -10 -12 0 -12C10 -12 10 0 0 0C-11 0 -11 13 0 13C11 13 11 0 0 0','M-6 12Q8 12 8 -4A8 8 0 1 0 7 -1'][i],f,5),s)
const crown=(x,y,s,f)=>g(x,y,0,p('M-32 -16L-15 -4L0 -24L15 -4L32 -16L24 16H-24Z',f)+rect(-24,20,48,5,2,f)+el(0,0,4,ink),s)
const key=(x,y,s,a,f,art)=>g(x,y,a,plate(-34,-34,68,68,17,f)+rect(-29,-31,58,58,14,'#ffffff15')+art,s)
const die=(x,y,s,a,f,dots,col)=>key(x,y,s,a,f,dots.map(([a,b])=>el(a*16,b*16,5,col)).join(''))
const palette={honey:['#f6e6bf','#feffef','#ffda76','#ffbf39','#d48708'],fog:['#e3e6eb','#f9fbff','#8495a9','#58647b','#3b4259'],blue:['#dce7fc','#f3f9ff','#98b8ff','#607ff7','#3852c5'],rose:['#f7dce2','#fff6f9','#ffa4b6','#fa698c','#cf4062'],mint:['#d2ede3','#f2fff8','#88e9c7','#41c89d','#208676'],violet:['#e2ddf5','#fbf8ff','#c7adff','#9c7de8','#7356c0'],peach:['#f7dfd0','#fff9ef','#ffb28f','#fb7356','#cd4b30'],sky:['#cfe9f4','#f6fcff','#86d2f3','#48a4e9','#267abb'],night:['#212229','#41434c','#ffe092','#ffbd4d','#d5891f']}
const art={}, add=(id,t,body)=>{art[id]=[t,body]}
add('chosung','honey',key(91,104,.96,-10,W,l('M-14 -12H14V14',ink,9))+key(228,104,.96,10,W,ring(0,0,14,ink,9))+key(160,86,1.04,0,B,ring(0,0,14,gold,9)))
const arrow=p('M-9 31V-5H-26L0 -33L26 -5H9V31Z',white)
add('updown','blue',key(122,84,1.28,-9,B,arrow)+key(201,111,1.2,9,A,g(0,0,180,arrow))+l('M201 43h15M208 36v14',ink,4))
add('catchmind','rose',g(149,96,-9,plate(-66,-53,132,106,12,W)+l('M-42 20L-27 -20L-12 -8Q1 -13 12 -8L27 -20L39 19Q0 47 -42 20Z',ink,5)+el(-13,10,4,ink)+el(11,10,4,ink))+g(220,99,32,rect(-11,-67,22,110,5,B)+rect(-11,-67,22,17,5,A)+rect(-11,-52,22,5,0,G)+p('M-11 41H11L0 69Z','#e3b992')+p('M-5 57H5L0 69Z',ink)))
add('typing','mint',g(160,98,-7,plate(-99,-45,198,90,17,B)+join(2,y=>join(7,x=>rect(-87+x*25,y*24-33,21,19,5,(y===0&&x===4)?mint:W)))+rect(-49,16,98,16,5,W)+rect(-87,16,33,16,5,gray)+rect(54,16,33,16,5,mint)))
add('ox','fog',key(116,94,1.35,-11,B,ring(0,0,16,white,9))+key(205,104,1.27,10,W,l('M-13 -13L13 13M13 -13L-13 13',coral,10)))
add('russian','night',g(160,99,-16,el(0,6,67,D)+el(0,0,67,W)+el(0,0,62,B)+ring(0,0,57,'#ffffff38',2)+join(6,i=>g(0,0,i*60,el(0,-39,16,D)+ring(0,-39,16,'#ffffff50',1.7)+(i===1?el(0,-39,13,G)+el(0,-39,6,'#946121'):'')))+el(0,0,15,W)+el(0,0,7,B))+p('M144 16H176L160 37Z',gold))
add('balance','violet',g(160,102,0,plate(-34,43,68,11,5,B)+rect(-6,-44,12,92,5,B)+g(0,-23,-9,l('M-79 0H79',ink,8)+[-1,1].map(d=>g(d*69,0,9,l('M-28 47L0 0L28 47',ink,3)+p('M-34 44H34C34 81 -34 81 -34 44',d===1?A:B))).join(''))+el(0,-23,10,G)+el(0,-23,4,ink)))
const fist=rect(-26,-2,52,33,15,W)+join(4,i=>rect(-27+i*13,-20-Math.sin(i)*6,12,28,6,W))+g(-10,7,23,rect(-20,-9,38,15,7,'#ece2da'))
add('rps','peach',g(89,110,-18,fist,1.13)+g(231,108,18,rect(-26,-7,52,40,17,W)+join(4,i=>rect(-26+13*i,-35-Math.sin(i)*11,11,46,6,W))+g(-27,9,-41,rect(-6,-18,13,38,6,W)))+g(159,95,-6,g(-12,-23,-18,rect(-8,-30,16,50,8,B))+g(12,-23,18,rect(-8,-30,16,50,8,B))+rect(-25,-9,54,50,22,B)+paw(2,17,.4,gold),1.2))
add('teams','sky',g(160,99,0,join(3,i=>g(i*57-57,Math.abs(i-1)*19-18,0,rect(-22,-46,6,96,3,B)+el(-19,-48,5,G)+p('M-16 -43H32L21 -26L32 -9H-16Z',[B,A,W][i])+star(4,-27,.35,[white,ink,blue][i])))))
const sword=p('M-9 -49L0 -67L9 -49V23H-9Z',W)+p('M0 -64L9 -49V23H0Z','#c2c3c5')+rect(-6,21,12,36,4,ink)+rect(-23,15,46,11,4,G)+el(0,57,9,G)
add('battle','night',g(160,100,-45,sword,1.27)+g(160,100,45,sword,1.27)+shine(161,61,.7,gold))
add('kiugi','honey',g(160,95,0,el(0,6,64,'#c38a39')+el(0,0,64,G)+ring(0,0,56,'#fff2bb',3)+paw(0,0,1.32,ink)))
add('life','mint',g(160,100,0,[-1,0,1].map(d=>plate(-25+52*d,7-d*26,49,49+26*d,6,d===1?A:W)).join('')+g(-27,-34,0,el(0,-11,16,B)+p('M-24 23Q-24 -4 0 -4Q24 -4 24 23Z',B))+star(52,-48,.73,ink)))
add('stock','fog',g(160,102,0,join(5,i=>g(-77+i*38,[33,11,18,-13,-36][i],0,rect(-2,-30,4,61,1,B)+rect(-10,-19,20,40,4,i===2?coral:B)))+g(-22,-30,-21,l('M-63 0H49M32 -16L49 0L32 16','#25a17f',8))))
add('fish','sky',g(157,104,-11,p('M46 0L88 -34V34Z',B)+p('M-24 -26Q-11 -69 24 -28Z',A)+el(-2,0,62,W,39)+'<ellipse cx="-2" cy="0" rx="62" ry="39" fill="none" stroke="#64687b" stroke-width="3"/>'+p('M-14 -37Q17 0 -14 37Q-1 40 10 37Q40 0 10 -38Z',A)+el(-38,-6,7,ink)+el(-40,-8,2,white)+p('M4 -3Q8 24 35 16Z',B))+ring(86,55,9,white,4)+el(102,33,5,white))
add('roulette','night',g(160,97,0,plate(-77,-58,154,116,21,G)+rect(-70,-51,140,102,15,B)+rect(-59,-46,118,92,11,W)+rect(-59,-26,118,52,6,ink)+star(0,0,.72,G)+l('M-21 -36H21M-21 36H21','#bfc0c5',5)+[-1,1].map(d=>g(d*81,0,90*d,p('M-12 -8L0 10L12 -8Z',G))).join('')))
add('dice','peach',die(125,85,1.34,-17,B,[[-1,-1],[1,1],[-1,1],[1,-1],[0,0]],white)+die(200,115,1.22,16,W,[[-1,-1],[1,1],[0,0]],coral))
add('pick','honey',g(160,97,-5,plate(-85,-52,170,104,13,B)+join(15,i=>g((i%5-2)*32,(Math.floor(i/5)-1)*32,0,rect(-14,-14,28,28,5,i===7?G:W)+(i===7?star(0,0,.35,ink):el(0,0,3,'#aaabb0'))))+g(16,-17,12,p('M0 0H41L0 35Z',gold)+p('M0 0L0 35L-10 9Z','#fff4c2'))))
add('reaction','rose',g(160,101,-9,plate(-70,-44,140,88,22,W)+p('M-40 36L-40 64L-9 39Z','#e9e8e6')+l('M-42 -8q9 -16 18 0M24 -8q9 -16 18 0',ink,7)+p('M-23 5H23C23 39 -23 39 -23 5',B)+p('M-16 22Q0 10 16 22Q0 38 -16 22',pink))+heart(227,55,.66,A))
const orb=(x,y,r,f,i)=>g(x,y,0,el(0,4,r,'#00000028')+el(0,0,r,f)+el(0,0,r,url('spec'))+el(0,0,r*.62,white)+num(0,0,i,r/30,ink))
add('draw','mint',g(160,98,0,el(0,0,65,'#ffffff4a')+ring(0,0,66,white,5)+orb(-29,17,23,B,3)+orb(21,23,25,A,9)+orb(30,-20,17,G,2)+orb(-12,-25,31,W,7)+plate(-50,52,100,18,7,B)))
add('lotto','blue',orb(99,106,36,B,3)+orb(220,108,35,W,6)+orb(160,85,44,A,8))
add('auction','fog',plate(88,147,103,13,6,B)+g(148,77,-35,rect(-8,0,16,111,7,B)+rect(-37,-22,74,44,7,B)+[-37,28].map(x=>rect(x,-27,11,54,4,G)).join('')+shine(0,0,.8,gold)))
add('bid','violet',join(3,i=>g(160+(i-1)*46,90+Math.abs(i-1)*25,(i-1)*22,rect(-5,6,10,50,5,B)+el(0,0,36,[W,B,A][i])+ring(0,0,31,'#ffffff66',2)+num(0,0,[3,5,9][i],1.25,[ink,white,ink][i])))+crown(161,36,.62,G))
add('funding','mint',g(160,99,0,plate(-64,-55,128,110,19,B)+rect(-54,-45,108,90,12,W)+el(-4,0,36,B)+el(-4,0,28,A)+join(3,i=>g(-4,0,i*120,rect(-4,-24,8,26,4,W)))+el(-4,0,9,ink)+rect(39,-23,6,46,3,B))+g(216,131,10,el(0,0,31,G)+ring(0,0,24,'#fff2a7',2)+paw(0,0,.52,ink)))
const badge='M0 -64L56 -44V-3Q56 42 0 67Q-56 42 -56 -3V-44Z'
add('shield','blue',g(160,97,0,p(badge,B)+g(0,0,0,p(badge,W),.84)+g(0,0,0,p(badge,A),.72)+cat(0,0,.95,white,ink)))
add('gauge','rose',g(160,104,-7,heart(0,5,1.69,'#cf5374')+heart(0,0,1.69,A)+l('M-49 2H-29L-16 -21L0 18L12 -7L19 2H49',white,7)+shine(43,-42,1)))
const photo=(x,y,a,f,icon)=>g(x,y,a,plate(-31,-39,62,78,5,W)+rect(-26,-34,52,53,3,f)+icon+rect(-15,26,30,3,1,gray))
add('firstboard','honey',photo(105,101,-14,ink,paw(0,-8,.53,gold))+photo(218,104,12,mint,heart(0,-7,.47,white))+photo(160,92,-2,G,cat(0,-6,.65,B))+el(158,51,8,B))
add('fortune','night',g(160,99,0,el(0,0,65,url('globe'))+ring(0,0,64,'#ffffff90',2)+p('M-24 -35Q-44 24 23 24C-15 50 -63 6 -24 -35',G)+shine(16,-15,1.5)+shine(37,3,.55,gold)+plate(-50,48,100,16,6,G)))
add('letters','peach',g(160,107,-7,plate(-69,-34,138,83,9,B)+p('M-68 -29L0 -75L68 -29Z',B)+rect(-55,-56,110,73,6,W)+heart(0,-29,.5,A)+p('M-68 -29L0 11L68 -29V45H-68Z',W)+p('M-66 46L0 6L66 46Z','#fffcf4')+el(0,13,14,G)+paw(0,13,.26,ink)))
add('songs','rose',el(146,101,67,B)+[39,47,55,62].map(q=>ring(146,101,q,'#ffffff20',1.6)).join('')+el(146,101,29,A)+el(146,101,7,W)+g(221,85,14,rect(-6,-54,13,77,6,W)+rect(-8,-56,17,26,5,B)+rect(-14,4,26,34,6,W)+rect(-7,30,14,14,3,G)))
add('rank','fog',plate(85,106,48,44,7,W)+plate(187,116,48,34,7,W)+plate(131,76,58,74,8,B)+num(160,112,1,1.33,gold)+num(109,127,2,.8,ink)+num(211,133,3,.8,ink)+crown(160,48,.87,G))
add('slides','sky',g(185,89,12,plate(-69,-46,138,92,12,B))+g(145,102,-7,plate(-69,-46,138,92,12,W)+rect(-62,-39,124,78,7,A)+el(32,-14,13,G)+p('M-62 29L-21 -12L8 17L25 4L62 30V39H-62Z',ink)))
add('lucky','violet',g(160,95,-9,plate(-63,-41,126,82,14,B)+star(-16,0,.9,G)+join(5,i=>rect(23,-33+i*15,3,8,1,W))))
add('pinball','violet',g(160,100,0,plate(-62,-62,124,124,16,B)+l('M-48 -34L14 -14M48 6L-14 26',G,7)+el(26,-40,13,W)+el(-30,4,10,A)+el(8,46,10,W)))
add('auto','fog',el(160,100,60,B)+p('M145 71L191 100L145 129Z',white)+l('M211 49A73 73 0 0 0 88 105L76 89M88 105L105 91',blue,7))
add('fan','sky',g(155,96,0,cat(-35,5,1.29,B,white)+cat(42,5,1.29,W,ink)+shine(4,-28,.92,ink)))
add('chosung','honey',g(160,99,-6,plate(-86,-43,172,86,18,B)+join(3,i=>g(54*i-54,0,0,rect(-24,-26,48,52,9,i===1?G:W)+(i?ring(0,0,12,ink,7):l('M-11 -11H11V11',ink,7))))))
add('dice','peach',die(160,98,1.64,15,B,[[-1,-1],[1,1],[-1,1],[1,-1],[0,0]],white))
add('rps','peach',g(160,110,-9,g(-12,-23,-18,rect(-8,-30,16,50,8,B))+g(12,-23,18,rect(-8,-30,16,50,8,B))+rect(-25,-9,54,50,22,B)+paw(2,17,.41,gold),1.51))
add('bid','violet',g(160,85,11,rect(-8,37,16,45,7,B)+el(0,0,54,B)+ring(0,0,46,lilac,4)+crown(0,0,.95,G)))
add('teams','sky',g(160,98,7,rect(-48,-56,9,117,4,B)+el(-44,-57,7,G)+p('M-40 -51H64L41 -17L64 16H-40Z',B)+star(1,-18,.86,G)))
add('firstboard','honey',photo(160,103,8,G,cat(0,-6,.68,B)).replace('scale(1)','scale(1.56)')+el(167,43,10,B))
add('life','mint',g(160,100,0,[-1,0,1].map(d=>plate(-25+52*d,7-d*26,50,49+26*d,6,d===1?A:B)).join('')+g(-27,-34,0,el(0,-11,16,B)+p('M-24 23Q-24 -4 0 -4Q24 -4 24 23Z',B))+star(52,-48,.73,ink)))
const steel=sword.replace('url(#porcelain)','url(#graphite)').replace('#c2c3c5','#878ca2')
add('battle','night',g(160,98,-45,steel,1.26)+g(160,98,45,steel,1.26)+shine(161,62,.75,gold))
add('pick','honey',g(160,96,-4,plate(-80,-52,160,104,13,B)+join(9,i=>g((i%3-1)*50,(Math.floor(i/3)-1)*31,0,rect(-22,-13,44,26,5,i===4?G:W)+(i===4?star(0,0,.39,ink):el(0,0,4,'#868993'))))+g(20,-14,10,p('M0 0H32L0 30Z',gold)+p('M0 0L0 30L-8 9Z','#fff4c2'))))
add('lotto','blue',g(160,101,-9,plate(-94,-40,188,80,12,B)+[3,8,6].map((v,i)=>g(-58+58*i,0,0,el(0,0,24,i===1?G:W)+num(0,0,v,1.12,ink))).join('')))
export const hasPic=id=>Object.hasOwn(art,id)
export const picColor=id=>'#e6e5f3'
export const keys=Object.keys(art)
export function gamePic(id,suffix=''){
 const [t,object]=art[hasPic(id)?id:'lucky'],[bg,top,a,b,c]=palette[t]
 const ns=('mu-'+id+'-'+suffix+'-').replace(/[^a-z0-9-]/gi,'')
 const defs=grad('porcelain','#ffffff','#fffefb','#dfdfdf')+grad('graphite','#494a51','#292a30','#151519')+grad('brass','#ffea9f','#ffc353','#dd8e24')+grad('tint',a,b,c)+
 `<radialGradient id="back" cx=".36" cy="0" r=".95"><stop stop-color="#f8f8ff"/><stop offset="1" stop-color="#e4e4f1"/></radialGradient>
 <radialGradient id="spec" cx=".32" cy=".18" r=".85"><stop stop-color="#fff" stop-opacity=".72"/><stop offset=".46" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#191a22" stop-opacity=".27"/></radialGradient>
 <radialGradient id="globe" cx=".28" cy=".23" r=".88"><stop stop-color="#f7edff"/><stop offset=".35" stop-color="#ad99f1"/><stop offset=".8" stop-color="#564392"/><stop offset="1" stop-color="#baaff4"/></radialGradient>
 <radialGradient id="shade"><stop stop-color="#171824" stop-opacity=".22"/><stop offset="1" stop-color="#171824" stop-opacity="0"/></radialGradient>`
 return (`<svg xmlns="http://www.w3.org/2000/svg" class="gamePic" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${defs}</defs>`+rect(0,0,320,200,0,url('back'))+el(165,174,90,url('shade'),14)+g(166,110,0,g(-160,-100,0,object),.94)+'</svg>').replaceAll('id="','id="'+ns).replaceAll('url(#','url(#'+ns)
}

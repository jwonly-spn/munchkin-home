// 12/23 고른 나전함과 폭탄 원화. 화면은 서버가 정한 수치만 그린다.
export function season3Painter(c){
const ctx=c.getContext("2d"),pi=Math.PI,TAU=2*pi,
mint='#64e6cd',gold='#ffcf82',cream='#fff9ee',fog='#bed0e2',night='#17273d',orange='#ffad72',
clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>1-(1-clamp(x))**3,
reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function group(x,y,scale,rotation,fn){ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.scale(scale,scale);fn();ctx.restore()}
function path(d,col,stroke,width=1){const p=new Path2D(d);if(col){ctx.fillStyle=col;ctx.fill(p)}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(p)}}
function box(x,y,w,h,r,col){if(w<=0)return;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=col;ctx.fill()}
function arc(x,y,r,col,end=TAU,w=0){ctx.beginPath();ctx.arc(x,y,r,-pi/2,end-pi/2);if(w){ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke()}else{ctx.fillStyle=col;ctx.fill()}}
function label(str,x,y,size,color=cream,align='center',weight=800,max=310){ctx.font=weight+' '+size+'px Pretendard,"Malgun Gothic",sans-serif';ctx.fillStyle=color;ctx.textBaseline='middle';ctx.textAlign=align;ctx.fillText(str,x,y,max)}
function spark(x,y,r,col,a=0){group(x,y,r,a,()=>path('M0 -1 Q.12 -.16 .8 0 Q.12 .16 0 1 Q-.12 .16 -.8 0 Q-.12 -.16 0 -1',col))}
function bg(anim){
 box(0,0,316,190,0,night);
 for(let i=0;i<33;i++){let x=(i*119+8)%316,y=(i*37+5)%151;
 arc(x,y,i%3?.6:1,'#426080')}
 for(let i=0;i<2;i++)group(i?289:15,i?24:132,1,0,()=>{for(let j=0;j<3;j++)arc(0,0,40+j*6,'#253a51',TAU,.6)});
 for(let i=0;i<2;i++)group(i?310:3,i?155:22,i?-1:1,0,()=>path('M-25 0 H-7 C-7 -10 5 -10 7 -5 C10 -22 28 -17 27 -6 C36 -10 42 -3 41 0 H62 M14 4 H43 M-6 8 H28',null,'#344b60',1.1))
}
function foot(txt){box(0,162,316,28,0,'#101e30');label(txt,158,176,11.8,fog,'center',600,304)}
function pouch(x,y,z,a,phase){
 group(x,y,z,a,()=>{
 path('M-9 -27 Q-9 -42 5 -40 T23 -49',null,'#0a182a',5)
 path('M-9 -27 Q-9 -42 5 -40 T23 -49',null,'#dc9253',3)
 path('M-9 -27 Q-9 -42 5 -40 T23 -49',null,gold,1)
 for(let j=0;j<7;j++)group(23,-50,1,j*TAU/7+phase*.5,()=>box(-1,-14-j%3,2,4+j%3,1,j%2?orange:gold))
 arc(23,-50,6,'#ff984c');spark(23,-50,9+2*Math.sin(phase*12),'#fff4bf',phase)
 path('M-13 -16 L-22 -31 Q-20 -37 -9 -33 Q0 -41 8 -34 Q16 -37 22 -30 L12 -15Z','#bf4551','#291e32',1.7)
 path('M-10 -31 L-4 -19 L-4 -32M7 -32 L3 -19 L12 -32','#7f293c')
 path('M-11 -20 Q-20 -14 -30 2 C-43 25 -26 37 0 37 C26 37 42 25 30 3 Q24 -9 10 -20Z','#9d3247','#0c1627',2)
 path('M-10 -19 Q-18 -12 -28 3 C-35 22 -22 30 -5 31 Q20 32 28 17 Q35 3 10 -19Z','#e96357')
 path('M-13 -13 Q-32 3 -23 15 Q-25 0 -13 -13 M0 -15 Q14 -5 16 4 L9 -16','#ff9180')
 path('M-7 -17 L-14 -2 L-2 -16 M11 -13 Q25 7 21 21 Q34 10 11 -13','#bb3b4b')
 path('M-13 -18 Q13 -10 15 -20 M-13 -20 Q-1 -14 14 -17',null,'#ffcf79',3)
 path('M0 -18 C-30 -42 -32 -10 0 -18 C31 -41 30 -10 0 -18 M0 -18 Q-19 -12 -23 4 M0 -18 Q17 -19 20 4',null,'#ffd988',2.6)
 arc(0,-18,4,'#d78a39');arc(0,-18,2.5,'#ffecac')
 path('M0 -8 L18 9 L0 27 L-18 9 Z','#ffdc88','#a53b39',1.4)
 arc(0,10,8.6,'#202b3c');box(-2.7,-1,5.4,5,1,'#202b3c');path('M0 0 Q1 -4 6 -4',null,'#202b3c',1.6);arc(-3.5,7,1.7,cream)
 path('M-29 21 Q0 41 29 21',null,gold,1.1)
 })
}
function clockText(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function timer(sec){
 let col=sec<=10?orange:cream;
 arc(232,25,8,'#415773',TAU,2.5);arc(232,25,8,col,TAU*sec/120,2.5)
 label(clockText(sec),297,26,18.5,col,'right',800)
}
function arrival(p){
 let y=69-108*(1-smooth(p/.45))-Math.abs(Math.sin(clamp((p-.45)/.7)*2*pi))*9*(1-clamp((p-.45)/.7));
 arc(158,61,47,'#243c56');arc(158,61,51,'#3b526b',TAU,.8)
 for(let i=0;i<8;i++){let k=i*TAU/8+.2;spark(158+Math.cos(k)*74,64+Math.sin(k)*43,4+2*Math.cos(i+p*5),i%2?gold:mint)}
 pouch(158,y,.99,Math.sin(p*8)*.09,p);
 label('폭탄 주머니가 도착했어요!',158,129,20);label('2분 안에 채팅으로 투표해 주세요',158,150,12,fog)
 foot('!고  터지면 방 구슬 −2개      ·      !스톱  방 구슬 −1개')
}
function vote(g,s,sec,tick,tie,risk,round,saved=0){
 const total=g+s,pct=total?Math.round(g*100/total):0,pc2=total?100-pct:0;
 const bonus=round>=5,showSaved=bonus||saved>0;
 pouch(35,36,.54,Math.sin(tick*4)*.05,tick);
 const title=showSaved?'적립된 드래곤볼 '+saved+'개':round?'오늘 '+round+'번째 폭탄':'폭탄 주머니';
 label(title,62,23,16,cream,'left',800,152);
 label((showSaved&&round?round+'번째 폭탄 · ':'')+'폭발 확률 '+risk+'%',62,44,11.5,gold,'left',700,152);
 timer(sec);label(tie?'DJ 최종 선택':'남은 투표 시간',296,46,10.8,fog,'right',600);
 label('!고',18,76,17,mint,'left');label(pct+'%',48,75,25,mint,'left');
 label('!스톱',298,76,17,orange,'right');label(pc2+'%',249,75,25,orange,'right');
 label(bonus?'성공 시 1개 적립':'다른 방으로 넘기기',18,99,13,cream,'left',700,135);
 label(showSaved?'쌓은 구슬 받고 −1개':'방 구슬 −1개',298,99,13,cream,'right',700,135);
 box(18,116,280,10,5,'#425672');
 if(total){const n=280*g/total;ctx.save();ctx.beginPath();ctx.roundRect(18,116,280,10,5);ctx.clip();box(18,116,n,10,0,mint);box(18+n,116,280-n,10,0,orange);if(g&&s)box(17+n,116,2,10,0,night);ctx.restore()}
 label(g+'표',18,144,12.5,mint,'left',700,75);
 label(s+'표',298,144,12.5,orange,'right',700,75);
 label(tie?'동점 · DJ 최종 선택':total?'총 '+total+'표':'첫 표를 기다려요',158,144,11.8,fog,'center',600,128);
 foot(tie?'시간 안에 선택하지 않으면 스톱이에요':saved?'터지면 쌓아 둔 구슬 전부와 방 구슬 2개를 잃어요':'채팅으로 투표해요 · !고로 터지면 방 구슬 −2개')
}
function result(kind,p,risk,v){
 const stop=kind===2,boom=kind===1,hit=clamp((p-.65)*2.2),col=stop?orange:mint;
 const punch=1+.14*Math.sin(pi*clamp(p*3));
 if(stop){
  const unit=smooth(p*3);
  group(158,61,unit,0,()=>{
  path('M0 -48 Q24 -35 46 -34 L43 0 Q40 30 0 48 Q-40 30 -43 0 L-46 -34 Q-24 -35 0 -48','#734335',gold,3)
  path('M0 -41 Q22 -30 39 -29 L36 0 Q35 25 0 41 Q-35 25 -36 0 L-39 -29 Q-22 -30 0 -41','#422e37',orange,1.2)
  pouch(0,1,.71,0,p);
  for(let j of [-1,1])group(j*(63+40*(1-unit)),0,1,0,()=>{box(-5,-26,10,52,4,gold);box(-16,-18,6,36,3,orange)})
  })
  for(let j=0;j<6;j++)spark(158+(j%2?1:-1)*(76+6*j),31+12*j,3+2*Math.cos(p*5+j),gold)
 }else if(boom&&p>.65){
  group(158,57,.84-hit*.10,0,()=>{
    for(let j=0;j<16;j++)group(0,0,1,j*pi/8,()=>path('M-10 -24 L0 -'+(j%2?55:65)+' L10 -24',j%2?orange:'#ed7158'))
    for(let j=0;j<8;j++)arc(29*Math.cos(j*pi/4),27*Math.sin(j*pi/4),20,'#ffbf71')
    arc(0,0,38,'#ffe6aa');label('펑!',0,2,32,'#8f3428')
  })
  for(let j=0;j<15;j++)group(158,56,1,j*2.4,()=>spark(0,42+hit*(5+j%6*7)*(1-Math.abs(Math.cos(j*2.4))),4,j%3?orange:cream))
 }else{
  let x=boom?158+4*Math.sin(p*66):115+smooth(p/.63)*50+195*hit;
  for(let i=0;i<6;i++)box(x-48-30*(i%3)-i*4,29+10*i,19+i%3*13,2,1,i%2?mint:'#458e92')
  pouch(x,65-.0018*(x-160)**2,.88,boom?p*.6:.27,p);
  if(hit>.45){
   group(158,57,smooth((hit-.45)*2.3),0,()=>{
    arc(0,0,42,'#214449');arc(0,0,38,mint,TAU,1.5)
    path('M-18 0 L-5 13 L19 -13',null,mint,7);
    for(let j=0;j<6;j++)spark((j%2?1:-1)*(54+6*j),j*11-28,4+j%3,gold)
   })
  }
 }
 group(158,125,punch,0,()=>label(stop?'스톱! 여기서 막았어요':p<.65?'고! 다른 방으로':boom?'고! 폭탄이 터졌어요':'고! 무사히 넘겼어요',0,0,19,boom&&p>.65?orange:col))
 label(stop?(v.claimed?'쌓아 둔 구슬 '+v.claimed+'개를 받았어요':'쌓아 둔 구슬이 없어요'):p<.65?'주머니를 넘기는 중이에요':boom?(v.lost?'쌓아 둔 구슬 '+v.lost+'개를 모두 잃었어요':'쌓아 둔 구슬이 없어요'):v.round>=5?'드래곤볼 1개 적립':'우리 방 피해가 없어요',158,149,13)
 foot(stop?'우리 방 구슬 1개를 잃었어요 · 세뱃돈은 그대로예요':p<.65?'폭발 확률 '+risk+'%':boom?'우리 방 구슬 2개를 잃었어요 · 세뱃돈은 그대로예요':v.round>=5?'지금까지 적립된 드래곤볼 '+v.saved+'개':'폭탄을 다른 방으로 넘겼어요')
}
// 옻칠 바탕과 자개 조각. 무늬는 첫 재생 때 한 번만 굽고 빛은 움직여요.
let craft
function makeCraft(){
 const ca=document.createElement('canvas');ca.width=ca.height=384;
 const a=ca.getContext('2d'),m=a.createImageData(384,384),d=m.data;
 let seed=7211;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const lut=Float32Array.from({length:65536},rand);
 function noise(x,y){
  let ix=Math.floor(x),iy=Math.floor(y),f=x-ix,g=y-iy;
  f=f*f*(3-2*f);g=g*g*(3-2*g);
  const n=(ix+iy*193)&65535;
  return ((1-f)*lut[n]+f*lut[(n+1)&65535])*(1-g)+((1-f)*lut[(n+193)&65535]+f*lut[(n+194)&65535])*g
 }
 for(let y=0;y<384;y++)for(let x=0;x<384;x++){
  const l=4*(y*384+x),u=x*.019,v=y*.028;
  const b=noise(u,v),k=noise(2*u+29,2*v),h=noise(5*u,3*v+32),n=noise(16*u,12*v);
  const wave=2.8*b+k+.36*h+.125*n+.003*x-.009*y
  const z=1.3+wave*5.1,grain=9*(rand()-.5)+15*Math.sin(wave*36)+8*Math.sin(wave*113)+30*(h-.5)+40*(k-.5);
  d[l]=164+69*Math.cos(z)+grain;d[l+1]=202+28*Math.cos(z-2.1)+grain;d[l+2]=211+33*Math.sin(z)+grain;d[l+3]=255
 }
 a.putImageData(m,0,0)
 for(let i=0;i<129;i++){
  let x=rand()*384,y=rand()*384;const angle=rand()*TAU
  a.beginPath();a.moveTo(x,y)
  for(let j=0;j<4;j++){x+=Math.cos(angle)*5+rand()*8-4;y+=Math.sin(angle)*5+rand()*8-4;a.lineTo(x,y)}
  a.strokeStyle=i%2?'#fdfdfd89':'#173e4666';a.lineWidth=rand()*.86+.36;a.stroke()
 }
 const shell=ctx.createPattern(ca,'repeat');shell.setTransform(new DOMMatrix().scale(.39))
 const gloss=ctx.createLinearGradient(0,-43,0,48)
 ;['#fffff0','#b6ebea','#fcf9eb','#9dbbc1','#fcf7dc'].forEach((v,i)=>gloss.addColorStop(i/4,v))
 const metal=ctx.createLinearGradient(-18,-29,18,29)
 ;['#a2763d','#ffedad','#c38946','#fff1c4','#956435'].forEach((v,i)=>metal.addColorStop(i/4,v))
 return {shell,gloss,metal}
}
function wash(x,y,r,stops){
 const g=ctx.createRadialGradient(x,y,0,x,y,r)
 stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v))
 arc(x,y,r,g)
}
function fade(alpha,fn){ctx.save();ctx.globalAlpha*=clamp(alpha);fn();ctx.restore()}
function inlay(d,weight=.25,opacity=.8,base=craft.gloss){
 path(d,base,'#081722',weight*2)
 fade(opacity,()=>path(d,craft.shell))
 path(d,null,'#ffffff72',weight*.72)
}
function crane(){
 // 학의 다리와 꼬리깃
 path('M-12 2 Q-26 7 -51 14 L-55 13 M-13 4 Q-35 10 -48 17 L-54 17',null,'#eac290',.85)
 path('M-55 13 L-57 14 M-54 17 L-56 19 M-33 9 L-34 10',null,'#eac290',.55)
 for(let i=0;i<5;i++)group(-13,1,.83,i*.15-.12,()=>{
  inlay('M5 -3 Q-6 -7 -22 4 Q-13 3 5 1Z',.36,.68,'#253c54')
 })
 // 뒤쪽 날개
 for(let i=0;i<9;i++){
  const x=-34+3.7*i,y=-39-4*Math.sin(i*.53)+i*.95
  inlay('M-4 0 Q'+(x+6)+' -18 '+x+' '+y+' Q'+(x+8)+' '+(y+11)+' 5 -5Z',.5,.92,'#386568')
 }
 // 펼친 날개
 for(let i=0;i<11;i++){
  const x=-49+i*3.75,y=-22-17*Math.sin(i*.213)-.65*i;
  const d='M-6 -3 Q'+(x+7)+' '+(y+18)+' '+x+' '+y+' Q'+(x+7)+' '+(y+6)+' -4 -19 Q6 -11 5 -4 Z';
  inlay(d,.5,.78,i<4?'#193e4c':craft.gloss)
 }
 inlay('M-5 3 Q-13 -6 -21 -10 Q-9 -8 -5 -18 Q-1 -28 -6 -35 Q9 -23 10 -8 L8 -2Z',.44,.32)
 for(let i=0;i<7;i++)group(3,-8-i*2.16,.93-i*.055,.13*i,()=>{
  inlay('M0 0 Q-8 0 -18 -7 Q-12 -6 -8 -7 Q-4 -7 0 0Z',.32,.52)
 })
 // 가슴에서 목으로 이어지는 한 조각
 inlay('M-22 3 Q-13 -6 1 -7 Q10 -7 16 -9 Q22 -12 24 -17 Q28 -26 36 -22 L38 -20 Q32 -19 30 -16 C25 -5 15 3 5 6 Q-7 8 -22 3Z',.42,.25)
 path('M8 3 Q22 -3 26 -14 Q29 -20 33 -20 L35 -18 Q31 -18 29 -14 Q20 0 8 3','#142933')
 path('M27 -19 Q31 -26 37 -22 L39 -20 L35 -18 L30 -18Z','#182832','#f3edcd',.38)
 path('M29 -22 Q33 -26 36 -22 L33 -21Z','#f06247')
 arc(35,-20.8,.73,'#ffe6a3');arc(35.13,-20.8,.31,'#080f0d')
 path('M38 -21 L56 -23 L38 -19Z',craft.metal)
 path('M39 -20 L53 -22.6',null,'#533e29',.32)
 // 아래로 흘러내리는 날개
 for(let i=0;i<11;i++){
  const x=-39+i*4.05,y=17+18*Math.sin(i*.22)+i*.5;
  inlay('M-7 1 Q'+(x+8)+' '+(y-6)+' '+x+' '+y+' Q'+(x+12)+' '+y+' 6 2 L4 -2Z',.5,.79,i<3?'#133344':craft.gloss)
 }
 inlay('M-14 2 Q-2 -6 5 -3 C13 1 8 16 -1 26 Q1 15 -10 12 L-19 13 L-11 8 L-21 7Z',.42,.27)
 for(let i=0;i<6;i++)group(3.6,1+i*2.2,1-i*.085,-i*.14,()=>{
  inlay('M1 0 Q-6 -2 -16 4 Q-9 5 -5 4 Q0 3 1 0Z',.32,.52)
 })
 path('M-16 2 Q-5 -5 4 -2 Q13 1 4 17',null,'#fffadc',.64)
}
function censer(x,y,scale,rot=0){
 group(x,y,scale,rot,()=>{
  for(let j=0;j<12;j++)group(0,0,1,j*pi/6,()=>{
   inlay('M0 -4 Q-5 -9 0 -16 Q5 -9 0 -4',.38,.93)
   path('M0 -7 L0 -13',null,'#133232',.35)
  })
  for(let j=0;j<8;j++)group(0,0,1,j*pi/4+.23,()=>{
   inlay('M0 -1 Q-4 -5 0 -9 Q4 -5 0 -1',.4,.48)
  })
  arc(0,0,3.5,'#0d2325');arc(0,0,2.3,craft.metal)
 })
}
function vine(){
 path('M-2 111 C50 135 15 166 50 170 Q73 172 88 159 M2 144 Q8 128 30 140 Q53 151 59 128 C62 118 47 118 49 128 Q51 133 55 128 M21 149 C31 169 15 177 12 169 Q11 164 16 165',null,'#b2874e',.75)
 for(const [x,y,z,r] of [[23,147,.97,1.26],[28,154,.88,1.05],[48,142,.73,1.06],[54,138,.66,1.87],[18,139,.88,-.17],[24,127,.87,1.38],[16,116,.77,1],[32,163,.78,-.12],[45,170,.68,.21],[55,169,.58,.46],[70,166,.57,.55],[32,143,.56,.45],[37,169,.5,2.23]]){
  group(x,y,z,r,()=>{
   inlay('M0 0 Q-7 -8 -4 -11 Q-1 -10 -4 -17 Q6 -11 0 0Z',.35,.89)
   inlay('M1 -2 Q2 -13 8 -13 Q9 -6 1 -2Z',.3,.88)
  })
 }
 censer(13,150,.79,.44);censer(40,158,.56);censer(15,117,.48)
}
function floss(){
 for(let j=0;j<3;j++)group(0,j*3.1,1,0,()=>{
  path('M2 90 H24 Q26 85 31 86 Q30 81 39 81 Q44 72 53 78 Q58 80 58 85 Q65 84 68 89 H92',null,j===0?'#c5a565':'#488887',j===0?.6:.38)
 })
 path('M44 86 Q43 81 49 81 Q54 81 54 86 Q54 90 49 90 Q46 90 47 86 M7 101 H67 M71 101 H80 M18 105 H43',null,'#b19463',.63)
}
function gem(p){
 const lift=smooth((p-.53)/1.04),r=.26+lift*.74+.05*Math.sin(pi*clamp((p-1.13)/.51)),y=83-28*lift+.88*Math.sin(2.5*p)
 group(158,y,r,0,()=>{
  wash(0,0,59,['#92ffeba0','#4bf4e758','#00dfd000'])
  const g=ctx.createRadialGradient(-11,-13,.3,0,0,32)
  ;['#fffff8','#f6f8e2','#bee8df','#7fbec0','#49768f','#d1a6ad','#fff7db'].forEach((v,i)=>g.addColorStop([0,.21,.44,.72,.87,.95,1][i],v))
  arc(0,0,32,g)
  ctx.save();ctx.beginPath();ctx.arc(0,0,31.6,0,TAU);ctx.clip()
  ctx.globalCompositeOperation='soft-light';
  group(0,0,1.25,.1*p,()=>fade(.82,()=>arc(0,0,32,craft.shell)))
  ctx.globalCompositeOperation='screen';
  wash(12,20,30,['#ffd4ebcc','#fcd4d908','#f6bab900'])
  wash(21,-3,15,['#96fff3b2','#6df4ef00'])
  for(let k=0;k<6;k++)group(0,0,1,k*1.04+.19*p,()=>path('M-28 9 Q-23 28 2 31 Q-20 30 -28 9','#ffece055'))
  ctx.restore()
  arc(0,0,32,'#fbefca',TAU,.65)
  group(-11,-18,1,-.6,()=>{ctx.beginPath();ctx.ellipse(-2,-1,8.3,2.2,0,0,TAU);ctx.fillStyle='#ffffffd0';ctx.fill();arc(9.5,.4,1.27,'white')})
  path('M-26 6 Q-25 23 -6 28 Q-21 24 -26 6 M13 -27 Q26 -20 27 -4 Q27 -21 13 -27','#fffff7d6')
  const gleam=2+7*Math.pow(.5+.5*Math.sin(p*4.3),3)
  spark(-19,-23,gleam,'#ffffff',.07);spark(21,20,gleam*.53,'#fff9de')
 })
}
function giltLine(x,y,w,col){
 box(x,y,w,.55,0,col)
}
function lacquerDoor(side,dist){
 group(158+dist*side,95,1,0,()=>{
  ctx.scale(-side,1);ctx.beginPath();ctx.rect(-160,-96,160,192);ctx.clip()
  const finish=ctx.createLinearGradient(-160,-80,15,65)
  ;['#040910','#11242b','#071215','#05090e','#0c1b20'].forEach((v,i)=>finish.addColorStop(i/4,v))
  box(-161,-96,161,192,0,finish)
  const beam=ctx.createLinearGradient(-170+dist,-30,-98+dist,10)
  beam.addColorStop(0,'#b9b6b000');beam.addColorStop(.5,'#edecd917');beam.addColorStop(1,'#b9b6b000')
  box(-161,-96,161,192,0,beam)
  for(let i=0;i<2;i++){
   path('M-152 -82 H-15 Q-13 -73 -7 -73 V73 Q-13 73 -15 82 H-152Z',null,'#c3a96a',.7)
   ctx.scale(.97,.97)
  }
  for(let i=0;i<8;i++)group(0,0,1,pi/4*i,()=>{
   inlay('M0 -21 Q-25 -35 0 -64 Q25 -35 0 -21Z',1.8,.93)
   path('M0 -26 Q-16 -36 0 -56 Q16 -36 0 -26Z','#0c2827')
   inlay('M0 -28 Q-8 -34 0 -50 Q8 -34 0 -28Z',1,.87)
  })
  arc(0,0,69,'#be9d67',TAU,.8);arc(0,0,72,'#658581',TAU,.4)
  for(let k=0;k<48;k++)arc(Math.sin(k*pi/24)*69,Math.cos(k*pi/24)*69,.98,'#ffedc6')
  arc(0,0,21,craft.metal);arc(0,0,19,'#082225')
  censer(0,0,1.14)
  for(const y of [-65,65])censer(-135,y,.88)
  group(-110,0,.93,0,()=>{censer(0,0,1.18);for(const dir of [-1,1])group(0,dir*29,.59,0,()=>censer(0,0,1))})
  box(-.5,-105,.5,210,0,craft.metal)
 })
}
function treasure(p,count,total,nickname){
 if(reduced&&count)p=3
 if(!craft)craft=makeCraft()
 const u=clamp((p-.16)/1.07),open=u*u*(3-2*u),shine=smooth((p-1.07)/.51)
 const sky=ctx.createLinearGradient(0,0,0,190)
 ;['#040d14','#092128','#081419','#040a10'].forEach((v,i)=>sky.addColorStop(i/3,v))
 box(0,0,316,190,0,sky)
 wash(158,55,105,['#32636388','#15424744','#103d3c00'])
 for(let i=0;i<2;i++){
  group(i?316:0,0,1,0,()=>{
   if(i)ctx.scale(-1,1)
   fade(.55,()=>floss())
   group(4,7,.94,0,vine)
   group(65-(1-open)*16,58,.98,.01,crane)
   path('M5 30 V14 H14 V5 H44 M8 34 V17 H17 V8 H47 M13 12 H27 L27 18 H21 V12',null,'#c2a164',.68)
   path('M5 158 V176 H14 V185 H84 M8 176 V182 H20',null,'#c2a164',.65)
   for(let q=0;q<21;q++)arc(53+4.55*q,6,q%3===0?.74:.36,'#c3aa72')
   for(let j=0;j<6;j++)arc(7,73+j*2.25,.42,'#b8cead')
  })
 }
 for(let i=0;i<3;i++){
  let wave=(p*.56+i/3)%1;
  fade(1-wave,()=>{ctx.beginPath();ctx.ellipse(158,94,22+37*wave,1.45+4.6*wave,0,0,TAU);ctx.strokeStyle='#d7eac4';ctx.lineWidth=.52;ctx.stroke()})
 }
 for(let j=0;j<46;j++){
  const a=j*2.39996,q=clamp((p-.79-(j%9)*.043)/2.1),x=158+Math.cos(a)*(28+(j%6)*13*q),y=53+Math.sin(a)*(20+(j%5)*11*q)+12*q*q;
  if(q>0&&q<1&&y>9&&y<103)fade(Math.sin(pi*q),()=>spark(x,y,j%3?1.35:3.3,j%3?'#fdf6cb':'#98efee',.2*p))
 }
 // 구슬을 두른 얇은 금선
 arc(158,55,39,'#ebd29c70',TAU,.39)
 for(let j=0;j<40;j++)arc(158+42*Math.cos(j*pi/20),55+42*Math.sin(j*pi/20),j%5===0?.85:.33,'#d1aa66')
 gem(p)
 if(shine>0&&count)fade(shine,()=>{
  group(158,122+6*(1-shine),1,0,()=>{
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 21.7px "NanumMyeongjo","나눔명조","함초롬바탕",Batang,serif';
   ctx.fillStyle='#fff2cf';ctx.fillText('드래곤볼 획득',-14,0,148);
   ctx.fillStyle='#f5cb84';ctx.font='bold 23px Georgia,serif';ctx.fillText('+'+count,70,-.6,40)
  })
  label(nickname+' 님이 찾았어요',158,148,12,'#c4d7d6','center',600)
  for(let i of [-1,1]){spark(158+i*65,147,2.8,'#e3c792');giltLine(i<0?75:228,147,13,'#947948')}
  label('우리 방   '+(total-count)+'개    →    '+total+'개',158,174,12.5,'#f9ddac','center',700)
 })
 const l=clamp((p-.66)/2.25)
 if(l>0&&l<1){
  const x=-68+l*500,g=ctx.createLinearGradient(x-38,0,x+15,21)
  g.addColorStop(0,'#ffeabe00');g.addColorStop(.55,'#fceac229');g.addColorStop(1,'#fffcd800')
  ctx.save();ctx.globalCompositeOperation='screen';box(0,0,316,190,0,g);ctx.restore()
 }
 if(open<1){
  for(let side of [-1,1])lacquerDoor(side,open*163)
  fade(Math.sin(pi*u),()=>{wash(158,84,95,['#fff8dadf','#a5ffef38','#effffe00']);spark(158,84,13,'#fffadc')})
 }
}

 c.width=948;c.height=570;
 return (v,now)=>{
  ctx.setTransform(3,0,0,3,0,0);ctx.lineJoin=ctx.lineCap='round';bg();
  const p=Math.max(0,(now-v.start)/1000);
  if(v.type==='vote'){
   if(!v.tie&&!reduced&&p<1.5)arrival(p);
   else vote(v.go,v.stop,Math.max(0,Math.ceil((v.until-now)/1000)),reduced?0:p,v.tie,v.risk,v.round,v.saved);
  }else if(v.type==='result')result(v.kind,reduced?2:p,v.risk,v);
  else if(v.type==='reward')treasure(p,v.found,v.total,v.nickname);
  else treasure(v.type==='home'?p:0,0,0,'');
 };
}

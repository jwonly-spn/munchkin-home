// 주사위: 초록 천 위에 진짜 주사위가 굴러요. 최근에 나온 눈이 옆에 쌓여요.
import {pane,field,word,empty,button,paint,wire,esc} from './kit.js';

const dots={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const face=n=>`<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="1" y="1" width="58" height="58" rx="12" fill="#fff" stroke="#0002"/>${dots[n].map(i=>`<circle cx="${15+i%3*15}" cy="${15+Math.floor(i/3)*15}" r="${n===1?8:5.2}" fill="${n===1?'#d32f43':'#1c1c1f'}"/>`).join('')}</svg>`;
const side=n=>`<i class="f${n}">${dots[n].map(i=>`<u class="d${i}${n===1?' one':''}"></u>`).join('')}</i>`;
// 진짜 주사위처럼 나온 눈이 윗면에 와요.
const rest={1:[90,0],2:[0,-90],3:[0,0],4:[180,0],5:[0,90],6:[-90,0]};
// 엔진 답: "🎲 별사탕님: ⚃ 4" 모양. 문구는 DJ가 바꿀 수 있어요.
const say=(text,name,n)=>String(text||'').replace('{user}',name).replace('{result}',['⚀','⚁','⚂','⚃','⚄','⚅'][n-1]+' '+n);

export function mount(box,kit){
 let mine=null,timer=0,turns=0,seen=null,dice=kit.state.dice||{rolls:[],counts:[0,0,0,0,0,0]},reading=false;
 box.innerHTML='<div class="stgTop"><section class="felt"><div class="spot"><div class="shadow"></div><div class="cube">'+[1,2,3,4,5,6].map(side).join('')+'</div></div><p class="who" role="status"></p><div class="bar"></div></section><div class="last"></div></div><div class="stgGrid two"><div class="count"></div><div class="words"></div></div>';
 const $=s=>box.querySelector(s),cube=$('.cube'),spot=$('.spot');
 const cmd=()=>kit.config.diceCmd||'!주사위',rolls=()=>dice.rolls;
 const place=(n,quick)=>{
  if(!quick)turns++;
  const [x,y]=rest[n];
  cube.style.transition=quick?'none':'';
  cube.style.transform=`rotateX(${-54+turns*720}deg) rotateY(${32+turns*360}deg) rotateX(${x}deg) rotateZ(${y}deg)`;
 };
 function roll(n,name){
  const quick=matchMedia('(prefers-reduced-motion: reduce)').matches;
  clearTimeout(timer);mine=null;
  if(quick){place(n,true);mine={nickname:name,value:n};update();return;}
  timer=1;update();spot.classList.remove('roll');void spot.offsetWidth;spot.classList.add('roll');place(n);
  timer=setTimeout(()=>{timer=0;spot.classList.remove('roll');mine={nickname:name,value:n};if(kit.alive())update();},1500);
 }
 function update(){
  const list=rolls(),top=list[0];
  if(seen!==null&&!timer&&top&&top.at>seen){seen=top.at;roll(top.value,top.nickname);return;}
  paint($('.who'),timer?'<b>데구루루…</b>':mine?`<span>${esc(mine.nickname)}</span><b>${mine.value}</b>`:'');
  paint($('.bar'),word(cmd())+button('굴려 보기',{run:'roll',kind:'go',disabled:!!timer}));
  paint($('.last'),pane('방금 굴린 사람',list.length?`<ol>${list.slice(0,8).map(r=>`<li>${face(r.value)}<b>${esc(r.nickname)}</b><strong>${r.value}</strong></li>`).join('')}</ol>`:empty('청취자가 굴리면 여기에 쌓여요.')));
  const times=dice.counts,most=Math.max(1,...times);
  paint($('.count'),pane('이번 방송에 나온 눈',`<div class="bars">${times.map((t,i)=>`<div><b>${t}번</b><i style="height:${Math.round(t/most*62)+4}px"></i>${face(i+1)}</div>`).join('')}</div>`));
  paint($('.words'),pane('채팅 답',`<p class="bubble">${esc(say(kit.config.diceMsg||'🎲 {user}님: {result}','별사탕',4))}</p><div class="ask">${field('diceCmd','명령어',cmd(),{max:20})}${field('diceMsg','답하는 말',kit.config.diceMsg||'',{max:200})}</div><small>{user}는 이름, {result}는 나온 눈으로 바뀌어요.</small>`));
 }
 wire(box,kit,{roll(){roll(1+Math.floor(Math.random()*6),'굴려 봤어요');}});
 box.addEventListener('change',e=>{if(e.target.dataset.field==='diceCmd'&&!e.target.value.trim()){e.target.value='!주사위';kit.change('diceCmd','!주사위');}});
 box.addEventListener('input',()=>setTimeout(()=>{if(kit.alive()){update();const b=$('.bubble');if(b)b.textContent=say(kit.config.diceMsg,'별사탕',4);}}));
 // 주사위는 공용 화면이 상태를 읽어 주지 않아서 여기서 직접 읽어요.
 async function read(){
  if(reading)return;
  reading=true;
  try{
   const next=(await kit.call('f/playroom/state')).dice;
   if(!next||!kit.alive())return;
   dice=next;
   if(seen===null)settle();
   update();
  }catch{/* 다음 차례에 다시 읽어요 */}finally{reading=false;}
 }
 // 처음 열었을 때는 굴리지 않고 마지막 눈을 그대로 놓아요.
 function settle(){const top=rolls()[0];seen=top?.at||0;if(top&&!mine&&!timer){place(top.value,true);mine=top;}}
 place(5,true);if(kit.state.dice)settle();update();void read();
 const poll=setInterval(()=>{if(kit.live&&kit.alive())void read();},1500);
 return {update,dispose(){clearTimeout(timer);clearInterval(poll);}};
}

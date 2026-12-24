// 리액션 뽑기: 봉투마다 리액션이 하나씩 들어 있어요. 뽑으면 봉투 하나가 떨리다 열리고 미션이 나와요(시안 04).
import {word,empty,button,fold,paint,wire,esc,ico} from './kit.js';
import {motion} from '../../ui/motion.js';
import {spark,timed} from './once.js';

const colors=['#d79aa6','#e3c07c','#8fb4d9','#8fc4a8','#a99bd0','#d9a883'];
const ROW=7; // 바닥에 놓이는 작은 봉투 수
const mini=(i,on)=>`<svg class="mini${on?' on':''}" viewBox="0 0 88 58" aria-hidden="true"><rect width="88" height="58" rx="5" fill="${colors[i%6]}"/><path d="M0 4 44 32 88 4" fill="none" stroke="#0003" stroke-width="3"/></svg>`;
const envelope='<svg class="env" viewBox="0 0 300 172" aria-hidden="true"><rect width="300" height="172" rx="5" fill="#fdeed4"/><path d="M0 172 118 82h64l118 90Z" fill="#f4dfc0"/><path class="flap" d="M0 4 150 104 300 4V0H0Z" fill="#e5cdb3"/><circle class="seal" cx="150" cy="98" r="15" fill="#873a49"/></svg>';
const pocket='<svg class="env pocket" viewBox="0 0 300 172" aria-hidden="true"><rect width="300" height="172" rx="5" fill="#cdb6a4"/></svg>';

export function mount(box,kit){
 let got=null,timer=0,seen=null,first=true;
 box.innerHTML='<div class="stgTop"><section class="desk"><h2>오늘의 리액션</h2><div class="row" aria-hidden="true"></div><div class="note" role="status"></div><div class="bar"></div></section><section class="stgPane list"><header class="between"></header><div class="rows"></div><form><input maxlength="300" placeholder="새 리액션" aria-label="새 리액션"><button class="primary">넣기</button></form></section></div>'+fold('더 정하기','');
 const $=s=>box.querySelector(s),rows=()=>kit.config.reactions||[],set=v=>{kit.change('reactions',v);update();};
 const show=r=>{got=r;clearTimeout(timer);timer=0;};
 // 봉투가 흩어지고 하나가 커져 떨리다 열려요. 나올 리액션은 이미 정해져 있고, 움직임을 끈 PC에서는 바로 보여요.
 function draw(r){
  got=null;clearTimeout(timer);timer=1;update();
  const env=$('.note .env'),go=env&&timed(env,[{transform:'translateY(30%) scale(.42)'},{transform:'scale(.42)',offset:.3,easing:'cubic-bezier(.2,.8,.3,1)'},{transform:'scale(1)',offset:.52},{transform:'none',offset:.77},{transform:'rotate(-2.5deg)',offset:.82},{transform:'rotate(2.5deg)',offset:.87},{transform:'rotate(-2deg)',offset:.92},{transform:'rotate(1.5deg)',offset:.96},{transform:'none'}],1300);
  if(!go){show(r);update();return;}
  [...$('.row').children].forEach((el,i,all)=>motion(el,[{transform:`translate(${((all.length-1)/2-i)*105}%,-260%) rotate(${(i%3-1)*8}deg)`,opacity:.9},{transform:'none',opacity:1}],420,i*22));
  timer=setTimeout(()=>{show(r);if(!kit.alive())return;update();unfold();},1300);
 }
 function unfold(){
  motion($('.letter'),[{transform:'translateY(46%) scale(.86)',opacity:0},{transform:'translateY(-3%)',opacity:1,offset:.7},{transform:'none',opacity:1}],430);spark($('.note'),380);
 }
 function update(){
  const list=rows(),last=kit.state.reaction;
  const opened=first;first=false;
  if(last&&last.at!==seen){seen=last.at;if(opened)show(last);else{draw(last);return;}}
  const at=got?list.findIndex(r=>r.text===got.text):-1;
  // 아무리 많이 들어 있어도 바닥에는 일곱 장까지만 그려요. 뽑힌 봉투는 바닥에서 빠져요.
  paint($('.row'),list.map((_,i)=>i).filter(i=>i!==at).slice(0,ROW).map(i=>mini(i)).join(''));
  paint($('.note'),got?`${pocket}<div class="letter"><small>오늘의 미션</small><b>${esc(got.text||'소리만 나와요')}</b>${got.audioData||got.sound?`<span>${ico('Volume2')}소리와 함께</span>`:'<i aria-hidden="true"><svg viewBox="0 0 20 20"><path fill="currentColor" d="M10 0c.8 6 3.5 9.2 10 10-6.5.8-9.2 4-10 10-.8-6-3.5-9.2-10-10 6.5-.8 9.2-4 10-10Z"/></svg></i>'}</div>`
   :envelope+(timer?'<p class="wait">쪽지 펼치는 중</p>':list.length?'':'<p class="wait">봉투가 비었어요<small>오른쪽에 리액션을 써서 넣어요</small></p>'));
  const live=kit.live&&kit.config.on?.reaction;
  paint($('.bar'),`<span class="say">${word('!리액션')}<small>DJ와 매니저만 쳐요</small></span>`+(live?button('한 장 뽑기',{act:'start',kind:'go',disabled:!list.length||!!timer}):button('뽑아 보기',{run:'try',kind:'go',disabled:!list.length||!!timer})));
  paint($('.list header'),`<h2>봉투에 든 리액션 <small>${list.length}개</small></h2>`);
  paint($('.rows'),list.map((r,i)=>`<div class="line${got&&got.text===r.text&&!timer?' hit':''}"><i style="background:${colors[i%6]}"></i><input data-field="reactions.${i}.text" value="${esc(r.text||'')}" maxlength="300" placeholder="소리만 나와요" aria-label="${i+1}번째 리액션">${r.audioData?`<button type="button" class="tune on" data-do="mute:${i}" aria-label="소리 빼기" title="${esc(r.fileName||'소리')} · 누르면 빼요">${ico('Volume2')}소리</button>`:`<label class="tune" title="소리 붙이기">${ico('Plus')}소리<input type="file" accept="audio/*" data-sound="${i}"></label>`}<button type="button" class="plain icon" data-do="drop:${i}" aria-label="이 리액션 빼기" title="빼기">${ico('X')}</button></div>`).join('')||empty('첫 리액션을 써 볼까요?'));
  const auto=kit.auto?.()||'';
  $('.stgFold').hidden=!auto;paint($('.stgFold>div'),auto);
 }
 wire(box,kit,{
  try(){const list=rows();draw(list[Math.floor(Math.random()*list.length)]);},
  drop(i){set(rows().filter((_,n)=>n!==+i));},
  mute(i){set(rows().map((r,n)=>n===+i?{text:r.text}:r).filter(r=>r.text||r.audioData||r.audioName));}
 });
 $('form').onsubmit=e=>{e.preventDefault();const input=$('form input'),text=input.value.trim();if(!text)return;input.value='';set([...rows(),{text}]);$('.rows').scrollTop=1e6;};
 box.addEventListener('change',e=>{
  const i=e.target.dataset.sound,file=e.target.files?.[0];
  if(i===undefined||!file)return;
  e.target.blur(); // 고른 칸에 머물러 있으면 목록이 다시 그려지지 않아요.
  const reader=new FileReader();
  reader.onload=()=>{if(kit.alive())set(rows().map((r,n)=>n===+i?{...r,audioData:reader.result,fileName:file.name}:r));};
  reader.onerror=()=>kit.problem('소리 파일을 읽지 못했어요.');
  reader.readAsDataURL(file);
 });
 update();
 return {update,dispose(){clearTimeout(timer);}};
}

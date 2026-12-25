// 순위 알림: !랭킹 을 치면 나오는 시상대. 청취자 순위는 늘 나오고, 이 놀이를 켜면 우리 DJ 순위가 같이 나와요.
// state.rank 는 엔진(playroom.mjs rankView)이 주는 값이에요: {cmd, join, open:애청지수 켜짐, top:[{rank,nickname,level,exp}], dj:{month,ranks}|null, chat:[청취자 순위 글, DJ 순위 글(없으면 빈 글)]}
import {look} from '../../look-name.js';
import {pane,word,choose,paint,wire,ico,esc,num} from './kit.js';
import {kinds,crown} from './rank-art.js';
import {motion} from '../../ui/motion.js';

const place=row=>row?.status==='ranked'?`<strong>${num(row.rank)}<i>위</i></strong>`:`<strong class="none">${row?.status==='unranked'?'순위 없음':row?.status==='outside-range'?'순위 밖':'확인 못 함'}</strong>`;

export function mount(box,kit){
 let type='choice',found='',busy=false,lastTop=null,rows=null;
 box.innerHTML='<div class="top"><div class="hall"></div><div class="talk"></div></div><div class="under"><div class="ours"></div><div class="seek"></div></div>';
 const [hall,talk,ours,seek]=['.hall','.talk','.ours','.seek'].map(s=>box.querySelector(s));
 const on=()=>kit.config.on?.rank===true;
 seek.innerHTML=pane('다른 DJ 순위 찾기','<div class="kind"></div><form class="row"><input aria-label="DJ 닉네임" placeholder="닉네임 또는 @고유닉" maxlength="60"><button class="primary">찾기</button></form><div class="found" role="status"></div>');
 const input=seek.querySelector('input');
 // 먼치킨 봇의 새 DJ: 공식 연결은 DJ 의 스푼 번호를 알려 주지 않아서, 순위표에서 내 이름을 한 번 골라요(state.rank.me 가 null 이면 아직 고르기 전).
 const pick=()=>kit.state.rank?.me===null;
 const wait=()=>pick()?'‘다른 DJ 순위 찾기’에서 내 이름을 고르면 나와요':kit.live?'순위를 받고 있어요':'방송을 켜면 나와요';
 const hits=()=>`<ol class="hits">${rows.map((x,i)=>`<li><strong>${num(x.rank)}위</strong><b>${esc(x.nickname)}</b>${x.tag?`<small>@${esc(x.tag)}</small>`:''}${!x.id?'':x.id===kit.state.rank?.me?.id?'<em>내 순위</em>':`<button type="button" class="soft" data-do="mine:${i}">내 순위로</button>`}</li>`).join('')}</ol>`;
 const label=()=>kinds.find(k=>k[0]===type)[1];
 function step(row,n){
  return `<li class="p${n}${row?'':' vacant'}">${row?`${n===1?crown:''}<span class="face">${esc([...row.nickname][0]||'?')}</span><b>${esc(row.nickname)}</b><small>Lv.${num(row.level)}</small>`:'<span class="face empty"></span>'}<div class="block"><strong>${n}</strong></div></li>`;
 }
 function update(){
  const r=kit.state.rank||{},top=r.top||[],cmd=r.cmd||'!랭킹';
  paint(hall,`<section class="stageBox"><div class="light" aria-hidden="true"></div>
   <header><button type="button" class="big" data-copy="${esc(cmd)}" title="복사">${esc(cmd)}</button>${top.length?'':r.open===false?'<p><span>청취자 순위는 꺼 두었어요</span></p>':`<p>${word(r.join||'!내정보생성')}<span>청취자가 치면 올라와요</span></p>`}</header>
   <ol class="podium">${[2,1,3].map(n=>step(top[n-1],n)).join('')}</ol>
   ${top.length>3?`<ol class="rest">${top.slice(3,5).map(p=>`<li><i>${p.rank}</i><b>${esc(p.nickname)}</b><small>Lv.${num(p.level)}</small></li>`).join('')}</ol>`:''}</section>`);
  const topKey=top.map(p=>p.nickname+p.rank+p.level).join('|'); // 3위→2위→1위 차례로, 새 순위일 때만 한 번
  if(top.length&&topKey!==lastTop){
   lastTop=topKey;
   const rise=(sel,delay)=>{const el=hall.querySelector(sel);if(el)motion(el,{transform:['translateY(28px)','translateY(0)'],opacity:[0,1]},320,delay);};
   rise('.p3:not(.vacant)',0);rise('.p2:not(.vacant)',380);rise('.p1:not(.vacant)',760);
   const cr=hall.querySelector('.p1 .crown');if(cr)motion(cr,{transform:['scale(.4)','scale(1)'],opacity:[0,1]},360,1020);
  }
  const [one,two]=r.chat||[];
  paint(talk,pane('채팅에 이렇게 나와요',`<div class="chat"><p class="ask"><b>청취자</b><span>${esc(cmd)}</span></p>${one?`<p class="bot"><b>${look.mascot}</b><span>${esc(one)}</span></p>`:''}${two?`<p class="bot">${one?'':`<b>${look.mascot}</b>`}<span>${esc(two)}</span></p>`:`<p class="bot off"><span>📊 이번 달 DJ 순위</span><small>${!on()?'켜면 같이 나와요':wait()}</small></p>`}</div>`));
  const month=r.dj?.month?Number(r.dj.month.slice(-2))+'월 ':'이번 달 ';
  paint(ours,pane(month+'우리 DJ 순위',`<ul class="medals">${kinds.map(([id,name,path])=>`<li class="${id}"><svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg><span>${name}</span>${r.dj?place(r.dj.ranks?.[id]):'<strong class="none">–</strong>'}</li>`).join('')}</ul><p class="tip">${ico('Bell')}${!on()?'위의 스위치를 켜면 나와요':r.dj?'순위가 바뀌면 채팅에 알려요':wait()}</p>`,word('!월간순위')));
  paint(seek.querySelector('.kind'),choose('type',type,kinds.map(k=>k.slice(0,2)),'순위 종류'));
  if(pick()&&!input.value&&input.dataset.asked===undefined){input.dataset.asked='';input.value=kit.state.rank.guess||'';}
  paint(seek.querySelector('.found'),rows?hits():found||`<p class="tip">채팅에서는 ${word('!전체순위 '+label().replace('방송 ','')+' 먼치')}</p>`);
  const b=seek.querySelector('form button'),why=!on()?'위의 스위치를 켜 주세요.':!kit.live?'방송 중에 찾을 수 있어요.':'';
  b.disabled=busy||!!why;b.title=why;
 }
 wire(box,kit,{type(v){type=v;found='';rows=null;update();},mine(i){const {id,nickname,tag}=rows[i];kit.change('me',{id,nickname,tag});update();kit.notify(nickname+' 님의 순위를 보여 드릴게요.');}});
 seek.querySelector('form').onsubmit=async e=>{
  e.preventDefault();
  if(busy)return;
  busy=true;rows=null;found='<p class="tip">찾는 중…</p>';update();
  try{
   const r=await kit.call('f/playroom/rank',{type,term:input.value.trim()});
   if(r.rows.length)rows=r.rows;else found=`<p class="tip">${num(r.checked)}명 안에는 없어요</p>`;
  }catch(err){found=`<p class="tip">${esc(err.message)}</p>`;}
  finally{busy=false;if(kit.alive())update();}
 };
 return {update};
}

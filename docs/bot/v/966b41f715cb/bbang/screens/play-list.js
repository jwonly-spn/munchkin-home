// 놀이 목록: 놀이마다 자기 그림. 자료와 할 일은 play.js 가 맡고 여기서는 그리기만 해요.
// data-act 는 play.js 가, data-pl(보기 · 찾기 지우기)은 여기서 받아요.
// 놀이 화면 배치 다시(12/22, 기획\무무-0124-20261222\놀이화면-설계.md): 고르는 줄은 모두 · 내 놀이 두 개뿐,
// 놀이는 ①내가 시작하는 놀이(큰 그림, 방송 중 [시작] 단추) · ②켜 두면 청취자가 하는 놀이(작은 그림, 명령어) 두 묶음으로 나눠요.
// ①에는 설계대로 스위치가 없어요. 켜기 · 끄기는 ⋯ 안에서만 해요(play.js의 more 메뉴 flip 항목).
import {esc,label} from '../ui/common.js';
import {ico} from '../icons.js';
import {pressing} from '../ui/pressing.js';
import {gamePic} from '../ui/game-pics.js';
import {matchesGame} from './play-catalog.js';

const tabs=[['all','모두'],['mine','내 놀이']];
const playIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7Z" fill="currentColor"/></svg>';
const starSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.2 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8Z"/></svg>';

/** data(): {games,used,stars,playing:[{id,shown,game,text,left}],on(id)->true|false|null,quick(id)->bool,start(id)->bool,cmd(id)->string,allowed(game)->bool} */
export function mountPlayList(box,{data,place={}}){
 let {query=''}=place;
 // 옛 보기 값(stars · used · self)이 저장돼 있어도 깨지지 않게 내 놀이로 묶어요.
 let tab=['stars','used','self'].includes(place.tab)?'mine':place.tab==='mine'?'mine':'all';
 box.className='plist';
 box.innerHTML=`<header><h1>놀이</h1><label class="plFind">${ico('Search')}<input type="search" id="gameQuery" placeholder="놀이 찾기 (퀴즈, 추첨…)" aria-label="놀이 찾기" value="${esc(query)}"></label><button type="button" class="plain icon" data-act="options" aria-label="더 보기">${ico('Ellipsis')}</button></header>
 <section class="plNow" aria-label="지금 하는 놀이"></section>
 <nav class="plTabs" role="group" aria-label="보기"></nav><main></main>`;
 const at=s=>box.querySelector(s),set=(el,html)=>{if(el.plLast!==html&&!pressing(el)){el.innerHTML=html;el.plLast=html;}};
 const mine=(d,id)=>d.stars.includes(id)||d.used.includes(id);
 const over=(g,d,star)=>`<div class="plOver${star?' on':''}"><button type="button" class="plStar" data-act="fav:${g.id}" aria-pressed="${star}" aria-label="${esc(g.name)} 내 놀이">${starSvg}</button><button type="button" class="plMore" data-act="more:${g.id}" aria-label="${esc(g.name)} 더 보기">${ico('Ellipsis')}</button></div>`;
 // ① 내가 시작하는 놀이: 큰 그림, 방송 중일 때만 이름 옆 [시작]
 // 목록에서만 쓰는 짧은 이름. 방송 중에 [시작]까지 같이 보여야 해서 줄여요(12/22 팀장 반려 보완)
 const listName={slides:'배경 슬라이드'};
 const hostTile=(g,d)=>{
  const on=d.on(g.id),live=d.playing.some(p=>p.shown===g.id),star=mine(d,g.id),ok=d.allowed(g);
  const go=!live&&ok&&d.start(g.id);
  // 방송 중(⚠go)에는 그림이 흐린 것으로 꺼짐을 알 수 있어서 글자는 빼고, [시작]과 이름이 겹치지 않게 해요.
  return `<article class="plGame plHost${on===false?' off':''}${live?' live':''}">
   <button type="button" class="plOpen" data-act="open:${g.id}">${label(g.tier)}${gamePic(g.id,'pl1')}</button>
   <div class="plHostRow"><b>${esc(listName[g.id]||g.name)}</b>${live?'<em class="plLive">하는 중</em>':on===false&&!go?'<small class="plOffTag">꺼짐</small>':''}</div>
   ${over(g,d,star)}
   ${go?`<div class="plFoot"><button type="button" class="plStart" data-act="quick:${g.id}">${playIcon}시작</button></div>`:''}
  </article>`;
 };
 // ② 켜 두면 청취자가 하는 놀이: 작은 그림 · 이름 · 명령어 · 스위치
 const ambientTile=(g,d)=>{
  const on=d.on(g.id),live=d.playing.some(p=>p.shown===g.id),star=mine(d,g.id),ok=d.allowed(g),cmd=d.cmd(g.id);
  return `<article class="plGame plAmbient${on===false?' off':''}${live?' live':''}">
   <button type="button" class="plOpen" data-act="open:${g.id}">${gamePic(g.id,'pl1')}<span><span class="plAmbName"><b>${esc(g.name)}</b>${label(g.tier)}</span>${live?'<em class="plLive">하는 중</em>':cmd?`<small>${esc(cmd)}</small>`:''}</span></button>
   ${over(g,d,star)}
   <div class="plFoot">${on==null||!ok?'':`<button type="button" class="plSwitch" role="switch" aria-checked="${on}" data-act="flip:${g.id}" aria-label="${esc(g.name)} 켜기"${live?' disabled title="놀이가 끝나면 끌 수 있어요."':''}><i></i></button>`}</div>
  </article>`;
 };
 function update(){
  const d=data(),q=query.trim();
  const kept=box.contains(document.activeElement)?document.activeElement.dataset.act||document.activeElement.dataset.pl:'';
  let list=d.games;
  if(q)list=list.filter(g=>matchesGame(g,q));
  else if(tab==='mine')list=[...d.stars,...d.used].filter((id,i,a)=>a.indexOf(id)===i).map(id=>d.games.find(g=>g.id===id)).filter(Boolean);
  set(at('.plNow'),d.playing.map(p=>{const g=p.game;return `<article>${gamePic(p.shown,'pl2')}<div><b>${esc(g.name)}</b><span>${esc(p.text||'')}</span></div>${p.left!=null?`<strong role="timer"></strong>`:''}<button type="button" class="primary" data-act="open:${p.shown}">화면 열기</button><button type="button" data-act="finish:${p.id}">끝내기</button></article>`;}).join(''));
  // 남은 시간은 숫자만 바꿔요. 1초마다 단추를 새로 그리면 누르던 것이 끊겨요.
  [...at('.plNow').children].forEach((n,i)=>{const p=d.playing[i],t=n.querySelector('strong');if(t&&p?.left!=null)t.textContent=Math.floor(p.left/60)+':'+String(p.left%60).padStart(2,'0');});
  set(at('.plTabs'),q?'':tabs.map(([id,t])=>`<button type="button" data-pl="tab:${id}" aria-pressed="${id===tab}">${t}</button>`).join(''));
  const section=(title,rows)=>rows.length?`<h2>${title}</h2><div class="plGrid">${rows.map(g=>g.host?hostTile(g,d):ambientTile(g,d)).join('')}</div>`:'';
  set(at('main'),!list.length?`<div class="plEmpty">${q?`<p>‘${esc(q)}’ 놀이를 못 찾았어요</p><button type="button" data-pl="clear">전체 놀이 보기</button>`:'<p>놀이 그림의 별을 누르면 여기에 모여요</p><button type="button" data-pl="tab:all">놀이 고르러 가기</button>'}</div>`
   :q?`<div class="plGrid">${list.map(g=>g.host?hostTile(g,d):ambientTile(g,d)).join('')}</div>`
   :section('내가 시작하는 놀이',list.filter(g=>g.host))+section('켜 두면 청취자가 하는 놀이',list.filter(g=>!g.host)));
  // 다시 그려도 누르던 단추에 초점이 남아요
  if(kept&&!box.contains(document.activeElement))box.querySelector(`[data-act="${CSS.escape(kept)}"],[data-pl="${CSS.escape(kept)}"]`)?.focus({preventScroll:true});
 }
 box.addEventListener('input',e=>{if(e.target.matches('.plFind input')){query=e.target.value;update();}});
 box.addEventListener('click',e=>{
  const hit=e.target.closest('[data-pl]');if(!hit)return;const [op,arg]=hit.dataset.pl.split(':');
  if(op==='tab'){tab=arg;update();}
  else if(op==='clear'){query='';at('.plFind input').value='';tab='all';update();}
 });
 update();
 box.scrollTop=place.top||0;
 return {update,place:()=>({query,tab,top:box.scrollTop})};
}

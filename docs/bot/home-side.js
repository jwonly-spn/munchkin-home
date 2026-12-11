// 홈 오른쪽 칸(2026-12-11 시안6 — 봇 홈 · 휴대폰 웹봇 홈): 후원 감사 → (휴대폰만) 지금 방에 있는 사람 → 바로 시작 → 신청곡 → 켜 둔 기능.
// 새 자료를 만들지 않는다 — 상황판이 이미 받는 GET /api/bot/board 한 번(3초마다, 창이 가려지면 쉼)과 같은 함수만 쓴다:
//  · 후원 감사 = board-moment.js pickMoment(상황판 무대와 같은 차례) · [감사했어요] = f/thanks/check(후원 감사 화면의 [감사함]과 같은 길)
//  · 바로 시작 = board-ui.js collectStarts(상황판 바로 시작 줄과 같은 단추 · 같은 두 번 누르기)
//  · 신청곡 = features.songs(next · playing) · 켜 둔 기능 = features 의 켜짐 값을 이름으로 한 줄 · [바꾸기] = 콘텐츠 화면
//  · 지금 방에 있는 사람(휴대폰 웹봇만 — CSS) = f/people/list 의 present + bot-managers 의 매니저 표시(15초마다)
// ctx = {root,api,escape,num,toast,navigate,isCurrent,pages}
import {pickMoment,giftText} from './board-moment.js';
import {collectStarts,idleCatalog} from './board-ui.js';
import {songLabel} from './songs-ui.js';

const esc0=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ARROW='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
// 바로 시작 칩: 이만큼만 보이고 나머지는 [전체 보기 ›](상황판)
export const STARTS_SHOWN=5;
// 켜 둔 기능 한 줄: [이름, 켜짐인지]
const ON_NAMES=[
 ['games','초성퀴즈·업다운',f=>f?.start?.enabled===true||!!f?.active],
 ['gauge','하트 게이지',f=>f?.start?.enabled===true||f?.active===true],
 ['teams','팀 대항전',f=>f?.start?.enabled===true||f?.active===true],
 ['songs','신청곡',f=>f?.active===true],
 ['ox','OX 서바이벌',f=>f?.start?.enabled===true||!!f?.active],
 ['lucky','럭키 드로우',f=>f?.start?.enabled===true||!!f?.active],
 ['balance','밸런스 게임',f=>f?.start?.enabled===true||!!f?.active],
 ['pick','뽑기판',f=>f?.enabled===true],
 ['kiugi','키우기',f=>f?.on===true],
 ['stock','주식',f=>f?.enabled===true]
];
export function onNames(features){
 const f=features&&typeof features==='object'?features:{};
 return ON_NAMES.filter(([k,,on])=>f[k]&&!f[k].error&&on(f[k])).map(([,name])=>name);
}
export function onLine(names){
 if(!names.length)return '켜 둔 기능이 없어요';
 return names.slice(0,3).join(' · ')+(names.length>3?` 외 ${names.length-3}개`:'');
}
const agoText=ms=>{const s=Math.max(0,Math.round(Number(ms||0)/1000));return s<60?'방금':s<3600?`${Math.floor(s/60)}분 전`:`${Math.floor(s/3600)}시간 전`;};

// 후원 감사 칸 안쪽. m = pickMoment 의 답 · next = 그다음 감사할 줄(없으면 null)
export function thanksHtml(e,m,next){
 if(!m||m.kind==='idle')return `<div class="hs-k"><b>후원 감사</b></div><p class="hs-empty">방송이 시작되면 후원이 여기에 보여요.</p>`;
 if(m.kind==='first')return `<div class="hs-k"><b>후원 감사</b></div><p class="hs-empty">아직 후원이 없어요.</p>`;
 if(m.kind==='done')return `<div class="hs-k"><b>후원 감사</b>${m.later?`<span>남은 알림 ${e(m.later)}</span>`:''}</div><p class="hs-empty">${m.later?'나중에 감사할 후원만 남았어요.':'모두 감사했어요.'}</p>`;
 const r=m.row;
 return `<div class="hs-k"><b>후원 감사</b>${m.rest?`<span>남은 알림 ${e(m.rest)}</span>`:''}</div>`
  +`<p class="hs-who">${e(r.nickname)}님 ${e(r.amountText||'')}</p>`
  +`<p class="hs-note">${r.note?`“${e(r.note)}” · `:''}${e(agoText(r.ago))}</p>`
  +`<button type="button" class="hs-thank" data-hs-thank="${e(r.key)}">감사했어요</button>`
  +(next?`<p class="hs-next">다음: ${e(next.nickname)}님 ${e(next.amountText||'')}</p>`:'');
}
// 바로 시작 칸 안쪽. list = collectStarts(방송 중) 또는 idleCatalog(방송 전 — 흐리게)
export function startsHtml(e,list,{live=false}={}){
 const shown=list.slice(0,STARTS_SHOWN);
 const chips=shown.map(s=>`<button type="button" class="hs-chip" data-hs-start="${e(s.id)}"${live?'':' disabled'}>${e(s.label)}</button>`).join('');
 return `<div class="hs-h"><h2>바로 시작</h2></div>`
  +(shown.length?`<div class="hs-chips">${chips}<button type="button" class="hs-link" data-hs-go="board">전체 보기${ARROW}</button></div>`:'<p class="hs-empty">바로 시작할 게임이 없어요.</p>')
  +(shown.length&&!live?'<p class="hs-sub">방송이 시작되면 눌러서 바로 시작해요.</p>':'');
}
// 신청곡 칸 안쪽. s = features.songs
export function songsHtml(e,s){
 const n=Number(s?.waiting)||0,rows=[];
 if(s?.playing)rows.push({tag:'지금',x:s.playing});
 for(const x of Array.isArray(s?.next)?s.next:[]){if(rows.length>=3)break;rows.push({tag:'',x});}
 const head=`<div class="hs-h"><h2>신청곡${n?` <span>${e(n)}곡</span>`:''}</h2><button type="button" class="hs-link" data-hs-go="songs">전체${ARROW}</button></div>`;
 if(!s||s.error)return head+'<p class="hs-empty">신청곡을 불러오지 못했어요.</p>';
 if(s.active!==true)return head+'<p class="hs-empty">신청곡을 켜면 여기에 보여요.</p>';
 if(!rows.length)return head+'<p class="hs-empty">아직 신청곡이 없어요.</p>';
 return head+'<ol class="hs-songs">'+rows.map(({tag,x},i)=>`<li><span class="hs-n">${i+1}</span><span class="hs-song"><b>${e(songLabel(x))}</b>${x.nickname?`<i>${e(x.nickname)}님 신청</i>`:''}</span>${tag?`<em>${e(tag)}</em>`:i===0||(i===1&&rows[0].tag)?'<em>다음 곡</em>':''}</li>`).join('')+'</ol>';
}
// 지금 방에 있는 사람(휴대폰). groups = [{name,n,people:[nickname]}]
export function peopleHtml(e,groups,total){
 const rows=groups.filter(g=>g.n>0||g.always).map(g=>{
  const faces=g.people.slice(0,4).map(p=>`<i>${e(Array.from(String(p||'?'))[0]||'?')}</i>`).join('')+(g.n>4?`<i class="hs-more">+${e(g.n-4)}</i>`:'');
  return `<li><button type="button" data-hs-go="people"><span class="hs-g">${e(g.name)} <b>${e(g.n)}</b></span><span class="hs-faces" aria-hidden="true">${faces}</span>${ARROW}</button></li>`;
 }).join('');
 return `<div class="hs-h"><h2>지금 방에 있는 사람</h2><span class="hs-total">${e(total)}명</span></div><ul class="hs-people">${rows}</ul>`;
}
export function groupPeople(list,managers){
 const rows=(Array.isArray(list?.rows)?list.rows:[]).filter(r=>r&&r.present);
 const mtags=new Set([...(Array.isArray(managers?.rows)?managers.rows:[]).map(r=>r?.tag),...(Array.isArray(managers?.chatters)?managers.chatters:[]).filter(c=>c?.appointed).map(c=>c.tag)].filter(Boolean));
 const mgr=rows.filter(r=>mtags.has(r.tag)),rest=rows.filter(r=>!mtags.has(r.tag));
 return{total:rows.length,groups:[{name:'매니저',n:mgr.length,people:mgr.map(r=>r.nickname)},{name:'청취자',n:rest.length,people:rest.map(r=>r.nickname),always:true}]};
}

export const SIDE_HTML=`<section class="hs-card hs-thanks" data-hs="thanks" aria-label="후원 감사" aria-live="polite"></section>
<section class="hs-card hs-peoplecard" data-hs="people" aria-label="지금 방에 있는 사람" hidden></section>
<section class="hs-card" data-hs="starts" aria-label="바로 시작"></section>
<section class="hs-card" data-hs="songs" aria-label="신청곡"></section>
<section class="hs-card hs-on" data-hs="on" aria-label="켜 둔 기능"><div><h2>켜 둔 기능</h2><p data-hs-on>확인하고 있어요</p></div><button type="button" class="hs-ghost" data-hs-go="contents">바꾸기</button></section>`;

export function mountHomeSide({root,api,escape=esc0,num=v=>Number(v||0).toLocaleString('ko-KR'),toast=()=>{},navigate,isCurrent=()=>true,pages=[],people=false}={}){
 if(!root)return()=>{};
 root.innerHTML=SIDE_HTML;
 const $=s=>root.querySelector(s),done=new Set();
 let starts=new Map(),stopped=false,timer=0,peopleTimer=0,last=null,managers=null;
 const alive=()=>!stopped&&root.isConnected&&isCurrent();
 const wctx={api,escape,num,toast,navigate,refresh:()=>void tick()};
 function paint(data){
  last=data;const f=data?.features||{};
  // 후원 감사
  const t=f.thanks,m=pickMoment(t,undefined,done);
  const nextRow=m?.kind==='gift'?(t.rows||[]).find(r=>r&&!r.thanked&&r.key!==m.row.key&&!done.has(r.key))||null:null;
  const th=$('[data-hs="thanks"]'),html=thanksHtml(escape,m,nextRow);
  if(th._h!==html){const focus=root.ownerDocument?.activeElement?.closest?.('[data-hs="thanks"]');th.innerHTML=html;th._h=html;th.dataset.kind=m?.kind||'idle';if(focus)th.querySelector('button')?.focus();}
  // 바로 시작
  const live=f.board?.onAir===true,list=live?collectStarts(pages,data):idleCatalog(pages,data);
  starts=new Map(live?list.map(s=>[s.id,s]):[]);
  const st=$('[data-hs="starts"]');
  if(!st.querySelector('[data-armed]')){const h=startsHtml(escape,list,{live});if(st._h!==h){st.innerHTML=h;st._h=h;}}
  // 신청곡
  const sg=$('[data-hs="songs"]'),sh=songsHtml(escape,f.songs);if(sg._h!==sh){sg.innerHTML=sh;sg._h=sh;}
  // 켜 둔 기능
  const on=$('[data-hs-on]'),ol=onLine(onNames(f));if(on.textContent!==ol)on.textContent=ol;
 }
 async function tick(){
  clearTimeout(timer);
  if(!alive())return;
  if(!root.ownerDocument?.hidden){try{const data=await api('board');if(alive())paint(data);}catch{}}
  if(alive())timer=setTimeout(tick,3000);
 }
 async function tickPeople(){
  clearTimeout(peopleTimer);
  if(!alive())return;
  if(!root.ownerDocument?.hidden){
   try{
    if(!managers)managers=await api('bot-managers').catch(()=>({}));
    const list=await api('f/people/list');
    if(alive()){const g=groupPeople(list,managers),box=$('[data-hs="people"]'),h=peopleHtml(escape,g.groups,g.total);if(box._h!==h){box.innerHTML=h;box._h=h;}box.hidden=false;}
   }catch{}
  }
  if(alive())peopleTimer=setTimeout(tickPeople,15000);
 }
 const disarm=b=>{if(!b?.dataset.armed)return;clearTimeout(b._t);delete b.dataset.armed;b.textContent=b.dataset.label;b.classList.remove('hs-confirm');};
 root.addEventListener('click',async e=>{
  const b=e.target.closest?.('button');if(!b||!root.contains(b)||b.disabled)return;
  const d=b.dataset;
  if(d.hsGo){void navigate?.(d.hsGo);return;}
  if(d.hsThank){
   const key=d.hsThank;b.disabled=true;done.add(key);
   try{await api('f/thanks/check',{key});}catch(err){done.delete(key);toast(err.message);}
   if(last&&alive())paint(last);void tick();return;
  }
  if(d.hsStart){
   const item=starts.get(d.hsStart);if(!item)return;
   if(!d.armed){
    for(const o of root.querySelectorAll('[data-armed]'))disarm(o);
    d.armed='1';d.label=b.textContent;b.textContent=item.ask;b.classList.add('hs-confirm');b._t=setTimeout(()=>disarm(b),4000);return;
   }
   disarm(b);b.disabled=true;
   try{const text=await item.run({...wctx,page:item.page});if(text)toast(text);}catch(err){toast(err.message);}
   if(b.isConnected)b.disabled=false;void tick();
  }
 });
 void tick();
 if(people)void tickPeople();
 return()=>{stopped=true;clearTimeout(timer);clearTimeout(peopleTimer);};
}

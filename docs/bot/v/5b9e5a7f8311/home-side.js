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
import {thanksOne,ONE_TEXT,AUTO_TEXT,autoThanksNow} from './thanks-one.js';
import {onKeyAction,keyOf,keyLabel} from './keymap.js';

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
//  one(2026-12-12 대격변 묶음 3 — 봇 프로그램만): 후원 카드 한 번에 — 고르는 줄(thanks-one.js) + [감사 인사 보내기](Alt+Enter) · [감사했어요]는 작은 단추로
//  auto(2026-12-12 사용성 점검 5번): 자동 후원 감사가 켜져 있으면 "봇이 자동으로 감사했어요" + 주 단추 [확인했어요] · 작은 [한 번 더 인사] ·
//   꺼짐·못 읽음이면 주 단추 [감사 인사 보내기] · 작은 [보내지 않고 넘기기]. 단축키(Alt+Enter)는 주 단추를 따른다.
export function thanksHtml(e,m,next,{one=false,kbd='',auto=null}={}){
 if(!m||m.kind==='idle')return `<div class="hs-k"><b>후원 감사</b></div><p class="hs-empty">방송이 시작되면 후원이 여기에 보여요.</p>`;
 if(m.kind==='first')return `<div class="hs-k"><b>후원 감사</b></div><p class="hs-empty">아직 후원이 없어요.</p>`;
 if(m.kind==='done')return `<div class="hs-k"><b>후원 감사</b>${m.later?`<span>남은 알림 ${e(m.later)}</span>`:''}</div><p class="hs-empty">${m.later?'나중에 감사할 후원만 남았어요.':'모두 감사했어요.'}</p>`;
 const r=m.row;
 return `<div class="hs-k"><b>후원 감사</b>${m.rest?`<span>남은 알림 ${e(m.rest)}</span>`:''}</div>`
  +`<p class="hs-who">${e(r.nickname)}님 ${e(r.amountText||'')}</p>`
  +`<p class="hs-note">${r.note?`“${e(r.note)}” · `:''}${e(agoText(r.ago))}</p>`
  +(auto===true?`<p class="hs-auto" data-hs-auto>${AUTO_TEXT.note}</p>`:'')
  +(one?(auto===true
    ?`<div class="hs-one" data-hs-one></div><div class="hs-onebtns"><button type="button" class="hs-thank" data-hs-thank="${e(r.key)}">${AUTO_TEXT.ok}${kbd?`<kbd class="hs-kbd">${e(kbd)}</kbd>`:''}</button><button type="button" class="hs-ghost" data-hs-send="${e(r.key)}">${AUTO_TEXT.again}</button></div>`
    :`<div class="hs-one" data-hs-one></div><div class="hs-onebtns"><button type="button" class="hs-thank" data-hs-send="${e(r.key)}">${ONE_TEXT.send}${kbd?`<kbd class="hs-kbd">${e(kbd)}</kbd>`:''}</button><button type="button" class="hs-ghost" data-hs-thank="${e(r.key)}">${AUTO_TEXT.skip}</button></div>`)
   :`<button type="button" class="hs-thank" data-hs-thank="${e(r.key)}">${auto===true?AUTO_TEXT.ok:'감사했어요'}</button>`)
  +(next?`<p class="hs-next">다음: ${e(next.nickname)}님 ${e(next.amountText||'')}</p>`:'');
}
// 바로 시작 칸 안쪽. list = collectStarts(방송 중) 또는 idleCatalog(방송 전 — 흐리게)
//  deck: 제목 줄 오른쪽 [바로 버튼 판 ›](2026-12-12 대격변 묶음 3 — 큰 단추 8칸·F1~F8 · 그 판에 화면이 있을 때만) · 방송 전엔 아래 [시작 전 점검]
export function startsHtml(e,list,{live=false,deck=false}={}){
 const shown=list.slice(0,STARTS_SHOWN);
 const chips=shown.map(s=>`<button type="button" class="hs-chip" data-hs-start="${e(s.id)}"${live?'':' disabled'}>${e(s.label)}</button>`).join('');
 return `<div class="hs-h"><h2>바로 시작</h2>${deck?`<button type="button" class="hs-link" data-hs-go="quickdeck">바로 버튼 판${ARROW}</button>`:''}</div>`
  +(shown.length?`<div class="hs-chips">${chips}<button type="button" class="hs-link" data-hs-go="board">전체 보기${ARROW}</button></div>`:'<p class="hs-empty">바로 시작할 게임이 없어요.</p>')
  +(shown.length&&!live?'<p class="hs-sub">방송이 시작되면 눌러서 바로 시작해요.</p>':'')
  +(deck&&!live?'<button type="button" class="hs-link hs-check" data-hs-check>시작 전 점검</button>':'');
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

export function mountHomeSide({root,api,escape=esc0,num=v=>Number(v||0).toLocaleString('ko-KR'),toast=()=>{},navigate,isCurrent=()=>true,pages=[],people=false,one=false}={}){
 if(!root)return()=>{};
 root.innerHTML=SIDE_HTML;
 const $=s=>root.querySelector(s),done=new Set();
 // 첫 자료(상황판 GET board)가 오기 전엔 칸을 그리지 않는다 — 송출 안 먼치킨(manager.html?embed=1)에서 스푼 연결 전이면 답이 늦거나 없어서
 //  빈 회색 칸 셋 + "확인하고 있어요"만 계속 보였다(2026-12-12 사용성 점검 36번). 자료가 오면 그때 보인다(paint). 사람 칸은 원래대로 hidden.
 const WAIT=['thanks','starts','songs','on'],waitBox=k=>$(`[data-hs="${k}"]`);
 for(const k of WAIT){const b=waitBox(k);if(b)b.style.display='none';}
 const showAll=()=>{for(const k of WAIT){const b=waitBox(k);if(b&&b.style.display==='none')b.style.display='';}};
 let starts=new Map(),stopped=false,timer=0,peopleTimer=0,last=null,managers=null;
 const alive=()=>!stopped&&root.isConnected&&isCurrent();
 const wctx={api,escape,num,toast,navigate,refresh:()=>void tick()};
 // 후원 카드 한 번에(봇 프로그램만): 감사 문구·박제 칸·효과음 고르기 + [감사 인사 보내기]
 const oneCard=one?thanksOne({api,toast,escape,refresh:()=>void tick(),uid:'home'}):null;
 let shownKey='',autoOn=null;
 async function sendThanksNow(key,b){
  if(!oneCard||!key||done.has(key))return false;
  if(b)b.disabled=true;done.add(key);
  try{await oneCard.send(key);}catch(err){done.delete(key);toast(err.message);}
  if(last&&alive())paint(last);void tick();return true;
 }
 // 단축키(Alt+Enter)는 주 단추를 따른다 — 자동 감사가 켜져 있으면 [확인했어요](채팅 없이 감사함 표시), 아니면 [감사 인사 보내기]
 const offKey=one?onKeyAction('bot.thanks',()=>{
  if(!(alive()&&shownKey&&!done.has(shownKey)))return false;
  if(autoOn===true){const b=[...root.querySelectorAll('[data-hs-thank]')].find(x=>x.dataset.hsThank===shownKey);if(!b)return false;b.click();return undefined;}
  void sendThanksNow(shownKey);return undefined;
 }):()=>{};
 function paint(data){
  last=data;const f=data?.features||{};
  showAll();
  // 후원 감사
  const t=f.thanks,m=pickMoment(t,undefined,done);
  const nextRow=m?.kind==='gift'?(t.rows||[]).find(r=>r&&!r.thanked&&!r.below&&r.key!==m.row.key&&!done.has(r.key))||null:null;
  const k=one?keyOf('bot.thanks'):'',kbd=k?keyLabel(k):'';
  autoOn=autoThanksNow({api,onChange:()=>{if(last&&alive())paint(last);}});
  const th=$('[data-hs="thanks"]'),html=thanksHtml(escape,m,nextRow,{one,kbd,auto:autoOn});
  if(th._h!==html){const focus=root.ownerDocument?.activeElement?.closest?.('[data-hs="thanks"]');th.innerHTML=html;th._h=html;th.dataset.kind=m?.kind||'idle';if(focus)th.querySelector('button')?.focus();}
  shownKey=m?.kind==='gift'?m.row.key:'';
  if(oneCard&&shownKey){const box=th.querySelector('[data-hs-one]');if(box)oneCard.paint(box,m.row,f.firstboard?.ask||null);}
  // 바로 시작
  const live=f.board?.onAir===true,list=live?collectStarts(pages,data):idleCatalog(pages,data);
  starts=new Map(live?list.map(s=>[s.id,s]):[]);
  const st=$('[data-hs="starts"]');
  if(!st.querySelector('[data-armed]')){const deck=Boolean(root.ownerDocument?.querySelector?.('#navigation [data-page="quickdeck"]')),h=startsHtml(escape,list,{live,deck});if(st._h!==h){st.innerHTML=h;st._h=h;}}
  // 신청곡
  const sg=$('[data-hs="songs"]'),sh=songsHtml(escape,f.songs);if(sg._h!==sh){sg.innerHTML=sh;sg._h=sh;}
  // 켜 둔 기능
  const on=$('[data-hs-on]'),names=onNames(f),ol=onLine(names);if(on.textContent!==ol)on.textContent=ol;
  // 한 줄로 줄여 보이니(사용성 점검 27번) 마우스를 올리면 켜 둔 기능을 다 보여 준다
  const full=names.join(' · ');if(on.title!==full)on.title=full;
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
  if(oneCard&&oneCard.handle(b))return;
  if(d.hsSend){void sendThanksNow(d.hsSend,b);return;}
  if(d.hsCheck!==undefined){void import('./start-check.js').then(m=>m.openStartCheck({api,toast,navigate})).catch(()=>toast('시작 전 점검을 열지 못했어요.'));return;}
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
 if(oneCard)root.addEventListener('change',e=>{oneCard.change(e);});
 void tick();
 if(people)void tickPeople();
 return()=>{stopped=true;clearTimeout(timer);clearTimeout(peopleTimer);offKey();oneCard?.destroy();};
}

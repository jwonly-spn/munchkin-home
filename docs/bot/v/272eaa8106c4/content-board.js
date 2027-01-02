import {startCountdown} from './game-start.js';
// 콘텐츠 카드판(UIUX 고침 5 — 2026-12-12 지원 님이 검토 s3 시안 A "카드판"을 고름 · 같은 날 "시안이랑 다른데?" → 시안 모양 그대로 다시).
//  머리: "콘텐츠" + 한 줄 + 오른쪽 [콘텐츠 찾기](치면 카드·칩을 거른다)
//  ★ 내가 쓰는 것: 즐겨찾기('jun-pinned' — 머리줄 ☆ 즐겨찾기와 같은 목록) 가운데 콘텐츠 화면만, 맨 위 얇은 칩 한 줄(없으면 안 보인다)
//  켜 둔 기능 N: 지금 켜 둔 게임·기능만 큰 카드 — 이름 · 켜기 스위치(그 화면의 "○○ 쓰기" 스위치와 같은 설정 값) · 한 줄 요약(진짜 설정값) ·
//   단추: 시작할 수 있는 게임은 [시작](홈 "바로 시작"과 같은 함수 collectStarts — 처음 누르면 묻고 한 번 더 누르면 시작) + [설정](그 게임 화면),
//   시작이 없는 것은 그 기능에 맞는 단추 하나(룰렛 [칸 바꾸기] · 신청곡 [대기 목록] …). 카드 빈 곳을 누르면 [설정]과 같다(그 화면이 열린다).
//  더 켤 수 있는 게임 N: 꺼진 것은 작은 칩 — 누르면 그 화면(거기서 켠다). "새" 표는 12월에 새로 생긴 것만.
//  관리 화면: 펀딩·실드·최초 박제판·스티커·자동화·먼치킨 가게 칩.
// 새 동작은 만들지 않는다 — 켜기는 각 화면의 스위치가 쓰는 길 그대로(설정 묶음 enabled · 룰렛은 모듈 설정 enabled), 시작은 각 화면의 boardStarts.
// 봇 프로그램의 'play' 화면(manager.js). 위쪽(정의·cardModel·boardHtml)은 문서 없이 돈다(노드 시험이 부른다).
import {nyangOpen} from './season-kind.js';
import {collectStarts,idleCatalog} from './board-ui.js';
import {josa} from './josa.js';

export const PLAY_NAME='모든 콘텐츠';
// "새" 표를 붙일 것(12월에 새로 생긴 것만)
export const BOARD_NEW=Object.freeze(['sticker','flows','mkshop']);
// 게임·기능 카드(시안 차례). group = 설정 묶음(그 화면의 켜기 스위치가 저장하는 곳) · module = 모듈 설정(룰렛) · 둘 다 없으면 켜기 스위치가 없는 화면(늘 칩)
//  act = 시작이 없는 것의 단추 하나 [글, 여는 화면] · start = [시작] 단추 글(없으면 '시작')
export const CONTENT_CARDS=Object.freeze([
 {key:'games',group:'gameSettings',defaultOn:true,canStart:true},
 {key:'roulette',module:'roulette',defaultOn:true,act:'칸 바꾸기'},
 {key:'ox',group:'oxSettings',canStart:true},
 {key:'songs',group:'songSettings',act:'대기 목록'},
 {key:'balance',group:'balanceSettings',canStart:true},
 {key:'lucky',group:'luckySettings',start:'추첨',canStart:true},
 {key:'gauge',group:'gaugeSettings',defaultOn:true,canStart:true},
 {key:'teams',group:'teamSettings',defaultOn:true,canStart:true},
 {key:'auction',group:'auctionSettings',defaultOn:true,act:'경매 준비'},
 {key:'soundshop',group:'soundShopSettings',act:'효과음 고르기'},
 {key:'stock',group:'stockSettings',act:'종목 보기'},
 {key:'life',group:'lifeSettings'},
 {key:'battle'},
 {key:'fortune'},
 {key:'pick',group:'pickSettings',canStart:true}
].map(Object.freeze));
export const CONTENT_MANAGE=Object.freeze([['funding','펀딩 목표와 모인 스푼'],['shield','실드 더하기·빼기'],['firstboard','최초 박제판 기록'],['sticker','스티커 앨범·스티커별 보상'],['flows','조건이 맞으면 저절로 하는 일'],['mkshop','다른 DJ 와 설정 주고받기']]);
export const PLAY_TEXT=Object.freeze({
 title:'콘텐츠',sub:'켜 둔 기능만 위에 보여요. 카드를 누르면 설정이 열려요.',search:'콘텐츠 찾기',
 mine:'★ 내가 쓰는 것',on:'켜 둔 기능',off:'더 켤 수 있는 게임',manage:'관리 화면',fresh:'새',
 start:'시작',settings:'설정',noOn:'켜 둔 기능이 없어요. 아래에서 눌러 켜 보세요.',none:'찾는 콘텐츠가 없어요.',
 wait:'방송 중에 시작을 누르고 한 번 더 눌러요.',running:'진행 중',busy:'지금은 시작할 수 없어요.',saving:'저장하고 있어요.'
});
const ALL_KEYS=[...CONTENT_CARDS.map(c=>c.key),...CONTENT_MANAGE.map(([k])=>k)];
export const isContentKey=k=>ALL_KEYS.includes(k);

const plain=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const cmd=(v,d)=>typeof v==='string'&&v.trim()?v.trim():d;
const n=v=>Number(v)||0;
const won=v=>n(v).toLocaleString('ko-KR');
// 설정 묶음 하나 = 기본값 위에 저장값(한 겹 안쪽까지)
export function mergedGroup(doc,group){
 const d=plain(doc?.defaults?.[group]),s=plain(doc?.settings?.[group]),out={...d,...s};
 for(const k of Object.keys(d))if(plain(d[k])===d[k]&&Object.keys(d[k]).length)out[k]={...d[k],...plain(s[k])};
 return out;
}
// 룰렛 정의(모듈 설정 rouletteDefinitions — 글 JSON 이거나 배열)
function rouletteDefs(config){
 let v=config?.rouletteDefinitions;
 if(typeof v==='string'){try{v=JSON.parse(v);}catch{v=[];}}
 return(Array.isArray(v)?v:[]).filter(d=>d&&typeof d==='object'&&d.active!==false);
}
// 켜짐: 켜기 스위치가 있는 것만 true/false, 없는 화면은 null(늘 칩)
export function isOn(def,{doc,roulette}={}){
 if(def.module==='roulette'){const c=plain(roulette?.config);if(!('enabled' in c))return roulette?def.defaultOn===true:null;return c.enabled!==false&&c.enabled!==0&&c.enabled!=='0';}
 if(!def.group)return null;
 const g=mergedGroup(doc,def.group);
 return g.enabled===undefined?def.defaultOn===true:def.defaultOn?g.enabled!==false:g.enabled===true;
}
// 한 줄 요약(진짜 설정값 — 명령어·핵심 설정)
export function summaryOf(key,{doc,roulette,board}={}){
 const g=grp=>mergedGroup(doc,grp);
 switch(key){
  case'games':{const s=g('gameSettings');return['초성퀴즈','업다운',...(plain(s.rps).enabled!==false?['가위바위보']:[])].join(' · ');}
  case'roulette':{const defs=rouletteDefs(roulette?.config),d=defs[0];if(!d)return '룰렛을 만들어 주세요';const items=(Array.isArray(d.items)?d.items:[]).filter(i=>i&&i.enabled!==false).length;return[cmd(Array.isArray(d.aliases)?d.aliases[0]:'','!룰렛'),...(defs.length>1?[`룰렛 ${defs.length}개`]:[]),`칸 ${items}개`].join(' · ');}
  case'ox':{const s=g('oxSettings');return[cmd(s.cmd,'!OX'),s.endMode==='count'?`${n(s.count)||10}문제`:'마지막까지 남으면 상품',`답 ${n(s.answerSec)||15}초`].join(' · ');}
  case'songs':{const s=g('songSettings'),w=n(board?.features?.songs?.waiting);return[cmd(s.cmd,'!신청곡'),n(s.perPerson)>0?`한 사람 ${n(s.perPerson)}곡까지`:'한 사람 곡 수 제한 없음',`대기 ${w}곡`].join(' · ');}
  case'balance':{const s=g('balanceSettings');return[cmd(s.cmd,'!밸런스'),`투표 ${n(s.voteSec)||30}초`].join(' · ');}
  case'lucky':{const s=g('luckySettings');return[cmd(s.cmd,'!럭키드로우'),`추첨 ${n(s.winners)||1}명`].join(' · ');}
  case'gauge':{const s=g('gaugeSettings');return[cmd(s.cmd,'!하트게이지'),`목표 하트 ${won(s.goal||1000)}`].join(' · ');}
  case'teams':{const s=g('teamSettings');return[cmd(s.adminCmd,'!팀전'),`팀 ${n(s.teamCount)||2}개`].join(' · ');}
  case'auction':{const s=g('auctionSettings');return[cmd(s.startCmd,'!경매시작'),`시작가 ${won(s.startPrice||100)}스푼`].join(' · ');}
  case'soundshop':{const s=g('soundShopSettings');return[cmd(s.listCmd,'!효과음'),`효과음 ${(Array.isArray(s.effects)?s.effects:[]).length}개`].join(' · ');}
  case'stock':return '3분마다 시세가 바뀌어요';
  case'life':{const s=g('lifeSettings'),w=Array.isArray(s.workCmds)?s.workCmds.filter(x=>typeof x==='string'&&x):[];return(w.length?w.slice(0,2):['!일']).join(' · ')+` · ${cmd(s.promoteCmd,'!승진')}`;}
  case'pick':{const s=g('pickSettings');if(s.mode==='nyang'&&!nyangOpen())return cmd(s.cmd,'!뽑기');return[cmd(s.cmd,'!뽑기'),`한 칸 ${won(s.mode==='spoon'?s.price:s.nyangPrice)}${s.mode==='spoon'?'스푼':'냥'}`].join(' · ');}
  default:return '';
 }
}
// 화면에 그릴 모양. names = 이 판에 있는 화면 {열쇠: 이름} · starts = collectStarts 의 답(방송 중) 또는 이름만(방송 전) · live = 방송 중인지
export function cardModel({names={},doc=null,roulette=null,board=null,starts=[],live=false,pinned=[],fresh=BOARD_NEW,q=''}={}){
 const has=k=>Object.hasOwn(names,k),word=String(q||'').trim().toLowerCase();
 const hit=(...t)=>!word||t.join(' ').toLowerCase().includes(word);
 const on=[],off=[];
 for(const def of CONTENT_CARDS){
  if(!has(def.key))continue;
  const label=String(names[def.key]),state=isOn(def,{doc,roulette}),sum=summaryOf(def.key,{doc,roulette,board});
  if(!hit(label,sum))continue;
  if(board?.scope?.lockedPages?.includes(def.key)){
   const item={key:def.key,label:label+' · 잠김',locked:true};
   if(state)on.push({...item,sum:'저장해 둔 설정은 그대로 남아 있어요.',starts:[]});else off.push(item);
   continue;
  }
  if(state===true){
   const mine=starts.filter(s=>s.page===def.key),many=mine.length>1;
   // 시작할 수 있는 게임인데 지금은 시작 단추가 없으면(봇이 쉬는 중 · 다른 게임 중 · 진행 중) 흐린 [시작] 하나
   const list=mine.length?mine.map(s=>({id:s.id,label:many?`${s.label} ${PLAY_TEXT.start}`:def.start||PLAY_TEXT.start,ok:live&&typeof s.run==='function'})):def.canStart?[{id:'',label:def.start||PLAY_TEXT.start,ok:false}]:[];
   const f=board?.features?.[def.key],running=Boolean(f&&!f.error&&f.active&&f.active!==false);
   on.push({key:def.key,label,sum,running,starts:list,act:list.length?null:def.act||null});
  }else off.push({key:def.key,label,fresh:fresh.includes(def.key)});
 }
 const manage=CONTENT_MANAGE.filter(([k])=>has(k)&&hit(String(names[k]))).map(([k])=>({key:k,label:String(names[k]),fresh:fresh.includes(k)}));
 const mine=pinned.filter(k=>has(k)&&isContentKey(k)).map(k=>({key:k,label:String(names[k])}));
 return{mine,on,off,manage,live,searching:Boolean(word)};
}

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const chip=(c,attr='data-cb-page')=>`<button type="button" class="cb-chip" ${attr}="${esc(c.key)}">${esc(c.label)}${c.fresh?`<span class="cb-new">${PLAY_TEXT.fresh}</span>`:''}</button>`;
function cardHtml(c,live){
 const t=PLAY_TEXT;
 if(c.locked)return '<article class="cb-card" data-cb-card="'+esc(c.key)+'"><div class="cb-top"><h3>'+esc(c.label)+'</h3></div><p class="cb-sum">'+esc(c.sum)+'</p><div class="cb-acts"><button class="cb-btn" data-cb-page="'+esc(c.key)+'">'+(live?'잠김':'미리 보기')+'</button></div></article>';
 const startBtns=c.starts.map(s=>`<button type="button" class="cb-btn cb-go" data-cb-start="${esc(s.id)}"${s.ok?'':` disabled title="${live?t.busy:t.wait}"`}>${esc(s.label)}</button>`).join('');
 const btns=c.starts.length?startBtns+`<button type="button" class="cb-btn" data-cb-page="${esc(c.key)}">${t.settings}</button>`
  :`<button type="button" class="cb-btn" data-cb-page="${esc(c.key)}">${esc(c.act||t.settings)}</button>`;
 return `<article class="cb-card" data-cb-card="${esc(c.key)}"><div class="cb-top"><h3>${esc(c.label)}${c.running?`<span class="cb-live">${t.running}</span>`:''}</h3><button type="button" class="set-switch cb-switch" role="switch" aria-checked="true" aria-label="${esc(c.label)} 켜기" data-cb-switch="${esc(c.key)}"><i aria-hidden="true"></i></button></div>`
  +`<p class="cb-sum">${esc(c.sum)}</p><div class="cb-acts">${btns}</div></article>`;
}
export function boardHtml(m,{q=''}={}){
 const t=PLAY_TEXT;
 const head=`<div class="cb-head"><div><h1>${t.title}</h1><p>${t.sub}</p></div><input type="search" class="cb-search" data-cb-q value="${esc(q)}" placeholder="${t.search}" aria-label="${t.search}" autocomplete="off"></div>`;
 const mine=!m.searching&&m.mine.length?`<div class="cb-mine" role="group" aria-label="${t.mine}"><span class="cb-k">${t.mine}</span>${m.mine.map(c=>chip(c)).join('')}</div>`:'';
 const count=m.on.length+m.off.length+m.manage.length;
 const heading=m.searching
  ? `검색 결과 ${count}개 <button type="button" class="cb-btn" data-cb-clear>전체 보기</button>`
  : `${t.on} ${m.on.length}`;
 const on=`<section class="cb-sec" aria-labelledby="cb-h-on"><h2 id="cb-h-on" class="cb-k">${heading}</h2>`
  +(m.on.length?`<div class="cb-grid">${m.on.map(c=>cardHtml(c,m.live)).join('')}</div>`
    :m.searching&&count?'':`<p class="cb-empty">${m.searching?t.none:t.noOn}</p>`)+'</section>';
 const off=m.off.length?`<section class="cb-sec" aria-labelledby="cb-h-off"><h2 id="cb-h-off" class="cb-k">${t.off} ${m.off.length}</h2><div class="cb-chips">${m.off.map(c=>chip(c)).join('')}</div></section>`:'';
 const manage=m.manage.length?`<section class="cb-sec" aria-labelledby="cb-h-manage"><h2 id="cb-h-manage" class="cb-k">${t.manage}</h2><div class="cb-chips">${m.manage.map(c=>chip(c)).join('')}</div></section>`:'';
 return head+mine+on+off+manage;
}

const PIN_KEY='jun-pinned';
const readPins=()=>{try{const v=JSON.parse(localStorage.getItem(PIN_KEY)||'[]');return Array.isArray(v)?v.filter(k=>typeof k==='string'):[];}catch{return[];}};
// root(#content)에 그린다. pages = 기능 화면 목록(feature-pages.js FEATURE_PAGES — 홈 바로 시작과 같은 것). → 멈추는 함수
export function renderContentBoard(root,{names={},fresh=BOARD_NEW,navigate=()=>{},toast=()=>{},api=null,pages=[],isCurrent=()=>true,win=globalThis.window}={}){
 if(!root)return()=>{};
 let doc=null,roulette=null,board=null,q='',stopped=false,timer=0,busy=new Set(),startMap=new Map(),lastHtml='';
 const alive=()=>!stopped&&root.isConnected&&isCurrent();
 const live=()=>board?.features?.board?.onAir===true;
 function paint(){
  if(!alive())return;
  // 방송 중이면 지금 시작할 수 있는 것(collectStarts), 아니면 켜 둔 게임의 시작 단추 자리만(흐리게) — 홈 "바로 시작"과 같은 함수
  let starts=[];
  try{starts=!board?[]:live()?collectStarts(pages,board):idleCatalog(pages,board).map(s=>({...s,page:String(s.id).split(':')[0]}));}catch{starts=[];}
  startMap=new Map(live()?starts.map(s=>[s.id,s]):[]);
  const html=boardHtml(cardModel({names,doc,roulette,board,starts,live:live(),pinned:readPins(),fresh,q}),{q});
  if(root.querySelector('[data-armed]'))return;   // 묻는 중(한 번 더 누르면 시작)이면 다시 그리지 않는다
  if(html===lastHtml)return;
  const focus=root.ownerDocument?.activeElement,fq=focus?.matches?.('[data-cb-q]'),pos=fq?focus.selectionStart:0;
  root.innerHTML=html;lastHtml=html;root.classList.add('cb-page');
  if(fq){const box=root.querySelector('[data-cb-q]');box.focus();try{box.setSelectionRange(pos,pos);}catch{}}
 }
 async function loadSettings(){
  const [d,r]=await Promise.all([api?api('settings').catch(()=>null):null,api&&Object.hasOwn(names,'roulette')?api('modules/roulette').catch(()=>null):null]);
  if(d)doc=d;if(r)roulette=r;
 }
 async function tick(){
  clearTimeout(timer);if(!alive())return;
  if(api&&!root.ownerDocument?.hidden){try{board=await api('board');}catch{}}
  paint();
  if(alive())timer=setTimeout(tick,3000);
 }
 // 켜기·끄기: 그 화면의 스위치와 같은 길(설정 묶음 enabled — 신청곡 화면 setEnabled 와 같은 모양 · 룰렛은 모듈 설정 enabled)
 async function toggle(key,button){
  const def=CONTENT_CARDS.find(c=>c.key===key);if(!def||busy.has(key)||!api)return;
  const was=isOn(def,{doc,roulette}),on=!was,label=String(names[key]||key);
  busy.add(key);button.disabled=true;button.setAttribute('aria-checked',String(on));
  try{
   if(def.module){const r=await api('modules/'+def.module);await api('modules/'+def.module,{config:{...plain(r?.config),enabled:on},revision:r?.revision});}
   else{const s=await api('settings');await api('settings',{changes:{[def.group]:{...plain(s?.settings?.[def.group]),enabled:on}},revision:s.revision,groupRevisions:s.groupRevisions});}
   toast(`${label}${josa(label,'을','를')} ${on?'켰어요.':'껐어요.'}`);
  }catch(err){toast(err?.message||'저장하지 못했어요.');}
  busy.delete(key);await loadSettings();lastHtml='';paint();
 }
 const disarm=b=>{if(!b?.dataset.armed)return;clearTimeout(b._t);b._stopCountdown?.();delete b._stopCountdown;delete b.dataset.armed;b.textContent=b.dataset.label;b.classList.remove('cb-confirm');};
 const clearStart=()=>{for(const b of root.querySelectorAll('[data-armed]'))disarm(b);};
 const onClick=async e=>{
  const b=e.target.closest?.('button');
  if(b&&root.contains(b)){
   if(b.disabled)return;const d=b.dataset;
   if('cbClear' in d){clearStart();q='';paint();root.querySelector('[data-cb-q]')?.focus();return;}
   if(d.cbSwitch){void toggle(d.cbSwitch,b);return;}
   if(d.cbStart){
    const item=startMap.get(d.cbStart);if(!item)return;
    if(!d.armed){clearStart();d.armed='1';d.label=b.textContent;b.textContent=item.ask;b.classList.add('cb-confirm');
     const expire=()=>{disarm(b);paint();};
     if(item.id==='games:chosung')b._stopCountdown=startCountdown(b,expire);
     else b._t=setTimeout(expire,4000);
     return;
    }
    disarm(b);b.disabled=true;
    try{const text=await item.run({api,toast,navigate,escape:esc,num:won,refresh:()=>void tick(),page:item.page});if(text)toast(text);}catch(err){toast(err?.message||'시작하지 못했어요.');}
    if(b.isConnected)b.disabled=false;void tick();return;
   }
   if(d.cbPage){void navigate(d.cbPage);return;}
   return;
  }
  // 카드 빈 곳 = [설정](그 화면 열기)
  const card=e.target.closest?.('[data-cb-card]');
  if(card&&root.contains(card))void navigate(card.dataset.cbCard);
 };
 const onInput=e=>{if(!e.target.matches?.('[data-cb-q]'))return;clearStart();q=e.target.value;paint();};
 root.addEventListener('click',onClick);root.addEventListener('input',onInput);
 const onStore=e=>{if(e.key===PIN_KEY||e.key===null){lastHtml='';paint();}};
 const onSaved=()=>{void loadSettings().then(()=>{lastHtml='';paint();});};
 win?.addEventListener?.('storage',onStore);win?.addEventListener?.('jun-settings-saved',onSaved);
 void loadSettings().then(tick);
 return()=>{stopped=true;clearTimeout(timer);root.removeEventListener('click',onClick);root.removeEventListener('input',onInput);win?.removeEventListener?.('storage',onStore);win?.removeEventListener?.('jun-settings-saved',onSaved);root.classList.remove('cb-page');};
}

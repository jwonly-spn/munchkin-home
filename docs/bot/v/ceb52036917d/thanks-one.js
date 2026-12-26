// 후원 카드 한 번에(2026-12-12 대격변 묶음 3 — 봇 프로그램만): 후원 카드 하나에서 감사 인사 채팅 · 박제 칸 고르기 · 특별 감사 효과음을 한 번에.
//  홈 오른쪽 "후원 감사" 카드(home-side.js)와 방송 상황판 무대의 후원 카드(board-stage-ui.js)가 같이 쓴다.
//  [감사 인사 보내기](Alt+Enter — keymap 'bot.thanks') 한 번 =
//   ① 고른 감사 문구를 봇 이름으로 채팅에 올리고 감사함 표시(thanks-ui.js sendThanks — 후원 감사 목록의 [봇으로 보내기]와 같은 길)
//   ② 고른 특별 감사 효과음을 한 번(POST /api/bot/sounds/thanks — DJ 가 넣어 둔 스푼 음향 + 기본 소리 두 개 가운데)
//   ③ 고른 박제 칸에 넣기(최초 박제판이 이 후원자에게 "어느 칸?"을 묻는 중일 때만 — cards/act firstboard s0~s2, 5초 되돌리기 undo-band.js)
//  채팅이 못 나가면 ②③도 하지 않는다. 문구는 그 후원 줄의 f/thanks/suggest(후원 감사 설정의 감사 문구). 고른 효과음은 이 PC 에 기억한다(청취자 정보 아님).
import {sendThanks} from './thanks-ui.js';
import {cardActLater,UNDO_TEXT} from './undo-band.js';
import {askSubject} from './board-scenes.js';
import {onPhone} from './where-saved.js';

export const ONE_TEXT=Object.freeze({send:'감사 인사 보내기',line:'보낼 인사',other:'다른 문구',loading:'문구를 불러오고 있어요',none:'설정에 감사 문구가 없어요',slot:'박제 칸',sound:'효과음',soundNone:'없이',sent:'감사 인사를 보냈어요.'});
const SOUND_KEY='jun-thank-sound';
// 자동 후원 감사(2026-12-12 사용성 점검 5번 — 자동 감사를 켜 둔 DJ 가 큰 [감사 인사 보내기]를 눌러 같은 감사가 두 번 나갔음):
//  봇이 후원마다 감사 채팅을 저절로 보내는지 = 엔진 thankRows(settings,'gift')(greeting-rules.mjs)와 같은 줄 — 후원 감사 화면(thankSettings.gift)에
//  칸이 있으면 그 칸, 없으면 예전 칸(autoSettings.gift) — 가운데 켜져 있고 글이 있으며 사람·구독 단계를 가리지 않는 줄이 하나라도 있으면 켜짐.
//  켜짐이면 카드에 "봇이 자동으로 감사했어요" + 주 단추 [확인했어요](감사함 표시만) + 작은 [한 번 더 인사](채팅) ·
//  꺼짐(또는 못 읽음)이면 주 단추 [감사 인사 보내기] + 작은 [보내지 않고 넘기기].
export const AUTO_TEXT=Object.freeze({note:'봇이 자동으로 감사했어요',ok:'확인했어요',again:'한 번 더 인사',skip:'보내지 않고 넘기기'});
export function autoThanksOn(settings){
 if(!settings||typeof settings!=='object')return null;
 const thank=settings.thankSettings&&typeof settings.thankSettings==='object'?settings.thankSettings:{};
 const rows=Object.hasOwn(thank,'gift')?thank.gift:settings.autoSettings?.gift;
 return(Array.isArray(rows)?rows:[]).some(r=>r&&r.enabled!==false&&!r.tag&&!r.planLevel&&String(r.text||'').trim());
}
// 설정은 30초에 한 번만 다시 읽는다(홈은 3초마다 다시 그림) — 못 읽으면 null(꺼짐처럼 [감사 인사 보내기])
const AUTO_MAX_AGE=30000;let autoCache={at:0,value:null,wait:null};
export function autoThanksNow({api,now=Date.now(),onChange}={}){
 if(api&&!autoCache.wait&&now-autoCache.at>AUTO_MAX_AGE){
  autoCache.wait=Promise.resolve().then(()=>api('settings')).then(r=>autoThanksOn(r?.settings||null),()=>null).then(v=>{const changed=v!==autoCache.value;autoCache={at:Date.now(),value:v,wait:null};if(changed)try{onChange?.(v);}catch{}});
 }
 return autoCache.value;
}
export const __resetAutoThanks=()=>{autoCache={at:0,value:null,wait:null};};

// 고르는 줄. o = {lines:[문구], i:지금 문구, loading, slots:[{label}], slot:고른 칸 번호(-1 없음), sounds:[{id,name}], sound:고른 효과음 id('' 없이), uid:select id 붙임}
export function oneHtml(escape,o={}){
 const lines=Array.isArray(o.lines)?o.lines:[],line=lines.length?lines[((Number(o.i)||0)%lines.length+lines.length)%lines.length]:'';
 const slots=Array.isArray(o.slots)?o.slots:[],sounds=Array.isArray(o.sounds)?o.sounds:[],slot=Number.isInteger(o.slot)?o.slot:-1,id='to-sound-'+(o.uid||'a');
 return `<div class="to-row"><span class="to-k">${ONE_TEXT.line}</span><p class="to-line"${line?'':' data-empty'}>${line?escape(line):o.loading?ONE_TEXT.loading:ONE_TEXT.none}</p>${lines.length>1?`<button type="button" class="to-text" data-one-other>${ONE_TEXT.other}</button>`:''}</div>`
  +(slots.length?`<div class="to-row" role="group" aria-label="${ONE_TEXT.slot}"><span class="to-k">${ONE_TEXT.slot}</span><span class="to-chips">${slots.map((s,i)=>`<button type="button" class="to-chip" data-one-slot="${i}" aria-pressed="${slot===i}">${escape(s.label)}</button>`).join('')}</span></div>`:'')
  +(sounds.length?`<div class="to-row"><label class="to-k" for="${id}">${ONE_TEXT.sound}</label><select id="${id}" class="to-select" data-one-sound><option value="">${ONE_TEXT.soundNone}</option>${sounds.map(x=>`<option value="${escape(x.id)}"${x.id===o.sound?' selected':''}>${escape(x.name)}</option>`).join('')}</select></div>`:'');
}
// 이 후원자에게 최초 박제판이 "어느 칸?"을 묻는 중이면 그 칸들(board-cards.mjs 와 같은 앞 3칸). ask = 상황판 자료의 features.firstboard.ask
export function askSlots(ask,row){return ask&&row&&String(ask.nickname||'')===String(row.nickname||'')&&Array.isArray(ask.slots)?ask.slots.slice(0,3):[];}

// 카드 하나의 상태와 할 일. ctx = {api,toast,escape,refresh,uid,render} → {paint(box,row,ask), handle(button) → 받았는가, change(event), send(key)}
//  render(o) = 고르는 줄 HTML(없으면 oneHtml — 홈 카드 · 상황판 무대는 자기 모양 oneHtml 을 넘긴다). 단추는 data-one-*·data-stage-* 둘 다 받는다.
export function thanksOne(ctx={}){
 const escape=ctx.escape||(v=>String(v??'')),toast=t=>{try{ctx.toast?.(t);}catch{}};
 const st={key:'',lines:[],i:0,loading:false,slot:-1,sounds:null,sound:(()=>{try{return localStorage.getItem(SOUND_KEY)||'';}catch{return '';}})(),box:null,row:null,ask:null,dead:false};
 const again=()=>{if(!st.dead&&st.box?.isConnected!==false)paint(st.box,st.row,st.ask);};
 function paint(box,row,ask){
  st.box=box;st.row=row;st.ask=ask;if(!box||!row)return;
  if(st.key!==row.key){
   st.key=row.key;st.lines=[];st.i=0;st.slot=-1;st.loading=true;const k=row.key;
   Promise.resolve().then(()=>ctx.api('f/thanks/suggest?key='+encodeURIComponent(k))).then(r=>{if(st.key===k)st.lines=Array.isArray(r?.lines)?r.lines.filter(x=>typeof x==='string'&&x.trim()):[];},()=>{}).finally(()=>{if(st.key===k){st.loading=false;again();}});
  }
  // 먼치킨 모바일(휴대폰 방송)은 효과음을 틀 PC 가 없다 — 효과음 고르기 칸을 그리지 않고, 기억해 둔 PC 소리도 보내지 않는다(2026-12-12 지원 님 "어차피 못쓰는데 왜 있지 싶은건 전부 없애")
  if(st.sounds===null&&onPhone()){st.sounds=[];st.sound='';}
  if(st.sounds===null){st.sounds=[];Promise.resolve().then(()=>ctx.api('sounds/thanks')).then(r=>{st.sounds=Array.isArray(r?.rows)?r.rows.slice(0,40):[];if(!st.sounds.some(x=>x.id===st.sound))st.sound='';again();},()=>{});}
  const slots=askSlots(ask,row);if(st.slot>=slots.length)st.slot=-1;
  const o={lines:st.lines,i:st.i,loading:st.loading,slots,slot:st.slot,sounds:st.sounds,sound:st.sound,uid:ctx.uid};
  const html=ctx.render?ctx.render(o):oneHtml(escape,o);
  if(box._h!==html){box.innerHTML=html;box._h=html;}
 }
 function handle(b){
  const d=b?.dataset||{};
  if(d.oneOther!==undefined||d.stageOther!==undefined){st.i++;again();return true;}
  const pick=d.oneSlot??d.stageSlot;
  if(pick!==undefined){const i=Number(pick);st.slot=st.slot===i?-1:i;again();return true;}
  return false;
 }
 function change(e){
  const t=e?.target;if(!t?.matches?.('[data-one-sound],[data-stage-sound]'))return false;
  st.sound=String(t.value||'');try{localStorage.setItem(SOUND_KEY,st.sound);}catch{}if(st.box)st.box._h='';return true;
 }
 async function send(key){
  const api=ctx.api,lines=st.key===key?st.lines:[],line=lines.length?lines[st.i%lines.length]:'',slot=st.key===key?st.slot:-1,sound=st.sound;
  // 박제 칸: 누를 때 묻던 후원(ask)을 같이 보내 5초 사이 다른 후원자로 바뀌면 넣지 않는다(엔진이 견줌 — board-cards.mjs cardSubject)
  const subject=askSubject(st.ask);
  if(line)toast(await sendThanks({text:line,key,api}));else{await api('f/thanks/check',{key});toast(ONE_TEXT.none+'. 감사함으로만 표시했어요.');}
  if(sound)void Promise.resolve().then(()=>api('sounds/thanks',{id:sound})).then(r=>{if(r?.ok!==true)toast('효과음을 틀지 못했어요. 봇이 방송에서 일할 때만 틀 수 있어요.');},err=>toast(err.message));
  if(slot>=0)void cardActLater(api,{key:'firstboard',act:'s'+slot,name:'최초 박제판',subject}).then(r=>{toast(r===null?UNDO_TEXT.undone:r?.done||'칸에 넣었어요.');ctx.refresh?.();},err=>toast(err.message));
 }
 return{paint,handle,change,send,destroy(){st.dead=true;}};
}

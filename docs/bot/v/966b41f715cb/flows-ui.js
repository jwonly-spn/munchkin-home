import {displayPhrase,storedPhrase} from './phrase-example.js';
// 저장 전 초안과 시험만 화면에서 관리하고 판정은 방송과 같은 경로를 쓴다.
import {recipes,fromLine,actionDefaults,actions,starts} from './flow-recipes.js';
import {stepFields,startFields,fields,variableGuide} from './flow-fields.js';
import {switchHtml,dockSwitch,ensureFeatureStyle} from './board-kit.js';
import {holdToConfirm} from './calm-ui.js';
import {headTip} from './games-ui.js';
import {enterKey} from './calm-ui.js';
import {dragText,onPhone} from './where-saved.js';

const CSS_ID='fl-css',AUDIO_FILE_MAX=2*1024*1024,ACTIONS_MAX=60,RULES_MAX=50,LISTENER='청취자A';
const esc0=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const won=n=>Number(n||0).toLocaleString('ko-KR');
export const WHEN_BLOCKS=Object.freeze([
 {type:'sticker',label:'스티커 후원이 오면'},
 {type:'gift',label:'스푼 후원이 오면'},
 {type:'message',label:'채팅을 받으면'},
 {type:'join',label:'청취자가 들어오면'},
 {type:'follow',label:'처음 팔로우하면'},
 ...Object.entries(starts).map(([type,label])=>({type,label})),
]);
export const DO_BLOCKS=Object.freeze([
 {type:'chat',label:'채팅 보내기'},
 {type:'sound',label:'효과음 틀기'},
 {type:'roulette',label:'룰렛권 주기'},
 {type:'lotto',label:'복권 주기'},
 {type:'board',label:'내 화면에 알림'},
 ...Object.entries(actions).map(([type,label])=>({type,label})),
]);
// 먼치킨 모바일(휴대폰 방송 — html[data-web])엔 효과음을 틀 PC 스피커도, "내 화면에 알림"이 뜨는 방송 상황판(휴대폰에선 없는 화면)도 없다 → 그 두 블록은 그리지 않는다(2026-12-12 지원 님 "어차피 못쓰는데 왜 있지 싶은건 전부 없애")
export const PHONE_HIDDEN_BLOCKS=Object.freeze(['sound','board',...Object.keys(actions)]);
export const doBlocks=(phone=onPhone())=>phone?DO_BLOCKS.filter(b=>!PHONE_HIDDEN_BLOCKS.includes(b.type)):DO_BLOCKS;
const blockLabel=(type)=>[...WHEN_BLOCKS,...DO_BLOCKS].find(b=>b.type===type)?.label||type;
const CHAT_DEFAULT={timer:'오늘도 함께해 주세요!',manual:'잠시 뒤 시작할게요!',like:'{nickname}님, 좋아요 고마워요!',message:'{nickname}님 반가워요!',sticker:'{nickname}님 {sticker} 고마워요!',gift:'{nickname}님 {count}스푼 고마워요!',join:'{nickname}님 어서 오세요!',follow:'{nickname}님 팔로우 고마워요!'};
// 원래 설정 화면(방송 관리 창의 페이지 열쇠)과 메뉴 자리
const WHERE={sticker:['sticker','콘텐츠 › 스티커 › 보상'],sound:['sound','인사·소리 › 효과음·TTS'],entry:['entry','인사·소리 › 입장 설정'],thanks:['thanks','인사·소리 › 감사인사']};

function style(){
 if(typeof document==='undefined')return;ensureFeatureStyle();
 if(document.getElementById(CSS_ID))return;
 const l=document.createElement('link');l.id=CSS_ID;l.rel='stylesheet';
 try{l.href=new URL('./flows.css',import.meta.url).href;}catch{l.href='/bot/v/966b41f715cb/flows.css';}
 document.head.append(l);
}
// 틀 글자 채우기(시험용 — 엔진 fillTemplate 의 흔한 자리만. 모르는 자리는 그대로 둔다)
export function fillPreview(text,values){return String(text??'').replace(/\{([^{}\s]+)\}/g,(m,k)=>Object.hasOwn(values,k)?String(values[k]):m);}
// 카드에 보이는 글(2026-12-12 사용성 점검 17번 — `{nickname}님 어서 오세요!`·`MP_짜잔 (금관악기).mp3` 처럼 코드 글자·파일 이름이 그대로 보였음)
//  글 = 지어낸 청취자 "청취자A"로 채운 미리 보기 · 소리 = 파일 이름에서 MP_·확장자 빼고 "짜잔(금관악기)"처럼
export const showText=text=>fillPreview(text,{nickname:LISTENER,user:LISTENER,유저:LISTENER});
export function soundName(fileName){
 const base=String(fileName??'').trim().replace(/^.*[\\/]/,'').replace(/\.(mp3|wav|ogg|m4a|aac|flac|webm|opus)$/i,'').replace(/^MP_/i,'').replace(/_/g,' ').replace(/\s+\(/g,'(').replace(/\s+/g,' ').trim();
 return base;
}
// 시험 한 번: 카드 → 화면에 보일 줄들(채팅 말풍선·효과음·지급·알림). 방송에는 아무것도 보내지 않는다.
export function previewRule(rule){
 const w=rule?.when||{},count=w.type==='sticker'?(w.price||0):w.type==='gift'?(w.minSpoons||0):'';
 const values={nickname:LISTENER,user:LISTENER,유저:LISTENER,count,amount:count,sticker:w.title||(w.type==='sticker'?'스티커':''),stickers:'1'};
 const trigger=w.type==='message'?LISTENER+'  '+w.text:w.type==='sticker'?`${LISTENER}님이 ${values.sticker} 스티커(${won(w.price)}스푼)를 보냈어요`:w.type==='gift'?`${LISTENER}님이 ${won(w.minSpoons)}스푼을 후원했어요`:w.type==='join'?`${LISTENER}님이 들어왔어요`:w.type==='follow'?`${LISTENER}님이 팔로우했어요`:'조건 블록을 먼저 붙여 주세요';
 const lines=(rule?.do||[]).map((a,i)=>{
  if(a.type==='chat')return{kind:'chat',i,text:fillPreview(a.text,values)};
  if(a.type==='board')return{kind:'board',i,text:fillPreview(a.text,values)};
  if(a.type==='sound')return{kind:'sound',i,text:a.audioData?`효과음 ${soundName(a.fileName)}`.trim():'효과음 파일이 아직 없어요',audio:Boolean(a.audioData)};
  if(a.type==='lotto')return{kind:'reward',i,text:`${LISTENER}님 복권 ${won(a.amount)}장`};
  if(a.type==='roulette')return{kind:'reward',i,text:`${LISTENER}님 룰렛권 ${won(a.amount)}장`};
  return{kind:'other',i,text:blockLabel(a.type)};
 });
 return{trigger,lines};
}
// 화면 글(끌기 안내는 휴대폰이면 "눌러서"만 — 사용성 점검 28번)
export const FLOW_TEXT=Object.freeze({
 boxHint:()=>dragText('블록을 카드로 끌어 놓거나, 눌러서 고른 카드에 붙여요.','블록을 눌러서 고른 카드에 붙여요.'),
 empty:()=>dragText('아직 새 카드가 없어요. [새 카드]를 누르거나 블록을 여기로 끌어 오세요.','아직 새 카드가 없어요. [새 카드]를 눌러 시작해요.'),
 whenDrop:()=>dragText('조건 블록을 끌어 놓거나 눌러 붙여요','조건 블록을 눌러 붙여요'),
 doDrop:()=>dragText('동작 블록을 끌어 놓거나 눌러 붙여요','동작 블록을 눌러 붙여요'),
});
const newId=()=>'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
export function newAction(type,whenType){
 if(actions[type])return {type,...actionDefaults[type]};
 if(type==='chat')return{type:'chat',text:CHAT_DEFAULT[whenType]||'{nickname}님 고마워요!'};
 if(type==='board')return{type:'board',text:'{nickname}님 '+(whenType==='join'?'들어옴':whenType==='follow'?'팔로우':'후원')};
 if(type==='sound')return{type:'sound',audioData:'',volume:80,fileName:''};
 if(type==='roulette')return{type:'roulette',amount:1,rouletteId:'basic'};
 return{type:'lotto',amount:1};
}
export function newWhen(type){return type==='timer'?{type,interval:300}:type==='message'?{type,text:'안녕'}:type==='sticker'?{type,code:'',price:0,title:''}:type==='gift'?{type,minSpoons:100}:{type};}
// 저장 전 화면 쪽 확인(엔진도 다시 검사한다) → 오류 글 | ''
export function draftProblem(rules){
 for(const [i,r]of rules.entries()){
  const n=`${i+1}번째 카드`;
  if(!r.when)return `${n}: 조건 블록을 붙여 주세요.`;
  if(r.when.type==='message'&&r.when.match!=='all'&&!r.when.text.trim())return n+' 채팅 조건을 적어 주세요.';
  if(r.when.type==='sticker'&&!r.when.code)return `${n}: 스티커를 골라 주세요.`;
  if(!r.do.length)return `${n}: 동작 블록을 하나 이상 붙여 주세요.`;
  for(const a of r.do){if(a.type==='sound'&&!a.audioData&&!a.url)return `${n}: 효과음 파일을 넣어 주세요.`;if((a.type==='chat'||a.type==='board')&&!String(a.text||'').trim())return `${n}: ${blockLabel(a.type)} 글을 적어 주세요.`;}
 }
 return '';
}

// ── 방송 상황판의 기다리는 일 알림(board-ui.js boardNotice 약속): 자동화 카드의 "내 화면에 알림" ──
export function boardNotice(data){
 const notes=Array.isArray(data?.notes)?data.notes:[];
 return notes.length?notes.slice(-3).map(n=>({text:`🔔 ${String(n.text||'')}`,page:'flows',action:'보기'})):null;
}

// 이미 쓰고 있는 설정 → 읽기 카드 모양 [{key,when,acts:[글],where:[page,자리],off}]
export function existingCards(ex,{phone=onPhone()}={}){
 const out=[];if(!ex)return out;
 const st=ex.sticker||{};
 for(const r of (st.rules||[])){
  const acts=[];if(r.bankPct)acts.push(`통장 +${r.bankPct}%`);if(r.roulette)acts.push(`룰렛권 ${won(r.roulette)}장`);if(r.lotto)acts.push(`복권 ${won(r.lotto)}장`);
  if(r.direct)acts.push(`${r.direct.target==='funding'?'펀딩':'마실'} ${r.direct.pct}%`);if(r.coupon)acts.push(`쿠폰 ${r.coupon}%`);
  if(!acts.length)continue;
  out.push({key:'st:'+r.code,when:`스티커 ${r.title||r.code} (${won(r.price)}스푼)`,acts,where:WHERE.sticker,off:st.enabled===false||r.on===false,kind:'스티커 보상'});
 }
 // 후원 효과음(휴대폰은 소리를 틀 곳이 없어 효과음 화면도 없다 — 그 카드는 빼고)
 if(!phone)for(const [i,r]of (ex.stickerSound||[]).entries())out.push({key:'ss:'+i,when:`${won(r.spoonAmount)}스푼${['gte','min','above'].includes(r.matchMode)?' 이상':''} 후원`,acts:[`효과음 틀기${soundName(r.fileName)?' · '+soundName(r.fileName):''}`],where:WHERE.sound,off:r.enabled===false,kind:'후원 효과음'});
 for(const [i,r]of (ex.repeat||[]).entries()){const m=Math.round((r.delay||0)/60);out.push({key:'rp:'+i,when:m>=1?`${won(m)}분마다`:`${won(r.delay)}초마다`,acts:[`채팅 · ${showText(r.text)||'(빈 글)'}`],where:WHERE.entry,off:r.enabled===false,kind:'반복 문구'});}
 if(ex.joinCount)out.push({key:'jn',when:'청취자가 들어오면',acts:[...(ex.join||[]).slice(0,3).map(r=>`채팅 · ${showText(r.text)||'(빈 글)'}${r.hasSound&&!phone?' + 효과음':''}`),...(ex.joinCount>3?[`외 ${ex.joinCount-3}줄`]:[])],where:WHERE.entry,off:(ex.join||[]).every(r=>!r.enabled),kind:'입장 인사'});
 if(ex.followCount||ex.followReward){
  const fr=ex.followReward,acts=(ex.follow||[]).slice(0,3).map(r=>`채팅 · ${showText(r.text)||'(빈 글)'}`);
  if(fr)acts.push(fr.kind==='lotto'?`복권 ${won(fr.amount)}장`:fr.kind==='roulette'?`룰렛권 ${won(fr.amount)}장`:fr.kind==='points'?`포인트 ${won(fr.amount)}`:fr.text||'보상');
  out.push({key:'fw',when:'처음 팔로우하면',acts,where:WHERE.thanks,off:false,kind:'팔로우 감사'});
 }
 return out;
}

export async function render({root,api,escape=esc0,head,toast=()=>{},isCurrent=()=>true,navigate=()=>{},changed,saved,onPreview}){
 style();
 let data=null,draft=null,dirty=false,busy=false,sel=null,trying=new Set(),stickers=null,roulettes=null,player=null;
 const trials=new Map(),library=recipes().filter(r=>!onPhone()||!r.do.some(a=>['board','sound','voice','hook'].includes(a.type)));
 let serial=0,prompt='',more=false,dragging=null,trialTimer,clipboard;
 const alive=()=>isCurrent();
 root.innerHTML=(head?head('자동화'):'<h1>자동화</h1>')+'<div class="fl" id="fl-box"><p class="fl-empty">불러오는 중이에요.</p></div>';
 headTip(root,'"이럴 때 → 이렇게"를 한 화면에서 봐요. 이미 쓰고 있는 인사·스티커 보상도 여기 카드로 보이고, 고치기는 원래 화면에서 해요.');
 const box=root.querySelector('#fl-box');
 const mark=()=>{if(onPreview)queueMicrotask(showPreview);if(!dirty){dirty=true;changed?.();}paintSave();};
 const clear=()=>{if(dirty){dirty=false;saved?.();}};
 const say=t=>{const s=box.querySelector('[data-live]');if(s)s.textContent=t;};
 const ruleOf=id=>draft?.rules.find(r=>r.id===id)||null;
 function showPreview(){
  if(!onPreview||!alive())return;
  const rule=ruleOf(sel);
  onPreview(rule?previewRule(rule):null);
 }

 async function load(){
  let next;try{next=await api('f/flows/state');}catch(e){if(alive()&&!data)box.innerHTML=`<p class="fl-empty">${escape(e.message)}</p>`;else toast(e.message);return;}
  if(!alive())return;data=next;
  if(!dirty)draft=structuredClone(data.settings);
  if(!sel||!ruleOf(sel))sel=draft.rules[0]?.id||null;
  paint();
 }
 const saveValue=value=>api('settings',{group:'flowSettings',value,groupRevisions:{flowSettings:data.groupRevision}});
 async function save(){
  const bad=draftProblem(draft.rules);if(bad){toast(bad);return;}
  busy=true;paintSave();
  try{await saveValue(draft);clear();toast('자동화를 저장했어요.');await load();}
  catch(e){toast(e.message);}finally{busy=false;if(alive())paintSave();}
 }
 // 켜고 끄기는 바로 저장: 저장된 값에 그 칸만 바꿔 보낸다(고치던 칸은 그대로 둔다)
 async function quick(mut,ok){
  const value=structuredClone(data.settings);mut(value);if(draft)mut(draft);
  try{await saveValue(value);toast(ok);const keep=dirty?structuredClone(draft):null;await load();if(keep){draft=keep;paint();}}catch(e){toast(e.message);await load();}
 }

 // ── 그리기 ──
 function paint(){
  showPreview();
  if(!data)return;
  const ex=existingCards(data.existing),on=draft.enabled!==false;
  const blocks=(list,cls)=>list.map(b=>`<button type="button" class="fl-block ${cls}" draggable="true" data-block="${b.type}" data-kind="${cls}" aria-describedby="fl-box-hint"><i aria-hidden="true"></i>${escape(b.label)}</button>`).join('');
  box.innerHTML=`<p class="fl-sr" aria-live="polite" data-live></p>
  <section class="fl-builder">
   <div class="fl-sec"><h2>말로 만들기</h2><p>인터넷 없이 이 PC에서 초안을 만들어요.</p></div>
   <div class="fl-prompt"><input data-prompt aria-label="자동화 한 줄 설명" maxlength="300" placeholder="10스푼 이상 후원하면 이름 불러 주고 효과음" value="${escape(prompt)}"><button class="fl-btn primary" data-act="draft">초안 만들기</button></div>
   <div class="fl-sec"><h2>자주 쓰는 틀</h2><button class="fl-btn ghost" data-act="more">${more?'접기':'전체 '+library.length+'개 보기'}</button></div>
   <div class="fl-library">${library.slice(0,more?library.length:4).map((r,i)=>'<button data-recipe="'+i+'" title="한 번 눌러 초안 가져오기"><span>'+escape(r.title)+'</span><small>'+escape(blockLabel(r.when.type))+'　＋</small></button>').join('')}</div>
  </section>
  <div class="fl-main">
   <aside class="fl-box" aria-label="블록 상자">
    <div><h2>이럴 때</h2><div class="fl-blocks">${blocks(WHEN_BLOCKS,'when')}</div></div>
    <div><h2>이렇게</h2><div class="fl-blocks">${blocks(doBlocks(),'do')}</div></div>
    <p class="fl-box-hint" id="fl-box-hint">${escape(FLOW_TEXT.boxHint())}</p>
    ${variableGuide}
   </aside>
   <div class="fl-list">
    <div class="fl-sec"><h2>새로 만든 카드</h2><button class="fl-btn" data-act="goto" data-page="diagnosis">실행 기록</button><p>${draft.rules.length?`${draft.rules.length}개`:''}</p></div>
    ${draft.rules.length?draft.rules.map(r=>ruleHtml(r)).join(''):`<p class="fl-empty" data-drop-new>${escape(FLOW_TEXT.empty())}</p>`}
    ${draft.rules.length<RULES_MAX?'<button type="button" class="fl-btn fl-new" data-act="new">+ 새 카드</button>':''}
    <div class="fl-sec"><h2>이미 쓰고 있는 자동화</h2><p>원래 화면의 설정을 그대로 보여 줘요.</p></div>
    ${ex.length?ex.map(c=>existingHtml(c)).join(''):'<p class="fl-empty">아직 켜 둔 인사·보상 설정이 없어요.</p>'}
   </div>
  </div>
  <div class="fl-save" data-save hidden><span>조건과 단계를 확인하고 저장해 주세요.</span><button type="button" class="fl-btn ghost" data-act="undo">되돌리기</button><button type="button" class="fl-btn primary" data-act="save">저장</button></div>`;
  for(const id of trying){const r=ruleOf(id);if(r)void simulate(r);}
  // 머리줄 스위치(자동화 전체)
  const sw=document.createElement('span');sw.innerHTML=switchHtml('자동화',on,{attrs:'data-act="all"'});dockSwitch(root,sw.firstElementChild);
  root.querySelector('[data-act="all"]')?.addEventListener('click',()=>quick(v=>{v.enabled=!(v.enabled!==false);},on?'자동화를 껐어요. 새 카드가 쉬어요.':'자동화를 켰어요.'));
  for(const b of box.querySelectorAll('[data-hold="del"]'))holdToConfirm(b,()=>removeRule(b.dataset.id),{onShort:()=>toast('꾹 누르고 있으면 지워져요.')});
  paintSave();
 }
 function paintSave(){const s=box.querySelector('[data-save]');if(!s)return;s.hidden=!dirty;const b=s.querySelector('[data-act="save"]');if(b)b.disabled=busy;for(const run of box.querySelectorAll('[data-act=run]'))run.disabled=dirty||busy||ruleOf(run.closest('[data-rule]').dataset.rule)?.on===false;}
 function existingHtml(c){
  return `<article class="fl-card${c.off?' off':''}" aria-label="${escape(c.kind)}">
   <div class="fl-flow"><div class="fl-slot"><span class="fl-slot-k">이럴 때</span><span class="fl-chip when"><span>${escape(c.when)}</span></span></div>
   <span class="fl-arrow" aria-hidden="true">→</span>
   <div class="fl-slot"><span class="fl-slot-k">이렇게</span><div class="fl-row">${c.acts.map(a=>`<span class="fl-chip"><span>${escape(a)}</span></span>`).join('')}</div></div></div>
   <div class="fl-where"><span>${escape(c.kind)} · ${escape(c.where[1])}${c.off?' <span class="fl-tag">꺼짐</span>':''}</span><button type="button" class="fl-btn ghost" data-act="goto" data-page="${escape(c.where[0])}">그 화면에서 고치기</button></div>
  </article>`;
 }
 function whenHtml(r,w=r.when,i=0){
  if(!w)return '<div class="fl-drop">'+escape(FLOW_TEXT.whenDrop())+'</div>';
  let body='';
  if(w.type==='sticker'){
   body=stickers?'<select data-f="sticker" data-n="'+i+'" aria-label="스티커 고르기"><option value="">스티커 고르기</option>'+stickers.map(c=>'<optgroup label="'+escape(c.title)+'">'+c.stickers.map(s=>'<option value="'+escape(s.code)+'" '+(s.code===w.code?'selected':'')+'>'+escape(s.label)+' · '+won(s.price)+'스푼</option>').join('')+'</optgroup>').join('')+'</select>':'<button class="fl-btn" data-act="stickers">'+escape(w.title||'스티커 고르기')+'</button>';
  }
  return '<div class="fl-piece when"><div class="fl-piece-h"><i></i><b>'+escape(blockLabel(w.type))+'</b>'+(i?'<button class="fl-btn ghost" data-act="removeStart" data-i="'+i+'">빼기</button>':'')+'</div>'+body+startFields(w,i,escape)+'</div>';
 }
 function actHtml(r,a,i){
  let body='';
  if(a.type==='chat')body=`<textarea maxlength="300" data-f="text" data-i="${i}" aria-label="보낼 채팅">${escape(displayPhrase(a.text))}</textarea>`;
  else if(a.type==='board')body=`<input type="text" maxlength="100" value="${escape(displayPhrase(a.text))}" data-f="text" data-i="${i}" aria-label="내 화면 알림 글"><p class="fl-help">방송 상황판에만 보여요. 채팅으로는 나가지 않아요.</p>`;
  else if(a.type==='sound')body=`<div class="fl-inline"><label class="fl-btn">${a.audioData?'다른 파일':'파일 고르기'}<input type="file" accept="audio/*" data-f="file" data-i="${i}" class="fl-sr"></label><span>${escape(a.fileName||(a.audioData?'효과음':'2MB까지'))}</span>${a.audioData?`<button type="button" class="fl-btn ghost" data-act="listen" data-i="${i}">듣기</button>`:''}<label class="fl-inline">음량 <input type="number" min="0" max="100" step="5" value="${a.volume??80}" data-f="volume" data-i="${i}" aria-label="음량"></label></div>`;
  else if(a.type==='roulette')body=`<div class="fl-inline">${roulettes&&roulettes.length>1?`<select data-f="rouletteId" data-i="${i}" aria-label="룰렛 고르기" style="width:auto">${roulettes.map(x=>`<option value="${escape(x.id)}"${(a.rouletteId||'basic')===x.id?' selected':''}>${escape(x.name||x.id)}</option>`).join('')}</select>`:''}<input type="number" min="1" max="100" step="1" value="${a.amount}" data-f="amount" data-i="${i}" aria-label="룰렛권 수">장 <span class="fl-help">돌리기는 청취자가 직접 해요.</span></div>`;
  else if(a.type==='lotto')body=`<div class="fl-inline"><input type="number" min="1" max="100" step="1" value="${a.amount}" data-f="amount" data-i="${i}" aria-label="복권 수">장</div>`;
  if(a.type==='sound'&&!a.audioData)body+=fields(escape,a,'data-step="'+i+'"')('url','또는 공개 음원 주소 (HTTPS, 2MB까지)');
  if(actions[a.type])body=stepFields(a,i,escape,data.live);
  const rewarded=(a.type==='lotto'||a.type==='roulette')&&r.when?.type==='sticker'&&(data.existing?.sticker?.rules||[]).some(s=>s.code===r.when.code&&s.on!==false&&(s.bankPct||s.roulette||s.lotto||s.direct||s.coupon));
  return `<div class="fl-piece"><div class="fl-piece-h"><span class="fl-grab" tabindex="0" draggable="true" title="끌어서 이동 · Ctrl+C 복사 · Ctrl+V 뒤에 붙이기" aria-label="${i+1}단계 이동 및 복사" data-move="${i}">⠿ ${i+1}</span><b>${escape(blockLabel(a.type))}</b><button class="fl-btn ghost" data-act="single" data-i="${i}">시험</button><button class="fl-btn ghost" data-act="copy" data-i="${i}">복사</button>${i>0?`<button type="button" class="fl-btn ghost" data-act="up" data-i="${i}" aria-label="위로">위로</button>`:''}<button type="button" class="fl-btn ghost" data-act="drop" data-i="${i}">빼기</button></div>${body}${["wait","otherwise","end","memo"].includes(a.type)?"":'<details><summary>시작 지연'+(a.delayMs?" "+a.delayMs+"ms":"")+'</summary>'+fields(escape,a,'data-step="'+i+'"')("delayMs","기다릴 시간 (ms)","number")+"</details>"}${rewarded?'<p class="fl-help">이 스티커는 스티커 보상이 이미 있어 이 지급은 건너뛰어요. 보상은 스티커 화면에서 고쳐요.</p>':''}</div>`;
 }
 function tryHtml(r){
  const sample=trials.get(r.id)||{},ws=[r.when,...(r.also||[])].filter(Boolean);
  const w=ws[sample.start||0]||ws[0]||{};
  const f=fields(escape,{nickname:LISTENER,tag:w.tag||'test',chat:w.text,count:w.goal||w.minSpoons||w.price||1,quantity:w.quantity||1,visits:w.visit==='regular'?2:1,combo:w.combo||1,gifts:1,...sample},'data-sim');
  return '<div class="fl-try" aria-label="시험 결과"><div class="fl-sec"><h2>가짜 채팅 시험</h2><button class="fl-btn" data-act="simulate">다시 시험</button></div>'+
   '<p class="fl-help">채팅·소리·지급·외부 요청 없이 확인해요. 저장값도 시험 안에서만 바뀌어요.</p>'+
   (ws.length>1?f('start','시작 조건',Object.fromEntries(ws.map((x,i)=>[i,blockLabel(x.type)]))):'')+
   '<div class="fl-sim-fields">'+f('nickname','이름')+f('chat','가짜 채팅').replace('data-sim','data-sim data-test-chat')+f('count','후원 스푼','number')+'</div>'+
   '<details><summary>가짜 청취자 · 누적값 · 응답 수정</summary><div class="fl-sim-fields">'+f('tag','고유닉')+f('visits','입장 횟수','number')+f('quantity','선물 수량','number')+f('combo','콤보','number')+f('total','누적 스푼','number')+f('gifts','후원 횟수','number')+f('manager','매니저','checkbox')+f('dj','DJ','checkbox')+f('fan','팬','checkbox')+'</div>'+f('variable','임시 변수 (JSON)','textarea','{}')+f('storage','PC 저장값 (JSON)','textarea','{}')+f('response','가짜 외부 응답 (JSON)','textarea','{}')+'</details>'+
   '<b data-verdict aria-live="polite">시험 중…</b><div data-sample></div></div>';
 }
 async function simulate(r,only){
  const card=box.querySelector('[data-rule="'+CSS.escape(r.id)+'"]'),panel=card?.querySelector('.fl-try');
  if(!panel)return;
  const verdict=panel.querySelector('[data-verdict]'),lines=panel.querySelector('[data-sample]'),seq=++serial;
  panel.dataset.seq=seq;
  const run=onPreview&&card.querySelector('[data-act=run]');
  if(run){delete panel.dataset.reviewed;run.textContent='실행 전 시험';}
  const sample={};
  for(const el of panel.querySelectorAll('[data-sim]')){
   if(el.value===''&&el.dataset.key!=='chat')continue;
   sample[el.dataset.key]=el.type==='checkbox'?el.checked:el.type==='number'?el.valueAsNumber:el.value;
  }
  trials.set(r.id,{...sample});
  lines.hidden=true;
  try{
   for(const k of ['variable','storage','response'])if(sample[k])sample[k]=JSON.parse(sample[k]);
   const {steps}=await api('f/flows/try',{rule:r,sample,only,enabled:draft.enabled});
   if(String(seq)!==panel.dataset.seq)return;
   verdict.textContent=steps[0].result;
   if(run&&only==null&&!dirty){
    panel.dataset.reviewed='true';run.textContent='실제 실행';
   }
   lines.innerHTML=steps.slice(1).map(s=>'<div class="fl-bubble"><small>'+escape(s.title)+'　'+s.ms+'ms</small>'+escape(s.result)+(s.before!=null?'<small>'+escape(s.before)+' → '+escape(s.after)+'</small>':'')+'</div>').join('');
   lines.hidden=steps.length<2;
  }catch(e){if(String(seq)===panel.dataset.seq)verdict.textContent=e instanceof SyntaxError?'시험값을 JSON 형식으로 적어 주세요.':e.message;}
 }
 function inputValue(t,obj){
  if(t.hasAttribute('data-phrase'))obj[t.dataset.key]=storedPhrase(t.value,obj[t.dataset.key]);
  else if(t.type==='checkbox'&&!t.checked||!t.value&&t.type!=='textarea'&&t.type!=='text')delete obj[t.dataset.key];
  else obj[t.dataset.key]=t.type==='checkbox'?t.checked:t.type==='number'?t.valueAsNumber:t.value;
 }
 function displaySteps(r){
  let depth=0;
  return r.do.map((a,i)=>{
   if(['end','otherwise'].includes(a.type))depth=Math.max(0,depth-1);
   const html=actHtml(r,a,i).replace('class="fl-piece"','class="fl-piece fl-level-'+Math.min(depth,3)+'" data-pos="'+i+'"');
   if(['loop','branch','otherwise'].includes(a.type))depth++;
   const label=({branch:'참일 때',otherwise:'거짓일 때',loop:'반복할 내용'})[a.type];
   if(!label||!['otherwise','end'].includes(r.do[i+1]?.type))return html;
   const options=doBlocks().filter(b=>!['otherwise','end'].includes(b.type)).map(b=>'<option value="'+b.type+'">'+escape(b.label)+'</option>').join('');
   return html+'<select data-f="insert" data-i="'+(i+1)+'" aria-label="'+label+' 동작 추가"><option value="">＋ '+label+' 동작 추가</option>'+options+'</select>';
  }).join('');
 }
 function ruleHtml(r){
  const isSel=r.id===sel,off=r.on===false;
  return `<article class="fl-card${isSel?' is-sel':''}${off?' off':''}" data-rule="${escape(r.id)}" tabindex="-1" aria-label="${escape(r.title||'새 카드')}${isSel?' (고른 카드)':''}">
   <div class="fl-row"><input type="text" class="fl-title" maxlength="40" placeholder="카드 이름(안 적어도 돼요)" value="${escape(r.title||'')}" data-f="title" aria-label="카드 이름">
    ${switchHtml('카드',!off,{attrs:`data-act="onoff"`})}
    <button type="button" class="fl-btn" data-act="try" aria-pressed="${trying.has(r.id)}">전체 시험</button>${[r.when,...(r.also||[])].some(w=>w?.type==="manual")?'<button class="fl-btn" data-act="run" '+(dirty||off?"disabled":"")+'>'+(onPreview?'실행 전 시험':'직접 실행')+'</button>':""}</div>
   <div class="fl-flow">
    <div class="fl-slot"><span class="fl-slot-k">이럴 때</span>${whenHtml(r)}${(r.also||[]).map((w,i)=>whenHtml(r,w,i+1)).join("")}${r.when?'<select data-f="also" aria-label="시작 조건 추가"><option value="">＋ 시작 조건 추가</option>'+WHEN_BLOCKS.filter(b=>![r.when,...(r.also||[])].some(w=>w.type===b.type)).map(b=>'<option value="'+b.type+'">'+escape(b.label)+'</option>').join("")+"</select>":""}</div>
    <span class="fl-arrow" aria-hidden="true">→</span>
    <div class="fl-slot"><span class="fl-slot-k">이렇게</span>${displaySteps(r)}${r.do.length<ACTIONS_MAX?`<div class="fl-drop">${r.do.length?'동작을 더 붙일 수 있어요':escape(FLOW_TEXT.doDrop())}</div>`:''}</div>
   </div>
   ${trying.has(r.id)?tryHtml(r):''}
   <div class="fl-where"><label class="fl-inline">같은 청취자에게 <input type="number" min="0" max="86400" step="10" value="${r.cooldownSec||0}" data-f="cooldownSec" aria-label="쉬는 시간(초)">초에 한 번 <span class="fl-help">0이면 늘 해요</span></label>
    <button type="button" class="fl-btn danger" data-hold="del" data-id="${escape(r.id)}">카드 지우기</button></div>
  </article>`;
 }

 // ── 고치기 ──
 function addRule(withBlock,source){
  if(draft.rules.length>=RULES_MAX){toast(`카드는 ${RULES_MAX}개까지 만들 수 있어요.`);return null;}
  const r={id:newId(),on:true,when:null,do:[],...structuredClone(source||{})};draft.rules.unshift(r);more=false;sel=r.id;mark();
  if(withBlock)attach(r,withBlock.type,withBlock.kind);else{paint();focusRule(r.id);}
  return r;
 }
 function attach(r,type,kind,index=r.do.length){
  if(kind==='when'){
   if(r.also?.some(w=>w.type===type)){toast('이미 추가한 시작 조건이에요.');return;}
   const was=r.when?.type;r.when=newWhen(type);trials.delete(r.id);
   // 채팅 기본 글이 이전 조건의 기본 글 그대로면 새 조건에 맞게
   for(const a of r.do)if(a.type==='chat'&&a.text===(CHAT_DEFAULT[was]||''))a.text=CHAT_DEFAULT[type];
   if(type==='sticker'&&!stickers)loadStickers();
  }else{
   const steps=[newAction(type,r.when?.type)];
   if(type==='branch')steps.push({type:'otherwise'});
   if(type==='branch'||type==='loop')steps.push({type:'end'});
   if(r.do.length+steps.length>ACTIONS_MAX){toast(`동작은 ${ACTIONS_MAX}개까지 붙일 수 있어요.`);return;}
   r.do.splice(index,0,...steps);
   if(type==='roulette'&&!roulettes)loadRoulettes();
  }
  sel=r.id;mark();paint();focusRule(r.id);say(`${blockLabel(type)} 블록을 붙였어요.`);
 }
 function focusRule(id){const el=box.querySelector(`[data-rule="${CSS.escape(id)}"]`);el?.focus({preventScroll:false});}
 function removeRule(id){
  const i=draft.rules.findIndex(r=>r.id===id);if(i<0)return;draft.rules.splice(i,1);trying.delete(id);
  if(sel===id)sel=draft.rules[Math.max(0,i-1)]?.id||null;mark();paint();toast('카드를 뺐어요. [저장]을 누르면 지워지고, [되돌리기]로 돌릴 수 있어요.');
 }
 function pickBlock(btn){
  const type=btn.dataset.block,kind=btn.dataset.kind;
  const r=ruleOf(sel);
  if(r)attach(r,type,kind);else addRule({type,kind});
 }
 async function loadStickers(){
  try{const d=await api('f/sticker/book');stickers=(d?.catalog?.categories||[]).map(c=>({title:c.title,stickers:c.stickers.filter(s=>s.state==='selling')})).filter(c=>c.stickers.length);if(!stickers.length){stickers=null;toast('스티커 목록을 아직 받지 못했어요. 잠시 뒤 다시 눌러 주세요.');}}
  catch(e){stickers=null;toast(e.message);}
  if(alive())paint();
 }
 function loadRoulettes(){api('rewards/options').then(d=>{roulettes=Array.isArray(d?.roulettes)&&d.roulettes.length?d.roulettes:null;if(alive())paint();}).catch(()=>{});}
 function listen(a){
  if(!a?.audioData)return;
  try{player?.pause();}catch{}
  try{player=new Audio(a.audioData);player.volume=Math.max(0,Math.min(1,(a.volume??80)/100));player.play().catch(()=>toast('소리를 틀지 못했어요.'));}catch{toast('소리를 틀지 못했어요.');}
 }

 // ── 누르기·고치기(한 곳에서 받는다) ──
 function reveal(r){box.querySelector('[data-rule="'+CSS.escape(r.id)+'"] .fl-try')?.scrollIntoView({block:'center'});}
 function copySteps(r,i){
  let end=i,depth=0;
  for(let j=i;j<r.do.length;j++){
   if(['branch','loop'].includes(r.do[j].type))depth++;
   else if(r.do[j].type==='end')depth--;
   if(depth<=0){end=j;break;}
  }
  return structuredClone(r.do.slice(i,end+1));
 }
 function pasteSteps(r,i,items){
  if(r.do.length+items.length>ACTIONS_MAX){toast('단계 수를 확인해 주세요.');return;}
  r.do.splice(i,0,...structuredClone(items));sel=r.id;mark();paint();
  box.querySelector('[data-rule="'+CSS.escape(r.id)+'"] [data-move="'+i+'"]')?.focus();
 }
 box.addEventListener('keydown',e=>{
  if(e.target.matches('[data-prompt]')&&enterKey(e)){e.preventDefault();box.querySelector('[data-act="draft"]').click();return;}
  if(!e.target.matches('[data-move]')||!(e.ctrlKey||e.metaKey)||e.altKey||e.isComposing)return;
  const r=ruleOf(e.target.closest('[data-rule]').dataset.rule),i=Number(e.target.dataset.move);
  if(e.code==='KeyC'){e.preventDefault();clipboard=copySteps(r,i);toast('단계를 복사했어요. 붙일 곳의 번호에서 Ctrl+V를 누르세요.');}
  if(e.code==='KeyV'&&clipboard){e.preventDefault();pasteSteps(r,i+1,clipboard);}
 });
 box.addEventListener('click',e=>{
  const t=e.target.closest('button');const card=e.target.closest('[data-rule]');
  if(card&&card.dataset.rule!==sel&&!t){sel=card.dataset.rule;showPreview();for(const c of box.querySelectorAll('[data-rule]'))c.classList.toggle('is-sel',c.dataset.rule===sel);}
  if(!t)return;
  if(t.hasAttribute('data-recipe')){addRule(null,library[t.dataset.recipe]);return;}
  if(t.dataset.block){pickBlock(t);return;}
  const r=card?ruleOf(card.dataset.rule):null,i=Number(t.dataset.i);
  if(card&&card.dataset.rule!==sel){sel=card.dataset.rule;showPreview();}
  switch(t.dataset.act){
   case 'new':addRule();break;
   case 'draft':try{addRule(null,fromLine(prompt));}catch(err){toast(err.message);}break;
   case 'more':more=!more;paint();break;
   case 'copy':{const items=copySteps(r,i);pasteSteps(r,i+items.length,items);break;}
   case 'removeStart':r.also.splice(i-1,1);trials.delete(r.id);mark();paint();break;
   case 'single':if(!trying.has(r.id)){trying.add(r.id);paint();}clearTimeout(trialTimer);void simulate(r,i);reveal(r);break;
   case 'simulate':void simulate(r);break;
   case 'run':{
    if(dirty)break;
    const card=box.querySelector('[data-rule="'+CSS.escape(r.id)+'"]'),panel=card?.querySelector('.fl-try');
    if(onPreview&&panel?.dataset.reviewed!=='true'){
     if(!panel){trying.add(r.id);paint();}else void simulate(r);
     reveal(r);break;
    }
    const run=card?.querySelector('[data-act=run]');
    if(onPreview&&run){delete panel.dataset.reviewed;run.disabled=true;run.textContent='실행 중…';}
    api('f/flows/run',{id:r.id}).then(done=>toast(done?.skipped?'하지 않았어요. '+done.reason:'실행 기록에서 결과를 확인해 주세요.')).catch(err=>toast(err.message)).finally(()=>{
     if(onPreview&&run?.isConnected){run.disabled=dirty;run.textContent='실행 전 시험';}
    });
    break;
   }
   case 'save':save();break;
   case 'undo':draft=structuredClone(data.settings);trying.clear();clear();if(!ruleOf(sel))sel=draft.rules[0]?.id||null;paint();toast('저장한 상태로 되돌렸어요.');break;
   case 'goto':navigate(t.dataset.page);break; // 저장 안 한 변경이 있으면 방송 관리 창이 묻는다(ctx.changed)
   case 'stickers':loadStickers();break;
   case 'try':if(!r)return;if(trying.has(r.id))trying.delete(r.id);else trying.add(r.id);paint();reveal(r);break;
   case 'listen':if(r)listen(r.do[i]);break;
   case 'drop':if(!r)return;r.do.splice(i,1);mark();paint();focusRule(r.id);break;
   case 'up':if(!r||i<1)return;[r.do[i-1],r.do[i]]=[r.do[i],r.do[i-1]];mark();paint();break;
   case 'onoff':if(!r)return;{const id=r.id,next=r.on===false;
    if(!data.settings.rules.some(x=>x.id===id)){r.on=next;mark();paint();break;} // 아직 저장 안 한 카드는 저장 때 같이
    quick(v=>{const x=v.rules.find(y=>y.id===id);if(x)x.on=next;},next?'카드를 켰어요.':'카드를 껐어요.');}break;
  }
 });
 box.addEventListener('input',e=>{
  const t=e.target,id=t.closest('[data-rule]')?.dataset.rule,selected=ruleOf(id);
  if(t.matches('[data-prompt]')){prompt=t.value;return;}
  if(t.matches('[data-sim]')){
   clearTimeout(trialTimer);
   const panel=onPreview&&t.closest('.fl-try');
   if(panel){
    panel.dataset.seq=++serial;delete panel.dataset.reviewed;
    const run=t.closest('[data-rule]')?.querySelector('[data-act=run]');
    if(run)run.textContent='실행 전 시험';
   }
   if(t.dataset.key==='start'){trials.set(id,{start:Number(t.value)});paint();reveal(selected);return;}
   trialTimer=setTimeout(()=>simulate(selected),160);return;
  }
  if(t.dataset.key&&selected){
   const entry=t.hasAttribute('data-step')?selected.do[t.dataset.step]:[selected.when,...(selected.also||[])][t.dataset.start];
   inputValue(t,entry);mark();
   if(t.dataset.key==='match')paint();
   else if(trying.has(id)){clearTimeout(trialTimer);trialTimer=setTimeout(()=>simulate(selected),180);}
   return;
  }
  const f=e.target.dataset?.f;const card=e.target.closest('[data-rule]');if(!f||!card)return;
  const r=ruleOf(card.dataset.rule);if(!r)return;const i=Number(e.target.dataset.i),v=e.target.value;
  const int=(x,min,max)=>{const n=Math.trunc(Number(x));return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;};
  if(f==='title')r.title=v;
  else if(f==='cooldownSec')r.cooldownSec=int(v,0,86400);
  else if(f==='match'&&r.when)r.when.text=v;
  else if(f==='minSpoons'&&r.when)r.when.minSpoons=int(v,1,100000000);
  else if(f==='text'&&r.do[i])r.do[i].text=storedPhrase(v,r.do[i].text);
  else if(f==='amount'&&r.do[i])r.do[i].amount=int(v,1,100);
  else if(f==='volume'&&r.do[i])r.do[i].volume=int(v,0,100);
  else return;
  mark();
  if(trying.has(r.id)){clearTimeout(trialTimer);trialTimer=setTimeout(()=>simulate(r),180);}
 });
 box.addEventListener('change',e=>{
  const f=e.target.dataset?.f;const card=e.target.closest('[data-rule]');if(!f||!card)return;
  const r=ruleOf(card.dataset.rule);if(!r)return;const i=Number(e.target.dataset.i);
  if(f==='insert'&&e.target.value){attach(r,e.target.value,'do',i);return;}
  if(f==='also'&&e.target.value){(r.also??=[]).push(newWhen(e.target.value));mark();paint();if(e.target.value==='sticker'&&!stickers)loadStickers();return;}
  if(f==='sticker'&&r.when){
   const s=(stickers||[]).flatMap(c=>c.stickers).find(x=>x.code===e.target.value);if(!s)return;
   Object.assign([r.when,...(r.also||[])][e.target.dataset.n],{code:s.code,price:s.price,title:s.label});mark();paint();
  }else if(f==='rouletteId'&&r.do[i]){r.do[i].rouletteId=e.target.value;mark();}
  else if(f==='file'&&r.do[i]){
   const file=e.target.files?.[0];if(!file)return;
   if(file.size>AUDIO_FILE_MAX){toast('효과음 파일은 2MB까지 넣을 수 있어요.');return;}
   const rd=new FileReader();rd.onload=()=>{const url=String(rd.result||'');if(!/^data:audio\//i.test(url)){toast('소리 파일을 골라 주세요.');return;}Object.assign(r.do[i],{audioData:url,fileName:file.name.slice(0,300)});mark();if(alive())paint();};
   rd.onerror=()=>toast('파일을 읽지 못했어요.');rd.readAsDataURL(file);
  }
 });
 // 키보드: 블록 버튼은 기본 Enter/Space = click. 카드 안에서 Delete 같은 위험한 키는 쓰지 않는다.
 // 끌기(HTML5 — 라이브러리 없이): 블록 → 카드(그 카드에 붙임) · 빈 칸(새 카드)
 box.addEventListener('dragstart',e=>{
  const handle=e.target.closest('[data-move]'),b=e.target.closest('[data-block]');
  if(handle)dragging={id:handle.closest('[data-rule]').dataset.rule,i:Number(handle.dataset.move)};
  else if(b)dragging={type:b.dataset.block,kind:b.dataset.kind};
  else return;
  e.dataTransfer.setData('text/x-flow','block');e.dataTransfer.effectAllowed=handle?'move':'copy';
 });
 function clearDrag(){
  for(const el of box.querySelectorAll('.is-over,.fl-before,.fl-after'))el.classList.remove('is-over','fl-before','fl-after');
 }
 function position(e){
  if(!dragging)return;
  const card=e.target.closest('[data-rule],[data-drop-new]'),pos=e.target.closest('[data-pos]');
  if(!card||dragging.id&&dragging.id!==card.dataset.rule)return;
  const rect=pos?.getBoundingClientRect(),after=rect&&e.clientY>rect.y+rect.height/2;
  const r=ruleOf(card.dataset.rule);
  return {card,r,pos,after,index:pos?Number(pos.dataset.pos)+Number(after):r?.do.length};
 }
 box.addEventListener('dragover',e=>{
  const target=position(e);clearDrag();if(!target)return;
  e.preventDefault();e.dataTransfer.dropEffect=dragging.id?'move':'copy';
  target.card.classList.add('is-over');
  if(dragging.kind!=='when')target.pos?.classList.add(target.after?'fl-after':'fl-before');
 });
 box.addEventListener('drop',e=>{
  const target=position(e),d=dragging;dragging=null;clearDrag();if(!target)return;
  e.preventDefault();const {r,index}=target;
  if(d.id){
   const [item]=r.do.splice(d.i,1);
   r.do.splice(index> d.i?index-1:index,0,item);sel=r.id;mark();paint();
  }else if(r)attach(r,d.type,d.kind,index);else addRule(d);
 });
 box.addEventListener('dragend',()=>{dragging=null;clearDrag();});

 await load();
 return()=>{clearTimeout(trialTimer);try{player?.pause();}catch{}};
}

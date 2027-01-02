// 음성 명령 화면(2026-12-12 대격변 묶음 8 — 본체 desktop/voice-command.cjs).
// ① installVoice: 봇 프로그램 본 창에서 한 번 — 실험실(labs.js 'voiceCommand')을 켜면 본체에 알리고 단축키(keymap 'bot.voiceCommand', 처음 Ctrl+Alt+C)를 받는다.
//    키를 받으면 본체에 'press'(전역 키는 꾹 누르면 되풀이로 여러 번 온다 — 본체가 "누르는 동안"으로 본다) · 먼치킨 창이 앞에 있을 때 키를 떼면 'release'.
//    실험실을 끄면 키도 놓는다(다른 프로그램의 Ctrl+Alt+C 를 괜히 빼앗지 않게).
// ② voiceCardHtml/wireVoiceCard: 바로 버튼 판 맨 위 "음성 명령" 칸 — 준비 파일 받기 · [누르고 말하기](누르는 동안) · 방송 마이크 잠깐 끄기 · 이렇게 말해요.
// 들은 말·소리는 이 화면에 오지 않는다(띠 창에만 잠깐 보인다 · 저장 안 함). 웹봇에는 없다(studioWindow.voice 가 없는 곳은 칸에 안내만).
import {labOn,onLabsChange} from './labs.js';
import {onKeyAction,keyOf,keyLabel,onKeysChange} from './keymap.js';
import {voiceList} from './voice-words.js';

export const VOICE_PREF='jun-voice';
export const VOICE_TEXT=Object.freeze({
 title:'음성 명령',tag:'실험실',
 offDesc:'단추를 누르는 동안 "다음 곡", "퀴즈 시작"처럼 말하면 바로 버튼이 움직여요. 실험실에서 켜요.',
 openLabs:'실험실 열기',
 getDesc:'처음 한 번 준비 파일(약 80MB)을 받아요. 목소리는 이 PC 안에서만 알아들어요. 인터넷으로 보내지 않고 저장하지도 않아요.',
 get:'준비 파일 받기',getting:(p)=>`받는 중… ${p}%`,
 talk:'누르고 말하기',talkOn:'듣는 중…',
 hint:k=>k?`${k} 를 꾹 누르는 동안 들어요. 한 번 톡 누르면 말이 끝날 때 저절로 멈춰요.`:'단축키를 안 쓰게 해 두었어요. 단축키 설정에서 정할 수 있어요.',
 micHold:'듣는 동안 방송 마이크 잠깐 끄기',
 micHoldNote:'MUMU Studio로 방송할 때 내 말이 청취자에게 들리지 않게 해요. 휴대폰이나 다른 프로그램으로 방송하면 목소리가 방송에 나갈 수 있어요.',
 words:'이렇게 말해요',wordsNote:'끝내기처럼 되돌리기 어려운 일은 5초 기다려요. 그사이 "취소"라고 말하거나 [되돌리기]를 누르면 하지 않아요.',
 noApp:'음성 명령은 먼치킨 BOT에서만 쓸 수 있어요.',
 bad:'준비 파일이 맞지 않아요. 다시 받아 주세요.'
});
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sw=()=>globalThis.window?.studioWindow;
export const voiceAvailable=()=>typeof sw()?.voice==='function';
export function readVoicePref(){try{const v=JSON.parse(globalThis.localStorage?.getItem(VOICE_PREF)||'{}');return{micHold:v?.micHold!==false};}catch{return{micHold:true};}}
export function saveVoicePref(p){try{const next={...readVoicePref(),...p};if(next.micHold)globalThis.localStorage?.removeItem(VOICE_PREF);else globalThis.localStorage?.setItem(VOICE_PREF,JSON.stringify({micHold:false}));}catch{}}
const dark=()=>{try{return globalThis.localStorage?.getItem('jun-theme')==='1';}catch{return false;}};

let state={on:false,phase:'idle',micHold:true,model:{have:false},downloading:null};
const watchers=new Set();
const tell=()=>{for(const fn of[...watchers]){try{fn(state);}catch{}}};
export const voiceState=()=>state;
export const onVoiceState=fn=>{watchers.add(fn);return()=>watchers.delete(fn);};
async function config(){
 if(!voiceAvailable())return state;
 try{state=await sw().voice('config',{on:labOn('voiceCommand'),micHold:readVoicePref().micHold,dark:dark()});tell();}catch{}
 return state;
}
// 본체에 하나 부르기(화면 단추용) → 새 상태
export async function voiceCall(action){
 if(!voiceAvailable())return state;
 try{const s=await sw().voice(action);if(action==='download')return s;state=s;tell();}catch{}
 return state;
}

// ── ① 키·실험실(본 창에서 한 번) ──
let installed=false;
export function installVoice(){
 if(installed||!voiceAvailable())return;installed=true;
 sw().onVoice?.(s=>{state=s;tell();});
 let offKey=null;
 const sync=()=>{
  const on=labOn('voiceCommand');
  void config();
  if(on&&!offKey){
   // 전역 키(type 'global')·앱 안 키 모두 'press' — 꾹 누르면 되풀이로 여러 번 온다(앱 안 키는 hold:true 라 되풀이도 받는다)
   offKey=onKeyAction('bot.voiceCommand',()=>{void sw().voice('press');});
  }else if(!on&&offKey){offKey();offKey=null;}
 };
 onLabsChange(sync);
 globalThis.addEventListener?.('storage',e=>{if(e.key==='jun-theme'||e.key===VOICE_PREF)void config();});
 // 먼치킨 창이 앞에 있을 때 키를 떼면 바로 끝(누르는 동안만). 단축키의 글자 키나 Ctrl·Alt 를 떼면.
 globalThis.document?.addEventListener?.('keyup',e=>{
  if(state.phase!=='listening'&&state.phase!=='preparing')return;
  const k=keyOf('bot.voiceCommand');if(!k)return;
  const main=k.split('+').pop(),code=String(e.code||'');
  if(code==='Key'+main||code==='Digit'+main||e.key===main||e.key==='Control'||e.key==='Alt'||e.key==='Shift')void sw().voice('release');
 },true);
 sync();
}

// ── ② 바로 버튼 판 칸 ──
export function voiceCardHtml(s=state,{available=voiceAvailable(),lab=labOn('voiceCommand')}={}){
 const head=`<div class="qv-head"><b>${VOICE_TEXT.title}</b><span class="qv-tag">${VOICE_TEXT.tag}</span></div>`;
 if(!available)return `<section class="qv panel" data-voice-card>${head}<p class="muted">${VOICE_TEXT.noApp}</p></section>`;
 if(!lab)return `<section class="qv panel" data-voice-card>${head}<p class="qv-desc">${VOICE_TEXT.offDesc}</p><button type="button" class="ghost small" data-voice-labs>${VOICE_TEXT.openLabs}</button></section>`;
 if(!s.model?.have){
  const d=s.downloading,pct=d&&d.total?Math.min(100,Math.floor(d.got/d.total*100)):0;
  return `<section class="qv panel" data-voice-card>${head}<p class="qv-desc">${s.model?.bad?VOICE_TEXT.bad+' ':''}${VOICE_TEXT.getDesc}</p>`
   +`<button type="button" class="primary" data-voice-get${d?' disabled':''}>${d?VOICE_TEXT.getting(pct):VOICE_TEXT.get}</button>`
   +(d?`<div class="qv-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>`:'')+`</section>`;
 }
 const k=keyOf('bot.voiceCommand'),live=s.phase==='listening'||s.phase==='preparing';
 const list=voiceList().map(w=>`<li><b>${esc(w.label)}</b><span>${w.say.map(x=>`“${esc(x)}”`).join(' · ')}</span></li>`).join('');
 return `<section class="qv panel" data-voice-card>${head}`
  +`<div class="qv-row"><button type="button" class="qv-talk" data-voice-talk aria-pressed="${live}"><span class="qv-dot" aria-hidden="true"></span>${live?VOICE_TEXT.talkOn:VOICE_TEXT.talk}</button>`
  +`<p class="qv-hint">${esc(VOICE_TEXT.hint(k?keyLabel(k):''))}</p></div>`
  +`<div class="qv-row qv-sub"><label class="qv-check" title="${esc(VOICE_TEXT.micHoldNote)}"><input type="checkbox" data-voice-mic${s.micHold!==false?' checked':''}> ${VOICE_TEXT.micHold}</label></div>`
  +`<details class="qv-words"><summary>${VOICE_TEXT.words}</summary><ul>${list}</ul><p class="muted qv-note">${VOICE_TEXT.wordsNote}</p><p class="muted qv-note">${VOICE_TEXT.micHoldNote}</p></details></section>`;
}
// 칸 붙이기 — box 안을 상태가 바뀔 때마다 다시 그린다(열어 둔 "이렇게 말해요"는 그대로). → 그만 듣기
export function wireVoiceCard(box,{toast=()=>{}}={}){
 if(!box)return()=>{};
 let last='',wordsOpen=false;
 const paint=()=>{
  wordsOpen=Boolean(box.querySelector('.qv-words')?.open);
  const html=voiceCardHtml(state);if(html===last)return;last=html;box.innerHTML=html;
  if(wordsOpen)box.querySelector('.qv-words')?.setAttribute('open','');
 };
 const offState=onVoiceState(paint),offLabs=onLabsChange(()=>{void config().then(paint);}),offKeys=onKeysChange(()=>{last='';paint();});
 box.addEventListener('click',async e=>{
  const b=e.target?.closest?.('button');if(!b||!box.contains(b))return;
  if(b.dataset.voiceLabs!==undefined){void import('./labs-ui.js').then(m=>m.openLabs({toast})).catch(()=>{});return;}
  if(b.dataset.voiceGet!==undefined){b.disabled=true;const r=await voiceCall('download');if(r?.error)toast(r.error);else if(r?.ok)toast('준비 파일을 받았어요. 이제 말로 바로 버튼을 움직일 수 있어요.');await voiceCall('state');return;}
 });
 // 누르는 동안 듣기(마우스·터치) — 손을 떼거나 단추 밖으로 나가면 끝
 let holding=false;
 const down=e=>{const b=e.target?.closest?.('[data-voice-talk]');if(!b||e.button>0)return;e.preventDefault();holding=true;try{b.setPointerCapture?.(e.pointerId);}catch{}void sw()?.voice('down');};
 const up=()=>{if(!holding)return;holding=false;void sw()?.voice('up');};
 box.addEventListener('pointerdown',down);box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up);
 // 키보드로: 단추에 초점을 두고 Space 를 누르는 동안(Enter 는 한글 조합과 겹쳐 쓰지 않아요)
 box.addEventListener('keydown',e=>{if(!e.target?.closest?.('[data-voice-talk]')||e.key!==' ')return;e.preventDefault();if(e.repeat||holding)return;holding=true;void sw()?.voice('down');});
 box.addEventListener('keyup',e=>{if(!e.target?.closest?.('[data-voice-talk]')||e.key!==' ')return;e.preventDefault();up();});
 box.addEventListener('change',e=>{if(e.target?.dataset?.voiceMic===undefined)return;saveVoicePref({micHold:e.target.checked});void config();toast(e.target.checked?'듣는 동안 방송 마이크를 잠깐 꺼요.':'듣는 동안에도 방송 마이크를 그대로 둬요.');});
 void voiceCall('state').then(paint);paint();
 return()=>{offState();offLabs();offKeys();up();};
}

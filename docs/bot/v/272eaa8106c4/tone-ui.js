// 봇 말투 화면(방송 관리 → 설정 → 봇 말투, 2026-11-14 사용자가 고른 기능 "봇이 채팅에 쓰는 모든 글을 DJ가 고치고, 말투를 고를 수 있게").
// 엔진: /api/bot/f/tone (src/bot/features/tone.mjs · 규칙 src/bot/tone.mjs). 봇이 채팅을 보내기 직전 한 곳에서 모든 봇 글에 걸린다.
// 칸 셋: ① 말투 고르기(기본·귀엽게·담백하게·반말 — 처음엔 기본) + 미리 보기(실제 봇 글 모양, 지어낸 닉네임) ② 낱말 바꾸기(바꿀 낱말 → 새 낱말)
//  ③ 내가 쓴 봇 글 한곳에서 보기(입장·감사·지정 인사·단축 명령어 답·애청지수·기타·펀딩·방송 분위기·상황판·구독자 혜택 문구 — [고치러 가기]로 그 화면을 연다).
// ①②는 [저장]을 눌러야 저장된다(저장 전에도 미리 보기는 바로 바뀐다). 저장은 공용 설정 저장(api('settings', {group:'toneSettings'})).
// render(ctx) ctx = {root,api,escape,head,toast,isCurrent,navigate,changed?,saved?}
import {ensureFeatureStyle} from './board-kit.js';
import {tipHtml,wireCalm} from './calm-ui.js';
import {headTip} from './games-ui.js';

const STYLE_ID='tn-style',WORDS_MAX=50,WORD_LEN=40,PREVIEW_MS=300;
const CSS=`
.tn{display:grid;gap:14px;max-width:1040px;font-size:15px;word-break:keep-all;overflow-wrap:break-word}
.tn [hidden]{display:none!important}
.tn-card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:18px 20px;min-width:0}
.tn h2{margin:0 0 4px;font-size:19px;font-weight:800;color:var(--ink);display:flex;align-items:center;gap:8px}
.tn-sub{color:var(--muted);margin:2px 0 12px;font-size:14px}
.tn-tones{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
@media (max-width:760px){.tn-tones{grid-template-columns:repeat(2,minmax(0,1fr))}}
.tn .tn-tone{display:grid;gap:4px;text-align:left;padding:12px 14px;border-radius:12px;border:2px solid var(--line);background:var(--surface);color:var(--ink);cursor:pointer;min-height:64px}
.tn .tn-tone b{font-size:16px}
.tn .tn-tone small{color:var(--muted);font-size:13px;font-weight:500}
.tn .tn-tone[aria-pressed=true]{border-color:var(--accent);background:var(--blue-soft,var(--soft))}
.tn-samples{display:grid;gap:10px;margin-top:14px}
.tn-sample{display:grid;grid-template-columns:120px minmax(0,1fr) minmax(0,1fr);gap:10px;align-items:start;padding:10px 0;border-top:1px solid var(--line)}
.tn-sample:first-child{border-top:0}
@media (max-width:760px){.tn-sample{grid-template-columns:minmax(0,1fr)}}
.tn-sample h4{margin:0;font-size:14px;color:var(--muted);font-weight:700}
.tn-bubble{white-space:pre-wrap;padding:10px 12px;border-radius:12px;background:var(--soft);color:var(--ink);font-size:14px;line-height:1.5;min-width:0}
.tn-bubble.after{background:var(--blue-soft,var(--soft));border:1px solid var(--accent)}
.tn-bubble.same{opacity:.6}
.tn-cap{font-size:12px;color:var(--muted);font-weight:700;margin-bottom:4px}
.tn-words{display:grid;gap:8px}
.tn-word{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr) auto;gap:8px;align-items:center}
.tn .tn-word input{font:inherit;font-size:16px;padding:10px 12px;border:1px solid var(--field-line,var(--line));border-radius:10px;background:var(--surface);color:var(--ink);min-height:44px;width:100%;box-sizing:border-box}
.tn-arrow{color:var(--muted);font-weight:800}
.tn-btn{min-height:44px;padding:10px 18px;border-radius:11px;font-size:16px;font-weight:700;white-space:nowrap;cursor:pointer;background:var(--soft);border:1px solid var(--line);color:var(--ink)}
.tn-btn.primary{background:var(--accent);border-color:var(--accent);color:var(--on-accent,#fff)}
.tn-btn.small{min-height:36px;padding:6px 12px;font-size:14px}
.tn-btn:disabled{opacity:.5;cursor:not-allowed}
.tn-actions{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.tn-save{position:sticky;bottom:0;z-index:2;display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:12px 16px;border-radius:14px;background:var(--surface);border:2px solid var(--accent);box-shadow:0 4px 16px #0000001f}
.tn-note{font-size:14px;color:var(--muted);margin:8px 0 0}
.tn-group{border-top:1px solid var(--line);padding-top:10px;margin-top:10px}
.tn-group:first-of-type{border-top:0;margin-top:0;padding-top:0}
.tn-group summary{cursor:pointer;font-weight:800;color:var(--ink);display:flex;gap:10px;align-items:center;min-height:36px}
.tn-group summary .n{color:var(--muted);font-weight:600;font-size:14px}
.tn-rows{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:10px}
.tn-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;gap:10px;align-items:start;padding:10px 0;border-bottom:1px solid var(--line)}
.tn-row:last-child{border-bottom:0}
@media (max-width:760px){.tn-row{grid-template-columns:minmax(0,1fr)}}
.tn-row .lab{font-weight:700;font-size:14px;color:var(--ink);margin-bottom:4px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.tn-off{font-size:12px;font-weight:700;color:var(--muted);border:1px solid var(--line);border-radius:999px;padding:1px 8px}
.tn-empty{color:var(--muted);margin:6px 0 0}
`;
function style(){if(typeof document==='undefined')return;ensureFeatureStyle();if(document.getElementById(STYLE_ID))return;const el=document.createElement('style');el.id=STYLE_ID;el.textContent=CSS;document.head.append(el);}
const esc0=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// 화면이 고르는 말투(엔진이 tones 를 못 주면 이것)
export const TONE_LIST=Object.freeze([{key:'base',label:'기본',desc:'지금 그대로'},{key:'cute',label:'귀엽게',desc:'끝말 ~요 → ~용, ~니다 → ~니당'},{key:'plain',label:'담백하게',desc:'이모지를 빼고 글만'},{key:'casual',label:'반말',desc:'~해요 → ~해, ~예요 → ~야'}]);
// 저장할 값: 빈 줄은 빼고, 앞뒤 빈칸을 지운다(엔진 검사도 같은 규칙)
export function wordsValue(rows){return(Array.isArray(rows)?rows:[]).map(r=>({from:String(r?.from??'').trim(),to:String(r?.to??'').trim()})).filter(r=>r.from||r.to);}
// 모은 글을 화면 이름(area)마다 묶는다(처음 나온 차례 그대로)
export function groupTexts(texts){const map=new Map();for(const t of Array.isArray(texts)?texts:[]){const k=t.area||'그 밖';if(!map.has(k))map.set(k,{area:k,page:t.page,rows:[]});map.get(k).rows.push(t);}return[...map.values()];}

export async function render({root,api,escape=esc0,head,toast=()=>{},isCurrent=()=>true,navigate,changed,saved}){
 style();
 let data=null,draft=null,dirty=false,busy=false,timer=null,ask=0,after=new Map(),samples=[];
 const alive=()=>isCurrent();
 root.innerHTML=(head?head('봇 말투'):'<h1>봇 말투</h1>')+'<div class="tn" id="tn-box"><section class="tn-card"><p class="tn-note">불러오는 중이에요.</p></section></div>';
 headTip(root,'봇이 채팅에 쓰는 모든 글에 말투와 낱말 바꾸기를 한 번에 입혀요. 명령어(!…)·닉네임·숫자·jl 번호는 바꾸지 않아요. DJ가 채팅 칸에서 직접 쓴 글도 그대로 나가요.');
 const box=root.querySelector('#tn-box');
 const sampleQuery=document.body.classList.contains('bot-new')?'?sample=bot':'';
 const mark=()=>{if(!dirty){dirty=true;changed?.();}paintSave();};
 const clear=()=>{if(dirty){dirty=false;saved?.();}paintSave();};
 async function load(){
  let next;try{next=await api('f/tone'+sampleQuery);}catch(e){if(alive())box.innerHTML=`<section class="tn-card"><p class="tn-note">${escape(e.message)}</p></section>`;return false;}
  if(!alive())return false;
  data=next;draft={tone:data.settings?.tone||'base',words:structuredClone(Array.isArray(data.settings?.words)?data.settings.words:[])};
  samples=Array.isArray(data.samples)?data.samples:[];after=new Map((data.texts||[]).map(t=>[t.id,t.after]));
  frame();return true;
 }
 // 저장 전 미리 보기: 고친 뒤 0.3초 쉬면 엔진에 묻는다(늦게 온 옛 답은 버린다)
 function preview(){clearTimeout(timer);timer=setTimeout(async()=>{const id=++ask;
  try{const r=await api('f/tone/preview'+sampleQuery,{tone:draft.tone,words:wordsValue(draft.words)});if(!alive()||id!==ask)return;samples=r.samples||samples;after=new Map((r.texts||[]).map(t=>[t.id,t.after]));paintSamples();paintTexts();box.querySelector('[data-werr]').textContent='';}
  catch(e){if(alive()&&id===ask){const w=box.querySelector('[data-werr]');if(w)w.textContent=e.message;}}
 },PREVIEW_MS);}
 const tones=()=>Array.isArray(data?.tones)&&data.tones.length?data.tones:TONE_LIST;
 function frame(){
  box.innerHTML=`<section class="tn-card"><h2>말투 고르기 ${tipHtml('고른 말투는 봇이 보내는 모든 채팅에 걸려요(인사·명령어 답·게임 안내·키우기·통장 …). 처음 값은 "기본"이라 아무것도 바뀌지 않아요. 글 모양(제목 한 줄 + 한 줄에 한 가지)은 그대로예요.','말투 설명')}</h2>
    <p class="tn-sub">봇이 채팅에 쓰는 말투를 골라요. 아래 미리 보기에 바로 보여요.</p>
    <div class="tn-tones" role="radiogroup" aria-label="봇 말투">${tones().map(t=>`<button type="button" class="tn-tone" role="radio" data-tone="${escape(t.key)}" aria-pressed="${t.key===draft.tone}" aria-checked="${t.key===draft.tone}"><b>${escape(t.label)}</b><small>${escape(t.desc||'')}</small></button>`).join('')}</div>
    <div class="tn-samples" data-samples></div>
    <p class="tn-note">미리 보기의 닉네임은 지어낸 이름이에요.</p></section>
   <section class="tn-card"><h2>낱말 바꾸기 ${tipHtml('봇 글에 나오는 낱말을 다른 낱말로 바꿔요(예: 안녕 → 하이). 긴 낱말부터 한 번만 바꿔요. 명령어(!…)·닉네임·{nickname} 칸·주소는 바꾸지 않아요. 새 낱말을 비우면 그 낱말을 지워요.','낱말 바꾸기 설명')}</h2>
    <p class="tn-sub">봇이 쓰는 낱말이 마음에 들지 않으면 내 방송에 맞는 낱말로 바꿔요. (${WORDS_MAX}개까지)</p>
    <div class="tn-words" data-words></div>
    <div class="tn-actions" style="margin-top:10px"><button type="button" class="tn-btn small" data-act="add">+ 낱말 더하기</button><span class="tn-note" data-werr role="alert"></span></div></section>
   <div class="tn-save" data-savebar hidden><button type="button" class="tn-btn primary" data-act="save">저장</button><button type="button" class="tn-btn" data-act="undo">되돌리기</button><span class="tn-note" style="margin:0">저장하지 않은 변경이 있어요. 저장해야 방송 채팅에 걸려요.</span></div>
   <section class="tn-card"><h2>내가 쓴 봇 글 한곳에서 보기 ${tipHtml('여러 화면에 흩어진, DJ가 직접 고칠 수 있는 봇 글을 모았어요. [고치러 가기]를 누르면 그 글을 고치는 화면이 열려요. 오른쪽은 지금 고른 말투·낱말을 입힌 모습이에요.','이 칸 설명')}</h2>
    <p class="tn-sub">입장·감사·지정 인사, 단축 명령어 답, 애청지수·기타 기능·펀딩·방송 분위기 문구를 한눈에 보고 바로 고치러 가요.</p>
    <div data-texts></div></section>`;
  wireCalm(box);bind();paintWords();paintSamples();paintTexts();paintSave();
 }
 function paintTones(){for(const b of box.querySelectorAll('[data-tone]')){const on=String(b.dataset.tone===draft.tone);b.setAttribute('aria-pressed',on);b.setAttribute('aria-checked',on);}}
 function paintSamples(){
  const el=box.querySelector('[data-samples]');if(!el)return;
  el.innerHTML=samples.map(s=>{const same=s.after===s.text;return `<div class="tn-sample"><h4>${escape(s.title)}</h4><div><div class="tn-cap">지금</div><div class="tn-bubble">${escape(s.text)}</div></div><div><div class="tn-cap">${same?'바뀌는 것 없음':'이렇게 나가요'}</div><div class="tn-bubble after${same?' same':''}">${escape(s.after)}</div></div></div>`;}).join('');
 }
 function paintWords(){
  const el=box.querySelector('[data-words]');if(!el)return;
  el.innerHTML=draft.words.length?draft.words.map((w,i)=>`<div class="tn-word"><input data-w="${i}" data-f="from" maxlength="${WORD_LEN}" placeholder="바꿀 낱말 (예: 안녕)" value="${escape(w.from??'')}" aria-label="${i+1}번째 바꿀 낱말"><span class="tn-arrow" aria-hidden="true">→</span><input data-w="${i}" data-f="to" maxlength="${WORD_LEN}" placeholder="새 낱말 (비우면 지워요)" value="${escape(w.to??'')}" aria-label="${i+1}번째 새 낱말"><button type="button" class="tn-btn small" data-del="${i}" aria-label="${i+1}번째 낱말 지우기">지우기</button></div>`).join(''):'<p class="tn-empty">아직 없어요. [+ 낱말 더하기]로 적어요.</p>';
  const add=box.querySelector('[data-act="add"]');if(add)add.disabled=draft.words.length>=WORDS_MAX;
 }
 function paintTexts(){
  const el=box.querySelector('[data-texts]');if(!el)return;
  const groups=groupTexts(data?.texts);
  if(!groups.length){el.innerHTML='<p class="tn-empty">아직 DJ가 쓴 봇 글이 없어요. 입장 설정·감사인사·단축 명령어에서 적으면 여기에 모여요.</p>';return;}
  const open=new Set([...el.querySelectorAll('details[open]')].map(d=>d.dataset.area));
  el.innerHTML=groups.map((g,gi)=>`<details class="tn-group" data-area="${escape(g.area)}"${open.has(g.area)||(!open.size&&gi===0&&!el.dataset.painted)?' open':''}><summary>${escape(g.area)} <span class="n">${g.rows.length}개</span><button type="button" class="tn-btn small" data-go="${escape(g.page)}" style="margin-left:auto">고치러 가기 →</button></summary>
   <ul class="tn-rows">${g.rows.map(t=>{const a=after.get(t.id)??t.text,same=a===t.text;return `<li class="tn-row"><div><div class="lab">${escape(t.label)}${t.off?'<span class="tn-off">꺼짐</span>':''}</div><div class="tn-bubble">${escape(t.text)}</div></div><div><div class="tn-cap">${same?'바뀌는 것 없음':'말투를 입히면'}</div><div class="tn-bubble after${same?' same':''}">${escape(a)}</div></div><div><button type="button" class="tn-btn small" data-go="${escape(t.page)}">고치러 가기</button></div></li>`;}).join('')}</ul></details>`).join('');
  el.dataset.painted='1';
 }
 function paintSave(){const bar=box.querySelector('[data-savebar]');if(bar)bar.hidden=!dirty;}
 function bind(){
  box.onclick=e=>{
   const t=e.target.closest?.('[data-tone]');if(t){if(t.dataset.tone!==draft.tone){draft.tone=t.dataset.tone;paintTones();mark();preview();}return;}
   const go=e.target.closest?.('[data-go]');if(go){e.preventDefault();e.stopPropagation();if(typeof navigate==='function')void navigate(go.dataset.go);return;}
   const del=e.target.closest?.('[data-del]');if(del){draft.words.splice(Number(del.dataset.del),1);paintWords();mark();preview();return;}
   const a=e.target.closest?.('[data-act]');if(!a)return;
   if(a.dataset.act==='add'){if(draft.words.length>=WORDS_MAX)return;draft.words.push({from:'',to:''});paintWords();mark();box.querySelector(`[data-w="${draft.words.length-1}"][data-f="from"]`)?.focus();return;}
   if(a.dataset.act==='undo'){draft={tone:data.settings?.tone||'base',words:structuredClone(Array.isArray(data.settings?.words)?data.settings.words:[])};paintTones();paintWords();clear();preview();return;}
   if(a.dataset.act==='save')void save(a);
  };
  box.oninput=e=>{const el=e.target;if(el.dataset?.w===undefined)return;const row=draft.words[Number(el.dataset.w)];if(!row)return;row[el.dataset.f]=el.value;mark();preview();};
 }
 async function save(button){
  if(busy)return;busy=true;button.disabled=true;
  try{await api('settings',{group:'toneSettings',value:{tone:draft.tone,words:wordsValue(draft.words)},groupRevisions:{toneSettings:data.groupRevision}});clear();toast('저장했어요. 이제 봇 채팅에 걸려요.');await load();}
  catch(e){toast(e.message);}
  finally{busy=false;if(button.isConnected)button.disabled=false;}
 }
 await load();
 return()=>{clearTimeout(timer);timer=null;};
}

// 방 대항전 화면(방송 관리 창 · 콘텐츠 묶음, 2026-11-06 — 엔진 features/battle.mjs, 기록 docs/20261106-room-battle.md).
// 위에서부터: 알림 → 참가(신청하기 / 그만하기) → 지금 대결(방식·상대·판돈·남은 시간 · DJ 대결이면 큰 가위·바위·보 단추 · 그만두기)
//  → 받은 신청([받기] [거절]) → 자동 영지전 대표팀(2026-12-01 — 시즌 2: 몬스터 목록·속성별 보기·주인 청취자·5마리 고르기, 15초마다 다시 읽음)
//  → 대결 시작(방식 고르기 · 무작위 상대 찾기 · 지금 방송 중인 참가 방에 도전하기) → 규칙과 채팅 명령어 → 지난 결과.
// 상태는 이 화면이 보일 때만 1초마다 다시 읽고, 참가 방 목록은 15초마다 새로 받는다(서버는 엔진이 묻는다 — 이 화면은 엔진에만 묻는다).
// boardWidget(el,data,ctx)는 방송 상황판의 "진행 중" 칸, boardNotice(data)는 상황판 알림 줄(받은 신청 — 상대 방 이름과 방식만).
import {restNote,RESUME_HTML,bindResume,morph} from './board-kit.js';
// 2026-11-07 화면 정리: 참가 중이면 얇은 한 줄, 참가 방 목록은 한 줄씩, 규칙·지난 결과는 접는 칸(처음엔 닫힘, 이 PC 에 기억)
import {wireCalm} from './calm-ui.js';
import {mapJoinText} from './map-join-text.js';

const STYLE_ID='battle-style';
const CSS=`
.bt{display:grid;gap:16px;max-width:980px;color:var(--ink);word-break:keep-all;overflow-wrap:break-word}
.bt [hidden]{display:none!important}
.bt-card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:18px 20px;min-width:0}
.bt h2{margin:0;font-size:19px;font-weight:800}
.bt .bt-sub{margin:4px 0 0;color:var(--muted);font-size:15px;line-height:1.6}
.bt-head{display:flex;flex-wrap:wrap;align-items:flex-start;gap:12px}
.bt-head>div:first-child{flex:1;min-width:220px}
.bt button{font:inherit;font-size:15px;min-height:40px;padding:8px 16px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font-weight:700;cursor:pointer;border-radius:10px}
.bt button.primary{background:var(--accent);border-color:var(--accent);color:var(--on-accent,#fff)}
.bt button.bt-big{min-height:48px;padding:10px 22px;font-size:17px}
.bt button[data-armed]{border-color:var(--accent);color:var(--accent);background:var(--blue-soft)}
.bt button:disabled{opacity:.55;cursor:default}
.bt-live{border:2px solid var(--accent)}
.bt-pill{display:inline-flex;align-items:center;border-radius:999px;padding:3px 11px;font-size:14px;font-weight:700;background:var(--blue-soft);color:var(--accent);margin-right:8px;vertical-align:middle}
.bt-live h2{display:inline}
.bt-big-line{font-size:22px;font-weight:800;line-height:1.4;margin:12px 0 4px}
.bt-meta{display:flex;flex-wrap:wrap;gap:6px 14px;color:var(--muted);font-size:15px;margin-top:6px;font-variant-numeric:tabular-nums}
.bt-hands{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:14px}
.bt-hands button{min-height:96px;font-size:20px;display:grid;place-items:center;gap:2px}
.bt-hands button span{font-size:38px;line-height:1}
.bt-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.bt-modes{display:grid;gap:8px;margin-top:12px}
.bt-modes label{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;font-size:15px;font-weight:600}
.bt-modes input{width:18px;height:18px}
.bt-help{font-size:14px;color:var(--muted);font-weight:500}
.bt-list{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:8px}
.bt-list li{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;border:1px solid var(--line);border-radius:12px;padding:10px 14px;background:var(--soft)}
.bt-list li b{font-size:16px}
.bt-list li .bt-help{flex:1;min-width:120px}
.bt-note{padding:12px 16px;border-radius:12px;background:var(--soft);font-size:15px;line-height:1.6}
.bt-note+.bt-note{margin-top:8px}
.bt-note.bt-warn{background:var(--surface);border:1px solid var(--accent)}
.bt-cmds{margin-top:14px;background:var(--soft);border-radius:14px;padding:14px 16px;font-size:15px}
.bt-cmds code{font-family:inherit;font-weight:800;background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:1px 7px;user-select:all}
.bt-cmds ul{margin:8px 0 0;padding-left:1.1em}
.bt-cmds li+li{margin-top:6px}
.bt-hist{margin:8px 0 0;padding-left:1.1em;font-size:14px;color:var(--muted)}
#bt-alerts:empty,#bt-live:empty,#bt-incoming:empty{display:none}
body[data-theme=on] .bt button.primary{color:#211d3b}
.bt-run{display:flex;align-items:center;gap:6px 12px;flex-wrap:wrap;min-width:0}
.jb-run-in>.bt-run{flex:1 1 auto;flex-wrap:nowrap}
.bt-run .k{font-size:14px;color:var(--muted);font-weight:700;white-space:nowrap}
.bt-run .v{font-size:17px;font-weight:800;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bt-run .t{font-size:14px;color:var(--muted);font-variant-numeric:tabular-nums;white-space:nowrap}
@media (max-width:560px){.bt-card{padding:16px}.bt-big-line{font-size:19px}.bt-hands button{min-height:80px}}
/* ── 차분한 화면 정리(2026-11-07) ── */
.bt{gap:12px;max-width:1120px}
.bt h2{font-size:17px}
.bt-card{padding:16px 18px;border-radius:14px}
.bt-card.bt-slim{padding:10px 14px}
.bt-slim .bt-head{align-items:center;gap:8px 12px}
.bt-slim h2{font-size:15px}
.bt-slim .bt-sub{margin:0;font-size:13.5px}
.bt .calm-tip>button{min-height:0;width:20px;height:20px;padding:0;font-size:12px;border-radius:50%}
.bt .calm-fold{margin:0}
.bt .calm-fold-body .bt-cmds{margin-top:0;background:none;padding:0}
.bt .calm-note{margin:4px 0 0}
.bt-list{gap:0;border:1px solid var(--line);border-radius:12px;overflow:hidden}
.bt-list li{border:0;border-top:1px solid var(--line);border-radius:0;background:var(--surface);padding:8px 12px}
.bt-list li:first-child{border-top:0}
.bt-list li b{font-size:15px}
.bt-rooms-head{display:flex;align-items:center;gap:8px;margin-top:16px}
.bt-rooms-head h3{margin:0;font-size:14px;font-weight:800;flex:1}
.bt .bt-rooms-head button{min-height:32px;padding:4px 12px;font-size:13.5px}
/* ── 자동 영지전 대표팀(2026-12-01) ── */
.bt-team{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-top:14px}
.bt-mapjoin{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;margin-top:12px}
.bt-mapjoin p{margin:0;flex:1;min-width:240px}
.bt-slot{position:relative;display:grid;align-content:start;gap:3px;min-height:104px;padding:10px 10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--soft);min-width:0}
.bt-slot.auto{border-style:dashed;background:var(--surface)}
.bt-slot .no{font-size:12px;font-weight:800;color:var(--muted)}
.bt-slot .em{font-size:28px;line-height:1.1}
.bt-slot .mi{width:72px;height:72px;object-fit:contain;justify-self:center;margin:2px 0}
.bt-slot .tp{font-size:12px;font-weight:700;color:var(--muted)}
.bt-slot .nm{font-size:14px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bt-slot .ow{font-size:12.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bt-slot .again{font-size:13px;color:var(--muted);line-height:1.5}
.bt .bt-slot button{position:absolute;top:6px;right:6px;min-height:0;width:26px;height:26px;padding:0;border-radius:50%;font-size:13px;line-height:1}
.bt-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:16px}
.bt .bt-chips button{min-height:34px;padding:4px 12px;font-size:13.5px;border-radius:999px}
.bt .bt-chips button[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:var(--on-accent,#fff)}
.bt-mons{list-style:none;margin:10px 0 0;padding:0;border:1px solid var(--line);border-radius:12px;overflow:hidden}
.bt-mons li{display:flex;align-items:center;gap:10px;padding:8px 12px;border-top:1px solid var(--line);background:var(--surface);min-width:0}
.bt-mons li:first-child{border-top:0}
.bt-mons .em{font-size:22px;width:28px;text-align:center;flex:none}
.bt-mons .mi{width:44px;height:44px;object-fit:contain;flex:none}
.bt-mons .nm{flex:1;min-width:0}
.bt-mons .nm b{font-size:15px}
.bt-mons .ow{font-size:13.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:34%}
.bt .bt-mons button{min-height:34px;padding:4px 12px;font-size:13.5px;flex:none}
.bt .bt-mons button[data-on]{border-color:var(--accent);color:var(--accent);background:var(--blue-soft)}
.bt-auto-log{margin:12px 0 0;padding-left:1.1em;font-size:14px;color:var(--muted)}
.bt-auto-log li+li{margin-top:2px}
@media (max-width:760px){.bt-team{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:440px){.bt-team{grid-template-columns:repeat(2,minmax(0,1fr))}.bt-mons .ow{display:none}}
`;
function ensureStyle(){if(typeof document==='undefined'||document.getElementById(STYLE_ID))return;const s=document.createElement('style');s.id=STYLE_ID;s.textContent=CSS;document.head.append(s);}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=v=>Number(v||0).toLocaleString('ko-KR');
// 판돈의 단위: 1월 1일 0시부터 원(엔진이 판마다 알려 준다)
const U=x=>x?.unit||'냥',T=x=>U(x)==='원'?'돈':'냥';
export const MODE_NAME=Object.freeze({dj:'DJ 대결',fan:'청취자 대결'});
export const HANDS=Object.freeze([['0','✌️','가위'],['1','✊','바위'],['2','✋','보']]);
const RESULT_NAME={win:'이김',lose:'짐',draw:'비김',cancel:'그만둠'};
// 영지전(시즌 2 — 2026-11-15): 서버가 고르는 게임 · 속성
export const GAME_NAME=Object.freeze({rps:'가위바위보',one:'하나빼기',mon:'몬스터 대전'});
const TYPE_LABEL={fire:'🔥 불',water:'💧 물',grass:'🌿 풀',earth:'⛰ 땅',wind:'🌪 바람',electric:'⚡ 전기'};
// 자동 영지전 간격(엔진 battle.mjs AUTO_EVERY_MS 와 같다)
const AUTO_EVERY_MIN=60;
const handName=h=>HANDS[h]?.[2]||'?';
const twoName=t=>Array.isArray(t)&&t.length===2?`${handName(t[0])} · ${handName(t[1])}`:'?';

// 지금 대결 한 줄(화면·상황판)
export function phaseText(m){
 if(!m)return '';
 if(m.cheer===false&&['betting','call','locked'].includes(m.phase))return '대결 준비 중 · 상대 방을 기다려요';
 if(m.phase==='betting')return `응원 받는 중 · ${m.betLeft??0}초 남음 · 우리 방 판돈 ${n(m.pot)}${U(m)}${m.people!=null?` (${n(m.people)}명)`:''}`;
 if(m.phase==='locked')return m.stake==null?`판돈을 잠갔어요 · 우리 방 ${n(m.pot)}${U(m)} · 상대 방을 기다려요`:'손 단계로 넘어가요';
 if(m.phase==='call')return `우리 방이 따라갈 차례 · ${m.callLeft??0}초 남음 · 상대보다 ${n(Math.max(0,(m.themPot||0)-(m.pot||0)))}${U(m)} 적어요`;
 if(m.phase==='wait')return `상대 방이 따라올지 고민 중 · 우리 방 ${n(m.pot)}${U(m)}`;
 const who=m.mode==='dj'?'DJ':m.rep?`대표 ${m.rep.nickname}님`:'대표 없음(무작위)';
 const st=m.stake!=null?` · 판돈 ${n(m.stake)}${U(m)}씩`:'',again=m.round>1?`${m.round}번째 판 · `:'';
 if(m.phase==='hand')return (m.thrown?`${again}냈어요 · 상대 방을 기다려요`:`${again}${who} 손 내기 · ${m.handLeft??0}초 남음`)+st;
 if(m.phase==='two')return `하나빼기 · `+(m.thrown?`${again}두 손(${twoName(m.two)})을 냈어요 · 상대 방을 기다려요`:`${again}${who} 두 손 내기 · ${m.handLeft??0}초 남음`)+st;
 if(m.phase==='drop')return `하나빼기 · 우리 ${twoName(m.two)} · 상대 ${twoName(m.theirTwo)} · `+(m.thrown?'뺐어요 · 상대 방을 기다려요':`${who} 뺄 손 고르기 · ${m.handLeft??0}초 남음`)+st;
 if(m.phase==='mon'){
  const mo=m.mon||{};
  if(mo.step==='pick')return `몬스터 대전 · DJ 가 채팅에 !닉네임 으로 대표 정하기 · ${mo.left??0}초 남음`+st;
  if(mo.step==='go')return `몬스터 대전 · 대표 ${mo.rep||''}님이 !출전 몬스터이름 · ${mo.left??0}초 남음`+st;
  return `몬스터 대전 · ${mo.sent?`${mo.sent.name} Lv.${n(mo.sent.lv)} 출전`:'출전'} · 상대 방을 기다려요`+st;
 }
 return '결과를 알리는 중이에요';
}
// 상황판 알림 줄: 받은 신청(상대 방 이름과 방식만)
export function boardNotice(data){
 const list=Array.isArray(data?.incoming)?data.incoming:[],title=data?.title||'방 대항전';
 return list.slice(0,3).map(c=>({text:`⚔️ ${c.from}님 방이 ${title}(${MODE_NAME[c.mode]||'대결'})을 신청했어요 · ${c.left}초 안에 받기`,page:'battle',action:'보기'}));
}
// 상황판 진행 중 칸
export function widgetHtml(data,escape=esc){
 const a=data?.active,l=data?.local,title=data?.title||'방 대항전';
 if(!a&&l?.phase==='finding')return `<div class="bt-run"><span class="k">${escape(title)} · ${escape(MODE_NAME[l.mode]||'')}</span><span class="v">상대 방을 찾는 중</span><span class="t">${escape(String(l.left??''))}초</span></div>`;
 if(!a&&l?.phase==='challenging')return `<div class="bt-run"><span class="k">${escape(title)} · 신청함</span><span class="v">${escape(l.to||'')}님 방</span><span class="t">받기를 기다려요 ${escape(String(l.left??''))}초</span></div>`;
 if(!a)return '';
 const t=a.phase==='betting'?`응원 ${a.betLeft??0}초`:a.phase==='call'?`따라가기 ${a.callLeft??0}초`:a.phase==='wait'?'상대가 고민 중':a.phase==='hand'?`손 내기 ${a.handLeft??0}초`
  :a.phase==='two'?`하나빼기 두 손 ${a.handLeft??0}초`:a.phase==='drop'?`하나빼기 빼기 ${a.handLeft??0}초`:a.phase==='mon'?`몬스터 대전${a.monLeft!=null?` ${a.monLeft}초`:''}`:'';
 return `<div class="bt-run"><span class="k">${escape(title)} · ${escape(MODE_NAME[a.mode]||'')}</span><span class="v">🆚 ${escape(a.them)}님 방</span><span class="t">${escape(t)}${a.pot!=null?` · 우리 방 ${escape(n(a.pot))}${U(a)}`:''}</span></div>`;
}
export function boardWidget(el,data,ctx={}){
 ensureStyle();const html=widgetHtml(data,ctx.escape||esc);
 if(!html){el.hidden=true;if(typeof el.replaceChildren==='function')el.replaceChildren();else el.innerHTML='';el._jbHtml='';return false;}
 el.hidden=false;morph(el,html);return true;
}
// 지난 결과 한 줄
export function logLine(x){
 const at=new Date(Number(x?.at)||0).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
 const game=x?.game&&GAME_NAME[x.game]?` · ${GAME_NAME[x.game]}`:'';
 const land=x?.land?.kind==='colony'?(x.result==='win'?` · 식민지 +${x.land.pct}%`:` · 땅 −${x.land.pct}%`):x?.land?.kind==='free'?(x.result==='win'?' · 독립(식민지 되찾음)':' · 상대 독립'):'';
 return `${at} · ${MODE_NAME[x?.mode]||''}${game} · ${x?.them||'상대'}님 방 · ${RESULT_NAME[x?.result]||''}${x?.stake?` · 판돈 ${n(x.stake)}${x?.won?'원':'냥'}씩`:x?.pot?` · 우리 방 ${n(x.pot)}${x?.won?'원':'냥'}`:''}${land}`;
}
// 대결을 시작할 수 없는 까닭(없으면 '')
export function blockedText(st){
 if(!st?.available)return '방 대항전은 먼치킨(봇 프로그램)에서만 쓸 수 있어요.';
 if(!st.running)return '';
 if(!st.kiugi)return '키우기를 켜야 냥을 걸 수 있어요. 키우기 화면에서 먼저 켜 주세요.';
 if(st.busy)return `지금은 ${st.busy.title} 중이에요. 끝난 뒤에 할 수 있어요.`;
 if(st.others)return st.others;
 return '';
}

export async function render({root,api,escape=esc,head,toast=()=>{},isCurrent=()=>true,navigate,section}){
 ensureStyle();
 let state=await api('f/battle/state');if(!isCurrent())return;
 let stopped=false,mode='dj',lastNotice=state?.notice?.id||0,roomsAt=0;
 // 시즌 2부터 이름 "영지전"(엔진이 알려 준다 — 키우기 시즌 2 "몬스터 영토전")
 const war=state?.war===true,title=war?'영지전':state?.title||'방 대항전';
 const intro=war?'다른 먼치킨 방송과 겨뤄 땅을 넓혀요. 키우기 몬스터 대표팀은 자동으로 싸우고, 직접 대결은 상대를 골라 시작해요.'
  :'다른 먼치킨 방송과 가위바위보로 겨뤄요. 청취자는 우리 방에 '+T(state)+'을 걸고, 이긴 방이 진 방의 판돈을 건 만큼 나눠 가져요.';
 root.innerHTML=(head?head(title,intro):`<h1>${escape(title)}</h1>`)+`<div class="bt">
  <nav class="bt-jumps" aria-label="영지전 바로 가기">
   ${war?'<button type="button" data-jump="team">자동 영지전</button>':''}
   <button type="button" data-jump="setup">직접 대결</button>
   <button type="button" data-jump="commands">규칙과 명령어</button>
   <button type="button" data-jump="log">지난 결과</button>
  </nav>
  <div id="bt-alerts" aria-live="polite"></div>
  <section class="bt-card" data-join></section>
  <div id="bt-live"></div>
  <div id="bt-incoming"></div>
  <section class="bt-card" data-auto hidden></section>
  <section class="bt-card" data-start></section>
  <details class="calm-fold" data-calm-key="battle-rules"><summary><span>규칙과 채팅 명령어</span><span class="calm-sub">!응원 · !올인 · !다이 · !수락 · !거절${war?' · !빼기 · !출전':''}</span></summary><div class="calm-fold-body"><div class="bt-cmds" data-rules></div></div></details>
  <details class="calm-fold" data-calm-key="battle-log" data-log hidden><summary><span>지난 결과</span><span class="calm-sub" data-log-sub></span></summary><div class="calm-fold-body"><ul class="bt-hist" data-log-list></ul></div></details>
 </div>`;
 wireCalm(root);
 const $=s=>root.querySelector(s);
 bindResume($('.bt'),{api,toast,after:()=>poll()});
 const put=(el,html)=>{if(el&&el._btHtml!==html){el._btHtml=html;el.innerHTML=html;}};
 // 두 번 눌러야 하는 단추(그만하기·그만두기): 1초마다 다시 그려도 눌린 상태가 남게 화면 쪽에 4초 기억한다
 const armed={},isArmed=k=>(armed[k]||0)>Date.now();
 const arm=k=>{if(isArmed(k)){delete armed[k];return true;}armed[k]=Date.now()+4000;paint();setTimeout(()=>{if(!stopped)paint();},4100);return false;};
 const armBtn=(k,label,text,extra='')=>`<button type="button" data-act="${k}"${isArmed(k)?' data-armed="1"':''}${extra}>${isArmed(k)?text:label}</button>`;

 function paintRules(){
  const r=state.rules||{};
  put($('[data-rules]'),`<ul>
   <li><b>신청하기</b>를 누른 방끼리만 겨뤄요. 다른 방에는 이 방이 <b>"DJ 닉네임님 방"</b>으로 보여요. 청취자 닉네임과 사람마다 건 ${T(state)}은 서버로 보내지 않아요 — 우리 방 판돈 합계와 낸 손만 보내요.</li>
   <li>대결이 열리면 ${n(r.betSec||60)}초 동안 청취자와 DJ 가 ${U(state)==='원'?`<code>!응원 1000</code> 처럼 우리 방에 인생게임 돈을 걸어요(${n(r.min||10)}원부터 · 걸 때 바로 빠져요 · 한 판에 걸 수 있는 돈은 직급마다 달라요). <code>!올인</code> 은 걸 수 있는 만큼 모두 걸어요. 인생게임을 켜 두어야 걸 수 있어요.`:`<code>!응원 100</code> 처럼 우리 방에 냥을 걸어요(${n(r.min||10)}냥부터 가진 만큼 · 걸 때 바로 빠져요). <code>!올인</code> 은 가진 냥을 모두 걸어요(${n(r.allinMin||10000)}냥 이상 있을 때만).`} 응원하는 동안 두 방 판돈이 서로 보여요.</li>
   <li>응원이 끝나 판돈이 다르면 적은 방이 ${n(r.callSec||20)}초 동안 더 걸지 골라요. 같아지면 <b>콜</b>, 넘기면 <b>레이즈</b>(이번엔 상대 방이 따라갈 차례), <code>!다이</code> 를 외치거나 시간이 지나면 지금 판돈 그대로 겨뤄요. <code>!다이</code> 는 DJ 대결이면 DJ, 청취자 대결이면 그때 가장 많이 건 사람이 외쳐요.</li>
   <li>판돈은 <b>적은 쪽에 맞춰요</b>. 많이 건 방은 넘친 ${T(state)}을 건 비율대로 ${U(state)==='원'?'끝나면':'바로'} 돌려받아요.</li>
   <li>DJ 대결: DJ 가 <code>!가위</code> <code>!바위</code> <code>!보</code> 를 채팅에 치거나 이 화면의 단추를 눌러요. 청취자 대결: 가장 많이 건 사람(같으면 먼저 건 사람 · DJ 도 걸면 대표가 될 수 있어요)이 우리 방 대표로 채팅에 쳐요. 가위·바위·보 말만 쳐도 돼요.</li>
   <li>${n(r.handSec||30)}초 안에 내지 않으면 무작위로 내요. 비기면 다시 — ${n(r.rounds||3)}번까지, 그래도 비기면 무승부예요.</li>
   <li>이긴 방 청취자는 맞춘 판돈을 돌려받고 진 방의 맞춘 판돈을 건 만큼 나눠 가져요. 진 방은 맞춘 판돈을 잃어요. 비기거나 그만두면 모두 돌려드려요.</li>
   <li>다른 방에서 도전장이 오면 방송 채팅에도 알려요. DJ 가 채팅에 <code>!수락</code> 또는 <code>!거절</code> 을 쳐도 돼요(가장 먼저 온 도전장). 대결에 관한 일은 모두 방송 채팅으로도 알려요.</li>
   <li>무작위 상대는 ${n(r.findSec||60)}초 안에 같은 방식으로 기다리는 방이 없으면 그만둬요(아무것도 빠지지 않아요). 방을 골라 신청하면 상대 DJ 가 ${(r.challengeSec||120)>60&&(r.challengeSec||120)%60===0?n((r.challengeSec||120)/60)+'분':n(r.challengeSec||120)+'초'} 안에 [받기]를 눌러야 시작해요.</li>
  </ul>${state.war?`<p class="bt-help" style="margin:12px 0 4px"><b>영지전(시즌 2)</b></p><ul>
   <li>판돈이 정해지면 게임을 무작위로 골라요: <b>가위바위보</b> 45% · <b>하나빼기</b> 40% · <b>몬스터 대전</b> 15%. 상대 방이 예전 판 먼치킨이면 가위바위보만 하고 땅은 그대로예요.</li>
   <li>하나빼기: 대표(DJ 대결은 DJ)가 <code>!가위 바위</code> 처럼 두 손을 내요(${n(r.twoSec||10)}초). 두 방의 두 손을 공개하면 <code>!빼기 바위</code> 처럼 뺄 손을 골라 남은 손으로 겨뤄요(${n(r.dropSec||10)}초). 안 내면 무작위예요.</li>
   <li>몬스터 대전: DJ 가 ${n(r.monPickSec||30)}초 안에 채팅에 <code>!닉네임</code> 을 쳐서 우리 방 대표를 정해요(같은 닉네임이 여럿이면 <code>!1</code> · <code>!2</code> 로 골라요). 대표는 ${n(r.monGoSec||20)}초 안에 <code>!출전</code> 몬스터이름 — 안 하면 대표 몬스터가 나가요. 못 정하면 몬스터를 가진 사람 중 가장 많이 건 사람이 나가요. 3번 중 2번 먼저 이기면 승리, 레벨 차이가 커도 이길 확률은 75%까지예요. 몬스터가 없는 방이 있으면 가위바위보로 겨뤄요.</li>
   <li>이기면 진 방 땅 일부가 우리 식민지가 되고, 식민지를 빼앗긴 방이 그 방을 이기면 되찾아요(독립). 상대 DJ 가 받아야 시작하니 횟수 제한은 없어요.</li>
   <li><b>자동 영지전</b>: 키우기를 켜 두면 방송 중 1시간마다 키우기 하는 다른 방 하나와 저절로 겨뤄요(상대가 방송 중이 아니어도 돼요). 대표팀 5마리끼리 1번끼리·2번끼리… 다섯 판, 세 판을 먼저 이기면 승리예요. 이기면 상대 땅 일부가 우리 식민지가 되고, 져도 잃는 건 없어요. 그날 이긴 방과는 다시 안 붙어요.</li>
   <li>서버에는 우리 방 판돈 합계·낸 손·몬스터 종류와 레벨만 보내요. 대표 닉네임은 우리 방 채팅에만 나가요.</li>
  </ul>`:''}`);
 }
 function paintJoin(){
  const box=$('[data-join]'),why=!state.available?'방 대항전은 먼치킨(봇 프로그램)에서만 쓸 수 있어요.':'';
  if(why){put(box,`<h2>참가</h2><p class="bt-sub">${escape(why)}</p>`);return;}
  if(state.blocked){put(box,`<h2>참가</h2><div class="bt-note bt-warn">운영자가 이 방의 방 대항전을 막아 두었어요.</div>`);return;}
  // 참가 중이면 얇은 한 줄(상태 + 그만하기)
  box.classList.toggle('bt-slim',!!state.joined);
  if(state.joined){put(box,`<div class="bt-head"><div><h2>직접 대결 <span class="calm-tag ok">참가 중</span></h2><p class="bt-sub">다른 방에는 <b>${escape(state.name||'이 방')}님 방</b>으로 보여요. 방송 중일 때만 목록에 나와요.</p></div>${armBtn('leave',war?'영지전 참가 취소':'방 대항전 참가 취소','한 번 더 누르면 참가를 취소해요',state.pending?' disabled':'')}</div>`);return;}
  const rest=!state.running?restNote():null;
  put(box,`<div class="bt-head"><div><h2>${escape(title)} 신청하기</h2><p class="calm-note">신청하면 ${escape(title)}에 나온 다른 DJ 들에게 이 방이 <b>"${escape(state.name||'DJ 닉네임')}님 방"</b>으로 보이고, 그 방들과 대결할 수 있어요. 청취자 닉네임·건 ${T(state)}은 서버로 보내지 않아요. 언제든 그만할 수 있어요.</p></div><button type="button" class="primary bt-big" data-act="join"${!state.running||state.pending?' disabled':''}>신청하기</button></div>
   ${rest?`<div class="bt-note jf-rest" style="margin-top:12px"><span>${escape(rest.text)} 봇이 방송에서 일할 때 신청할 수 있어요.</span>${rest.resume?RESUME_HTML:''}</div>`:''}`);
 }
 // 하나빼기 두 손 고르기(DJ 대결 화면 단추 — 화면 쪽에만 기억, 같은 손을 두 번 눌러도 된다)
 let picked=[];
 function handButtons(m){
  if(m.mode!=='dj')return '';
  if(m.phase==='two'){
   if(!m.canTwo)picked=[];
   const on=m.canTwo&&!state.pending;
   return `<div class="bt-hands">${HANDS.map(([v,e,t])=>{const k=picked.filter(x=>x===Number(v)).length;return `<button type="button" data-pick="${v}"${k?' data-armed="1"':''}${on&&picked.length<2?'':' disabled'}><span aria-hidden="true">${e}</span>${t}${k===2?' ×2':''}</button>`;}).join('')}</div>
    <div class="bt-actions" style="margin-top:10px"><button type="button" class="primary bt-big" data-act="two"${on&&picked.length===2?'':' disabled'}>✌️ 두 손 내기${picked.length?` (${escape(picked.map(handName).join(' · '))})`:''}</button><button type="button" data-act="two-reset"${picked.length&&on?'':' disabled'}>다시 고르기</button></div>`;
  }
  picked=[];
  if(m.phase==='drop')return `<div class="bt-hands" style="grid-template-columns:repeat(2,minmax(0,1fr))">${(Array.isArray(m.two)?m.two:[]).map(h=>`<button type="button" data-drop="${escape(String(h))}"${m.canDrop&&!state.pending?'':' disabled'}><span aria-hidden="true">${HANDS[h]?.[1]||''}</span>${escape(handName(h))} 빼기</button>`).join('')}</div>`;
  if(m.phase==='mon')return '';
  return `<div class="bt-hands">${HANDS.map(([v,e,t])=>`<button type="button" data-hand="${v}"${m.canThrow&&!state.pending?'':' disabled'}><span aria-hidden="true">${e}</span>${t}</button>`).join('')}</div>`;
 }
 function paintLive(){
  const box=$('#bt-live'),m=state.match;
  if(!m){put(box,'');return;}
  const hands=handButtons(m);
  // 응원 중·마감 줄에는 우리 방 판돈이 이미 들어 있다
  const pots=[m.pot!=null&&!['betting','locked','call','wait'].includes(m.phase)?`우리 방 판돈 ${n(m.pot)}${U(m)}`:'',m.themPot!=null?`상대 방 판돈 ${n(m.themPot)}${U(m)}`:'',m.mode==='fan'&&m.rep?`우리 방 대표 ${m.rep.nickname}님 (${n(m.rep.amount)}${U(m)})`:''].filter(Boolean);
  const pill=[MODE_NAME[m.mode]||'',m.game&&m.game!=='rps'?GAME_NAME[m.game]:'',m.war?'땅이 걸린 판':''].filter(Boolean);
  put(box,`<section class="bt-card bt-live" aria-live="polite"><div class="bt-head"><div>${pill.map(p=>`<span class="bt-pill">${escape(p)}</span>`).join('')}<h2>🆚 ${escape(m.them)}님 방</h2></div><div class="bt-actions">${armBtn('cancel-match','그만두기','한 번 더 누르면 그만둬요')}</div></div>
   <div class="bt-big-line">${escape(phaseText(m))}</div>${pots.length?`<div class="bt-meta">${pots.map(p=>`<span>${escape(p)}</span>`).join('')}</div>`:''}${hands}
   ${m.canFold?`<div class="bt-actions" style="margin-top:12px"><button type="button" class="bt-big" data-act="fold"${state.pending?' disabled':''}><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="flex:none;vertical-align:-3px;margin-right:6px"><path d="M5 21V4m0 1h12l-2 4 2 4H5"/></svg>다이 — 이대로 겨루기</button><span class="bt-help">더 걸려면 청취자가 <b>!응원</b> 을 쳐요 · 같아지면 콜, 넘기면 레이즈</span></div>`:m.phase==='call'&&m.folder?`<p class="bt-sub"><b>${escape(m.folder)}</b>이 채팅에 <b>!다이</b> 를 치면 이대로 겨뤄요.</p>`:''}
   ${m.mode==='dj'&&m.phase==='hand'&&!m.thrown?'<p class="bt-sub">채팅에 <b>!가위 !바위 !보</b> 를 쳐도 돼요.</p>':''}
   ${m.mode==='dj'&&m.phase==='two'&&!m.thrown?'<p class="bt-sub">손 두 개를 눌러 고르거나 채팅에 <b>!가위 바위</b> 처럼 쳐도 돼요.</p>':''}
   ${m.mode==='dj'&&m.phase==='drop'&&!m.thrown?'<p class="bt-sub">뺄 손을 누르거나 채팅에 <b>!빼기 바위</b> 처럼 쳐도 돼요. 남은 손으로 겨뤄요.</p>':''}
   ${m.phase==='mon'&&m.mon?.step==='pick'?'<p class="bt-sub">채팅에 <b>!닉네임</b> 을 치면 그 청취자가 우리 방 대표가 돼요(몬스터가 있는 분만).</p>':''}</section>`);
 }
 function paintIncoming(){
  const box=$('#bt-incoming'),list=state.incoming||[];
  if(!list.length||state.match){put(box,'');return;}
  const why=blockedText(state)||(!state.running?'봇이 방송에서 일할 때 받을 수 있어요.':state.local?.phase!=='idle'?'지금 하는 상대 찾기·신청을 멈춘 뒤에 받을 수 있어요.':'');
  put(box,`<section class="bt-card bt-live"><h2>받은 신청</h2>${why?`<p class="bt-sub">${escape(why)}</p>`:''}<ul class="bt-list">${list.map(c=>`<li><b>${escape(c.from)}님 방</b><span class="bt-help">${escape(MODE_NAME[c.mode]||'')} · ${n(c.left)}초 안에</span><button type="button" class="primary" data-answer="${escape(c.id)}" data-accept="1"${why||state.pending?' disabled':''}>받기</button><button type="button" data-answer="${escape(c.id)}" data-accept="0">거절</button></li>`).join('')}</ul></section>`);
 }
 function paintStart(){
  const box=$('[data-start]');
  if(!state.available||!state.joined||state.blocked||state.match){box.hidden=true;return;}
  box.hidden=false;const l=state.local||{},why=blockedText(state);
  if(l.phase==='finding'){put(box,`<div class="bt-head"><div><h2>상대 방을 찾는 중…</h2><p class="bt-sub">${escape(MODE_NAME[l.mode]||'')} · ${n(l.left)}초 안에 같은 방식으로 기다리는 방과 짝을 지어요.</p></div><button type="button" data-act="cancel-wait">찾기 멈추기</button></div>`);return;}
  if(l.phase==='challenging'){put(box,`<div class="bt-head"><div><h2>${escape(l.to||'상대')}님 방에 신청했어요</h2><p class="bt-sub">${escape(MODE_NAME[l.mode]||'')} · 상대 DJ 가 ${n(l.left)}초 안에 받으면 시작해요.</p></div><button type="button" data-act="cancel-wait">신청 거두기</button></div>`);return;}
  const rest=!state.running?restNote():null,dis=!state.canPlay||!!why||!!state.pending?' disabled':'';
  const rooms=state.rooms?.list||[];
  // 영지전: 오늘 겨룬 수(2026-12-01 부터 횟수 제한 없음 — 알림만) · 예전 판 먼치킨 방(가위바위보만 · 땅 그대로)
  const roomNote=r=>[r.busy?'대결 중':r.waiting?`${MODE_NAME[r.waiting]||''} 상대를 찾는 중`:'방송 중',...(state.war&&!r.war?['예전 판 · 가위바위보만']:[]),...(state.war&&r.today?[`오늘 ${n(r.today)}번 겨룸`]:[])].join(' · ');
  const roomsHtml=!state.running?'':rooms.length?`<ul class="bt-list">${rooms.map(r=>`<li><b>${escape(r.name)}님 방</b><span class="bt-help">${escape(roomNote(r))}</span><button type="button" data-challenge="${escape(r.rid)}"${dis||r.busy||r.full?' disabled':''}>${r.full?'오늘은 다 겨뤘어요':'도전하기'}</button></li>`).join('')}</ul>`:'<p class="bt-sub">지금 방송 중인 다른 참가 방이 없어요.</p>';
  put(box,`<div class="bt-head"><div><h2>직접 대결</h2><p class="calm-note">청취자와 DJ가 ${T(state)}을 걸어요. 지면 상대와 맞춘 만큼 잃어요. 방식을 고른 뒤 상대를 찾아보세요.</p></div><button type="button" class="primary bt-big" data-act="find"${dis}>무작위 상대 찾기</button></div>
   <div class="bt-modes" role="radiogroup" aria-label="대결 방식">
    <label><input type="radio" name="bt-mode" value="dj"${mode==='dj'?' checked':''}> DJ 대결 <span class="bt-help">두 DJ가 직접 겨뤄요</span></label>
    <label><input type="radio" name="bt-mode" value="fan"${mode==='fan'?' checked':''}> 청취자 대결 <span class="bt-help">방마다 ${T(state)}을 가장 많이 건 사람이 대표로 겨뤄요</span></label>
   </div>
   ${why&&state.running?`<div class="bt-note bt-warn" style="margin-top:12px">${escape(why)}</div>`:''}
   ${rest?`<div class="bt-note jf-rest" style="margin-top:12px"><span>${escape(rest.text)} 봇이 방송에서 일할 때 대결할 수 있어요.</span>${rest.resume?RESUME_HTML:''}</div>`:''}
   ${state.running?`<div class="bt-rooms-head"><h3>지금 방송 중인 참가 방 ${rooms.length?`<span class="calm-tag">${n(rooms.length)}</span>`:''}</h3><button type="button" data-act="rooms">↻ 새로고침</button></div>${roomsHtml}`:''}`);
 }
 // ── 자동 영지전 대표팀(2026-12-01 사용자 "DJ들은 봇 프로그램화면에서 자기 방 청취자들이 키운 몬스터들을 볼 수 있어") ──
 //  몬스터는 레벨 높은 순(엔진이 줄 세워 줌) · 속성별로 보기 · 몬스터마다 주인 청취자 · 5마리를 골라 대표팀(고른 차례 = 1번~5번, 모자라면 레벨 높은 몬스터로 채워짐).
 let auto=null,draft=null,tfilter='all',more=false,autoAt=0,autoBusy=false;
 const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
 const savedPicks=()=>(auto?.team||[]).filter(x=>x.picked).map(x=>x.key);
 async function loadAuto(force=false){
  if(autoBusy||(!force&&draft!==null))return;autoBusy=true;
  try{const v=await api('f/battle/auto');if(!stopped&&isCurrent()){auto=v;paintAuto();}}catch{}finally{autoBusy=false;autoAt=Date.now();}
 }
 // 몬스터 그림(키우기 public/kiugi/s2/ — 엔진이 있는 그림만 알려 준다) · 없으면 속성 그림
 const monArt=(m,big)=>m.art?`<img class="mi" src="/bot/${escape(m.art)}" alt="" loading="lazy" decoding="async">`:`<span class="em" aria-hidden="true">${escape(m.emoji)}</span>`;
 function autoSlots(){
  const mons=auto?.monsters||[],by=new Map(mons.map(m=>[m.key,m])),size=auto?.size||5;
  const out=(draft??savedPicks()).map(k=>by.get(k)).filter(Boolean).map(m=>({...m,auto:false})),used=new Set(out.map(m=>m.key));
  for(const m of mons){if(out.length>=size)break;if(!used.has(m.key)){out.push({...m,auto:true});used.add(m.key);}}
  return out;
 }
 function autoLogLines(){
  const a=(auto?.log||[]).map(x=>({at:x.at,t:`⚔ ${x.them}님 방 · ${x.result==='win'?'이김':'짐'} ${n(x.score?.me)} : ${n(x.score?.them)}${x.land?.kind==='colony'?` · 식민지 +${x.land.pct}%`:x.land?.kind==='free'?' · 독립':''}`}));
  const d=(auto?.def||[]).map(x=>({at:x.at,t:`🛡 ${x.from}님 방이 쳐들어옴 · ${x.win?'막음':'못 막음'} ${n(x.score?.me)} : ${n(x.score?.them)}${!x.win&&x.land?.kind==='colony'?` · 땅 −${x.land.pct}%`:''}`}));
  const when=at=>new Date(Number(at)||0).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
  return [...a,...d].sort((x,y)=>y.at-x.at).slice(0,6).map(x=>`${when(x.at)} · ${x.t}`);
 }
 function paintAuto(){
  const box=$('[data-auto]');if(!box)return;
  if(!auto?.war){box.hidden=true;return;}box.hidden=false;
  const size=auto.size||5,mons=auto.monsters||[],sl=autoSlots(),picks=draft??savedPicks(),dirty=draft!==null&&!same(draft,savedPicks());
  const slotOf=new Map(sl.map((m,i)=>[m.key,i+1]));
  // 영토 지도에 참가하지 않은 방(2026-12-02): 서버가 자동 영지전에서 뺀다 — 안내 + [지도에 참가하기]
  const needMap=auto.map?.on===true&&auto.map.joined!==true&&auto.map.closed!==true;
  const status=needMap?'지도에 참가하면 열려요':!auto.running?'봇이 방송에서 일할 때 1시간마다 저절로 열려요.':!auto.kiugi?'키우기를 켜면 저절로 참가해요.':!mons.length?'몬스터가 한 마리도 없어서 이번엔 빠져요.':auto.nextMin!=null?`다음 판까지 ${n(auto.nextMin)}분`:'곧 열려요';
  const slotHtml=Array.from({length:size},(_,i)=>{
   const m=sl[i];
   if(!m)return `<div class="bt-slot auto"><span class="no">${i+1}번</span>${sl.length?`<span class="again">↺ ${(i%sl.length)+1}번 몬스터가<br>다시 나가요</span>`:'<span class="again">비어 있어요</span>'}</div>`;
   return `<div class="bt-slot${m.auto?' auto':''}"><span class="no">${i+1}번${m.auto?' · 자동':''}</span>${monArt(m,true)}<span class="nm">${escape(m.name)} Lv.${n(m.lv)}</span><span class="tp">${escape(TYPE_LABEL[m.type]||'')}</span><span class="ow">👤 ${escape(m.nickname||'청취자')}</span>${m.auto?'':`<button type="button" data-del="${escape(m.key)}" aria-label="${escape(m.name)} 빼기">✕</button>`}</div>`;
  }).join('');
  const count=t=>t==='all'?mons.length:mons.filter(m=>m.type===t).length;
  const chips=['all',...Object.keys(TYPE_LABEL)].map(t=>`<button type="button" data-type="${t}" aria-pressed="${tfilter===t}">${t==='all'?'전체':TYPE_LABEL[t]} ${n(count(t))}</button>`).join('');
  const list=mons.filter(m=>tfilter==='all'||m.type===tfilter),shown=more?list:list.slice(0,30);
  const rows=shown.map(m=>{const k=slotOf.get(m.key),mine=picks.includes(m.key);return `<li>${monArt(m,false)}<span class="nm"><b>${escape(m.name)}</b> <span class="bt-help">${escape(TYPE_LABEL[m.type]||'')} · Lv.${n(m.lv)} · ${n(m.stage)}단계 · 힘 ${n(m.power)}</span></span><span class="ow">👤 ${escape(m.nickname||'청취자')}</span>${k&&!mine?`<span class="bt-help">지금 ${k}번(자동)</span>`:''}<button type="button" data-add="${escape(m.key)}"${mine?' data-on="1"':''}>${mine?`${k}번 ✓ 빼기`:'대표팀에 넣기'}</button></li>`;}).join('');
  const log=autoLogLines();
  put(box,`<div class="bt-head"><div><h2>🐲 자동 영지전 대표팀</h2><p class="calm-note">방송 중 한 시간마다 대표 몬스터가 다른 방과 겨뤄요. 이기면 땅을 얻고, 우리 팀이 도전해서 져도 잃는 건 없어요.</p></div><span class="bt-pill">${escape(status)}</span></div>
   ${needMap?'<div class="bt-note bt-warn bt-mapjoin"><p>🗺 우리 방은 아직 영토 지도에 참가하지 않아서 자동 영지전에서 빠져 있어요. 지도에 참가하면 다음 판부터 다른 방 대표팀과 겨뤄요.</p><button type="button" class="primary" data-act="map-join">지도에 참가하기</button></div>':''}
   ${mons.length?`<div class="bt-team">${slotHtml}</div>
   <div class="bt-actions" style="margin-top:10px"><button type="button" class="primary" data-act="auto-save"${dirty?'':' disabled'}>대표팀 저장</button>${dirty?'<button type="button" data-act="auto-undo">되돌리기</button>':''}<button type="button" data-act="auto-reset"${picks.length?'':' disabled'}>레벨 높은 순으로 채우기</button><span class="bt-help">고른 차례대로 1번~5번이에요. 고르지 않은 칸은 레벨 높은 몬스터가 나가요.</span></div>
   <div class="bt-chips" role="group" aria-label="속성별로 보기">${chips}</div>
   ${list.length?`<ul class="bt-mons">${rows}</ul>`:'<p class="bt-sub">이 속성 몬스터는 아직 없어요.</p>'}
   ${list.length>shown.length?`<div class="bt-actions" style="margin-top:8px"><button type="button" data-act="auto-more">${n(list.length-shown.length)}마리 더 보기</button></div>`:''}`
   :'<p class="bt-sub" style="margin-top:12px">아직 대표팀에 넣을 몬스터가 없어요. 청취자가 몬스터를 얻으면 팀을 꾸릴 수 있어요.</p><button type="button" data-act="monsters">키우기에서 몬스터 보기</button>'}
   ${log.length?`<ul class="bt-auto-log" aria-label="지난 자동 영지전">${log.map(t=>`<li>${escape(t)}</li>`).join('')}</ul>`:''}`);
 }
 function autoClick(b){
  const size=auto?.size||5;
  if(b.dataset.type){tfilter=b.dataset.type;more=false;paintAuto();return true;}
  if(b.dataset.add||b.dataset.del){
   const k=b.dataset.add||b.dataset.del,cur=[...(draft??savedPicks())];
   if(cur.includes(k))draft=cur.filter(x=>x!==k);
   else if(b.dataset.del)return true;
   else if(cur.length>=size){toast(`대표팀은 ${size}마리까지예요. 먼저 한 마리를 빼 주세요.`);return true;}
   else draft=[...cur,k];
   paintAuto();return true;
  }
  const a=b.dataset.act;
  if(a==='auto-more'){more=true;paintAuto();return true;}
  if(a==='map-join'){b.disabled=true;void (async()=>{try{const map=(await api('f/kiugi/map',{answer:'join'}))?.map;toast(mapJoinText(map)+(map?.joined?' 다음 자동 영지전부터 겨뤄요.':''));}catch(e){toast(e.message);}await loadAuto(true);})();return true;}
  if(a==='auto-undo'){draft=null;paintAuto();return true;}
  if(a==='auto-reset'){draft=[];paintAuto();return true;}
  if(a==='auto-save'){const picks=draft??savedPicks();void (async()=>{try{auto=await api('f/battle/auto-team',{picks});draft=null;toast('대표팀을 저장했어요.');}catch(e){toast(e.message);}paintAuto();})();return true;}
  return false;
 }
 function paintLog(){
  const list=state.log||[],box=$('[data-log]');box.hidden=false;
  const sub=$('[data-log-sub]');if(sub){const t=list.length?`${n(list.length)}판`:'';if(sub.textContent!==t)sub.textContent=t;}
  put($('[data-log-list]'),!list.length?'<li>아직 끝난 직접 대결이 없어요.</li>':list.map(x=>`<li>${escape(logLine(x))}</li>`).join(''));
 }
 function paintAlerts(){
  const notes=[];if(state.recovering)notes.push('<div class="bt-note">지난번에 마치지 못한 대결을 정리하고 있어요.</div>');
  put($('#bt-alerts'),notes.join(''));
  const nt=state.notice;if(nt&&nt.id>lastNotice){lastNotice=nt.id;toast(nt.text);}
 }
 function paint(){if(stopped||!root.isConnected)return;paintAlerts();paintJoin();paintLive();paintIncoming();paintStart();paintRules();paintLog();}
 async function act(path,body={}){try{state=await api('f/battle/'+path,body);}catch(e){toast(e.message);}paint();}
 const onMode=e=>{const r=e.target?.closest?.('[name="bt-mode"]');if(r){mode=r.value==='fan'?'fan':'dj';}};
 function jump(part){
  const dest=({team:'[data-auto]',setup:state.match?'#bt-live':'[data-start]',commands:'[data-calm-key="battle-rules"]',log:'[data-log]'})[part];
  if(!dest)return;
  let el=$(dest);
  if(!el||el.hidden){
   if(part==='team'){toast('자동 영지전을 아직 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요.');return;}
   el=$('[data-join]');
  }
  if(el.tagName==='DETAILS')el.open=true;
  el.tabIndex=-1;el.focus?.({preventScroll:true});el.scrollIntoView?.({block:'start'});
 }
 const onBattleClick=e=>{
  const b=e.target?.closest?.('button');if(!b||b.disabled||!root.contains(b))return;
  if(b.dataset.jump){jump(b.dataset.jump);return;}
  if(b.dataset.act==='monsters'){void navigate?.('kiugi',{kind:'pet:1'});return;}
  if(b.closest?.('[data-auto]')&&autoClick(b))return;
  if(b.dataset.hand!==undefined){void act('hand',{hand:Number(b.dataset.hand)});return;}
  // 하나빼기(DJ 대결): 손 두 개 고르기 → [두 손 내기] · 뺄 손
  if(b.dataset.pick!==undefined){if(picked.length<2)picked.push(Number(b.dataset.pick));paint();return;}
  if(b.dataset.drop!==undefined){void act('drop',{hand:Number(b.dataset.drop)});return;}
  if(b.dataset.act==='two'){const hands=picked.slice(0,2);picked=[];void act('two',{hands});return;}
  if(b.dataset.act==='two-reset'){picked=[];paint();return;}
  if(b.dataset.answer){void act('answer',{match:b.dataset.answer,accept:b.dataset.accept==='1'});return;}
  if(b.dataset.challenge){void act('challenge',{to:b.dataset.challenge,mode});return;}
  const a=b.dataset.act;
  if(a==='join')void act('join');
  else if(a==='leave'){if(arm('leave'))void act('leave');}
  else if(a==='find')void act('find',{mode});
  else if(a==='rooms'){roomsAt=Date.now();void act('rooms');}
  else if(a==='cancel-wait')void act('cancel');
  else if(a==='fold')void act('fold');
  else if(a==='cancel-match'){if(arm('cancel-match'))void act('cancel');}
 };
 root.addEventListener('change',onMode);
 root.addEventListener('click',onBattleClick);
 paintRules();paint();
 const loading=loadAuto(true);
 if(section==='team')void loading.then(()=>{if(!stopped&&isCurrent())jump(section);});
 else if(['setup','log','commands'].includes(section))jump(section);
 const poll=async()=>{
  if(stopped)return;if(!isCurrent()||!root.isConnected){cleanup();return;}if(document.hidden)return;
  try{
   if(state.joined&&state.running&&!state.match&&Date.now()-roomsAt>15000){roomsAt=Date.now();state=await api('f/battle/rooms',{});}
   else state=await api('f/battle/state');
   if(!stopped&&isCurrent())paint();
   if(Date.now()-autoAt>15000)void loadAuto();
  }catch{}
 };
 void poll();
 const timer=setInterval(()=>void poll(),1000);
 const onVisible=()=>{if(!document.hidden)void poll();};document.addEventListener('visibilitychange',onVisible);
 function cleanup(){if(stopped)return;stopped=true;clearInterval(timer);document.removeEventListener('visibilitychange',onVisible);root.removeEventListener('change',onMode);root.removeEventListener('click',onBattleClick);}
 return cleanup;
}

// 인생게임 화면(방송 관리 창 · 콘텐츠 › 게임·이벤트 탭, 2026-11-28 계획 레인 F 과제 F1 — 플리방송 채팅 게임, 처음엔 꺼짐).
// 위에서부터: 머리(이름 · 한 줄 설명 · 켜기 스위치 — 누르면 바로 저장) → 지금 속도 카드 → 오늘(논 횟수·논 사람·계정 이은 사람·임시 캐릭터·서버 상태)
//  → "⚙ 설정" 접는 칸(쿨타임 초 · 명령어 이름) → 채팅 명령어 접는 칸 → 청취자 안내 한 줄(먼치킨.com/life 에서 번호 받아 !연결 번호).
// 화면 길(레인 D): GET /api/bot/f/life/state → {enabled, settings, pace:PaceView|null, today:{plays,people,linked,temps}, server:'ok'|'down'|'off'}.
//  PaceView(레인 E pacer.mjs snapshot) = {level:'ok'|'slow'|'slower'|'rest', cause:'dj'|'app'|'room'|null, djLeftPct, appLeftPct, resetAt, gapMs, waiting, sent, dropped, roomBusy, text}.
// 설정은 lifeSettings(약속 2-8 — 저장은 다른 기능 화면처럼 api('settings',{changes:{lifeSettings}})). 상태는 이 화면이 보일 때만 3초마다 다시 읽는다. 소리 없음.
// 위쪽 순수 함수(paceLabel·paceHtml·todayHtml·settingsHtml·cmdsHtml·guideHtml·settingsError·cmdList)는 문서 없이 돈다(노드 시험이 바로 부른다).
import {savedText} from './where-saved.js';
import {switchHtml as headSwitchHtml,paintSwitch as paintHeadSwitch,dockSwitch} from './board-kit.js';
import {mergeSettings,unsavedEdits,saveBarStatus} from './games-ui.js';
import {foldHtml,tipHtml,wireCalm,enterKey} from './calm-ui.js';

// 쿨타임(초): 약속 MIN_COOL_MS·COOL_MAX_MS(app/src/bot/life/contract.mjs — 화면 파일은 그 파일을 불러오지 못해 옮겨 적는다, 시험이 같은지 본다). 3초는 서버가 지키는 최소.
export const COOL_MIN_SEC=3,COOL_MAX_SEC=3600;
export const POLL_MS=3000;
// 설정 기본값(약속 2-8 — 엔진이 기본값을 주면 그것이 이긴다)
export const LIFE_DEFAULTS=Object.freeze({enabled:false,coolSec:3,workCmds:Object.freeze(['!일','!출근','!샤갈']),promoteCmd:'!승진',infoCmd:'!내인생',nameCmd:'!이름',linkCmd:'!연결',shopCmd:'!쇼핑',buyCmd:'!구매',loanCmd:'!대출',repayCmd:'!상환',playerCmds:Object.freeze(['!플','!플레이어']),bankerCmds:Object.freeze(['!뱅','!뱅커']),tieCmds:Object.freeze(['!타이'])});
// 명령어 칸: [설정 이름, 칸 이름, 여러 개(쉼표로 나눔)]
const CMD_FIELDS=Object.freeze([['workCmds','일하기',true],['promoteCmd','승진 심사'],['infoCmd','내 인생 보기'],['nameCmd','이름 바꾸기'],['shopCmd','쇼핑 목록'],['buyCmd','물건 사기'],['loanCmd','대출 받기'],['repayCmd','대출 갚기'],['linkCmd','계정 잇기'],['playerCmds','바카라 플레이어',true],['bankerCmds','바카라 뱅커',true],['tieCmds','바카라 타이',true]]);
const PACE_LABEL=Object.freeze({ok:'보통',slow:'조금 느리게',slower:'많이 느리게',rest:'잠시 쉼'});
const SERVER=Object.freeze({ok:['서버 연결 정상',''],down:['서버에 닿지 않아요','인생게임 서버에 잠깐 닿지 않아요. 저절로 다시 이어 봐요.'],off:['서버 연결 쉬는 중','']});

const STYLE_ID='life-style';
const CSS=`
.lf{display:grid;gap:16px;max-width:980px;color:var(--ink);word-break:keep-all;overflow-wrap:break-word}
.lf [hidden]{display:none!important}
.lf-lead{margin:0;color:var(--muted);font-size:15px;line-height:1.6}
.lf-top{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:16px;align-items:start}
.lf-card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:18px 20px;min-width:0}
.lf h2{margin:0;font-size:17px;font-weight:800}
.lf-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;min-width:0}
.lf-pill{display:inline-flex;align-items:center;border-radius:999px;padding:3px 12px;font-size:14px;font-weight:800;background:var(--good-soft);color:var(--good-ink);white-space:nowrap}
.lf-pill[data-level=slow],.lf-pill[data-level=slower]{background:var(--warn-soft);color:var(--warn-ink)}
.lf-pill[data-level=rest]{background:var(--bad-soft);color:var(--bad-ink)}
.lf-p{margin:10px 0 0;font-size:15px;line-height:1.6}
.lf-p+.lf-p{margin-top:4px}
.lf-meta{display:flex;flex-wrap:wrap;gap:6px 8px;margin-top:12px}
.lf-meta span{border:1px solid var(--line);border-radius:999px;padding:2px 10px;font-size:13px;color:var(--muted);background:var(--soft);font-variant-numeric:tabular-nums;white-space:nowrap}
.lf-meta b{color:var(--ink);font-weight:800}
.lf-hint{margin:12px 0 0;padding:10px 12px;border-radius:10px;background:var(--soft);font-size:14px;line-height:1.6}
.lf-chip{margin-left:auto;display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:2px 10px;font-size:13px;font-weight:700;border:1px solid var(--line);color:var(--muted);white-space:nowrap}
.lf-chip::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--switch-off,#7c7c84)}
.lf-chip[data-server=ok]{color:var(--good-ink)}
.lf-chip[data-server=ok]::before{background:var(--good)}
.lf-chip[data-server=down]{color:var(--bad-ink);border-color:var(--bad-line,var(--line));background:var(--bad-soft)}
.lf-chip[data-server=down]::before{background:var(--bad)}
.lf-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px}
.lf-stats>div{background:var(--soft);border-radius:12px;padding:10px 12px;min-width:0}
.lf-stats b{display:block;font-size:22px;font-weight:800;line-height:1.3;font-variant-numeric:tabular-nums}
.lf-stats span{display:block;font-size:13px;color:var(--muted);font-weight:600}
.lf-warn{margin:10px 0 0;padding:10px 12px;border-radius:10px;background:var(--bad-soft);color:var(--bad-ink);font-size:14px;line-height:1.6}
.lf-help{font-size:13px;color:var(--muted);font-weight:500;line-height:1.6}
p.lf-help{margin:10px 0 0}
.lf-note{padding:12px 16px;border-radius:12px;background:var(--soft);font-size:15px;line-height:1.6}
#lf-notes:empty{display:none}
.lf button{font:inherit;font-size:15px;min-height:40px;padding:8px 16px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font-weight:700;cursor:pointer}
.lf button.primary{background:var(--accent);border-color:var(--accent);color:var(--on-accent,#fff)}
.lf button:disabled{opacity:.55;cursor:default}
body[data-theme=on] .lf button.primary{color:#211d3b}
.lf-field{display:grid;gap:6px;margin-top:14px;min-width:0;align-content:start}
.lf-field>label,.lf-label{font-weight:700;font-size:15px}
.lf-field input{font:inherit;font-size:16px;padding:9px 12px;border:1px solid var(--field-line,var(--line));background:var(--surface);color:var(--ink);min-height:44px;max-width:100%;min-width:0}
.lf-field input[type=number]{width:120px}
.lf-row2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:0 16px}
.lf-row2 .lf-field{margin-top:10px}
.lf-row2 .lf-field>label{font-size:14px}
.lf code{font-family:inherit;font-weight:800;background:var(--soft);border:1px solid var(--line);border-radius:6px;padding:0 6px;user-select:all;white-space:nowrap}
.lf-guide{margin:0;padding:12px 16px;border-radius:12px;background:var(--soft);font-size:15px;line-height:1.7}
.lf-guide b{user-select:all}
.lf-save{display:flex;flex-wrap:wrap;align-items:center;gap:10px}
@media (max-width:560px){.lf-card{padding:16px}.lf-stats b{font-size:20px}}
`;
function ensureStyle(){if(typeof document==='undefined'||document.getElementById(STYLE_ID))return;const s=document.createElement('style');s.id=STYLE_ID;s.textContent=CSS;document.head.append(s);}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const count=v=>{const x=Number(v);return Number.isFinite(x)&&x>0?Math.trunc(x):0;};
const n=v=>count(v).toLocaleString('ko-KR');
const pct=v=>{const x=Number(v);return v!=null&&Number.isFinite(x)?`${Math.max(0,Math.min(100,Math.round(x)))}%`:'';};
const list=v=>Array.isArray(v)?v.map(x=>String(x??'')):[];
const first=(v,d)=>list(v)[0]||d;

// 속도 단계 이름
export const paceLabel=level=>typeof level==='string'&&Object.hasOwn(PACE_LABEL,level)?PACE_LABEL[level]:PACE_LABEL.ok;

// 지금 속도 카드 안쪽. pace = PaceView | null(방송 전·꺼짐이면 null → 보통)
export function paceHtml(pace,escape=esc){
 const p=pace&&typeof pace==='object'?pace:null,level=p&&Object.hasOwn(PACE_LABEL,p.level)?p.level:'ok',slow=level!=='ok';
 const lines=[];
 if(!p)lines.push('방송 중에 스푼 채팅 몫을 보면서 게임 글 속도를 저절로 맞춰요.');
 else if(!slow)lines.push('게임 결과가 바로바로 채팅에 나가요.','채팅 몫이 모자라 보이면 저절로 천천히 보내요. 후원 감사·명령어 답·인사가 늘 먼저예요.');
 else if(p.cause==='dj')lines.push(level==='rest'?`오늘 이 방송 계정이 쓸 수 있는 스푼 몫이 ${pct(p.djLeftPct)||'얼마'} 남았어요. 남은 몫은 인사·후원 감사·명령어 답에 먼저 쓰려고 게임을 잠시 쉬어요.`:`오늘 이 방송 계정이 쓸 수 있는 스푼 몫이 ${pct(p.djLeftPct)||'얼마'} 남았어요. 자정까지 고르게 나눠 쓰려고 게임 결과를 모아서 천천히 보내요.`);
 else if(p.cause==='app')lines.push(`먼치킨을 쓰는 모든 방송의 오늘 채팅 한도가 ${pct(p.appLeftPct)||'조금'} 남았어요. 인사·후원 감사가 멈추지 않게 게임이 먼저 쉬어요.`);
 else if(p.cause==='room')lines.push('방송 채팅이 몰려 스푼이 잠깐 천천히 보내 달라고 했어요. 1분쯤 게임 결과를 천천히 보내요.');
 else lines.push(String(p.text||'').trim()||'게임 결과를 천천히 보내고 있어요.');
 if(p?.roomBusy===true&&p.cause!=='room')lines.push('지금 방송 채팅이 몰려 있어요. 잠깐 천천히 보내요.');
 if(slow)lines.push('후원 감사·명령어 답·인사는 늘 먼저 나가요.');
 const meta=[];
 if(p){
  if(pct(p.djLeftPct))meta.push(['DJ 몫 남음',pct(p.djLeftPct)]);
  if(pct(p.appLeftPct))meta.push(['먼치킨 전체 남음',pct(p.appLeftPct)]);
  if(slow&&Number.isFinite(Number(p.gapMs))&&Number(p.gapMs)>0)meta.push(['게임 글 간격',`${Math.round(Number(p.gapMs)/100)/10}초`]);
  if(count(p.waiting))meta.push(['보낼 결과',`${n(p.waiting)}줄`]);
  if(p.sent!=null)meta.push(['보낸 결과',`${n(p.sent)}줄`]);
  if(count(p.dropped))meta.push(['늦어서 버린 결과',`${n(p.dropped)}줄`]);
 }
 return `<div class="lf-row"><h2>지금 속도</h2><span class="lf-pill" data-level="${level}">${escape(paceLabel(level))}</span></div>`
  +lines.map(t=>`<p class="lf-p">${escape(t)}</p>`).join('')
  +(meta.length?`<div class="lf-meta">${meta.map(([k,v])=>`<span>${escape(k)} <b>${escape(v)}</b></span>`).join('')}</div>`:'')
  // 쿨타임 안내: 이 방의 몫 때문에 느릴 때만(먼치킨 전체 몫·방송 채팅 몰림으로 쉬는 것은 이 방 쿨타임으로 풀리지 않는다)
  +(slow&&(level!=='rest'||p?.cause==='dj')?`<p class="lf-hint">느린 채로 오래 가면 아래 "설정"에서 쿨타임을 늘려 보세요. 청취자가 덜 자주 쳐서 결과 글이 줄어요.</p>`:'');
}

// 오늘 칸 안쪽. today = {plays, people, linked, temps}, server = 'ok'|'down'|'off'
export function todayHtml(today,server='',escape=esc){
 const t=today&&typeof today==='object'?today:{},sv=typeof server==='string'&&Object.hasOwn(SERVER,server)?server:'';
 const chip=sv?`<span class="lf-chip" data-server="${sv}">${escape(SERVER[sv][0])}</span>`:'';
 const cell=(v,label)=>`<div><b>${escape(n(v))}</b><span>${escape(label)}</span></div>`;
 return `<div class="lf-row"><h2>오늘</h2>${chip}</div><div class="lf-stats">${cell(t.plays,'논 횟수')}${cell(t.people,'논 사람')}${cell(t.linked,'계정 이은 사람')}${cell(t.temps,'임시 캐릭터')}</div>`
  +(sv&&SERVER[sv][1]?`<p class="lf-warn">${escape(SERVER[sv][1])}</p>`:'');
}

// 명령어 글 칸 → 목록(쉼표·빈칸으로 나눔)
export const cmdList=text=>String(text??'').split(/[\s,]+/).filter(Boolean);
// 설정 검사(약속 2-8): 쿨타임 3~3600 정수 · 명령은 ! 로 시작·빈칸 없음·서로 겹치지 않음. 괜찮으면 ''.
export function settingsError(s){
 const c=Number(s?.coolSec);
 if(!(Number.isInteger(c)&&c>=COOL_MIN_SEC&&c<=COOL_MAX_SEC))return `쿨타임을 ${COOL_MIN_SEC}~${COOL_MAX_SEC.toLocaleString('ko-KR')}초 사이 정수로 적어 주세요.`;
 const seen=new Set();
 for(const [k,label,multi]of CMD_FIELDS){
  const names=multi?list(s?.[k]):[String(s?.[k]??'')];
  if(!names.length||names.some(v=>!v))return `${label} 명령어를 적어 주세요.`;
  for(const v of names){
   if(/\s/.test(v))return `${label} 명령어에는 빈칸을 넣을 수 없어요.`;
   if(!v.startsWith('!')||v.length<2)return `${label} 명령어는 !로 시작해야 해요.`;
   if(seen.has(v))return `명령어 이름이 겹쳐요: ${v}`;
   seen.add(v);
  }
 }
 return '';
}

// "⚙ 설정" 접는 칸 안쪽(쿨타임 · 명령어 이름)
export function settingsHtml(s,escape=esc){
 const v=k=>escape(Array.isArray(s?.[k])?s[k].join(', '):s?.[k]??'');
 const field=([k,label,multi])=>`<div class="lf-field"><label for="lf-${k}">${escape(label)}</label><input id="lf-${k}" type="text" maxlength="${multi?60:20}" data-k="${k}"${multi?' data-multi':''} value="${v(k)}"></div>`;
 return `<div class="lf-field"><label for="lf-cool">쿨타임 (초)</label><input id="lf-cool" type="number" min="${COOL_MIN_SEC}" max="${COOL_MAX_SEC}" step="1" data-k="coolSec" value="${v('coolSec')}"><span class="lf-help">한 청취자가 ${escape(first(s?.workCmds,LIFE_DEFAULTS.workCmds[0]))}·바카라를 다시 하기까지 기다리는 시간이에요(둘이 함께 써요). 3초가 가장 짧고, 늘리기만 할 수 있어요.</span></div>
  <div class="lf-field"><span class="lf-label">명령어 이름 ${tipHtml('명령어는 !로 시작하고 빈칸 없이 적어요. 다른 명령어와 겹치면 안 돼요. 일하기와 바카라는 여러 이름을 쉼표로 나눠 적을 수 있어요.','명령어 이름 설명')}</span>
   <div class="lf-row2">${CMD_FIELDS.map(field).join('')}</div></div>`;
}

// 채팅 명령어 접는 칸 안쪽(저장한 이름으로)
export function cmdsHtml(s,escape=esc){
 const c=k=>`<code>${escape(s?.[k]||LIFE_DEFAULTS[k])}</code>`,cool=Number.isInteger(Number(s?.coolSec))?Number(s.coolSec):LIFE_DEFAULTS.coolSec;
 const pl=first(s?.playerCmds,'!플'),bk=first(s?.bankerCmds,'!뱅'),tie=first(s?.tieCmds,'!타이');
 // 일하기: 이름 모두 한 줄에 "또는" · 바카라: 한 쪽에 한 줄 — 첫 이름으로 보기를 들고, 다른 이름은 "또는"
 const works=(()=>{const names=list(s?.workCmds);return(names.length?names:[...LIFE_DEFAULTS.workCmds]).map(x=>`<code>${escape(x)}</code>`).join(' 또는 ');})();
 const bet=(k,d,amount,side)=>{const names=list(s?.[k]);const all=names.length?names:[d];return `<li>${all.map(x=>`<code>${escape(x)} ${amount}</code>`).join(' 또는 ')} ${side}에 걸기</li>`;};
 return `<div class="cg-cmds"><b>청취자</b><ul>
  <li>${works} 일해서 돈 벌기 · 쿨타임 ${escape(String(cool))}초</li>
  <li>${c('promoteCmd')} 승진 심사 (지금 직급에서 일을 충분히 하고 돈이 모이면)</li>
  ${bet('playerCmds',pl,'1000','플레이어')}
  ${bet('bankerCmds',bk,'전부','뱅커')}
  ${bet('tieCmds',tie,'10%','타이')}
  <li>${c('shopCmd')} 내 아이템 목록 · <code>${escape(s?.buyCmd||LIFE_DEFAULTS.buyCmd)} 1</code> 번호·종류·이름으로 사기 (전부는 싼 것부터)</li>
  <li><code>${escape(s?.loanCmd||LIFE_DEFAULTS.loanCmd)} 전부</code> 돈 빌리기 · <code>${escape(s?.repayCmd||LIFE_DEFAULTS.repayCmd)} 전부</code> 갚기 (일주일마다 이자 5% · 못 낸 이자는 더 안 늘어요)</li>
  <li><code>${escape(s?.nameCmd||LIFE_DEFAULTS.nameCmd)} 새이름</code> 캐릭터 이름 (10자까지)</li>
  <li>${c('infoCmd')} 내 직급·돈·칭호·아이템 효과 보기</li>
  <li><code>${escape(s?.linkCmd||LIFE_DEFAULTS.linkCmd)} 번호</code> 계정 잇기</li>
 </ul><p>바카라 금액은 숫자·전부·절반·N% 로 적어요. 배당은 플레이어 1배 · 뱅커 0.95배 · 타이 8배예요.</p><p>쿨타임 안에 친 일·바카라는 남은 시간을 결과 글에 한 줄로 알려 줘요.</p><p>원은 놀아서만 벌어요. 스푼·현금으로 사거나 바꿀 수 없어요.</p></div>`;
}

// 청취자 안내 한 줄
export function guideHtml(s,escape=esc){
 return `청취자 안내: <b>먼치킨.com/life</b> 에서 번호를 받아 채팅에 <code>${escape(s?.linkCmd||LIFE_DEFAULTS.linkCmd)} 번호</code> 를 치면 계정이 이어져요.`;
}

export async function render({root,api,escape=esc,head,toast=()=>{},isCurrent=()=>true,changed,saved}){
 ensureStyle();
 let [loaded,state]=await Promise.all([api('settings'),api('f/life/state').catch(()=>null)]);
 if(!isCurrent())return;
 let revision=loaded.revision,groupRevisions=loaded.groupRevisions,dirty=false,saving=false,stopped=false;
 // 기본값 ← 엔진 기본값 ← 저장한 값(설정에 아직 없으면 화면 길이 알려 준 설정)
 const draft=mergeSettings(mergeSettings(structuredClone(LIFE_DEFAULTS),loaded.defaults?.lifeSettings||{}),loaded.settings?.lifeSettings||state?.settings||{});
 let stored=structuredClone(draft);const edits=unsavedEdits(changed,saved);
 root.innerHTML=(head?head('인생게임'):'<h1>인생게임</h1>')+`<div class="lf cg-page">
  <p class="lf-lead">플리방송에서 청취자가 채팅으로 일하고 승진하는 게임이에요. 처음엔 꺼져 있어요.</p>
  ${headSwitchHtml('인생게임 쓰기',false,{attrs:'data-switch="enabled"',hint:'켜면 청취자가 채팅으로 놀 수 있어요. 누르면 바로 저장돼요.'})}
  <div id="lf-notes" aria-live="polite"></div>
  <div class="lf-top">
   <section class="lf-card lf-pace" aria-label="지금 속도" data-pace></section>
   <section class="lf-card lf-today" aria-label="오늘"><div data-today></div><p class="lf-help">임시 캐릭터는 계정을 잇지 않은 청취자의 캐릭터예요. ${savedText('이 PC에 저장되고, 계정을 이으면 그 계정으로 옮겨져요.<br>먼치킨 모바일을 쓰면 먼치킨 서버에도 저장해 이어 줘요.')}</p></section>
  </div>
  ${foldHtml('⚙ 설정',settingsHtml(draft,escape),{key:'life-settings',sub:'쿨타임 · 명령어 이름'})}
  <div class="lf-save cg-savebar" data-savebar hidden><button type="button" class="primary" data-save>저장</button><span class="lf-help" data-status aria-live="polite"></span></div>
  ${foldHtml('채팅 명령어',`<div data-cmds></div>`,{key:'life-cmds',plain:true})}
  <p class="lf-guide" data-guide></p>
 </div>`;
 wireCalm(root);
 const $=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)];
 dockSwitch(root,$('[data-switch="enabled"]')?.closest('.jf-switch'));
 const bar=$('[data-savebar]'),status=(text,busy=false)=>saveBarStatus(bar,text,{dirty,busy});
 function paintCmds(){$('[data-cmds]').innerHTML=cmdsHtml(draft,escape);$('[data-guide]').innerHTML=guideHtml(draft,escape);}
 const touch=()=>{dirty=true;edits.mark();status('저장하지 않은 변경이 있어요.');paintCmds();};
 for(const input of $$('[data-k]')){
  const k=input.dataset.k;
  input.addEventListener('input',()=>{
   if(input.type==='number')draft[k]=input.value===''?undefined:Number(input.value);
   else if('multi' in input.dataset)draft[k]=cmdList(input.value);
   else draft[k]=input.value.trim();
   touch();
  });
  // 글 칸에서 Enter = 저장(한글 조합을 마무리하는 Enter 는 넘긴다 — calm-ui.js enterKey)
  input.addEventListener('keydown',e=>{if(enterKey(e)){e.preventDefault();void save();}});
 }
 function paintSwitch(){for(const b of $$('[data-switch]'))paintHeadSwitch(b,stored.enabled===true);}
 paintCmds();paintSwitch();

 async function save(){
  if(saving)return false;
  const bad=settingsError(draft);if(bad){status(bad);toast(bad);return false;}
  saving=true;status('저장하고 있어요.',true);
  const sent=structuredClone(draft);
  try{
   const r=await api('settings',{revision,groupRevisions,changes:{lifeSettings:sent}});revision=r.revision;groupRevisions=r.groupRevisions;stored=structuredClone(sent);
   if(JSON.stringify(draft)===JSON.stringify(sent)){dirty=false;edits.clear();status('저장했어요.');}else status('저장했어요. 그 뒤에 고친 것은 아직 저장하지 않았어요.');
   paintSwitch();void refresh();return true;
  }
  catch(e){status('저장하지 못했어요.');toast(e.message);return false;}
  finally{saving=false;}
 }
 async function saveSwitch(button){
  if(saving)return;saving=true;button.disabled=true;
  const on=stored.enabled!==true,next={...structuredClone(stored),enabled:on};
  try{const r=await api('settings',{revision,groupRevisions,changes:{lifeSettings:next}});revision=r.revision;groupRevisions=r.groupRevisions;stored=next;draft.enabled=on;toast(on?'인생게임을 켰어요.':'인생게임을 껐어요.');}
  catch(e){toast(e.message);}
  finally{saving=false;button.disabled=false;paintSwitch();}
  void refresh();
 }
 $('[data-save]').addEventListener('click',()=>void save());
 for(const b of $$('[data-switch]'))b.addEventListener('click',()=>void saveSwitch(b));

 // 바뀐 칸만 다시 그린다(3초마다 같은 글이면 건드리지 않는다)
 const put=(el,html)=>{if(el&&el._lfHtml!==html){el._lfHtml=html;el.innerHTML=html;}};
 function paintLive(){
  if(stopped||!root.isConnected)return;
  const pace=state?.pace||null,card=$('[data-pace]');
  // 꺼져 있으면 속도 카드는 숨긴다(꺼진 게임에 "보통"이라고 보이지 않게)
  if(card)card.hidden=stored.enabled!==true;
  put(card,paceHtml(pace,escape));card?.setAttribute('data-level',pace?.level||'ok');
  put($('[data-today]'),todayHtml(state?.today,state?.server,escape));
  put($('#lf-notes'),stored.enabled!==true?'<div class="lf-note">인생게임이 꺼져 있어요. 오른쪽 위 "인생게임 쓰기"를 켜면 청취자가 채팅으로 놀 수 있어요.</div>':state?'':'<div class="lf-note">인생게임 상태를 아직 읽지 못했어요. 잠시 뒤에 다시 읽어요.</div>');
 }
 paintLive();
 async function refresh(){try{const next=await api('f/life/state');if(!stopped&&isCurrent()){state=next;paintLive();}}catch{}}
 // 상태는 화면이 보일 때만 3초마다
 const poll=async()=>{if(stopped)return;if(!isCurrent()||!root.isConnected){cleanup();return;}if(document.hidden)return;await refresh();};
 const timer=setInterval(()=>void poll(),POLL_MS);
 const onVisible=()=>{if(!document.hidden)void poll();};document.addEventListener('visibilitychange',onVisible);
 function cleanup(){if(stopped)return;stopped=true;clearInterval(timer);document.removeEventListener('visibilitychange',onVisible);}
 return cleanup;
}

import {badge} from './plan-ui.js';
// 명령어 모음(2026-11-07 — 보고서 12번 "DJ 설명서"): 지금 켜 둔 기능의 채팅 명령어를 한 쪽에. DJ 가 바꾼 명령어 이름 그대로(엔진 명령어 목록 GET command-help).
// "청취자가 쓰는 명령어" · "DJ·매니저가 쓰는 명령어"로 나누고 기능별로 묶는다. [방송 공지에 붙일 글 복사]·기능마다 [복사]·[인쇄]·[파일로 저장].
// 꺼 둔 기능 · 관리 점검용(연결 검사·진단·재시도…) · 호환 이름은 넣지 않는다(모두 보려면 ⋯ 메뉴 › 명령어 찾기).
// 문서 없이 도는 조각(audienceOf·manualSections·noticeText·groupText·manualHtml)은 tools/make-manual.mjs(다운로드 페이지용)와 시험이 바로 불러 쓴다.
// [인쇄]·[파일로 저장]은 data-pc-only — 먼치킨 모바일(휴대폰)에선 web.css 가 숨긴다(2026-12-12 지원 님 결정).
//  → 이 파일은 맨 위에서 화면(document·localStorage)을 만지지 않는다. calm-ui.js 는 화면을 그릴 때만 늦게 불러온다.

const ESC={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>ESC[c]);
export const MANUAL_TITLE='명령어 모음';
export const AUDIENCE=Object.freeze({listener:'청취자가 쓰는 명령어',staff:'DJ·매니저가 쓰는 명령어'});
// 관리 점검용 명령(명령어 찾기의 "관리용"과 같은 낱말 — DJ·매니저 전용 지급 명령은 남긴다)
const TOOL=/연결 검사|진단|재시도|수동 확인|대기 확인|동기화|이전 선택 방식/;
// 권한 글: DJ·매니저 쪽(DJ · DJ·매니저 · DJ · 대표 · 단축 명령어의 manager·dj) / 청취자 쪽(전체 · 청취자 · 단축 명령어의 all)
const STAFF_PERM=/^(?:DJ|dj|디제이|manager|매니저)$|^DJ\s*·/;
const LISTENER_PERM=/^(?:전체|청취자|all|누구나)/;
// 같은 일을 하는 다른 이름(!통장 = !내통장 · !산책선택1 = !산책 1): 공지에 붙일 짧은 글에서는 뺀다(표에는 남긴다)
const ALIAS=/^!\S+(?:와|과) 같은 기능|(?:와|과) 같아요\)/;

// 명령 한 줄 → 'listener' | 'staff' | 'both'(청취자가 쓰고 시작·종료는 DJ·매니저) | null(넣지 않음)
export function audienceOf(r){
 if(!r||typeof r.name!=='string'||!r.name.trim()||r.enabled===false)return null;
 const p=String(r.permission??'').trim(),preview=String(r.preview??'');
 if(p==='호환 이름 예약'||/^!선택[1-4]$/.test(r.name)||TOOL.test(preview))return null;
 if(STAFF_PERM.test(p))return'staff';
 if(LISTENER_PERM.test(p))return /DJ·매니저/.test(p)?'both':'listener';
 // '기능별 권한'(통장·룰렛·애청지수·기타 모듈): 설명에 DJ·매니저가 적혀 있거나 엔진이 staff 로 표시한 설정 명령
 return r.staff===true||/DJ·매니저|^DJ /.test(preview)?'staff':'listener';
}
// 설명 글: 단축 명령어는 DJ 가 적은 답(앞 한 줄·60자), 문구 변수는 읽기 쉬운 말로
const clip=(text,n)=>{const s=String(text||'').split('\n')[0].trim();return s.length>n?s.slice(0,n-1)+'…':s;};
export function commandPreview(r,program){
 if(program!=='bot'||globalThis.MUNCHKIN_WEB||!['shield','funding'].includes(r.page))return r.preview;
 return String(r.preview||'').replace(/DJ\s*(?:는\s*)?무료/g,'DJ는 차감 없음').replaceAll('(무료)','(차감 없음)');
}
export function describe(r){
 const raw=String(r.preview||'').replace(/\{(?:nickname|user)\}/g,'닉네임').replace(/\{tag\}/g,'고유닉');
 return r.page==='hotkeys'?(raw?'봇이 답해요: '+clip(raw,60):'봇이 정해 둔 글로 답해요'):raw;
}
// rows = 엔진 명령어 목록(command-catalog 모양). 봇 프로그램에는 그림 준비 화면이 없다.
// → {listener:[{source,rows:[{name,text,alias}]}], staff:[…], off:꺼 둔 명령 수}
export function manualSections(rows,{program='bot'}={}){
 const out={listener:[],staff:[],off:0},seen={listener:new Set(),staff:new Set()};
 const push=(side,r)=>{
  if(seen[side].has(r.name))return;seen[side].add(r.name);
  const source=String(r.source||r.page||'그 밖의 명령어');let g=out[side].find(x=>x.source===source);
  if(!g){g={source,rows:[]};out[side].push(g);}
  const bot=program==='bot'&&!globalThis.MUNCHKIN_WEB;
  const prefix=r.locked?(bot?'🔒 ':'잠김 · PLUS　'):'';
  g.rows.push({name:r.name.trim(),text:prefix+describe({...r,preview:commandPreview(r,program)}),...(bot&&r.tier?{tier:r.tier,locked:r.locked}:{}),alias:ALIAS.test(String(r.preview||''))});
 };
 for(const r of Array.isArray(rows)?rows:[]){
  if(!r||typeof r.name!=='string')continue;
  if(r.page==='catchmind'&&program==='bot')continue;
  if(r.enabled===false){if(String(r.permission)!=='호환 이름 예약')out.off++;continue;}
  const who=audienceOf(r);if(!who)continue;
  if(who!=='staff')push('listener',r);
  if(who!=='listener')push('staff',r);
 }
 return out;
}
const firstWord=name=>String(name).trim().split(/\s+/)[0];
// 방송 공지에 붙일 짧은 글: 제목 한 줄 + 기능마다 한 줄(청취자 명령어 이름만, 같은 일의 다른 이름은 빼고)
export function noticeText(sections,{title='📋 방송 명령어 (채팅에 그대로 쳐요)'}={}){
 const lines=[];
 for(const g of sections?.listener||[]){
  const names=[...new Set(g.rows.filter(r=>!r.alias&&!r.locked).map(r=>firstWord(r.name)))];
  if(names.length)lines.push(`${g.source}: ${names.join(' ')}`);
 }
 return lines.length?[title,...lines].join('\n'):'';
}
// 기능 하나 복사: 기능 이름 한 줄 + 명령마다 한 줄
export const groupText=g=>[g.source,...g.rows.map(r=>r.text?`${r.name} — ${r.text}`:r.name)].join('\n');
const groupsHtml=list=>list.map((g,i)=>`<section class="cm-group"><h3>${esc(g.source)}</h3><table><tbody>${g.rows.map(r=>`<tr><td class="cm-name"><code>${esc(r.name)}</code></td><td>${esc(r.text)}</td></tr>`).join('')}</tbody></table></section>`).join('');
// 인쇄·파일로 저장·다운로드 페이지용 한 장짜리 문서(밝은 종이 모양, 바깥 파일 없이)
export function manualHtml(sections,{title='먼치킨 '+MANUAL_TITLE,note='',stamp=''}={}){
 const part=(key)=>sections?.[key]?.length?`<h2>${esc(AUDIENCE[key])}</h2>${groupsHtml(sections[key])}`:'';
 return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>
body{margin:0;padding:28px 32px;font:14px/1.55 "Pretendard","Malgun Gothic","Apple SD Gothic Neo",sans-serif;color:#1d1a26;background:#fff;word-break:keep-all;overflow-wrap:anywhere}
h1{margin:0 0 4px;font-size:22px}p.cm-note{margin:0 0 18px;color:#5f5a6b;font-size:13px}h2{margin:22px 0 10px;padding-top:12px;border-top:2px solid #1d1a26;font-size:17px}
.cm-group{break-inside:avoid;margin:0 0 14px}.cm-group h3{margin:0 0 6px;font-size:14.5px}table{width:100%;border-collapse:collapse}td{padding:5px 8px;border-top:1px solid #e4e0ec;vertical-align:top}
td.cm-name{width:10em;white-space:nowrap}code{font:inherit;font-weight:700;color:#3a2a8c}footer{margin-top:20px;color:#8a8496;font-size:12px}
@media print{body{padding:0}h2{break-after:avoid}}
</style></head><body><h1>${esc(title)}</h1>${note?`<p class="cm-note">${esc(note)}</p>`:''}${part('listener')}${part('staff')}${stamp?`<footer>${esc(stamp)}</footer>`:''}</body></html>`;
}

// ── 화면(방송 관리 창 › 방송 중 › 명령어 모음) ──
const ensureCss=()=>{if(!document.querySelector('link[href="/bot/v/966b41f715cb/command-manual.css"]')){const l=document.createElement('link');l.rel='stylesheet';l.href='/bot/v/966b41f715cb/command-manual.css';document.head.append(l);}};
async function copy(text,toast,done){try{await navigator.clipboard.writeText(text);toast(done);}catch{toast('복사하지 못했어요. 글을 직접 골라 복사해 주세요.');}}
// 인쇄: 숨은 칸에 한 장짜리 문서를 넣고 그 칸만 인쇄한다(방송 관리 창의 메뉴·채팅 칸이 같이 나오지 않게)
function printSheet(html,toast){
 const frame=document.createElement('iframe');frame.className='cm-print-frame';frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;document.body.append(frame);
 const done=()=>setTimeout(()=>frame.remove(),1500);
 frame.addEventListener('load',()=>{try{frame.contentWindow.focus();frame.contentWindow.print();}catch{toast('인쇄 창을 열지 못했어요. [파일로 저장]한 뒤 브라우저에서 열어 인쇄해 주세요.');}done();},{once:true});
 frame.srcdoc=html;
}
function save(html){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([html],{type:'text/html'}));a.href=url;a.download='먼치킨 명령어 모음.html';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}

export async function renderManual({root,api,head,toast=()=>{},isCurrent=()=>true,navigate=null}){
 ensureCss();
 const [{tabs,foldHtml,tipHtml,wireCalm},data]=await Promise.all([import('./calm-ui.js'),api('command-help')]);
 if(!isCurrent())return;
 const app=globalThis.window?.junApp,program=app?.program||'bot';
 // 먼치킨 모바일(휴대폰 — html[data-web])엔 [인쇄]·[파일로 저장]이 없어서 소개 글도 "복사해요"만
 const web=globalThis.document?.documentElement?.hasAttribute?.('data-web')===true;
 const sections=manualSections(data?.rows,{program}),notice=noticeText(sections);
 const count=k=>sections[k].reduce((n,g)=>n+g.rows.length,0);
 const sheet=()=>manualHtml(sections,{note:'지금 켜 둔 기능의 명령어예요. 채팅에 그대로 치면 돼요.',stamp:'먼치킨 · '+new Date().toLocaleDateString('ko-KR')});
 const groups=(key)=>sections[key].length?sections[key].map((g,i)=>`<section class="cm-group"><div class="cm-head"><h3>${esc(g.source)}</h3><button type="button" class="cm-copy" data-copy-group="${key}:${i}" aria-label="${esc(g.source)} 명령어 복사">복사</button></div><div class="cm-rows">${g.rows.map(r=>`<div class="cm-row"><code>${esc(r.name)}</code><span>${r.tier?badge(r.tier)+" ":""}${esc(r.text)}</span></div>`).join('')}</div></section>`).join(''):`<p class="calm-note">${key==='listener'?'청취자가 쓰는 명령어가 아직 없어요.':'DJ·매니저가 쓰는 명령어가 아직 없어요.'} 기능을 켜면 여기에 생겨요.</p>`;
 root.innerHTML=head(MANUAL_TITLE+' '+tipHtml('지금 켜 둔 기능의 명령어만 모았어요. DJ가 바꾼 이름 그대로예요. 다른 봇의 명령어는 내 명령어 만들기에서 여러 줄을 붙여 넣고 저장해 주세요. 꺼 둔 기능과 관리 점검용 명령어는 ⋯ 메뉴 › 명령어 찾기에서 볼 수 있어요.','명령어 모음 설명'),(web?'청취자에게 알려 줄 명령어를 복사해요.':'청취자에게 알려 줄 명령어를 복사하거나 인쇄해요.'))+
  `<section class="panel cm-panel"><div class="calm-actions cm-actions"><button type="button" class="primary" data-cm="notice"${notice?'':' disabled'}>방송 공지에 붙일 글 복사</button><button type="button" data-cm="print" data-pc-only>인쇄</button><button type="button" data-cm="save" data-pc-only>파일로 저장</button><span class="calm-spacer"></span><span class="calm-tag">청취자 ${count('listener')}개 · DJ·매니저 ${count('staff')}개</span></div>`+
  (web?'':globalThis.document?.body?.classList?.contains('bot-new')?'<p class="calm-note">영지전 명령어와 지난 결과는 키우기 → 영지전에서 확인해요. 같은 시간 비교와 채팅·선물 다시보기는 기록 → 방송에서 열어요. 설정에서 방송 설정 묶음은 봇 말투와 분위기, 기록 서버 보관은 백업과 옮기기에 있어요.</p>':'<p class="calm-note">같은 시간 비교, 채팅·선물 다시보기, 방송 설정 묶음, 기록 서버 보관은 채팅 명령어 없이 화면에서 써요. 방송 요약 리포트에서 확인해 주세요.</p>')+
  (notice?foldHtml('방송 공지에 붙일 글 미리 보기',`<pre class="cm-notice">${esc(notice)}</pre><p class="calm-note">${notice.length.toLocaleString('ko-KR')}자 · 청취자 명령어 이름만 기능마다 한 줄이에요.</p>`,{key:'manual-notice',plain:true}):'')+
  (sections.off?`<p class="calm-note">꺼 둔 기능의 명령어 ${sections.off}개는 넣지 않았어요. <button type="button" class="cm-link" data-cm="all">명령어 찾기에서 모두 보기</button></p>`:'')+
  `<div class="cm-tabs"></div></section>`;
 const listener=document.createElement('div'),staff=document.createElement('div');
 listener.className=staff.className='cm-list';listener.innerHTML=groups('listener');staff.innerHTML=groups('staff');
 const t=tabs([{id:'listener',label:`청취자 (${count('listener')})`,pane:listener},{id:'staff',label:`DJ·매니저 (${count('staff')})`,pane:staff}],{key:'manual'});
 root.querySelector('.cm-tabs').append(t.bar,listener,staff);
 wireCalm(root);
 // 단추는 이 화면 칸에만 단다(#content 는 다른 화면도 쓰는 칸이라 거기에 달면 화면을 열 때마다 쌓인다)
 const panel=root.querySelector('.cm-panel');
 panel.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-cm],[data-copy-group]');if(!b)return;
  if(b.dataset.copyGroup){const [key,i]=b.dataset.copyGroup.split(':'),g=sections[key]?.[Number(i)];if(g)void copy(groupText(g),toast,`${g.source} 명령어를 복사했어요.`);return;}
  const what=b.dataset.cm;
  if(what==='notice')void copy(notice,toast,'복사했어요. 스푼 방송 공지에 붙여 넣어 주세요.');
  else if(what==='print')printSheet(sheet(),toast);
  else if(what==='save'){save(sheet());toast('명령어 모음을 파일로 저장했어요. 브라우저로 열어 인쇄할 수도 있어요.');}
  else if(what==='all')app?.tools?.show?.('commands');
 });
}

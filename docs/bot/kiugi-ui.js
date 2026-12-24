// 키우기 화면(방송 관리 창 › 키우기 — 2026-10-07, 2026-11-05 부터 자기 메뉴 묶음·왼쪽 줄 단추).
// 2026-11-15 시즌 2 "몬스터 영토전"(기획\시즌2-몬스터영토전\spec.md 4·5절): 시즌 1 의 캐릭터 만들기·상점·옷 입은 모습·칭호·펫·트릭 화면은 모두 걷어냈다.
//  탭: 보스·지도(다음 보스까지 남은 시간 · 중계 단계 고르기 + 미리 보기 · 영토 지도 참가) · 청취자 몬스터 · 설정(키우기 이름 · 키우기.com · 사탕·젤리 대결).
//  사탕·젤리 대결은 시즌 2 부터 없다(2026-11-28 — 엔진 state.bet.gone): 설정 칸·명령어 줄을 그리지 않는다.
//  보스전 보기(2026-11-18): 보스·지도 탭 보스 칸 위에 지금 판 장면(fightWatch — 엔진 fight/local 을 2초마다, 판이 없으면 칸도 없음).
//  "지도에 참가할까요?"는 시즌 2를 처음 켤 때 어느 탭에서나 맨 위에 한 번(참가 · 나중에).
// 엔진: /api/bot/f/kiugi/(state · people · boss/preview · fight/local · map · bet · forget · forget-id). 설정 저장은 다른 기능 화면과 같은 길(api('settings', {group:'kiugiSettings'})).
// 몬스터 그림은 public/kiugi/s2/ — 없으면 속성 색 동그라미(엔진 state.catalog 의 art 가 null).
import {lidHtml,recordTagOf} from './listener-id.js';
import {switchHtml as headSwitchHtml,dockSwitch,twoStep,safeStorage} from './board-kit.js';
import {tipHtml,foldHtml,wireCalm} from './calm-ui.js';
import {kiugiNameText} from './manager-note.js';
import {mapJoinText} from './map-join-text.js';
// 시즌 사이 시즌 2 안내 칸(2026-11-15 사용자 "키우기를 눌렀을 때 시즌2의 정보를 어느정도 볼 수 있게") — s2-info.js
import {s2InfoHtml,injectS2InfoCss} from './s2-info.js';
// PC 모드(2026-11-20): 가벼움·초경량이면 보스전 장면을 저절로 틀지 않는다(pc-mode.js)
import {pcEffects} from './pc-mode.js';

const STYLE_ID='kiugi-ui-style';
const CSS=`
.kg-page{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;max-width:1080px;font-size:15px;color:var(--ink);word-break:keep-all;overflow-wrap:break-word}
/* 화면은 한 칸으로 위에서 아래로 쌓는다(방송 관리 창의 예전 nav 규칙이 탭 줄을 둘째 칸으로 밀지 않게 — 2026-10-08) */
.kg-page>*{grid-column:1/-1;grid-row:auto;align-self:start;min-width:0}
.kg-page>[data-kg=onoff]:empty{display:none}
.kg-page>[data-kg=body]{display:grid;grid-template-columns:minmax(0,1fr);gap:14px}
.kg-page [hidden]{display:none!important}
/* 탭 모양은 프로그램 공통 탭(tokens.css 3. 탭 — 가로 한 줄, 넘치면 옆으로 밀어 본다) */
.kg-tabs{display:flex}
.kg-card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:18px 20px;min-width:0}
.kg-card h2{margin:0 0 6px;font-size:18px;font-weight:800}
.kg-sub{margin:0;color:var(--muted);font-size:14px;line-height:1.55}
.kg-banner{padding:12px 14px;border-radius:12px;background:var(--blue-soft);color:var(--ink);font-size:15px;line-height:1.5;margin:0}
.kg-pills{display:flex;flex-wrap:wrap;gap:6px}
.kg-pill{display:inline-flex;align-items:center;min-height:28px;padding:3px 10px;border-radius:99px;background:var(--soft);color:var(--muted);font-size:13px;font-weight:700}
.kg-pill.on{background:var(--accent-soft,var(--blue-soft));color:var(--accent)}
.kg-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px}
.kg-page .kg-btn{min-height:38px;padding:7px 14px;border:1px solid var(--btn-line,var(--line));border-radius:10px;background:var(--btn-bg,var(--surface));color:var(--btn-ink,var(--ink));font-weight:700;cursor:pointer}
.kg-page .kg-btn.primary{background:var(--accent);border-color:var(--accent);color:var(--on-accent,#fff)}
.kg-page .kg-btn.small{min-height:30px;padding:4px 10px;font-size:13px}
.kg-page .kg-btn:disabled{opacity:.5;cursor:default}
.kg-field{display:grid;gap:6px;align-content:start}
.kg-field label{font-weight:700}
.kg-field input,.kg-field textarea{min-height:38px;padding:7px 10px;border:1px solid var(--field-line,var(--line));border-radius:10px;background:var(--surface);color:var(--ink);font:inherit}
.kg-status{font-size:22px;font-weight:800;margin:4px 0 2px}
.kg-relay{display:grid;gap:6px;margin-top:10px}
/* 중계 한 줄: [동그라미] [n단계 · 이름] …… [최대 n줄]. 칸이 아주 좁으면 작은 글만 이름 아래로(동그라미 18 + 사이 10 = 28px 들여서) — 2026-11-20 */
.kg-relay label{display:flex;flex-wrap:wrap;gap:2px 10px;align-items:center;padding:8px 12px;border:1px solid var(--line);border-radius:10px;cursor:pointer}
.kg-relay label:has(input:checked){border-color:var(--accent);background:var(--blue-soft)}
/* 방송 관리 창 전역 규칙(manager.css 의 input:not([type=checkbox]) — width:100% · min-height:32px · padding)이 radio 에도 닿아 동그라미가 줄 폭을 거의 다 차지했다 — 다른 고르기 칸(.pk-radios·.sk-ui)처럼 18px 로 되돌린다 */
.kg-relay input[type=radio]{flex:none;width:18px;height:18px;min-height:0;margin:0;padding:0}
.kg-relay b{flex:1 1 auto}
.kg-relay small{color:var(--muted);margin-left:28px;white-space:nowrap}
.kg-preview{margin:12px 0 0;padding:12px 14px;border-radius:12px;background:var(--soft);display:grid;gap:4px;font-size:14px;line-height:1.5}
.kg-preview p{margin:0}
.kg-preview .kg-pre-result{margin-top:6px;padding-top:6px;border-top:1px dashed var(--line);white-space:pre-line}
.kg-chain{display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-weight:700}
.kg-mon{display:inline-grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--mon,#999);color:#fff;font-size:15px;flex:none;overflow:hidden;vertical-align:middle}
.kg-mon img{width:100%;height:100%;object-fit:contain;background:var(--surface)}
.kg-dex{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-top:10px}
.kg-dex div{display:flex;gap:8px;align-items:center;padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-size:14px}
.kg-table{width:100%;border-collapse:collapse;font-size:14px}
.kg-table th,.kg-table td{padding:8px 6px;border-bottom:1px solid var(--line);text-align:left;vertical-align:middle}
.kg-table th{color:var(--muted);font-weight:700}
.kg-empty{color:var(--muted);text-align:center;padding:18px 6px}
.kg-pager{display:flex;gap:8px;align-items:center;justify-content:center;margin-top:10px}
.kg-lead{display:inline-flex;gap:6px;align-items:center}
.kg-cmds ul{margin:0;padding-left:20px;display:grid;gap:6px;line-height:1.55}
.kg-cmds code,.kg-page code{padding:1px 6px;border-radius:6px;background:var(--soft);font-size:.95em}
.kg-log{margin:8px 0 0;padding-left:18px;color:var(--muted);font-size:14px}
/* 보스전 보기(2026-11-18): 장면은 가운데, 칸 너비 안에서 정수배 크기(fightHeight) — 둘레에 틀을 두지 않는다 */
.kg-fight{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;min-width:0}
.kg-fight-head{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center}
.kg-fight-head b{font-size:18px;font-weight:800}
.kg-fight-stage{min-width:0;line-height:0}
`;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n||0).toLocaleString('ko-KR');
const day=ms=>Number.isFinite(Number(ms))&&ms?new Date(Number(ms)).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric'}):'';
const hm=ms=>Number.isFinite(Number(ms))&&ms?new Date(Number(ms)).toLocaleTimeString('ko-KR',{timeZone:'Asia/Seoul',hour:'numeric',minute:'2-digit'}):'';
function injectStyle(){if(typeof document==='undefined'||document.getElementById(STYLE_ID))return;const s=document.createElement('style');s.id=STYLE_ID;s.textContent=CSS;document.head.append(s);}
export const TABS=Object.freeze([['boss','보스·지도'],['people','청취자 몬스터'],['settings','설정']]);
// 메뉴·화면 이름은 늘 "키우기"(2026-11-05)
export const menuName=()=>'키우기';
// 방송 공지에 적을 키우기 사이트 이름(2026-10-10 — 한글 주소)
export const KIUGI_SITE_TEXT='키우기.com';
// 속성 색(몬스터 그림이 없을 때 동그라미 — 지도 바다 파랑과 헷갈리지 않게 물만 파랑)
export const TYPE_COLORS=Object.freeze({fire:'#E8590C',water:'#1C7ED6',grass:'#2F9E44',earth:'#9C6644',wind:'#0CA678',electric:'#E0A800'});
const TYPE_ORDER=['water','fire','grass','earth','electric','wind'];
export const durationText=sec=>{const s=Math.max(0,Math.ceil(Number(sec)||0)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60;return [h?`${h}시간`:'',m?`${m}분`:'',r||!s?`${r}초`:''].filter(Boolean).join(' ');};
// 몬스터 동그라미(그림이 있으면 그림, 없으면 속성 색 + 이모지)
export function monsterBadge(m,{catalog=null,label=''}={}){
 const def=catalog?.monsters?.find(x=>x.id===(m?.sp||m?.id)),art=def?.art?.[Math.max(1,Math.min(3,Number(m?.stage)||1))-1]||null,type=m?.type||def?.type,emoji=m?.emoji||catalog?.types?.find(t=>t.id===type)?.emoji||'🐾';
 return `<span class="kg-mon" style="--mon:${TYPE_COLORS[type]||'#999'}" title="${esc(label||m?.name||def?.name||'')}${art?.soon?' (새 모습 그림은 준비 중이에요)':''}">${art?.file?`<img src="/bot/${esc(art.file)}" alt="">`:esc(emoji)}</span>`;
}
// 보스 칸 한 줄(다음 보스까지 · 지금 보스 · 끝남) — state.boss · state.running · now
export function bossStatusText(boss,{running=false,now=Date.now()}={}){
 if(!boss?.on)return'이번 시즌에는 보스가 없어요.';
 if(boss.open)return boss.open.phase==='join'?`👹 ${boss.open.boss?.name||'보스'} 등장 · 참전 ${fmt(boss.open.joined)}명`:`👹 ${boss.open.boss?.name||'보스'}와 싸우는 중`;
 if(boss.next?.at)return boss.next.at>now?`다음 보스까지 ${durationText(Math.ceil((boss.next.at-now)/60000)*60)} (${hm(boss.next.at)})`:'보스가 곧 나와요';
 return running?'보스 시계를 맞추는 중이에요':`방송을 시작하면 ${fmt(boss.rules?.firstMin??30)}분 뒤부터 ${fmt(boss.rules?.everyMin??30)}분마다 나와요`;
}
// 중계 단계 고르기(5 → 1)
export function relayRowsHtml(boss){
 const cur=Number(boss?.relay)||3;
 return `<div class="kg-relay" role="radiogroup" aria-label="보스 중계 단계">${(boss?.levels||[]).map(l=>`<label><input type="radio" name="kg-relay" value="${l.level}"${l.level===cur?' checked':''}> <b>${l.level}단계 · ${esc(l.name)}</b><small>최대 ${fmt(l.lines)}줄${l.level===3?' · 처음 값':''}</small></label>`).join('')}</div>`;
}
const RESULT_NAME={win:'성공',lose:'실패',fled:'지나감'};
// 봇 글의 채팅 나눔표(\f — 봇 outbox.mjs CHAT_BREAK, 생중계 링크는 따로 한 채팅)로 나눈 채팅들 — 미리 보기에서도 따로 한 칸씩
const chatParts=t=>String(t??'').split('\f').filter(x=>x.trim());
// 인원 버프 이름(봇 boss.mjs BUFF_NAMES 와 같게 — 기록에는 버프 인원 b 만 남는다)
const BUFF_NAME={1:'영웅 출현',2:'삼위일체',3:'삼위일체',4:'오성진',5:'오성진',6:'북두칠성',7:'북두칠성',8:'십시일반',9:'십시일반'};
// 키우기 사이트 올리기 다리(봇 프로그램 본체). 통합판·브라우저에는 없다.
// 무무 놀이 안(manager.html 끼워 넣기 — 2026-12-18)은 바깥 무무 창의 다리를 쓴다(같은 주소라 parent 를 읽을 수 있다)
const outerWindow=()=>{try{return window.parent!==window?window.parent:null;}catch{return null;}};
const fanpageBridge=()=>{if(typeof window==='undefined')return null;for(const w of [window,outerWindow()]){try{const f=w?.studioWindow?.kiugiFanpage;if(typeof f==='function')return f;}catch{}}return null;};
// 키우기 사이트 주소: https, 또는 인증서가 나오기 전 임시로 http 키우기.com(desktop/kiugi-fanpage.cjs siteBase 와 같은 규칙)
const SLUG_URL=/^(?:https:\/\/[^\s"'<>]+|http:\/\/(?:www\.)?xn--ok0bp87bn6g\.com)\/k\/[a-hjkmnp-z2-9]{8}$/;
// 퓨니코드 한 칸(xn--…)을 글자로(RFC 3492 풀기 — 화면이 브라우저라 node:url 을 쓸 수 없다). 모양이 틀리면 받은 그대로. (추억앨범 화면도 쓴다)
export function punyLabel(label){
 const raw=String(label??'');if(!/^xn--/i.test(raw))return raw;
 const input=raw.slice(4).toLowerCase(),BASE=36,TMIN=1,TMAX=26,out=[];
 const d=input.lastIndexOf('-');if(d>0)for(const ch of input.slice(0,d)){if(ch.charCodeAt(0)>=0x80)return raw;out.push(ch.charCodeAt(0));}
 const adapt=(delta,count,first)=>{delta=first?Math.floor(delta/700):delta>>1;delta+=Math.floor(delta/count);let k=0;while(delta>((BASE-TMIN)*TMAX)>>1){delta=Math.floor(delta/(BASE-TMIN));k+=BASE;}return k+Math.floor((BASE-TMIN+1)*delta/(delta+38));};
 const digit=c=>c>=48&&c<58?c-22:c>=97&&c<123?c-97:BASE;
 let n=128,i=0,bias=72;
 for(let p=d>0?d+1:0;p<input.length;){
  const old=i;let w=1;
  for(let k=BASE;;k+=BASE){if(p>=input.length)return raw;const v=digit(input.charCodeAt(p++));if(v>=BASE)return raw;i+=v*w;const t=k<=bias?TMIN:k>=bias+TMAX?TMAX:k-bias;if(v<t)break;w*=BASE-t;}
  bias=adapt(i-old,out.length+1,old===0);n+=Math.floor(i/(out.length+1));i%=out.length+1;out.splice(i++,0,n);
 }
 try{return String.fromCodePoint(...out);}catch{return raw;}
}
// 화면에 보여 줄 주소: 주소의 이름 칸(호스트)만 글자로. 실제 주소(링크)는 그대로 퓨니코드.
export function displayUrl(url){
 const m=/^(https?:\/\/)([^/?#]+)(.*)$/i.exec(String(url??''));if(!m)return String(url??'');
 return m[1]+m[2].split('.').map(punyLabel).join('.')+m[3];
}
// 본체의 올리기 상태({available,state,message,url,lastAt}) → 화면 한 줄과 주소
export function fanpageStatusView(s){
 if(!s)return{text:'키우기 사이트 올리기는 먼치킨(봇 프로그램)에서 해요.',url:null};
 if(s.available===false)return{text:String(s.message||'키우기 사이트 올리기를 준비하고 있어요.'),url:null};
 const at=Number(s.lastAt),when=Number.isFinite(at)&&at>0?new Date(at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric',hour:'numeric',minute:'2-digit'}):'';
 const url=typeof s.url==='string'&&SLUG_URL.test(s.url)?s.url:null;
 const head=s.state==='error'?'마지막 오류: ':'';
 return{text:head+String(s.message||'')+(when?` · 마지막으로 올린 때 ${when}`:'')+(url&&s.state==='off'?' · 지금은 키우기 사이트에서 내려 있어요':''),url,...(url?{display:displayUrl(url)}:{}),error:s.state==='error'};
}
// 보스전 보기(키우기.com 생중계) 올리기의 마지막 오류 → 보스 칸 상태 줄 아래 한 줄(2026-11-21 검수 오류삼킴-보고 M1 — 본체 키우기 사이트 상태의 fight: {what, message, at, stopped} | null)
//  오류가 없으면 ''(줄을 숨긴다). stopped: 서버가 그 판을 받지 않아 이번 보스전은 쉰다(다음 보스부터 다시) · 아니면 잠시 뒤에 다시
export function fightSiteText(f){
 if(!f||typeof f.message!=='string'||!f.message.trim())return'';
 const when=hm(f.at);
 return `보스전 생중계를 키우기.com 에 올리지 못했어요${when?`(${when})`:''}. ${f.message.trim()} ${f.stopped===true?'이번 보스전은 쉬고 다음 보스부터 다시 올려요.':'잠시 뒤에 다시 올려요.'}`;
}
async function copyText(text,box){
 try{await navigator.clipboard.writeText(text);return true;}catch{}
 try{box?.focus();box?.select();return document.execCommand('copy');}catch{return false;}
}
// 청취자 표 한 줄(이름은 모두 escape)
export function peopleRowHtml(p,{catalog=null}={}){
 const L=p.lead;
 return `<tr><td><button type="button" class="kg-btn small" data-card="${esc(p.tag)}" title="청취자 카드 열기">${esc(p.nickname)}</button> ${lidHtml(p.actualTag||p.tag)}</td><td>${p.siteId?esc(p.siteId):'<span class="kg-sub">없음</span>'}</td>
  <td>${L?`<span class="kg-lead">${monsterBadge(L,{catalog})} ${esc(L.name)} Lv.${fmt(L.lv)}${L.stage>1?` · ${L.stage}단계`:''} · 힘 ${fmt(L.power)}</span>`:'<span class="kg-sub">아직 없음</span>'}</td><td>${fmt(p.count)}마리</td><td>${fmt(p.nyang)}냥</td>
  <td><div class="kg-actions" style="margin:0">${p.siteId?`<button type="button" class="kg-btn small" data-forget-id="${esc(p.tag)}">아이디 지우기</button>`:''}<button type="button" class="kg-btn small" data-forget="${esc(p.tag)}">기록 지우기</button></div></td></tr>`;
}
// 시즌 끝 띠(다음 시즌 파일이 있을 때만 — 엔진 state.seasonEnd)
export function seasonEndPill(state){const se=state?.seasonEnd;if(!se||!Number.isInteger(se.daysLeft))return'';return `<span class="kg-pill${se.daysLeft<=7?' on':''}" data-kg="season-end">시즌 끝 ${se.daysLeft?`D-${fmt(se.daysLeft)}`:'D-DAY'}</span>`;}

// ── 보스전 보기(2026-11-18 — spec "흐름" 4): 보스·지도 탭 보스 칸 위에 지금 판 장면. 엔진 GET fight/local(메모리의 지금 판 — 이름표 = 스푼 닉네임, 이 PC 화면에서만)을 2초마다 읽는다.
//  모집 중 = 사건 없는 대본 + 참전 수(updateJoin) · 싸움으로 넘어가면 장면을 새로 · 땅은 오면 한 번(setLand) · 판이 없으면 장면도 칸도 없음 · 다시 보기 없음.
//  장면은 늘 하나. 탭을 떠나거나 다른 화면으로 가면 읽기를 멈추고 장면을 없앤다. 창이 숨으면 읽지 않고 장면을 쉬게 한다(돌아오면 지금 장면으로 건너뜀).
//  글꼴: 키우기.com 과 같은 도트 글꼴(장면 모듈 기본 — jsDelivr Galmuri CSS. 못 받으면 모듈이 PC 글꼴로 그린다). 그림·음악은 봇 안에 넣은 것만.
//  크기: 칸 너비와 남는 높이(avail — 화면이 알려 줌) 안에서 fightHeight 로. 싸움으로 갈아 끼우는 동안은 앞 장면 높이를 지켜 아래 칸이 튀지 않게.
//  장면을 못 띄우면 그 판은 칸 없이 두고 다음 읽기에서 다시 해 본다(까닭은 한 번만 적는다).
//  소리는 처음엔 꺼짐. DJ 가 켜면 이 창을 켜 둔 동안만 기억한다(모집 → 싸움으로 넘어가도 그대로).
//  PC 모드(2026-11-20): auto() 가 거짓이면(가벼움·초경량) 장면을 저절로 틀지 않고 [보스전 보기 ▶] 단추만 둔다(장면 모듈도 부르지 않는다).
//   누르면 그 판만 장면을 연다(모집 → 싸움으로 넘어가도, 다른 탭에 다녀와도 열린 채). 판이 끝나면 다음 판은 다시 단추부터.
//  장면 배율(2026-11-21 시즌 2 검수 S5b — 성능-보고 M4): quality() 가 값을 주면(가벼움·초경량 — fightQuality) 장면에 그리기 배율 상한(maxDpr)·입자 양(particles)을 넘긴다.
//   장면 파일(battle-scene.js — 키우기.com 사본과 같은 파일)은 고치지 않고 이미 받는 옵션만 쓴다. 값은 장면을 열 때 한 번 읽는다(모드를 바꾸면 다음 장면부터).
const FIGHT_SOUND={on:false};
// 가벼움·초경량의 보스전 장면: 키우기.com 이 약한 휴대폰에 쓰는 값 그대로(사이트 lib/boss-core.js sceneQuality 의 약한 기기 — 배율 상한 1.5 · 입자 절반). 새 숫자가 아니다.
//  모드 표(pc-modes.cjs MODE_EFFECTS)에 새 칸을 두지 않고, 보스전 장면 자동 재생이 꺼지는 모드(bossAutoplay false = 가벼움·초경량)를 따른다. 최고·균형·받기 전 → null(지금 그대로).
export const LIGHT_SCENE=Object.freeze({maxDpr:1.5,particles:0.5});
export function fightQuality(effects){return effects?.bossAutoplay===false?LIGHT_SCENE:null;}
// 장면 높이 한도(px): 칸 너비(width)와 남는 높이(avail) 안에서 320×180 의 정수배(도트가 또렷함)를 먼저. 정수배가 쓸 수 있는 높이의 3/4 에 못 미치면 남는 높이에 맞춘다(곱게 줄임).
//  아주 낮은 창에서도 1배(180)는 지킨다. 칸이 320 보다 좁으면 0(한도 없음 — 칸 너비대로).
//  정수배는 기기 픽셀로 따진다(dpr — 윈도우 배율 125% 면 512×288 CSS = 640×360 기기). 나누어떨어지지 않는 배율은 살짝 올려 준다(장면 모듈이 내림으로 배수를 센다).
export function fightHeight({width,avail=Infinity,dpr=1}={}){
 const w=Number(width)||0,r=Number(dpr)>0?Number(dpr):1;if(w<320)return 0;
 const can=Math.max(180,Math.min(Number.isNaN(Number(avail))?Infinity:Number(avail),w*9/16)),whole=Math.ceil(Math.floor(can*r/180)*180/r*1000)/1000;
 return whole>0&&whole>=can*0.75?whole:Math.floor(can);
}
// 장면에 쓸 수 있는 높이(px) = 창 높이 − 장면 윗자리(화면을 맨 위로 올렸을 때) − 장면 칸 아래끝에서 보스 줄(line) 아래끝까지.
export function fightAvail({stage,box,line=null,win=window}){
 //  윗자리 = 보이는 자리 + 위쪽 칸들이 내려간 만큼. 문서 스크롤은 <html>.scrollTop 으로 이미 들어오므로 window.scrollY 를 또 더하지 않는다(두 번 세면 내려 둔 만큼 장면이 작아진다).
 let top=stage.getBoundingClientRect().top;for(let p=stage.parentElement;p;p=p.parentElement)top+=p.scrollTop||0;
 const below=line?line.getBoundingClientRect().bottom-box.getBoundingClientRect().bottom:0;
 return win.innerHeight-top-Math.max(0,below);
}
export function fightWatch({box,api,load=()=>import('./kiugi/s2/battle/battle-scene.js'),doc=document,everyMs=2000,isCurrent=()=>true,sound=FIGHT_SOUND,avail=()=>Infinity,dpr=()=>globalThis.devicePixelRatio||1,warn=m=>console.warn(m),setEvery=setInterval,clearEvery=clearInterval,auto=()=>true,quality=()=>null}){
 let on=false,timer=null,busy=false,key='',ctl=null,gen=0,landOn=false,btn=null,stageEl=null,warned='',opened='',offered=null;
 const label=()=>{if(!btn)return;btn.textContent=sound.on?'소리 끄기':'소리 켜기';btn.setAttribute('aria-pressed',String(sound.on));};
 const drop=()=>{gen++;key='';landOn=false;btn=null;stageEl=null;const c=ctl;ctl=null;try{c?.stop();c?.destroy();}catch{}box.replaceChildren();box.hidden=true;};
 const onHide=()=>{try{ctl?.pause(doc.hidden===true);}catch{}if(!doc.hidden)void poll();};
 async function show(d,k){
  const keep=Number(stageEl?.offsetHeight)||0;
  drop();const my=gen,join=d.phase==='join';key=k;
  const head=doc.createElement('div'),name=doc.createElement('b'),stage=doc.createElement('div');
  head.className='kg-fight-head';stage.className='kg-fight-stage';name.textContent=`보스전 보기 · ${d.boss?.name||'보스'}`;
  btn=doc.createElement('button');btn.type='button';btn.className='kg-btn small';label();
  btn.onclick=()=>{sound.on=!sound.on;try{ctl?.setSound(sound.on);}catch{}label();};
  if(keep)stage.style.minHeight=keep+'px';
  head.append(name,btn);box.append(head,stage);box.hidden=!keep;stageEl=stage;// 앞 장면이 없으면 뜰 때까지 숨김(못 띄우는 동안 머리줄이 2초마다 깜빡이지 않게)
  try{
   const {playFight}=await load();if(my!==gen)return;
   const script=join?{v:1,k:d.k,boss:d.boss,appearAt:d.appearAt,joinUntil:d.joinUntil,joined:d.joined}:d.script;
   // 장면 배율(S5b): 높이 한도도 장면이 캔버스를 잴 때 쓰는 배율(화면 배율 — 상한이 있으면 그 아래)로 잰다(장면 sceneDpr 와 같은 셈)
   const q=quality()||null,sceneDpr=()=>q?.maxDpr>0?Math.min(dpr(),q.maxDpr):dpr();
   const c=await playFight(stage,script,{sound:sound.on,orientation:'landscape',maxHeight:()=>fightHeight({width:box.clientWidth,avail:avail(stage),dpr:sceneDpr()}),...(q?{maxDpr:q.maxDpr,particles:q.particles}:{}),nameOf:m=>m?.label||m?.name||'몬스터',live:{startAt:d.startAt,now:()=>Date.now()},land:d.land||null});
   if(my!==gen){try{c.stop();c.destroy();}catch{}return;}
   // 숨은 칸(너비 0)에서 뜬 장면은 칸을 보인 뒤 크기를 다시 잡는다
   ctl=c;if(box.hidden){box.hidden=false;try{c.layout?.();}catch{}}stage.style.minHeight='';landOn=Boolean(d.land);if(join)c.updateJoin(d.joined);if(sound.on!==Boolean(c.soundOn??sound.on))c.setSound(sound.on);if(doc.hidden===true)c.pause(true);
  }catch(e){if(my!==gen)return;box.replaceChildren();box.hidden=true;btn=null;stageEl=null;key='';const m='보스전 보기 장면을 띄우지 못했어요: '+(e?.message||e);if(m!==warned){warned=m;try{warn(m);}catch{}}}
 }
 // 단추 상태: 장면 대신 보스 이름과 [보스전 보기 ▶]. 누르면 그 판(id)을 열어 둔 판으로 적고, 가장 최근에 읽은 것(offered)으로 장면을 띄운다.
 function offer(d){
  drop();key='wait:'+d.id;
  const head=doc.createElement('div'),name=doc.createElement('b'),open=doc.createElement('button');
  head.className='kg-fight-head';name.textContent=d.boss?.name||'보스';
  open.type='button';open.className='kg-btn small';open.textContent='보스전 보기 ▶';
  open.onclick=()=>{const now=offered;if(!on||!now?.id)return;opened=now.id;return show(now,`${now.id}:${now.phase}`);};
  head.append(name,open);box.append(head);box.hidden=false;
 }
 async function poll(){
  if(!on||busy||doc.hidden===true)return;
  if(!isCurrent()||box.isConnected===false){stop();return;}
  busy=true;
  try{
   let d;try{d=await api('f/kiugi/fight/local');}catch{return;}
   if(!on)return;
   if(!d?.id||!(d.phase==='join'||(d.phase==='fight'&&d.script))){if(key)drop();opened='';offered=null;return;}
   if(opened&&opened!==d.id)opened='';
   if(!auto()&&opened!==d.id){offered=d;if(key!=='wait:'+d.id)offer(d);return;}
   const k=`${d.id}:${d.phase}`;
   if(k!==key)await show(d,k);
   else if(ctl&&d.phase==='join')ctl.updateJoin(d.joined);
   if(on&&ctl&&d.land&&!landOn){landOn=true;ctl.setLand(d.land);}
  }finally{busy=false;}
 }
 function start(){if(on)return Promise.resolve();on=true;doc.addEventListener?.('visibilitychange',onHide);timer=setEvery(()=>{void poll();},everyMs);return poll();}
 function stop(){if(on){on=false;if(timer!=null)clearEvery(timer);timer=null;doc.removeEventListener?.('visibilitychange',onHide);}drop();offered=null;}
 return{start,stop,poll};
}

export async function render({root,api,head,toast,isCurrent=()=>true,changed,saved,openListenerCard,navigate}){
 injectStyle();
 let state=await api('f/kiugi/state');
 const title=()=>esc(menuName(state.name));
 root.innerHTML=(head?head(title(),'청취자가 방송에서 모은 냥으로 몬스터를 키워 보스를 잡고 영토를 넓혀요.'):`<h1>${title()}</h1>`)+'<div class="kg-page"><div data-kg="onoff"></div><div data-kg="siteband"></div><div data-kg="banner"></div><nav class="kg-tabs" role="tablist" aria-label="키우기 화면"></nav><div data-kg="body"></div><div data-kg="cmds"></div></div>';
 const page=root.querySelector('.kg-page'),body=page.querySelector('[data-kg=body]'),tabsBox=page.querySelector('.kg-tabs');
 let tab=safeStorage('jun-kiugi-tab');if(!TABS.some(([k])=>k===tab))tab='boss';
 let dirty=false,stopped=false,busy=false,peopleQuery={q:'',page:1},onoffKey='',timer=null,preview=null;
 // 보스전 보기 칸(보스·지도 탭 보스 칸 위 — 판이 있을 때만 보인다)
 const fightBox=document.createElement('div');fightBox.className='kg-fight';fightBox.hidden=true;
 //  남는 높이 = 창 높이 − 장면 윗자리(맨 위로 올렸을 때) − 장면 아래 보스 칸의 "다음 보스까지" 줄까지. 보스 줄이 스크롤 없이 함께 보이게.
 const fightRoom=stage=>fightAvail({stage,box:fightBox,line:body.querySelector('[data-kg=boss-status]'),win:window});
 const fight=fightWatch({box:fightBox,api,isCurrent:()=>!stopped&&isCurrent(),avail:fightRoom,auto:()=>pcEffects().bossAutoplay!==false,quality:()=>fightQuality(pcEffects())});
 const mark=()=>{if(!dirty){dirty=true;changed?.();}};
 const clean=()=>{if(dirty){dirty=false;saved?.();}};
 const reload=async()=>{state=await api('f/kiugi/state');};
 const save=async patch=>{const value={...state.settings,...patch};await api('settings',{group:'kiugiSettings',value,groupRevisions:{kiugiSettings:state.version}});await reload();clean();paintHead();};
 const run=async(fn,done)=>{if(busy)return;busy=true;try{await fn();if(done)toast(typeof done==='function'?done():done);}catch(e){toast(e.message);}finally{busy=false;}};
 const syncSite=async()=>{const bridge=fanpageBridge();if(!bridge)return null;try{return await bridge('sync');}catch(e){return{state:'error',message:e.message};}};
 function paintHead(){
  const on=state.enabled,key=String(on);
  if(key!==onoffKey){onoffKey=key;const box=page.querySelector('[data-kg=onoff]');box.innerHTML=headSwitchHtml('키우기 쓰기',on,{attrs:'data-act="onoff"',hint:'끄면 냥을 주지 않고 채팅 명령어에도 답하지 않아요. 보스도 나오지 않아요. 기록은 그대로예요. 누르면 바로 저장돼요.'});
   const sw=box.querySelector('.jf-switch');dockSwitch(root,sw);sw.querySelector('[data-act=onoff]').onclick=()=>run(()=>save({enabled:!on}),on?'키우기를 껐어요. 냥을 주지 않아요.':'키우기를 켰어요.');}
  const s=state.season,banner=page.querySelector('[data-kg=banner]'),up=state.upcoming,map=state.map||{};
  // 시즌 사이(2026-11-15): 시즌 2 안내 칸(키우기.com 단추는 본체 다리가 있을 때만) — 시즌 2 끝(12/31) 뒤에는 예전 한 줄
  const s2=state.paused?s2InfoHtml({site:typeof window.studioWindow?.openKiugi==='function'}):null;
  if(s2)injectS2InfoCss(document);
  const pills=state.paused?(s2||`<p class="kg-banner">${up?`🐲 ${esc(up.name)} 시즌은 ${esc(day(up.startsAt))} 0시에 시작해요. 그동안은 키우기가 쉬고 냥을 주지 않아요.`:'다음 시즌을 준비하고 있어요. 새 시즌은 프로그램 업데이트로 들어와요. 그동안은 냥을 주지 않아요.'}</p>`)
   :`<div class="kg-pills"><span class="kg-pill on">${esc(s.emoji||'')} 시즌 ${esc(s.name)}</span>${s.extended?'<span class="kg-pill">연장 중 · 다음 시즌 업데이트 전까지</span>':`<span class="kg-pill">${esc(day(s.endsAt))}까지</span>`}${seasonEndPill(state)}<span class="kg-pill">몬스터 키우는 청취자 ${fmt(state.stats?.active)}명</span>${state.enabled?'':'<span class="kg-pill">꺼짐</span>'}</div>`;
  // 지도 참가 묻기(시즌 2를 처음 켤 때 한 번 — spec 5절): 키우기를 켰고 아직 답하지 않았을 때 어느 탭에서나 맨 위
  const ask=state.enabled&&map.ask?`<section class="kg-card" data-kg="map-ask"><h2>🗺 영토 지도에 참가할까요?</h2><p class="kg-sub">보스를 잡거나 영지전(방 대항전)에서 이기면 키우기.com 지도에서 우리 방송 땅이 넓어져요. 지도에는 방송 이름(DJ 닉네임)과 땅 넓이만 보여요 — 청취자 닉네임은 올라가지 않아요.</p>
   <div class="kg-actions"><button type="button" class="kg-btn primary" data-map="join">참가</button><button type="button" class="kg-btn" data-map="later">나중에</button></div></section>`:'';
  // [나중에]를 고른 방(2026-12-02 사용자 — 다시 참가하고 싶어도 단추가 보스·지도 탭 맨 아래에만 있었다): 어느 탭에서나 맨 위 한 줄 + [지도에 참가하기](아래 data-map 처리 그대로)
  const later=state.enabled&&!state.paused&&map.on&&map.answer==='later'&&!map.closed?`<p class="kg-banner" data-kg="map-later" style="margin-top:8px">🗺 아직 영토 지도에 참가하지 않았어요. 참가해야 보스를 이겼을 때 땅이 넓어지고 자동 영지전도 열려요. <button type="button" class="kg-btn small primary" data-map="join">지도에 참가하기</button></p>`:'';
  banner.innerHTML=pills+ask+later+(state.enabled&&!state.paused?`<p class="kg-banner" style="margin-top:8px">📢 방송 공지에 <b>${KIUGI_SITE_TEXT}</b> 을 입력하면 청취자가 지도와 내 몬스터를 볼 수 있어요! <button type="button" class="kg-btn small" data-act="copy-site">${KIUGI_SITE_TEXT} 복사</button></p>`:'');
  banner.querySelectorAll('[data-map]').forEach(b=>{b.onclick=()=>run(async()=>{state=await api('f/kiugi/map',{answer:b.dataset.map});paintHead();if(tab==='boss')paintBody();},b.dataset.map==='join'?()=>mapJoinText(state?.map):'나중에 보스·지도 탭에서 참가할 수 있어요.');});
  const s2Site=banner.querySelector('[data-act=s2-site]');
  if(s2Site)s2Site.onclick=()=>run(async()=>{await window.studioWindow.openKiugi();});
  const copySite=banner.querySelector('[data-act=copy-site]');
  if(copySite)copySite.onclick=()=>run(async()=>{if(!await copyText(KIUGI_SITE_TEXT))throw Error(`복사하지 못했어요. 방송 공지에 ${KIUGI_SITE_TEXT} 을 직접 적어 주세요.`);},`${KIUGI_SITE_TEXT} 을 복사했어요. 방송 공지에 붙여 넣어 주세요.`);
 }
 // 키우기 이름 겹침 띠(2026-11-07): 키우기 사이트 올리기가 409(같은 이름을 다른 DJ 가 먼저 씀)로 막혀 있으면 어느 탭에서나 맨 위에. [이름 바꾸기] = 설정 탭.
 //  같은 상태(siteNow — 30초마다 새로)로 보스 칸의 생중계 올리기 오류 한 줄(data-kg=fight-site)도 새로 한다(보스 탭일 때만 그 줄이 있다)
 //   그 줄은 role="status" 라 글이 바뀔 때만 넣는다(같은 글을 30초마다 넣으면 화면 읽기 프로그램이 되풀이해 읽는다 — 2026-11-21 마지막 검토 m4)
 let siteBandKey='',siteNow=null;
 const paintFightSite=()=>{const el=body.querySelector('[data-kg=fight-site]');if(!el)return;const t=fightSiteText(siteNow?.fight);if(el.textContent!==t)el.textContent=t;el.hidden=!t;};
 async function paintSiteBand(){
  const bridge=fanpageBridge(),box=page.querySelector('[data-kg=siteband]');if(!box)return;
  let s=null;if(bridge){try{s=await bridge('status');}catch{s=null;}}
  if(stopped)return;
  siteNow=s;paintFightSite();
  const on=s?.state==='error'&&s?.conflict===true,key=on?String(s.name||''):'';
  if(key===siteBandKey&&(on?box.firstElementChild:!box.firstElementChild))return;
  siteBandKey=key;
  box.innerHTML=on?`<p class="kg-banner kg-site-conflict" role="alert">${esc(kiugiNameText(s.name||state.name||''))} <button type="button" class="kg-btn small" data-act="rename">이름 바꾸기</button></p>`:'';
  const b=box.querySelector('[data-act=rename]');
  if(b)b.onclick=()=>{if(tab==='settings')return;if(dirty){toast('저장하지 않은 변경이 있어요. 저장하거나 버린 뒤 다시 눌러 주세요.');return;}tab='settings';safeStorage('jun-kiugi-tab',tab);paintTabs();paintBody();};
 }
 let leaveArmed={tab:'',at:0};
 function paintTabs(){tabsBox.innerHTML=TABS.map(([k,l])=>`<button type="button" role="tab" data-tab="${k}" aria-selected="${k===tab}">${l}</button>`).join('');tabsBox.querySelectorAll('[data-tab]').forEach(b=>{b.onclick=()=>{const next=b.dataset.tab;if(next===tab)return;if(dirty&&!(leaveArmed.tab===next&&Date.now()-leaveArmed.at<4000)){leaveArmed={tab:next,at:Date.now()};toast('저장하지 않은 변경이 있어요. 한 번 더 누르면 버리고 옮겨요.');return;}leaveArmed={tab:'',at:0};clean();tab=next;safeStorage('jun-kiugi-tab',tab);paintTabs();paintBody();};});}
 // 청취자가 쓰는 명령어 상자(접는 칸)
 function paintCmds(){
  const n=esc(state.name),betOn=state.settings?.bet?.enabled!==false&&state.bet?.gone!==true,W=state.rules?.walk||{},B=state.rules?.boss||{},M=state.rules?.monster||{};
  const cmdsBox=page.querySelector('[data-kg=cmds]');
  cmdsBox.innerHTML=`<details class="calm-fold kg-cmds-fold" data-calm-key="kiugi-cmds"><summary><span>청취자가 쓰는 명령어</span><span class="calm-sub">!산책 · !몬스터 · !훈련 · !대표 · !참전 · !냥 …</span></summary><div class="calm-fold-body"><section class="kg-cmds"><ul>
   ${state.walk!==false?`<li><code>!산책</code> 몬스터 산책 — 한 사람 ${esc(durationText(W.cooldownSec??600))}에 한 번. 훈련(대표 경험치)·냥 줍기·몬스터 만남·승부·갈림길·반짝이는 알. 첫 산책은 꼭 몬스터를 만나요 · <code>!산책 불</code> 속성 길(그 속성 몬스터를 자주 만나요) · 만남·승부·갈림길은 ${esc(durationText(W.choiceSec??60))} 안에 <code>!산책 1</code> · <code>!산책 2</code></li>`:''}
   <li><code>!몬스터</code> 내 몬스터 보기(도감 수·진화까지 경험치도 보여 줘요 · <code>!${n}</code> 도 같아요)</li>
   <li><code>!훈련 500</code> 냥 500으로 대표 몬스터 경험치 500 · <code>!훈련 홍룡이 500</code> · <code>!훈련 불 500</code> 처럼 몬스터를 골라도 돼요(냥 1 = 경험치 1) · 언제든 · 2단계 ${fmt(M.stageExp?.[1]??4500)} · 3단계 ${fmt(M.stageExp?.[2]??14000)}</li>
   <li><code>!대표 이름</code> 보스·영지전에 나갈 대표 몬스터 바꾸기</li>
   <li><code>!참전</code> 방송 시작 ${fmt(B.firstMin??30)}분 뒤부터 ${fmt(B.everyMin??30)}분마다 보스가 나오면 ${esc(durationText(B.joinSec??60))} 안에 — 내 대표 몬스터로 싸워요(10명보다 적으면 인원 버프 · 혼자면 영웅 출현 · 아무도 참전하지 않으면 보스가 그냥 지나가요)</li>
   <li><code>!냥</code> 가진 냥 보기</li>${betOn?`<li><code>!사탕 100</code> · <code>!젤리 100</code> 사탕·젤리 대결 — 판이 열리면 ${esc(durationText(state.rules?.bet?.joinSec??60))} 동안 가진 냥을 한 팀에 걸어요(${fmt(state.rules?.bet?.min??10)}냥부터)</li>`:''}
   <li><code>!아이디 밤톨</code> 키우기 사이트 아이디 만들기(시즌이 바뀌어도 그대로, 사이트에는 <b>밤톨#${n}</b>) · <code>!아이디</code> 내 아이디 보기 · <code>!아이디 삭제</code> 지우기 · <code>!아이디변경 바보</code> 바꾸기</li></ul>
   <p class="kg-sub" style="margin-top:8px">냥은 채팅·좋아요·출석·후원·하트지원으로 모아요. 스푼·하트지원으로 받은 냥(💝 닉네임님 +200냥)은 30초마다 모아서 한 번에 알려요. 냥은 현금·스푼으로 바꿀 수 없고 청취자끼리 주고받지 않아요. 기록은 이 PC에 있어요(키우기.com 에는 청취자가 직접 만든 아이디와 몬스터 종류·단계·레벨만 올라가요. 스푼 닉네임은 올리지 않아요).</p></section></div></details>`;
  wireCalm(cmdsBox);
 }
 function paintBody(){
  preview=null;if(tab!=='boss')fight.stop();
  const fn=({boss:paintBoss,people:paintPeople,settings:paintSettings})[tab];
  try{Promise.resolve(fn()).catch(e=>toast(e.message));}catch(e){toast(e.message);}
 }
 // ── 보스·지도 ──
 function paintBoss(){
  const b=state.boss||{},map=state.map||{},cat=state.catalog,now=Date.now();
  if(state.paused||!b.on){body.innerHTML=`<section class="kg-card"><h2>👹 보스 토벌</h2><p class="kg-sub">${state.paused?'시즌이 시작되면 방송 시작 30분 뒤부터 30분마다 보스가 나와요.':'이번 시즌에는 보스가 없어요.'}</p></section>${dexHtml(cat)}`;fight.stop();return;}
  const log=(b.log||[]).map(x=>`<li>${esc(day(x.at))} ${esc(hm(x.at))} · ${esc(cat?.types?.find(t=>t.id===x.boss)?.emoji||'')} ${esc(cat?.types?.find(t=>t.id===x.boss)?.name||'')} 보스 · 참전 ${fmt(x.n)}명${x.solo?' · DJ 혼자(땅 그대로)':''}${BUFF_NAME[x.buff]?` · ${esc(BUFF_NAME[x.buff])}`:''} · ${esc(RESULT_NAME[x.result]||'')}</li>`).join('');
  // 글자만(아래에서 한 번 esc 한다)
  const mapLine=!map.on?'':map.answer==='join'?(map.closed?'이번 시즌 영토 지도는 끝났어요'
    :map.joined?`참가했어요${map.auto?'(방 대항전에 신청해 둔 방이라 저절로)':''}${Number.isFinite(map.pct)?` · 지금 지도의 ${map.pct}%`:''}${map.error?` · ${map.error}`:''}`
    :map.server?`참가 신청을 보내는 중이에요${map.error?` (${map.error})`:''}`:'참가했어요 · 지도 서버를 준비하고 있어요(열리면 저절로 이어져요)')
   :map.answer==='later'?'아직 참가하지 않았어요':'아직 답하지 않았어요';
  body.innerHTML=`<section class="kg-card"><h2>👹 보스 토벌 ${tipHtml(`스푼 방송 시작 시각부터 ${fmt(b.rules?.firstMin??30)}분 뒤부터 ${fmt(b.rules?.everyMin??30)}분마다 한 번 보스가 나와요(2시간 방송이면 3번 · 먼치킨을 늦게 켜도 시각 기준). 방송을 끄고 ${fmt(b.rules?.mergeMin??30)}분 안에 다시 켜면 같은 방송으로 봐요. 보스는 날마다 조금씩 세져요(오늘 ${fmt(b.stage??0)}일째 보스). 우리 팀보다 세지는 않아요. 청취자가 !참전 하면 ${durationText(b.rules?.joinSec??60)} 뒤 대표 몬스터로 싸워요. 10명보다 적으면 인원 버프(혼자 영웅 출현 · 2~3명 삼위일체 · 4~5명 오성진 · 6~7명 북두칠성 · 8~9명 십시일반)를 받아요(갓 만난 아주 약한 몬스터는 버프 인원에 세지 않고 버프도 받지 않아요). 보스는 센 몬스터를 더 자주 노려요. 보스 체력이 절반 아래로 떨어지면 예고 뒤 모두를 때리는 광역기를 한 번 써요(그 전에 쓰러뜨리면 없어요). 아무도 참전하지 않으면 보스가 그냥 지나가요(땅은 그대로예요). 이기면 참전한 몬스터 경험치 +${fmt(b.rules?.winExp??120)}, 져도 +${fmt(b.rules?.loseExp??60)}. 지도에 참가했으면 이기면 땅이 늘고, 지면 줄어요(하루 첫 실패만). 청취자 없이 DJ 혼자 싸운 판은 경험치만 받고 땅은 그대로예요. 그날 첫 승리는 땅 4배, 둘째는 2배예요.`,'보스 규칙')}</h2>
   <p class="kg-status" data-kg="boss-status">${esc(bossStatusText(b,{running:state.running,now}))}</p>
   <p class="kg-sub" data-kg="fight-site" role="status"${fightSiteText(siteNow?.fight)?'':' hidden'}>${esc(fightSiteText(siteNow?.fight))}</p>
   <h3 style="margin:14px 0 0;font-size:16px">채팅 중계 ${tipHtml(`전투 결과는 같고, 채팅에 몇 줄로 보여 줄지만 달라요. ${fmt(b.rules?.lineSec??4)}초에 한 줄씩 올라가요.`,'중계 단계')}</h3>
   ${relayRowsHtml(b)}
   <div class="kg-actions"><button type="button" class="kg-btn" data-act="preview">미리 보기</button><span class="kg-sub">가짜 전투로 고른 단계 모양을 보여 줘요(채팅에는 보내지 않아요)</span></div>
   <div data-kg="preview"></div>
   ${log?`<h3 style="margin:14px 0 0;font-size:16px">최근 보스</h3><ul class="kg-log">${log}</ul>`:''}</section>
   ${map.on?`<section class="kg-card"><h2>🗺 영토 지도</h2><p class="kg-sub">${esc(mapLine)}</p>${map.answer!=='join'?'<div class="kg-actions"><button type="button" class="kg-btn primary" data-map2="join">지도에 참가하기</button></div>':''}</section>`:''}
   ${dexHtml(cat)}`;
  body.prepend(fightBox);void fight.start();
  wireCalm(body);
  body.querySelectorAll('input[name=kg-relay]').forEach(r=>{r.onchange=()=>run(async()=>{await save({boss:{relay:Number(r.value)}});if(preview)await showPreview();},`보스 중계를 ${r.value}단계로 바꿨어요.`);});
  body.querySelector('[data-act=preview]').onclick=()=>run(showPreview);
  body.querySelector('[data-map2]')?.addEventListener('click',()=>run(async()=>{state=await api('f/kiugi/map',{answer:'join'});paintHead();paintBoss();},()=>mapJoinText(state?.map)));
 }
 async function showPreview(){
  const level=Number(body.querySelector('input[name=kg-relay]:checked')?.value)||state.boss?.relay||3;
  preview=await api('f/kiugi/boss/preview',{level});
  const box=body.querySelector('[data-kg=preview]');if(!box)return;
  box.innerHTML=`<div class="kg-preview" aria-label="${esc(preview.level)}단계 미리 보기"><p class="kg-sub">${esc(preview.level)}단계 · ${esc(preview.name)} — 채팅에 이렇게 올라가요</p>${chatParts(preview.intro).map(t=>`<p style="white-space:pre-line">${esc(t)}</p>`).join('')}${preview.lines.flatMap(chatParts).map(l=>`<p>${esc(l)}</p>`).join('')}<p class="kg-pre-result">${esc(preview.result.join('\n'))}</p></div>${(preview.share||[]).length?`<div class="kg-preview" aria-label="내 몫 미리 보기"><p class="kg-sub">그 뒤 이어서 — 내 몫 채팅</p><p style="white-space:pre-line">${esc(preview.share.join('\n'))}</p></div>`:''}`;
 }
 // 몬스터 도감(속성 고리 + 몬스터 목록 — 그림이 없으면 속성 색 동그라미)
 function dexHtml(cat){
  if(!cat)return'';
  const t=id=>cat.types.find(x=>x.id===id);
  const chain=[...TYPE_ORDER,TYPE_ORDER[0]].map(id=>`${esc(t(id)?.emoji||'')} ${esc(t(id)?.name||id)}`).join(' <span class="kg-sub">›</span> ');
  return `<section class="kg-card"><h2>📖 몬스터 도감 ${tipHtml('왼쪽이 오른쪽에 강해요. 강한 쪽으로 공격하면 1.5배, 약한 쪽이면 0.75배예요. 보스가 나오면 약점 속성을 채팅으로 알려 줘요.','속성 상성')}</h2><p class="kg-chain">${chain}</p>
   <div class="kg-dex">${cat.monsters.map(m=>`<div>${monsterBadge({sp:m.id,type:m.type,stage:1},{catalog:cat})}<span>${esc(m.name)}${m.rare?' <span class="kg-sub">드묾</span>':''}</span></div>`).join('')}</div></section>`;
 }
 // ── 청취자 몬스터 ──
 const openCardOf=tag=>{try{(window.junApp?.openCard||((t)=>openListenerCard?.({api,toast,tag:t,navigate})))(tag);}catch(e){toast(e.message);}};
 async function paintPeople(){
  body.innerHTML=`<section class="kg-card"><h2>청취자 몬스터 ${tipHtml('몬스터를 가졌거나 !아이디 로 아이디를 만든 청취자예요. 대표 몬스터 힘이 센 차례로 보여요.')}</h2>
   <div class="kg-actions" style="margin-top:0"><input type="search" data-kg="q" placeholder="닉네임·jl 번호·아이디 찾기" aria-label="청취자 찾기" value="${esc(peopleQuery.q)}" style="flex:1 1 220px"><button type="button" class="kg-btn" data-act="find">찾기</button></div>
   <div style="overflow-x:auto;margin-top:8px"><table class="kg-table"><thead><tr><th>청취자</th><th>사이트 아이디</th><th>대표 몬스터</th><th>몬스터</th><th>냥</th><th></th></tr></thead><tbody data-kg="rows"><tr><td colspan="6" class="kg-empty">불러오는 중이에요</td></tr></tbody></table></div><div class="kg-pager" data-kg="pager"></div>
   ${foldHtml('아이디·기록 지우기 안내',`<p class="kg-sub">사이트 아이디는 청취자가 방송에서 <b>!아이디 이름</b>으로 직접 만들어요(한 사람 한 아이디, 시즌이 바뀌어도 그대로). 어울리지 않는 아이디는 "아이디 지우기"로 지워 주세요(지운 아이디는 이번 시즌에 누구도 다시 만들 수 없어요). "기록 지우기"는 이 청취자의 키우기 기록(냥·몬스터)만 지워요. 청취자가 기록을 지워 달라고 하면 이름을 눌러 청취자 카드의 "이 청취자 기록 모두 지우기"를 써 주세요.</p>`,{key:'kiugi-people-help',plain:true})}</section>`;
  wireCalm(body);
  const q=body.querySelector('[data-kg=q]');q.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){peopleQuery={q:q.value.trim(),page:1};void loadPeople();}};
  body.querySelector('[data-act=find]').onclick=()=>{peopleQuery={q:q.value.trim(),page:1};void loadPeople();};
  await loadPeople();
 }
 async function loadPeople(){
  const rows=body.querySelector('[data-kg=rows]');if(!rows)return;
  let d;try{d=await api(`f/kiugi/people?q=${encodeURIComponent(recordTagOf(peopleQuery.q))}&page=${peopleQuery.page}`);}catch(e){rows.innerHTML=`<tr><td colspan="6" class="kg-empty">${esc(e.message)}</td></tr>`;return;}
  if(stopped||tab!=='people')return;
  rows.innerHTML=d.rows.length?d.rows.map(p=>peopleRowHtml(p,{catalog:state.catalog})).join(''):`<tr><td colspan="6" class="kg-empty">${peopleQuery.q?'찾는 청취자가 없어요.':'아직 몬스터를 가진 청취자가 없어요. 청취자가 방송에서 !산책 을 치면 여기 보여요.'}</td></tr>`;
  const pager=body.querySelector('[data-kg=pager]');
  pager.innerHTML=d.pages>1?`<button type="button" class="kg-btn small" data-page="${d.page-1}"${d.page<=1?' disabled':''}>이전</button><span>${fmt(d.page)} / ${fmt(d.pages)} · ${fmt(d.total)}명</span><button type="button" class="kg-btn small" data-page="${d.page+1}"${d.page>=d.pages?' disabled':''}>다음</button>`:d.total?`<span>${fmt(d.total)}명</span>`:'';
  pager.querySelectorAll('[data-page]').forEach(b=>{b.onclick=()=>{peopleQuery.page=Number(b.dataset.page)||1;void loadPeople();};});
  rows.querySelectorAll('[data-card]').forEach(b=>{b.onclick=()=>openCardOf(b.dataset.card);});
  rows.querySelectorAll('[data-forget-id]').forEach(b=>twoStep(b,'한 번 더 누르면 아이디를 지워요',()=>run(async()=>{await api('f/kiugi/forget-id',{tag:b.dataset.forgetId});await reload();await loadPeople();},'아이디를 지웠어요. 다음 올림에서 사이트에서 빠져요.')));
  rows.querySelectorAll('[data-forget]').forEach(b=>twoStep(b,'한 번 더 누르면 지워요',()=>run(async()=>{await api('f/kiugi/forget',{tag:b.dataset.forget,confirm:'지우기'});await reload();await loadPeople();},'키우기 기록을 지웠어요.')));
 }
 // ── 설정(키우기 이름 · 키우기.com · 사탕·젤리 대결) ──
 //  키우기.com 올리기는 늘 켜져 있다(2026-11-19 사용자 — 스위치 없음): 올리기 상태 한 줄과 아이디 금지어만
 async function paintSettings(){
  const st=state.settings||{},fp=st.fanpage||{},betOn=st.bet?.enabled!==false,bet=state.bet||{},log=bet.log||{},betGone=bet.gone===true;
  body.innerHTML=`<section class="kg-card"><h2>키우기 이름 ${tipHtml(`청취자 아이디 뒤에 붙는 이름이에요(예: 밤톨#${state.name}). 채팅 !${state.name} 은 !몬스터 와 같아요. 띄어쓰기 없이 한글·영문·숫자 8자까지.`)}</h2>
   <div class="kg-field" style="max-width:360px"><label for="kg-name">이름</label><input id="kg-name" maxlength="8" value="${esc(state.name)}" autocomplete="off"></div>
   <div class="kg-actions"><button type="button" class="kg-btn primary" data-act="save-name">이름 저장</button><span class="kg-sub" data-kg="status"></span></div></section>
   <section class="kg-card"><h2>키우기.com ${tipHtml('청취자가 만든 아이디와 몬스터(종류·단계·레벨), 보스전이 저절로 올라가요. 스푼 닉네임은 올리지 않아요.')}</h2>
   <p class="kg-sub" data-kg="site-status"></p>
   <div class="kg-field" style="margin-top:12px"><label for="kg-banned">아이디 금지어 ${tipHtml(`기본 금지어 ${fmt(state.bannedDefaultCount)}개는 늘 막아요. 더 막을 낱말을 띄어쓰기나 쉼표로 적어 주세요.`)}</label><textarea id="kg-banned" rows="2">${esc((fp.bannedWords||[]).join(' '))}</textarea></div>
   <div class="kg-actions"><button type="button" class="kg-btn" data-act="save-banned">금지어 저장</button></div></section>
   ${betGone?'':`<section class="kg-card"><h2>🍬🍮 사탕·젤리 대결 ${tipHtml('2시간에 10번쯤 판이 저절로 열려요. 청취자가 !사탕 100 · !젤리 100 처럼 냥을 걸고, 이긴 팀이 진 팀의 냥을 건 만큼 나눠 가져요.')}</h2>
   <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-act="bet"${betOn?' checked':''}> 사탕·젤리 대결 쓰기</label>
   <p class="kg-sub" style="margin-top:8px">${bet.open?'지금 판이 열려 있어요.':bet.nextAt?`다음 판 ${esc(hm(bet.nextAt))}쯤`:'방송 중에 저절로 열려요.'}${log.total?` · 최근 ${fmt(log.total)}판 사탕팀 ${fmt(log.wins?.candy)}승 · 젤리팀 ${fmt(log.wins?.jelly)}승`:''}</p>
   <div class="kg-actions"><button type="button" class="kg-btn" data-act="bet-now"${!betOn||!state.running||bet.open?' disabled':''}>지금 한 판 열기</button></div></section>`}`;
  wireCalm(body);
  const name=body.querySelector('#kg-name'),status=body.querySelector('[data-kg=status]');
  name.oninput=()=>{mark();status.textContent='저장하지 않은 변경이 있어요';};
  body.querySelector('[data-act=save-name]').onclick=()=>run(async()=>{await save({character:{name:name.value.trim()||'DJ'}});paintCmds();await paintSettings();
   const s=await syncSite();if(s?.state==='error')throw Error('이름은 저장했어요. 키우기 사이트에는 올리지 못했어요: '+String(s.message||''));},'키우기 이름을 저장했어요.');
  body.querySelector('[data-act=save-banned]').onclick=()=>run(async()=>{const words=body.querySelector('#kg-banned').value.split(/[\s,，、]+/).filter(Boolean);await save({fanpage:{...fp,bannedWords:words}});await paintSettings();},'아이디 금지어를 저장했어요.');
  const betBox=body.querySelector('[data-act=bet]');if(betBox)betBox.onchange=e=>run(async()=>{await save({bet:{enabled:e.target.checked}});paintCmds();await paintSettings();},e.target.checked?'사탕·젤리 대결을 켰어요.':'사탕·젤리 대결을 껐어요.');
  const now=body.querySelector('[data-act=bet-now]');if(now)twoStep(now,'한 번 더 누르면 대결을 열어요',()=>run(async()=>{state=await api('f/kiugi/bet',{});await paintSettings();},'사탕·젤리 대결을 열었어요.'));
  const bridge=fanpageBridge(),box=body.querySelector('[data-kg=site-status]');
  let s=null;if(bridge){try{s=await bridge('status');}catch{s=null;}}
  if(stopped||tab!=='settings'||!box.isConnected)return;
  const v=fanpageStatusView(bridge?s:null);box.innerHTML=esc(v.text)+(v.url?` · <a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.display||v.url)}</a>`:'');
 }
 paintHead();paintTabs();paintBody();paintCmds();void paintSiteBand();
 // 보스 칸 남은 시간·참전 수는 30초마다 다시(다른 탭이면 띠만)
 timer=setInterval(async()=>{if(stopped||!isCurrent()){clearInterval(timer);stopped=true;fight.stop();return;}if(busy||dirty)return;try{await reload();paintHead();if(tab==='boss'){const el=body.querySelector('[data-kg=boss-status]');if(el)el.textContent=bossStatusText(state.boss,{running:state.running,now:Date.now()});}void paintSiteBand();}catch{}},30000);
 return()=>{stopped=true;if(timer)clearInterval(timer);fight.stop();};
}

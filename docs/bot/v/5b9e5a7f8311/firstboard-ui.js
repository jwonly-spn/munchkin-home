// 최초 박제판 화면(방송 관리 창 'firstboard', 2026-10-27). 엔진: src/bot/features/firstboard.mjs · 그리기: firstboard-draw.js · 배사 일꾼: firstboard-agent.js
// 두 가지 모드: [이름 넣기](방송 중 — 칸을 눌러 이름 적기·최근 후원에서 골라 넣기·"어느 칸?" 답하기) · [칸 고치기](그림 위를 끌어 칸 만들기·옮기기·크기·스티커 이름·스푼 수·글자 모양).
// 이름은 적는 즉시 저장(엔진). 칸 고치기는 [저장]을 눌러야 저장(그 전에 다른 화면으로 가면 방송 관리 창이 묻는다).
// 2026-11-07 화면 정리(사용자 "그림 위 글씨가 가득·칸마다 2~3줄·카드가 길게 쌓임"): 이름 넣기 그림은 작은 번호표 + 적힌 이름만,
//  오른쪽은 한 줄 목록 + 작은 탭(칸과 이름 · 최근 후원 · 채팅 · ⚙ 설정), 종료 날짜는 그림 위 줄의 "D-23 · 11월 30일 종료 ✎".
//  칸 고치기는 맨 위 저장 줄 + 고른 칸 + 작은 탭(칸 만들기 · 글자 모양 · 판). 긴 설명은 ⓘ.
// 하찌 칸(2026-11-07 사용자 "하찌도 들어가야 하는데 스푼 갯수 밖에 입력이 안돼"): 칸마다 [스푼|하찌] — 하트지원 n개는 n하찌 칸에(엔진 features/firstboard.mjs).
// 박제판 지우기(같은 날 "삭제하는 버튼이 아무리 찾아도 안보여"): ⚙ 설정 탭·판 탭 맨 아래 빨간 [박제판 지우기] + 확인 창(calm-ui.js confirmBox — dialogs.js 는 송출 전용이라 봇에 없다).
// ctx = {root,api,escape,num,head,toast,isCurrent,navigate,changed,saved}
import {savedText,dragText} from './where-saved.js';
// 휴대폰(먼치킨 모바일)에서는 마우스로 끄는 대신 손가락으로 긋는다 — 같은 뜻의 손가락 글로(2026-12-12 사용성 점검 28번)
const fingerText=t=>dragText(t,String(t).replace(/끌어서/g,'손가락으로 그어서').replace('칸을 끌어 옮기고','칸을 손가락으로 옮기고').replace('빈 곳을 끌면','빈 곳을 그으면'));
import {ensureStyles,ensureFeatureStyle,switchHtml,paintSwitch,poller,twoStep,ago,safeStorage} from './board-kit.js';
import {loadImage,drawNames,renderBoard,toBlob,fileName,readyFont,slotNumbers,fontLabel,FONT_LABEL,FONT_FAMILY,SYS_FONT_RE,STYLE_DEFAULTS} from './firstboard-draw.js';
import {runBackgroundJob} from './firstboard-agent.js';
import {tipHtml,wireCalm,confirmBox,enterKey} from './calm-ui.js';
import {later,UNDO_TEXT} from './undo-band.js';

const STYLE_ID='firstboard-style';
// 올리는 그림: 9MB·긴 쪽 4000px 까지는 그대로, 넘으면 긴 쪽 3000px JPEG 로 줄인다(엔진 한도 ART_MAX 12M 글자 ≈ 9MB)
export const ART_BYTES_MAX=8.5*1024*1024,ART_SIDE_MAX=4000,ART_SIDE_SHRINK=3000;
const STYLE_TEXT=`
.fb .fb-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.fb .fb-boards{display:flex;flex-wrap:wrap;align-items:center;gap:6px;flex:1;min-width:0}
.fb .fb-boards button{border:1px solid var(--line);background:var(--surface);border-radius:999px!important;padding:4px 12px;min-height:34px;font-size:14px;font-weight:600;color:var(--ink)}
.fb .fb-boards button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.fb .fb-boards button .fb-on{margin-left:4px;font-size:12px}
.fb .fb-boards .fb-add{border-style:dashed;color:var(--accent)}
.fb .fb-main{display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,380px);gap:12px;margin-top:10px;align-items:start}
@media (min-width:1600px){.fb .fb-main{grid-template-columns:minmax(0,1fr) minmax(340px,440px)}}
@media (max-width:1000px){.fb .fb-main{grid-template-columns:minmax(0,1fr)}}
.fb .fb-modes{display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap;align-items:center}
.fb .fb-modes>button{border:1px solid var(--line);background:var(--soft);border-radius:10px!important;padding:6px 14px;min-height:36px;font-size:14px;font-weight:700;color:var(--muted)}
.fb .fb-modes>button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.fb .fb-modes .fb-hint{font-size:13px;color:var(--muted);flex:1 1 160px;min-width:0}
.fb .fb-hint{font-size:12.5px;color:var(--muted);font-weight:500}
.fb .fb-wrap{display:flex;justify-content:center;background:repeating-conic-gradient(var(--soft) 0 25%,var(--surface) 0 50%) 0 0/18px 18px;border-radius:10px;padding:10px}
.fb .fb-stage{position:relative;display:inline-block;max-width:100%;line-height:0;touch-action:none}
.fb .fb-stage img{display:block;max-width:100%;max-height:calc(64vh / var(--page-zoom,1));user-select:none;-webkit-user-drag:none;border-radius:4px}
.fb .fb-stage canvas,.fb .fb-boxes{position:absolute;inset:0;width:100%;height:100%}
.fb .fb-stage canvas{pointer-events:none}
.fb .fb-box{position:absolute;border:2px solid transparent;border-radius:4px;cursor:pointer;box-sizing:border-box}
.fb .fb-names .fb-box:hover{border-color:rgba(98,88,232,.6);border-style:dashed}
.fb .fb-box.fb-sel{border-color:#ff8a00!important;border-style:solid!important;box-shadow:0 0 0 2px rgba(255,138,0,.25)}
.fb .fb-num{position:absolute;left:0;top:0;transform:translate(-35%,-40%);min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:#5b4fe0;color:#fff;font:700 12px/20px system-ui,'Malgun Gothic',sans-serif;text-align:center;box-shadow:0 1px 3px #0004;pointer-events:none;letter-spacing:0}
.fb .fb-box.fb-filled .fb-num{background:#8a84c9}
.fb .fb-box.fb-sel .fb-num{background:#ff8a00}
.fb .fb-edit .fb-boxes{cursor:crosshair;touch-action:none}
.fb .fb-edit .fb-box{border-color:rgba(98,88,232,.9);background:rgba(98,88,232,.06);cursor:move}
.fb .fb-handle{position:absolute;right:-8px;bottom:-8px;width:16px;height:16px;background:#ff8a00;border:2px solid #fff;border-radius:50%;cursor:nwse-resize;display:none}
.fb .fb-edit .fb-sel .fb-handle{display:block}
.fb .fb-acts{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:10px}
.fb .fb-acts .fb-state{font-size:13px;color:var(--muted)}
.fb .fb-side{display:flex;flex-direction:column;gap:10px;min-width:0}
.fb .fb-side>.jb-card{padding:12px 14px}
.fb .fb-side .calm-tabs{margin:0 0 8px}
.fb .fb-side .calm-tabs>button{padding:4px 10px;font-size:13.5px}
.fb .fb-tabn{margin-left:4px;font-size:12px;color:var(--muted);font-weight:600}
.fb .fb-side h3{font-size:14px;margin:4px 0 8px;display:flex;align-items:center;gap:6px}
.fb .fb-sec+.fb-sec{margin-top:14px;padding-top:12px;border-top:1px solid var(--line)}
.fb .fb-slots{list-style:none;margin:0;padding:0;border:1px solid var(--line);border-radius:12px;overflow:auto;max-height:calc(60vh / var(--page-zoom,1));background:var(--surface);display:grid;grid-template-columns:22px max-content minmax(0,1fr) 28px;column-gap:8px;align-content:start;overflow-x:hidden}
.fb .fb-slots li{grid-column:1/-1;display:grid;grid-template-columns:subgrid;align-items:center;min-height:42px;padding:4px 8px 4px 10px;border-top:1px solid var(--line)}
.fb .fb-slots li:first-child{border-top:0}
.fb .fb-slots li.fb-done{background:var(--soft)}
.fb .fb-slots li.fb-sel{background:rgba(255,138,0,.12);box-shadow:inset 3px 0 0 #ff8a00}
.fb .fb-slots .fb-n{display:inline-flex;align-items:center;justify-content:center;flex:none;min-width:22px;margin-right:6px;padding:0 4px;box-sizing:border-box;height:22px;border-radius:11px;background:var(--blue-soft);color:var(--accent);font-size:12px;font-weight:800}
.fb .fb-slots li.fb-done .fb-n{background:var(--line);color:var(--muted)}
.fb .fb-slots li.fb-sel .fb-n{background:#ff8a00;color:#fff}
.fb .fb-amt{font-size:13px;font-weight:700;white-space:nowrap;display:flex;align-items:center;gap:4px}
.fb .fb-amt.none{color:var(--muted);font-weight:500}
.fb .fb-by{font-style:normal;font-size:12px;font-weight:700;padding:0 5px;border-radius:6px;background:var(--blue-soft);color:var(--accent);line-height:16px}
.fb .fb-slots input{width:100%;min-height:32px;padding:3px 8px;border:1px solid var(--field-line,var(--line));border-radius:8px;font-size:14px;background:var(--surface);color:var(--ink)}
.fb .fb-slots li.fb-done input{font-weight:700}
.fb .fb-x{width:28px;height:28px;min-height:0!important;padding:0;border:0;border-radius:8px!important;background:none;color:var(--muted);font-size:18px;line-height:1;cursor:pointer}
.fb .fb-x:hover{background:var(--line);color:var(--ink)}
.fb .fb-ask{border:2px solid #ff8a00;background:rgba(255,138,0,.08);border-radius:12px;padding:10px 12px}
.fb .fb-ask p{margin:0 0 8px;font-size:14px;font-weight:700}
.fb .fb-ask div{display:flex;flex-wrap:wrap;gap:6px}
.fb .fb-inactive{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 12px;border-radius:12px;background:var(--soft);font-size:13px;color:var(--muted)}
.fb .fb-inactive span{flex:1;min-width:0}
.fb .fb-pickline{margin:0 0 8px;font-size:13px;color:var(--muted)}
.fb .fb-pickline b{color:#c25e00}
.fb .fb-recent{list-style:none;margin:0;padding:0;border:1px solid var(--line);border-radius:12px;overflow:auto;max-height:calc(52vh / var(--page-zoom,1));background:var(--surface)}
.fb .fb-recent li{display:flex;align-items:center;gap:8px;font-size:14px;min-height:42px;padding:4px 8px 4px 12px;border-top:1px solid var(--line)}
.fb .fb-recent li:first-child{border-top:0}
.fb .fb-recent li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
.fb .fb-recent li small{color:var(--muted);font-size:12px;white-space:nowrap}
.fb .fb-chatprev{display:flex;flex-direction:column;gap:6px;margin:0 0 10px}
.fb .fb-chatpart{border:1px solid var(--line);border-radius:10px;background:var(--soft);padding:8px 10px;max-height:calc(36vh / var(--page-zoom,1));overflow:auto}
.fb .fb-chatpart>small{display:block;font-size:12px;color:var(--muted);margin-bottom:2px}
.fb .fb-chatpart div{white-space:pre;font-size:14px;line-height:1.55;overflow:hidden;text-overflow:ellipsis}
.fb .fb-chatpart .fb-cl-title{font-weight:800}
.fb .fb-chatpart .fb-cl-empty{color:var(--muted)}
.fb .fb-chatrow{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 10px;font-size:13.5px}
.fb .fb-chatrow input{width:84px;min-height:32px;padding:3px 8px;border:1px solid var(--field-line,var(--line));border-radius:8px;font-size:14px;background:var(--surface);color:var(--ink)}
.fb .fb-warn{color:#9a5b00}
.fb .fb-form{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px 10px;align-items:center;font-size:14px}
.fb .fb-form input[type=text],.fb .fb-form input[type=number],.fb .fb-form select{min-height:34px;padding:4px 8px;border:1px solid var(--field-line,var(--line));border-radius:8px;font-size:14px;background:var(--surface);color:var(--ink);width:100%}
.fb .fb-form input[type=color]{width:56px;height:34px;padding:2px;border:1px solid var(--line);border-radius:8px;background:var(--surface)}
.fb .fb-opts{display:flex;flex-direction:column;gap:6px}
.fb .fb-opts .jf-switch{margin-left:0;justify-content:space-between;width:100%;white-space:normal}
.fb .fb-opts .jf-switch-k{font-size:14px;font-weight:600}
.fb .fb-opts .calm-note{margin:0 0 4px}
.fb .fb-danger{margin-top:14px;padding-top:12px;border-top:1px solid var(--line)}
.fb .fb-empty{text-align:center;padding:40px 16px}
.fb .fb-empty p{color:var(--muted);margin:8px 0 16px}
.fb button.fb-primary{background:var(--accent);border:0;color:var(--on-accent);border-radius:10px!important;padding:8px 16px;min-height:38px;font-size:14.5px;font-weight:800}
.fb button.fb-primary:disabled{opacity:.5}
.fb .fb-dday{display:inline-block;padding:1px 7px;border-radius:999px;background:var(--accent-wash);color:var(--accent);font-size:12px;font-weight:800;line-height:18px}
.fb .fb-dday.fb-over{background:var(--soft);color:var(--muted)}
.fb .fb-boards .fb-dday{margin-left:6px}
.fb .fb-boards button[aria-pressed=true] .fb-dday{background:color-mix(in srgb,var(--on-accent) 8%,transparent);color:var(--on-accent)}
.fb .fb-endpop{position:relative;border:0!important;padding:0!important;margin:0!important;background:none!important;box-shadow:none!important}
.fb .fb-endpop>summary{list-style:none;display:inline-flex;align-items:center;gap:6px;min-height:34px;margin:0!important;padding:4px 10px!important;line-height:1.3!important;border:1px solid var(--line);border-radius:999px;font-size:13px;font-weight:600;color:var(--ink);cursor:pointer;white-space:nowrap;background:var(--surface)}
.fb .fb-endpop>summary::-webkit-details-marker{display:none}
.fb .fb-endpop>summary:hover{background:var(--soft)}
.fb .fb-endpop>summary .fb-pen{color:var(--muted);font-size:12px}
.fb .fb-endpop-body{position:absolute;right:0;top:calc(100% + 6px);z-index:40;display:flex;flex-direction:column;gap:8px;width:max-content;max-width:min(300px,80vw);padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--paper-3,var(--surface));box-shadow:none}
.fb .fb-endpop-body .calm-actions{flex-wrap:nowrap}
.fb .fb-endpop-body input[type=date]{min-height:34px;padding:4px 8px;border:1px solid var(--field-line,var(--line));border-radius:8px;font-size:14px;background:var(--surface);color:var(--ink)}
.fb .fb-endpop-body p{margin:0;font-size:12.5px;color:var(--muted);line-height:1.5}
.fb .fb-savebar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface)}
.fb .fb-savebar.on{border-color:var(--accent);background:var(--blue-soft)}
.fb .fb-savebar .fb-savestate{font-size:13px;font-weight:600;color:var(--muted);flex:1;min-width:0}
.fb .fb-savebar.on .fb-savestate{color:var(--accent)}
.fb .fb-picked{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 12px;border:2px solid #ff8a00;border-radius:12px;background:rgba(255,138,0,.07);font-size:13.5px}
.fb .fb-picked b{font-size:14px}
.fb .fb-picked input{width:86px;min-height:32px;padding:3px 8px;border:1px solid var(--field-line,var(--line));border-radius:8px;font-size:14px;background:var(--surface);color:var(--ink)}
.fb .fb-picked .calm-spacer{flex:1}
.fb .fb-gridrow{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13.5px}
.fb .fb-gridrow input{width:58px;min-height:32px;padding:3px 6px;border:1px solid var(--field-line,var(--line));border-radius:8px;font-size:14px;background:var(--surface);color:var(--ink)}
.fb .fb-fonts{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:6px;max-height:calc(34vh / var(--page-zoom,1));overflow:auto;margin-top:6px}
.fb .fb-fonts button{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;border:1px solid var(--line);background:var(--surface);border-radius:10px!important;padding:6px 10px;color:var(--ink);min-height:52px}
.fb .fb-fonts button[aria-pressed=true]{border-color:var(--accent);box-shadow:0 0 0 2px rgba(98,88,232,.25)}
.fb .fb-fonts b{font-size:20px;line-height:1.2;font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.fb .fb-fonts small{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;font-family:inherit}
.fb .fb-font-find{width:100%;min-height:34px;padding:4px 8px;border:1px solid var(--line);border-radius:8px;font-size:14px;background:var(--surface);color:var(--ink)}
.fb textarea.fb-amounts{width:100%;min-height:64px;padding:6px 8px;border:1px solid var(--field-line,var(--line));border-radius:8px;font-size:15px;line-height:1.5;background:var(--surface);color:var(--ink);resize:vertical;font-family:inherit}
.fb .fb-box.fb-ghost{border:2px dashed #ff8a00!important;background:rgba(255,138,0,.12)!important;pointer-events:none}
.fb .fb-grid-on .fb-boxes{cursor:crosshair}
.fb .fb-step{font-weight:800;color:#c25e00}
.fb .fb-amt.heart{color:#c2185b}
.fb .fb-recent li small.fb-h{color:#c2185b}
.fb .fb-unit{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden}
.fb .fb-unit button{min-height:32px!important;padding:2px 10px;border:0;border-radius:0!important;background:var(--surface);color:var(--muted);font-size:13px;font-weight:700}
.fb .fb-unit button+button{border-left:1px solid var(--line)}
.fb .fb-unit button[aria-pressed=true]{background:var(--accent);color:var(--on-accent)}
.fb .fb-unit button[data-slot-unit=heart][aria-pressed=true]{background:#c2185b;color:#fff}
body[data-theme=on] .fb .fb-amt.heart,body[data-theme=on] .fb .fb-recent li small.fb-h{color:#f48fb1}
.fb .calm-actions .jb-ghost,.fb .calm-actions .fb-primary{flex:none}

body[data-theme=on] .fb .fb-pickline b,body[data-theme=on] .fb .fb-step{color:#ffb35c}
body[data-theme=on] .fb .fb-warn{color:#f5c27a}
`;
function ensureStyle(){if(document.getElementById(STYLE_ID))return;const s=document.createElement('style');s.id=STYLE_ID;s.textContent=STYLE_TEXT;document.head.append(s);}
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const r5=v=>Math.round(v*100000)/100000;
// 칸 이름: 그림 위 자리 차례 번호(엔진 채팅 알림·방송판 칸과 같은 번호 — firstboard-draw.js slotNumbers). nums = slotNumbers(판의 칸)
export const slotTitle=(s,nums)=>`${nums?.get(s?.id)||'?'}번 칸`;
// 종료까지 남은 날(엔진이 준 left — 한국 날짜): D-5 · D-DAY · 종료
export const ddayText=left=>left===null||left===undefined?'':left>0?`D-${left}`:left===0?'D-DAY':'종료';
// 스푼 수 한 번에 적기: "500 300 50 - 1,000스푼 10하찌 5h" → 칸마다 {amount,unit} · null(- 는 비운 칸) · undefined(잘못 적음)
//  하찌(하트지원) 칸은 수 뒤에 "하찌"·"하트"·"h"(2026-11-07). 그 밖은 스푼.
export function parseAmountUnits(text){
 return String(text||'').split(/[\s/]+/).filter(Boolean).map(t=>{
  if(/^[-–—x×]$|^없음$/i.test(t))return null;
  const heart=/(하찌|하트|h)[,.]?$/i.test(t);
  const v=Number(t.replace(/[^\d]/g,''));
  return Number.isSafeInteger(v)&&v>=1&&v<=10000000?{amount:v,unit:heart?'heart':'spoon'}:undefined;
 });
}
// 예전 모양(수만): "500 300 50 - 1,000스푼" → [500,300,50,null,1000]
export function parseAmounts(text){return parseAmountUnits(text).map(x=>x&&typeof x==='object'?x.amount:x);}
// 칸 단위 글자·수 글자(하찌 칸은 엔진이 unit:'heart' 를 준다)
export const unitWord=s=>s?.unit==='heart'?'하찌':'스푼';
export const amountLabel=s=>s?.amount?`${Number(s.amount).toLocaleString('ko-KR')}${unitWord(s)}`:'';
// 격자로 칸 만들기: 왼쪽 위 첫 칸(first)과 오른쪽 아래 마지막 칸(last) 사이를 같은 간격으로(칸 크기는 첫 칸과 같게)
export function gridSlots(first,last,cols,rows){
 const out=[],r5=v=>Math.round(v*100000)/100000;
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
  const x=cols>1?first.x+(last.x-first.x)*c/(cols-1):first.x,y=rows>1?first.y+(last.y-first.y)*r/(rows-1):first.y;
  out.push({x:r5(Math.min(Math.max(0,x),1-first.w)),y:r5(Math.min(Math.max(0,y),1-first.h)),w:r5(first.w),h:r5(first.h)});
 }
 return out;
}
// 이 PC 에 깔린 글꼴(queryLocalFonts — 한 번만 읽는다). 한글이 들어 있는 글꼴만 고른다:
//  그 글꼴 뒤에 바탕(명조)·맑은 고딕을 받쳐 "가한"을 그려 보고, 두 그림이 같으면 그 글꼴이 한글을 그린 것(없으면 받친 글꼴이 그려 달라진다)
let pcFonts=null;
export async function loadPcFonts(){
 if(pcFonts)return pcFonts;
 if(typeof window.queryLocalFonts!=='function')throw Error('이 화면에서는 PC 글꼴을 읽지 못해요.');
 const list=await window.queryLocalFonts();
 const fams=[...new Set(list.map(f=>f.family).filter(f=>typeof f==='string'&&SYS_FONT_RE.test('sys:'+f)))];
 const c=document.createElement('canvas');c.width=72;c.height=40;const g=c.getContext('2d',{willReadFrequently:true});
 const shot=fam=>{g.clearRect(0,0,72,40);g.font=`32px ${fam}`;g.textBaseline='top';g.fillStyle='#000';g.fillText('가한',2,2);return g.getImageData(0,0,72,40).data;};
 const same=(a,b)=>{for(let i=3;i<a.length;i+=4)if(a[i]!==b[i])return false;return true;};
 const builtIn=new Set(['Malgun Gothic','Batang','BatangChe','Gungsuh','GungsuhChe']);
 const out=[];
 for(const f of fams){if(builtIn.has(f))continue;try{if(same(shot(`"${f}",Batang`),shot(`"${f}","Malgun Gothic"`)))out.push(f);}catch{}}
 pcFonts=out.sort((a,b)=>Number(/[가-힣]/.test(b))-Number(/[가-힣]/.test(a))||a.localeCompare(b,'ko'));
 return pcFonts;
}
// 올린 그림 → data URL(너무 크면 줄인다) + 크기
export async function readArt(file){
 if(!/^image\/(png|jpeg|webp)$/.test(file?.type||''))throw Error('PNG·JPG·WEBP 그림을 골라 주세요.');
 const url=URL.createObjectURL(file);
 try{
  const img=await loadImage(url),w=img.naturalWidth,h=img.naturalHeight;
  if(w<64||h<64)throw Error('그림이 너무 작아요.');
  if(file.size<=ART_BYTES_MAX&&Math.max(w,h)<=ART_SIDE_MAX){const data=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result));r.onerror=()=>no(Error('그림을 읽지 못했어요.'));r.readAsDataURL(file);});return{data,w,h};}
  const k=Math.min(1,ART_SIDE_SHRINK/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  for(const q of [0.92,0.85,0.75]){const blob=await toBlob(c,'image/jpeg',q);if(blob.size<=ART_BYTES_MAX){const data=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result));r.onerror=()=>no(Error('그림을 읽지 못했어요.'));r.readAsDataURL(blob);});return{data,w:c.width,h:c.height};}}
  throw Error('그림이 너무 커요. 더 작은 그림을 골라 주세요.');
 }finally{URL.revokeObjectURL(url);}
}


// 종료 날짜 짧은 글: "2026-11-30" → "11월 30일"
export const endsDate=v=>{const m=/^\d{4}-(\d{2})-(\d{2})$/.exec(String(v||''));return m?`${Number(m[1])}월 ${Number(m[2])}일`:'';};
// 세 번째 칸이 'gear' 면 탭 이름 앞에 톱니 선 아이콘(tokens.css .ui-gear) — 그림 문자 ⚙ 대신(2026-11-16 UI 검토)
const NAME_TABS=[['names','칸과 이름'],['recent','최근 후원'],['chat','채팅'],['set','설정','gear']];
const EDIT_TABS=[['slots','칸 만들기'],['look','글자 모양'],['board','판']];
const INFO_TEXT='• 스푼 수가 하나뿐인 칸은 바로 저절로 채워요. 하찌(하트지원) 칸은 하트지원 개수로 같아요.\n• 같은 스푼 수 칸이 여럿이면 후원 내역에서 스티커 이름을 찾아보고, 처음 보는 스티커면 "어느 칸?"으로 물어봐요. 한 번 골라 주면 그 칸이 스티커를 기억해서 다음부터는 저절로 넣어요.\n• '+savedText('박제판과 이름은 이 PC에 저장돼요.\n먼치킨 모바일을 쓰면 먼치킨 서버에도 저장해 이어 줘요.')+' [그림 저장]으로 받은 그림은 스푼 게시글에 올릴 수 있어요.\n• [배사로 올리기]는 MUMU Studio로 PC 방송할 때 돼요(임시 배경 — [원래 배경으로]로 되돌려요).';

export async function render(ctx){
 const {root,api,escape,num,head,toast,isCurrent,changed,saved}=ctx;
 ensureStyles();ensureFeatureStyle();ensureStyle();
 let state=null,sel=null,mode='names',draft=null,edited=false,picked=null,img=null,imgKey='',drag=null,stopped=false,endsOpen=false;
 // 오른쪽 작은 탭(이 PC 에 기억)
 const tabKey=m=>`calm:tab:firstboard-${m}`;
 let nameTab=safeStorage(tabKey('names'))||'names',editTab=safeStorage(tabKey('edit'))||'slots';
 if(!NAME_TABS.some(t=>t[0]===nameTab))nameTab='names';if(!EDIT_TABS.some(t=>t[0]===editTab))editTab='slots';
 // 격자로 칸 만들기: on(그리는 중) · step 1(첫 칸) → 2(마지막 칸) · first · ghost(끄는 중인 칸)
 const grid={cols:4,rows:2,on:false,step:1,first:null,ghost:null};
 // 글꼴 고르기: PC 글꼴 목록을 펼쳤나 · 찾는 글자
 const fontPick={open:false,find:'',error:''};
 const images=new Map();
 root.innerHTML=`<div class="jb fb">${head('최초 박제판','시즌 스푼 박제판 칸마다 그 스티커를 처음 보낸 사람 이름을 적어요')}
  <div class="fb-top"><div class="fb-boards" data-boards></div>${tipHtml(INFO_TEXT,'최초 박제판 도움말')}</div>
  <div data-body></div>
  <input type="file" accept="image/png,image/jpeg,image/webp" data-file hidden>
 </div>`;
 const el=root.querySelector('.fb'),$=s=>el.querySelector(s),alive=()=>!stopped&&isCurrent()&&el.isConnected;
 wireCalm(el);
 const fileInput=$('[data-file]');let fileFor='new';

 const boards=()=>state?.boards||[];
 const viewBoard=()=>draft||boards().find(b=>b.id===sel)||null;
 const realBoard=()=>sel&&sel!=='__new'?boards().find(b=>b.id===sel)||null:null;
 const fillsOf=id=>state?.fills?.[id]||{};
 function pickDefault(){if(sel&&(sel==='__new'||boards().some(b=>b.id===sel)))return;sel=state?.active||boards()[0]?.id||null;}
 async function boardImage(b){
  if(b.newArt)return loadImage(b.newArt);
  const key=b.id+':'+b.art;if(images.has(key))return images.get(key);
  const a=await api('f/firstboard/art?id='+encodeURIComponent(b.id)),i=await loadImage(a.data);images.set(key,i);return i;
 }
 // 한 칸(묶음)만 다시 그린다. 그 칸 안에서 글을 적는 중이면(force 가 아니면) 건드리지 않는다 — 새 후원이 와도 적던 이름이 날아가지 않게
 function setPart(box,html,force,bind){
  if(!box||box._html===html)return false;
  const f=document.activeElement;
  if(!force&&f&&box.contains(f)&&f.matches?.('input,select,textarea'))return false;
  box._html=html;box.innerHTML=html;bind?.(box);wireCalm(box);return true;
 }

 // ── 위 줄: 박제판 고르기 ──
 function paintBoards(){
  const box=$('[data-boards]'),rows=boards().map(b=>`<button type="button" data-board="${escape(b.id)}" aria-pressed="${b.id===sel?'true':'false'}">${escape(b.title||'최초 박제판')} <small>${num(state.fills?.[b.id]?Object.keys(state.fills[b.id]).length:0)}/${num(b.slots.length)}</small>${b.ends?`<span class="fb-dday${b.left<0?' fb-over':''}">${ddayText(b.left)}</span>`:''}${b.id===state.active?'<span class="fb-on" title="방송에서 쓰는 판">● 방송용</span>':''}</button>`);
  if(sel==='__new')rows.push('<button type="button" aria-pressed="true">새 박제판</button>');
  rows.push('<button type="button" class="fb-add" data-new>+ 새 박제판</button>');
  const html=rows.join('');if(box._html!==html){box._html=html;box.innerHTML=html;}
 }

 // ── 가운데: 무대(그림 + 이름 + 칸) ──
 function bodyHtml(){
  const b=viewBoard();
  if(!b)return`<div class="jb-card fb-empty"><h2>박제판 그림을 올려 시작해요</h2><p>시즌 스푼 최초 박제판 그림(PNG·JPG)을 고른 뒤, ${fingerText('그림 위를 끌어서 이름이 들어갈 칸을 만들어요.')}</p><button type="button" class="fb-primary" data-new>박제판 그림 고르기</button></div>`;
  const editing=mode==='edit';
  return`<div class="fb-main"><div class="jb-card">
   <div class="fb-modes" role="group" aria-label="모드"><button type="button" data-mode="names" aria-pressed="${!editing}">이름 넣기</button><button type="button" data-mode="edit" aria-pressed="${editing}">칸 고치기</button><span class="fb-hint" data-hint></span><span data-endsbox></span></div>
   <div class="fb-wrap"><div class="fb-stage ${editing?'fb-edit':'fb-names'}" data-stage><img alt="박제판 그림" data-img draggable="false"><canvas data-canvas></canvas><div class="fb-boxes" data-boxes></div></div></div>
   <div class="fb-acts"><button type="button" class="jb-ghost" data-save-png>그림 저장</button><button type="button" class="jb-ghost" data-bg="show">배사로 올리기</button><button type="button" class="jb-ghost" data-bg="restore">원래 배경으로</button><span class="fb-state" data-bgstate></span></div>
  </div><div class="fb-side" data-side></div></div>`;
 }
 function paintBody(){
  const body=$('[data-body]'),b=viewBoard(),key=`${b?.id||''}|${mode}`;
  if(body._key!==key){body._key=key;body.innerHTML=bodyHtml();imgKey='';grid.on=false;grid.step=1;grid.first=null;grid.ghost=null;endsOpen=false;bindStage();}
  if(!b)return;
  paintImage(b);paintSide();paintBoxes();paintActs();paintHint();paintEnds();
 }
 async function paintImage(b){
  const im=$('[data-img]');if(!im)return;
  const key=b.newArt?`new:${b.newArt.length}:${b.id}`:`${b.id}:${b.art}`;
  if(imgKey===key){drawCanvas();return;}imgKey=key;
  try{img=await boardImage(b);if(!alive()||imgKey!==key)return;await readyFont(b.style);im.src=img.src;await im.decode?.().catch(()=>{});drawCanvas();}
  catch(e){toast(e.message);}
 }
 function drawCanvas(){
  const c=$('[data-canvas]'),im=$('[data-img]'),b=viewBoard();if(!c||!im||!b||!im.complete)return;
  const W=im.clientWidth,H=im.clientHeight;if(!W||!H)return;
  const dpr=Math.min(3,window.devicePixelRatio||1);c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);
  const g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
  // 이름 넣기: 빈 칸은 가는 점선만(번호는 작은 표) · 칸 고치기: 번호·스푼 수까지
  drawNames(g,b,b.id?fillsOf(b.id):{},{W,H,guide:mode==='edit'?true:'light'});
 }
 function paintBoxes(){
  const box=$('[data-boxes]'),b=viewBoard();if(!box||!b)return;const nums=slotNumbers(b.slots),f=b.id?fillsOf(b.id):{},names=mode!=='edit';
  // 격자로 만드는 중: 그리고 있는 칸·만들어질 칸을 점선으로 미리 보여 준다
  const ghosts=!grid.on?[]:grid.step===2&&grid.first?(grid.ghost?gridSlots(grid.first,grid.ghost,grid.cols,grid.rows):[grid.first]):grid.ghost?[grid.ghost]:[];
  const html=(b.slots||[]).map(s=>`<div class="fb-box${s.id===picked?' fb-sel':''}${names&&f[s.id]?' fb-filled':''}" data-slot="${escape(s.id)}" title="${escape(slotTitle(s,nums)+(s.amount?` · ${amountLabel(s)}`:''))}" style="left:${s.x*100}%;top:${s.y*100}%;width:${s.w*100}%;height:${s.h*100}%">${names?`<b class="fb-num">${nums.get(s.id)||'?'}</b>`:''}<i class="fb-handle" data-handle></i></div>`).join('')
   +ghosts.map(s=>`<div class="fb-box fb-ghost" style="left:${s.x*100}%;top:${s.y*100}%;width:${s.w*100}%;height:${s.h*100}%"></div>`).join('');
  if(box._html!==html){box._html=html;box.innerHTML=html;}
  $('[data-stage]')?.classList.toggle('fb-grid-on',grid.on);
 }
 function paintHint(){
  const h=$('[data-hint]');if(!h)return;const b=viewBoard();
  const text=fingerText(mode==='edit'&&grid.on?(grid.step===1?'① 왼쪽 위 첫 번째 이름 칸을 끌어서 그려 주세요.':'② 오른쪽 아래 마지막 이름 칸을 끌어서 그려 주세요. 나머지 칸이 같은 간격으로 생겨요.'):mode==='edit'?(b?.slots?.length?'칸을 끌어 옮기고, 오른쪽 아래 점으로 크기를 바꿔요. 빈 곳을 끌면 새 칸.':'그림 위를 끌어서 이름이 들어갈 칸을 만들어 주세요.'):'칸을 누르면 이름을 적어요.');
  if(h.textContent!==text)h.textContent=text;h.classList.toggle('fb-step',mode==='edit'&&grid.on);
 }
 function paintActs(){
  const b=viewBoard(),ok=Boolean(state?.studio),show=$('[data-bg="show"]'),back=$('[data-bg="restore"]'),st=$('[data-bgstate]');if(!show)return;
  const notActive=!draft&&b&&b.id!==state?.active;
  show.disabled=!ok||Boolean(draft)||notActive;back.disabled=!ok;
  show.title=!ok?'MUMU Studio와 이어져 있을 때 올릴 수 있어요':notActive?'방송용 판만 배사로 올릴 수 있어요':'';
  const text=!ok?'송출과 이어지면 배사로 올릴 수 있어요':state?.bg?.text||'';if(st.textContent!==text)st.textContent=text;
 }
 // 종료 날짜(그 시즌 스푼이 끝나는 날): 그림 위 줄의 작은 단추 "D-23 · 11월 30일 종료 ✎" → 눌러 고르면 바로 저장. 추억앨범 글에도 "D-5"처럼 보인다
 function paintEnds(force=false){
  const box=$('[data-endsbox]'),b=realBoard();if(!box)return;
  if(!b){setPart(box,'',true);return;}
  const left=b.left,sum=b.ends?`<span class="fb-dday${left<0?' fb-over':''}">${ddayText(left)}</span>${escape(endsDate(b.ends))} 종료`:'종료 날짜';
  const line=!b.ends?'시즌 스푼이 끝나는 날을 고르면 남은 날이 보여요.':left>0?`종료까지 ${num(left)}일 남았어요.`:left===0?'오늘 종료돼요.':'종료됐어요.';
  const html=`<details class="fb-endpop" data-endpop${endsOpen?' open':''}><summary title="종료 날짜 고치기">${sum}<span class="fb-pen" aria-hidden="true">✎</span></summary><div class="fb-endpop-body"><div class="calm-actions"><input type="date" value="${escape(b.ends||'')}" data-ends aria-label="종료 날짜">${b.ends?'<button type="button" class="jb-ghost jb-sm" data-ends-clear>지우기</button>':''}</div><p>${escape(line)}${state?.album?.on?' 추억앨범 글에도 보여요.':''}</p></div></details>`;
  setPart(box,html,force,bx=>{
   const d=bx.querySelector('[data-endpop]');d?.addEventListener('toggle',()=>{endsOpen=d.open;});
   bx.querySelector('[data-ends]')?.addEventListener('change',e=>{const v=e.target.value||'';if(v===(realBoard()?.ends||''))return;void saveEnds(v);});
  });
 }

 // ── 오른쪽: 이름 넣기 · 칸 고치기 — 작은 탭으로 나눠 한 번에 하나만 보인다 ──
 const tabsHtml=(list,cur)=>`<div class="calm-tabs" role="tablist" data-tabs>${list.map(([id,label,icon])=>`<button type="button" role="tab" data-tab="${id}" aria-selected="${id===cur}">${icon==='gear'?'<i class="ui-gear" aria-hidden="true"></i>':''}${escape(label)}<span class="fb-tabn" data-tabn="${id}"></span></button>`).join('')}</div>${list.map(([id])=>`<div class="fb-pane" role="tabpanel" data-pane="${id}"${id===cur?'':' hidden'}></div>`).join('')}`;
 function paintSide(force=false){
  const side=$('[data-side]');if(!side)return;
  const shell=mode==='edit'?'edit':'names';
  if(side._shell!==shell){side._shell=shell;side.innerHTML=shell==='edit'?`<div data-savebar></div><div data-picked></div><div class="jb-card">${tabsHtml(EDIT_TABS,editTab)}</div>`:`<div data-ask></div><div class="jb-card">${tabsHtml(NAME_TABS,nameTab)}</div>`;force=true;}
  const pane=id=>side.querySelector(`[data-pane="${id}"]`);
  const tabn=(id,t)=>{const n=side.querySelector(`[data-tabn="${id}"]`);if(n&&n.textContent!==t)n.textContent=t;};
  if(mode==='edit'){
   const b=viewBoard();
   paintSaveBar();
   setPart(side.querySelector('[data-picked]'),pickedHtml(),force,bindPicked);
   setPart(pane('slots'),slotsPaneHtml(),force,bindSlotsPane);
   setPart(pane('look'),lookPaneHtml(),force,bindLookPane);
   setPart(pane('board'),boardPaneHtml(),force,bindBoardPane);
   tabn('slots',num((b?.slots||[]).length)+'칸');
   return;
  }
  const b=viewBoard(),f=fillsOf(b.id),isActive=b.id===state?.active;
  setPart(side.querySelector('[data-ask]'),askHtml(b,isActive),force);
  setPart(pane('names'),namesPaneHtml(b,f),force,bindNamesPane);
  setPart(pane('recent'),recentPaneHtml(b,isActive),force);
  setPart(pane('chat'),chatPaneHtml(b),force,bindChatPane);
  setPart(pane('set'),setPaneHtml(b,f),force,bindSetPane);
  tabn('names',`${num(Object.keys(f).length)}/${num(b.slots.length)}`);
  tabn('recent',isActive&&(state?.recent||[]).length?num(state.recent.length):'');
 }
 function showTab(id){
  if(mode==='edit'){editTab=id;safeStorage(tabKey('edit'),id);}else{nameTab=id;safeStorage(tabKey('names'),id);}
  const side=$('[data-side]');if(!side)return;
  for(const t of side.querySelectorAll('[data-tab]'))t.setAttribute('aria-selected',String(t.dataset.tab===id));
  for(const p of side.querySelectorAll('[data-pane]'))p.hidden=p.dataset.pane!==id;
 }
 // "어느 칸?" 묻기(방송용 판) · 방송용이 아닌 판이면 한 줄 안내 — 탭 위에 늘 보인다
 function askHtml(b,isActive){
  if(!isActive)return`<div class="fb-inactive"><span>방송용 판이 아니에요. 저절로 넣기·최근 후원은 방송용 판에만 돼요.</span><button type="button" class="jb-ghost jb-sm" data-activate>방송용으로</button></div>`;
  if(!state?.ask)return'';const nums=slotNumbers(b.slots);
  return`<div class="fb-ask"><p>❓ ${escape(state.ask.nickname)}님 ${escape(amountLabel(state.ask))}${state.ask.sticker?`(${escape(state.ask.sticker)})`:''} — 어느 칸인가요?${state.ask.sticker?` ${tipHtml('같은 수의 칸이 여러 개예요. 고르면 그 칸이 이 스티커를 기억해서 다음부터는 저절로 넣어요.')}`:''}</p><div>${state.ask.slots.map(id=>{const s=b.slots.find(x=>x.id===id);return s?`<button type="button" class="jb-ghost jb-sm" data-ask="${escape(id)}">${escape(slotTitle(s,nums))}</button>`:'';}).join('')}<button type="button" class="jb-ghost jb-sm" data-ask-skip>넘기기</button></div></div>`;
 }
 // 칸과 이름: 한 줄에 한 칸 — 번호 · 스푼 수 · 이름 칸 · (이름이 있을 때만) ×
 function namesPaneHtml(b,f){
  if(!b.slots.length)return'<p class="calm-note">'+fingerText('아직 칸이 없어요. [칸 고치기]에서 그림 위를 끌어서 칸을 만들어 주세요.')+'</p>';
  const nums=slotNumbers(b.slots),order=[...b.slots].sort((x,y)=>nums.get(x.id)-nums.get(y.id));
  return`<ul class="fb-slots">${order.map(s=>{const v=f[s.id],n=nums.get(s.id),by=v?.by==='auto'?'저절로':v?.by==='pick'?'골라 넣음':'';
   const info=[`${n}번 칸`,s.amount?amountLabel(s):'수 없음',s.sticker?`스티커 ${s.sticker}`:'',by].filter(Boolean).join(' · ');
   return`<li class="${s.id===picked?'fb-sel':''}${v?' fb-done':''}" data-row="${escape(s.id)}" title="${escape(info)}"><span class="fb-n">${n}</span><span class="fb-amt${s.amount?'':' none'}${s.unit==='heart'?' heart':''}">${s.amount?escape(amountLabel(s)):'—'}${by?`<em class="fb-by">${by==='저절로'?'자동':'골라'}</em>`:''}</span><input type="text" maxlength="40" value="${escape(v?.name||'')}" placeholder="이름 적기" data-name="${escape(s.id)}" aria-label="${escape(slotTitle(s,nums))} 이름">${v?`<button type="button" class="fb-x" data-clear-slot="${escape(s.id)}" title="이름 지우기" aria-label="${escape(slotTitle(s,nums))} 이름 지우기">×</button>`:'<span></span>'}</li>`;}).join('')}</ul>`;
 }
 // 최근 후원: 칸을 먼저 누른 뒤 [넣기]
 function recentPaneHtml(b,isActive){
  if(!isActive)return'<p class="calm-note">방송용 판에서만 최근 후원이 보여요.</p>';
  const nums=slotNumbers(b.slots),s=b.slots.find(x=>x.id===picked);
  const line=`<p class="fb-pickline">${s?`넣을 칸: <b>${escape(slotTitle(s,nums))}${s.amount?` · ${escape(amountLabel(s))}`:''}</b>`:'먼저 그림이나 [칸과 이름]에서 넣을 칸을 눌러 주세요.'}</p>`;
  const rows=state?.recent||[];
  return line+(rows.length?`<ul class="fb-recent">${rows.map(r=>`<li><span>${escape(r.nickname)}</span><small class="${r.unit==='heart'?'fb-h':''}">${escape(amountLabel(r))}${r.sticker?' · '+escape(r.sticker):''} · ${ago(r.ago)}</small><button type="button" class="jb-ghost jb-sm" data-pick="${escape(r.id)}">넣기</button></li>`).join('')}</ul>`:'<p class="calm-note">이번 방송의 후원이 여기에 보여요.</p>');
 }
 // 채팅으로 내보내기(엔진이 판마다 채팅 조각 chat 을 준다 — 판 이름 + 칸마다 "스푼 수  닉네임", 200자 안으로 나눈 것). 미리 보기 글은 보낼 글 그대로(모양만)
 function chatPaneHtml(b){
  const parts=Array.isArray(b.chat)?b.chat:[];
  if(!b.slots.length||!parts.length)return'<p class="calm-note">칸을 만들면 여기서 박제판 이름들을 채팅으로 보낼 수 있어요.</p>';
  const many=parts.length>1,max=state?.chatMax||0,missing=b.slots.filter(s=>!s.amount).length;
  const pre=parts.map((p,i)=>`<div class="fb-chatpart">${many?`<small>${i+1}/${parts.length}</small>`:''}${String(p).split('\n').map((ln,j)=>{const title=i===0&&j===0;return`<div class="${title?'fb-cl-title':/\S\s{2}\S/.test(ln)?'':'fb-cl-empty'}">${escape(ln)||'&nbsp;'}</div>`;}).join('')}</div>`).join('');
  const copies=parts.map((_,i)=>`<button type="button" class="jb-ghost jb-sm" data-chat-copy="${i}">${many?`복사 ${i+1}/${parts.length}`:'복사'}</button>`).join('');
  return `${missing?`<p class="calm-note fb-warn">수가 없는 칸 ${num(missing)}개는 "n번 칸"으로 맨 아래에 나가요. [칸 고치기]에서 스푼·하찌 수를 적으면 차례대로 나가요.</p>`:''}<div class="fb-chatprev">${pre}</div>
   <div class="fb-chatrow"><label for="fb-cm">보낼 칸 수</label><input id="fb-cm" type="number" min="0" max="80" value="${max||''}" placeholder="모두" data-chat-max>${tipHtml('스푼 칸(작은 수부터) → 하찌 칸(작은 수부터) → 수가 없는 칸 차례로 한 줄씩이에요. 비우면 모든 칸을 보내요. 채팅 한 번은 200자라 길면 나눠서 보내요.')}</div>
   <div class="calm-actions"><button type="button" class="fb-primary" data-chat-send>채팅으로 보내기</button>${copies}</div>`;
 }
 // ⚙ 설정: 저절로 넣기·채팅 알림·배사·추억앨범 · 이 판의 이름 모두 지우기(떨어뜨려 둔다)
 function setPaneHtml(b,f){
  const o=state?.options||{};
  return`<div class="fb-opts">${switchHtml('스푼 수가 하나뿐인 칸은 저절로 넣기',o.autoFill!==false,{attrs:'data-opt="autoFill"'})}${switchHtml('최초 박제를 채팅에 알리기',o.announce!==false,{attrs:'data-opt="announce"',hint:escape(`채팅에 "🏆 ${b.title||'할로윈'} 최초 박제", 스푼·하찌 수, 닉네임을 세 줄로 알려요.`)})}${switchHtml('칸이 채워지면 배사도 저절로',o.autoBg===true,{attrs:'data-opt="autoBg"'})}${albumOpts(b,f)}</div>
   <div class="calm-actions fb-danger"><button type="button" class="jb-ghost jb-sm" data-clear-all>이 판의 이름 모두 지우기</button><span class="calm-spacer"></span><button type="button" class="jb-ghost jb-sm fb-del" data-remove-board><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="flex:none;vertical-align:-3px;margin-right:6px"><path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13M10 11v6m4-6v6"/></svg>박제판 지우기</button></div>`;
 }
 // 추억앨범(이 먼치킨에 앨범이 이어져 있을 때만 — 엔진이 album 을 줄 때만): 이름이 적힌 판은 그 앨범 박제판 탭에 저절로 올라간다
 function albumOpts(b,f){
  const a=state?.album;if(!a)return'';
  const name=a.name||'추억앨범',where=a.host?` · 주소 ${a.host}`:'';
  const one=a.boards?.[b.id]||{},n=Object.keys(f).length;
  const line=!a.on?'꺼 두면 추억앨범에 올리지 않아요.':a.text?a.text:one.gone?a.goneText:!n?'이름이 한 칸이라도 적히면 올라가요.'
   :one.pending?(one.post?'📚 바뀐 이름을 곧 추억앨범에 올려요.':'📚 곧 추억앨범에 올려요.'):one.post?`📚 추억앨범에 올렸어요 · ${clock(one.at)}`:'';
  return `${switchHtml(`${name}에 저절로 올리기`,a.on===true,{attrs:'data-opt="album"'})}<p class="calm-note" data-album-line>${escape(line+where)}</p>${a.on&&n?'<div class="calm-actions"><button type="button" class="jb-ghost jb-sm" data-album-now>추억앨범에 지금 올리기</button></div>':''}`;
 }
 const clock=t=>{if(!t)return'';const d=new Date(t),p=v=>String(v).padStart(2,'0');return `${d.getMonth()+1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`;};

 // ── 칸 고치기 ──
 // 맨 위 저장 줄: 고친 것이 있으면 파랗게
 function paintSaveBar(){
  const box=$('[data-savebar]'),b=viewBoard();if(!box||!b)return;
  setPart(box,`<div class="fb-savebar${edited?' on':''}"><span class="fb-savestate">${edited?'저장하지 않은 고침이 있어요':'고친 것 없음'} · 칸 ${num((b.slots||[]).length)}개</span>${tipHtml('저장하면 이름은 그대로 남아요(지운 칸의 이름만 사라져요). 저장 전에 다른 판·화면으로 가면 버릴지 물어요.')}<button type="button" class="jb-ghost jb-sm" data-discard ${edited?'':'disabled'}>버리기</button><button type="button" class="fb-primary" data-save-board ${edited?'':'disabled'}>저장</button></div>`,true);
 }
 // 고른 칸: 스푼 수 · 기억한 스티커 · 복사·지우기
 function pickedHtml(){
  const b=viewBoard(),s=(b?.slots||[]).find(x=>x.id===picked);if(!s)return'';
  return`<div class="fb-picked"><b>${escape(slotTitle(s,slotNumbers(b.slots)))}</b><label for="fb-a">수</label><input id="fb-a" type="number" min="1" max="10000000" value="${s.amount??''}" placeholder="비우면 안 넣음" title="비우면 저절로 넣지 않아요" data-slot-amount><span class="fb-unit" role="group" aria-label="단위"><button type="button" data-slot-unit="spoon" aria-pressed="${s.unit!=='heart'}">스푼</button><button type="button" data-slot-unit="heart" aria-pressed="${s.unit==='heart'}" title="하트지원 개수">하찌</button></span>${s.sticker?`<span class="calm-tag" title="이 스티커가 오면 이 칸에 저절로 넣어요">🏷 ${escape(s.sticker)}</span><button type="button" class="jb-ghost jb-sm" data-sticker-forget>스티커 잊기</button>`:''}<span class="calm-spacer"></span><button type="button" class="jb-ghost jb-sm" data-dup>복사</button><button type="button" class="jb-ghost jb-sm" data-del-slot>지우기</button></div>`;
 }
 // 칸 만들기: 격자로 칸 빨리 만들기 · 스푼 수 한 번에 적기(2026-11-03 사용자 "칸 하나하나 지정하고 칸마다 스푼 갯수 설정하는게 너무 번거롭다") · 칸 모두 지우기
 function slotsPaneHtml(){
  const b=viewBoard();if(!b)return'';
  const nums=slotNumbers(b.slots||[]),order=[...(b.slots||[])].sort((x,y)=>nums.get(x.id)-nums.get(y.id));
  const quick=`<div class="fb-sec"><h3>격자로 칸 만들기 ${tipHtml('칸이 줄을 맞춰 있으면 왼쪽 위 첫 칸과 오른쪽 아래 마지막 칸만 그리면 나머지가 같은 간격으로 저절로 생겨요. 칸 번호는 그림 위 자리 차례(위에서 아래, 왼쪽에서 오른쪽)예요.')}</h3><div class="fb-gridrow"><label for="fb-gc">가로</label><input id="fb-gc" type="number" min="1" max="20" value="${grid.cols}" data-grid="cols"><span>×</span><label for="fb-gr">세로</label><input id="fb-gr" type="number" min="1" max="20" value="${grid.rows}" data-grid="rows"><span class="calm-meta" data-grid-total>= ${num(grid.cols*grid.rows)}칸</span><span class="calm-spacer"></span>${grid.on?'<span class="fb-step">그리는 중</span><button type="button" class="jb-ghost jb-sm" data-grid-cancel>그만두기</button>':'<button type="button" class="fb-primary" data-grid-start>격자로 만들기</button>'}</div></div>`;
  const amounts=order.length?`<div class="fb-sec"><h3>스푼·하찌 수 한 번에 적기 ${tipHtml(`1번 칸부터 차례로 띄어 써요(칸 ${num(order.length)}개). 하찌(하트지원) 칸은 10하찌 또는 10h 처럼, 저절로 넣지 않을 칸은 - 로 적어요.`)}</h3><textarea class="fb-amounts" data-amounts placeholder="예: 500 300 50 30 10하찌 5h 1000" aria-label="칸마다 스푼·하찌 수">${escape(order.map(s=>s.amount?(s.unit==='heart'?`${s.amount}하찌`:String(s.amount)):'-').join(' '))}</textarea><div class="calm-actions" style="margin-top:8px"><button type="button" class="jb-ghost jb-sm" data-amounts-apply>칸에 넣기</button></div></div>`:'';
  const clear=order.length?`<div class="calm-actions fb-danger"><span class="calm-spacer"></span><button type="button" class="jb-ghost jb-sm" data-slots-clear>칸 모두 지우기</button></div>`:'';
  return quick+amounts+clear;
 }
 // 글자 모양: 색·테두리·굵게 · 글꼴
 function lookPaneHtml(){
  const b=viewBoard();if(!b)return'';const st={...STYLE_DEFAULTS,...(b.style||{})};
  return`<div class="fb-form"><label for="fb-c">글자색</label><input id="fb-c" type="color" value="${escape(st.color)}" data-style="color"><label for="fb-s">테두리색</label><input id="fb-s" type="color" value="${escape(st.stroke)}" data-style="stroke">
   <label for="fb-w">테두리 굵기</label><input id="fb-w" type="range" min="0" max="40" value="${Number(st.strokeW)}" data-style="strokeW">
   <label for="fb-b">굵게</label><input id="fb-b" type="checkbox" ${st.bold!==false?'checked':''} data-style="bold"></div>${fontHtml(st.font)}`;
 }
 // 판: 시즌 이름 · 그림 바꾸기 · 이 박제판 지우기(떨어뜨려 둔다)
 function boardPaneHtml(){
  const b=viewBoard();if(!b)return'';
  return`<div class="fb-form"><label for="fb-t">시즌 이름</label><input id="fb-t" type="text" maxlength="20" value="${escape(b.title||'')}" placeholder="예: 할로윈" data-title></div>
   <p class="calm-note" style="margin-top:8px">채팅 알림·채팅으로 내보내기·그림 파일 이름에 쓰여요.</p>
   <div class="calm-actions fb-danger"><button type="button" class="jb-ghost jb-sm" data-replace>그림 바꾸기</button><span class="calm-spacer"></span>${b.id&&b.id!=='__new'?'<button type="button" class="jb-ghost jb-sm fb-del" data-remove-board><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="flex:none;vertical-align:-3px;margin-right:6px"><path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13M10 11v6m4-6v6"/></svg>박제판 지우기</button>':''}</div>`;
 }

 // 글꼴 고르기: 기본 글꼴 넷 + [이 PC 글꼴 더 보기](이 PC 에 깔린 한글 글꼴 — 글꼴마다 그 글꼴로 미리 보기)
 const FONT_SAMPLE='밤톨 최초박제';
 const familyCss=f=>SYS_FONT_RE.test(f)?`"${f.slice(4)}",'Malgun Gothic',sans-serif`:FONT_FAMILY[f]||FONT_FAMILY.jun;
 function fontButtons(cur){
  const find=fontPick.find.trim().toLowerCase();
  const keys=[...Object.keys(FONT_LABEL),...(fontPick.open&&pcFonts?pcFonts.map(f=>'sys:'+f):[])].filter(k=>!find||fontLabel(k).toLowerCase().includes(find));
  // 지금 고른 PC 글꼴은 목록을 펼치지 않았어도 보인다
  if(SYS_FONT_RE.test(cur||'')&&!keys.includes(cur)&&!find)keys.splice(Object.keys(FONT_LABEL).length,0,cur);
  return keys.slice(0,160).map(k=>`<button type="button" data-font="${escape(k)}" aria-pressed="${k===cur?'true':'false'}"><b style="font-family:${escape(familyCss(k))}">${FONT_SAMPLE}</b><small>${escape(fontLabel(k))}</small></button>`).join('')||'<p class="calm-note">찾는 글꼴이 없어요.</p>';
 }
 function fontHtml(cur){
  return `<div class="fb-fontbox fb-sec" style="margin-top:12px"><h3>글꼴 <small class="fb-hint" data-font-label>${escape(fontLabel(cur))}</small></h3>
   ${fontPick.open?`<input type="search" class="fb-font-find" data-font-find value="${escape(fontPick.find)}" placeholder="글꼴 이름 찾기" aria-label="글꼴 찾기">`:''}
   <div class="fb-fonts" data-font-list>${fontButtons(cur)}</div>
   ${fontPick.open?`<p class="calm-note">이 PC 에 깔린 한글 글꼴 ${num(pcFonts?.length||0)}개예요. 새 글꼴을 깔면 먼치킨을 다시 켜야 보여요.</p>`:'<div class="calm-actions" style="margin-top:8px"><button type="button" class="jb-ghost jb-sm" data-font-more>이 PC 글꼴 더 보기</button></div>'}
   ${fontPick.error?`<p class="calm-note">${escape(fontPick.error)}</p>`:''}</div>`;
 }
 // ── 칸 고치기: 초안 ──
 function ensureDraft(){
  if(draft)return draft;const b=boards().find(x=>x.id===sel);if(!b)return null;
  draft={id:b.id,title:b.title,w:b.w,h:b.h,art:b.art,slots:structuredClone(b.slots),style:{...STYLE_DEFAULTS,...b.style},newArt:null};
  return draft;
 }
 function touch(){edited=true;changed?.();paintBoxes();drawCanvas();paintSaveBar();}
 const newSlotId=()=>Math.random().toString(36).slice(2,10);

 // 격자: 끄는 중인 네모(1단계 = 첫 칸 그대로, 2단계 = 마지막 칸 — 첫 칸 크기로 끈 곳의 가운데에 놓는다)
 function gridGhost(a,p){
  const box={x:r5(Math.min(a.x,p.x)),y:r5(Math.min(a.y,p.y)),w:r5(Math.abs(p.x-a.x)),h:r5(Math.abs(p.y-a.y))};
  if(grid.step===1||!grid.first)return box;
  const f=grid.first,cx=box.x+box.w/2,cy=box.y+box.h/2;
  return{x:r5(clamp(cx-f.w/2,0,1-f.w)),y:r5(clamp(cy-f.h/2,0,1-f.h)),w:f.w,h:f.h};
 }
 function gridDrawn(){
  const g=grid.ghost;grid.ghost=null;
  if(grid.step===1){
   if(!g||g.w<0.01||g.h<0.008){paintBoxes();toast(fingerText('첫 번째 이름 칸을 끌어서 그려 주세요.'));return;}
   grid.first=g;
   if(grid.cols*grid.rows<=1){gridFinish(g);return;}
   grid.step=2;paintBoxes();paintSide(true);paintHint();return;
  }
  if(!g||!grid.first){paintBoxes();return;}
  gridFinish(g);
 }
 function gridFinish(last){
  const d=ensureDraft();if(!d)return;
  const made=gridSlots(grid.first,last,grid.cols,grid.rows).map(s=>({id:newSlotId(),amount:null,...s}));
  if(d.slots.length+made.length>80){grid.on=false;grid.step=1;grid.first=null;paintBoxes();paintSide(true);paintHint();toast(`칸은 80개까지 만들 수 있어요. 가로·세로 수를 줄이거나 있던 칸을 지워 주세요.`);return;}
  d.slots.push(...made);
  grid.on=false;grid.step=1;grid.first=null;grid.ghost=null;picked=null;
  touch();paintSide(true);paintHint();
  toast(`칸 ${made.length}개를 만들었어요. 스푼 수를 적고 [저장]을 눌러 주세요.`);
 }
 // ── 무대 누르기·끌기 ──
 function bindStage(){
  const boxes=$('[data-boxes]'),im=$('[data-img]');if(!boxes)return;
  im?.addEventListener('load',()=>drawCanvas());
  const ro=typeof ResizeObserver==='function'?new ResizeObserver(()=>drawCanvas()):null;if(ro&&im)ro.observe(im);
  const point=e=>{const r=boxes.getBoundingClientRect();return{x:clamp((e.clientX-r.left)/r.width),y:clamp((e.clientY-r.top)/r.height)};};
  boxes.addEventListener('pointerdown',e=>{
   if(e.button!==0)return;const hit=e.target.closest?.('[data-slot]'),p=point(e);
   // 이름 넣기: 누른 칸의 이름 칸으로 커서를 옮긴다(preventDefault — 그림을 누른 마우스가 커서를 다시 빼앗지 않게).
   //  [최근 후원] 탭을 보고 있으면 탭은 그대로(넣을 칸만 고른다), 채팅·설정 탭이면 [칸과 이름]으로
   if(mode!=='edit'){if(hit){e.preventDefault();const id=hit.dataset.slot;if(nameTab!=='names'&&nameTab!=='recent')showTab('names');
    picked=id;paintBoxes();paintSide();
    if(nameTab==='names'){el.querySelectorAll('[data-row]').forEach(li=>li.classList.toggle('fb-sel',li.dataset.row===id));const inp=$(`[data-name="${CSS.escape(id)}"]`);inp?.focus();inp?.select?.();inp?.closest('li')?.scrollIntoView?.({block:'nearest'});}}return;}
   e.preventDefault();const d=ensureDraft();if(!d)return;try{boxes.setPointerCapture?.(e.pointerId);}catch{}
   // 격자로 만들기: 첫 칸 → 마지막 칸을 끌어서 그린다(있던 칸 위를 눌러도 그리기)
   if(grid.on){drag={kind:'grid',start:p};grid.ghost={x:p.x,y:p.y,w:0,h:0};paintBoxes();return;}
   if(hit){const s=d.slots.find(x=>x.id===hit.dataset.slot);if(!s)return;picked=s.id;drag={kind:e.target.closest('[data-handle]')?'size':'move',id:s.id,start:p,orig:{...s}};paintSide(true);paintBoxes();return;}
   const s={id:newSlotId(),amount:null,x:p.x,y:p.y,w:0,h:0};d.slots.push(s);picked=s.id;drag={kind:'new',id:s.id,start:p,orig:{...s}};
  });
  boxes.addEventListener('pointermove',e=>{
   if(drag?.kind==='grid'){const p=point(e),a=drag.start;grid.ghost=gridGhost(a,p);paintBoxes();return;}
   if(!drag||!draft)return;const s=draft.slots.find(x=>x.id===drag.id);if(!s)return;const p=point(e),o=drag.orig,dx=p.x-drag.start.x,dy=p.y-drag.start.y;
   if(drag.kind==='new'){s.x=r5(Math.min(p.x,drag.start.x));s.y=r5(Math.min(p.y,drag.start.y));s.w=r5(Math.abs(dx));s.h=r5(Math.abs(dy));}
   else if(drag.kind==='move'){s.x=r5(clamp(o.x+dx,0,1-o.w));s.y=r5(clamp(o.y+dy,0,1-o.h));}
   else{s.w=r5(clamp(o.w+dx,0.01,1-o.x));s.h=r5(clamp(o.h+dy,0.01,1-o.y));}
   drag.moved=true;touch();
  });
  const end=()=>{
   if(drag?.kind==='grid'){drag=null;gridDrawn();return;}
   if(!drag||!draft){drag=null;return;}const s=draft.slots.find(x=>x.id===drag.id);
   if(drag.kind==='new'&&s&&(s.w<0.01||s.h<0.008)){draft.slots=draft.slots.filter(x=>x.id!==s.id);picked=null;}
   // 칸을 누르기만 했으면(옮기지 않음) 고친 것으로 치지 않는다
   const moved=drag.moved===true;drag=null;if(moved)touch();else{paintBoxes();drawCanvas();}paintSide(true);
   if(picked)setTimeout(()=>$('[data-slot-amount]')?.focus(),0);
  };
  boxes.addEventListener('pointerup',end);boxes.addEventListener('pointercancel',end);
 }
 // 칸 고치기 묶음마다 입력 이어 붙이기
 const markEdited=()=>{edited=true;changed?.();paintSaveBar();};
 function bindPicked(box){
  box.querySelector('[data-slot-amount]')?.addEventListener('input',e=>{const s=ensureDraft()?.slots.find(x=>x.id===picked);if(!s)return;const v=e.target.value.trim();s.amount=v===''?null:Math.max(1,Math.min(10000000,Math.round(Number(v))||1));touch();});
 }
 function bindSlotsPane(box){
  for(const inp of box.querySelectorAll('[data-grid]'))inp.addEventListener('input',()=>{const v=Math.round(Number(inp.value));if(!Number.isFinite(v))return;grid[inp.dataset.grid]=clamp(v,1,20);const t=box.querySelector('[data-grid-total]');if(t)t.textContent=`= ${num(grid.cols*grid.rows)}칸`;paintBoxes();});
  twoStep(box.querySelector('[data-slots-clear]'),'한 번 더 누르면 칸을 모두 지워요',()=>{const x=ensureDraft();if(!x)return;x.slots=[];picked=null;touch();paintSide(true);paintHint();});
 }
 function bindLookPane(box){
  for(const inp of box.querySelectorAll('[data-style]'))inp.addEventListener('input',()=>{const x=ensureDraft();if(!x)return;const k=inp.dataset.style;x.style={...x.style,[k]:k==='strokeW'?Number(inp.value):k==='bold'?inp.checked:inp.value};touch();});
  box.querySelector('[data-font-find]')?.addEventListener('input',e=>{fontPick.find=e.target.value.slice(0,40);const list=box.querySelector('[data-font-list]');if(list)list.innerHTML=fontButtons(viewBoard()?.style?.font);});
 }
 function bindBoardPane(box){
  box.querySelector('[data-title]')?.addEventListener('input',e=>{const x=ensureDraft();if(x){x.title=e.target.value.slice(0,20);markEdited();}});
 }
 // 스푼 수 한 번에 적기: 1번 칸부터 차례로
 function applyAmounts(){
  const x=ensureDraft(),ta=$('[data-amounts]');if(!x||!ta)return;
  const list=parseAmountUnits(ta.value),nums=slotNumbers(x.slots),order=[...x.slots].sort((a,b)=>nums.get(a.id)-nums.get(b.id));
  const bad=list.findIndex(v=>v===undefined);if(bad>=0){toast(`${bad+1}번째 수를 확인해 주세요. (1~10,000,000 · 하찌는 10하찌 · 비울 칸은 -)`);return;}
  // 하찌로 적은 칸은 하찌 칸(스티커는 잊는다), 수만 적은 칸은 스푼 칸, - 는 수만 비운다
  order.forEach((s,i)=>{if(i>=list.length)return;const v=list[i];if(v===null){s.amount=null;return;}s.amount=v.amount;if(v.unit==='heart'){s.unit='heart';delete s.sticker;}else delete s.unit;});
  touch();paintSide(true);
  toast(list.length===order.length?`칸 ${order.length}개에 수를 넣었어요. [저장]을 눌러 주세요.`:list.length<order.length?`앞의 ${list.length}칸에 넣었어요(칸은 ${order.length}개). [저장]을 눌러 주세요.`:`칸이 ${order.length}개라 뒤의 ${list.length-order.length}개는 넣지 않았어요.`);
 }
 // 글꼴 고르기
 function pickFont(key){
  const x=ensureDraft();if(!x)return;x.style={...x.style,font:key};touch();
  for(const b of el.querySelectorAll('[data-font]'))b.setAttribute('aria-pressed',String(b.dataset.font===key));
  const label=el.querySelector('[data-font-label]');if(label)label.textContent=fontLabel(key);
  readyFont(x.style).then(()=>{if(alive())drawCanvas();});
 }
 async function morefonts(btn){
  btn.disabled=true;fontPick.error='';
  try{await loadPcFonts();fontPick.open=true;}
  catch(e){fontPick.error=e?.name==='NotAllowedError'?'PC 글꼴을 읽는 것이 막혀 있어요.':String(e?.message||'PC 글꼴을 읽지 못했어요.');}
  paintSide(true);
 }
 async function saveEnds(value){
  try{state=await api('f/firstboard/ends',{board:sel,ends:value});paintAll();paintEnds(true);toast(value?'종료 날짜를 정했어요.':'종료 날짜를 지웠어요.');}
  catch(e){toast(e.message);paintEnds(true);}
 }
 // 이름 넣기 묶음마다 입력 이어 붙이기
 function bindNamesPane(box){
  for(const inp of box.querySelectorAll('[data-name]')){
   const commit=async()=>{const before=fillsOf(sel)[inp.dataset.name]?.name||'',now=inp.value.trim().slice(0,40);if(now===before)return;
    try{state=await api('f/firstboard/fill',{board:sel,slot:inp.dataset.name,name:now});paintAll();if(now)toast(`${now} 님을 적었어요.`);}catch(e){toast(e.message);}};
   inp.addEventListener('keydown',e=>{if(enterKey(e)){e.preventDefault();inp.blur();}if(e.key==='Escape'){inp.value=fillsOf(sel)[inp.dataset.name]?.name||'';inp.blur();}});
   inp.addEventListener('change',()=>void commit());
   inp.addEventListener('focus',()=>{if(picked!==inp.dataset.name){picked=inp.dataset.name;paintBoxes();box.querySelectorAll('[data-row]').forEach(li=>li.classList.toggle('fb-sel',li.dataset.row===picked));}});
  }
 }
 function bindChatPane(box){
  box.querySelector('[data-chat-max]')?.addEventListener('change',async e=>{const v=e.target.value.trim(),m=v===''?0:Math.round(Number(v));if(!Number.isFinite(m)||m<0||m>80){toast('보낼 칸 수는 0~80(비우면 모두)으로 적어 주세요.');return;}try{state=await api('f/firstboard/options',{chatMax:m});e.target.blur();paintAll();toast(m?`${m}칸까지 보내요.`:'모든 칸을 보내요.');}catch(err){toast(err.message);}});
 }
 function bindSetPane(box){
  for(const b of box.querySelectorAll('[data-opt]')){
   const k=b.dataset.opt;
   if(!Object.hasOwn(state,'autoFillLocked')){
    b.addEventListener('click',async()=>{
     const on=b.getAttribute('aria-checked')!=='true';paintSwitch(b,on);
     try{state=await api('f/firstboard/options',{[k]:on});toast(on?'켰어요.':'껐어요.');}
     catch(e){paintSwitch(b,!on);toast(e.message);}
    });continue;
   }
   if(k==='autoFill'&&state.autoFillLocked){
    b.disabled=true;b.title='PLUS에서 사용할 수 있어요.';
    b.closest('.jf-switch').querySelector('.jf-switch-k').append(' · PLUS');continue;
   }
   b.addEventListener('click',async()=>{
    const on=b.getAttribute('aria-checked')!=='true';
    b.disabled=true;
    try{
     state=await api('f/firstboard/options',{[k]:on});
     const actual=k==='album'?state.album?.on===true:k==='autoBg'?state.options.autoBg===true:state.options[k]!==false;
     paintSwitch(b,actual);
     toast(actual===on?(actual?'켰어요.':'껐어요.'):'설정을 바꾸지 못했어요.');
    }catch(e){toast(e.message);}finally{b.disabled=false;}
   });
  }
  twoStep(box.querySelector('[data-clear-all]'),'한 번 더 누르면 모두 지워요',async()=>{try{state=await api('f/firstboard/clear',{board:sel});toast('이 판의 이름을 모두 지웠어요.');paintAll();}catch(e){toast(e.message);}});
 }

 // ── 단추 ──
 el.addEventListener('pointerdown',e=>{const d=$('[data-endpop]');if(d?.open&&!d.contains(e.target)){d.open=false;endsOpen=false;}});
 el.addEventListener('click',async e=>{
  const b=e.target.closest?.('button');if(!b||!el.contains(b))return;const d=b.dataset;
  if(d.tab){showTab(d.tab);return;}
  if(d.board!==undefined){if(d.board===sel)return;if(edited&&!confirm('고친 칸을 저장하지 않았어요. 버리고 다른 판을 볼까요?'))return;draft=null;edited=false;saved?.();sel=d.board;picked=null;mode='names';paintAll();return;}
  if(d.new!==undefined){if(edited&&!confirm('고친 칸을 저장하지 않았어요. 버리고 새 박제판을 만들까요?'))return;fileFor='new';fileInput.value='';fileInput.click();return;}
  if(d.replace!==undefined){fileFor='replace';fileInput.value='';fileInput.click();return;}
  if(d.mode){if(d.mode===mode)return;if(mode==='edit'&&draft){if(edited&&!confirm('고친 칸을 저장하지 않았어요. 버릴까요?'))return;draft=null;edited=false;saved?.();if(sel==='__new')sel=state?.active||boards()[0]?.id||null;}mode=d.mode;picked=null;paintAll();return;}
  if(d.savePng!==undefined){await savePng(b);return;}
  if(d.bg){await background(d.bg,b);return;}
  if(d.clearSlot){try{state=await api('f/firstboard/fill',{board:sel,slot:d.clearSlot,name:''});paintAll();}catch(err){toast(err.message);}return;}
  // 칸에 넣기는 5초 미루고 [되돌리기](undo-band.js — 되돌리면 넣지 않는다)
  if(d.pick){if(!picked){toast('먼저 그림이나 목록에서 넣을 칸을 눌러 주세요.');return;}const slot=picked,recent=d.pick;try{const r=await later({label:'박제 칸에 넣기',key:'firstboard:pick:'+recent,run:()=>api('f/firstboard/pick',{slot,recent})});if(r.undone){toast(UNDO_TEXT.undone);return;}if(r.dup){toast(UNDO_TEXT.dup);return;}state=r.value;toast('칸에 넣었어요.');paintAll();}catch(err){toast(err.message);}return;}
  if(d.ask){const slot=d.ask,recent=state.ask?.recent;try{const r=await later({label:'박제 칸에 넣기',key:'firstboard:pick:'+recent,run:()=>api('f/firstboard/pick',{slot,recent})});if(r.undone){toast(UNDO_TEXT.undone);return;}if(r.dup){toast(UNDO_TEXT.dup);return;}state=r.value;toast('칸에 넣었어요.');paintAll();}catch(err){toast(err.message);}return;}
  if(d.askSkip!==undefined){state={...state,ask:null};paintSide();return;}
  if(d.chatSend!==undefined){b.disabled=true;try{const r=await api('f/firstboard/chat',{board:sel});state=r;toast(r.sent>1?`채팅으로 보냈어요(${r.sent}번에 나눠서).`:'채팅으로 보냈어요.');paintAll();}catch(err){toast(err.message);}finally{b.disabled=false;}return;}
  if(d.chatCopy!==undefined){const text=viewBoard()?.chat?.[Number(d.chatCopy)]||'';try{await navigator.clipboard.writeText(text);toast('복사했어요. 스푼 채팅에 붙여 넣어 주세요.');}catch{toast('복사하지 못했어요. 글을 직접 골라 복사해 주세요.');}return;}
  if(d.albumNow!==undefined){b.disabled=true;try{state=await api('f/firstboard/album',{board:sel});toast('곧 추억앨범에 올려요.');paintAll();}catch(err){toast(err.message);}finally{b.disabled=false;}return;}
  if(d.activate!==undefined){try{state=await api('f/firstboard/activate',{id:sel});toast('이 판을 방송용으로 정했어요.');paintAll();}catch(err){toast(err.message);}return;}
  if(d.saveBoard!==undefined){await saveBoard(b);return;}
  if(d.font!==undefined){pickFont(d.font);return;}
  if(d.fontMore!==undefined){await morefonts(b);return;}
  if(d.gridStart!==undefined){if(!ensureDraft())return;grid.on=true;grid.step=1;grid.first=null;grid.ghost=null;picked=null;paintBoxes();paintSide(true);paintHint();return;}
  if(d.gridCancel!==undefined){grid.on=false;grid.step=1;grid.first=null;grid.ghost=null;paintBoxes();paintSide(true);paintHint();return;}
  if(d.amountsApply!==undefined){applyAmounts();return;}
  if(d.endsClear!==undefined){await saveEnds('');return;}
  if(d.discard!==undefined){draft=null;edited=false;saved?.();if(sel==='__new'){sel=state?.active||boards()[0]?.id||null;mode='names';}picked=null;paintAll();paintSide(true);return;}
  if(d.delSlot!==undefined){const x=ensureDraft();if(x){x.slots=x.slots.filter(s=>s.id!==picked);picked=null;touch();paintSide(true);}return;}
  if(d.dup!==undefined){const x=ensureDraft(),s=x?.slots.find(v=>v.id===picked);if(s){const c={...s,id:newSlotId(),x:r5(clamp(s.x+0.02,0,1-s.w)),y:r5(clamp(s.y+s.h+0.01,0,1-s.h))};delete c.sticker;x.slots.push(c);picked=c.id;touch();paintSide(true);}return;}
  if(d.slotUnit){const s=ensureDraft()?.slots.find(v=>v.id===picked);if(s){const heart=d.slotUnit==='heart';if(heart===(s.unit==='heart'))return;if(heart){s.unit='heart';delete s.sticker;}else delete s.unit;touch();paintSide(true);}return;}
  if(d.removeBoard!==undefined){await removeBoard();return;}
  if(d.stickerForget!==undefined){const s=ensureDraft()?.slots.find(v=>v.id===picked);if(s){s.sticker='';touch();paintSide(true);toast('스티커를 잊었어요. [저장]을 눌러 주세요.');}return;}
 });
 window.addEventListener('keydown',onKey);
 function onKey(e){if(!alive()||mode!=='edit'||!picked)return;if(e.key!=='Delete'||e.target.closest?.('input,select,textarea'))return;const x=ensureDraft();if(!x)return;x.slots=x.slots.filter(s=>s.id!==picked);picked=null;touch();paintSide(true);}

 fileInput.addEventListener('change',async()=>{
  const file=fileInput.files?.[0];if(!file)return;
  try{
   const art=await readArt(file);
   if(fileFor==='replace'&&viewBoard()){const x=ensureDraft();x.newArt=art.data;x.w=art.w;x.h=art.h;imgKey='';touch();paintBody();toast('그림을 바꿨어요. [저장]을 눌러야 저장돼요.');return;}
   draft={id:null,title:'',w:art.w,h:art.h,art:0,slots:[],style:{...STYLE_DEFAULTS},newArt:art.data};edited=true;sel='__new';mode='edit';picked=null;changed?.();paintAll();
   toast(fingerText('그림 위를 끌어서 이름 칸을 만들어 주세요.'));
  }catch(err){toast(err.message);}
 });

 // 박제판 지우기: 확인 창(이 PC 의 이름 기록도 함께 — 추억앨범에 올린 글은 그대로) → f/firstboard/remove
 async function removeBoard(){
  const b=realBoard();if(!b)return;
  const ok=await confirmBox(`'${b.title||'최초 박제판'}' 박제판을 지울까요?\n${savedText('이 PC의 이름 기록도 함께 지워져요.')} 추억앨범에 올린 글은 그대로예요.`,'박제판 지우기');
  if(!ok||!alive())return;
  try{state=await api('f/firstboard/remove',{id:b.id});draft=null;edited=false;saved?.();sel=null;picked=null;mode='names';toast('박제판을 지웠어요.');paintAll();}catch(err){toast(err.message);}
 }
 async function saveBoard(btn){
  if(!draft)return;btn.disabled=true;
  try{
   const board={...(draft.id?{id:draft.id}:{}),title:draft.title,w:draft.w,h:draft.h,slots:draft.slots.map(({id,amount,x,y,w,h,unit,sticker})=>({id,amount,x,y,w,h,...(unit==='heart'?{unit}:{}),...(typeof sticker==='string'?{sticker}:{})})),style:draft.style};
   const r=await api('f/firstboard/save',{board,...(draft.newArt?{art:draft.newArt}:{})});
   state=r;sel=r.id;draft=null;edited=false;saved?.();images.clear();imgKey='';toast('박제판을 저장했어요.');paintAll();paintSide(true);
  }catch(e){toast(e.message);btn.disabled=false;}
 }
 async function savePng(btn){
  const b=viewBoard();if(!b)return;btn.disabled=true;
  try{
   const image=await boardImage(b);
   const canvas=await renderBoard({image,board:b,fills:fillsOf(b.id)});
   const blob=await toBlob(canvas,'image/png'),url=URL.createObjectURL(blob),a=document.createElement('a');
   a.href=url;a.download=fileName(b.title);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
   toast('그림을 저장해요. 저장할 곳을 골라 주세요.');
  }catch(e){toast(e.message);}finally{btn.disabled=false;}
 }
 async function background(action,btn){
  btn.disabled=true;
  try{
   state=await api('f/firstboard/bg',{action});paintActs();
   if(action==='show'){toast('박제판을 배사로 올리고 있어요.');await runBackgroundJob(api).catch(e=>toast(e.message));try{state=await api('f/firstboard/state');}catch{}}
   else toast('원래 배경으로 돌리고 있어요.');
  }catch(e){toast(e.message);}finally{btn.disabled=false;paintActs();}
 }

 function paintAll(){if(!alive()||!state)return;pickDefault();paintBoards();paintBody();}
 const poll=poller(async()=>{const next=await api('f/firstboard/state');if(!alive())return;state=next;paintAll();},2000,{alive});
 return()=>{stopped=true;poll.stop();window.removeEventListener('keydown',onKey);};
}

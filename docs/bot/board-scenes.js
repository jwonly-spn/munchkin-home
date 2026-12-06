// 방송판 장면(2026-10-25 사용자 "방송 상황판에 우리 봇의 모든 기능을 모아 놓을 수 있게 — OBS 처럼 어떤 기능을 띄울지 DJ 가 선택"
//  · "장면 — 게임 방송·플리방·토크를 만들어 두고 DJ 가 더해요").
// 봇 상황판(board-ui.js)·송출 봇 칸(studio-bot-panel.js)·엔진(features/board.mjs — 저장된 장면이 없을 때)이 같이 쓴다.
// 칸 이름: 상황판이 직접 그리는 칸(nums·running·…) + 기능 칸('f:' + 기능 — 내용은 엔진이 만든다, src/bot/board-cards.mjs).
// 크기: s 작게(한 줄에 셋) · m 보통(둘) · l 크게(한 줄 전체). 창이 좁으면 모두 한 줄 전체.
export const BUILTIN_CELLS=Object.freeze([
 ['nums','숫자 (청취자·하트·후원)'],['running','진행 중'],['miss','놓친 질문'],['starts','바로 시작'],['notices','기다리는 일'],['joins','방금 들어온 사람'],['thanks','후원 감사']
]);
export const FEATURE_CELLS=Object.freeze([
 ['f:games','미니게임'],['f:ox','OX 서바이벌'],['f:lucky','럭키 드로우'],
 // 뽑기판(2026-11-10): 남은 칸·남은 당첨 · [채팅에 알리기] · 시작 전이면 [뽑기판 시작]
 ['f:pick','뽑기판'],
 ['f:gauge','하트 게이지'],['f:teams','팀대항전'],['f:auction','경매'],
 ['f:songs','신청곡'],['f:kiugi','키우기 이벤트'],['f:stock','냥스피'],['f:mood','방송 분위기'],
 // 최초 박제판(2026-10-27): 몇 칸 찼는지 · "어느 칸?" 답하기 · 배사로 올리기
 ['f:firstboard','최초 박제판']
]);
export const ALL_CELLS=Object.freeze([...BUILTIN_CELLS,...FEATURE_CELLS]);
export const SIZES=Object.freeze(['s','m','l']);
export const SIZE_LABEL=Object.freeze({s:'작게',m:'보통',l:'크게'});
export const SCENE_MAX=12,SCENE_NAME_MAX=20;
const NAMES=new Map(ALL_CELLS);
export const cellName=key=>NAMES.get(key)||key;
export const isCell=key=>NAMES.has(key);
// 처음 장면: 기본(지금까지의 상황판 모양 그대로) · 게임 방송 · 플리방 · 토크. DJ 가 더하고 이름을 바꾸고 지울 수 있다.
export const SCENE_PRESETS=Object.freeze([
 {id:'basic',name:'기본',cards:[['nums','l'],['running','l'],['miss','l'],['starts','l'],['notices','l'],['joins','l'],['thanks','l']]},
 {id:'game',name:'게임 방송',cards:[['nums','l'],['f:games','m'],['f:ox','m'],['f:lucky','m'],['f:pick','m'],['f:gauge','m'],['f:teams','m'],['f:kiugi','m'],['miss','l'],['joins','m'],['thanks','m']]},
 {id:'playlist',name:'플리방',cards:[['nums','l'],['f:songs','l'],['f:stock','m'],['f:kiugi','m'],['f:lucky','m'],['f:pick','m'],['f:mood','m'],['joins','m'],['thanks','m']]},
 {id:'talk',name:'토크',cards:[['nums','l'],['miss','l'],['notices','l'],['f:mood','m'],['f:kiugi','m'],['joins','m'],['thanks','m']]}
].map(s=>Object.freeze({...s,cards:Object.freeze(s.cards.map(c=>Object.freeze(c)))})));
export function presetScene(id){const s=SCENE_PRESETS.find(x=>x.id===id);return s?{id:s.id,name:s.name,cards:s.cards.map(c=>[c[0],c[1]])}:null;}
// quick: 송출 빠른 단추(칸·단추) · hotkeys: F1~F8 을 언제 받을지(focus 송출 창이 앞에 있을 때만 · global 늘 · off 안 씀)
export function defaultLayout(){return{v:1,current:'basic',scenes:SCENE_PRESETS.map(s=>presetScene(s.id)),quick:[],hotkeys:'focus'};}
// 새 장면 번호(겹치지 않게)
export function newSceneId(scenes){const used=new Set((scenes||[]).map(s=>s.id));for(let i=1;i<1000;i++){const id='s'+i;if(!used.has(id))return id;}return 's'+Date.now().toString(36);}
// 장면 안의 칸 차례 바꾸기(from 자리의 칸을 to 자리로) — 끌어 옮기기·◀▶ 가 쓴다. 직접 정한 크기(셋째 칸)도 그대로 따라간다.
export function moveCard(cards,from,to){const list=cards.map(copyCard);if(from<0||from>=list.length)return list;const [x]=list.splice(from,1);list.splice(Math.max(0,Math.min(list.length,to)),0,x);return list;}

// ── 칸 크기 직접 바꾸기(2026-11-05 사용자 "상황판 칸을 웹 창처럼 자유롭게 줄이고 늘리게") ──
// 칸 = [칸 이름, 크기(s·m·l), {w,h}?]. 셋째 칸은 직접 정한 크기일 때만 있다:
//  w = 너비(한 줄 12칸 가운데 2~12칸) · h = 높이(px, 10px 단위 80~1400, 없으면 내용 높이).
// 둘째 칸(s·m·l)은 예전 판(송출 봇 칸·예전 먼치킨)이 읽는 대강의 크기라 늘 함께 맞춘다(너비 4칸 이하 작게 · 8칸 이하 보통 · 그 위 크게).
// 셋째 칸이 하나도 없는 장면은 예전 모양 그대로 그린다(board-ui.js — 12칸 줄에 작게 4·보통 6·크게 12).
export const GRID_COLS=12,WIDTH_MIN=2,WIDTH_MAX=12,HEIGHT_MIN=80,HEIGHT_MAX=1400,HEIGHT_STEP=10;
export const SIZE_COLS=Object.freeze({s:4,m:6,l:12});
const plainBox=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const clampNum=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
// 셋째 칸 고르기: 숫자가 아니면 버리고, 넘치면 끝으로 맞춘다. 남는 것이 없으면 null(셋째 칸 없음).
export function cleanBox(v){
 if(!plainBox(v))return null;
 const out={};
 if(typeof v.w==='number'&&Number.isFinite(v.w))out.w=clampNum(Math.round(v.w),WIDTH_MIN,WIDTH_MAX);
 if(typeof v.h==='number'&&Number.isFinite(v.h)&&v.h>0)out.h=clampNum(Math.round(v.h/HEIGHT_STEP)*HEIGHT_STEP,HEIGHT_MIN,HEIGHT_MAX);
 return Object.keys(out).length?out:null;
}
export const sizeForWidth=w=>w<=4?'s':w<=8?'m':'l';
export const hasBox=card=>Array.isArray(card)&&plainBox(card[2])&&(card[2].w!==undefined||card[2].h!==undefined);
// 칸의 너비(12칸 가운데)·높이(0 = 내용 높이)
export const cardWidth=card=>hasBox(card)&&Number.isFinite(card[2].w)?card[2].w:SIZE_COLS[card?.[1]]||SIZE_COLS.m;
export const cardHeight=card=>hasBox(card)&&Number.isFinite(card[2].h)?card[2].h:0;
export function copyCard(c){const box=cleanBox(c?.[2]);return box?[c[0],c[1],box]:[c[0],c[1]];}
// 칸에 크기를 정한다. patch: {w?, h?} — w:null 은 너비를 크기(s·m·l)로 되돌리고, h:0|null 은 내용 높이로. 너비를 정하면 둘째 칸도 맞춘다.
export function withBox(card,patch={}){
 const now=hasBox(card)?{...card[2]}:{},next={...now};
 if(Object.hasOwn(patch,'w')){if(patch.w===null)delete next.w;else next.w=patch.w;}
 if(Object.hasOwn(patch,'h')){if(!patch.h)delete next.h;else next.h=patch.h;}
 const box=cleanBox(next),size=box?.w!==undefined?sizeForWidth(box.w):card[1];
 return box?[card[0],size,box]:[card[0],size];
}
// 크기 글: "6칸 × 320px" · "6칸 × 높이 자동"
export const boxText=(w,h)=>`${w}칸 × ${h?`${h}px`:'높이 자동'}`;
// 칸 놓기(직접 크기를 정한 장면): 차례대로, 그 너비가 들어가는 자리 가운데 가장 위에 놓는다 — 아래가 빈 칸으로 다음 칸이 올라온다.
// 높이가 같으면 칸 밑에 빈틈이 가장 적은 자리(가운데 줄의 칸이 옆 줄 밑으로 끼어들지 않게), 그것도 같으면 왼쪽.
// items = [{w, h(px)}] → {places:[{col, top}], height}. 너비는 cols 안으로 줄인다.
export function packCards(items,{cols=GRID_COLS,gap=0}={}){
 const sky=new Array(cols).fill(0),places=[];
 for(const it of items){
  const w=clampNum(Math.round(Number(it?.w)||cols),1,cols),h=Math.max(0,Number(it?.h)||0);
  let best=0,bestTop=Infinity,bestWaste=Infinity;
  for(let c=0;c+w<=cols;c++){
   const span=sky.slice(c,c+w),top=Math.max(...span),waste=span.reduce((s,v)=>s+top-v,0);
   if(top<bestTop-0.5||(Math.abs(top-bestTop)<=0.5&&waste<bestWaste-0.5)){bestTop=top;bestWaste=waste;best=c;}
  }
  places.push({col:best,top:bestTop});
  for(let c=best;c<best+w;c++)sky[c]=bestTop+h+gap;
 }
 return{places,height:Math.max(0,Math.max(0,...sky)-gap)};
}
// 끌어 옮길 때 놓을 자리: from 칸을 target 칸 앞(after=false)·뒤(after=true)로 → moveCard 의 to
export function dropIndex(from,target,after){return after?(target>from?target:target+1):(target>from?target-1:target);}

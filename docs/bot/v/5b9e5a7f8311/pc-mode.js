// 2026-11-20 PC 모드 7 — 화면이 지금 PC 모드(최고사양·고사양·중사양·저사양 — 12/19 이름)를 아는 곳.
//  모드와 그 효과는 본체가 지킨다(desktop/pc-mode-side.cjs). 화면은 본체가 준 status 의 effects 를 그대로 쓴다 — 모드별 효과 표를 여기 다시 적지 않는다.
//  - startPcMode(): 본체에 지금 상태를 묻고(window.studioWindow.pcMode('status')), <html data-pc-mode="…"> 를 붙이고, 바뀔 때마다(onPcMode) 다시 맞춘다.
//    첫 답의 사양(spec)은 비어 있을 수 있다 — 진단이 끝나면 본체가 한 번 더 알려 준다.
//  - 본체가 없으면(브라우저로 연 화면·시험) 최고로 두고 아무것도 하지 않는다. 본체가 거절해도 같다.
//  - <html data-pc-mode> 가 best 가 아니면 pc-mode.css 가 흐림·계속 도는 반짝을 끈다.
// 받기 전에 쓰는 값 하나(= 모드 표의 최고 줄 — tests/split/pc-mode-bot.test.mjs 가 같은지 지킨다).
const BEFORE=Object.freeze({viewerFps:15,autoCapture:'setting',captureFps:null,effects:true,supertonic:true,bossAutoplay:true,boardMs:1000,donationCard:false,suggestSingle:false});
let state={mode:'best',effects:BEFORE,status:null};
const listeners=new Set();

// 지금 모드의 효과(받기 전엔 최고).
export function pcEffects(){return state.effects;}
// 지금 상태: {mode, effects, status(본체가 준 것 그대로 — 받기 전엔 null)}
export function pcModeState(){return state;}
// 효과가 바뀔 때마다 fn(effects, mode, status). 돌려주는 함수를 부르면 그만 듣는다.
export function onPcEffects(fn){if(typeof fn!=='function')return()=>{};listeners.add(fn);return()=>{listeners.delete(fn);};}

function apply(status,root){
 if(!status||typeof status.mode!=='string'||!status.effects||typeof status.effects!=='object')return;
 state={mode:status.mode,effects:status.effects,status};
 try{if(root?.dataset)root.dataset.pcMode=status.mode;}catch{}
 for(const fn of [...listeners]){try{fn(state.effects,state.mode,status);}catch{}}
}

// ask:false = 묻지 않고 듣기만(콘텐츠 미리설정 창 — 본체가 화면 요청을 받아 주지 않는 창이라 물으면 거절 오류만 남는다. 본체가 그 창이 다 불린 뒤 한 번 보내 준다).
export function startPcMode({api=globalThis.window?.studioWindow,root=globalThis.document?.documentElement,ask=true}={}){
 if(typeof api?.pcMode!=='function')return Promise.resolve(state);
 try{api.onPcMode?.(status=>apply(status,root));}catch{}
 if(!ask)return Promise.resolve(state);
 return Promise.resolve().then(()=>api.pcMode('status')).then(status=>{apply(status,root);return state;},()=>state);
}

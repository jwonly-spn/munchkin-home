// 실험실(2026-12-12 대격변 묶음 5 — 기획서 "새 기능을 먼저 켜 보는 칸이에요").
// 아직 다듬는 중인 기능을 DJ 가 골라서 먼저 켜 보는 곳. 켜고 끄는 값은 이 PC 의 localStorage 'jun-labs'({열쇠:true}) 하나에만 —
//  엔진 설정이 아니라서 꺼도 저장된 설정은 그대로 남고, 끄면 바로 원래 화면으로 돌아간다(설정 이사 파일에도 함께 담긴다 — settings-move-ui.js PREF_KEYS).
// 다른 묶음이 실험 기능을 더할 때는 LABS 에 한 줄만 더하고, 기능 쪽에서는 labOn('열쇠') 만 부른다.
//  ready:false = 아직 못 켜는 자리(준비 중 한 줄만 보임).
// 청취자 정보는 다루지 않는다.
export const LABS_KEY='jun-labs';
export const LABS=Object.freeze([
 {key:'wheel',title:'돌아가는 룰렛 판',desc:'청취자가 !룰렛을 치면 내 화면에 작은 룰렛 판이 돌아가요. 결과는 지금처럼 채팅으로도 나가요.',where:'콘텐츠 › 룰렛 · 꾸미기',ready:true},
 {key:'shopUpload',title:'먼치킨 가게에 올리기',desc:'내 테마·배치·효과음 묶음을 다른 DJ와 나눠요. 올리기는 먼치킨 회원만 할 수 있어요. 받기는 실험실 없이도 누구나 돼요.',where:'콘텐츠 › 먼치킨 가게',ready:true},
 {key:'flowsNew',title:'자동화 새 조합',desc:'"이럴 때 → 이렇게" 카드를 처음부터 새로 만들어요. 지금 있는 인사·스티커 보상 카드는 실험실 없이도 고칠 수 있어요.',where:'콘텐츠 › 자동화',ready:true},
 {key:'voiceAi',title:'AI 목소리 바꾸기',desc:'그래픽 카드로 목소리를 바꿔요. 아직 만들고 있어요.',where:'먼치킨 LIVE › 소리',ready:false},
 {key:'voiceCommand',title:'음성 명령',desc:'Ctrl+Alt+C 를 누르는 동안 "다음 곡", "퀴즈 시작"처럼 말하면 바로 버튼이 움직여요. 목소리는 이 PC 안에서만 알아들어요.',where:'방송 중 › 바로 버튼 판',ready:true},
]);
const read=()=>{try{const v=JSON.parse(globalThis.localStorage?.getItem(LABS_KEY)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}catch{return {};}};
// 이 실험 기능을 켰나(준비 중인 것은 늘 false)
export function labOn(key){const lab=LABS.find(l=>l.key===key);return Boolean(lab?.ready&&read()[key]===true);}
export function labStates(){const v=read();return LABS.map(l=>({...l,on:Boolean(l.ready&&v[l.key]===true)}));}
// 켜고 끄기 → 다른 창(따로 띄운 칸·미니 바)도 storage 알림으로 바로 안다
export function setLab(key,on){
 const lab=LABS.find(l=>l.key===key);if(!lab?.ready)return false;
 const v=read();if(on)v[key]=true;else delete v[key];
 try{globalThis.localStorage?.setItem(LABS_KEY,JSON.stringify(v));}catch{return false;}
 try{globalThis.dispatchEvent?.(new CustomEvent('mk-labs',{detail:{key,on:Boolean(on)}}));}catch{}
 return true;
}
// 바뀔 때 부르기(이 창에서 바꾼 것 + 다른 창에서 바꾼 것) → 그만 듣기 함수
export function onLabsChange(fn){
 const a=e=>fn(e?.detail||null),b=e=>{if(e?.key===LABS_KEY)fn(null);};
 globalThis.addEventListener?.('mk-labs',a);globalThis.addEventListener?.('storage',b);
 return()=>{globalThis.removeEventListener?.('mk-labs',a);globalThis.removeEventListener?.('storage',b);};
}

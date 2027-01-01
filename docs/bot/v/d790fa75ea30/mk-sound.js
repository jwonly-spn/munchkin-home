// 먼치킨 소리 세트(2026-12-12 대격변 묶음 1 — soundweaver 의 이름표로 고른 짧은 소리 · MIT, public/feel/sounds/LICENSE-soundweaver.txt).
// 규칙(묶음.md 주의할 점): ① 방송에는 안 나가게 ② DJ 가 끌 수 있게 ③ 헤드셋이 아니면 저절로 작게.
//  · 송출은 PC 소리를 통째로 담을 수 있어서(input-capture.cjs loopback) 방송 중에는 '자동'이면 소리를 내지 않는다. '늘 켜기'는 DJ 가 고른 것(설정 화면에 경고).
//  · 헤드셋·이어폰이 아니거나 모르면(장치 이름을 못 읽음) 절반 크기로.
//  · 웹봇(브라우저)은 처음에 꺼짐.
//  · 진짜 소리 파일만 재생한다(HTMLAudioElement · 만들어 내는 소리 없음). 첫 누름 전에는 브라우저가 막는다 — 막히면 조용히 넘어간다.
const FILES=Object.freeze({
 on:{file:'toggle-switch-on',volume:.4},      // 스위치 켬 — "작고 깔끔한 딸깍"
 off:{file:'toggle-switch-off',volume:.38},   // 스위치 끔 — 켬과 짝
 ok:{file:'success-subtle-ping',volume:.38},  // 저장·완료 — 낮은 확인음
 fail:{file:'error-soft-thud',volume:.4},     // 못 했어요 — 부드러운 둔탁음(놀라지 않게)
 tap:{file:'click-soft-tap',volume:.35},      // 길게 눌러 확인 끝
 pop:{file:'popover-pop',volume:.32},         // 창이 뜸
 cheer:{file:'success-celebrate',volume:.5},  // 축하 순간
 tick:{file:'tap-ui-tick',volume:.3},         // 시작 의식 3·2·1
 start:{file:'success-warm-chime',volume:.48},// 방송 시작!
});
export const SOUND_NAMES=Object.freeze(Object.keys(FILES));
const HEADSET=/헤드셋|헤드폰|이어폰|이어버드|에어팟|버즈|핸즈프리|headset|headphone|earphone|earbud|airpods|buds|hands-?free/i;
export const isHeadsetLabel=label=>HEADSET.test(String(label||''));

let state={mode:'auto',volume:.5,live:false,web:false,output:'unknown'};
// mk-feel.js 가 설정·방송 상태를 알려 준다
export function setSoundState(patch){state={...state,...patch};}
export const soundState=()=>({...state});
// 지금 소리를 낼지·얼마나 크게(0~1). 시험에서도 쓴다.
export function soundLevel(name,s=state){
 const f=FILES[name];if(!f)return 0;
 // 방송 중에는 어떤 때도 소리를 내지 않는다(송출이 PC 소리를 함께 보내면 방송에 섞인다 — 기획서 "방송에는 절대 안 나가게")
 if(s.mode==='off'||s.live)return 0;
 if(s.mode==='auto'){
  if(s.web)return 0;
  const base=f.volume*s.volume;
  return s.output==='headset'?base:base*.5;
 }
 return f.volume*s.volume; // 늘 켜기: 스피커여도 줄이지 않는다
}
const cache=new Map();
const url=name=>new URL(`/bot/feel/sounds/${FILES[name].file}.wav`,import.meta.url).href;
export function playSound(name,{force=false}={}){
 // 들어 보기(force)는 끄기·스피커여도 들려주지만, 방송 중에는 들어 보기도 막는다
 const level=state.live?0:force?FILES[name]?.volume*Math.max(.2,state.volume):soundLevel(name);
 if(!level||!globalThis.Audio)return false;
 try{
  let base=cache.get(name);if(!base){base=new Audio(url(name));base.preload='auto';cache.set(name,base);}
  const a=base.paused?base:base.cloneNode();a.volume=Math.max(0,Math.min(1,level));a.currentTime=0;
  const p=a.play();if(p&&typeof p.catch==='function')p.catch(()=>{});
  return true;
 }catch{return false;}
}
// 소리 나가는 장치가 헤드셋인지(이름으로). 이름을 못 읽으면 'unknown'(→ 절반 크기).
export async function detectOutput(){
 try{
  const list=await navigator.mediaDevices?.enumerateDevices?.();
  const outs=(list||[]).filter(d=>d.kind==='audiooutput');
  const pick=outs.find(d=>d.deviceId==='default')||outs[0];
  const label=pick?.label||'';
  state.output=!label?'unknown':isHeadsetLabel(label)?'headset':'speaker';
 }catch{state.output='unknown';}
 return state.output;
}

// 보스 장면을 칸에 꽉 맞춰 띄우기: 높이 한도·짧은 이름표·남는 곳의 배경을 정해 전투 장면(kiugi/s2/battle)에 넘긴다.
const BG=Object.freeze({fire:'volcano',water:'sea',grass:'forest',earth:'canyon',wind:'sky',electric:'storm'});
// 우리 방 싸움이라 '#방 이름'은 빼고, 옆 이름표와 겹치지 않게 줄인다
export function shortName(m,max=5){
 const full=String(m?.label||m?.name||'').trim(),name=full.replace(/#[^#]*$/,'').trim()||full,cut=[...name];
 return cut.length>max?cut.slice(0,max-1).join('')+'…':name;
}
// 칸 안에 16:9 로 가장 크게
export const fillHeight=(w,h)=>Math.max(120,Math.floor(Math.min(Number(h)||Infinity,(Number(w)||320)*9/16)));
export const loadScene=(scene,{names=5}={})=>async()=>{
 const m=await import('../kiugi/s2/battle/battle-scene.js');
 return {...m,playFight(stage,script,opts={}){
  scene.dataset.bg=BG[script?.boss?.type]||'sea';
  return m.playFight(stage,script,{...opts,nameOf:x=>shortName(x,names),maxHeight:()=>fillHeight(scene.clientWidth,scene.clientHeight)});
 }};
};

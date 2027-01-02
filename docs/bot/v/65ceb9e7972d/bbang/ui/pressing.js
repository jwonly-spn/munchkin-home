// 지금 마우스나 손가락으로 누르고 있는 자리. 1초마다 새로 그리는 화면이 누르던 단추를 바꾸면
// 브라우저가 그 누름을 버려요. 그래서 누르는 동안에는 그 부분을 다시 그리지 않아요.
let held=null;
const doc=globalThis.document;
doc?.addEventListener('pointerdown',e=>{if(!e.button)held=e.target;},true);
doc?.addEventListener('click',()=>{held=null;},true);
for(const type of ['pointerup','pointercancel'])doc?.addEventListener(type,()=>setTimeout(()=>{held=null;}),true);
export const pressing=box=>!!held&&box.contains(held);

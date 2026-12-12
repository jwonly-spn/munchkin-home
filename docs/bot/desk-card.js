// 칸 창(card.html)에 묶음 2 를 더하는 작은 파일(2026-12-12 대격변 묶음 2):
//  테마(desk-theme.js) · 따로 띄운 칸 창이면 위쪽 줄에 투명도 + 통과 띠 · 칸 나누기 판 안(?dock=1)이면 위쪽 줄 없이 칸만.
import {watchTheme} from './desk-theme.js';
import {alphaControl,watchPass} from './desk-pip.js';
watchTheme();
const docked=new URLSearchParams(location.search).get('dock')==='1';
const bridge=window.studioWindow;
if(docked)document.body.classList.add('pip-docked');
else if(typeof bridge?.cardWindow==='function'){
 const bar=document.querySelector('.cw-bar');
 if(bar){
  const alpha=alphaControl({bridge,toast:t=>{const el=document.getElementById('toast');if(el){el.textContent=t;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2400);}}});
  bar.append(alpha.el);
  bridge.cardWindow('status').then(s=>alpha.set(s?.alpha??1)).catch(()=>alpha.el.remove());
 }
 watchPass(bridge);
}
// 크기별 모양: 좁으면 숫자만 · 넓으면 30분 흐름 그래프(desk-size.js)
import('./desk-size.js').then(m=>m.watchSparks()).catch(()=>{});

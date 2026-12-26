// 따로 띄운 창의 위쪽 줄(2026-12-12 대격변 묶음 2 — 기획서 "모든 탭 PIP: 항상 위에 뜨고 크기·투명도도 바꿔요" · "반투명 통과 창: 마우스는 아래 창으로 통과해요").
// 쓰는 곳: 칸 창(card.html — 위쪽 줄에 투명도만 더한다) · 화면 조각 창(manager.html?page=<화면>&pip=1 — 이 파일이 위쪽 줄을 통째로 붙인다).
// 크기는 창 가장자리를 끌어서(운영체제 그대로). 늘 위·투명도는 본체(desktop/card-window.cjs top)가 창마다 기억한다.
// 통과 중이면 창을 누를 수 없으니 위쪽에 "통과 중 · Ctrl+Alt+T로 끄기" 띠를 띄운다(누를 수 없는 창에 단추를 두지 않는다 — 단축키·먼치킨 창 메뉴로 끈다).
import {keyOf,keyLabel} from './keymap.js';

export const isPip=(search=globalThis.location?.search)=>{try{return new URLSearchParams(search).get('pip')==='1';}catch{return false;}};
export const passText=()=>{const k=keyOf('bot.passThrough');return k?`통과 중 · ${keyLabel(k)}로 끄기`:'통과 중 · 먼치킨 창의 [창] 메뉴에서 끄기';};
// 투명도 % ↔ 값(30~100%)
export const alphaPercent=a=>Math.round(Math.max(.3,Math.min(1,Number(a)||1))*100);

const PIN='<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4h6l-1 6 3 3H7l3-3-1-6Zm3 9v7"/></svg>';
const DROP='<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5c3.2 4 5.5 7 5.5 10a5.5 5.5 0 0 1-11 0c0-3 2.3-6 5.5-10Z"/><path d="M12 19a5.5 5.5 0 0 0 5.5-5.5H6.5"/></svg>';

// 투명도 고르기(작은 막대) — 놓을 때만 본체에 알린다(끄는 동안은 0.12초에 한 번)
export function alphaControl({bridge,initial=1,toast=()=>{}}){
 const wrap=document.createElement('label');wrap.className='pip-alpha';wrap.title='창 투명도(30~100%) — 낮출수록 뒤가 비쳐요';
 wrap.innerHTML=`${DROP}<span class="pip-sr">투명도</span><input type="range" min="30" max="100" step="5" value="${alphaPercent(initial)}" aria-label="창 투명도"><output>${alphaPercent(initial)}%</output>`;
 const input=wrap.querySelector('input'),out=wrap.querySelector('output');
 let timer=0;
 const send=()=>{clearTimeout(timer);timer=0;bridge.cardWindow({alpha:Number(input.value)/100}).catch(e=>toast(e?.message||'투명도를 바꾸지 못했어요.'));};
 input.addEventListener('input',()=>{out.textContent=input.value+'%';if(!timer)timer=setTimeout(send,120);});
 input.addEventListener('change',send);
 return{el:wrap,set:a=>{input.value=String(alphaPercent(a));out.textContent=input.value+'%';}};
}

// 통과 띠 — 본체가 통과를 켜고 끌 때마다(studio:pip-state)
export function watchPass(bridge,doc=document){
 const band=doc.createElement('div');band.className='pip-pass';band.setAttribute('role','status');band.hidden=true;doc.body.append(band);
 const paint=on=>{doc.body.classList.toggle('pip-passing',on);band.hidden=!on;band.textContent=on?passText():'';};
 bridge?.onPip?.(s=>paint(s?.pass===true));
 return paint;
}

// 화면 조각 창(manager.html?…&pip=1): 위쪽 줄 = 이름 · 늘 위 · 투명도 · 먼치킨 창에서 열기
export function mountPipBar({title='',page='',toast=()=>{}}={}){
 const bridge=window.studioWindow;
 document.body.classList.add('pip-mode');
 const bar=document.createElement('header');bar.className='pip-bar';
 bar.innerHTML=`<b class="pip-title"></b><span class="pip-gap"></span><button type="button" class="pip-btn pip-top" aria-pressed="true" title="다른 창 위에 늘 떠 있게(누르면 켜고 꺼요)" hidden>${PIN}<span>늘 위</span></button><button type="button" class="pip-btn pip-home" title="먼치킨 창에서 이 화면을 열어요" aria-label="먼치킨 창에서 열기"><span aria-hidden="true">↗</span><span class="pip-word">먼치킨 창에서</span></button>`;
 bar.querySelector('.pip-title').textContent=title;
 document.body.prepend(bar);
 const pin=bar.querySelector('.pip-top');
 bar.querySelector('.pip-home').onclick=()=>{window.studioWindow?.openManager?.(page||'home')?.catch?.(()=>{});};
 if(typeof bridge?.cardWindow!=='function'){pin.remove();return bar;}
 const alpha=alphaControl({bridge,toast});pin.before(alpha.el);
 const paintTop=on=>{pin.setAttribute('aria-pressed',String(on));pin.classList.toggle('on',on);};
 bridge.cardWindow('status').then(s=>{pin.hidden=false;paintTop(s?.top===true);alpha.set(s?.alpha??1);if(s?.name&&!title)bar.querySelector('.pip-title').textContent=s.name;}).catch(()=>{pin.hidden=true;});
 pin.onclick=async()=>{const next=pin.getAttribute('aria-pressed')!=='true';pin.disabled=true;try{const s=await bridge.cardWindow(next);paintTop(s?.top===true);toast(s?.top?'늘 위에 떠 있어요.':'늘 위를 껐어요.');}catch(e){toast(e?.message||'바꾸지 못했어요.');}finally{pin.disabled=false;}};
 watchPass(bridge);
 return bar;
}

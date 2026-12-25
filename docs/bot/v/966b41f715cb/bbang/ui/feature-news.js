import {look,named} from '../look-name.js';
import {replay,relive,pip,mumu} from './feature-art.js';
// 이번 소식은 설정의 전체 목록과 별도로 시작할 때만 보여 준다.
export const FEATURE_VERSION='0.1.25';

export function showFeatures(doc=document){
  if(doc.querySelector('dialog[open]'))return false;
  const box=doc.createElement('dialog');
  box.className='muFeatureNews';
  box.setAttribute('aria-label',`${look.caps} 신기능이 나왔어요!`);
  const frame=doc.createElement('div');
  const css=doc.createElement('style');
  css.textContent=`dialog.muFeatureNews{padding:0;border:none;width:min(566px,calc(100% - 24px));max-width:none;max-height:calc(100dvh - 32px);border-radius:24px;box-shadow:0 20px 80px #0c152833;color:inherit;background:white;overflow:hidden}
dialog.muFeatureNews::backdrop{background:rgb(40 47 61/.56);backdrop-filter:blur(6px)}`;
  box.append(css,frame);
  const root=frame.attachShadow({mode:'open'});
  root.innerHTML=`<style>
*{box-sizing:border-box}:host{display:block;color-scheme:light;margin:0;color:#1c1d22;font:16px/1.55 "Malgun Gothic","Apple SD Gothic Neo",sans-serif;letter-spacing:-.03em;word-break:keep-all}
button{font:inherit;letter-spacing:inherit;color:inherit;cursor:pointer;border:0;font-weight:700}
button:focus-visible{outline:3px solid #408cea;outline-offset:1px}
.sheet{display:flex;flex-direction:column;max-height:calc(100dvh - 32px)}
.scroll{overflow:auto;scrollbar-width:thin;scrollbar-color:#c4c8cf transparent;overscroll-behavior:contain}
header{background:linear-gradient(115deg,#f4f2ff,#e6e2ff 55%,#cbc5ff);color:#242141;display:flex;align-items:center;justify-content:space-between;position:relative;padding:32px 0 28px 32px;min-height:158px;overflow:hidden;isolation:isolate}
header div{z-index:1}header span{color:#5a4ac1;font-weight:800;font-size:14px;letter-spacing:-.03em}h2{margin:5px 0 0;font-size:clamp(23px,5.7vw,32px);letter-spacing:-.07em;line-height:1.28;font-weight:900}
.mumu-scene{width:35%;max-width:193px;position:absolute;top:51%;right:6.5%;transform:translateY(-50%);filter:drop-shadow(0 7px 7px #5b55b52e)}
.sparks{position:absolute;inset:0;width:100%;height:100%;z-index:-2}
.x{position:absolute;right:9px;top:9px;z-index:5;width:36px;height:36px;background:#ffffffeb;color:#5c554f;border-radius:50%;display:grid;place-items:center}
.list{padding:2px 30px 0}
article{display:grid;grid-template-columns:125px 1fr;align-items:center;gap:21px;padding:21px 0}
article+article{border-top:1px solid #ececf1}
article>img{width:100%;display:block;border-radius:17px}
h3{font-size:19px;letter-spacing:-.05em;margin:0 0 4px;display:flex;gap:8px;align-items:center;line-height:1.4;font-weight:850}
h3 b{font-size:10.5px;letter-spacing:.01em;color:#75471b;background:#fff0d8;line-height:1.6;border:1px solid #f8dab3;padding:0 6px;border-radius:6px;font-weight:800}
article p{font-size:15px;line-height:1.54;margin:0;color:#4f5662;letter-spacing:-.036em}
.end{font-size:15px;text-align:center;color:#373d49;font-weight:700;padding:13px 5px 4px;margin:0 22px 8px;letter-spacing:-.04em}
footer{flex:none;padding:12px 28px 22px;background:white}
footer button{background:#584cc6;width:100%;min-height:49px;color:white;border-radius:13px}footer button:hover{background:#463ab1}
@media(max-width:520px){
header{padding-left:20px;min-height:121px}.mumu-scene{right:5%;width:34%;top:54%;max-width:145px}
header span{font-size:12px}h2{font-size:clamp(20px,5.65vw,27px)}.list{padding:2px 17px}
article{grid-template-columns:25% 1fr;gap:14px;padding:16px 0}article>img{border-radius:13px}
article p{font-size:14px;line-height:1.5}h3{font-size:17px}.end{margin:0 15px 6px;padding:6px 0;font-size:14px}
footer{padding:9px 17px 15px}.x{top:5px;right:6px;width:32px;height:32px}
}
@media(max-width:355px){header{padding-left:13px}.mumu-scene{right:2%;width:34%}article{gap:9px}.list{padding:0 12px}}
.wordmark{display:block;width:clamp(113px,31vw,148px);aspect-ratio:465/72;background:#433992;mask:url("/bot/bbang/wordmark.jpg") center/contain no-repeat;mask-mode:luminance}
header h2{margin-top:10px}
</style>
<div class="sheet">
<div class="scroll" tabindex="0" style="position:relative">
<button class="x" aria-label="닫기"><svg width="19" height="19" viewBox="0 0 20 20"><path d="M5 5L15 15M15 5L5 15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
<header>
<div><span class="wordmark" role="img" aria-label="${look.caps}"></span><h2 id="head">신기능이 나왔어요!</h2></div>
<svg class="sparks" aria-hidden="true" viewBox="0 0 566 160" preserveAspectRatio="none">
<path fill="#ffffff55" d="M0 142Q80 105 215 140T439 107T566 62V160H0Z"/><path d="M0 138Q70 115 203 146T436 113T566 81" fill="none" stroke="#fff" opacity=".7"/>
<path fill="#9582fb" d="M324 20q1 11 11 12-10 2-11 12-2-10-11-12 9-1 11-12M539 85q1 9 9 10-8 1-9 10-2-9-9-10 8-1 9-10"/><path fill="#fff" d="M330 103l8-4 5 12-8 4zM366 29l-4-6 9-6 4 6z"/><circle cx="343" cy="68" r="3" fill="#9582fb"/><circle cx="525" cy="128" r="4" fill="#fff"/>
</svg>
<img class="mumu-scene" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(mumu)}" alt=""></header>
<div class="list">
<article>
<img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(replay)}" alt=""><div><h3>${look.name} 녹방<b>PLUS</b></h3><p>배경 사진이 바뀌고 투표함이 열리고 닫히던 순간까지 그대로 재방송할 수 있어요.</p></div></article>
<article>
<img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(relive)}" alt=""><div><h3>자동 리방<b>PLUS</b></h3><p>정해 둔 시간 안에 방송이 끝나면 10분 뒤에 ${named('가')} 자동으로 다시 켜 줘요.</p></div></article>
<article>
<img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(pip)}" alt=""><div><h3>놀이 작은 창</h3><p>방송 중 다른 메뉴를 보면서도 룰렛 같은 미니게임을 작은 창에서 실시간으로 즐겨요.</p></div></article>
</div>
<p class="end">앞으로 ${look.name}에 찾아올 새 기능도 많이 기대해 주세요!</p>
</div>
<footer><button id="ok" autofocus>확인했어요</button></footer></div>`;
  for(const button of root.querySelectorAll('button'))button.onclick=()=>box.close();
  box.addEventListener('close',()=>box.remove(),{once:true});
  doc.body.append(box);
  try{box.showModal();}catch(e){box.remove();throw e;}
  return true;
}

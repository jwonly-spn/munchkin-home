// 긴급 핫픽스 안내(2026-12-19, 시안 기획\핫픽스-안내-20261219\index.html 시안 2 그대로).
// 지원 님 "해당 기능은 핫픽스 일 때만 쓸거야 … '핫픽스로 공개해' 라고 하면 떠야해. 사용자 프로그램에는 대문짝 만하게 …"
//  본체 상태(update 'status')가 keepLive·hotfix 를 줄 때만(핫픽스로 서명한 판 + 안정된 송출 중) 방송 화면 한가운데 큰 창을 띄운다.
//  [핫픽스 업데이트 하기] 한 번에 바로 install-live. '조금 뒤에 할게요'는 창이 작아지며 오른쪽 위 🚨핫픽스 단추로 들어가고,
//  단추가 세 번 깜빡이며 말풍선이 4초 뜬다. 단추를 누르면 창이 다시 커진다. 방송을 마치면 모두 숨기고 보통 업데이트에 맡긴다.
const CSS=`
.hfxDim{position:fixed;inset:0;background:rgba(22,23,26,.5);z-index:900;transition:opacity .45s}
.hfxDim.off{opacity:0;pointer-events:none}
.hfxSheet{position:fixed;z-index:901;left:50%;top:50%;transform:translate(-50%,-50%);width:min(calc(100vw - 28px),480px);max-height:calc(100vh - 28px);overflow:auto;background:#fff;color:#16171a;border-radius:18px;padding:0 26px 18px;box-shadow:0 18px 50px rgba(0,0,0,.28);font:16px/1.55 Pretendard,system-ui,sans-serif;text-align:left}
.hfxSheet[hidden],.hfxDim[hidden],.hfxChip[hidden]{display:none}
.hfxSheet.gone{visibility:hidden}
.hfxSheet:focus:not(:focus-visible){outline:none}
.hfxAlarm{margin:0 -26px 18px;padding:20px 26px 16px;background:linear-gradient(180deg,#fff1ef,#fff);border-top:5px solid #e8392f;display:flex;align-items:center;gap:14px}
.hfxSiren{width:62px;height:62px;flex:none}
.hfxSiren .beam{transform-origin:31px 34px;animation:hfxSpin 1.4s linear infinite}
.hfxSiren .glow{animation:hfxBlink .7s ease-in-out infinite alternate}
@keyframes hfxSpin{to{transform:rotate(360deg)}}
@keyframes hfxBlink{from{opacity:.35}to{opacity:1}}
.hfxTag{display:inline-block;font-size:12px;font-weight:800;color:#fff;background:#e8392f;border-radius:99px;padding:2px 10px;margin-bottom:4px;letter-spacing:.02em}
.hfxAlarm h2{font-size:25px;line-height:1.2;letter-spacing:-.03em;margin:0;color:#16171a}
.hfxWhy{color:#5c6068;margin:0 0 14px;font-size:15px}
.hfxRows{list-style:none;margin:0 0 18px;padding:0;border-top:1px solid #e6e5e1}
.hfxRows li{display:grid;grid-template-columns:22px 1fr;gap:10px;padding:11px 0;border-bottom:1px solid #e6e5e1;font-size:15px}
.hfxRows b{display:block}
.hfxRows small{color:#5c6068;font-size:14px}
.hfxDot{width:22px;height:22px;border-radius:50%;background:#f1f1ef;display:grid;place-items:center;font-size:12px;font-weight:700}
.hfxRows .warn{background:#fff6f5;margin:0 -10px;padding:11px 10px;border-radius:10px}
.hfxRows .warn .hfxDot{background:#e8392f;color:#fff}
.hfxRows .warn b{color:#c0281f}
.hfxSheet button,.hfxChip{height:auto;white-space:normal;transition:none}
.hfxGo{display:block;width:100%;border:0;border-radius:14px;background:#16171a;color:#fff;font:800 20px/1 Pretendard,system-ui,sans-serif;padding:20px 0;cursor:pointer}
.hfxGo:hover:not(:disabled){background:#2a2c31;color:#fff}
.hfxGo:disabled{opacity:.6;cursor:default}
.hfxLater{display:block;margin:10px auto 0;background:none;border:0;color:#868a92;font:14px Pretendard,system-ui,sans-serif;cursor:pointer;text-decoration:underline;text-underline-offset:3px;padding:2px 6px}
.hfxLater:hover:not(:disabled){background:none;color:#5c6068}
.hfxChip:hover:not(:disabled){background:#ffe4e0;color:#c0281f}
.hfxNote{margin:0 0 12px;color:#c0281f;font-size:14px;font-weight:600}
.hfxTrack{height:10px;border-radius:99px;background:#f1f1ef;overflow:hidden;margin:4px 0 10px}
.hfxTrack i{display:block;height:100%;width:0;background:#16171a;border-radius:99px;transition:width .4s}
.hfxStep{display:flex;justify-content:space-between;font-size:14px;color:#5c6068;margin-bottom:16px}
.hfxKeep{background:#f7f6f2;border-radius:12px;padding:12px 14px;font-size:15px}
.hfxKeep b{color:#c0281f}
.hfxChip{position:fixed;top:10px;right:16px;z-index:899;display:inline-flex;align-items:center;gap:4px;border:2px solid #e8392f;border-radius:99px;background:#fff1ef;color:#c0281f;font:800 14px Pretendard,system-ui,sans-serif;padding:6px 12px 6px 9px;cursor:pointer;white-space:nowrap}
.hfxChip.on{animation:hfxRing 1.6s ease-out 3}
@keyframes hfxRing{0%{box-shadow:0 0 0 0 rgba(232,57,47,.55)}100%{box-shadow:0 0 0 14px rgba(232,57,47,0)}}
.hfxTip{position:fixed;top:52px;right:12px;z-index:899;background:#16171a;color:#fff;font:600 13px Pretendard,system-ui,sans-serif;border-radius:10px;padding:8px 12px;opacity:0;transform:translateY(-4px);transition:.3s;pointer-events:none;white-space:nowrap}
.hfxTip::before{content:"";position:absolute;top:-6px;right:var(--arrow,40px);border:6px solid transparent;border-top:0;border-bottom-color:#16171a}
.hfxTip.show{opacity:1;transform:none}
@media (max-width:620px){.hfxSheet{padding:0 18px 14px}.hfxAlarm{margin:0 -18px 16px;padding:16px 18px 14px}.hfxAlarm h2{font-size:22px}.hfxSiren{width:52px;height:52px}}
@media (prefers-reduced-motion:reduce){.hfxSiren .beam,.hfxSiren .glow,.hfxChip.on{animation:none}.hfxDim,.hfxTip,.hfxTrack i{transition:none}}
`;
const SIREN=(still)=>`<svg class="hfxSiren" viewBox="0 0 62 62" aria-hidden="true">${still?'<circle cx="31" cy="30" r="17" fill="#ff5a4e" opacity=".25"/>':`
 <g class="beam" opacity=".55"><path d="M31 34 L4 22 L4 46 Z" fill="#ff8a80"/><path d="M31 34 L58 22 L58 46 Z" fill="#ff8a80"/></g>
 <circle class="glow" cx="31" cy="30" r="17" fill="#ff5a4e" opacity=".5"/>`}
 <path d="M18 44 V31 a13 13 0 0 1 26 0 V44 Z" fill="#e8392f"/>
 <path d="M23 31 a8 8 0 0 1 8-8" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8"/>
 <rect x="13" y="44" width="36" height="8" rx="3" fill="#16171a"/>${still?'':'\n <path d="M31 8 v5 M15 14 l3.5 3.5 M47 14 l-3.5 3.5" stroke="#e8392f" stroke-width="3" stroke-linecap="round"/>'}
</svg>`;
// 걸리는 분: 공개할 때 정한 값(hotfixMinutes). 없으면 "몇 분".
export const minutesText=m=>Number.isInteger(m)&&m>0?`약 ${m}분`:'몇 분';
export function askHtml(minutes){
 return `<div class="hfxAlarm">${SIREN(false)}<div><span class="hfxTag">긴급 핫픽스</span><h2 id="hfxTitle">긴급 업데이트가 있어요</h2></div></div>
 <p class="hfxWhy">꼭 고쳐야 할 문제를 바로잡았어요.<br>지금 바로 업데이트해 주세요.</p>
 <ul class="hfxRows">
  <li><span class="hfxDot">1</span><div><b>방송은 꺼지지 않아요</b><small>업데이트하는 동안 청취자에게는 ‘DJ가 잠시 자리를 비웠습니다’로 보여요.</small></div></li>
  <li><span class="hfxDot">2</span><div><b>${minutesText(minutes)}이면 끝나요</b><small>설치하는 동안 청취자에게 소리가 잠깐 끊겨요.<br>방송 방은 그대로 유지돼요.<br>끝나면 같은 방송으로 저절로 돌아와요.</small></div></li>
  <li class="warn"><span class="hfxDot">!</span><div><b>프로그램을 그냥 닫으면 방송이 종료돼요</b><small>꼭 아래 단추로 업데이트해 주세요.</small></div></li>
 </ul>
 <p class="hfxNote" role="status" hidden></p>
 <button class="hfxGo">핫픽스 업데이트 하기</button>
 <button class="hfxLater">조금 뒤에 할게요</button>`;
}
export function progressHtml(){
 return `<div class="hfxAlarm">${SIREN(true)}<div><span class="hfxTag">긴급 핫픽스</span><h2 id="hfxTitle">업데이트하는 중이에요</h2></div></div>
 <div class="hfxTrack"><i></i></div>
 <div class="hfxStep"><span data-step>새 판 받는 중</span><span data-left></span></div>
 <div class="hfxKeep">방송은 그대로 이어져요.<br>곧 프로그램이 잠깐 닫혔다가 저절로 다시 켜져요.<br><b>그동안 프로그램을 직접 끄지 마세요.</b></div>`;
}
// 진행 화면의 단계·막대·남은 시간(받기 0~60% · 설치 85%). 남은 시간은 공개 때 정한 분에서 지난 시간을 뺀다(없으면 "곧 끝나요").
export function progressView(s,minutes,elapsedMs){
 const installing=s?.phase==='installing',bar=installing?85:Math.round(Math.max(0,Math.min(100,Number(s?.progress)||0))*.6);
 let left='곧 끝나요';
 if(Number.isInteger(minutes)&&minutes>0){const m=Math.ceil(minutes-elapsedMs/60000);left=m>=1?`약 ${m}분 남았어요`:'곧 끝나요';}
 return {step:installing?'설치하는 중':'새 판 받는 중',bar,left};
}
// 창을 띄울 때: 핫픽스 판 + 안정된 송출 중(본체가 keepLive·hotfix 를 줄 때)만.
export const offered=s=>s?.keepLive===true&&s?.hotfix===true;
// 집중 모드여도 핫픽스 판이 처음 왔을 때는 큰 창을 한 번 보여 준다(2026-12-21 — 집중 모드면 단추만 남아 핫픽스를 모르고 지나갔다).
//  크게 보여 준 판은 이 PC(localStorage)에 적어, 같은 판은 다시 켜도 집중 모드면 단추로만 남는다.
export const HOTFIX_SHOWN_KEY='jun.bbang.hotfixShown';
export function firstShow(version,storage){
  const v=String(version||'');
  try{if(storage?.getItem(HOTFIX_SHOWN_KEY)===v)return false;storage?.setItem(HOTFIX_SHOWN_KEY,v);}catch{}
  return true;
}

import {deferNotice} from './ease-options.js';
import {TYPING_MS,watchTyping} from './announcements.js';
export function hotfix(ctx,{host=window.studioWindow,doc=document,now=Date.now,storage=globalThis.localStorage}={}){
 if(!host?.update)return {check(){}};
 const style=doc.createElement('style');style.textContent=CSS;doc.head.append(style);
 const reduce=()=>doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
 doc.body.insertAdjacentHTML('beforeend',`<div class="hfxDim" hidden></div>
  <section class="hfxSheet" role="dialog" aria-modal="true" aria-labelledby="hfxTitle" tabindex="-1" hidden></section>
  <button class="hfxChip" aria-label="핫픽스 업데이트 창 다시 열기" hidden>🚨핫픽스</button>
  <div class="hfxTip" aria-hidden="true">나중에 여기를 눌러 업데이트해요</div>`);
 const dim=doc.querySelector('.hfxDim'),sheet=doc.querySelector('.hfxSheet'),chip=doc.querySelector('.hfxChip'),tip=doc.querySelector('.hfxTip');
 // mode: null(숨김) · ask(큰 창) · later(단추만) · going(진행 중)
 let mode=null,version=null,minutes=null,started=0,busy=false,tipTimer=0,poll=0,request=0,typingRetry=0;
 const typing=watchTyping(doc,now);
 const ease='cubic-bezier(.55,0,.25,1)';
 const toChip=()=>{const s=sheet.getBoundingClientRect(),c=chip.getBoundingClientRect();return {dx:(c.left+c.width/2)-(s.left+s.width/2),dy:(c.top+c.height/2)-(s.top+s.height/2),k:Math.max(c.width/Math.max(1,s.width),.06)};};
 const from='translate(-50%,-50%)';
 function hideAll(){mode=null;sheet.hidden=dim.hidden=chip.hidden=true;sheet.classList.remove('gone');tip.classList.remove('show');stopPoll();}
 function paintAsk(note=''){
  sheet.innerHTML=askHtml(minutes);
  const n=sheet.querySelector('.hfxNote');if(note){n.textContent=note;n.hidden=false;}
  sheet.querySelector('.hfxGo').onclick=go;sheet.querySelector('.hfxLater').onclick=later;
 }
 function showAsk(note=''){
  mode='ask';paintAsk(note);sheet.hidden=dim.hidden=false;sheet.classList.remove('gone');dim.classList.remove('off');chip.style.visibility=chip.hidden?'hidden':'';chip.hidden=false;
  // 창이 저절로 떠도 '업데이트' 단추에는 포커스를 주지 않는다(치던 Enter·Space 로 방송 중 설치가 시작되지 않게) — 창 자체에 준다.
  sheet.focus?.({preventScroll:true});
 }
 async function later(){
  if(busy||mode!=='ask')return;busy=true;mode='later';
  try{
   dim.classList.add('off');
   if(!reduce()&&sheet.animate){const {dx,dy,k}=toChip();await sheet.animate([{transform:from,opacity:1,borderRadius:'18px'},{transform:`${from} translate(${dx}px,${dy}px) scale(${k})`,opacity:.15,borderRadius:'60px'}],{duration:700,easing:ease}).finished;}
   sheet.classList.add('gone');dim.hidden=true;chip.style.visibility='';
   chip.classList.remove('on');void chip.offsetWidth;if(!reduce()){chip.classList.add('on');chip.animate?.([{transform:'scale(.4)'},{transform:'scale(1.25)'},{transform:'scale(1)'}],{duration:450,easing:'ease-out'});}
   const c=chip.getBoundingClientRect(),t=tip.getBoundingClientRect();tip.style.setProperty('--arrow',Math.max(10,t.right-(c.left+c.width/2)-6)+'px');
   tip.classList.add('show');clearTimeout(tipTimer);tipTimer=setTimeout(()=>tip.classList.remove('show'),4000);
  }finally{busy=false;}
 }
 async function reopen(){
  if(busy||mode!=='later')return;
  busy=true;mode='ask';
  try{
   tip.classList.remove('show');sheet.classList.remove('gone');dim.hidden=false;dim.classList.remove('off');
   if(!reduce()&&sheet.animate){const {dx,dy,k}=toChip();await sheet.animate([{transform:`${from} translate(${dx}px,${dy}px) scale(${k})`,opacity:.15,borderRadius:'60px'},{transform:from,opacity:1,borderRadius:'18px'}],{duration:600,easing:ease}).finished;}
   sheet.focus?.({preventScroll:true});
  }finally{busy=false;}
 }
 chip.onclick=reopen;
 function paintProgress(s){
  const v=progressView(s,minutes,now()-started);
  const bar=sheet.querySelector('.hfxTrack i');if(bar)bar.style.width=v.bar+'%';
  const st=sheet.querySelector('[data-step]');if(st)st.textContent=v.step;
  const l=sheet.querySelector('[data-left]');if(l)l.textContent=v.left;
 }
 function stopPoll(){clearInterval(poll);poll=0;}
 async function go(){
  if(busy||mode!=='ask')return;busy=true;
  const button=sheet.querySelector('.hfxGo');if(button)button.disabled=true;
  mode='going';started=now();chip.hidden=true;tip.classList.remove('show');
  sheet.innerHTML=progressHtml();paintProgress({phase:'downloading',progress:0});
  stopPoll();poll=setInterval(()=>void check(),1000);
  try{
   const s=await host.update('install-live');
   // 설치가 시작되면 본체가 곧 닫힌다. 못 했으면(ready·available 로 돌아옴) 큰 창에 까닭을 쉬운 말로(영어·경로 없이 — 본체가 만든 문구).
   if(!['downloading','installing'].includes(s?.phase)){stopPoll();showAsk(s?.message||'업데이트를 못 했어요. 방송은 그대로예요. 방송을 마친 뒤 다시 해 주세요.');}
   else paintProgress(s);
  }catch{stopPoll();showAsk('업데이트를 못 했어요. 방송은 그대로예요. 방송을 마친 뒤 다시 해 주세요.');}
  finally{busy=false;}
 }
 async function check(){
  const id=++request;let s;
  try{s=await host.update('status');}catch{return;}
  if(id!==request)return;
  if(mode==='going'){if(['downloading','installing'].includes(s?.phase))paintProgress(s);return;}
  const idle=ctx.state?.broadcast?.state==='idle';
  if(idle||!offered(s)){if(mode!==null)hideAll();return;}
  minutes=Number.isInteger(s.hotfixMinutes)?s.hotfixMinutes:null;
  // 같은 판은 한 번만 크게 띄운다(조금 뒤에 → 단추로 남는다). 새 핫픽스 판이 오면 다시 크게.
  if(mode===null||s.version!==version){
    // 글 쓰는 중이면(announcements.js watchTyping 기준) TYPING_MS 뒤에 다시 본다 — 치던 글자가 큰 창으로 가지 않게.
    if(typing()){clearTimeout(typingRetry);typingRetry=setTimeout(()=>void check(),TYPING_MS);return;}
    version=s.version;
    if(!firstShow(version,storage)&&deferNotice(ctx,'update')){
      mode='later';paintAsk();dim.hidden=sheet.hidden=true;chip.hidden=false;chip.style.visibility='';
      sheet.hidden=false;sheet.classList.add('gone');dim.classList.add('off');
    }else showAsk();
  }
 }
 host.onUpdate?.(()=>void check());
 // 방송 중에는 송출이 안정됐는지(keepLiveable)가 바뀔 수 있어 30초마다 다시 묻는다(본체가 따로 알리지 않는다).
 setInterval(()=>{if(mode!=='going'&&ctx.state?.broadcast?.state&&ctx.state.broadcast.state!=='idle')void check();else if(mode!==null&&mode!=='going')hideAll();},30000);
 return {check,get mode(){return mode;}};
}

// 돌아가는 룰렛 판(2026-12-12 대격변 묶음 5 — 실험실 '돌아가는 룰렛 판').
// 청취자가 !룰렛을 치면 룰렛 모듈이 결과를 낸 뒤 봇 본체에 알리고(features/decor.mjs), 이 파일이 DJ 화면 오른쪽 아래에 작은 판을 띄워 그 결과 칸에서 멈춘다.
//  · 화면은 결과를 받아 보여 주기만 한다(계산은 룰렛 모듈 그대로 · 여기서 룰렛을 돌리는 길은 없다). 채팅 결과는 지금처럼 나간다.
//  · 실험실에서 켰을 때만(labOn('wheel')) · 창이 보일 때만 2초마다 GET /api/bot/f/decor/spins 를 묻는다. 숨으면 묻지도 그리지도 않는다.
//  · 색 세트·움직임은 이 PC 값 localStorage 'jun-decor'(JSON {palette,motion,quiz}) — 꾸미기 창(decor-ui.js)이 고친다.
//    quiz = 퀴즈판(상황판 무대 초성퀴즈·업다운) 색 세트 → html[data-decor-quiz] 로 붙이고 decor.css 가 칠한다(기본 'munchkin' 은 지금 모양 그대로).
//  · html[data-motion=reduce](움직임 줄이기)·움직임 '없음'이면 돌지 않고 바로 결과.
//  · 닉네임·결과는 화면에만 그린다(어디로도 보내지 않는다).
// 위쪽은 문서(DOM) 없이 시험할 수 있는 순수 함수(tests/features/decor.test.mjs), 아래 mountWheel 이 그린다.
import {labOn,onLabsChange} from './labs.js';

export const DECOR_KEY='jun-decor';
// 색 세트 4개(계절 것 없음). slices = 칸 색을 차례로, ink = 칸 글자색, rim = 판 테두리, pin = 위 바늘
export const PALETTES=Object.freeze({
 munchkin:{label:'먼치킨 기본',slices:['#6B46E5','#ECEEF1','#15171C','#F1EDFF','#4B5160','#FFFFFF'],ink:['#FFFFFF','#15171C','#FFFFFF','#3B2A86','#FFFFFF','#15171C'],rim:'#15171C',pin:'#6B46E5'},
 pastel:{label:'파스텔',slices:['#F6C9D3','#C9E4F6','#D7F0C9','#F6E7C1','#DCD0F6','#C1EFE7'],ink:['#5A2A36','#1F4660','#2E5222','#5E4712','#3B2E66','#1C5249'],rim:'#7D8390',pin:'#B3466A'},
 night:{label:'밤',slices:['#1E2233','#2E3550','#3E4870','#262B40','#515E8F','#1A1D2B'],ink:['#E9ECF8','#E9ECF8','#FFFFFF','#E9ECF8','#FFFFFF','#E9ECF8'],rim:'#0D0F17',pin:'#F2C94C'},
 mono:{label:'단색',slices:['#15171C','#FFFFFF','#5B6170','#F4F5F7','#2B2E36','#DADDE3'],ink:['#FFFFFF','#15171C','#FFFFFF','#15171C','#FFFFFF','#15171C'],rim:'#15171C',pin:'#15171C'},
});
// 움직임: 빙글(2.2초) · 빠르게(1.5초) · 없음(바로 결과)
export const MOTIONS=Object.freeze({spin:{label:'빙글',ms:2200,turns:5},fast:{label:'빠르게',ms:1500,turns:4},none:{label:'없음',ms:0,turns:0}});
export const DECOR_DEFAULT=Object.freeze({palette:'munchkin',motion:'spin',quiz:'munchkin'});
export const POLL_MS=2000,POLL_SLOW_MS=10000,SHOW_MS=6000;

// 저장된 값 다듬기(모르는 값은 처음 값)
export function normalizeDecor(v){
 const o=v&&typeof v==='object'&&!Array.isArray(v)?v:{};
 return {palette:Object.hasOwn(PALETTES,o.palette)?o.palette:DECOR_DEFAULT.palette,motion:Object.hasOwn(MOTIONS,o.motion)?o.motion:DECOR_DEFAULT.motion,quiz:Object.hasOwn(PALETTES,o.quiz)?o.quiz:DECOR_DEFAULT.quiz};
}
export function readDecor(storage=globalThis.localStorage){try{return normalizeDecor(JSON.parse(storage?.getItem(DECOR_KEY)||'{}'));}catch{return normalizeDecor({});}}
export function saveDecor(value,storage=globalThis.localStorage){const v=normalizeDecor(value);try{storage?.setItem(DECOR_KEY,JSON.stringify(v));}catch{return null;}try{globalThis.dispatchEvent?.(new CustomEvent('mk-decor',{detail:v}));}catch{}return v;}

// 판 칸 나누기(각도, 위쪽 0도에서 시계 방향). 확률이 없거나 결과가 칸에 없으면 결과 칸을 하나 더한다. 칸은 24개까지, 아주 작은 칸도 3도는 준다.
export function segments(items,result){
 let list=(Array.isArray(items)?items:[]).filter(x=>x&&Number(x.p)>0).slice(0,24).map(x=>({name:String(x.name||'-'),p:Number(x.p)}));
 if(result&&!list.some(x=>x.name===result))list.push({name:String(result),p:Math.max(1,list.reduce((n,x)=>n+x.p,0)/Math.max(1,list.length))});
 if(!list.length)list=[{name:'-',p:1}];
 const MIN=3,total=list.reduce((n,x)=>n+x.p,0),raw=list.map(x=>Math.max(MIN,x.p/total*360)),scale=360/raw.reduce((n,x)=>n+x,0);
 let at=0;return list.map((x,i)=>{const size=raw[i]*scale,s={name:x.name,start:at,end:at+size,index:i};at+=size;return s;});
}
// 결과 칸에서 멈출 판 회전 각도(도). 바늘은 위(0도). rand(0~1)로 칸 안 어디서 멈출지(가장자리 15%는 피함), turns 바퀴 더 돈다.
export function stopAngle(segs,result,{turns=5,rand=Math.random}={}){
 const s=segs.find(x=>x.name===result)||segs[0];const size=s.end-s.start,pad=size*.15;
 const at=s.start+pad+(size-2*pad)*Math.min(1,Math.max(0,Number(rand())||0));
 return turns*360+((360-at)%360+360)%360;
}
// 회전 곡선(빠르게 시작해 천천히 멈춤) — 0~1 → 0~1
export const easeOut=t=>1-Math.pow(1-Math.min(1,Math.max(0,t)),3);
// 지금 각도: 시작한 뒤 지난 시간 → 각도
export function angleAt(elapsed,ms,target){if(!ms||elapsed>=ms)return target;return target*easeOut(elapsed/ms);}
// 알림 줄: 아직 못 보인 것은 3개까지(넘으면 가장 오래된 것부터 버린다 — 몰아서 몇 분씩 돌지 않게)
export function queuePush(queue,spin,max=3){queue.push(spin);while(queue.length>max)queue.shift();return queue;}
// 결과 한 줄: "꽝" · "꽝 외 9개"
export function resultLine(spin){const r=spin?.results||[];if(!r.length)return '';return r.length>1?`${r[0]} 외 ${r.length-1}개`:r[0];}

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const point=(deg,r)=>{const a=(deg-90)*Math.PI/180;return [100+r*Math.cos(a),100+r*Math.sin(a)];};
// 판 그림(SVG 글자) — 지름 200 기준
export function wheelSvg(segs,paletteKey){
 const p=PALETTES[paletteKey]||PALETTES.munchkin,R=92;
 const parts=segs.map((s,i)=>{
  const c=p.slices[i%p.slices.length],ink=p.ink[i%p.ink.length];
  const path=segs.length===1?`<circle cx="100" cy="100" r="${R}" fill="${c}"/>`:(()=>{const [x1,y1]=point(s.start,R),[x2,y2]=point(s.end,R),big=s.end-s.start>180?1:0;return `<path d="M100 100L${x1.toFixed(2)} ${y1.toFixed(2)}A${R} ${R} 0 ${big} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}Z" fill="${c}"/>`;})();
  // 칸 이름은 반지름 방향으로(왼쪽 반은 뒤집어 거꾸로 읽히지 않게) · 좁은 칸(16도 아래)은 이름을 빼고 결과 줄로만
  const mid=(s.start+s.end)/2,show=s.end-s.start>=16,[tx,ty]=point(mid,R*.6),name=s.name.length>5?s.name.slice(0,4)+'…':s.name,turn=mid<180?mid-90:mid+90;
  return path+(show?`<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" fill="${ink}" transform="rotate(${turn.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)})">${esc(name)}</text>`:'');
 }).join('');
 return `<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false"><g class="mk-wheel-disc">${parts}<circle cx="100" cy="100" r="${R}" fill="none" stroke="${p.rim}" stroke-width="3"/><circle cx="100" cy="100" r="11" fill="${p.rim}"/></g></svg>`;
}
const reduced=()=>{try{return document.documentElement.dataset.motion==='reduce'||matchMedia('(prefers-reduced-motion: reduce)').matches;}catch{return false;}};

// 판 하나를 host 안에 그리고 돌린다 → Promise(멈추면 끝). 미리 보기(decor-ui)도 이걸 쓴다.
export function spinInto(host,spin,decor=readDecor(),{rand=Math.random}={}){
 const segs=segments(spin.items,spin.results?.[0]),motion=MOTIONS[decor.motion]||MOTIONS.spin,instant=!motion.ms||reduced()||document.hidden;
 const target=stopAngle(segs,spin.results?.[0],{turns:instant?0:motion.turns,rand});
 const p=PALETTES[decor.palette]||PALETTES.munchkin;
 host.innerHTML=`<div class="mk-wheel-art"><span class="mk-wheel-pin" style="border-top-color:${p.pin}"></span>${wheelSvg(segs,decor.palette)}</div>`;
 const disc=host.querySelector('.mk-wheel-disc');
 const set=a=>disc.setAttribute('transform',`rotate(${a.toFixed(2)} 100 100)`);
 if(instant){set(target);return Promise.resolve();}
 return new Promise(done=>{
  const t0=performance.now();
  const frame=now=>{if(!host.isConnected){done();return;}const e=now-t0;set(angleAt(e,motion.ms,target));if(e>=motion.ms){done();return;}if(document.hidden){set(target);done();return;}requestAnimationFrame(frame);};
  requestAnimationFrame(frame);
 });
}

// 퀴즈판 색 세트를 화면에 붙인다(decor.css 가 html[data-decor-quiz] 로 칠함)
export function applyQuizPalette(decor=readDecor()){try{const root=document.documentElement;if(decor.quiz&&decor.quiz!=='munchkin')root.dataset.decorQuiz=decor.quiz;else delete root.dataset.decorQuiz;}catch{}}

// DJ 화면에 붙이기(manager.html 이 한 번 부른다 — 송출 안 먼치킨 화면(embed)도 같은 페이지라 같이 된다)
export function mountWheel({fetcher=globalThis.fetch?.bind(globalThis)}={}){
 if(typeof document==='undefined'||document.querySelector('.mk-wheel'))return null;
 applyQuizPalette();
 // 모양 파일(decor.css)은 manager.html 이 붙이지만, 없으면 여기서 한 번 붙인다
 if(!document.querySelector('link[href$="decor.css"]')){const l=document.createElement('link');l.rel='stylesheet';l.href='/bot/v/5b9e5a7f8311/decor.css';document.head.append(l);}
 const box=document.createElement('section');box.className='mk-wheel';box.hidden=true;box.setAttribute('aria-live','polite');box.setAttribute('aria-label','룰렛 결과');
 box.innerHTML='<div class="mk-wheel-head"><b class="mk-wheel-title"></b><button type="button" class="mk-wheel-close" aria-label="룰렛 판 닫기">✕</button></div><div class="mk-wheel-stage"></div><p class="mk-wheel-result"></p>';
 document.body.append(box);
 let epoch=null,after=null,timer=0,hideTimer=0,busy=false,polling=false,hover=false,queue=[],alive=true;
 const title=box.querySelector('.mk-wheel-title'),stage=box.querySelector('.mk-wheel-stage'),result=box.querySelector('.mk-wheel-result');
 const hide=()=>{box.hidden=true;stage.replaceChildren();};
 const armHide=()=>{clearTimeout(hideTimer);hideTimer=setTimeout(()=>{if(hover){armHide();return;}if(!busy&&!queue.length)hide();},SHOW_MS);};
 box.addEventListener('mouseenter',()=>{hover=true;});box.addEventListener('mouseleave',()=>{hover=false;});
 box.querySelector('.mk-wheel-close').onclick=()=>{queue=[];clearTimeout(hideTimer);hide();};
 async function play(){
  if(busy)return;busy=true;
  try{while(queue.length&&alive){
   const s=queue.shift();box.hidden=false;clearTimeout(hideTimer);
   title.textContent=`${s.nickname}님의 ${s.roulette}${s.count>1?` ×${s.count}`:''}`;result.textContent='';box.dataset.state='spin';
   await spinInto(stage,s);
   result.textContent='🎯 '+resultLine(s);box.dataset.state='done';
   if(queue.length)await new Promise(r=>setTimeout(r,1200));
  }}finally{busy=false;armHide();}
 }
 async function poll(){
  timer=0;if(!alive)return;
  if(!labOn('wheel')){hide();queue=[];epoch=null;after=null;return;}
  if(document.hidden){return;}
  let wait=POLL_MS;polling=true; // 검토(2026-12-12): 묻는 중엔 kick 이 반복을 하나 더 시작하지 않게
  try{
   const r=await fetcher('/api/bot/f/decor/spins'+(after!=null?'?after='+after:''));
   if(!r.ok)throw Error(String(r.status));
   const d=await r.json();
   if(d.epoch!==epoch){const first=epoch===null;epoch=d.epoch;after=d.seq;if(!first){const since=Date.now()-POLL_MS*2;for(const s of d.spins||[])if(s.at>=since)queuePush(queue,s);}}
   else{for(const s of d.spins||[])if(s.seq>after)queuePush(queue,s);after=Math.max(after,Number(d.seq)||0);}
   if(queue.length)void play();
  }catch{wait=POLL_SLOW_MS;}
  polling=false;
  if(alive&&labOn('wheel')&&!document.hidden)timer=setTimeout(poll,wait);
 }
 const kick=()=>{if(timer){clearTimeout(timer);timer=0;}if(labOn('wheel')&&!document.hidden){if(!polling)void poll();}else if(!labOn('wheel'))hide();};
 const offLabs=onLabsChange(kick);
 const onVis=()=>kick();document.addEventListener('visibilitychange',onVis);
 const onDecor=()=>applyQuizPalette();addEventListener('mk-decor',onDecor);
 const onStore=e=>{if(e.key===DECOR_KEY)applyQuizPalette();};addEventListener('storage',onStore);
 kick();
 return {destroy(){alive=false;clearTimeout(timer);clearTimeout(hideTimer);offLabs();document.removeEventListener('visibilitychange',onVis);removeEventListener('mk-decor',onDecor);removeEventListener('storage',onStore);box.remove();}};
}

if(typeof document!=='undefined'&&typeof window!=='undefined'&&!globalThis.__mkWheelNoAuto){
 const go=()=>{try{mountWheel();}catch{}};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go,{once:true});else go();
}

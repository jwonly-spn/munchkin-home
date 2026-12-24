(() => {
  'use strict';
  const css = new URL('player.css', document.currentScript.src).href;
  const games = new Map(), mounts = new WeakMap();
  const themes = {space:'space',dark:'space',black:'space','space-black':'space',
    milk:'milk',white:'milk','milk-white':'milk',iris:'iris',light:'iris','iris-light':'iris'};
  // 무무는 방송 알림과 처음 안내의 원본이에요. 각 창의 Shadow DOM이 SVG id를 분리해요.
  const original = "<svg class=\"mumu-scene\" viewBox=\"87 0 526 526\" xmlns=\"http://www.w3.org/2000/svg\"><defs>\n        <radialGradient id=\"mu-halo\">\n          <stop stop-color=\"#9496ff\" stop-opacity=\".75\"/><stop offset=\".55\" stop-color=\"#7771f1\" stop-opacity=\".32\"/>\n          <stop offset=\"1\" stop-color=\"#6463ec\" stop-opacity=\"0\"/>\n        </radialGradient>\n        <linearGradient id=\"mu-violet\" x1=\"0\" x2=\"1\" y2=\".12\">\n          <stop stop-color=\"#817fff\" stop-opacity=\"0\"/><stop offset=\".26\" stop-color=\"#786aff\"/>\n          <stop offset=\".54\" stop-color=\"#ad91ff\"/><stop offset=\".8\" stop-color=\"#78abff\"/>\n          <stop offset=\"1\" stop-color=\"#779fff\" stop-opacity=\"0\"/>\n        </linearGradient>\n        <linearGradient id=\"mu-ice\" x1=\"0\" y1=\".2\" x2=\"1\" y2=\"0\">\n          <stop stop-color=\"#68dcff\" stop-opacity=\"0\"/><stop offset=\".28\" stop-color=\"#79bdff\"/>\n          <stop offset=\".72\" stop-color=\"#9574ff\"/><stop offset=\"1\" stop-color=\"#ce99ff\" stop-opacity=\"0\"/>\n        </linearGradient>\n        <radialGradient id=\"mu-white\" cx=\".42\" cy=\".28\" r=\".75\">\n          <stop stop-color=\"#fff\"/><stop offset=\".52\" stop-color=\"#f6f7ff\"/>\n          <stop offset=\".78\" stop-color=\"#dfe1f8\"/><stop offset=\".92\" stop-color=\"#adb1e0\"/><stop offset=\"1\" stop-color=\"#e1ddff\"/>\n        </radialGradient>\n        <linearGradient id=\"mu-metal\" x2=\".28\" y2=\"1\">\n          <stop stop-color=\"#fff\"/><stop offset=\".16\" stop-color=\"#a9acce\"/><stop offset=\".43\" stop-color=\"#4d5275\"/>\n          <stop offset=\".63\" stop-color=\"#c9ceff\"/><stop offset=\".84\" stop-color=\"#6762ad\"/><stop offset=\"1\" stop-color=\"#e3deff\"/>\n        </linearGradient>\n        <linearGradient id=\"mu-band\" x2=\"0\" y2=\"1\">\n          <stop stop-color=\"#46485f\"/><stop offset=\".15\" stop-color=\"#191924\"/><stop offset=\".75\" stop-color=\"#070710\"/><stop offset=\"1\" stop-color=\"#55548c\"/>\n        </linearGradient>\n        <radialGradient id=\"mu-cup\" cx=\".38\" cy=\".06\" r=\".94\">\n          <stop stop-color=\"#545871\"/><stop offset=\".26\" stop-color=\"#262837\"/><stop offset=\".7\" stop-color=\"#0d0e19\"/>\n          <stop offset=\".9\" stop-color=\"#141329\"/><stop offset=\"1\" stop-color=\"#4c4a81\"/>\n        </radialGradient>\n        <linearGradient id=\"mu-eye\" x2=\"0\" y2=\"1\">\n          <stop stop-color=\"#1d1e30\"/><stop offset=\".52\" stop-color=\"#27273c\"/><stop offset=\"1\" stop-color=\"#555278\"/>\n        </linearGradient>\n        <path id=\"mu-spark\" d=\"M0-35Q3-4 33 0Q3 4 0 35Q-3 4-33 0Q-3-4 0-35Z\"/>\n        <path id=\"mu-arch\" d=\"M86 260C86 57 426 57 426 260\" fill=\"none\"/>\n        <path id=\"mu-face\" d=\"M125 274 Q127 226 149 187 C158 170 194 196 224 225 Q256 219 289 225 C319 196 355 170 364 187 Q386 226 388 274 C400 359 369 421 256 425 C143 421 113 359 125 274Z\"/>\n        <g id=\"mu-ear\">\n          <rect x=\"72\" y=\"235\" width=\"75\" height=\"163\" rx=\"36\" fill=\"url(#mu-band)\" stroke=\"#121221\" stroke-width=\"5\"/>\n          <path d=\"M131 258Q145 282 138 366\" fill=\"none\" stroke=\"#656588\" stroke-width=\"2\"/>\n          <rect x=\"36\" y=\"234\" width=\"95\" height=\"167\" rx=\"46\" fill=\"url(#mu-metal)\" stroke=\"#d4d3ff\" stroke-width=\"2\"/>\n          <rect x=\"41\" y=\"238\" width=\"86\" height=\"158\" rx=\"42\" fill=\"url(#mu-band)\" stroke=\"#080917\" stroke-width=\"2\"/>\n          <rect x=\"42\" y=\"240\" width=\"77\" height=\"151\" rx=\"38\" fill=\"url(#mu-cup)\" stroke=\"url(#mu-metal)\" stroke-width=\"1.4\"/>\n          <path d=\"M51 291V275Q53 256 68 251\" fill=\"none\" stroke=\"#dfebff\" stroke-width=\"2\" opacity=\".55\" stroke-linecap=\"round\"/>\n          <path d=\"M49 346Q50 375 75 382\" fill=\"none\" stroke=\"#a4a1ff\" stroke-width=\"2\" opacity=\".65\" stroke-linecap=\"round\"/>\n        </g>\n        <g id=\"mu-lens\">\n          <ellipse cx=\"201\" cy=\"320\" rx=\"18\" ry=\"22\" fill=\"url(#mu-eye)\"/>\n          <circle cx=\"195\" cy=\"311\" r=\"5.5\" fill=\"#fff\"/>\n          <circle cx=\"208\" cy=\"329\" r=\"3\" fill=\"#dfdeff\"/>\n        </g>\n      </defs><g class=\"mu-float\">\n        <g transform=\"translate(94 -10)\">\n          <g class=\"mu-headset\">\n            <use href=\"#mu-arch\" stroke=\"url(#mu-metal)\" stroke-width=\"53\"/>\n            <use href=\"#mu-arch\" stroke=\"url(#mu-band)\" stroke-width=\"45\"/>\n            <use href=\"#mu-arch\" stroke=\"#8584a5\" stroke-width=\"2\" transform=\"translate(0 -15)\" opacity=\".63\"/>\n          </g>\n          <use href=\"#mu-face\" fill=\"url(#mu-white)\" stroke=\"white\" stroke-width=\"3\"/>\n          <path d=\"M154 235Q159 190 173 199Q190 206 205 224Q173 219 154 235 M358 235Q353 190 339 199Q322 206 307 224Q339 219 358 235\" fill=\"#c1c3ea\" opacity=\".5\"/>\n          <g class=\"mu-eyes\"><use href=\"#mu-lens\"/><use href=\"#mu-lens\" x=\"110\"/></g>\n          <path class=\"mu-happy\" d=\"M182 325Q201 295 220 325 M292 325Q311 295 330 325\" fill=\"none\" stroke=\"#303046\" stroke-width=\"11\" stroke-linecap=\"round\"/>\n          <g class=\"mu-smile\" fill=\"#ffb7cd\">\n            <ellipse cx=\"180\" cy=\"346\" rx=\"19\" ry=\"9\"/><ellipse cx=\"332\" cy=\"346\" rx=\"19\" ry=\"9\"/>\n            <path d=\"M241 343Q256 362 271 343\" fill=\"none\" stroke=\"#38374f\" stroke-width=\"7\" stroke-linecap=\"round\"/>\n          </g>\n          <g class=\"mu-headset\">\n            <use href=\"#mu-ear\" transform=\"rotate(4 85 310)\"/>\n            <use href=\"#mu-ear\" transform=\"translate(512 0) scale(-1 1) rotate(4 85 310)\"/>\n            <g transform=\"translate(431 311)\">\n              <use class=\"mu-star\" href=\"#mu-spark\" fill=\"white\"/>\n            </g>\n            <g class=\"mu-paws\" fill=\"url(#mu-white)\" stroke=\"white\" stroke-width=\"2\">\n              <ellipse cx=\"46\" cy=\"338\" rx=\"34\" ry=\"39\" transform=\"rotate(28 46 338)\"/>\n              <ellipse cx=\"466\" cy=\"338\" rx=\"34\" ry=\"39\" transform=\"rotate(-28 466 338)\"/>\n            </g>\n          </g>\n        </g>\n      </g>\n    </svg>";
  const NS = 'http://www.w3.org/2000/svg';
  const header=`<g class="orbit" fill="none" stroke="currentColor">
 <ellipse cx="158" cy="86" rx="124" ry="47" stroke-dasharray="1 4"/>
 <circle cx="158" cy="86" r="53" stroke-dasharray=".75 5.41" stroke-width="2.5"/>
 <path d="M0 175 Q49 157 113 174T246 172T330 173 M-4 183 Q49 162 113 178T246 176T330 178"/>
</g>
<g class="dust"><circle cx="129" cy="174" r="1.5"/></g>
<g class="count" transform="translate(12 17)">
 <g fill="currentColor"><circle cx="5" cy="-3" r="3.2"/><path d="M-.5 6a5.5 5.5 0 0 1 11 0ZM9-5a3 3 0 1 1 0 4Q11-3 9-5M10 1Q16 0 16 6H12Q12 3 10 1"/></g>
 <text x="20" y="1" text-anchor="start" class="people"/><text x="20" y="1" text-anchor="start" class="before"/>
</g>
<g class="fund" transform="translate(295 17)">
 <circle r="8" fill="url(#coin)"/><circle r="6" stroke="#c3893c" fill="none"/>
 <path d="M-2 4V-3.5H.5A2.1 2.1 0 0 1 .5 1H-2" stroke="#79461f" stroke-width="1.7" fill="none"/>
 <text class="pot" x="-12" y="1" text-anchor="end"/>
</g>
<text class="who" x="158" y="18"/>
`, clock=`<g class="clock" transform="translate(131 151)" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.6">
 <circle r="6.4"/><path d="M0-3.5V0L3 1.5M-1.5-9H1.5"/>
</g>
`, defs=` <linearGradient id="rim" x1="0" y1="0" x2=".4" y2="1">
 <stop stop-color="#fffefb"/><stop offset=".27" stop-color="#bacddb"/><stop offset=".53" stop-color="#697d93"/><stop offset=".8" stop-color="#e1e9ec"/><stop offset="1" stop-color="#8297a9"/></linearGradient>
 <radialGradient id="steel" cx=".32" cy=".06" r=".93">
 <stop stop-color="#8799ac"/><stop offset=".42" stop-color="#4b5a6b"/><stop offset="1" stop-color="#232e3c"/></radialGradient>
 <linearGradient id="coin" x2=".32" y2="1"><stop stop-color="#fff5c5"/><stop offset=".48" stop-color="#ffd38b"/><stop offset="1" stop-color="#df902d"/></linearGradient>
 <linearGradient id="hole" x2="0" y2="1"><stop stop-color="#060a10"/><stop offset="1" stop-color="#1c2935"/></linearGradient>
 <path id="spark" d="M0-6Q1-1 5 0Q1 1 0 6Q-1 1-5 0Q-1-1 0-6"/>
 <g id="crown" fill="url(#coin)" stroke="#ffe9b6" stroke-width="1.1" stroke-linejoin="round">
   <path d="M-18 6L-23-12L-10-5L0-19L10-5L23-12L18 6Z"/>
   <circle cx="-23" cy="-13" r="2.4"/><circle cy="-20" r="2.6"/><circle cx="23" cy="-13" r="2.4"/>
   <rect x="-17" y="9" width="34" height="5" rx="2.5"/>
   <path d="M0-9L4-3L0 2L-4-3Z" fill="#af6727" stroke="none"/>
 </g>
`;
  function mount(el, options = {}) {
    if (!el || !el.ownerDocument) throw new TypeError('작은 창을 넣을 요소가 필요해요.');
    mounts.get(el)?.dispose();
    const doc = el.ownerDocument, win = doc.defaultView;
    const host = doc.createElement('div');
    host.style.cssText = 'display:block;width:100%;height:100%;overflow:hidden';
    const root = host.attachShadow({mode:'open'});
    const style = doc.createElement('link');
    style.rel='stylesheet'; style.href=css;
    const frame=doc.createElement('div');
    frame.className='stage';
    frame.innerHTML='<div class="play"></div><div class="cat" aria-hidden="true">'+(PlayScenes.art.cat||original)+'</div>';
    let play=frame.firstChild;
    frame.insertAdjacentHTML('beforeend','<svg width="0" height="0" style="position:absolute"><defs>'+defs+PlayScenes.art.materials+'</defs></svg>');
    root.append(style,frame);
    let ready=false, destroyed=false, hidden=!!options.hidden, outside=false, calm=!!options.calm;
    let current, game, id, step, last, old, exit, enter, revealTimer, endTimer;
    let ended=false, revealed=false, due=false, sequence=0;
    const listeners=new Set();
    const paused=()=>hidden || outside || doc.hidden;
    function clearMotion(){
      exit?.cancel(); enter?.cancel(); old?.remove();
      old=exit=enter=null;
    }
    function clearTimers(){
      win.clearTimeout(revealTimer); win.clearTimeout(endTimer);
      revealTimer=endTimer=undefined;
    }
    function on(type,fn){
      if(!destroyed && type==='end' && typeof fn==='function') listeners.add(fn);
      return ()=>listeners.delete(fn);
    }
    function visibility() {
      frame.toggleAttribute('data-paused',paused());
      if(paused() || calm){ clearMotion(); current?.settle(); delete frame.dataset.reaction; }
    }
    function set(o={}) {
      if(destroyed) return;
      if(o.theme!==undefined) frame.dataset.theme=themes[o.theme] || 'space';
      if(o.calm!==undefined) calm=!!o.calm;
      if(o.hidden!==undefined) hidden=!!o.hidden;
      frame.toggleAttribute('data-calm',calm);
      if(calm) current?.settle();
      visibility();
    }
    set({theme:options.theme || 'space'});
    const observer = win.IntersectionObserver && new win.IntersectionObserver(([e])=>{
      const returned=outside && e.isIntersecting;
      outside=!e.isIntersecting; visibility();
      if(returned && ready)current?.measure();
    });
    doc.addEventListener('visibilitychange',visibility);
    // 처음 한 번만 글자를 재요. 같은 숫자나 이름을 받으면 다시 배치하지 않아요.
    function fit(t,value,max,normal,min=9,suffix='') {
      const s=String(value??'');
      if(t._fit===s+'|'+max+'|'+normal && ready) return;
      t._fit=s+'|'+max+'|'+normal; t.removeAttribute('aria-label');
      t.textContent=s;
      t.setAttribute('font-size',normal);
      if(!s || !ready)return;
      if(!t.getComputedTextLength()){ t._fit=null; return; }
      const length=t.getComputedTextLength();
      if(length<=max) return;
      t.setAttribute('font-size',Math.max(min,Math.floor(normal*max/length)));
      if(t.getComputedTextLength()<=max) return;
      const chars=Array.from(suffix?s.slice(0,-suffix.length):s);
      let lo=0, hi=chars.length;
      while(lo+1<hi){
        const mid=(lo+hi)>>1;
        t.textContent=chars.slice(0,mid).join('')+'…'+suffix;
        if(t.getComputedTextLength()<=max) lo=mid; else hi=mid;
      }
      t.textContent=chars.slice(0,lo).join('')+'…'+suffix;
      const title=doc.createElementNS(NS,'title');
      title.textContent=s; t.append(title);
    }
    function switchGame(key,animate){
      clearMotion();
      const outgoing=play;
      play=doc.createElement('div'); play.className='play'; play.dataset.game=key; frame.toggleAttribute('data-rest',key==='idle');
      frame.insertBefore(play,outgoing);
      if(animate){
        old=outgoing; old.setAttribute('aria-hidden','true');
        exit=old.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-6px) scale(.96)'}],{duration:245,easing:'ease-in',fill:'forwards'});
        enter=play.animate([{opacity:0,transform:'translateY(5px) scale(.98)'},{opacity:1,transform:'none'}],{duration:245,easing:'ease-out'});
        const transition=exit;
        exit.onfinish=()=>{if(exit===transition)clearMotion()};
      }else outgoing.remove();
      for(const k of ['reaction','step','mood'])delete frame.dataset[k];
      // 단계별 색과 그림은 각 장면이 보관해요. 바깥 창은 무무의 반응만 따라가요.
      current=games.get(key)({frame:play,play,fit,doc,header,clock});
      game=key;
    }
    function update(input){
      if(destroyed || !input || typeof input!=='object')return;
      let key=input.game??game??options.game??'idle';
      if(!games.has(key)){
        if(!games.has('idle'))return;
        key='idle';input={game:key};
      }
      const nextId=input.id??(key===game?id:undefined);
      const nextStep=input.step??(key===game?step:undefined)??games.get(key).first??'join';
      if(key==='russian' && !['join','turn','shot','done'].includes(nextStep))return;
      const fresh=game!==key || id!==nextId, changed=fresh || nextStep!==step;
      const animate=ready && !!current && !calm && !input.fast && !input.snapshot && !paused();
      if(!animate)clearMotion();
      const speedUp=!changed && input.fast && !last?.fast;
      if(speedUp)clearTimers();
      if(changed){
        clearTimers();sequence++; revealed=due=false;
        if(fresh)ended=false;
      }
      if(game!==key)switchGame(key,animate);
      id=nextId;step=nextStep;
      last={...input,step};
      const seq=sequence, timing=current.timing?.(last);
      const paint=(motion,change)=>{
        current.render(revealed?{...last,step:'result'}:last,{fresh,animate:motion,changed:change});
        frame.dataset.step=play.dataset.step;
        frame.dataset.mood=play.dataset.outcome||'';
        frame.dataset.reaction=play.dataset.fx||'';
      };
      const reveal=()=>{
        if(seq!==sequence || destroyed || revealed)return;
        revealed=true;paint(ready && !calm && !paused() && !last.fast && !last.snapshot,true);
      };
      if(timing?.reveal && (input.fast || due) && timing.available) revealed=true;
      paint(animate,changed);
      if(timing && !ended && (changed || !endTimer)){
        const finish=()=>{
          if(seq!==sequence || destroyed || ended)return;
          ended=true;endTimer=undefined;
          const finished=id;
          for(const fn of [...listeners])fn(finished);
        };
        if(timing.reveal && !revealed && !input.fast)revealTimer=win.setTimeout(()=>{
          due=true;if(current.timing(last)?.available)reveal();
        },timing.reveal);
        endTimer=win.setTimeout(finish,input.fast?760:timing.duration);
      }
    }
    function dispose(){
      if(destroyed) return;
      destroyed=true;clearTimers();clearMotion();listeners.clear();
      doc.removeEventListener('visibilitychange',visibility);
      observer?.disconnect();
      host.remove(); mounts.delete(el);
    }
    frame.style.visibility='hidden';
    style.onload=()=>{
      if(destroyed) return;
      ready=true;
      current?.measure();
      frame.style.visibility='';
    };
    el.append(host);
    observer?.observe(host);
    const api={update,set,on,dispose};
    mounts.set(el,api);
    return api;
  }
  window.PlayScenes={mount,register:(name,factory)=>games.set(name,factory)};
})();
(() => {
'use strict';
const materials=`
<radialGradient id="out-ball" cx=".35" cy=".24" r=".8"><stop stop-color="#ffe1d6"/><stop offset=".48" stop-color="var(--out)"/><stop offset="1" stop-color="#ae453f"/></radialGradient>
<linearGradient id="cream" x2=".22" y2="1"><stop stop-color="#fffefa"/><stop offset=".64" stop-color="#ffefd3"/><stop offset="1" stop-color="#d2a978"/></linearGradient>
<linearGradient id="key" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#c1d1e3"/></linearGradient>
<linearGradient id="ocean" x2=".15" y2="1"><stop stop-color="#459bb0"/><stop offset=".48" stop-color="#17546c"/><stop offset="1" stop-color="#092338"/></linearGradient>
<linearGradient id="shade" x2="0" y2="1"><stop stop-color="#080d1c" stop-opacity=".27"/><stop offset=".42" stop-color="#0d1721" stop-opacity="0"/><stop offset=".58" stop-color="#0d1721" stop-opacity="0"/><stop offset="1" stop-color="#080d1c" stop-opacity=".27"/></linearGradient>
`+Object.entries({azure:['#b6ecff','#428bd0','#173767'],rose:['#ffd0c4','#d85767','#702240'],mint:['#c4fff5','#45bdb7','#125164'],amber:['#fff6c3','#ffb459','#a94f23'],violet:['#f6e9ff','#9a8ade','#4d387b'],glass:['#80d3e3','#356787','#102b42']}).map(([id,c])=>`<radialGradient id="${id}" cx=".36" cy=".14" r=".9"><stop stop-color="${c[0]}"/><stop offset=".55" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></radialGradient>`).join('');
const chip='<g class="chip"><rect/><path class="dot"/><text/></g>';
const array=v=>Array.isArray(v)?v:[];
const valid=v=>Number.isFinite(v)&&v>=0;
const num=(v,u='')=>valid(v)?v.toLocaleString('ko-KR')+u:'';
const name=s=>s.nickname??s.name??'';
const join=(...v)=>v.filter(x=>x!==''&&x!=null).join(' · ');
const times=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const esc=v=>String(v??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const txt=(x,y,v,max=260,size=15,cls='',min=9)=>v==null||v===''?'':`<text x="${x}" y="${y}" class="${cls}" data-width="${max}" data-size="${size}" data-min="${min}" data-value="${esc(v)}"></text>`;
const group=(x,y,html,scale=1)=>`<g transform="translate(${x} ${y}) scale(${scale})">${html}</g>`;
const fx=(html,act='pop',dur=.4,lag=0,style='')=>`<g data-fxpart="${act}" style="--act:ps-${act};--dur:${dur}s;--lag:${lag}s;${style}">${html}</g>`;
const rect=(x,y,w,h,r,fill,stroke='none',sw=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const circle=(x,y,r,fill,stroke='none',sw=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const use=(k,x=0,y=0,c='url(#coin)')=>`<use href="#${k}" x="${x}" y="${y}" fill="${c}"/>`;
const rim='url(#rim)',steel='url(#steel)',gold='url(#coin)',cream='url(#cream)',hole='url(#hole)';
function plate(x,y,w,h,r=12,f=steel){
 return rect(x,y+2,w,h,r,'#0d1524')+rect(x,y,w,h,r,rim,'#223149',.75)+rect(x+2,y+2,w-4,h-4,r-2,f,'#26364a',.7)+`<path d="M${x+r} ${y+3}h${w-2*r}" stroke="#fff" opacity=".36" stroke-linecap="round"/>`;
}
const ball=(x,y,r,c)=>circle(x,y,r,'url(#'+c+')','#ffffff85',.65)+`<ellipse cx="${x-r*.28}" cy="${y-r*.53}" rx="${r*.34}" ry="${r*.15}" fill="white" opacity=".44"/>`;
function pill(x,y,w,v,focus=false,h=20,size=12){
 return group(x,y,`<g class="chip" data-kind="${focus?'focus':'in'}">`+rect(-w/2,-h/2,w,h,h/2,'none')+txt(0,0,v,w-9,size)+'</g>');
}
// 낱말 단위로 줄을 바꿔요. n 줄에 안 들어가면 같은 높이(high) 안에서 글자를 줄여요.
let ruler;
const wrapped=new Map();
function wide(text,size){
 ruler??=document.createElement('canvas').getContext('2d');
 ruler.font='700 '+size+'px Paperlogy,Pretendard,"Malgun Gothic",sans-serif';
 return ruler.measureText(text).width;
}
function wrap(text,w,size){
 const rows=[];let row='';
 for(const word of text.split(/\s+/)){
  const next=row?row+' '+word:word;
  if(wide(next,size)<=w){row=next;continue}
  if(row)rows.push(row);
  row=word;
  // 띄어쓰기 없이 한 줄보다 긴 말만 글자에서 끊어요.
  while(wide(row,size)>w){
   const chars=Array.from(row);let k=chars.length;
   while(k>1&&wide(chars.slice(0,k).join(''),size)>w)k--;
   rows.push(chars.slice(0,k).join(''));row=chars.slice(k).join('');
  }
 }
 if(row)rows.push(row);
 return rows;
}
function lines(x,y,v,w,size=16,n=2,cls='',high=n*(size+5),gap=5){
 const text=String(v??'').trim();
 if(!text)return '';
 const key=[text,w,size,n,high,gap].join('|');
 let fit=wrapped.get(key);
 if(!fit){
  for(let s=size;s>=9;s-=.5){
   const max=Math.max(1,s===size?n:Math.floor(high/(s+gap*s/size))),rows=wrap(text,w-4,s);
   fit={s,rows:rows.slice(0,max)};
   if(rows.length<=max)break;
   fit.rows[max-1]=rows.slice(max-1).join(' ');
  }
  // 글꼴을 다 읽기 전에 잰 값은 기억하지 않아요.
  if(document.fonts?.status!=='loading'){if(wrapped.size>60)wrapped.clear();wrapped.set(key,fit)}
 }
 const {s,rows}=fit,step=s+gap*s/size;
 return times(rows.length,i=>txt(x,y+(i-(rows.length-1)/2)*step,rows[i],w,s,cls));
}
const clockFace=(left)=>valid(left)?`<g transform="translate(-4 -2)">${PlayScenes.art.clock}</g>`+txt(164,149,num(left,'초'),50,16,'accent'):'';
const footer=(text,cls='muted',size=14)=>txt(158,149,text,230,size,cls);
function namesGrid(list,y=90,rows=3,w=274){
 const a=array(list),cols=Math.min(4,Math.max(1,Math.ceil(a.length/rows))),limit=cols*rows;
 w=Math.min(w,cols*128);
 const shown=a.length>limit?[...a.slice(0,limit-1),'+'+num(a.length-limit+1,'명')]:a;
 return shown.map((n,i)=>pill(158+(i%cols-(Math.min(cols,shown.length-Math.floor(i/cols)*cols)-1)/2)*w/cols,y+(Math.floor(i/cols)-(Math.ceil(shown.length/cols)-1)/2)*22,w/cols-5,n,false,19,12)).join('');
}
const handName=n=>['가위','바위','보'][n]??'';
// 큰 화면과 작은 창 모두 같은 닫힌 윤곽을 써요. 손끝은 오른쪽을 향해요.
const shapes=[
 {
  edge:`M-130-32 Q-128-43-112-43 L-86-43
   C-68-43-61-58-41-65 Q-27-71-12-70
   C18-78 70-98 100-102 C126-106 136-80 112-68
   L35-36 Q26-31 36-29 C70-26 104-24 129-19
   C151-15 151 13 127 15 Q94 17 53 12
   C65 25 60 43 47 48 C51 65 37 79 19 80
   C-14 85-43 82-64 64 Q-78 50-92 50 L-113 50
   Q-130 50-131 34 Q-136 2-130-32Z`,
  thumb:`M-66-32 C-50-60-22-58-6-45 L29-12
   C43 4 32 24 13 19 Q-2 16-20 0`,
  fold:'M53 12 Q46 6 36 6 M47 48 Q35 53 15 46 Q5 43 6 33 M6 39 Q-3 49 2 60',
  shine:'M-11-58 Q50-81 97-90 M50-16 Q97-12 125-8'
 },{
  edge:`M-118-32 Q-116-43-102-43 L-83-43
   C-63-44-58-67-34-73 Q-17-78 4-74
   C27-79 50-78 67-70 C87-62 90-44 83-31
   C102-23 106-1 94 12 C102 30 93 47 79 52
   C79 71 57 83 36 80 C14 86-21 84-41 75
   C-63 66-69 50-87 50 L-102 50 Q-118 50-119 34
   Q-125 0-118-32Z`,
  thumb:`M-63-43 C-48-69-20-82 6-73
   L49-52 C64-43 62-21 44-17 C29-13 10-21-6-26`,
  fold:'M83-31 Q77-28 68-28 M94 12 Q77 18 43 9 M79 52 Q59 56 37 48',
  shine:'M16-63 Q42-69 62-59 M76-15 Q87-13 88-5'
 },{
  edge:`M-136-33 Q-134-43-121-43 L-96-43
   C-69-43-62-88-31-102 C-10-111 3-95-7-76
   L-18-56 Q-22-46-9-49 C28-56 74-71 102-74
   C123-77 132-53 111-43 L43-22 Q38-19 45-19
   L127-23 C151-24 154 4 131 8 L47 15
   Q41 16 48 18 L113 27 C136 32 132 58 110 58
   L36 50 Q30 50 35 53 L79 67 C98 74 91 97 70 94
   C41 90 17 82-2 80 C-25 78-49 75-68 60
   Q-80 50-96 50 L-120 50 Q-136 50-137 33 Q-141 1-136-33Z`,
  fold:'M-18-54 Q-24-39-39-29 M-52-18 Q-25-21-14 5',
  shine:'M-65-59 Q-47-88-25-92 M4-41 Q50-53 99-63 M55-8 L124-12 M58 30 L110 38 M33 65 L71 78'
 }
];
const tones={
 blue:['#d5f1ff','#95d1fa','#68a9e3','#4179b0','#204870'],
 apricot:['#fff0cf','#ffca91','#efa36b','#c3764a','#813f27']
};
function gesture(sign,color,id){
 const shape=shapes[sign],c=tones[color];
 const {edge,thumb,fold,shine}=shape;
 return `<defs>
  <radialGradient id="${id}-skin" cx=".38" cy=".24" r=".83">
   <stop stop-color="${c[0]}"/><stop offset=".39" stop-color="${c[1]}"/>
   <stop offset=".79" stop-color="${c[2]}"/><stop offset="1" stop-color="${c[3]}"/>
  </radialGradient>
  <linearGradient id="${id}-thumb" x2=".15" y2="1">
   <stop stop-color="${c[0]}"/><stop offset=".58" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/>
  </linearGradient>
 </defs>
 <g class="gesture" stroke-linejoin="round" stroke-linecap="round">
  <path d="${edge}" fill="url(#${id}-skin)" stroke="${c[4]}" stroke-width="5.5"/>
  <path d="${shine}" fill="none" stroke="#fff" stroke-opacity=".29" stroke-width="6"/>
  <path d="${fold}" fill="none" stroke="${c[4]}" stroke-opacity=".72" stroke-width="4.8"/>
  ${thumb?`<path d="${thumb}" fill="none" stroke="${c[3]}" stroke-width="9" opacity=".24" transform="translate(0 4)"/>
   <path d="${thumb}" fill="url(#${id}-thumb)" stroke="${c[4]}" stroke-width="4.8"/>
   <path d="${sign===0?'M-48-36 Q-35-46-21-41':'M-42-48 Q-27-61-12-58'}" fill="none" stroke="white" stroke-opacity=".5" stroke-width="6"/>`:''}
 </g>`;
}
let nextHand=0;
function hand(kind,color='blue'){
 const sign=typeof kind==='string'?['가위','바위','보'].indexOf(kind):kind;
 if(!Number.isInteger(sign)||!shapes[sign]||!Object.hasOwn(tones,color))return '';
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-150 -114 300 228" role="img" aria-label="${handName(sign)}">${gesture(sign,color,'ps-hand-'+(++nextHand))}</svg>`;
}
function handAt(x,y,sign,side=1,scale=.233){
 if(!Number.isInteger(sign)||!shapes[sign])return '';
 const color=side===1?'blue':'apricot';
 return group(x,y,`<g transform="scale(${side} 1)">${gesture(sign,color,'ps-palm-'+x+'-'+y)}</g>`,scale);
}
function duel(left,right,a,b,show,subA,subB,body){
 return [0,1].map(i=>{
  const x=i?229:87,n=i?b:a;
  return plate(x-66,34,132,101,14,i?'url(#rose)':'url(#azure)')+
  rect(x-63,37,126,95,11,'#0a19325c')+txt(x,48,i?right:left,110,14,'white')+
  (body?body(i,x):fx(handAt(x,89,show?n:1,i?-1:1,.233),show?(i?'right':'left'):'hop',show?.36:.58))+
  txt(x,120,(i?subB:subA)??(show?handName(n):''),108,13,'white');
 }).join('')+circle(158,85,15,hole,rim,1.5)+txt(158,85,'VS',23,12,'soft');
}
// 같은 단계의 글과 숫자를 바꿀 때는 움직이던 노드를 그대로 둬요.
function patch(parent,source){
 let node=parent.firstElementChild;
 for(const next of Array.from(source.children)){
  if(!node){parent.append(next);continue}
  const after=node.nextElementSibling;
  if(node.tagName!==next.tagName)node.replaceWith(next);
  else{
   for(const a of Array.from(node.attributes))if(!next.hasAttribute(a.name)&&!['font-size','aria-label'].includes(a.name))node.removeAttribute(a.name);
   for(const a of next.attributes)if(node.getAttribute(a.name)!==a.value)node.setAttribute(a.name,a.value);
   if(node.tagName!=='text')patch(node,next);
  }
  node=after;
 }
 while(node){const after=node.nextElementSibling;node.remove();node=after}
}
function define(key,first,paint,timing){
 const factory=({frame,play,doc,header,clock,fit})=>{
  PlayScenes.art.clock=clock;
  play.innerHTML='<svg viewBox="0 0 316 190" role="img">'+header+'<g class="art"></g></svg>';
  const svg=play.firstChild,area=svg.lastElementChild,find=k=>svg.querySelector('.'+k);
  const who=find('who'),count=find('count'),fund=find('fund'),people=find('people'),pot=find('pot');
  let last='',labels=[],previous,from;
  const measure=()=>{for(const args of labels){args[0]._fit=null;fit(...args)}};
  function settle(){play.removeAttribute('data-motion')}
  function render(s,{changed,animate,fresh}){
   if(changed)from=fresh?undefined:previous;
   const view=paint(s,from);
   previous=s;
   const {title,body='',crowd,money,foot='',mood=''}=view;
   if(changed||!animate)settle();
   frame.dataset.step=s.step;frame.dataset.outcome=mood;
   count.style.display=crowd==null||crowd===''?'none':'';
   fund.style.display=valid(money)?'':'none';
   labels=[[who,title,112,19,11],[people,crowd,65,12],[pot,num(money),66,13]];
   const html=body+foot;
   if(last!==html){
    if(!changed && last){
     const temp=doc.createElementNS('http://www.w3.org/2000/svg','g');temp.innerHTML=html;patch(area,temp);
    }else area.innerHTML=html;
    last=html;
   }
   for(const t of area.querySelectorAll('text[data-width]')){
    const a=t.dataset;labels.push([t,a.value,+a.width,+a.size,+a.min]);
   }
   for(const args of labels)fit(...args);
   svg.setAttribute('aria-label',labels.map(a=>a[1]).filter(Boolean).join(' · '));
   if(changed&&animate){void play.offsetWidth;play.setAttribute('data-motion','')}
  }
  return {measure,render,settle,timing};
 };
 factory.first=first;PlayScenes.register(key,factory);
}
const command=(reveal,duration,has)=>s=>s.step==='result'?{duration:Math.min(1500,duration-reveal)}:{reveal,duration,available:has(s)};
PlayScenes.art={materials,chip,array,valid,num,name,join,times,txt,group,fx,rect,circle,use,rim,steel,gold,cream,hole,plate,ball,pill,lines,clockFace,footer,namesGrid,handName,hand,handAt,duel,define,command};
Object.freeze(PlayScenes);
})();
// 놀이 고양이의 숨쉬기 · 눈 깜빡임을 가볍게(휴대폰만). tools/build-web-screen.mjs 가 ui/play-scenes/player.js 끝에 붙여요.
//  원래(player.css ps-breathe · ps-blink)는 가만히 있는 동안에도 끝없이 돌아서, 브라우저가 1초에 60번 화면을 다시 셈해요.
//  숨은 4.6초 가운데 뒤 45%, 눈은 5.1초 가운데 0.2초만 움직여요. 그래서 움직이는 그 순간에만 움직임을 걸고 나머지는 타이머로 기다려요.
//  모양 · 빠르기 · 쉬는 모습의 네 번은 player.css 와 같아요. 안 보이면(data-paused) 멈춰요.
(() => {
  const BREATH = {every: 4600, from: 2530, frames: [{transform: 'translateY(0)', easing: 'ease-in-out'}, {transform: 'translateY(-4%)', offset: 21 / 45, easing: 'ease-in-out'}, {transform: 'translateY(0)'}]};
  const BLINK = {every: 5100, from: 4590, to: 4794, frames: [{opacity: 1}, {opacity: 0, offset: .25}, {opacity: 0, offset: .75}, {opacity: 1}]};
  function calm(frame, win = window) {
    let stops = [];
    const quiet = () => { stops.forEach((f) => f()); stops = []; };
    const loop = (el, m, skip) => {
      if (!el?.animate) return;
      const times = frame.hasAttribute('data-rest') ? 4 : Infinity;
      let n = 0, timer = 0, now = null;
      const wait = (ms) => { timer = win.setTimeout(move, ms); };
      const move = () => {
        if (!frame.isConnected) return;
        if (!skip()) now = el.animate(m.frames, {duration: (m.to ?? m.every) - m.from});
        if (++n < times) wait(m.every);
      };
      wait(m.from);
      stops.push(() => { win.clearTimeout(timer); now?.cancel(); });
    };
    const start = () => {
      quiet();
      if (frame.hasAttribute('data-paused') || frame.hasAttribute('data-calm')) return;
      loop(frame.querySelector('.mumu-scene'), BREATH, () => false);
      loop(frame.querySelector('.mu-eyes'), BLINK, () => /^(win|safe)$/.test(frame.dataset.mood || ''));
    };
    new win.MutationObserver((list) => {
      // 같은 값을 다시 적은 것(toggleAttribute)은 바뀐 것이 아니에요
      if (list.some((r) => (r.oldValue === null) !== !frame.hasAttribute(r.attributeName))) start();
    }).observe(frame, {attributes: true, attributeOldValue: true, attributeFilter: ['data-paused', 'data-calm', 'data-rest']});
    start();
    return quiet;
  }
  const P = globalThis.PlayScenes;
  if (!P) { globalThis.__catCalm = calm; return; }   // 시험
  const mount = P.mount;
  globalThis.PlayScenes = Object.freeze({...P, mount(el, options) {
    const api = mount(el, options), frame = el.lastElementChild?.shadowRoot?.querySelector('.stage'), quiet = frame && calm(frame);
    return quiet ? {...api, dispose() { quiet(); api.dispose(); }} : api;
  }});
})();

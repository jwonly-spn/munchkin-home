(() => {
'use strict';
const original = "<svg class=\"mumu-scene\" viewBox=\"87 0 526 526\" xmlns=\"http://www.w3.org/2000/svg\"><defs>\n        <radialGradient id=\"mu-halo\">\n          <stop stop-color=\"#9496ff\" stop-opacity=\".75\"/><stop offset=\".55\" stop-color=\"#7771f1\" stop-opacity=\".32\"/>\n          <stop offset=\"1\" stop-color=\"#6463ec\" stop-opacity=\"0\"/>\n        </radialGradient>\n        <linearGradient id=\"mu-violet\" x1=\"0\" x2=\"1\" y2=\".12\">\n          <stop stop-color=\"#817fff\" stop-opacity=\"0\"/><stop offset=\".26\" stop-color=\"#786aff\"/>\n          <stop offset=\".54\" stop-color=\"#ad91ff\"/><stop offset=\".8\" stop-color=\"#78abff\"/>\n          <stop offset=\"1\" stop-color=\"#779fff\" stop-opacity=\"0\"/>\n        </linearGradient>\n        <linearGradient id=\"mu-ice\" x1=\"0\" y1=\".2\" x2=\"1\" y2=\"0\">\n          <stop stop-color=\"#68dcff\" stop-opacity=\"0\"/><stop offset=\".28\" stop-color=\"#79bdff\"/>\n          <stop offset=\".72\" stop-color=\"#9574ff\"/><stop offset=\"1\" stop-color=\"#ce99ff\" stop-opacity=\"0\"/>\n        </linearGradient>\n        <radialGradient id=\"mu-white\" cx=\".42\" cy=\".28\" r=\".75\">\n          <stop stop-color=\"#fff\"/><stop offset=\".52\" stop-color=\"#f6f7ff\"/>\n          <stop offset=\".78\" stop-color=\"#dfe1f8\"/><stop offset=\".92\" stop-color=\"#adb1e0\"/><stop offset=\"1\" stop-color=\"#e1ddff\"/>\n        </radialGradient>\n        <linearGradient id=\"mu-metal\" x2=\".28\" y2=\"1\">\n          <stop stop-color=\"#fff\"/><stop offset=\".16\" stop-color=\"#a9acce\"/><stop offset=\".43\" stop-color=\"#4d5275\"/>\n          <stop offset=\".63\" stop-color=\"#c9ceff\"/><stop offset=\".84\" stop-color=\"#6762ad\"/><stop offset=\"1\" stop-color=\"#e3deff\"/>\n        </linearGradient>\n        <linearGradient id=\"mu-band\" x2=\"0\" y2=\"1\">\n          <stop stop-color=\"#46485f\"/><stop offset=\".15\" stop-color=\"#191924\"/><stop offset=\".75\" stop-color=\"#070710\"/><stop offset=\"1\" stop-color=\"#55548c\"/>\n        </linearGradient>\n        <radialGradient id=\"mu-cup\" cx=\".38\" cy=\".06\" r=\".94\">\n          <stop stop-color=\"#545871\"/><stop offset=\".26\" stop-color=\"#262837\"/><stop offset=\".7\" stop-color=\"#0d0e19\"/>\n          <stop offset=\".9\" stop-color=\"#141329\"/><stop offset=\"1\" stop-color=\"#4c4a81\"/>\n        </radialGradient>\n        <linearGradient id=\"mu-eye\" x2=\"0\" y2=\"1\">\n          <stop stop-color=\"#1d1e30\"/><stop offset=\".52\" stop-color=\"#27273c\"/><stop offset=\"1\" stop-color=\"#555278\"/>\n        </linearGradient>\n        <path id=\"mu-spark\" d=\"M0-35Q3-4 33 0Q3 4 0 35Q-3 4-33 0Q-3-4 0-35Z\"/>\n        <path id=\"mu-arch\" d=\"M86 260C86 57 426 57 426 260\" fill=\"none\"/>\n        <path id=\"mu-face\" d=\"M125 274 Q127 226 149 187 C158 170 194 196 224 225 Q256 219 289 225 C319 196 355 170 364 187 Q386 226 388 274 C400 359 369 421 256 425 C143 421 113 359 125 274Z\"/>\n        <g id=\"mu-ear\">\n          <rect x=\"72\" y=\"235\" width=\"75\" height=\"163\" rx=\"36\" fill=\"url(#mu-band)\" stroke=\"#121221\" stroke-width=\"5\"/>\n          <path d=\"M131 258Q145 282 138 366\" fill=\"none\" stroke=\"#656588\" stroke-width=\"2\"/>\n          <rect x=\"36\" y=\"234\" width=\"95\" height=\"167\" rx=\"46\" fill=\"url(#mu-metal)\" stroke=\"#d4d3ff\" stroke-width=\"2\"/>\n          <rect x=\"41\" y=\"238\" width=\"86\" height=\"158\" rx=\"42\" fill=\"url(#mu-band)\" stroke=\"#080917\" stroke-width=\"2\"/>\n          <rect x=\"42\" y=\"240\" width=\"77\" height=\"151\" rx=\"38\" fill=\"url(#mu-cup)\" stroke=\"url(#mu-metal)\" stroke-width=\"1.4\"/>\n          <path d=\"M51 291V275Q53 256 68 251\" fill=\"none\" stroke=\"#dfebff\" stroke-width=\"2\" opacity=\".55\" stroke-linecap=\"round\"/>\n          <path d=\"M49 346Q50 375 75 382\" fill=\"none\" stroke=\"#a4a1ff\" stroke-width=\"2\" opacity=\".65\" stroke-linecap=\"round\"/>\n        </g>\n        <g id=\"mu-lens\">\n          <ellipse cx=\"201\" cy=\"320\" rx=\"18\" ry=\"22\" fill=\"url(#mu-eye)\"/>\n          <circle cx=\"195\" cy=\"311\" r=\"5.5\" fill=\"#fff\"/>\n          <circle cx=\"208\" cy=\"329\" r=\"3\" fill=\"#dfdeff\"/>\n        </g>\n      </defs><g class=\"mu-float\">\n        <g transform=\"translate(94 -10)\">\n          <g class=\"mu-headset\">\n            <use href=\"#mu-arch\" stroke=\"url(#mu-metal)\" stroke-width=\"53\"/>\n            <use href=\"#mu-arch\" stroke=\"url(#mu-band)\" stroke-width=\"45\"/>\n            <use href=\"#mu-arch\" stroke=\"#8584a5\" stroke-width=\"2\" transform=\"translate(0 -15)\" opacity=\".63\"/>\n          </g>\n          <use href=\"#mu-face\" fill=\"url(#mu-white)\" stroke=\"white\" stroke-width=\"3\"/>\n          <path d=\"M154 235Q159 190 173 199Q190 206 205 224Q173 219 154 235 M358 235Q353 190 339 199Q322 206 307 224Q339 219 358 235\" fill=\"#c1c3ea\" opacity=\".5\"/>\n          <g class=\"mu-eyes\"><use href=\"#mu-lens\"/><use href=\"#mu-lens\" x=\"110\"/></g>\n          <path class=\"mu-happy\" d=\"M182 325Q201 295 220 325 M292 325Q311 295 330 325\" fill=\"none\" stroke=\"#303046\" stroke-width=\"11\" stroke-linecap=\"round\"/>\n          <g class=\"mu-smile\" fill=\"#ffb7cd\">\n            <ellipse cx=\"180\" cy=\"346\" rx=\"19\" ry=\"9\"/><ellipse cx=\"332\" cy=\"346\" rx=\"19\" ry=\"9\"/>\n            <path d=\"M241 343Q256 362 271 343\" fill=\"none\" stroke=\"#38374f\" stroke-width=\"7\" stroke-linecap=\"round\"/>\n          </g>\n          <g class=\"mu-headset\">\n            <use href=\"#mu-ear\" transform=\"rotate(4 85 310)\"/>\n            <use href=\"#mu-ear\" transform=\"translate(512 0) scale(-1 1) rotate(4 85 310)\"/>\n            <g transform=\"translate(431 311)\">\n              <use class=\"mu-star\" href=\"#mu-spark\" fill=\"white\"/>\n            </g>\n            <g class=\"mu-paws\" fill=\"url(#mu-white)\" stroke=\"white\" stroke-width=\"2\">\n              <ellipse cx=\"46\" cy=\"338\" rx=\"34\" ry=\"39\" transform=\"rotate(28 46 338)\"/>\n              <ellipse cx=\"466\" cy=\"338\" rx=\"34\" ry=\"39\" transform=\"rotate(-28 466 338)\"/>\n            </g>\n          </g>\n        </g>\n      </g>\n    </svg>";
// 방송알림-모션/broadcast-motion/player.js 의 무무 SVG 원문을 사용해요.
const sheetURL = new URL('player.css',document.currentScript.src).href;
const scenes=['hello','mic','account','join','like','gift','cover','start'];
const themes={iris:'iris',light:'iris',milk:'milk',white:'milk',space:'space',black:'space',dark:'space','iris-light':'iris','milk-white':'milk','space-black':'space'};
const modes={idle:'waiting',waiting:'waiting',listening:'listening',good:'good',ok:'good',success:'good',heard:'good',missing:'missing',none:'missing',unavailable:'missing','no-mic':'missing',noMic:'missing'};
const instances=new WeakMap();
const star='<path fill="currentColor" d="M0-10Q1-1 9 0Q1 1 0 10Q-1 1-9 0Q-1-1 0-10Z"/>';
const inSvg=(body,view='0 0 480 260',cls='')=>'<svg aria-hidden="true" class="'+cls+'" xmlns="http://www.w3.org/2000/svg" viewBox="'+view+'">'+body+'</svg>';
const face=(prefix)=>original.replaceAll('id="mu-', 'id="'+prefix+'-mu-').replaceAll('#mu-', '#'+prefix+'-mu-');
const sky=inSvg(`
<defs>
 <linearGradient id="silk"><stop stop-color="#8473ff" stop-opacity="0"/><stop offset=".45" stop-color="#9486ff"/><stop offset=".77" stop-color="#91aaff"/><stop offset="1" stop-color="#9685ff" stop-opacity="0"/></linearGradient>
 <radialGradient id="pool"><stop stop-color="#9486ff" stop-opacity=".55"/><stop offset="1" stop-color="#8277ff" stop-opacity="0"/></radialGradient>
</defs>
<g fill="url(#silk)"><path opacity=".17" d="M0 83C135 22 316 243 480 163L480 174C328 269 132 74 0 92Z"/><path opacity=".115" d="M0 173C157 245 341 35 480 75L480 81C340 55 148 258 0 191Z"/></g>
<g fill="none" stroke="url(#silk)" stroke-width=".9"><path opacity=".54" d="M0 93C138 72 333 267 480 174"/><path opacity=".7" d="M0 191C151 260 337 58 480 81"/><path opacity=".4" d="M0 159Q73 214 251 125T480 68"/></g>
<g class="dust">${[[56,71,6],[113,38,3],[339,28,4],[411,53,8],[449,145,3],[65,192,4],[399,217,5],[202,211,3]].map(([x,y,s])=>'<g transform="translate('+x+' '+y+') scale('+s/10+')">'+star+'</g>').join('')}
<circle cx="82" cy="46" r="1.7"/><circle cx="294" cy="36" r="1.4"/><circle cx="373" cy="73" r="1.5"/><circle cx="174" cy="186" r="1.4"/><circle cx="38" cy="126" r="1.4"/><circle cx="356" cy="206" r="2"/></g>`,'0 0 480 260','sky');
const floor=inSvg('<ellipse cx="130" cy="16" rx="110" ry="16" fill="url(#pool)"/><g stroke="currentColor" fill="none" stroke-width=".8"><ellipse cx="130" cy="16" rx="73" ry="9"/><ellipse cx="130" cy="16" rx="100" ry="13" opacity=".6"/><ellipse cx="130" cy="16" rx="121" ry="16" opacity=".4"/></g>','0 0 260 34','floor');
const glint=inSvg(star,'-10 -10 20 20','glint');
const heart=inSvg('<defs><linearGradient id="pearl" x2=".3" y2="1"><stop stop-color="#c0adff"/><stop offset="1" stop-color="#7463e5"/></linearGradient></defs><path d="M32 57C28 54 2 37 2 21C2 6 21 0 32 14C43 0 62 6 62 21C62 37 36 54 32 57Z" fill="url(#pearl)" stroke="#f6f0ff" stroke-width="2"/><path d="M10 21Q10 14 17 14" fill="none" stroke="white" stroke-width="3" stroke-linecap="round"/>','0 0 64 64','heart');
const spoon=inSvg('<defs><linearGradient id="silver"><stop stop-color="#8378c5"/><stop offset=".35" stop-color="#fff"/><stop offset=".72" stop-color="#dedaff"/><stop offset="1" stop-color="#9489cf"/></linearGradient></defs><path fill="url(#silver)" stroke="#8176be" stroke-width="1.5" d="M13 30C-3 25 4 2 16 2C28 2 35 25 19 30L21 63Q16 71 11 63Z"/><path d="M10 16Q10 11 15 8" stroke="white" stroke-width="3" fill="none" stroke-linecap="round"/>','0 0 32 70','spoon');
const picture=inSvg(`<defs><linearGradient id="dawn" x2="0" y2="1"><stop stop-color="#7f76e1"/><stop offset="1" stop-color="#e1dbff"/></linearGradient></defs><rect width="160" height="105" fill="url(#dawn)"/><circle cx="112" cy="33" r="16" fill="#fff8ed"/><path d="M0 83L46 34L93 79L122 56L160 78V105H0" fill="#a09ddb"/><path d="M0 87Q43 55 92 80Q130 98 160 77V105H0" fill="#55578f"/><g transform="translate(28 23) scale(.6)" color="#fff">${star}</g>`,'0 0 160 105','land');
const paw=inSvg('<ellipse cx="30" cy="32" rx="24" ry="27" fill="url(#big-mu-white)" stroke="#fff" stroke-width="2" transform="rotate(-28 30 32)"/><path d="M16 9l2 6m8-9 2 6" fill="none" stroke="#bcbde2" stroke-width="2" stroke-linecap="round"/>','0 0 60 64','paw');
const photo='<div class="photo">'+picture+'<img alt="" hidden></div>';
const barGroup=side=>'<div class="meter '+side+'">'+[13,25,42,56,37,23,12].map(h=>'<i style="height:'+h+'px"></i>').join('')+'</div>';
const label=(key)=>'<span data-word="'+key+'"></span>';
const pop=(word,cls)=>'<div class="bubble '+cls+'">'+word+'</div>';
const head=()=>'<div class="float"><div class="head">'+face('big')+'</div></div>';
const content={
 hello:()=>pop('<i></i><i></i><i></i>','chat a')+pop(label('hello'),'chat b')+pop('<i></i><i></i><i></i>','chat c'),
 mic:()=>barGroup('left')+barGroup('right')+pop(label('mic'),'micLabel'),
 account:()=>pop('<div class="avatar"><div class="dj"><img hidden alt=""></div><div class="bot">'+face('little')+'</div></div><div class="identity">'+label('account')+label('name')+'</div>'+label('text'),'accountCard'),
 join:()=>'',like:()=>heart+glint,gift:()=>spoon+glint,
 cover:()=>'<div class="frame">'+photo+label('title')+glint+'</div>',
 start:()=>'<div class="panel">'+label('ready')+'<div class="titleRow step"><i>1</i>'+label('title')+'</div><div class="photoRow step"><i>2</i>'+photo+label('photo')+'</div><div class="action step"><i>3</i>'+label('button')+'</div></div>'+paw+pop(label('live'),'live')
};
const defaults={hello:'안녕하세요',waiting:'귀를 기울이고 있어요',listening:'듣고 있어요',good:'잘 들려요!',missing:'마이크를 찾고 있어요',main:'내 계정',sub:'부계정',ready:'방송 준비',photo:'사진',button:'방송 시작',live:'방송 중',title:'오늘의 방송',account:'안녕하세요',join:'하늬님 어서 와요',like:'좋아요 고마워요',gift:'후원 고마워요'};
const frames=(...values)=>values.map(v=>typeof v==='string'?{transform:v}:v);
const at=(x=0,y=0,angle=0,scale=1)=>'translate('+x+'px,'+y+'px) rotate('+angle+'deg) scale('+scale+')';
function localImage(src){
 return typeof src==='string' && /^(?:blob:|data:image\/(?:png|jpe?g|webp|avif);base64,)/i.test(src)?src:'';
}
async function mount(host,options={}){
 if(!host || host.nodeType!==1)throw new TypeError('그림 자리를 지정해 주세요.');
 instances.get(host)?.dispose();
 const doc=host.ownerDocument,win=doc.defaultView;
 const holder=doc.createElement('div');
 holder.style.cssText='display:block;position:relative;width:100%;height:100%;aspect-ratio:24/13;overflow:hidden;isolation:isolate';
 const root=holder.attachShadow({mode:'open'}),sheet=doc.createElement('link');
 sheet.rel='stylesheet';sheet.href=sheetURL;
 const loaded=new Promise((resolve,reject)=>{sheet.onload=resolve;sheet.onerror=()=>reject(Error('무무 그림 스타일을 불러올 수 없어요.'))});
 const stage=doc.createElement('div');stage.className='stage';stage.setAttribute('aria-hidden','true');
 root.append(sheet,stage);host.append(holder);
 const query=sel=>stage.querySelector(sel);
 const media=win.matchMedia('(prefers-reduced-motion: reduce)');
 const data={theme:'iris',reducedMotion:'auto',account:'main',state:'waiting',level:0,name:'먼치',viewer:'하늬',...options};
 const words=()=>({...defaults,...data.labels});
 let scene='',stopped=false,dead=false,still=false,levelBars=[];
 const active=new Set();
 // 송출 창은 내려도 doc.hidden 이 늘 false 라 창에게 따로 물어요. 알림이 없어서 1초마다 봐요.
 const away=()=>{if(doc.hidden)return true;try{return doc.defaultView?.studioWindow?.windowHidden?.()===true;}catch{return false;}};
 const paused=()=>stopped||away();
 let wasAway=away();const watch=setInterval(()=>{const now=away();if(now!==wasAway){wasAway=now;visibility();}},1000);
 const anim=(el,keys,ms,delay=0,repeat=1,easing='ease-in-out')=>{
   if(typeof el==='string')el=query(el);
   if(!el||still||dead)return;
   const a=el.animate(keys,{duration:ms,delay,iterations:repeat,easing,fill:'backwards'});
   active.add(a);a.onfinish=()=>active.delete(a);a.oncancel=()=>active.delete(a);
   if(paused())a.pause();
   return a;
 };
 function reset(el){
   if(!el)return;
   for(const a of el.getAnimations()){a.cancel();active.delete(a)}
 }
 function halt(){for(const a of active)a.cancel();active.clear()}
 function visibility(){for(const a of active)paused()?a.pause():a.play();if(!paused()&&scene==='mic')sound()}
 function popIn(sel,delay=0,dx=0,dy=13,ms=320){
   const el=query(sel);reset(el);
   anim(el,[{opacity:0,transform:at(dx,dy,-4,.76)},{offset:.58,opacity:1,transform:at(0,-3,1,1.04)},{offset:.82,transform:at(0,1,0,.99)},{opacity:1,transform:at()}],ms,delay,1,'linear')
 }
 function resize(){
   const z=Math.min(holder.clientWidth/480,holder.clientHeight/260);
   if(z>0){
     stage.style.transform='translate(-50%,-50%) scale('+z+')';
     stage.style.height=Math.min(268,holder.clientHeight/z)+'px';
   }
 }
 const ro=new win.ResizeObserver(resize);ro.observe(holder);
 function theme(){
   stage.dataset.theme=themes[data.theme]||'iris';
   still=data.reducedMotion==='auto'||data.reducedMotion==null?media.matches:!!data.reducedMotion;
   stage.classList.toggle('still',still)
 }
 function field(key,value){
   const el=query('[data-word="'+key+'"]');
   if(el&&el.textContent!==String(value??''))el.textContent=String(value??'')
 }
 function putImage(sel,src){
   const img=query(sel);if(!img)return;
   const url=localImage(src);
   if(img.getAttribute('src')===url)return;
   img.onerror=()=>{img.hidden=true};
   if(url){img.hidden=false;img.src=url}else{img.hidden=true;img.removeAttribute('src')}
 }
 function sound(){
   const n=Number(data.level),v=Number.isFinite(n)?Math.min(1,Math.max(0,n)):0;
   const amount=stage.dataset.state==='listening'?(still ? .58 : v):stage.dataset.state==='good' ? .72 : .04;
   for(let i=0;i<levelBars.length;i++)levelBars[i].style.transform='scaleY('+(0.1+amount*.9)+')'
 }
 function changeAccount(first){
   const isMain=data.account!=='sub';
   const box=query('.accountCard'),changed=box.dataset.account!== (isMain?'main':'sub');
   if(!first)reset(box);
   box.dataset.account=isMain?'main':'sub';
   const id=query('.identity');
   if(first)id.innerHTML='<div class="who main">'+label('main')+label('mainName')+'</div><div class="who sub">'+label('sub')+label('subName')+'</div>';
   field('main',words().main);field('sub',words().sub);
   field('mainName',data.mainName??data.name);field('subName',data.subName??(isMain?'먼치':data.name));
   putImage('.dj img',data.avatar||data.djPhoto);
   if(!first&&!changed){
     for(const sel of ['.main','.sub','.bot','.dj'])reset(query(sel));
     return;
   }
   const from=isMain?'.sub':'.main',to=isMain?'.main':'.sub';
   const delay=first?690:0;
   for(const selector of [from,isMain?'.bot':'.dj']){
     reset(query(selector));anim(selector,[{transform:at(),opacity:1},{transform:at(0,-15,0,.94),opacity:0}],150,delay)
   }
   for(const selector of [to,isMain?'.dj':'.bot']){
     reset(query(selector));anim(selector,[{opacity:0,transform:at(0,18,0,.92)},{offset:.65,opacity:1,transform:at(0,-2,0,1.02)},{opacity:1,transform:at()}],230,delay+90)
   }
 }
 function imageFlash(){
   reset(query('.glint'));
   anim('.glint',[{opacity:0,transform:at(0,0,-34,.4)},{opacity:1,transform:at(0,0,0,1.18)},{opacity:0,transform:at(0,0,25,.8)}],370)
 }
 function update(patch,initial){
   const w=words(),viewer=data.viewer??'하늬';
   if(scene==='mic'){
     const prev=stage.dataset.state;
     stage.dataset.state=modes[data.state]||'waiting';
     field('mic',data.micText??w[stage.dataset.state]);
     sound();
     if(initial||prev!==stage.dataset.state){
       popIn('.micLabel',initial?150:0,0,7,240);
       const el=query('.head');reset(el);
       if(stage.dataset.state==='good')anim(el,frames(at(),at(0,-10,-3),at(0,2),at()),410);
       if(stage.dataset.state==='listening')anim(el,frames(at(0,0,-9),at(0,-2,3),at()),310);
     }
   }else if(scene==='hello')field('hello',data.hello??w.hello);
   else if(scene==='account'){
     if(initial||'account' in patch||'name' in patch||'mainName' in patch||'subName' in patch||'avatar' in patch||'djPhoto' in patch||'labels' in patch)changeAccount(initial);
     field('text',data.text||w.account);
   }else if(['join','like','gift'].includes(scene)){
     const events={join:'님이 들어왔어요',like:'님이 좋아요를 눌렀어요',gift:'님이 후원했어요'};
     field('viewer',viewer);field('event',data.eventText??events[scene]);
     field('text',data.text||data.defaultText|| (scene==='join'&&!data.labels?.join?viewer+'님 어서 와요':w[scene]));
     if(!initial&&('text' in patch||'viewer' in patch||'eventText' in patch)){
       reset(query('.incoming'));reset(query('.reply'));
       anim('.reply',frames(at(0,2),at(0,-1),at()),130);
     }
   }else{
     field('title',data.title||w.title);field('ready',w.ready);field('button',w.button);field('live',w.live);field('photo',w.photo);
     putImage('.photo img',data.photo??data.cover);
     if(scene==='cover'&&!initial&&('photo' in patch||'cover' in patch||'title' in patch)){
       reset(query('.frame'));
       if('photo' in patch||'cover' in patch){reset(query('.land'));imageFlash()}
     }
   }
 }

 function demo(){
   const cycle=7200;
   const seq=(sel,keyframes)=>anim(sel,keyframes,cycle,0,Infinity,'linear');
   // 실제 앞발 끝과 버튼 중심을 기준으로 움직여요.
   const move=(offset,x,y,a,s=1,opacity=1)=>({offset,transform:at(x,y,a,s),opacity,easing:'cubic-bezier(.28,.07,.18,1)'});
   seq('.paw',[move(0,135,168,-40,1,0),move(.065,175,153,-35),move(.18,305,79,-21),move(.21,305,82,-18,.86),move(.25,305,79,-19),move(.31,304,79,-20),move(.38,274,134,-21),move(.41,274,137,-21,.86),move(.44,274,134,-21),move(.5,274,134,-21),move(.565,341,193,-12),move(.59,341,196,-15,.86),move(.63,341,193,-13),move(.71,168,174,-44,1,0),move(1,135,168,-40,1,0)]);
   ['.titleRow','.photoRow','.action'].forEach((s,i)=>{
     const t=[.21,.41,.59][i];
     seq(s,[{offset:0,transform:at()},{offset:t-.035,transform:at()},{offset:t,transform:at(0,2,0,.949)},{offset:t+.04,transform:at(0,-1,0,1.025)},{offset:t+.075,transform:at()},{offset:1,transform:at()}])
   });
   seq('.live',[{offset:0,opacity:0},{offset:.62,opacity:0,transform:at(0,13,0,.72)},{offset:.669,opacity:1,transform:at(0,-2,0,1.05)},{offset:.69,opacity:1,transform:at()},{offset:.927,opacity:1,transform:at()},{offset:.98,opacity:0,transform:at(0,3)},{offset:1,opacity:0}]);
   seq('.action',[{offset:0,opacity:1},{offset:.615,opacity:1},{offset:.648,opacity:.88},{offset:.935,opacity:.88},{offset:.98,opacity:1},{offset:1,opacity:1}]);
   seq('.head',[move(0,0,0,0),move(.18,0,0,-6),move(.4,0,0,5),move(.58,0,0,-3),move(.66,0,-9,4),move(.72,0,0,0),move(1,0,0,0)]);
   for(const s of ['.head .mu-happy','.head .mu-smile','.head .mu-eyes']){
     const a=s.endsWith('eyes')?1:0;
     seq(s,[{offset:0,opacity:a},{offset:.616,opacity:a},{offset:.636,opacity:1-a},{offset:.94,opacity:1-a},{offset:.969,opacity:a},{offset:1,opacity:a}]);
   }
 }
 function enter(){
   if(still)return;
   const tilt=(...keys)=>anim('.head',frames(...keys),930);
   const headEl=query('.head');
   if(scene==='start'){demo();return}
   anim('.float',frames(at(),at(0,-2.5),at()),3900,1410,Infinity);
   if(!['like','gift'].includes(scene)){
     anim('.head .mu-eyes',[{offset:0,opacity:1},{offset:.94,opacity:1},{offset:.965,opacity:0},{offset:.987,opacity:1},{offset:1,opacity:1}],4050,1450,Infinity);
     anim('.head .mu-happy',[{offset:0,opacity:0},{offset:.94,opacity:0},{offset:.965,opacity:1},{offset:.987,opacity:0},{offset:1,opacity:0}],4050,1450,Infinity);
   }
   if(scene==='hello'){
     tilt(at(0,-3,-7),at(0,5,3),at(0,-4,8),at(0,4,-3),at(0,-1,-1),at());
     anim('.head .mu-eyes',[{opacity:0},{opacity:1}],110,580);
     anim('.head .mu-happy',[{opacity:1},{opacity:0}],110,580);
     anim('.head .mu-smile',[{opacity:0},{opacity:1}],175,628);
     popIn('.a',100,-12);popIn('.b',478,11);popIn('.c',850,-3,8,277)
   }else if(scene==='account'){
     popIn('.accountCard',50,27,5,356);
     tilt(at(0,0,-4),at(0,-3,4),at());
   }else if(scene==='join'){
     anim(headEl,frames(at(-184,16,-17),at(-78,7,8),at(-72,7,10),at(5,-3,6),at()),683,0,1,'cubic-bezier(.18,.67,.32,1)');
     popIn('.incoming',390,21,0,295);popIn('.reply',812,16)
   }else if(scene==='like'){
     anim('.heart',frames({opacity:0,transform:at(-14,45,-18,.4)},{offset:.44,opacity:1,transform:at(2,-11,8,1.15)},at(-2,3,-7,.95),at(0,-2,2,1.02),at()),531,50);
     anim('.glint',[{opacity:0},{opacity:1},{opacity:0}],390,406);
     for(const a of headEl.querySelectorAll('.shine'))anim(a,[{opacity:0},{opacity:1},{opacity:0}],480,337);
     for(const s of ['.mu-eyes','.mu-happy','.mu-smile']){
       const n=s==='.mu-eyes'?1:0;anim(headEl.querySelector(s),[{opacity:n},{opacity:1-n}],98,755)
     }
     popIn('.incoming',98,15,0);popIn('.reply',795,18,5,286)
   }else if(scene==='gift'){
     anim('.spoon',frames({offset:0,opacity:0,transform:at(-34,-112,-48)},{offset:.13,opacity:1,transform:at(-23,-81,-34)},{offset:.39,transform:at(-4,19,-11)},{offset:.64,transform:at(11,-24,17)},{offset:.84,transform:at(3,4,9)},at()),902,0,1,'linear');
     anim('.glint',[{opacity:0},{opacity:1},{opacity:0}],235,316);
     anim(headEl,frames(at(),at(0,8,7),at(0,-4,-3),at()),395,321);
     anim('.head .oh',[{opacity:0},{opacity:1},{opacity:1},{opacity:0}],428,332);
     for(const s of ['.mu-eyes','.mu-happy','.mu-smile']){
       const n=s==='.mu-eyes'?1:0;anim(headEl.querySelector(s),[{opacity:n},{opacity:1-n}],90,773)
     }
     popIn('.incoming',70,10,3,264);popIn('.reply',940,14,8,342)
   }else if(scene==='cover'){
     anim('.frame',frames({opacity:0,transform:at(-65,13,-9,.69)},at(-42,13,-8,.72),at(6,-3,3,1.035),at(-1,0,-1),at()),602);
     if(!data.photo&&!data.cover)anim('.land',[{opacity:0},{opacity:1}],208,752);
     anim('.glint',[{opacity:0,transform:at(0,0,-30,.4)},{opacity:1,transform:at(0,0,0,1.2)},{opacity:0,transform:at(0,0,32,.85)}],404,data.photo||data.cover?396:810)
   }
 }
 function show(key){
   if(dead)return;
   if(!scenes.includes(key))throw new RangeError('처음 안내 장면 이름을 확인해 주세요.');
   halt();scene=key;theme();stage.dataset.scene=scene;
   const chat=['join','like','gift'].includes(scene)?pop(label('viewer')+label('event'),'incoming')+pop(label('text'),'reply'):'';
   stage.innerHTML=sky+floor+head()+chat+content[scene]();
   const faceRoot=query('.head .mu-eyes').parentElement;
   faceRoot.insertAdjacentHTML('beforeend','<ellipse class="oh" cx="256" cy="348" rx="9" ry="11" fill="#38374f"/><path class="worry" d="M241 354Q256 338 271 354M180 290l20 -9M312 281l20 9" stroke="#393952" stroke-width="7" stroke-linecap="round" fill="none"/>'+[201,311].map(x=>'<g class="shine" color="white" transform="translate('+x+' 320) scale(1.56)">'+star+'</g>').join(''));
   levelBars=[...stage.querySelectorAll('.meter i')];
   update({},true);enter()
 }
 function set(patch={}){
   if(dead)return;
   if('level' in patch&&Object.keys(patch).every(k=>k==='level'||(k==='state'&&data.state===patch.state))){
     data.level=patch.level;if(scene==='mic'&&!paused())sound();return
   }
   const prev=still;
   Object.assign(data,patch);theme();
   if(prev!==still){show(scene);return}
   update(patch,false)
 }
 function preference(){if(data.reducedMotion==='auto'||data.reducedMotion==null)show(scene)}
 const api={show,set,pause(){stopped=true;visibility()},resume(){stopped=false;visibility()},dispose(){
   if(dead)return;dead=true;clearInterval(watch);halt();ro.disconnect();doc.removeEventListener('visibilitychange',visibility);
   media.removeEventListener('change',preference);holder.remove();levelBars=[];
   if(instances.get(host)===api)instances.delete(host);
 }};
 instances.set(host,api);
 try{await loaded}catch(e){api.dispose();throw e}
 if(dead)return api;
 doc.addEventListener('visibilitychange',visibility);media.addEventListener('change',preference);
 resize();show('hello');return api
}
window.MumuGuide=Object.freeze({mount});
})();


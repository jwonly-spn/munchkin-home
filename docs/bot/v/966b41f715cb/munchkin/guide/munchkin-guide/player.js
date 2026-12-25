(() => {
'use strict';
const base = new URL('.', document.currentScript.src);
const instances = new WeakMap();
const layout = {
 earL:[28,150,270,370], earR:[307,40,305,246], plume:[559,250,448,664],
 sit:[133,486,655,462], face:[31,111,670,570], wave:[514,390,240,306],
 open:[202,368,220,197], shut:[400,250,224,213],
 perkL:[25,302,251,318], perkR:[277,133,296,230], curl:[569,204,438,480],
 pawL:[178,657,264,160], pawR:[405,657,234,160], rest:[123,412,850,413],
 look:[27,207,657,550], blinkL:[175,445,259,228], blinkR:[378,324,255,244], oh:[375,491,150,146]
};
const sprite = key => {
 const [x,y,w,h]=layout[key];
 return '<img alt="" draggable="false" class="'+key+'" style="left:'+x+'px;top:'+y+'px" width="'+w+'" height="'+h+'">';
};
const svg = (cls,view,body) => '<svg class="'+cls+'" viewBox="0 0 '+view+'" aria-hidden="true">'+body+'</svg>';
const heart = svg('heart','36 32','<path fill="currentColor" d="M18 30C11 25 1 19 1 10 1 0 13-2 18 6 24-2 35 1 35 10 35 18 25 26 18 30Z"/><path fill="none" stroke="white" stroke-width="3" stroke-linecap="round" d="M7 10Q7 7 10 7"/>');
const rays = svg('rays','44 42','<path fill="currentColor" d="M3 24Q1 2 6 2T9 24Q7 28 3 24M15 26Q25 2 30 8T18 29Q14 31 15 26M23 35Q42 25 42 32T24 40Q19 39 23 35"/>');
const spoon = svg('spoon','590 400',`
 <defs>
  <linearGradient id="gold" x1="0" y1="0" x2=".45" y2="1">
   <stop stop-color="var(--shine)"/><stop offset=".33" stop-color="var(--gold)"/>
   <stop offset=".65" stop-color="var(--shine)"/><stop offset="1" stop-color="var(--gold)"/>
  </linearGradient>
  <linearGradient id="bowl" x1=".4" x2=".6" y1="0" y2="1">
   <stop stop-color="var(--edge)"/><stop offset=".6" stop-color="var(--gold)"/><stop offset="1" stop-color="var(--shine)"/>
  </linearGradient>
 </defs>
 <g transform="translate(46 312) rotate(-21)">
  <path fill="url(#gold)" stroke="var(--edge)" stroke-width="6" d="M6-27C105-23 205-11 315-18C345-20 351-84 442-84C577-83 580 82 442 82C357 82 345 21 315 17C223 11 112 20 6 27C-43 31-45-29 6-27Z"/>
  <ellipse cx="438" rx="88" ry="63" fill="url(#bowl)"/>
  <path d="M360-15Q396-78 480-48M-13-10Q-3-19 18-16L90-13" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".88"/>
  <path d="M436 38C422 25 387 6 393-18C398-39 422-41 436-24C449-42 474-38 478-17C482 5 454 23 436 38Z" fill="var(--heart)" stroke="var(--shine)" stroke-width="5"/>
  <ellipse cx="410" cy="-16" rx="8" ry="6" transform="rotate(-30 410 -16)" fill="#fff" opacity=".85"/>
 </g>`);
// 두 자세의 얼굴과 털 조각을 모든 장면에서 같이 써요.
const seated=(prop='',arm=true)=>`<div class="cat seated">
 ${sprite('plume')}${sprite('sit')}
 <div class="breath"><div class="head">${['earL','earR','face','open','shut'].map(sprite).join('')}</div>
 <div class="react">${prop}${arm?sprite('wave'):''}</div></div></div>`;
const lying=prop=>`<div class="cat lying">
 ${sprite('curl')}${sprite('rest')}
 <div class="breath"><div class="head">${['perkL','perkR','look','blinkL','blinkR','oh'].map(sprite).join('')}</div></div>
 <div class="react">${prop}${sprite('pawL')}${sprite('pawR')}</div></div>`;
const chat='<div class="bubble incoming"><bdi></bdi><span></span></div><div class="bubble reply"><span></span></div>';
const check=svg('check','30 30','<path d="M6 15l6 6L24 8" stroke="currentColor" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>');
const person=svg('person','40 40','<circle fill="currentColor" cx="20" cy="13" r="8"/><path d="M5 34C5 18 35 18 35 34Q20 40 5 34" fill="currentColor"/>');
const waveBars='<i class="bars"><i></i><i></i><i></i><i></i><i></i></i>';
const tag=k=>'<span class="word" data-word="'+k+'"></span>';
const cable=svg('lead','640 173',`
 <path d="M174 92C204 71 229 66 265 76S353 86 451 86" stroke="var(--bubble)" stroke-width="33" fill="none" stroke-linecap="round"/>
 <rect x="413" y="25" width="164" height="122" rx="39" fill="var(--bubble)"/>
 <rect x="542" y="17" width="42" height="138" rx="15" fill="var(--bubble)"/>
 <path d="M464 64h32m-32 43h32" stroke="var(--ink)" stroke-width="14" stroke-linecap="round"/>
 <path d="M584 55H630M584 116H630" stroke="var(--gold)" stroke-width="25" stroke-linecap="round"/>`);
const socket=svg('socket','186 95',`
 <path d="M35 67C115 67 144 80 144 5" stroke="var(--bubble)" stroke-width="10" fill="none"/>
 <rect x="5" y="48" width="46" height="38" rx="12" fill="var(--bubble)"/>
 <rect x="0" y="46" width="12" height="42" rx="5" fill="var(--bubble)"/>
 <path d="M23 67h10" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/>`);
const service=svg('service','100 100',`
 <circle cx="50" cy="50" r="47" fill="var(--tint)"/>
 <g transform="rotate(34 50 50)"><path fill="var(--bubble)" d="M48 87C40 86 48 61 45 53C22 45 36 12 50 12S78 45 55 53C52 61 61 89 48 87"/>
 <path d="M42 33q1-7 7-11" fill="none" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/></g>`);
const envelope=svg('envelope','350 244',`
 <rect x="6" y="11" width="338" height="226" rx="28" fill="var(--gold)" stroke="var(--edge)" stroke-width="8"/>
 <path d="M16 215L166 112Q175 106 184 112L334 215Q330 233 306 233H43Q20 233 16 215" fill="var(--shine)" opacity=".65"/>
 <path d="M12 43Q12 14 38 14H311Q338 14 338 43L193 146Q175 159 157 146Z" fill="var(--shine)"/>
 <path d="M12 43L157 146Q175 159 193 146L338 43" fill="none" stroke="var(--edge)" stroke-width="7"/>
 <circle cx="175" cy="142" r="44" fill="var(--heart)"/>
 <g fill="white" transform="translate(175 141)"><ellipse rx="19" ry="13" cy="11"/><circle r="6.5" cx="-22" cy="-3"/><circle r="7" cx="-8" cy="-16"/><circle r="7" cx="9" cy="-16"/><circle r="6.5" cx="22" cy="-3"/></g>`);
const computer=svg('computer','132 100',`
 <rect x="11" y="3" width="110" height="81" rx="12" fill="var(--frame)"/>
 <rect x="17" y="9" width="98" height="66" rx="7" fill="var(--tint)"/>
 <path fill="var(--frame)" d="M1 84h130q-2 13-16 13H17Q4 97 1 84"/>
 <path d="M45 26h16l6 7h19v26H45Z" fill="var(--bubble)" stroke="var(--bubble)" stroke-width="5" stroke-linejoin="round"/>
 <path d="M46 39H85" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/>`);
const trail=svg('trail','326 96','<path d="M6 85Q160-67 319 78m-19 0h19l-1-19" stroke="var(--bubble)" opacity=".55" fill="none" stroke-width="4" stroke-linecap="round" stroke-dasharray="4 11"/>');
const badge=svg('badge','40 40','<path d="M20 3Q26 8 35 9V21Q34 31 20 38Q6 31 5 21V9Q14 8 20 3" fill="currentColor"/><path d="M13 20l5 5 9-10" fill="none" stroke="var(--paper)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>');
const mic=svg('mic','104 104',`
 <circle cx="52" cy="52" r="50" fill="var(--tint)"/>
 <rect x="39" y="20" width="26" height="45" rx="13" fill="var(--bubble)"/>
 <path d="M29 50a23 23 0 0 0 46 0M52 73v10m-12 0h24" stroke="var(--bubble)" stroke-width="5" stroke-linecap="round" fill="none"/>
 <path d="M46 33h6m-6 8h6" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/>`);
const scenes={
 hello:()=>seated()+'<div class="bubble dots"><i></i><i></i><i></i></div><div class="bubble hello"><span></span></div><div class="bubble love">'+heart+'</div>'+rays,
 link:()=>lying(cable)+socket+service+'<div class="bubble status"><i>'+check+'<b>?</b></i><span></span></div>'+rays,
 records:()=>trail+computer+'<div class="handset saved">'+check+'</div>'+lying(envelope)+rays,
 join:()=>'<div class="peek">'+seated()+'</div><div class="handset doorway"><div class="avatar">'+person+'<i>+</i></div><i></i><i></i><b></b></div>'+chat+rays,
 like:()=>seated('<div class="catch">'+heart+'</div>')+'<div class="tiny">'+heart+heart+'</div>'+chat+rays,
 gift:()=>lying(spoon)+chat+rays,
 manager:()=>`<div class="panel"><div class="notch"></div>${['listeners','munchkin','manager'].map((k,i)=>
  '<div class="step row'+i+'"><i class="wash"></i><b>'+(i+1)+'</b>'+[person,heart,badge][i]+tag(k)+'<i class="tick">'+check+'</i></div>').join('')}</div>`+seated('',false)+'<div class="pointer">'+sprite('wave')+'</div>',
 start:()=>`<div class="handset studio">${mic}<div class="live"><i></i>${tag('live')}</div>
  <div class="onAir">${seated()}</div>
  <div class="broadcast">${tag('button')}</div><div class="signal">${waveBars}</div></div>
  <div class="bubble greet"><span></span></div><div class="bubble cheer">${heart}</div>${rays}`
};
async function mount(host,options={}){
 if(!host||host.nodeType!==1)throw new TypeError('그림 자리를 지정해 주세요.');
 instances.get(host)?.dispose();
 const doc=host.ownerDocument,win=doc.defaultView,holder=doc.createElement('div');
 holder.style.cssText='display:block;position:relative;width:100%;height:100%;aspect-ratio:24/13;overflow:hidden;isolation:isolate;pointer-events:none';
 const root=holder.attachShadow({mode:'open'}),sheet=doc.createElement('link'),stage=doc.createElement('div');
 sheet.rel='stylesheet';sheet.href=new URL('player.css',base).href;
 const loaded=new Promise((resolve,reject)=>{sheet.onload=resolve;sheet.onerror=()=>reject(Error('먼치킨 그림 스타일을 불러올 수 없어요.'))});
 stage.className='stage';stage.setAttribute('aria-hidden','true');
 root.append(sheet,stage);host.append(holder);
 const media=win.matchMedia('(prefers-reduced-motion: reduce)');
 const data={theme:'iris',reducedMotion:'auto',viewer:'하늬',...options};
 const find=s=>stage.querySelector(s);
 let scene='hello',still=false,stopped=false,dead=false;
 const active=new Set();
 const paused=()=>stopped||doc.hidden;
 function play(sel,frames,duration,delay=0,iterations=1){
  if(still||dead)return;
  const el=find(sel);
  const a=el.animate(frames,{duration,delay,iterations,fill:iterations===Infinity?'none':'backwards'});
  active.add(a);a.onfinish=a.oncancel=()=>active.delete(a);
  if(paused())a.pause();
 }
 function reset(sel){
  const el=sel&&find(sel);
  for(const a of active)if(!sel||a.effect.target===el){active.delete(a);a.cancel()}
 }
 // 각 부위는 1024 그림 좌표, 말풍선은 480 화면 좌표로 움직여요.
 function move(sel,ms,frames,delay=0,repeat=1){
  play(sel,frames.map(([offset,x=0,y=0,r=0,opacity=1,easing='ease-in-out'])=>({
   offset,transform:'translate('+x+'px,'+y+'px) rotate('+r+'deg)',opacity,easing
  })),ms,delay,repeat)
 }
 function pop(sel,delay){
  move(sel,340,[[0,0,14,-4,0,'ease-out'],[.48,0,-5,2],[.75,0,2,-1],[1]],delay)
 }
 function reveal(sel,ms,frames,repeat=1){
  play(sel,frames.map(([offset,opacity])=>({offset,opacity})),ms,0,repeat)
 }
 function relax(sit){
  move('.breath',3700,[[0],[.47,0,-6],[1]],1310,Infinity);
  for(const sel of sit?['.open','.shut']:['.blinkL','.blinkR']){
   const v=sel==='.open'?1:0;
   play(sel,[[0,v],[.51,v],[.523,1-v],[.541,1-v],[.56,v],[1,v]].map(([offset,opacity])=>({offset,opacity})),4300,1310,Infinity);
  }
 }
 function linkMotion(){
  const state=stage.dataset.state;
  if(state==='done'){
   move('.lead',525,[[0,-105],[.24,-111],[.53,0],[1]]);
   move('.socket',525,[[0,34],[.24,36],[.53,0],[1]]);
   move('.pawR',625,[[0,-20],[.22,-29,8],[.46,12,-9],[.67,1,4],[1]]);
   move('.head',780,[[0],[.2,0,9,-2],[.47,0,-18,3],[.76,0,5,-1],[1]]);
   reveal('.blinkL',815,[[0,0],[.34,0],[.41,1],[.82,1],[1,0]]);
   reveal('.blinkR',815,[[0,0],[.34,0],[.41,1],[.82,1],[1,0]]);
   pop('.rays',275);pop('.status',316);
  }else if(state==='retry'){
   move('.head',945,[[0],[.2,0,3,-2],[.5,6,-8,8],[.78,4,2,4],[1,4,0,5]]);
   move('.pawR',730,[[0,7],[.23,15,-3],[.56,-15,6],[1]]);
   move('.lead',730,[[0,94],[.28,100],[.62,-16],[1]]);
   reveal('.oh',850,[[0,0],[.18,1],[.84,1],[1,0]]);
   pop('.status',284);
  }else{
   for(const s of ['.lead','.pawR'])move(s,1170,[[0,73,-9,3],[.2,79,-4,4],[.45,19,4,-2],[.58,35,-2,1],[.82,-8,3,-1],[1]]);
   move('.head',1150,[[0,0,0,4],[.26,0,3,3],[.55,0,8,-2],[.85,0,-5,2],[1]]);
   pop('.status',110);
  }
 }
 function transfer(){
  move('.computer',530,[[0,0,8],[.18,0,11],[.43,0,-6],[.72,0,2],[1]]);
  move('.envelope',1190,[[0,-578,-31,-15,0],[.14,-578,-31,-15,0,'ease-out'],[.3,-501,-310,-9],[.47,30,-530,6],[.65,584,-229,10],[.72,605,-220,8],[.88,-24,16,-5],[1]]);
  move('.saved',535,[[0],[.3,0,8,4],[.62,0,-4,-2],[1]],720);
  pop('.saved .check',810);
  move('.head',1240,[[0,-3,0,-3],[.45,1,-10,2],[.64,2,-4,4],[.86,0,10,-2],[1]]);
  for(const [sel,d] of [['.pawL',-1],['.pawR',1]])
   move(sel,1300,[[0],[.51],[.72,d*31,-34,d*13],[.85,-d*17,8,-d*8],[1]]);
  pop('.rays',1060);
 }
 function welcome(){
  move('.peek',790,[[0,-70,16,-5,0],[.14,-70,16,-5,0,'ease-out'],[.49,9,-5,2],[.72,-3,2,-1],[1]]);
  move('.head',957,[[0,0,6,4],[.46,-3,-8,-4],[.77,1,4,1],[1]]);
  move('.wave',1090,[[0,-86,85,-34],[.34,-86,85,-34],[.59,23,-12,14],[.77,-26,0,-9],[1]]);
  pop('.avatar',42);pop('.incoming',350);pop('.rays',530);pop('.reply',869);
 }
 function catchHeart(){
  pop('.incoming',81);
  move('.catch',1020,[[0,80,319,25,0],[.13,96,331,28,0,'ease-out'],[.36,-8,-135,12],[.44,-16,-151,5,'ease-in'],[.63,-12,27,-7],[.77,4,-13,4],[.91,0,4],[1]]);
  move('.wave',1010,[[0,-82,100,-34],[.23,-94,122,-37],[.48,13,-47,10],[.64,-5,23,-7],[.78,4,-12,6],[1]]);
  move('.head',1090,[[0,0,10,-2],[.25,0,11,-3],[.42,0,-14,4],[.62,0,7,-2],[.81,0,-4,1],[1]]);
  pop('.tiny',626);pop('.rays',655);pop('.reply',924);
 }
 function point(){
  const cycle=5400;
  // 손목을 중심으로 앞발을 내려 세 행을 짚고, 다시 첫 줄로 돌아가요.
  const poses=[[124,-118,9],[62,-28,46],[56,56,80]];
  const arm=[[0,-56,38,-15]],head=[[0]],tail=[[0]];
  poses.forEach(([x,y,r],i)=>{
   const t=i*.28,cls='.row'+i;
   arm.push([t+.075,x-17,y-4,r-6],[t+.11,x+9,y+1,r+3],[t+.153,x,y,r],[t+.25,x,y,r]);
   head.push([t+.08,0,-6,3-i*2],[t+.134,2,6,-1-i],[t+.21,0,0,2-i*2]);
   tail.push([t+.09,0,-6,3],[t+.22,0,4,-2]);
   reveal(cls+' .wash',cycle,[[0,0],[t+.09,0],[t+.116,1],[t+.246,1],[t+.285,0],[1,0]],Infinity);
   move(cls+' .tick',cycle,[[0,0,0,0,0],[t+.11,0,7,0,0],[t+.15,0,-3],[t+.185],[.92],[.975,0,0,0,0],[1,0,0,0,0]],0,Infinity);
  });
  move('.wave',cycle,[...arm,[.92,-56,38,-15],[1,-56,38,-15]],0,Infinity);
  move('.head',cycle,[...head,[1]],0,Infinity);
  move('.plume',cycle,[...tail,[1]],0,Infinity);
  move('.earR',cycle,[[0],[.08,0,0,8],[.14],[.63],[.68,0,0,8],[.74],[1]],0,Infinity);
 }
 function goLive(){
  const cycle=6800;
  const loop=(s,f)=>move(s,cycle,f,0,Infinity);
  loop('.mic',[[0],[.078],[.124,0,-7,0,0],[.941,0,8,0,0],[1]]);
  loop('.broadcast',[[0],[.073],[.091,0,4],[.129,0,-8,0,0],[.938,0,6,0,0],[1]]);
  loop('.live',[[0,0,4,0,0],[.09,0,4,0,0],[.124,0,-2],[.15],[.92],[.961,0,4,0,0],[1,0,4,0,0]]);
  loop('.signal',[[0,0,8,0,0],[.126,0,8,0,0],[.166],[.92],[.956,0,8,0,0],[1,0,8,0,0]]);
  loop('.onAir',[[0,0,29,0,0],[.124,0,29,0,0,'ease-out'],[.178,0,-5],[.205,0,2],[.217],[.9],[.945,0,29,0,0],[1,0,29,0,0]]);
  loop('.head',[[0,0,6,3],[.157,0,6,3],[.192,0,-9,-4],[.23],[.68],[.74,0,4,-3],[.81],[1,0,6,3]]);
  loop('.wave',[[0,-90,95,-30],[.164,-90,95,-30],[.207,16,-8,13],[.248,-46,-3,-15],[.288,21,-4,11],[.33],[.69],[.739,-32,-4,-12],[.78,17,-5,10],[.824],[.94,-90,95,-30],[1,-90,95,-30]]);
  loop('.earL',[[0],[.145],[.179,0,0,-10],[.21],[.718],[.752,0,0,-9],[.8],[1]]);
  loop('.plume',[[0],[.13,0,7,-4],[.215,0,-3,3],[.33],[.695],[.77,0,-6,4],[.83],[1]]);
  for(const [s,t] of [['.greet',.19],['.cheer',.27],['.rays',.208]])
   loop(s,[[0,0,0,0,0],[t,0,10,-6,0],[t+.03,0,-4,2],[t+.06],[.89],[.93,0,-5,0,0],[1,0,0,0,0]]);
 }
 function enter(){
  if(still)return;
  const sit=!!find('.seated');
  relax(sit);
  if(scene==='manager'){point();return}
  if(scene==='start'){goLive();return}
  move(sit?'.earL':'.perkL',514,[[0],[.32,0,0,-11],[.65,0,0,4],[1]],sit?154:343);
  move(sit?'.earR':'.perkR',493,[[0],[.39,0,0,10],[.7,0,0,-3],[1]],sit?195:389);
  if(scene!=='hello'&&scene!=='gift'){
   move(sit?'.plume':'.curl',1130,[[0,0,7,-3],[.22,0,10,-4],[.49,0,-5,4],[.74,0,3,-2],[1]]);
   ({link:linkMotion,records:transfer,join:welcome,like:catchHeart})[scene]();
   return;
  }
  if(scene==='hello'){
   move('.head',925,[[0,1,26,-4],[.15,0,33,-5],[.36,0,-12,3],[.57,0,4,-1],[.8,0,-3,1],[1]]);
   move('.wave',1210,[[0,-102,111,-35],[.17,-103,124,-38],[.35,31,-15,14],[.5,-52,-4,-15],[.64,19,-12,10],[.78,-32,0,-10],[.91,8,-3,4],[1]]);
   move('.plume',1120,[[0,-12,14,-4],[.18,-15,23,-6],[.46,7,-11,4],[.72,-7,2,-3],[1]]);
   play('.open',[{opacity:0},{opacity:1}],65,196);
   play('.shut',[{opacity:1},{opacity:0}],65,182);
   pop('.dots',295);pop('.hello',529);pop('.love',875);
  }else{
   move('.head',1110,[[0,0,8,-2],[.2,0,9,-3],[.36,-4,-20,3],[.51,5,11,-2],[.7,-3,-9,1],[.88,2,4,-1],[1]]);
   move('.curl',1210,[[0,0,11,2],[.25,0,16,3],[.49,-10,-8,-6],[.71,6,4,3],[1]]);
   move('.spoon',925,[[0,266,-326,-38,0],[.12,262,-317,-36,1,'ease-in'],[.34,232,-126,-24,1,'cubic-bezier(.28,.35,.49,1)'],[.5,0,-12,0],[.6,0,18,4],[.75,0,-16,-4],[.89,0,5,1],[1]]);
   for(const [sel,d] of [['.pawL',-1],['.pawR',1]]){
    move(sel,925,[[0,d*6,8,d*4],[.25,d*10,12,d*6],[.46,-d*8,-22,-d*6],[.6,0,18,d*3],[.75,0,-16,-d*3],[.89,0,5],[1]]);
   }
   play('.oh',[{opacity:0},{offset:.06,opacity:1},{offset:.89,opacity:1},{opacity:0}],560,164);
   pop('.incoming',266);pop('.reply',919);
  }
  pop('.rays',scene==='hello'?469:535);
 }
 function theme(){
  stage.dataset.theme=['space','black','dark','space-black'].includes(data.theme)?'space':['milk','white','milk-white'].includes(data.theme)?'milk':'iris';
  still=data.reducedMotion==null||data.reducedMotion==='auto'?media.matches:!!data.reducedMotion;
 }
 const events={join:'님이 들어왔어요',like:'님이 좋아요를 눌렀어요',gift:'님이 후원했어요'};
 const defaults={live:'방송 중',button:'방송 시작',listeners:'청취자 목록',munchkin:'먼치킨',manager:'매니저',
  waiting:'연결을 기다려요',done:'연결됐어요!',retry:'다시 해 볼까요?'};
 function update(){
  const w=data.labels||{};
  if(scene==='hello'||scene==='start'){
   find(scene==='hello'?'.hello span':'.greet span').textContent=data.hello??w.hello??'안녕하세요!';
  }
  if(scene==='link'){
   const state=['done','retry'].includes(data.state)?data.state:'waiting';
   stage.dataset.state=state;
   find('.status span').textContent=w[state]??defaults[state];
  }else delete stage.dataset.state;
  if(scene==='manager'||scene==='start'){
   for(const el of stage.querySelectorAll('[data-word]')){
    const k=el.dataset.word;
    el.textContent=w[k]??defaults[k];
   }
  }
  if(scene in events){
   const viewer=data.viewer??'하늬';
   find('.incoming bdi').textContent=viewer;
   find('.incoming span').textContent=data.eventText??events[scene];
   const reply=find('.reply span');
   const fallback={join:viewer+'님 어서 와요',like:'좋아요 고마워요!',gift:'후원 고마워요!'};
   reply.textContent=data.text||data.defaultText||w[scene]||fallback[scene];
   reply.classList.toggle('compact',reply.textContent.split(/\r?\n/).some(s=>s.length>10));
  }
 }
 function show(key){
  if(dead)return;
  if(!Object.prototype.hasOwnProperty.call(scenes,key))throw new RangeError('처음 안내 장면 이름을 확인해 주세요.');
  reset();scene=key;theme();stage.dataset.scene=key;
  stage.innerHTML=scenes[key]();
  for(const im of stage.querySelectorAll('img'))im.src=new URL('/bot/munchkin/guide/munchkin-guide/art/'+im.className+'.webp',base).href;
  update();enter();
 }
 function set(patch={}){
  if(dead)return;
  const prev=still,oldState=stage.dataset.state;
  Object.assign(data,patch);theme();
  if(prev!==still){show(scene);return}
  update();
  if(still)return;
  if(scene==='link'&&stage.dataset.state!==oldState){
   reset();enter();reset('.status');move('.status',176,[[0],[.48,0,-3],[1]]);return;
  }
  const chatting=scene in events;
  if(!chatting&&scene!=='hello')return;
  if(!(chatting?['viewer','eventText','text','defaultText','labels']:['hello','labels']).some(k=>k in patch))return;
  const bubble=chatting?'.reply':'.hello';
  if(chatting)reset('.incoming');
  reset(bubble);reset('.react');
  move(bubble,210,[[0],[.4,0,-4],[1]]);
  move('.react',247,[[0],[.39,0,-16,scene==='gift'?-3:7],[1]]);
 }
 function resize(){
  stage.style.transform='translate(-50%,-50%) scale('+Math.min(holder.clientWidth/480,holder.clientHeight/260)+')';
 }
 const observer=new win.ResizeObserver(resize);
 function visibility(){for(const a of active)paused()?a.pause():a.play()}
 function preference(){if(data.reducedMotion==='auto'||data.reducedMotion==null)show(scene)}
 const api={show,set,pause(){stopped=true;visibility()},resume(){stopped=false;visibility()},dispose(){
  if(dead)return;
  dead=true;reset();observer.disconnect();doc.removeEventListener('visibilitychange',visibility);
  media.removeEventListener('change',preference);holder.remove();
  if(instances.get(host)===api)instances.delete(host);
 }};
 instances.set(host,api);
 try{await loaded}catch(e){api.dispose();throw e}
 if(dead)return api;
 doc.addEventListener('visibilitychange',visibility);media.addEventListener('change',preference);
 observer.observe(holder);resize();show('hello');return api;
}
window.MunchkinGuide=Object.freeze({mount});
})();

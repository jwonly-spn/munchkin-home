// 캐치마인드: 그림판이 주인공이에요. 그리고 → 정답 쓰고 → 시작. 옆 휴대폰에 청취자가 볼 모습이 그대로 보여요.
// 휴대폰 스푼은 방송 배경을 세로(9:16)로 꽉 채워서 네모 그림은 양옆이 잘려요. 그래서 세로 그림으로 만들어 보내요.
import {pane,button,stepper,word,paint,wire,esc,ico,num} from './kit.js';
import {api} from '../../api.js';
import {createCatchBoard} from '../../../catch-board.js';
import {rewardChoices} from '../../../season-kind.js';

const FONT="JunSans,'Malgun Gothic',sans-serif",SUN='#ffd33d',INK='#201c10',W=1080,H=1920;
const GIFTS=[['none','없음'],['lotto','복권'],['roulette','룰렛'],['points','포인트'],['nyang','냥'],['custom','직접 쓰기']];
const letters=t=>[...String(t||'').trim()];
const clock=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const copyOf=c=>{const n=document.createElement('canvas');n.width=c.width;n.height=c.height;n.getContext('2d').drawImage(c,0,0);return n;};

// 다른 화면에 다녀와도 그리던 그림과 보낸 그림이 남아 있어요(앱을 끄면 사라져요).
let kept=null,sent=null;
export const remember=(at,canvas,answer)=>{sent={at,canvas,answer};};

// 청취자가 보는 세로 그림. 아래쪽은 채팅이 덮는 자리라 비워 둬요.
export function poster(g,{art,answer='',hint=''}){
 g.fillStyle=SUN;g.fillRect(0,0,W,H);
 g.fillStyle='#ffffff4d';for(let y=30;y<H;y+=60)for(let x=(y/60&1)?60:30;x<W;x+=60){g.beginPath();g.arc(x,y,7,0,7);g.fill();}
 const type=(text,y,px,color=INK,max=960)=>{let n=px;do{g.font=`800 ${n}px ${FONT}`;n-=2;}while(g.measureText(text).width>max&&n>24);g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(text,W/2,y);};
 type('무슨 그림일까요?',208,96);
 const L=letters(answer),gap=14,s=Math.min(92,(960+gap)/Math.max(1,L.length)-gap);let x=(W-L.length*(s+gap)+gap)/2;
 for(const c of L){if(c!==' '){g.fillStyle='#fff';g.strokeStyle=INK;g.lineWidth=6;g.beginPath();g.roundRect(x,330-s/2,s,s,s*.2);g.fill();g.stroke();}x+=s+gap;}
 g.fillStyle=INK;g.beginPath();g.roundRect(52,420,976,976,56);g.fill();
 g.save();g.beginPath();g.roundRect(64,432,952,952,46);g.clip();g.fillStyle='#fff';g.fillRect(64,432,952,952);if(art)g.drawImage(art,64,432,952,952);g.restore();
 if(hint){g.font=`800 60px ${FONT}`;const w=Math.min(976,g.measureText('힌트  '+hint).width+90);g.fillStyle=INK;g.beginPath();g.roundRect((W-w)/2,1430,w,112,56);g.fill();type('힌트  '+hint,1488,60,'#fff',890);}
 else type('채팅에 정답을 써요',1488,60);
}

export function mount(box,kit){
 let gone=false,blank=true,answer=kept?.answer||'',hint=kept?.hint||'',gift='none',count=1,custom='',busy=false,passed=0,last=null,left=0,leftAt=0,leftKey='',shown='',frame=0,giftOpen=false;
 box.innerHTML=`<div class="desk"><section class="easel stgPane"></section><div class="side"><section class="stgPane look"><h2>청취자 화면</h2><div class="phone"><canvas width="${W/2}" height="${H/2}" aria-label="청취자에게 보이는 모습"></canvas><div class="talk" aria-hidden="true"><i></i><i></i><i></i></div></div></section><div class="ask"></div></div></div><div class="show"><section class="scene"></section><div class="side now"></div></div><input type="file" accept="image/png,image/jpeg,image/webp" hidden>`;
 const $=s=>box.querySelector(s),file=$('input[type=file]'),phone=$('.phone canvas');
 const board=createCatchBoard({onChange:()=>{check();look();}});
 $('.easel').append(board.el);
 board.el.querySelector('.catch-board').insertAdjacentHTML('beforeend',`<div class="start" aria-hidden="true">${ico('Pencil')}<b>여기에 그려요</b></div>`);
 board.el.querySelector('.catch-options').insertAdjacentHTML('beforeend',button('그림 불러오기',{run:'load',icon:'Images'}));
 const ctx=board.canvas.getContext('2d');
 const check=()=>{const d=new Uint32Array(ctx.getImageData(0,0,board.canvas.width,board.canvas.height).data.buffer);blank=d.every(v=>v===0xffffffff);board.el.dataset.blank=blank;};
 function look(){if(frame||gone)return;frame=requestAnimationFrame(()=>{frame=0;const g=phone.getContext('2d');g.setTransform(.5,0,0,.5,0,0);poster(g,{art:board.canvas,answer,hint});});}
 if(kept?.canvas)ctx.drawImage(kept.canvas,0,0);
 check();look();void document.fonts?.load?.(`800 40px ${FONT}`,'무슨 그림일까요').then(()=>{look();},()=>{});
 board.canvas.addEventListener('pointermove',e=>{if(e.buttons)look();});
 board.canvas.addEventListener('pointerup',look);
 // 마우스 없이도 그릴 수 있어요: 방향키로 움직이고 스페이스로 시작·끝
 const c=board.canvas;let kx=.5,ky=.5,pen=false;c.tabIndex=0;c.setAttribute('aria-label','그림판 · 방향키로 이동, 스페이스로 그리기 시작과 끝');
 const poke=type=>{const r=c.getBoundingClientRect();c.dispatchEvent(new PointerEvent(type,{pointerId:999,pointerType:'pen',clientX:r.left+r.width*kx,clientY:r.top+r.height*ky}));look();};
 c.onblur=()=>{if(pen)poke('pointerup');pen=false;};
 c.onkeydown=e=>{
  if(e.code==='Space'){if(!e.repeat){pen=!pen;poke(pen?'pointerdown':'pointerup');}}
  else if(e.key.startsWith('Arrow')){const k=e.shiftKey?.005:.025,lim=v=>Math.min(1,Math.max(0,v));kx=lim(kx+k*((e.key==='ArrowRight')-(e.key==='ArrowLeft')));ky=lim(ky+k*((e.key==='ArrowDown')-(e.key==='ArrowUp')));poke('pointermove');}
  else return;
  e.preventDefault();
 };
 const keys=e=>{if(box.dataset.view!=='draw'||document.querySelector('dialog[open]'))return;if(e.type==='keyup')board.keyup(e);else if(board.keydown(e))e.preventDefault();};
 window.addEventListener('keydown',keys);window.addEventListener('keyup',keys);

 const S=()=>kit.state||{},round=()=>S().round&&S().round.startedAt!==passed?S().round:null;
 const picture=()=>sent&&round()&&sent.at===round().startedAt?sent.canvas:null;
 const giftText=()=>gift==='none'?'없음':gift==='custom'?custom||'직접 쓰기':GIFTS.find(g=>g[0]===gift)[1]+(gift==='nyang'?'':' '+num(count)+(gift==='points'?'점':'장'));

 function paintAsk(force){
  const ready=S().prepared;
  paint($('.ask'),pane('',`${last?`<p class="last">${ico('Trophy')}<span><b>${esc(last.who?last.who+'님 정답':'지난 정답')}</b> ${esc(last.answer)}</span></p>`:''}
   ${ready?`<div class="ready"><h2>준비됐어요</h2><p>채팅에 이렇게 쓰면 시작해요</p>${word(S().command||'!캐치마인드')}</div>`:`<div class="words"><label class="stgField"><b>정답</b><input data-set="answer" maxlength="30" autocomplete="off" placeholder="눈사람" value="${esc(answer)}"></label>
   <label class="stgField"><b>힌트</b><input data-set="hint" maxlength="40" autocomplete="off" placeholder="없어도 돼요" value="${esc(hint)}"></label></div>
   <details class="gift"${giftOpen?' open':''}><summary><b>맞힌 사람 선물</b><span>${esc(giftText())}</span>${ico('ChevronDown')}</summary><div class="kinds" role="group" aria-label="선물">${rewardChoices(GIFTS,gift==='nyang').map(([k,t])=>`<button type="button" data-do="gift:${k}" aria-pressed="${k===gift}">${t}</button>`).join('')}</div>${gift==='custom'?`<label class="stgField"><b>선물 이름</b><input data-set="custom" maxlength="40" value="${esc(custom)}" placeholder="신청곡 하나"></label>`:['none','nyang'].includes(gift)?'':stepper('',gift==='points'?'몇 점':'몇 장',count,{run:'count',min:1,max:gift==='points'?100000:1000})}</details>`}
   ${button('시작하기',{run:'start',icon:'Play',kind:'primary big',disabled:!kit.live||busy})}
   ${!kit.live?'<p class="off">방송을 켜면 시작할 수 있어요</p>':ready?button('준비 취소',{run:'stop',kind:'plain'}):button('준비만 하고 나중에 시작',{run:'prepare',kind:'plain',disabled:busy})}${S().error?`<p role="alert">${esc(S().error)}</p>`:''}`),force);
 }

 function paintScene(r){
  const done=r.status==='done',L=done?letters(r.answer):Array(r.answerLength||0).fill(''),art=picture(),key=[r.startedAt,done,!!art].join('|');
  if(shown===key)return;shown=key;
  $('.scene').dataset.done=done;
  $('.scene').innerHTML=`<h2>${done?'정답!':'무슨 그림일까요?'}</h2><div class="cells">${L.map((c,i)=>c===' '?'<s></s>':`<i style="--i:${i}">${esc(c)}</i>`).join('')}</div><div class="paper">${art?'':'<b class="what">?</b>'}</div>${r.hint&&!done?`<p class="tip"><b>힌트</b> ${esc(r.hint)}</p>`:''}`;
  if(art)$('.paper').append(copyOf(art));
 }
 function paintNow(r){
  const done=r.status==='done',chat=S().chat;
  const secret=r.answer||(picture()?sent.answer:''),flat=t=>String(t).replace(/\s/g,''),right=t=>!!secret&&flat(t)===flat(secret);
  paint($('.now'),(done
   ?pane('',`<div class="win"><span>${ico(r.winner?'Crown':'Lightbulb')}</span><h2>${r.winner?esc(r.winner.nickname)+'님이<br>맞혔어요!':'정답을 공개했어요'}</h2>${r.winner&&r.rewardLabel&&r.reward?.kind!=='none'?`<p>선물 ${esc(r.rewardLabel)}</p>`:''}</div>${button('다음 문제 그리기',{run:'next',icon:'Pencil',kind:'primary big'})}<p class="off">방송 배경은 곧 원래대로 돌아가요</p>`)
   :pane('',`<div class="time"><b data-clock>${clock(time())}</b><span><i data-bar></i></span></div>${secret?`<div class="secret"><small>정답 (나만 보여요)</small><b>${esc(secret)}</b></div>`:''}<div class="duo">${button('정답 공개',{run:'reveal',icon:'Lightbulb'})}${button('끝내기',{run:'stop',icon:'Square'})}</div>${S().error?`<p role="alert">${esc(S().error)}</p>`:''}`))
   +(chat?pane('채팅',`<ul class="chat">${chat.map(m=>`<li class="${right(m.text)?'yes':''}"><b>${esc(m.name)}</b><span>${esc(m.text)}</span>${right(m.text)?ico('CircleCheck'):''}</li>`).join('')}</ul><form class="write"><input name="say" maxlength="200" autocomplete="off" aria-label="채팅 쓰기" placeholder="채팅 쓰기"><button class="soft icon" aria-label="보내기">${ico('SendHorizontal')}</button></form>`,'','fill'):''));
  const talk=$('.chat');if(talk&&talk.dataset.n!==String(chat.length)){talk.dataset.n=chat.length;talk.scrollTop=talk.scrollHeight;}
  tick();
 }
 const time=()=>Math.max(0,Math.round(left-(performance.now()-leftAt)/1000));
 function tick(){const n=$('[data-clock]');if(!n)return;const t=time();n.textContent=clock(t);n.closest('.time').classList.toggle('soon',t<=30);$('[data-bar]').style.width=Math.min(100,t/6)+'%';}
 const timer=setInterval(tick,500);

 function update(force=false){
  if(gone)return;
  const r=round(),view=r?r.status==='done'?'done':'live':'draw';
  if(r?.status==='done')last={who:r.winner?.nickname||'',answer:r.answer};
  if(r&&leftKey!==r.startedAt+':'+r.secondsLeft){leftKey=r.startedAt+':'+r.secondsLeft;left=r.secondsLeft||0;leftAt=performance.now();}
  if(box.dataset.view!==view){
   if(box.dataset.view==='done')wipe();
   box.dataset.view=view;force=true;
  }
  if(r){paintScene(r);paintNow(r);}else{shown='';paintAsk(force);look();}
 }
 function wipe(){board.clearAll();answer=hint='';kept=null;check();}
 async function act(action,more={}){
  busy=true;paintAsk();
  try{const r=await kit.call('play-catch',{action,liveId:kit.bot.liveId,...more});if(gone)return r;if(r?.round&&(action==='start'))remember(r.round.startedAt,copyOf(board.canvas),answer.trim());await kit.refresh();return r;}
  finally{busy=false;update(true);}
 }
 function question(){
  if(blank){kit.notify('그림을 먼저 그려 주세요.');c.focus();return null;}
  if(!answer.trim()){kit.notify('정답을 써 주세요.');$('[data-set=answer]').focus();return null;}
  const out=document.createElement('canvas');out.width=W;out.height=H;poster(out.getContext('2d'),{art:board.canvas,answer,hint:hint.trim()});
  return {answer:answer.trim(),hint:hint.trim(),image:out.toDataURL('image/jpeg',.92).split(',')[1],...(gift==='none'?{}:{reward:{kind:gift,amount:count,text:custom}})};
 }
 wire(box,kit,{
  load(){file.value='';file.click();},
  gift(k){gift=k;giftOpen=true;paintAsk(true);},
  async start(){const q=S().prepared?{}:question();if(q)await act('start',q);},
  async prepare(){const q=question();if(q)await act('prepare',q);},
  async reveal(){await act('reveal');},
  async stop(){await act('stop');},
  next(){passed=S().round?.startedAt||0;update(true);c.focus({preventScroll:true});}
 });
 box.addEventListener('input',e=>{
  const k=e.target.dataset.set,v=e.target.value;
  if(k==='answer')answer=v;else if(k==='hint')hint=v;else if(k==='custom')custom=v;else if(k==='count')count=Math.max(1,Number(v)||1);else return;
  look();
 });
 box.addEventListener('toggle',e=>{if(e.target.matches('.gift'))giftOpen=e.target.open;},true);
 box.addEventListener('submit',e=>{if(!e.target.matches('.write'))return;e.preventDefault();const i=e.target.say,text=i.value.trim();if(text)void api('/api/chat/send',{epoch:S().epoch,liveId:kit.bot.liveId,message:text,clientId:crypto.randomUUID()}).then(r=>{if(r.sent!==true)throw Error(r.error||'보내지 못했어요.');i.value='';},err=>kit.problem(err.message));});
 file.addEventListener('change',()=>void(async()=>{
  const f=file.files?.[0];if(!f)return;
  const img=await createImageBitmap(f),n=board.canvas.width,k=Math.min(n/img.width,n/img.height),w=img.width*k,h=img.height*k;if(gone)return;
  board.clearAll();ctx.drawImage(img,(n-w)/2,(n-h)/2,w,h);check();look();
 })().catch(()=>kit.notify('그림을 열지 못했어요.')));
 return {update,dispose(){gone=true;clearInterval(timer);cancelAnimationFrame(frame);board.cancel();kept={canvas:copyOf(board.canvas),answer,hint};window.removeEventListener('keydown',keys);window.removeEventListener('keyup',keys);}};
}

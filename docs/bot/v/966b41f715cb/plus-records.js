import {preview,badge} from './plan-ui.js';
export const recordNames={compare:'같은 시간 비교',replay:'채팅·선물 다시보기',presets:'방송 설정 묶음',vault:'기록 서버 보관'};
const date=ms=>new Date(ms).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
const el=(tag,text,cls='')=>{
 const n=document.createElement(tag);n.className=cls;n.textContent=text??'';return n;
};
function input(label,type='text'){
 const n=el('input');n.type=type;n.placeholder=label;n.ariaLabel=label;return n;
}
function button(label,fn,cls=''){
 const b=el('button',label,cls);b.type='button';b.onclick=fn;return b;
}
function style(){
 if(document.getElementById('plus-style'))return;
 const s=el('style',`
 .pr-bar,.pr-row{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
 .pr-bar{margin:0 0 16px}
 .pr-bar button,dialog.pr button{cursor:pointer;font:inherit;font-weight:650;min-height:39px;padding:8px 14px;border:1px solid var(--line,#dfe3ed);border-radius:11px;color:inherit;background:transparent;white-space:nowrap}
 .pr-bar button:hover,dialog.pr button:hover{background:#9674ff20}
 dialog.pr{--line:#e4e7ef;--mut:#616c80;--violet:#6545dc;color:#111827;background:#fff;border:1px solid var(--line);border-radius:20px;padding:24px;width:min(688px,94vw);max-height:calc(92vh / var(--page-zoom,1));overflow:auto;box-sizing:border-box;font:500 15px/1.5 Pre,Pretendard,"맑은 고딕",sans-serif;text-align:left;box-shadow:0 20px 80px #11172936}
 dialog.pr::backdrop{background:#13182b66;backdrop-filter:blur(3px)}
 :is(.dark,[data-theme=on],[data-theme=dark]) dialog.pr{--line:#404459;--mut:#b6bfd4;--violet:#bca9ff;background:#212331;color:#f4f6ff;color-scheme:dark}
 dialog.pr h2{color:inherit;margin:0 auto 0 0;font-weight:750;line-height:1.4;font-size:22px;letter-spacing:-.6px}
 dialog.pr .pr-body{display:grid;gap:16px;margin-top:18px;grid-template-columns:minmax(0,1fr)}
 dialog.pr p{font-size:14px;line-height:1.65;color:var(--mut);word-break:keep-all;margin:0}
 dialog.pr button.main{background:#6847e5;color:#fff;border-color:transparent}
 dialog.pr button:disabled{cursor:default;opacity:.55}
 dialog.pr :is(select,input,textarea){box-sizing:border-box;min-width:0;max-width:100%;padding:9px 12px;background:transparent;color:inherit;border:1px solid var(--field-line,var(--line));border-radius:10px;font:inherit;accent-color:#6c4be6}
 dialog.pr input[type=range]{width:100%;padding:0}
 .pr-row>input,.pr-row>select,.pr-row>strong{flex:1}
 .pr-grid{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;text-align:right}
 .pr-grid :is(th,td){padding:12px 7px;border-bottom:1px solid var(--line);white-space:nowrap;font-size:14px;color:inherit}
 .pr-grid :is(th,td):first-child{text-align:left;white-space:normal;overflow-wrap:anywhere}
 .pr-grid th{color:var(--mut);font-weight:600}
 .pr-grid tr:nth-child(2){background:#9373ff16;color:var(--violet);font-weight:750}
 .pr-grid small{display:block;color:var(--mut);font-weight:500}
 @media(max-height:700px){dialog.pr{padding:18px 22px}dialog.pr .pr-body{gap:12px;margin-top:13px}}
 .pr-log{background:#8890af0d;border:1px solid var(--line);border-radius:14px;overflow:auto;height:clamp(144px,calc(31vh / var(--page-zoom,1)),306px);padding:8px}
 dialog.pr .pr-log button{width:100%;display:grid;grid-template-columns:69px minmax(54px,16%) 1fr;white-space:normal;text-align:left;border:none;gap:10px;align-items:baseline;font-weight:500;padding:8px;overflow-wrap:anywhere}
 .pr-log time{color:var(--mut);font-size:13px;font-variant-numeric:tabular-nums}
 .pr-log b,.pr-log strong{color:var(--violet)}
 .pr-log .pr-hit{background:#9069fc1b}
 dialog.pr [role=status]:not(:empty){margin-top:14px;font-weight:650;color:var(--violet)}
 `);
 s.id='plus-style';document.head.append(s);
}
export function recordBar(options){
 style();
 const bar=el('div',null,'pr-bar');
 for(const [key,title] of Object.entries(recordNames)){
  if(options.live&&key==='presets')continue;
  const bot=document.body?.classList?.contains('bot-new');
  const b=button(title+(!bot&&options.plan?.plus===false?' · PLUS':''),()=>openRecord(key,{...options,...options.selection?.()}));
  if(bot)b.insertAdjacentHTML('beforeend',badge());
  bar.append(b);
 }
 return bar;
}
export function openRecord(key,{api,plan,busy,layout,moment,liveKey,toast}){
 if(plan?.plus===false){
  if(busy?.()||globalThis.junLiveBusy?.()){
   const message=recordNames[key]+' 기능은 PLUS부터 쓸 수 있어요. 방송을 마친 뒤 이용권을 확인해 주세요.';
   if(toast)toast(message);
   else{
    const hint=el('p',message,'pr-bar');hint.role='status';
    (document.querySelector('dialog[open]')||document.body).prepend(hint);
    setTimeout(()=>hint.remove(),5000);
   }
  }else preview(key);
  return;
 }
 style();
 const d=el('dialog',null,'pr'),head=el('div',null,'pr-row'),box=el('div',null,'pr-body'),status=el('p');
 const title=el('h2',recordNames[key]);title.id='pr-title';d.setAttribute('aria-labelledby',title.id);
 head.append(title,button('닫기',()=>d.close()));
 status.role='status';d.append(head,box,status);document.body.append(d);
 const call=(action,data)=>api('f/report/plus',{action,...data});
 const run=async fn=>{
  status.textContent='';
  try{await fn();}catch(err){status.textContent=err.message;}
 };
 const action=(name,fn,cls)=>button(name,async ev=>{
  const b=ev.currentTarget;b.disabled=true;await run(fn);b.disabled=false;
 },cls);
 const row=(...items)=>{const r=el('div',null,'pr-row');r.append(...items);return r;};
 const ctx={box,status,call,run,action,row,d,moment,liveKey};
 d.onclose=()=>{d.remove();layout?.();};
 const start=()=>run(async()=>{
  box.replaceChildren();
  const loading=el('p','불러오는 중이에요.');box.append(loading);
  try{await ({compare,replay,presets,vault})[key](ctx);}
  catch(err){box.replaceChildren(button('다시 시도',start));throw err;}
  finally{loading.remove();}
 });
 d.showModal();layout?.();void start();
 return d;
}
async function compare({box,call,row,action,d,liveKey}){
 let version=0;
 async function draw(minute){
  const id=++version;
  const {rows,n,max,live}=await call('compare',{minute,liveKey});
  if(id!==version||!d.open)return;
  if(!rows.length){box.replaceChildren(el('p',liveKey?'선택한 방송의 비교 기록이 없어요. 방송 요약에서 다른 방송을 골라 주세요.':'방송 기록이 쌓이면 같은 시간까지의 수치를 볼 수 있어요.'));return;}
  const range=input('방송 시작 후 지난 시간','range'),label=el('strong','시작 후 '+n+'분');
  range.min=0;range.max=max;range.value=n;
  range.oninput=()=>label.textContent='시작 후 '+range.value+'분';
  range.onchange=()=>draw(+range.value).catch(e=>label.textContent=e.message);
  const table=el('table',null,'pr-grid'),head=el('tr');
  for(const name of ['방송','청취자','채팅','좋아요','후원'])head.append(el('th',name));
  table.append(head);
  for(const [i,item] of rows.entries()){
   const tr=el('tr'),td=el('td',(i?'':live?'기준 · 방송 중 ':'기준 · ')+date(item.start));
   if(item.title)td.append(el('small',item.title));
   tr.append(td);
   item.counts.forEach((v,j)=>tr.append(el('td',v==null?'—':v.toLocaleString('ko-KR')+['명','개','개','스푼'][j])));
   table.append(tr);
  }
  const scroll=el('div');scroll.style.overflow='auto';scroll.append(table);
  box.replaceChildren(row(label,action(live?'지금까지 보기':'끝까지 보기',()=>draw(),'main')),range,scroll);
  if(rows.length===1)box.append(el('p','이 시간까지 이어진 지난 방송이 없어요. 막대를 앞쪽으로 옮겨 보세요.'));
  box.append(el('p','청취자는 해당 시점에 가장 가깝게 받은 인원이에요. 좋아요에는 유료 하트도 포함돼요. 예전 기록에서 10분 단위로만 남은 값이나 확인할 수 없는 수치는 —로 표시해요.'));
  if(rows.some(x=>x.partial))box.append(el('p','연결이 늦었거나 끊긴 방송은 기록한 동안만 집계했어요.'));
 }
 await draw();
}

const clock=ms=>[ms/3600000,ms/60000%60,ms/1000%60].map(x=>String(Math.floor(x)).padStart(2,'0')).join(':');
const message=x=>x.gift!=null?'선물 · '+x.gift.toLocaleString('ko-KR')+'스푼':x.message;
function capture(items,room,position){
 const canvas=el('canvas'),ctx=canvas.getContext('2d');
 const lines=[];
 ctx.font='24px "맑은 고딕"';
 for(const x of items){
  lines.push({text:clock(x.at-room.start)+'   '+x.name,heading:true});
  let line='';
  for(const c of message(x)){
   if(c==='\n'||ctx.measureText(line+c).width>880){lines.push({text:line});line='';}
   if(c!=='\n')line+=c;
  }
  lines.push({text:line});
 }
 canvas.width=960;canvas.height=164+lines.length*40;
 ctx.fillStyle='#fff';ctx.fillRect(0,0,960,canvas.height);
 ctx.fillStyle='#171c30';ctx.font='bold 30px "맑은 고딕"';
 ctx.fillText((room.title||date(room.start))+'   '+clock(position),40,64,880);
 lines.forEach(({text,heading},i)=>{
  ctx.font=(heading?'bold 22':'24')+'px "맑은 고딕"';ctx.fillStyle=heading?'#6244d6':'#161c30';
  ctx.fillText(text,40,132+i*40,880);
 });
 const link=el('a');link.download='먼치킨-'+room.start+'-'+Math.floor(position/1000)+'.png';
 link.href=canvas.toDataURL('image/png');document.body.append(link);link.click();link.remove();
}
async function replay(ctx,options={liveKey:ctx.liveKey}){
 const {box,status,call,action,row,d,run}=ctx;
 const moment=ctx.moment;
 const {rooms,selected:r,days,rows}=await call('replay',moment?{room:moment.room}:options);
 if(!d.open)return;
 ctx.moment=null;
 box.replaceChildren();
 const select=el('select'),keep=el('select');
 select.ariaLabel='마친 방송';keep.ariaLabel='다시보기 보관 기간';
 for(const n of [1,7,14,30,0])keep.add(new Option(n?n+'일 보관':'저장 끄기',n,false,n===days));
 keep.onchange=()=>run(()=>replay(ctx,{...(r?{room:r.room}:options),days:+keep.value}));
 if(!r&&rooms.length)select.add(new Option('다른 방송 고르기','',true,true));
 for(const x of rooms)select.add(new Option(date(x.start)+' · '+(x.title||'방송')+' ('+x.n+'건)',x.room,false,x.room===r?.room));
 select.onchange=()=>{
  if(!select.value){select.value=r?.room??'';return;}
  const room=+select.value;
  select.disabled=true;
  void run(()=>replay(ctx,{room})).finally(()=>{select.value=r?.room??'';select.disabled=false;});
 };
 box.append(row(rooms.length?select:el('strong','보관 기간'),keep));
 box.append(el('p','이 PC에 최대 5만 건을 저장해요. 기간을 줄이면 오래된 기록부터 정리해요. 저장을 끄면 새 기록은 남기지 않아요.'));
 if(!r){box.append(el('p',options.liveKey||options.room||moment?'선택한 방송의 다시보기가 없어요. 방송을 마친 뒤 보관된 기록만 볼 수 있어요.':'방송을 마치면 여기에 채팅과 선물이 시간순으로 나타나요.'));return;}
 if(!rows.length){box.append(el('p','이 방송에 남아 있는 채팅과 선물이 없어요.'));return;}
 let pos=0,timer,shown=[],anchor=0,prior=-1;
 const seek=input('재생 위치','range'),search=input('이름이나 채팅 찾기','search'),log=el('div',null,'pr-log');
 const time=el('strong'),count=el('small'),duration=r.end-r.start;
 seek.min=0;seek.max=duration;seek.step=1;
 function pause(){clearInterval(timer);timer=null;play.textContent='재생';}
 const play=button('재생',()=>{
  if(timer)return pause();
  if(pos>=duration)set(0);
  play.textContent='일시정지';anchor=performance.now()-pos;
  timer=setInterval(()=>{if(!d.open||!seek.isConnected)return pause();set(performance.now()-anchor,false);},160);
 },'main');
 const shot=action('그림 저장',()=>{
  if(!shown.length)throw Error('먼저 저장할 순간으로 이동해 주세요.');
  capture(shown.slice(-6),r,pos);status.textContent='이 시점의 최근 여섯 줄까지 PNG로 저장해요.';
 });
 let matches=rows;
 function set(ms,reset=true){
  pos=Math.max(0,Math.min(duration,Math.floor(ms)));
  if(reset)anchor=performance.now()-pos;
  if(pos>=duration)pause();
  seek.value=pos;time.textContent=clock(pos)+' / '+clock(duration);
  let a=0,b=matches.length;
  while(a<b){const mid=(a+b)>>1;if(matches[mid].at<=r.start+pos)a=mid+1;else b=mid;}
  if(a===prior)return;prior=a;
  shown=matches.slice(Math.max(0,a-35),a);shot.disabled=!shown.length;
  log.replaceChildren();
  if(!shown.length)log.append(el('p',matches.length?'다음 기록으로 건너뛸 수 있어요.':'찾은 기록이 없어요.'));
  for(const x of shown){
   const item=button('',()=>{pause();set(x.at-r.start);},x===shown.at(-1)?'pr-hit':'');
   item.append(el('time',clock(x.at-r.start)),el('b',x.name),el(x.gift!=null?'strong':'span',message(x)));log.append(item);
  }
  log.scrollTop=log.scrollHeight;
 }
 const filter=el('select');filter.ariaLabel='종류';filter.add(new Option('전체',''));filter.add(new Option('선물만','gift'));
 filter.onchange=search.oninput=()=>{
  pause();const q=search.value.trim().toLowerCase();
  matches=rows.filter(x=>(!filter.value||x.gift!=null)&&(x.name+' '+message(x)).toLowerCase().includes(q));
  prior=-1;count.textContent=matches.length+'건';set(matches.length?matches[0].at-r.start:0);
 };
 seek.oninput=()=>set(+seek.value);
 const jump=dir=>{
  pause();const hit=dir>0?matches.find(x=>x.at>r.start+pos):matches.findLast(x=>x.at<r.start+pos);
  if(hit)set(hit.at-r.start);
 };
 box.append(row(search,filter,count),log,seek,row(time,button('이전',()=>jump(-1)),play,button('다음',()=>jump(1)),shot));
 count.textContent=rows.length+'건';set((moment?.room===r.room?moment.at:rows[0].at)-r.start);
 d.addEventListener('close',pause,{once:true});
}

async function presets({box,status,call,row,action,run}){
 const name=input('묶음 이름'),title=input('방송 제목'),notice=el('textarea'),file=input('배경 사진','file'),image=el('img');
 notice.placeholder='공지';notice.ariaLabel='공지';file.accept='image/jpeg,image/png,image/webp';
 image.style.cssText='width:104px;height:70px;object-fit:cover;border-radius:12px';image.alt='방송 배경';
 let bg=null;
 function picture(value){
  bg=value;image.hidden=!value;
  if(value)image.src=value;else image.removeAttribute('src');
 }
 file.onchange=()=>run(async()=>{
  if(!file.files[0])return;
  const photo=await createImageBitmap(file.files[0]),scale=Math.min(1,960/Math.max(photo.width,photo.height));
  const c=el('canvas');c.width=photo.width*scale;c.height=photo.height*scale;
  c.getContext('2d').drawImage(photo,0,0,c.width,c.height);photo.close();
  picture(c.toDataURL('image/jpeg',.78));
 });
 const list=el('div',null,'pr-body');
 const show=data=>{
  list.replaceChildren();
  const active=data.items.find(x=>x.name===data.active);
  title.value=active?.scene.title||'';notice.value=active?.scene.notice||'';picture(active?.scene.bg);file.value='';
  for(const item of data.items){
   const use=action('한 번에 적용',async()=>{
    const next=await call('presets',{op:'apply',id:item.id});
    show(next);status.textContent=next.warnings?.[0]||item.name+' 묶음을 적용했어요.';
   });
   const line=row(el('strong',(item===active?'✓ ':'')+item.name),el('span',item.scene.title),use);
   line.style.overflowWrap='anywhere';list.append(line);
  }
 };
 const copy=n=>action('복사',async()=>{await navigator.clipboard.writeText(n.value);status.textContent='복사했어요.';});
 const save=action('현재 설정 저장',async()=>{
  show(await call('presets',{op:'save',name:name.value,title:title.value,notice:notice.value,bg}));
  name.value='';status.textContent='묶음을 저장했어요.';
 },'main');
 box.append(el('p','켜 둔 기능과 명령어를 한 번에 바꿔요. BOT에서는 제목과 공지, 배경을 준비할 수 있어요. 스푼 방송에는 직접 반영해 주세요.'),
  row(title,copy(title)),row(notice,copy(notice)),row(image,file,button('배경 빼기',()=>{picture(null);file.value='';})),row(name,save),list);
 notice.style.flex='1';show(await call('presets'));
}

async function vault(ctx){
 const {box,call,row,action,status}=ctx;
 const info=await call('received');
 const detail=el('div');detail.hidden=true;
 const send=async(action,data)=>{
  const api=window.studioWindow?.account||window.top?.studioWindow?.account;
  if(!api)throw Error('서버 보관 준비 중');
  const reply=await api('records',{action,data});
  if(!reply?.ok)throw Error(reply?.error||'서버 보관 준비 중');
  return reply;
 };
 const upload=action('서버에 올리기',async()=>{
  const {data,broadcasts,sets,replays}=await call('export');
  if(!broadcasts&&!sets&&!replays)throw Error('지금은 올릴 기록이 없어요.');
  detail.hidden=false;detail.replaceChildren(row(el('strong','방송 '+broadcasts+'회 · 묶음 '+sets+'개 · 다시보기 요약 '+replays+'개'),
   action('이 기록으로 교체',async()=>{
    const answer=await send('upload',data);detail.replaceChildren();detail.hidden=true;
    status.textContent='보관했어요. 오늘 '+answer.left+'번 더 올릴 수 있어요.';
   },'main')));
 });
 const download=action('내려받기',async()=>{
  const result=await send('download');
  if(!result.data)throw Error('이 계정에 보관한 기록이 없어요.');
  const {added}=await call('import',{data:result.data});
  await vault(ctx);status.textContent='기록을 이어 받았어요. 새 묶음 '+added+'개를 추가했어요.';
 },'main');
 box.replaceChildren(el('p','같은 먼치킨 계정과 스푼 계정으로 새 PC에서 이어 보세요. BOT과 LIVE는 따로 보관하고, 합쳐서 하루 세 번까지 올릴 수 있어요.'),
  row(upload,download),detail,
  el('p','최근 방송 통계와 30일 이내 다시보기 건수, 묶음 이름·제목·공지·켜 둔 기능만 옮겨요. 원문과 사진, 세부 명령어는 이 PC에 남아요.'),
  el('p','올리면 이 프로그램의 이전 서버 기록을 교체해요. 내려받을 때 PC에 같은 이름의 묶음이 있으면 그대로 둬요.'));
 if(info.stats.length||info.replays.length){
  const list=el('div',null,'pr-log');
  for(const x of info.stats)list.append(el('p',date(x.start)+'　채팅 '+x.total[0]+'개 · 좋아요 '+x.total[1]+'개 · 후원 '+x.total[2]+'스푼'));
  for(const x of info.replays)list.append(el('p',date(x.last)+'　다시보기 · 채팅 '+x.chats+'개 · 선물 '+x.gifts+'건'));
  box.append(el('strong','이 PC로 내려받은 기록'),list);
 }
}

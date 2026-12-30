import {look} from '../look-name.js';
import {api,request} from '../api.js';
import {$,esc,ask,dialog,notify,label,toggle} from '../ui/common.js';
import {expiresText} from './recording.js';

export const media=file=>'/api/recordings/media/'+encodeURIComponent(file);
export function date(ms){
  const d=new Date(Number(ms)+32400000);
  return Number.isFinite(d.getTime())?d.toISOString().slice(0,10).replaceAll('-','.'):'';
}
export function clock(ms){
  const n=Math.max(0,Math.floor(ms/1000)), pad=v=>String(v).padStart(2,'0');
  return (n>=3600?Math.floor(n/3600)+':':'')+pad(Math.floor(n/60)%60)+':'+pad(n%60);
}

export function timeline(entry,edits={}){
  const marks=[];
  let open;
  for(const [i,p] of entry.polls.entries()){
    if(p.action==='create'){
      open={...p,key:'p'+i,end:entry.length};
      marks.push(open);
    }else if(p.action==='close'&&open&&(!p.id||!open.id||p.id===open.id)){
      open.end=p.t;open.result=p.items;open=null;
    }
  }
  entry.events.forEach((e,index)=>marks.push({...e,key:'i'+index,index}));
  entry.steps.forEach((e,i)=>marks.push({...e,key:'s'+i,step:true}));
  const kept=marks.filter(m=>!edits[m.key]?.drop);
  for(const m of kept){
    const patch=edits[m.key];
    if(Number.isFinite(patch?.t))m.t=patch.t;
    if(m.items&&Number.isFinite(patch?.end))m.end=patch.end;
  }
  kept.sort((a,b)=>a.t-b.t);
  let last;
  for(const m of kept)if(m.items){
    if(last)last.end=Math.min(last.end,m.t);
    last=m;
  }
  return kept;
}

// A seek replaces pending work. Only an id returned by our own create can be closed.
export function director(marks,options,send,show,error){
  const seen=new Set();
  let position=0, active, running, dirty=false, lastImage, closed=false, ended=false;
  // 배경 업로드를 기다리는 동안에도 투표 시계는 계속 움직인다.
  let background;
  function changeImage(index){
    const apply=async()=>{
      if(closed)return;
      try{await send('image',{index});}catch(e){if(!closed)error(e.message);}
    };
    background=background?background.then(apply):apply();
  }
  function frame(){
    let image,poll,step,result;
    for(const m of marks){
      if(m.t>position)break;
      if(m.items&&m.end>position)poll=m;
      if(m.result&&position>=m.end&&position<m.end+5000)result=m;
      if(m.file)image=m;
      if(m.step)step=m;
    }
    return {image,poll,step,result};
  }
  async function drain(){
    while(dirty){
      dirty=false;
      if(ended){active=null;break;}
      const {image,poll,step,result}=frame();
      if(active&&!active.failed&&(closed||active.stop||active.mark!==poll)){
        const previous=active;
        try{
          await send('close',{id:previous.id});
          active=null;
        }catch(e){
          if(ended)continue;
          const state=await Promise.resolve().then(()=>send('status',{})).catch(()=>null);
          if(ended)continue;
          const status=state?.status;
          if(status && (status.in_progress===false || Number(status.poll?.id)!==previous.id))active=null;
          else {previous.stop=false;previous.failed=true;error(e.message);}
        }
        dirty=true;continue;
      }
      show({image,poll,step,result,active,seen});
      if(closed)break;

      if(poll&&!active&&!seen.has(poll)&&(options.poll||poll.manual)){
        seen.add(poll);poll.manual=false;
        try{
          const result=await send('create',{title:poll.title,items:poll.items.map(({title})=>({title}))});
          if(!Number.isSafeInteger(result?.data?.id))throw Error('투표함을 확인해 주세요.');
          active={mark:poll,id:result.data.id};
        }catch(e){if(!ended)error(e.message);}
        dirty=true;
      }
    }
  }
  function sync(){
    if(!closed){
      const {image}=frame();
      if(options.image && image!==lastImage && (image||lastImage)){
        lastImage=image;
        changeImage(image?.index??-1);
      }
      if(!options.image)lastImage=undefined;
    }
    dirty=true;
    return running??=Promise.resolve().then(drain).finally(()=>{running=null;if(dirty)void sync();});
  }
  return {
    seek(t){position=t;return sync();},
    close(){if(active){active.stop=true;active.failed=false;}return sync();},
    reopen(){const {poll}=frame();if(!active&&poll){seen.delete(poll);poll.manual=true;}return sync();},
    async finish(broadcastEnded=false){closed=true;ended=broadcastEnded;if(active)active.failed=false;await sync();if(active)throw Error('진행 중인 녹방 투표함을 종료해 주세요.');}
  };
}

function player(host,entry,marks,options,liveId){
  let pos=0,playing=false,base,disposed=false,started=false,previewId=0,previous='';
  const audio=entry.audio?new Audio(media(entry.audio.file)):null;
  const bar=$('input[type=range]',host), play=$('[data-play]',host), status=$('[data-status]',host);
  $('#reSound',host).disabled=!audio;
  const pollAction=$('[data-poll]',host);
  const send=(action,data)=>!liveId?{data:{id:++previewId}}:action==='status'?api('/api/spoon-play'):action==='image'?
    api('/api/recordings/'+entry.id+'/apply',{...data,replayLiveId:liveId}):
    api('/api/spoon-play',{kind:'poll',action,...data,replayLiveId:liveId});
  function show({image,poll,step,result,active,seen}){
    const key=[result?.key,image?.key,poll?.key,step?.key,active?.id,seen.has(poll),options.image,started].join('/');
    if(previous===key||disposed)return;
    previous=key;
    const ended=!liveId&&!poll&&result?result.title+' · 종료 '+result.result.map(i=>i.title+' '+(i.count??'')).join(' '):'';
    status.title=ended;
    status.innerHTML=(image&&options.image&&!liveId?'<img alt="배경" src="'+media(image.file)+'">':'')+
      esc([step?.title,active?active.mark.title+' · 진행 중':poll&&seen.has(poll)?poll.title+' · 종료':poll?.title||ended].filter(Boolean).join(' · '));
    pollAction.hidden=!active&&(!poll||!started);
    pollAction.textContent=active?'지금 종료':'다시 열기';
    pollAction.onclick=()=>active?control.close():control.reopen();
  }
  const control=director(marks,options,send,show,m=>{if(!disposed)notify(m);});
  function pause(){
    playing=false;audio?.pause();play.textContent=liveId?'재생':'▷  테스트';
  }
  function paint(){
    bar.value=pos;
    $('[data-clock]',host).textContent=clock(pos);
    if(!liveId||started)void control.seek(pos);
  }
  function sound(){
    if(!audio)return;
    audio.muted=!options.sound;
    if(playing&&pos>=entry.offsetMs&&audio.paused&&!audio.ended){
      audio.play().catch(e=>{if(!disposed&&playing&&e.name!=='AbortError'){pause();notify('녹방 소리를 재생하지 못했어요.');}});
    }
  }
  function seek(t){
    pos=Math.min(entry.length,Math.max(0,t));
    base=performance.now()-pos;
    if(audio){
      if(pos<entry.offsetMs)audio.pause();
      audio.currentTime=Math.max(0,(pos-entry.offsetMs)/1000);
    }
    if(pos>=entry.length)pause();
    sound();paint();
  }
  function begin(){
    if(playing)return pause();
    if(pos>=entry.length)seek(0);
    started=playing=true;play.textContent='일시 정지';seek(pos);
  }
  bar.oninput=()=>seek(+bar.value);
  play.onclick=begin;
  const timer=setInterval(()=>{
    if(!playing)return;
    if(audio&&!audio.paused&&!audio.ended){
      pos=audio.currentTime*1000+entry.offsetMs;base=performance.now()-pos;
    }else{pos=performance.now()-base;sound();}
    if(pos>=entry.length&&options.next&&liveId){const next=options.next;options.next=null;pos=entry.length;pause();return next();} // 자동 리방: 다음 녹방으로
    if(pos>=entry.length){pos=entry.length;pause();}
    paint();
  },80);
  if(liveId)begin();else paint();
  return {paint(){sound();paint();},pause,async stop(ended=false){
    clearInterval(timer);pause();disposed=true;
    if(audio){audio.removeAttribute('src');audio.load();}
    await control.finish(ended);
  }};
}
function controls(entry){
  return `<div class="recTransport row"><button data-play class="soft">▷ 테스트</button>
    <time data-clock>00:00</time><input aria-label="재생 위치" type="range" min="0" max="${entry.length}" value="0">
    <time>${clock(entry.length)}</time><span data-status class="row cut"></span><button data-poll class="soft" hidden></button></div>`;
}
function switches(options){
  return '<div class="between recSwitches">'+toggle('reImage','배경 저절로 바꾸기',options.image)+toggle('rePoll','투표함 저절로 열고 종료하기',options.poll)+toggle('reSound','소리',options.sound)+'</div>';
}
function connect(host,options,transport){
  for(const key of ['Image','Poll','Sound'])$('#re'+key,host).onchange=e=>{
    options[key.toLowerCase()]=e.target.checked;transport.paint();
  };
}
let pending,armed,air;
export function selectReplay(ctx,id){
  pending={account:ctx.bot.accountId,id};
  return ctx.navigate('studio');
}
export function cancelReplay(){armed=null;}
// 자동 리방이 켠 방송: 고른 녹방을 차례대로 이어 틀고, 끝까지 가면 처음으로 돌아가요(하나면 그 녹방을 다시). 고쳐 둔 표시(edits)도 그대로 써요.
// 방송 화면을 열지 않아도 나와요. 없어진 녹방은 건너뛰어요.
export async function airReplay(ctx,ids,request){
  const account=ctx.bot.accountId;
  let at=0,last=null,want={image:true,poll:true,sound:true};
  async function load(){
    let failed;
    for(let n=0;n<ids.length;n++){
      const i=(at+n)%ids.length;
      try{
        const entry=await api('/api/recordings/'+ids[i]);
        if(!(entry.length>0))continue;
        at=(i+1)%ids.length;
        return last=entry;
      }catch(e){failed=e;}
    }
    if(last)return last;
    throw failed||Error('틀 수 있는 녹방이 없어요.');
  }
  async function begin(){
    const entry=await load();
    let edits={};
    try{edits=JSON.parse(localStorage.getItem('jun.bbang.edits.'+account+'.'+entry.id))||{};}catch{}
    const options={image:want.image,poll:want.poll,sound:want.sound&&!!entry.audio};
    options.next=async()=>{
      want={image:options.image,poll:options.poll,sound:entry.audio?options.sound:want.sound};
      await stopReplay().catch(e=>notify(e.message));
      const again=()=>{
        if(ctx.state?.broadcast?.replayRequest===request&&!air)void begin().catch(()=>setTimeout(again,5000));
      };
      again();
    };
    armed={account,request,entry,marks:timeline(entry,edits),options};
    launch(ctx,$('#airReplay'));
  }
  await begin();
}
// 방송이 끝났으면 어느 메뉴에 있든 녹방을 멈춰요
export function tendReplay(state){
  const b=state?.broadcast;
  if(air&&b&&(air.id!==b.liveId||b.state==='idle'))void stopReplay(true).catch(e=>notify(e.message));
}
// 준비한 녹방(armed)을 지금 방송에 튼다. host 가 없으면(다른 메뉴) 소리만 먼저 나오고, 방송 화면을 열면 그 자리에 붙는다.
function launch(ctx,host){
  const {state,bot}=ctx,b=state.broadcast,liveId=b.liveId;
  if(!armed||air||b.state!=='streaming'||!liveId||armed.account!==bot.accountId)return;
  const {entry,marks,options,request,account}=armed;armed=null;
  if(b.replayRequest!==request||b.accountId!==account||!bot.plus)return;
  const node=document.createElement('div');
  if(host){host.hidden=false;host.append(node);}
  node.innerHTML=controls(entry)+switches(options)+'<button class="soft" data-end>녹방 종료</button>';
  const transport=player(node,entry,marks,options,liveId);
  air={id:liveId,host,node,transport};
  connect(node,options,transport);
  $('[data-end]',node).onclick=()=>stopReplay().catch(e=>notify(e.message));
}
export function onAirReplay(ctx){
  const host=$('#airReplay'), button=$('#pauseSave');
  let busy=false;
  button.onclick=async()=>{
    if(busy)return;
    busy=true;
    try{
      const state=ctx.current().state;
      await api('/api/recordings/pause',{liveId:state.broadcast.liveId,paused:!state.recording.paused});
      await ctx.refresh();
    }catch(e){notify(e.message);}finally{busy=false;}
  };
  return state=>{
    const rec=state.recording, liveId=state.broadcast.liveId;
    button.hidden=!rec;
    if(rec)button.textContent='녹방 '+clock(rec.elapsed)+(rec.paused?' · 다시 저장':' · 일시 정지');
    tendReplay(state);
    if(state.broadcast.state!=='streaming'||!liveId)return;
    if(air&&air.host!==host){host.hidden=false;host.append(air.node);air.host=host;}
    launch(ctx.current(),host);
  };
}
export async function stopReplay(ended=false){
  const current=air;
  if(current){
    air=null;
    current.node.remove();
    if(current.host)current.host.hidden=true;
    await current.transport.stop(ended);
  }
}

export function replayPanel(ctx,change){
  if(ctx.current().state.broadcast.state==='idle')void stopReplay(true).catch(e=>notify(e.message));
  const host=$('#replayPanel'),account=ctx.bot.accountId;
  const wanted=pending?.account===account?pending.id:null;
  pending=null;
  let observer,revision=0,entry,options,transport,marks,edits,rows=[],busy=false;
  const valid=n=>ctx.active()&&n===revision&&!host.hidden;
  const key=()=> 'jun.bbang.edits.'+account+'.'+entry.id;
  function reset(){
    observer?.disconnect();
    revision++;
    void transport?.stop().catch(e=>notify(e.message));
    transport=entry=null;
  }
  function list(){
    const q=$('[data-search]',host).value.toLowerCase();
    $('.recChoices',host).innerHTML=rows.filter(r=>(r.title+' '+(r.name||'')+' '+date(r.startedAt)).toLowerCase().includes(q)).map(r=>
      `<button data-id="${r.id}" aria-pressed="${entry?.id===r.id}">${r.cover?'<img alt="" src="'+media(r.cover)+'">':''}<span class="cut">${esc(r.name||r.title)}<small>${date(r.startedAt)}　·　${clock(r.length)}${r.expiresAt?'　·　'+expiresText(r.expiresAt):''}</small></span>
      <small>배경 ${r.changes}번${r.pollCount?' · 투표함 '+r.pollCount+'번':''}</small> ${entry?.id===r.id?'✓':'›'}</button>`).join('')||'<p>남긴 녹방이 없어요.</p>';
  }
  async function choose(id){
    reset();change();list();
    const stamp=revision, box=$('.recEditor',host);
    box.textContent='불러오는 중…';
    try{
      const item=await api('/api/recordings/'+id);
      if(!valid(stamp))return;
      entry=item;
      options={sound:!!entry.audio,image:true,poll:true};
      try{edits=JSON.parse(localStorage.getItem(key()))||{};}catch{edits={};}
      list();render();change();
    }catch(e){if(valid(stamp))box.textContent=e.message;}
  }
  function save(next){
    try{localStorage.setItem(key(),JSON.stringify(next));}catch{notify('저장 안 됨');return;}
    edits=next;render();
  }
  function edit(m){
    transport.pause();
    const box=dialog(m.label||m.title||'배경',`<div class="recEdit">
      ${m.file?'<img alt="배경" src="'+media(m.file)+'">':''}
      ${['t',...(m.items?['end']:[])].map(k=>`<div class="between">${k==='t'?'시작':'종료'}<button data-k="${k}" data-dir="-1">−1초</button><time id="mark${k}">${clock(m[k])}</time><button data-k="${k}" data-dir="1">+1초</button></div>`).join('')}
      ${m.items?'<details><summary>그때 결과</summary>'+m.items.map((x,i)=>'<p>'+esc(x.title)+'　'+esc(m.result?.[i]?.count??'—')+'표</p>').join('')+'</details>':''}
      <div class="between"><button data-drop>빼기</button><button data-save class="primary">저장</button></div></div>`);
    const patch={t:m.t,end:m.end};
    for(const b of box.querySelectorAll('[data-k]'))b.onclick=()=>{
      const k=b.dataset.k, t=patch[k]+1000*Number(b.dataset.dir);
      if(t<0||t>entry.length||k==='t'&&t>=patch.end||k==='end'&&t<=patch.t)return;
      patch[k]=t;$('#mark'+k,box).textContent=clock(t);
    };
    $('[data-save]',box).onclick=()=>{box.close();save({...edits,[m.key]:patch});};
    $('[data-drop]',box).onclick=()=>{box.close();save({...edits,[m.key]:{drop:true}});};
  }
  function layoutMarks(){
    const track=$('.recMarks',host);
    const width=track?.clientWidth;
    if(!width||!entry)return;
    const lanes=[],scaled=t=>Math.round(t*width/(entry.length||1));
    for(const button of track.children){
      const m=marks[+button.dataset.mark];
      const w=Math.min(width,Math.max(28,m.items?scaled(m.end-m.t):0));
      const x=Math.max(0,Math.min(width-w,scaled(m.t)));
      let lane=lanes.findIndex(right=>right+3<=x);
      if(lane<0)lane=lanes.length;
      lanes[lane]=x+w;
      Object.assign(button.style,{left:x+'px',width:w+'px',top:4+32*lane+'px'});
    }
    track.style.height=Math.max(1,lanes.length)*32+8+'px';
  }
  function render(){
    void transport?.stop();
    marks=timeline(entry,edits);
    const box=$('.recEditor',host);
    box.innerHTML=`<div class="between"><h2 class="cut">${esc(entry.name||entry.title)}</h2><div class="row">
      <button data-undo aria-label="되돌리기" ${Object.keys(edits).length?'':'disabled'}>↶</button><button data-more aria-label="녹방 더보기">⋯</button></div></div>
      ${entry.audioFailed?'<p role="alert">'+esc(entry.audioError)+'</p>':''}
      ${switches(options)}<div class="recMarks">${marks.map((m,i)=>`<button data-mark="${i}" title="${clock(m.t)} ${esc(m.title||m.label)}" aria-label="${clock(m.t)} ${esc(m.title||m.label||'배경')}">${m.items?'▥':m.step?'◇':'▧'}</button>`).join('')}</div>
      ${controls(entry)}<small>테스트는 이 PC에서만 재생돼요</small>`;
    observer?.disconnect();
    observer=new ResizeObserver(layoutMarks);
    observer.observe($('.recMarks',host));
    layoutMarks();
    transport=player(box,entry,marks,options);
    connect(box,options,transport);
    $('[data-undo]',box).onclick=()=>save({});
    $('[data-more]',box).onclick=more;
    for(const b of box.querySelectorAll('[data-mark]'))b.onclick=()=>edit(marks[+b.dataset.mark]);
  }
  function more(){
    transport.pause();
    const stamp=revision,id=entry.id,path='/api/recordings/'+id;
    const box=dialog(`${look.name} 녹방`,`<div class="recEdit"><label>이름 <input class="recInput" maxlength="40" value="${esc(entry.name||entry.title)}"></label>
      <label>녹음 파일 붙이기<input type="file" accept="audio/*"></label>
      <div class="between">시작 맞추기<button data-offset="-500">−0.5초</button><time></time><button data-offset="500">+0.5초</button></div>
      <div class="between"><button data-trash>휴지통으로 이동</button><button class="primary">저장</button></div></div>`);
    let offset=entry.offsetMs;
    const paint=()=>$('time',box).textContent=offset/1000+'초';
    paint();
    for(const b of box.querySelectorAll('[data-offset]'))b.onclick=()=>{offset+=+b.dataset.offset;paint();};
    async function run(remove){
      if(busy||!valid(stamp))return;
      busy=true;
      try{
        if(remove){
          if(!await ask('녹방을 휴지통으로 옮길까요?',entry.name||entry.title,'옮기기','취소',true)||!valid(stamp))return;
          await transport.stop();
          await api(path+'/delete',{confirm:id});
        }else{
          const file=$('[type=file]',box).files[0];
          if(file){
            if(entry.audio&&(!await ask('녹음 파일을 바꿀까요?',entry.audio.name,'바꾸기','취소',true)||!valid(stamp)))return;
            await transport.stop();
            await request(path+'/audio?name='+encodeURIComponent(file.name),{method:'POST',body:file},true);
          }
          await api(path,{name:$('input',box).value,offsetMs:offset});
        }
        box.close();
        if(valid(stamp))await open(true,remove?null:id);
      }catch(e){if(valid(stamp)){notify(e.message);render();}}finally{busy=false;}
    }
    $('[data-trash]',box).onclick=()=>run(true);
    $('.primary',box).onclick=()=>run(false);
  }
  async function open(on,id=wanted){
    reset();host.hidden=!on;
    if(!on)return;
    if(!ctx.current().bot.plus){host.textContent=`${look.name} 녹방 틀기 · PLUS`;return;}
    const stamp=revision;
    host.innerHTML=`<div class="row">콘텐츠 준비 <b>${look.name} 녹방 틀기 ${label('PLUS')}</b></div>
      <section class="pane"><div class="between"><h3>내 ${look.name} 녹방 ${label('PLUS')}</h3><input data-search class="recInput" aria-label="녹방 검색" placeholder="제목이나 날짜 검색"></div>
      <div class="recChoices">불러오는 중…</div></section><section class="recEditor pane"></section>`;
    const choices=$('.recChoices',host);
    try{
      const result=await api('/api/recordings');
      if(!valid(stamp))return;
      rows=result.recordings.filter(r=>!r.live);
      $('[data-search]',host).oninput=list;
      choices.onclick=e=>{const b=e.target.closest('[data-id]');if(b&&!busy)void choose(+b.dataset.id);};
      list();
      if(rows.length)await choose(rows.find(r=>r.id===id)?.id??rows[0].id);
    }catch(e){if(valid(stamp))choices.textContent=e.message;}
  }
  return {wanted,open,ready:()=>!!entry?.length&&!busy&&ctx.current().bot.plus,
    arm(request){transport.pause();armed={account,request,entry,marks:timeline(entry,edits),options:{...options}};},dispose:reset};
}

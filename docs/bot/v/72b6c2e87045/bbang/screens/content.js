import {saved,underline} from '../ui/motion.js';
import {api,request} from '../api.js';
import {$,ask,dialog,esc,notify} from '../ui/common.js';
import {blankStep,newId,pollProblem,pollRowsOf,fileProblem,UI_LIMITS,clock} from '../../cue-ui.js';

const API='/api/cue';
const cue=(suffix='',body)=>api(API+suffix,body);
const media=file=>API+'/media/'+encodeURIComponent(file);
const thumb=step=>step.image?`<img src="${media(step.image.thumb||step.image.file)}" alt="">`:'';
const button=(name,text,disabled=false)=>`<button type="button" class="soft" data-do="${name}" ${disabled?'disabled':''}>${text}</button>`;
const modes=(field,name,value)=>`<div class="between"><b>${name}</b><div class="row cueModes">${['auto','button','off'].map((mode,i)=>`<button data-field="${field}" data-mode="${mode}" aria-pressed="${mode===value}">${['바로','누를 때','안 쓰기'][i]}</button>`).join('')}</div></div>`;
const entry=(field,name,value,tag='input')=>`<label class="pref"><span>${name}</span><${tag} data-field="${field}" maxlength="${UI_LIMITS[field]||UI_LIMITS.pollTitle}" ${tag==='input'?'value="'+esc(value)+'">':'>'+esc(value)+'</textarea>'}</label>`;
let pending=null;

export function contentPrep(ctx,changed){
  pending=null;
  $('#modes').insertAdjacentHTML('afterend','<section id="cueEditor" class="pane" hidden></section>');
  const host=$('#cueEditor');
  let doc,sheet,index=0,timer,dirty=false,loading=false,saving,uploading=false,failure='',missing=[],dead=false;
  const active=()=>!dead&&ctx.active();
  function problem(){
    if(loading||uploading||!sheet)return failure||'콘텐츠 불러오는 중';
    if(failure)return failure;
    if(!sheet.steps.length)return '단계를 추가해 주세요.';
    for(const [i,s] of sheet.steps.entries()){
      const p=s.poll&&s.poll.mode!=='off'&&pollProblem(s.poll);
      if(p)return (i+1)+'단계 · '+p;
      if((s.backgroundMode!=='off'&&missing.includes(s.image?.file))||(s.audioMode!=='off'&&missing.includes(s.audio?.file)))return (i+1)+'단계 · 파일을 확인해 주세요.';
    }
    return '';
  }
  function focusProblem(){
    if(!active()||uploading||loading)return;
    const step=Number(problem().match(/^(\d+)단계/)?.[1])-1;
    let target='[data-do=reload], [data-do=save]';
    if(!failure&&sheet){
      if(!sheet.steps.length)target='[data-do=add]';
      else if(sheet.steps[step]){
        if(index!==step){index=step;draw();}
        const s=sheet.steps[index];
        if(s.poll&&s.poll.mode!=='off'&&pollProblem(s.poll)){
          const blank=s.poll.items.findIndex(x=>!x.trim());
          target=s.poll.title.trim()&&blank>=0?'[data-item="'+blank+'"]':'[data-field=pollTitle]';
        }else target=s.backgroundMode!=='off'&&missing.includes(s.image?.file)?'[data-do=image]':'[data-do=audio]';
      }
    }
    const field=$(target,host)||$('button:enabled',host);
    field?.focus({preventScroll:true});field?.scrollIntoView({block:'center'});
  }
  function status(){
    if(!active())return;
    const note=$('[role=status]',host);
    if(note)note.textContent=failure||problem()||(saving||dirty?'저장 중':'자동 저장됨');
    changed();
  }
  async function flush(){
    clearTimeout(timer);
    if(saving)return saving;
    if(!dirty)return true;
    saving=(async()=>{
      try{
        while(dirty){
          dirty=false;
          const result=await cue('/save',{rev:doc.rev,doc});
          doc.rev=result.doc.rev;missing=result.missing;failure='';
        }
        return true;
      }catch(e){failure=e.message;dirty=true;return false;}
      finally{saving=null;status();if(active()&&!failure&&!problem())saved($('[role=status]',host));}
    })();
    return saving;
  }
  function change(redraw=false){
    dirty=true;clearTimeout(timer);
    timer=setTimeout(flush,450);
    if(redraw)draw();
    status();
  }
  function create(){
    sheet={id:newId(),name:'콘텐츠 '+(doc.sheets.length+1),steps:[blankStep()],pads:[]};
    doc.sheets.push(sheet);doc.active=sheet.id;index=0;
  }
  async function load(){
    if(loading)return;
    loading=true;failure='';host.textContent='콘텐츠 불러오는 중';
    try{
      const data=await cue();
      if(!active())return;
      doc=data.doc;missing=data.missing||[];
      sheet=doc.sheets.find(s=>s.id===doc.active)||doc.sheets[0];
      if(!sheet){create();change();}
      for(const sh of doc.sheets)for(const step of sh.steps)if(step.poll)while(step.poll.items.length<2)step.poll.items.push('');
      draw();
    }catch(e){failure=e.message;host.innerHTML='<small role="status"></small>'+button('reload','다시 시도');}
    finally{loading=false;status();}
  }
  function draw(){
    const s=sheet.steps[index],poll=s?.poll;
    host.innerHTML=`<div class="row cueHead"><select aria-label="콘텐츠 선택">${doc.sheets.map(sh=>`<option value="${sh.id}" ${sheet===sh?'selected':''}>${esc(sh.name)}</option>`).join('')}</select>
      ${button('create','새 콘텐츠',doc.sheets.length>=UI_LIMITS.sheets)}
      ${button('test','실제처럼 테스트해 보기',!s)}</div>
      <div class="cueColumns"><div class="s3stack">
        ${entry('name','콘텐츠 이름',sheet.name)}<b>단계 ${sheet.steps.length}</b>
        ${sheet.steps.map((step,i)=>`<button class="row cueItem" data-step="${i}" aria-pressed="${index===i}">${i+1} ${thumb(step)}<span class="cut">${esc(step.title||'단계 '+(i+1))}</span></button>`).join('')}
        ${button('add','＋ 단계 추가',sheet.steps.length>=UI_LIMITS.steps)}
        ${s?`<div class="row">${button('up','위로',!index)}${button('down','아래로',index===sheet.steps.length-1)}</div>
        ${button('copy','단계 복제',sheet.steps.length>=UI_LIMITS.steps)}${button('remove','단계 빼기')}`:''}
      </div><div class="s3stack">${s?`
        ${entry('title','단계 제목',s.title)}${entry('script','대본',s.script,'textarea')}${entry('chat','채팅',s.chat,'textarea')}
        ${modes('backgroundMode','배경 이미지',s.backgroundMode||'auto')}
        <div class="row cueFiles">${thumb(s)}${button('image',s.image?'사진 바꾸기':'사진 넣기')}${button('library','배경 보관함')}</div>
        ${modes('audioMode','음성파일 자동 재생',s.audio?s.audioMode:'off')}
        <div class="between"><span class="cut">${esc(s.audio?.name||'음성파일')}</span>${button('audio','파일 고르기')}</div>
        ${s.audio?`<label class="row">소리 크기<input type="range" data-field="volume" value="${s.volume}"></label>`:''}
        ${modes('poll','투표함',poll?.mode||'off')}
        ${poll&&poll.mode!=='off'?`${entry('pollTitle','투표 질문',poll.title)}
          ${poll.items.map((item,i)=>`<div class="row"><input aria-label="선택지 ${i+1}" data-item="${i}" maxlength="50" value="${esc(item)}"><button data-remove="${i}" aria-label="선택지 삭제" ${poll.items.length<=2?'disabled':''}>×</button></div>`).join('')}
          ${button('choice','＋ 선택지 추가',poll.items.length>=5)}`:''}
        <label class="between">목표 시간 <input type="number" min="0" max="600" data-field="minutes" value="${s.minutes}">분</label>
        ${entry('memo','메모',s.memo,'textarea')}`:''}</div></div>
      <div class="between"><small role="status"></small>${button('save','저장')}</div>`;
    $('select',host).onchange=e=>{
      sheet=doc.sheets.find(s=>s.id===e.target.value);index=0;doc.active=sheet.id;change(true);
    };
    status();
  }
  host.oninput=e=>{
    const {field,item}=e.target.dataset,v=e.target.value,s=sheet.steps[index];
    if(field==='name')sheet.name=v;
    else if(field==='pollTitle')s.poll.title=v;
    else if(item!=null)s.poll.items[item]=v;
    else if(field)s[field]=['minutes','volume'].includes(field)?+v:v;
    else return;
    if(field==='title')$('[data-step][aria-pressed=true] span',host).textContent=v;
    change();
  };
  async function attach(kind,step,task,mode){
    if(uploading||!active())return;
    uploading=true;host.inert=true;status();
    try{
      const data=await task();
      if(!active())return;
      step[kind]=data;
      if(mode)step[kind==='audio'?'audioMode':'backgroundMode']=mode;
      change(true);
    }catch(e){if(active())notify(e.message);}
    finally{uploading=false;host.inert=false;status();}
  }
  function choose(kind,step,mode){
    const input=document.createElement('input');input.type='file';
    input.accept=kind==='image'?'image/png,image/jpeg,image/webp':'audio/*';
    input.onchange=()=>{
      const file=input.files[0];if(!file)return;
      void attach(kind,step,async()=>{
        const error=fileProblem(file,kind);if(error)throw Error(error);
        return request(API+'/media?kind='+kind+'&name='+encodeURIComponent(file.name),{method:'POST',body:file});
      },mode);
    };
    input.click();
  }
  host.onclick=async e=>{
    const b=e.target.closest('button');if(!b||uploading)return;
    const {do:op,mode,field,step,remove}=b.dataset;
    if(op==='reload')return load();
    const list=sheet.steps,s=list[index];
    if(step!=null){index=+step;return draw();}
    if(mode){
      if(field==='poll'){
        s.poll??={title:'',items:['','']};s.poll.mode=mode;
        while(s.poll.items.length<2)s.poll.items.push('');
      }else if(mode!=='off'&&!(field==='audioMode'?s.audio:s.image))return choose(field==='audioMode'?'audio':'image',s,mode);
      else s[field]=mode;
    }else if(remove!=null)s.poll.items.splice(+remove,1);
    else if(op==='choice')s.poll.items.push('');
    else if(op==='create')create();
    else if(op==='add'||op==='copy')list.splice(index=list.length?index+1:0,0,op==='copy'?{...structuredClone(s),id:newId(),photos:(s.photos||[]).map(p=>({...p,id:newId()}))}:blankStep());
    else if(op==='up'||op==='down'){list.splice(index,1);index+=op==='up'?-1:1;list.splice(index,0,s);}
    else if(op==='remove'){
      if(!await ask('단계 빼기',s.title||'단계 '+(index+1),'빼기')||!active())return;
      list.splice(index,1);index=Math.max(0,index-1);
    }else if(op==='save')return flush();
    else if(op==='image'||op==='audio')return choose(op,s);
    else if(op==='library'){
      const pics=ctx.current().state.backgrounds||[];
      const box=dialog('배경 보관함',pics.map(p=>`<button data-pick="${esc(p.id)}"><img loading="lazy" width="64" alt="" src="/api/backgrounds/${encodeURIComponent(p.id)}/thumb">${esc(p.name)}</button>`).join('')||'사진이 없어요.','cueGallery');
      box.onclick=e=>{
        const id=e.target.closest('[data-pick]')?.dataset.pick;if(!id)return;
        box.close();void attach('image',s,()=>cue('/media/from-background',{id}));
      };return;
    }else if(op==='test'){
      const box=dialog('실제처럼 테스트해 보기','<div class="cueRun"></div>','cueTest');
      const stop=runSheet($('.cueRun',box),structuredClone(sheet),()=>box.open&&active());
      box.addEventListener('close',stop,{once:true});return;
    }else return;
    change(true);
  };
  return {problem,focusProblem,flush,mode(on){host.hidden=!on;if(on&&!doc)void load();},
    preview(){
      const step=sheet?.steps[index];
      if(step?.image&&step.backgroundMode!=='off'&&!missing.includes(step.image.file))return media(step.image.file);
    },
    start(){pending={id:sheet.id,account:ctx.bot.accountId};return {sheetId:sheet.id,rev:doc.rev};},cancel(){pending=null;},
    dispose(){dead=true;void flush();}};
}

// 리허설에는 전송 함수를 넘기지 않는다. 진행 위치와 투표·배경도 이 창에서만 관리한다.
let playing,applying,currentSession;
const sameSession=(a,b)=>a&&b&&a.room===b.room&&a.account===b.account;
export function syncCueAudio(room,account){
  currentSession={room,account};
  if(playing&&(playing.room!==room||playing.account!==account)){
    playing.player.pause();playing=null;
  }
}
export function runSheet(host,sheet,active,send,onAir,session){
  let index=-1,busy=false,player,shown,poll=false,closed=false,started=Date.now(),issue='';
  const valid=()=>!closed&&active();
  const stop=()=>{
    player?.pause();
    if(playing?.player===player)playing=null;
    player=null;
  };
  const {steps}=sheet;
  let previousStep=-1;
  function paint(){
    const s=steps[index];
    if(!s){host.innerHTML='<p role="alert">'+esc(issue)+'</p>'+button('retry','1단계 시작');return;}
    const focus=host.contains(document.activeElement)?document.activeElement.dataset:null;
    host.innerHTML=`<div class="between"><span>${esc(sheet.name)}</span><small class="elapsed"></small></div>
      <div class="cueScene"><div>${shown?`<img alt="단계 배경" src="${media(shown.file)}">`:''}</div>
      <div><small>${index+1} / ${steps.length} 단계 ${s.minutes?'· 목표 '+s.minutes+'분':''}</small>
      <h2>${esc(s.title)}</h2><p>${esc(s.script)}</p><small>${esc(s.memo)}</small>
      ${!send&&s.chat?`<p>채팅 · ${esc(s.chat)}</p>`:''}
      ${poll?`<div class="votes"><b>${esc(s.poll?.title)}</b></div>`:''}</div></div>
      <div class="row cueActions">
      ${s.image&&s.backgroundMode!=='off'?button('background','배경 바꾸기'):''}
      ${send&&s.chat?.trim()?button('chat','채팅 다시 보내기'):''}
      ${s.audio&&s.audioMode!=='off'?button('play',player?'음성 멈추기':'음성 재생'):''}
      ${s.poll&&s.poll.mode!=='off'?button(poll?'close':'poll',poll?'투표 닫기':'투표 열기'):''}
      ${button('prev','이전',!index)}${button('next','다음 단계 →',index===steps.length-1)}</div>
      <small role="alert">${esc(issue)}</small><div class="cueStrip">${steps.map((st,i)=>`<button data-go="${i}" aria-pressed="${index===i}">${thumb(st)}<span class="cut">${i+1} ${esc(st.title)}</span><i class="muRule" aria-hidden="true"></i></button>`).join('')}</div>`;
    if(previousStep>=0&&previousStep!==index)underline($('[data-go="'+previousStep+'"]',host),$('[data-go="'+index+'"]',host));
    previousStep=index;
    const target=focus?.do==='poll'?'close':focus?.do==='close'?'poll':focus?.do;
    if(target)host.querySelector('[data-do="'+target+'"]')?.focus({preventScroll:true});
    if(focus?.go!=null)host.querySelector('[data-go="'+focus.go+'"]')?.focus({preventScroll:true});
    $('[aria-pressed=true]',host)?.scrollIntoView({inline:'nearest',block:'nearest'});
    if(poll)votes(s);
    tick();
  }
  let reading=false,readAt=0;
  function votes(s,data){
    const el=$('.votes',host),rows=pollRowsOf(data,s.poll.items);
    const total=rows.reduce((sum,row)=>sum+(row.count||0),0);
    if(el)el.innerHTML='<b>'+esc(s.poll.title)+'</b>'+rows.map(row=>`<div style="--votes:${total?Math.round(100*row.count/total):0}%">${esc(row.name)}<strong>${row.count==null?'':row.count+'표'}</strong></div>`).join('');
  }
  let waiting=false;
  function reflect(s,air){
    if(air?.stepId!==s.id||air.sheetId!==sheet.id)throw Error('단계 적용을 확인해 주세요.');
    const parts=[air.background,air.chat,air.poll];
    waiting=parts.some(a=>a?.state==='pending');
    issue=parts.map(a=>a?.error).filter(Boolean).join(' · ');
    poll=!!s.poll&&air.poll?.state==='open';
    if(air.background?.state==='ok')shown=s.image;
  }
  async function settle(s){
    while(waiting&&valid()){
      await new Promise(resolve=>setTimeout(resolve,500));
      if(!valid())return;
      const live=await send(s,'status');
      if(!valid())return;
      reflect(s,live.onAir);
    }
  }
  async function refreshPoll(){
    if(waiting&&valid()&&!busy){
      busy=true;
      try{await settle(steps[index]);}catch(e){issue=e.message;}
      finally{busy=false;if(valid())paint();}
      return;
    }
    if(!poll||!send||busy||reading||Date.now()<readAt||!valid())return;
    const current=steps[index];
    readAt=Date.now()+3000;reading=true;
    try{
      const result=await send(current,'read');
      if(!valid()||busy||!poll||steps[index]!==current||result.live.onAir?.stepId!==current.id)return;
      if(!result.open){poll=false;paint();}else votes(current,result.poll);
    }catch(e){if(valid()&&poll&&steps[index]===current)$('[role=alert]',host).textContent=e.message;}
    finally{reading=false;}
  }
  function tick(){const out=$('.elapsed',host);if(out)out.textContent=clock(Math.floor((Date.now()-started)/1000));}
  function listen(a){
    a.onended=()=>{
      if(playing?.player===a)playing=null;
      if(valid()&&player===a){player=null;paint();}
    };
  }
  async function play(s){
    stop();
    if(send&&$('#pcMuted')?.getAttribute('aria-pressed')==='true')issue='PC 소리가 꺼져 있어요.';
    const a=player=new Audio(media(s.audio.file));a.volume=s.volume/100;
    if(session)playing={...session,step:s.id,player:a};
    listen(a);
    try{await a.play();}catch{if(player===a){stop();issue='음성파일을 재생하지 못했어요.';}}
  }
  async function go(i,op){
    if(!valid()||busy||!steps[i]||(!op&&i===index))return;
    busy=true;issue='';host.setAttribute('aria-busy','true');
    const s=steps[i];
    try{
      if(op==='play'){if(player)stop();else await play(s);return;}
      if((op==='poll'||!op&&s.poll?.mode==='auto')&&pollProblem(s.poll))throw Error(pollProblem(s.poll));
      if(send&&waiting){await settle(steps[index]);if(!valid())return;}
      if(send&&!op&&index>=0&&steps[index].poll){
        const previous=steps[index],live=await send(previous,'status');
        if(!valid())return;
        reflect(previous,live.onAir);
        await settle(previous);
        if(!valid())return;
        if(poll){
          const check=await send(previous,'read');
          if(!valid())return;
          if(check.live.onAir?.stepId!==previous.id)throw Error('앞 단계 투표를 확인해 주세요.');
          if(check.open)await send(previous,'close');
        }
        if(!valid())return;
        poll=false;
      }
      const transition=send&&!op&&session?{...session}:null;
      let finish;
      if(transition){
        transition.done=new Promise(resolve=>{finish=resolve;});
        applying=transition;
      }
      let result;
      try{
        result=send?await send(s,op):null;
        if(!valid()){
          // 화면을 떠나도 현재 방송에서 확정된 단계의 음성은 이어서 전환한다.
          if(transition&&applying===transition&&sameSession(session,currentSession)&&
             result?.onAir?.sheetId===sheet.id&&result.onAir.stepId===s.id){
            stop();
            if(s.audio&&s.audioMode==='auto')await play(s);
          }
          return;
        }
      }finally{
        if(transition){
          if(applying===transition)applying=null;
          finish();
        }
      }
      const air=result?.onAir;
      if(send&&air?.stepId!==s.id)throw Error('단계 적용을 확인해 주세요.');
      if(!op){stop();index=i;started=Date.now();}
      if(air){
        reflect(s,air);
      }else{
        if(!op||op==='close')poll=false;
        if(op==='poll'||!op&&s.poll?.mode==='auto')poll=true;
        if(op==='background'||!op&&s.image&&!['button','off'].includes(s.backgroundMode))shown=s.image;
      }
      if(!op&&s.audio&&s.audioMode==='auto')await play(s);
      if(waiting&&valid()){paint();await settle(s);}
    }catch(e){issue=e.message;}
    finally{busy=false;host.removeAttribute('aria-busy');if(valid())paint();}
  }
  host.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    const {go:target,do:op}=b.dataset;
    if(op==='chat'){
      const i=index;
      if(!busy)void ask('채팅 다시 보내기',steps[i].chat,'보내기').then(ok=>{if(ok&&index===i)void go(i,op);});
      return;
    }
    if(target!=null)void go(+target);
    else if(op==='retry')void go(0);
    else if(op==='prev'||op==='next')void go(index+(op==='next'?1:-1));
    else if(op)void go(index,op);
  };
  if(onAir){
    index=steps.findIndex(s=>s.id===onAir.stepId);
    if(index>=0){
      started=onAir.at;reflect(steps[index],onAir);
      if(session&&playing){
        player=playing.player;
        if(playing.room===session.room&&playing.account===session.account&&playing.step===onAir.stepId)listen(player);
        else stop();
      }
      paint();
    }
  }
  if(index<0)void go(0);
  const timer=setInterval(()=>{tick();void refreshPoll();},1000);
  return ()=>{closed=true;clearInterval(timer);if(!session)stop();};
}

export function liveContent(ctx,select){
  const room=ctx.state.broadcast.liveId,account=ctx.bot.accountId;
  if(!room||ctx.state.broadcast.mode==='livecall')return;
  const key='jun.bbang.content.'+account+'.'+room;
  let id=pending?.account===account?pending.id:null;
  const fresh=!!id;
  if(!id&&ctx.state.broadcast.mode==='content')id=ctx.state.broadcast.sheetId;
  try{id||=sessionStorage.getItem(key);}catch{}
  if(!id)return;
  pending=null;
  try{sessionStorage.setItem(key,id);}catch{}
  $('.liveGrid').classList.add('withContent');
  $('#progress .tabs').insertAdjacentHTML('afterbegin','<button data-tab="3">콘텐츠</button>');
  $('#side').insertAdjacentHTML('afterbegin','<section class="cueRun"></section>');
  const host=$('.cueRun');
  $('[data-tab="3"]').onclick=()=>select(3);select(3);
  let loading=false,stop,dead=false,failed=false;
  const valid=()=>!dead&&ctx.active()&&ctx.current().state.broadcast.liveId===room&&ctx.current().bot.accountId===account;
  async function update(){
    if(!valid()||loading||stop||failed||ctx.current().state.broadcast.state!=='streaming'||!ctx.current().connected)return;
    loading=true;
    try{
      if(sameSession(applying,{room,account}))await applying.done;
      if(!valid())return;
      const {doc,live}=await cue();
      if(!valid())return;
      const sheet=doc.sheets.find(s=>s.id===id);
      if(!sheet?.steps.length||live.liveId!==room)throw Error('콘텐츠와 방송 연결을 확인해 주세요.');
      stop=runSheet(host,sheet,valid,async(s,op)=>{
        if(!ctx.current().connected||ctx.current().state.broadcast.state!=='streaming')throw Error('방송 연결을 확인해 주세요.');
        if(op==='status'){
          const status=await cue('/live');
          if(status.liveId!==room)throw Error('방송이 바뀌었어요.');
          return status;
        }
        if(op==='read')return cue('/poll');
        return op==='close'?cue('/poll/close?liveId='+room+'&stepId='+encodeURIComponent(s.id),{}):cue('/apply',{sheetId:id,stepId:s.id,liveId:room,resend:op});
      },!fresh&&live.onAir?.sheetId===id?live.onAir:null,{room,account});
    }catch(e){
      if(valid()){failed=true;host.innerHTML=esc(e.message)+button('retry','다시 시도');$('button',host).onclick=()=>{failed=false;void update();};}
    }finally{loading=false;}
  }
  return {update,dispose(){dead=true;stop?.();}};
}

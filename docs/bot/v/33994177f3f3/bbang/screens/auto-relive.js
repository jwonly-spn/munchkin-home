// 자동 리방(2026-12-22): 몇 시부터 몇 시까지를 정하면 그동안 방송이 끝날 때마다 10분 뒤 다시 켜고, 끝 시각에 방송을 끝낸다.
//    무엇을 켤지(플리만·녹방만·번갈아)와 첫 방송(저절로·내가), 마이크 끄고 켜기를 고른다. 차례 셈은 엔진(auto-relive.mjs)이 한다.
//  · reliveSetup(ctx,draft,change): 방송 준비 → 콘텐츠 방송 → [자동 리방] 칸(ready.js 가 끼운다)
//  · syncRelive(ctx): 상태를 새로 읽을 때마다 부른다 — 어느 메뉴에서나 보이는 남은 시간 띠와 설정 칸을 맞춘다(shell.js)
//  · confirmRelive(title,text): 방송을 직접 끝낼 때 [10분 뒤 다시 켜기] · [이제 그만하기]
import {look,withJosa} from '../look-name.js';
import {api} from '../api.js';
import {ico} from '../icons.js';
import {airReplay, tendReplay} from './replay.js';
import {$, dialog, esc, label, notify, toggle} from '../ui/common.js';

const clock=ms=>{const s=Math.ceil(ms/1000);return (s>=3600?Math.floor(s/3600)+':'+String(Math.floor(s%3600/60)).padStart(2,'0'):Math.floor(s/60))+':'+String(s%60).padStart(2,'0');};

// 띠에 보일 말 {text, sub, now, tone}. 보일 것이 없으면 null.
export function bandOf(state){
  const relive=state?.autoRelive,run=relive?.run;
  const live=state?.broadcast?.state==='streaming',ending=live&&relive?.on&&relive.endMs!==null&&relive.endMs<=600000?clock(relive.endMs):'';
  // 저절로 켠 방송은 마이크가 꺼져 있다: 켤 때까지 크게 보여 준다
  if(live&&state.inputMixer?.micQuiet)
    return {text:'마이크가 꺼져 있어요',sub:'내 목소리는 방송에 나가지 않아요'+(ending?' · '+ending+' 뒤에 방송을 끝내요':''),now:'마이크 켜기',op:'mic',off:null,tone:'ask'};
  // 끝 시각 10분 전부터는 방송을 끝낸다고 미리 보여 준다
  if(!run&&ending)return {text:'뒤에 방송을 끝내요',left:ending,first:true,sub:'자동 리방 끝 시각이에요',now:'',off:'끝내지 않기',tone:'ask'};
  if(!run&&relive?.on&&state.broadcast?.state==='idle')
    return {text:'방송을 켜면 자동 리방이 이어받아요',sub:when(relive.fromAt)+'부터 '+when(relive.toAt)+'까지',now:'',tone:'wait'};
  if(!run||['streaming','starting','stopping'].includes(state.broadcast?.state)&&run.phase!=='start')return null;
  const name=(run.title?`‘${run.title}’`:'')+({list:' 플리 방송',replay:' 녹방 방송'}[relive.next?.[0]?.kind]||'');
  if(run.phase==='start')return {text:run.first?'방송을 켜고 있어요':'방송을 다시 켜고 있어요',sub:name,now:'켜는 중',busy:true,tone:'wait'};
  if(run.phase==='ask')return {text:run.first?'시작 시각이 지났어요. 지금 켤까요?':'방송이 끝나고 시간이 지났어요. 지금 다시 켤까요?',sub:name,now:'지금 켜기',tone:'ask'};
  if(run.needPlus)return {text:'방송을 다시 켜지 않았어요',sub:run.why||'',now:'이용권 보기',op:'plan',tone:'ask'};
  if(run.phase==='stopped')return {text:'방송을 다시 켜지 못했어요',sub:run.why||'',now:'다시 켜 보기',tone:'bad'};
  const left=clock(run.leftMs);
  if(run.leftMs<=0)return {text:'곧 방송을 다시 켜요',sub:run.why||name,now:'지금 켜기',tone:'wait'};
  return run.tries?{text:'켜지 못해서 다시 해 볼게요',left,sub:`${run.tries}번째 다시 · ${run.why||''}`,now:'지금 켜기',tone:'ask'}
    :{text:run.first?'뒤에 방송을 켜요':'뒤에 방송을 다시 켜요',left,first:true,sub:name,now:'지금 켜기',tone:'wait'};
}

// 자동 리방이 끄고 시작한 마이크를 켠다. DJ 가 음소거해 둔 마이크면 그것도 푼다
export async function openMic(state){
  await api('/api/input-mixer',{micQuiet:false,liveId:state.broadcast.liveId});
  if(state.inputMixer.settings.micMuted)await api('/api/input-mixer',{micMuted:false});
  notify('마이크를 켰어요.');
}
// 방송 화면의 신청곡 칸: 신청곡이 없을 때 나오는 쉬는 노래도 같은 자리에 보이고, 멈춤·다음 곡도 그대로 눌러요.
export const restSong=(data,rest)=>({...data,playing:{id:'loop:'+rest.id,title:rest.title||'쉬는 노래',artist:rest.channel||'',rest:true,yt:{duration:rest.dur,position:rest.pos}}});
// 방송 끄기 주소. [이제 그만하기]면 자동 리방도 같이 끈다
export const stopPath=(liveId,yes)=>'/api/stop'+(liveId?'?liveId='+liveId:'')+(yes==='off'?(liveId?'&':'?')+'relive=off':'');
let band,acting=false;
async function act(ctx,action){
  if(acting)return;
  acting=true;paintBand(ctx);
  try{
    if(action==='mic')await openMic(ctx.state);
    else{
      const view=await api('/api/auto-relive',{action});
      if(ctx.state)ctx.state.autoRelive=view;
    }
    if(action==='off')notify('자동 리방을 껐어요. 다시 쓰려면 방송 준비의 콘텐츠 방송에서 시작해 주세요.');
  }catch(e){notify(e.message);}
  finally{
    acting=false;
    await ctx.refresh().catch(()=>{});
    syncRelive(ctx);
  }
}
function paintBand(ctx){
  const main=$('#app>main'),view=ctx.connected||ctx.state?.autoRelive?.run?bandOf(ctx.state):null;
  if(!view||!main){band?.remove();band=null;return;}
  if(!band){
    band=document.createElement('div');
    band.id='reliveBand';band.setAttribute('role','region');band.setAttribute('aria-label','자동 리방');
    band.innerHTML=`<span class="reliveMark">${ico('Radio')}</span><p><b class="reliveLeft"></b><span class="reliveText"></span><small></small></p>
      <span class="sr-only" role="status"></span><button class="primary reliveNow" data-op="now"></button><button class="soft" data-op="off">그만하기</button>`;
    band.onclick=e=>{const op=e.target.closest('[data-op]')?.dataset.op;if(op==='plan')ctx.navigate('settings','5');else if(op)void act(ctx,op);};
  }
  if(band.nextElementSibling!==main)main.before(band);
  const put=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
  band.dataset.tone=view.tone;
  band.classList.toggle('leftFirst',!!view.first);
  put($('.reliveLeft',band),view.left||'');put($('.reliveText',band),view.text);put($('small',band),view.sub);
  // 화면 읽기 프로그램에는 1초마다 읽지 않고 모습이 바뀔 때만 알린다
  put($('[role=status]',band),(view.first?'조금 ':'')+view.text);
  const now=$('.reliveNow',band);
  now.dataset.op=view.op||'now';
  put(now,view.now);now.hidden=!view.now;now.disabled=acting||!!view.busy;
  const off=$('[data-op=off]',band);put(off,view.off||'그만하기');off.hidden=view.off===null;off.disabled=acting;
}

const when=at=>{
  const d=new Date(at),day=Math.round((new Date(d).setHours(0,0,0,0)-new Date().setHours(0,0,0,0))/864e5);
  return ({'-1':'어제','0':'오늘','1':'내일'}[day]??d.getDate()+'일')+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
};
// 자동 리방이 켠 녹방 방송이면 고른 녹방을 튼다(어느 메뉴에 있어도). 못 읽으면 5초 뒤 다시 한다.
let aired='',airAt=0;
function airRecording(ctx){
  const state=ctx.state,request=state?.autoRelive?.request,ids=state?.autoRelive?.replays;
  tendReplay(state);
  if(!request||!ids?.length||state.broadcast.replayRequest!==request||aired===request||Date.now()<airAt||!ctx.connected||!ctx.bot.plus)return;
  aired=request;
  airReplay(ctx,ids,request).catch(e=>{aired='';airAt=Date.now()+5000;notify('녹방을 틀지 못했어요. '+e.message);});
}
let panel;
export function syncRelive(ctx){
  paintBand(ctx);airRecording(ctx);
  if(panel&&!panel.box.isConnected)panel=null;
  panel?.sync();
}

export function confirmRelive(title,text){
  const lines=String(text??'').split('\n').map(line=>`<p>${esc(line)}</p>`).join('');
  const box=dialog(title,`${lines}<div class="buttons reliveEnd"><button class="primary" data-end="again">10분 뒤 다시 켜기</button>
    <button class="danger" data-end="off">이제 그만하기</button><button class="soft" data-end="" autofocus>방송 계속하기</button></div>`);
  $('.reliveEnd',box).onclick=e=>{const b=e.target.closest('[data-end]');if(b)box.close(b.dataset.end);};
  return new Promise(resolve=>box.addEventListener('close',()=>resolve(['again','off'].includes(box.returnValue)?box.returnValue:null),{once:true}));
}

// '22:00'~'06:00' → 가장 가까운 끝 시각과 그 앞의 시작 시각(엔진 windowOf 와 같다)
function windowOf(from,to){
  const at=(text,day)=>{const d=new Date();d.setDate(d.getDate()+day);d.setHours(...text.split(':').map(Number),0,0);return d.getTime();};
  const day=at(to,0)>Date.now()?0:1;
  return {fromAt:at(from,from<to?day:day-1),toAt:at(to,day)};
}
const keepKey=id=>'jun.bbang.relive.'+id,CLOCK=/^\d\d:\d\d$/;
const KINDS=[['list','플리 방송'],['replay','녹방'],['mix','번갈아']];
const nth=n=>Array.from({length:9},(_,i)=>`<option ${i+1===n?'selected':''}>${i+1}</option>`).join('');
let back=null; // [노래 넣으러 가기]로 나갔다 온 계정: 돌아오면 이 칸을 다시 연다
export function reliveSetup(ctx,draft,change){
  const box=document.createElement('section'),id=ctx.bot.accountId,view=()=>ctx.current().state?.autoRelive;
  const c={from:'',to:'',first:'auto',kind:'list',replays:[],replayRuns:1,listRuns:1,lead:'replay',micOff:true};
  try{
    const kept=JSON.parse(localStorage.getItem(keepKey(id)))||{};
    for(const k of ['from','to'])if(CLOCK.test(kept[k]))c[k]=kept[k];
    if(kept.first==='self')c.first='self';
    if(KINDS.some(([k])=>k===kept.kind))c.kind=kept.kind;
    if(Array.isArray(kept.replays))c.replays=[...new Set(kept.replays.filter(Number.isSafeInteger))].slice(0,50);
    for(const k of ['replayRuns','listRuns'])if(Number.isInteger(kept[k])&&kept[k]>0&&kept[k]<10)c[k]=kept[k];
    if(kept.lead==='list')c.lead='list';
    c.micOff=kept.micOff!==false;c.last=kept.last===true;
  }catch{}
  // 처음에는 지금부터 세 시간을 채워 둔다. 손대거나 시작하기 전에는 기억하지 않는다(내일의 어제 시각이 되지 않게).
  let mine=!!(c.from&&c.to);
  if(!mine){const at=ms=>new Date(ms).toTimeString().slice(0,5),t=Math.floor(Date.now()/600000)*600000;c.from=at(t);c.to=at(t+10800000);}
  box.id='relivePanel';box.className='pane';box.hidden=true;
  box.innerHTML=`<h3>자동 리방 ${label('PLUS')}</h3>
    <div class="reliveTime"><input id="reliveFrom" type="time" aria-label="시작 시각" value="${c.from}"><span>부터</span><input id="reliveTo" type="time" aria-label="끝 시각" value="${c.to}"><span>까지</span></div>
    <div class="reliveKind" role="group" aria-label="무엇을 켤까요?">${KINDS.map(([k,name])=>`<button type="button" data-kind="${k}">${name}</button>`).join('')}</div>
    <div class="reliveMix"></div>
    <div class="reliveReplays" id="reliveReplays" tabindex="-1"></div>
    <div class="reliveSongs"><p>플리 방송에서는 신청곡 자동 재생이 켜져요.\n신청곡이 없으면 미리 넣어 둔 노래가 나가요.</p><button type="button" data-songs></button></div>
    <div class="reliveFirst" role="group" aria-label="첫 방송"><button type="button" data-first="auto"></button><button type="button" data-first="self">내가 켤게요</button></div>
    <div class="reliveMic">${toggle('reliveMicOff','마이크는 끄고 방송 켜기',c.micOff)}<p class="reliveNoMic" hidden><span></span><button type="button" class="soft" id="reliveMicFix"></button></p></div>
    <p class="reliveSaid" role="status"></p><ol class="reliveNext" aria-label="켜질 차례"></ol>`;
  $('#replayPanel').before(box);
  const at=(q)=>$(q,box),from=at('#reliveFrom'),to=at('#reliveTo');
  let rows=null,rowsFail='',songs=null,fixing=false;
  const withReplay=()=>c.kind!=='list',withList=()=>c.kind!=='replay';
  const timed=()=>c.from&&c.to&&c.from!==c.to?windowOf(c.from,c.to):null;
  const later=()=>{const w=timed();return !!w&&w.fromAt>Date.now();};
  const locked=()=>view()?.locked===true;
  // 마이크만 끄고 방송할 수 없는 소리 설정이면 [까닭, 단추 이름, 고칠 값]
  function micProblem(){
    const m=ctx.current().state?.inputMixer?.settings;
    if(!c.micOff||!m)return null;
    if(m.mode!=='split')return ['지금 방송모드에서는 마이크만 끌 수 없어요.','마이크 + PC로 바꾸기',{mode:'split',pcEnabled:true,pcMuted:false,...(m.pcVolume?{}:{pcVolume:70})}];
    if(!m.pcEnabled||m.pcMuted||!m.pcVolume)return ['PC 소리가 꺼져 있어서 노래와 녹방이 들리지 않아요.','PC 소리 켜기',{pcEnabled:true,pcMuted:false,...(m.pcVolume?{}:{pcVolume:70})}];
    return null;
  }
  function problem(){
    if(locked())return ''; // 시작을 누르면 이용권 안내로 간다
    if(!c.from||!c.to)return '몇 시부터 몇 시까지 할지 정해 주세요';
    if(c.from===c.to)return '시작 시각과 끝 시각을 다르게 정해 주세요';
    if(draft.type===1)return '팬 공개 방송은 자동 리방을 쓸 수 없어요';
    if(withReplay()&&!c.replays.length)return '녹방을 하나 이상 골라 주세요';
    if(micProblem())return micProblem()[0];
    return '';
  }
  const fix=()=>!c.from||!c.to||c.from===c.to?(c.from?'reliveTo':'reliveFrom'):withReplay()&&!c.replays.length?'reliveReplays':'reliveMicFix';
  const buttonText=()=>!later()?'자동 리방 시작':c.first==='auto'?'자동 리방 예약':'자동 리방 켜기';
  const nameOf=n=>{const r=rows?.find(x=>x.id===n);return r?r.name||r.title:'녹방';};
  const put=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
  const html=(el,text)=>{if(el.dataset.was!==text){el.dataset.was=text;el.innerHTML=text;}};
  // 앞으로 켤 방송 넷(엔진 upcoming 과 같은 셈)
  function order(){
    const first=c.lead==='replay'?c.replayRuns:c.listRuns,round=c.replayRuns+c.listRuns;let clip=0;
    return Array.from({length:4},(_,i)=>{
      const kind=c.kind!=='mix'?c.kind:i%round<first?c.lead:c.lead==='replay'?'list':'replay';
      return kind==='list'?'플리':c.replays.length?`녹방 ‘${nameOf(c.replays[clip++%c.replays.length])}’`:'녹방';
    });
  }
  function paint(){
    const w=timed(),wait=later();
    for(const b of box.querySelectorAll('[data-kind]'))b.setAttribute('aria-pressed',b.dataset.kind===c.kind);
    for(const b of box.querySelectorAll('[data-first]'))b.setAttribute('aria-pressed',b.dataset.first===c.first);
    at('.reliveFirst').hidden=!wait;
    if(wait)put(at('[data-first=auto]'),when(w.fromAt)+'에 저절로 켜기');
    at('.reliveMix').hidden=c.kind!=='mix';at('.reliveReplays').hidden=!withReplay();at('.reliveSongs').hidden=!withList();
    const part=k=>k==='replay'?`<label>녹방 <select data-runs="replayRuns" aria-label="녹방 횟수">${nth(c.replayRuns)}</select>번</label>`:`<label>플리 <select data-runs="listRuns" aria-label="플리 횟수">${nth(c.listRuns)}</select>번</label>`;
    html(at('.reliveMix'),part(c.lead)+'<span aria-hidden="true">→</span>'+part(c.lead==='replay'?'list':'replay')+'<button type="button" class="soft" data-swap>순서 바꾸기</button>');
    if(withReplay())paintReplays();
    const put2=at('[data-songs]');
    put(put2,songs===null?'노래 넣으러 가기':songs?`넣어 둔 노래 ${songs}곡 · 더 넣기`:'넣어 둔 노래가 없어요 · 노래 넣으러 가기');
    put2.className=songs===0?'primary':'soft';
    const no=micProblem();
    at('.reliveNoMic').hidden=!no;
    if(no){put(at('.reliveNoMic span'),no[0]);put(at('#reliveMicFix'),no[1]);at('#reliveMicFix').disabled=fixing;}
    put(at('.reliveSaid'),!w?'이 시간 동안 방송이 끝나면 10분 뒤 다시 켜요.':
      (!wait?'누르면 바로 방송을 켜요.':c.first==='auto'?when(w.fromAt)+'에 방송이 저절로 켜져요.':'방송을 직접 켜면 그 방송부터 이어받아요.')+'\n방송이 끝나면 10분 뒤 다시 켜고, '+when(w.toAt)+'에 끝내요.');
    const turns=order();
    at('.reliveNext').hidden=!withReplay()||!c.replays.length;
    html(at('.reliveNext'),turns.map((t,i)=>`<li class="cut">${esc((i?'':'첫 방송 ')+t)}</li>`).join(''));
    const start=$('#start');
    if(!box.hidden&&start&&!start.textContent.includes(buttonText()))start.innerHTML=ico('Radio')+' '+buttonText();
  }
  function paintReplays(){
    const list=at('.reliveReplays');
    if(!rows)return html(list,`<p>${esc(rowsFail||'녹방을 불러오는 중이에요.')}</p>`);
    if(!rows.length)return html(list,'<p>남긴 녹방이 없어요.\n방송을 한 번 하면 녹방이 저절로 남아요.</p>');
    const line=(r,i)=>`<li data-id="${r.id}"${i<0?'':' class="on"'}><button type="button" data-pick aria-pressed="${i>=0}"><b>${i<0?'＋':i+1}</b><span class="cut">${esc(r.name||r.title)}<small>${new Date(r.startedAt).toLocaleDateString('ko-KR',{month:'long',day:'numeric'})} · ${clock(r.length)}${r.audio?'':' · 소리 없음'}</small></span></button>${
      i<0?'':`<button type="button" data-move="-1" aria-label="앞으로" ${i?'':'disabled'}>↑</button><button type="button" data-move="1" aria-label="뒤로" ${i<c.replays.length-1?'':'disabled'}>↓</button>`}</li>`;
    html(list,'<p>누른 차례대로 틀어요.</p><ul>'+[...c.replays.map((n,i)=>line(rows.find(r=>r.id===n),i)),...rows.filter(r=>!c.replays.includes(r.id)).map(r=>line(r,-1))].join('')+'</ul>');
  }
  const keep=()=>{try{localStorage.setItem(keepKey(id),JSON.stringify(mine?c:{...c,from:'',to:''}));}catch{}};
  const changed=()=>{
    keep();
    paint();change();
  };
  async function load(){
    if(locked())return;
    const jobs=[api('/api/bot/f/songs/state').then(s=>{songs=Number.isInteger(s.loop?.count)?s.loop.count-(s.loop.bad||0):null;}).catch(()=>{songs=null;})];
    jobs.push(api('/api/recordings').then(r=>{
      rows=r.recordings.filter(x=>!x.live&&x.length>0);rowsFail='';
      c.replays=c.replays.filter(n=>rows.some(x=>x.id===n)); // 지운 녹방은 뺀다
    }).catch(e=>{rowsFail=e.message;}));
    await Promise.all(jobs);
    if(ctx.active()&&!box.hidden){paint();change();}
  }
  from.oninput=()=>{mine=true;c.from=from.value;changed();};to.oninput=()=>{mine=true;c.to=to.value;changed();};
  at('#reliveMicOff').onchange=e=>{c.micOff=e.target.checked;changed();};
  box.addEventListener('change',e=>{const k=e.target.dataset.runs;if(k){c[k]=Number(e.target.value);changed();at(`[data-runs="${k}"]`)?.focus();}});
  box.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const row=b.closest('[data-id]'),n=Number(row?.dataset.id),i=c.replays.indexOf(n);
    if(b.dataset.kind)c.kind=b.dataset.kind;
    else if(b.dataset.first)c.first=b.dataset.first;
    else if('swap' in b.dataset)c.lead=c.lead==='replay'?'list':'replay';
    else if('pick' in b.dataset){if(i>=0)c.replays.splice(i,1);else if(c.replays.length<50)c.replays.push(n);}
    else if(b.dataset.move){const j=i+Number(b.dataset.move);[c.replays[i],c.replays[j]]=[c.replays[j],c.replays[i]];}
    else if('songs' in b.dataset){back=id;try{sessionStorage.setItem('jun.bbang.songs.show','loop');}catch{}return void ctx.navigate('play','songs');}
    else if(b.id==='reliveMicFix'){
      const no=micProblem();if(!no||fixing)return;
      fixing=true;paint();
      return void api('/api/input-mixer',no[2]).then(()=>ctx.refresh()).catch(x=>notify(x.message)).finally(()=>{fixing=false;if(ctx.active()){paint();change();}});
    }else return;
    changed();
    if(row&&n)((b.dataset.move&&at(`[data-id="${n}"] [data-move="${b.dataset.move}"]:not(:disabled)`))||at(`[data-id="${n}"] [data-pick]`))?.focus();
  });
  paint();
  panel={box,sync:()=>{if(ctx.active()&&!box.hidden)paint();}};
  const wanted=back===id;back=null;
  return {problem,fix,later,locked,label:buttonText,wanted,
    last:()=>c.last===true,remember(on){if((c.last===true)!==on){c.last=on;keep();}}, // 지난번에 자동 리방을 골랐으면 방송 준비를 열 때 바로 이 칸이 보인다
    open(on){box.hidden=!on;if(on){paint();void load();}},
    async start(body){
      const picture=ctx.current().state.backgrounds?.find(p=>p.selected)?.id??null;
      mine=true;keep();
      const {from,to,first,micOff,last,...plan}=c;
      const v=await api('/api/auto-relive',{from,to,first,micOff,plan,body,picture});
      if(ctx.state)ctx.state.autoRelive=v;
      const on=!!v.now;
      if(!on)notify(v.run?when(v.fromAt)+`에 방송이 켜져요. 그때까지 ${withJosa(look.full,'를')} 켜 두세요.`:'자동 리방을 켰어요. 방송을 켜면 이어받아요.');
      return on; // 지금 방송이 켜졌으면 true
    }};
}

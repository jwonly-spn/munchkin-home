// 무무를 처음 켠 DJ에게 한 화면에 질문 하나씩 묻는 안내(2026-12-22 · 0.1.24 다시 설계).
//  ⓪ 인사 → ① 마이크 → ② 누가 답할까요 → ③ 들어오면 → ④ 좋아요 → ⑤ 후원 → ⑥ 제목 · 사진 → ⑦ 방송은 이렇게 켜요.
//  고르면 바뀐 그림을 잠깐 보여 주고 저절로 다음으로 가요. ‹로 돌아왔거나 그사이 다른 것을 고르고 고치면 [다음]을 기다려요.
//  안내는 방송을 켜지 않아요. 넘어간 질문은 저장된 값을 건드리지 않고, 처음이면 엔진의 기본 반응이 그대로 나가요.
//  저절로 뜨는 때는 setup.js firstSetup 이 정해요(무무를 처음 쓰는 계정만). 다시 보기: 문제가 있나요? → 처음 방송 켜기.
import {api,addBackground,readState} from '../api.js';
import {ico} from '../icons.js';
import {$,dialog,esc} from '../ui/common.js';
import {readLastTitle} from '../../preset-store.js';
import {THANK_DEFAULTS,thanksReady} from '../thank-defaults.js';
import {source} from './backgrounds.js';
import {sayBox,sayText,canonical} from './say-box.js';
import {guideArt} from './first-live-art.js';

const PAGES=['hello','mic','account','join','like','gift','cover','start'];
const TITLE_MAX=30, PHOTOS=6, READ_MS=200, HEARD_MS=1200, IDEA_MS=1200, ACCOUNT_MS=600, SETTLE_MS=350, QUIET_MS=7000, HEARD=.0018, LOUD=.98;
const placeKey=id=>'jun.bbang.first.'+id;
// 봇이 할 말 세 가지. group·field: 봇 화면의 같은 칸 · base: 비워 두면 엔진이 쓰는 기본 글(live-bot.mjs defaults · thank-defaults.js)
export const SAY={
  join:{title:'청취자가 들어오면 뭐라고 할까요?',group:'autoSettings',field:'join',tokens:['nickname'],event:'님이 들어왔어요',base:'{nickname}님, 첫 방문 반가워요!',
    ideas:['{nickname}님 어서 오세요! 같이 이야기해요!','{nickname}님 반가워요!','{nickname}님 잘 오셨어요! 편하게 놀다 가요.']},
  like:{title:'좋아요를 누르면 뭐라고 할까요?',group:'thankSettings',field:'like',tokens:['nickname'],event:'님이 좋아요를 눌렀어요',base:canonical(THANK_DEFAULTS.like),
    ideas:['{nickname}님 좋아요 고마워요!','{nickname}님 덕분에 힘이 나요!','{nickname}님 좋아요 잘 받았어요!']},
  gift:{title:'후원을 받으면 뭐라고 할까요?',group:'thankSettings',field:'gift',tokens:['nickname','count'],event:'님이 50스푼을 보냈어요',base:'{nickname}님, {count}스푼 고마워요!',
    ideas:['{nickname}님 {count}스푼 고마워요! 덕분에 힘이 나요.','{nickname}님 {count}스푼 감사해요!','{nickname}님 {count}스푼 덕분에 완전 즐거워요!']}
};
const basicRow=r=>r&&!r.tag&&!r.planLevel&&!Object.keys(r).some(k=>k.startsWith('gift')&&r[k]);
const rowText=r=>String(r?.text??r?.response??'').trim();
/** 지금 저장된 말. text: 적어 둔 글('' 이면 기본 글이 나가요) · base: 비웠을 때 나가는 글 · on: 지금 켜져 있는지 */
export function readSaved(kind,{settings,defaults,quick},untouched){
  const s=SAY[kind],rows={...defaults?.[s.group],...settings?.[s.group]}[s.field]||[];
  const row=rows.find(r=>basicRow(r)&&rowText(r)&&r.enabled!==false)||rows.find(r=>basicRow(r)&&rowText(r));
  const ready=kind==='join'?!!quick?.greeting:kind==='gift'?!!quick?.thanks:thanksReady(quick);
  const text=canonical(row?rowText(row):untouched||kind==='like'?'':kind==='join'?quick?.first:quick?.thank).trim();
  return {text:text===s.base?'':text,base:s.base,on:row&&!untouched?row.enabled!==false&&(ready||kind!=='like'):ready};
}
/** 고친 말 한 가지만 바꾼 설정 묶음. 다른 줄과 다른 칸은 그대로예요. */
export function withSaved(kind,{settings,defaults},text){
  const s=SAY[kind],config={...defaults?.[s.group],...settings?.[s.group]},rows=[...(config[s.field]||[])];
  // 화면에 보여 준 줄(readSaved)과 같은 줄을 고쳐요
  const pick=[r=>rowText(r)&&r.enabled!==false,r=>rowText(r),r=>r.enabled!==false,()=>true].find(f=>rows.some(r=>basicRow(r)&&f(r)));
  const at=pick?rows.findIndex(r=>basicRow(r)&&pick(r)):-1;
  if(at<0)rows.unshift({text,enabled:true});else{const {response,...row}=rows[at];rows[at]={...row,text,enabled:true};}
  return {[s.group]:{...config,[s.field]:rows}};
}

// 이 PC에서 무무를 처음 쓰는 사람인지: 처음 설정을 마쳤거나 하던 중이거나, 방송한 적이 있으면 아니에요.
export function newcomer(storage){
  try{
    if(storage.getItem('jun.bbang.guide.done')||readLastTitle(storage))return false;
    for(let i=0;i<storage.length;i++)if(storage.key(i).startsWith('jun.bbang.setup.'))return false;
    return true;
  }catch{return false;}
}
// 비어 있을 때만 채우는 방제. 닉네임이 길면 뒤를 줄여 30자 안에 맞춰요.
export function firstTitle(nickname){
  const tail='의 방송',name=[...String(nickname??'').trim()];
  if(!name.length)return '오늘의 방송';
  let text=name.join('');
  while((text+tail).length>TITLE_MAX){name.pop();text=name.join('').trimEnd();}
  return text+tail;
}
// 저장한 마이크 → 이름이 마이크 같은 것 → 맨 앞. 가상 장치 · PC 소리 되돌림은 뒤로 미뤄요.
export function firstDevice(devices,saved=''){
  if(devices.includes(saved))return saved;
  const loop=/스테레오 믹스|stereo mix|what u hear|virtual|cable|voicemeeter|가상/i;
  const real=devices.filter(d=>!loop.test(d));
  return real.find(d=>/마이크|mic|헤드셋|headset/i.test(d))||real[0]||devices[0]||'';
}
// 지금 마이크 소리 한 번 읽은 값 → 화면에 보일 것
/** 마이크 확인이 실패하면 쉬는 시간: 2초 → 3초 → … → 5초. 마이크를 다시 고르거나 찾으면 처음부터 바로 해요. */
export const checkWait=fails=>Math.min(5000,1000+fails*1000);
export function micReading(state,device,startedAt){
  const m=state?.inputMixer,c=state?.audioCheck;
  if(!m||!device)return {kind:'wait',peak:0};
  const split=m.settings.mode==='split';
  if(split&&(m.settings.micMuted||m.settings.micVolume===0))return {kind:'muted',peak:0};
  const ready=split?m.active&&!m.preparing&&!m.micMissing&&m.device===device:c?.device===device&&c.state==='done'&&c.checkedAt>=startedAt;
  if(!ready)return {kind:'wait',peak:0,idle:split?!m.active&&!m.preparing:c?.state!=='checking'};
  const raw=split?m.micPeak:Number.isFinite(c.peakDb)?10**(c.peakDb/20):0,peak=Number.isFinite(raw)?raw:0;
  return {kind:peak>=LOUD?'loud':peak>HEARD&&(split||c.audible)?'ok':'quiet',peak,idle:!split};
}

export function firstLive(ctx,screen,{finish=()=>{},onclose=()=>{}}={}){
  const global=ctx.current?.()||ctx,id=global.bot.accountId,draft=screen.draft;
  const box=dialog('처음 방송 켜기','<div class="flArt" aria-hidden="true"></div><div class="flBody"></div>','firstLive');
  box.insertAdjacentHTML('afterbegin',`<header class="flHead"><button type="button" class="plain icon" data-fl="back" aria-label="뒤로">${ico('ChevronLeft')}</button><div class="flBar" role="progressbar" aria-label="안내 진행" aria-valuemin="0" aria-valuemax="${PAGES.length-1}"><i></i></div><button type="button" class="plain" data-fl="later">나중에 하기</button></header>`);
  const body=$('.flBody',box),q=s=>$(s,box);
  const alive=()=>box.isConnected&&box.open&&screen.active()&&global.bot.accountId===id;
  let step=0,round=0,devices=null,timer,busy=false,heard=false,note='',done=false,saved=null,say=null,typed='',account=null,title='',auto=0,autoOk=true,drawnAt=0;
  try{step=Math.min(PAGES.length-1,Math.max(0,Number(sessionStorage.getItem(placeKey(id))??localStorage.getItem(placeKey(id)))||0));}catch{}
  const place=n=>{try{if(n)localStorage.setItem(placeKey(id),n);else localStorage.removeItem(placeKey(id));}catch{}};
  const error=text=>{const e=q('.flError');if(e)e.textContent=text||'';};
  const me=()=>global.state?.bridge?.account||{},nickname=()=>me().nickname||'';
  const photos=()=>global.state?.backgrounds||[];
  const cover=()=>photos().find(p=>p.selected);
  const src=p=>source(p,'image');
  const micOk=()=>!!devices?.includes(draft.device);
  const art=guideArt(q('.flArt'));

  const BLANK='지금 안 골라도 돼요.<br>비워 두면 기본 반응이 나가요.';
  const foot=(next,small='')=>`<p class="flError" role="alert"></p><footer class="flFoot"><button type="button" class="primary" data-fl="next">${next}</button>${small?`<p>${small}</p>`:''}</footer>`;
  const DEFAULT='기본으로 할게요';
  const nextLabel=chosen=>{const b=q('[data-fl=next]'),t=chosen?'다음':DEFAULT;if(b.textContent!==t)b.textContent=t;};
  // 저절로 넘어가기: 한 장면에 한 번만 걸고, 다른 것을 누르거나 고치면 그 장면에서는 더 걸지 않아요.
  const stay=()=>{clearTimeout(auto);auto=0;autoOk=false;};
  function advance(ms){
    if(auto)return stay();
    if(!autoOk)return;
    const turn=round;
    auto=setTimeout(()=>{auto=0;autoOk=false;if(alive()&&turn===round&&!document.querySelector('dialog[open]:not(.firstLive)'))void work(next);},ms);
  }

  function draw(way=1,focus=true){
    clearInterval(timer);clearTimeout(auto);auto=0;autoOk=way>0;round++;say=null;drawnAt=Date.now();
    const key=PAGES[step];
    box.dataset.page=key;
    q('.flHead [data-fl=back]').disabled=!step;
    const bar=q('.flHead .flBar');bar.setAttribute('aria-valuenow',step);$('i',bar).style.transform=`scaleX(${step/(PAGES.length-1)})`;
    body.innerHTML=`<section class="flStep" data-way="${way}">${pages[key]()}</section>`;
    error(note);note='';box.scrollTop=0;
    art.show(key,{name:nickname(),avatar:me().avatar||me().profileUrl||''});
    if(focus)q('.flStep h2').focus({preventScroll:true});
    after[key]?.();
    if(step)place(step);
  }
  const pages={
    hello:()=>`<h2 tabindex="-1">반가워요!<br>방송 준비, 잠깐이면 돼요</h2><p class="flSub">질문 몇 개만 같이 볼게요.<br>모르는 것은 넘어가도 돼요.</p>${foot('시작하기')}`,
    mic:()=>`<h2 tabindex="-1">마이크에 대고 ‘아’ 해 보세요</h2>
      <div class="flMeter" data-kind="wait"><b role="status">소리를 기다리고 있어요</b><span class="flBar" role="meter" aria-label="마이크 소리 크기" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></span></div>
      <div class="between flLine"><h3>지금 쓰는 마이크</h3><button type="button" class="plain" data-fl="rescan">다시 찾기</button></div>
      <div class="flMics" role="group" aria-label="마이크 고르기"><p class="flWait">마이크를 찾고 있어요</p></div>
      <button type="button" class="plain flHelp" data-fl="help" hidden>마이크가 안 잡히나요? 도움 받기</button>${foot('다음','마이크는 나중에 방송 준비에서도 고를 수 있어요.')}`,
    account:()=>{
      const pick=(key,name,desc)=>`<button type="button" data-account="${key}" aria-pressed="${account===key}"><b>${name}</b><span>${desc}</span></button>`;
      return `<h2 tabindex="-1">봇 채팅을 누가 치게 할까요?</h2><div class="flPicks" role="group" aria-label="봇이 답할 계정">${pick('self','내 계정',(nickname()?esc(nickname())+' 계정':'지금 로그인한 계정')+'으로 바로 답해요.')}${pick('secondary','부계정','다른 스푼 계정으로 답해요.<br>그 계정을 내 방송의 매니저로 지정해야 해요.')}</div>
        ${foot(DEFAULT,answering()==='off'?'지금은 봇 답이 꺼져 있어요.<br>고르면 켜져요.':'지금 안 골라도 돼요.<br>비워 두면 내 계정으로 답해요.')}`;},
    join:()=>sayPage('join'),like:()=>sayPage('like'),gift:()=>sayPage('gift'),
    cover:()=>{
      const list=photos(),shown=[...list.filter(p=>p.selected),...list.filter(p=>!p.selected)].slice(0,PHOTOS-1);
      return `<h2 tabindex="-1">방송 제목과 사진이에요</h2>
        <label class="flField" for="flTitle"><b>방송 제목</b><small id="flCount"></small></label>
        <input id="flTitle" maxlength="${TITLE_MAX}" autocomplete="off" value="${esc(title)}">
        <div class="flField"><b>방송 사진</b></div>
        <div class="flPhotos" role="group" aria-label="방송 사진 고르기">${shown.map(p=>`<button type="button" data-photo="${esc(p.id)}" aria-pressed="${!!p.selected}" aria-label="${esc(p.name||'사진')}" title="${esc(p.name||'사진')}"><img alt="" src="${esc(src(p))}"></button>`).join('')}
          <button type="button" class="flAdd" data-fl="file">${ico('Plus')}<span>사진 넣기</span></button><input type="file" accept="image/*" hidden></div>
        ${foot('다음','그대로 둬도 돼요.<br>방송 준비에서 언제든 바꿀 수 있어요.')}`;},
    start:()=>`<h2 tabindex="-1">방송은 이렇게 켜요</h2><p class="flSub">방송 준비 화면에서 제목과 사진을 보고<br>[방송 시작]을 누르면 돼요.</p><p class="flError" role="alert"></p><footer class="flFoot flEnd"><button type="button" class="primary" data-fl="next">방송 시작하러 가기</button><button type="button" class="soft" data-fl="end">나중에 하기</button></footer>`
  };
  const sayPage=kind=>{
    const s=SAY[kind];
    return `<h2 tabindex="-1">${s.title}</h2><div class="flSay" data-say="${kind}"></div>
      <div class="flIdeas" role="group" aria-label="추천 글">${s.ideas.map((t,i)=>`<button type="button" class="soft" data-idea="${i}">${esc(sayText(t,{nickname:'하늬',count:50}))}</button>`).join('')}</div>
      ${foot(DEFAULT,BLANK)}`;
  };
  const after={
    mic:()=>void listenMic(round),
    account:()=>paintAccount(),
    join:()=>void openSay('join',round),like:()=>void openSay('like',round),gift:()=>void openSay('gift',round),
    cover:()=>paintTitle(),
    start:()=>{art.set({title:title.trim()||draft.title.trim()||firstTitle(nickname())});art.photo(cover()?src(cover()):'');}
  };
  // ① 마이크
  function drawMics(){
    const list=q('.flMics');if(!list)return;
    list.innerHTML=devices.map((d,i)=>`<button type="button" data-mic="${i}" aria-pressed="${d===draft.device}">${ico('Mic')}<span>${esc(d)}</span>${d===draft.device?ico('Check'):''}</button>`).join('')
      ||'<p class="flWait">마이크를 찾지 못했어요. 마이크를 꽂고 ‘다시 찾기’를 눌러 주세요.</p>';
  }
  async function findMics(turn){
    const result=await api('/api/devices');
    if(!alive()||turn!==round)return false;
    devices=Array.isArray(result?.devices)?result.devices:[];
    const pick=firstDevice(devices,draft.device);
    // 처음 고르는 사람만 대신 골라 줘요. 저장해 둔 마이크가 잠깐 빠진 사람의 설정은 바꾸지 않아요.
    if(pick&&!draft.device){draft.device=pick;screen.apply('device');}
    return true;
  }
  async function listenMic(turn){
    heard=false;
        try{if(!await findMics(turn))return;}
    catch(e){if(alive()&&turn===round){devices=[];drawMics();error(e.message);}return;}
    drawMics();
    if(!devices.length)return paintMic({kind:'none',peak:0});
    if(!micOk())return paintMic({kind:'gone',peak:0});
    let startedAt=0,quietAt=Date.now(),asking=false,reading=false,failed='',fails=0,retryAt=0;
    const listen=async()=>{
      if(asking)return;asking=true;startedAt=Date.now();
      const split=global.state.inputMixer.settings.mode==='split';
      try{await api(split?'/api/input-check':'/api/audio-check',{device:draft.device});failed='';fails=0;retryAt=0;}
      catch(e){failed=e.message;retryAt=Date.now()+checkWait(++fails);}
      finally{asking=false;}
    };
    const tick=async()=>{
      if(reading||!alive()||turn!==round)return;
      reading=true;
      try{
        const state=await readState(global.state);
        if(!alive()||turn!==round)return;
        const now=micReading(state,draft.device,startedAt);
        if(now.kind==='ok'){heard=true;quietAt=Date.now();}
        // 확인은 엔진이 15초 뒤 스스로 닫아요. 이 장에 있는 동안은 다시 이어서 들어요.
        if(now.idle&&now.kind!=='muted'&&!asking&&Date.now()>=retryAt)void listen();
        if(heard)paintMic({kind:now.kind==='loud'?'loud':'ok',peak:now.peak});
        else if(failed&&now.kind==='wait')paintMic({kind:'fail',peak:0,text:failed});
        else paintMic({...now,kind:now.kind==='quiet'&&Date.now()-quietAt<QUIET_MS?'wait':now.kind});
      }catch{/* 다음 차례에 다시 읽어요 */}
      finally{reading=false;}
    };
    timer=setInterval(()=>void tick(),READ_MS);
    void listen();void tick();
  }
  function paintMic({kind,peak,text}){
    const meter=q('.flMeter');if(!meter)return;
    q('.flHelp').hidden=!['none','gone','fail'].includes(kind);
    const label={ok:'잘 들려요!',loud:'소리가 너무 커요. 마이크를 조금 멀리 해 주세요',quiet:devices?.length>1?'소리가 안 들려요. 아래에서 다른 마이크를 눌러 보세요':'소리가 안 들려요. 마이크 선과 전원을 봐 주세요',
      muted:'마이크가 꺼져 있어요',none:'마이크가 없어요',gone:'쓰던 마이크가 안 보여요. 아래에서 골라 주세요',fail:text}[kind]||'소리를 기다리고 있어요';
    meter.dataset.kind=kind;
    const b=$('b',meter);if(b.textContent!==label)b.textContent=label;
    const value=peak>0?Math.max(0,Math.min(100,Math.round((20*Math.log10(peak)+60)/.6))):0,bar=$('.flBar',meter);
    bar.setAttribute('aria-valuenow',value);$('i',bar).style.width=value+'%';
    const on=$('[data-fl=unmute]',meter);
    if(kind==='muted'&&!on)meter.insertAdjacentHTML('beforeend','<button type="button" class="primary" data-fl="unmute">마이크 켜기</button>');
    else if(kind!=='muted')on?.remove();
    art.set({state:{ok:'heard',loud:'heard',none:'missing',gone:'missing',fail:'missing',muted:'missing'}[kind]||(peak>0?'listening':'waiting')});
    art.level(value/100);
    if(kind==='ok'){if(!auto&&autoOk)advance(HEARD_MS);}
  }
  // ② 누가 답할까요
  const answering=()=>global.bot.settings?.reply==='secondary'?'secondary':global.bot.settings?.reply==='off'?'off':'self';
  let picked=false,picking=false;
  // 이 안내나 설정에서 직접 고른 적이 있을 때만 눌린 모양으로 보여요
  const chosenAccount=()=>answering()==='secondary'?'secondary':answering()==='self'&&(picked||global.bot.settings?.reply==='self')?'self':null;
  function paintAccount(){
    for(const b of body.querySelectorAll('[data-account]'))b.setAttribute('aria-pressed',String(b.dataset.account===account));
    nextLabel(!!account);
    art.set({account:account==='secondary'?'sub':'main',mainName:nickname(),subName:'부계정',text:'어서 오세요!'});
  }
  async function saveAccount(){
    if(!account||account===answering())return true;
    const reply=(value,replyId)=>api('/api/live-bot',{accountId:id,reply:value,replyId});
    if(account==='self'){await reply('self');await global.refresh();return true;}
    // 부계정: 로그인을 못 마쳤거나 매니저가 아니면 지금 답하는 계정을 그대로 둬요. 봇이 조용해지지 않게요.
    const keep=text=>{account=answering()==='off'?null:answering();paintAccount();error(text+'\n'+(answering()==='off'?'지금은 봇 답이 꺼져 있어요.':'지금은 '+(answering()==='secondary'?'부계정':'내 계정')+'으로 답해요.')+'\n나중에 설정에서 이어서 할 수 있어요.');return false;};
    let auth;
    try{auth=await window.studioWindow?.replyAccount?.(id);}catch{}
    if(!alive())return false;
    if(!auth?.replyId)return keep('부계정 로그인을 마치지 않았어요.');
    if(auth.replyId===id)return keep('지금 방송하는 계정과 같은 계정이에요.');
    const list=await api('/api/managers',{}).catch(()=>null);
    if(!alive())return false;
    if(!Array.isArray(list?.managers)||!list.managers.some(m=>Number(m.id)===Number(auth.replyId)))return keep('그 계정이 아직 내 방송의 매니저가 아니에요.');
    await reply('secondary',auth.replyId);await global.refresh();return true;
  }
  // ③④⑤ 봇이 할 말
  const loadSaved=async()=>{const r=await api('/api/bot/settings?dj='+id);if(!alive()||r.accountId!==id)throw Error('방송 계정이 바뀌었어요.');return saved=r;};
  const paintSay=(kind,text)=>art.set({viewer:'하늬',eventText:SAY[kind].event,text:sayText(text||saved&&readSaved(kind,saved,global.bot.untouched).base||SAY[kind].ideas[0],{nickname:'하늬',count:50})});
  async function openSay(kind,turn){
    try{await loadSaved();}catch(e){if(alive()&&turn===round)error(e.message);return;}
    if(turn!==round)return;
    const was=readSaved(kind,saved,global.bot.untouched),s=SAY[kind];
    typed=was.text;
    say=sayBox(q('.flSay'),{value:was.text,placeholder:was.base,label:s.title,tokens:s.tokens,onchange(text){typed=text;if(!picking)stay();error('');paintSay(kind,text);paintIdeas(kind);},onenter:()=>q('[data-fl=next]').click()});
    if(!was.on)q('.flFoot p').innerHTML='지금은 이 답이 꺼져 있어요.<br>적고 다음을 누르면 켜져요.';
    paintSay(kind,typed);paintIdeas(kind);
  }
  const paintIdeas=kind=>{nextLabel(!!typed||!readSaved(kind,saved,global.bot.untouched).on);for(const b of body.querySelectorAll('[data-idea]'))b.setAttribute('aria-pressed',String(SAY[kind].ideas[+b.dataset.idea]===typed));};
  async function saveSay(kind){
    if(!say)return;
    const was=readSaved(kind,saved,global.bot.untouched),text=typed.trim();
    if(text===was.text)return;
    const fresh=await loadSaved();
    // 적어 둔 글을 지웠으면 기본 글로 돌려요
    await api('/api/bot/settings',{accountId:id,changes:withSaved(kind,fresh,text||was.base),groupRevisions:fresh.groupRevisions});
    if(alive())await global.refresh();
  }
  // ⑥ 제목 · 사진
  function paintTitle(){
    q('#flCount').textContent=title.length+'/'+TITLE_MAX;
    art.set({title:title.trim()});art.photo(cover()?src(cover()):'');
  }
  async function upload(file){
    if(!file)return;
    if(file.size>50*1024*1024)throw Error('사진 한 장은 50MB까지 넣을 수 있어요.');
    try{(await createImageBitmap(file)).close();}catch{throw Error('사진을 열 수 없어요. 다른 사진을 골라 주세요.');}
    const before=photos().map(p=>p.id),result=await addBackground(file);
    const added=result.addedId??result.backgrounds?.find(p=>!before.includes(p.id))?.id;
    if(added)await api('/api/backgrounds/select',{id:added});
    await global.refresh();
  }
  async function work(fn){
    if(busy||!alive())return;
    busy=true;error('');body.inert=true;
    const turn=round;
    try{await fn();}catch(e){if(alive())error(e.message);}
    finally{busy=false;body.inert=false;if(alive()&&turn===round&&!box.contains(document.activeElement))q('.flStep h2')?.focus({preventScroll:true});}
  }
  const move=way=>{step+=way;if(PAGES[step]==='account')account=chosenAccount();if(PAGES[step]==='cover')title=draft.title.trim()||firstTitle(nickname());draw(way);};
  // 안내는 여기서 끝나요. show: [방송 시작] 자리를 비춰요. 방송은 그 단추를 DJ가 직접 눌러야만 켜져요.
  function end(show){
    if(!box.open)return;
    done=show;finish();place(0);screen.holdStart?.();box.close('done');
  }
  async function next(){
    const key=PAGES[step];
    if(key==='account'&&!await saveAccount())return;
    if(SAY[key])await saveSay(key);
    if(key==='cover'){const text=title.trim()||firstTitle(nickname());if(text!==draft.title){draft.title=text;screen.apply();}}
    if(!alive())return;
    if(key==='start')return end(true);
    move(1);
  }
  body.addEventListener('input',e=>{if(e.target.id==='flTitle'){title=e.target.value;paintTitle();error('');}});
  body.addEventListener('keydown',e=>{if(e.target.id==='flTitle'&&e.key==='Enter'&&!e.isComposing){e.preventDefault();q('[data-fl=next]').click();}});
  // 적는 칸을 누르거나 글자를 치기 시작하면(한글 조합 중 포함) 저절로 넘어가지 않아요
  for(const type of ['pointerdown','keydown','compositionstart'])body.addEventListener(type,e=>{if(e.target.closest?.('.sayBox')&&!['Tab','Shift','Control','Alt','Meta'].includes(e.key))stay();});
  body.addEventListener('change',e=>{if(e.target.type==='file')void work(async()=>{await upload(e.target.files[0]);if(alive())draw(0,false);});});
  box.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||busy)return;
    const d=b.dataset;
    if(d.mic!==undefined){
      const device=devices[+d.mic];
      clearTimeout(auto);auto=0;
      if(device&&device!==draft.device){draft.device=device;screen.apply('device');clearInterval(timer);round++;drawMics();paintMic({kind:'wait',peak:0});q(`[data-mic="${d.mic}"]`)?.focus();void listenMic(round);}
      return;
    }
    if(d.account){const same=account===d.account&&!!auto;account=d.account;picked=true;error('');paintAccount();if(account==='self'){if(!same)advance(ACCOUNT_MS);}else stay();return;}
    if(d.idea!==undefined){
      if(!say)return;
      const text=SAY[PAGES[step]].ideas[+d.idea],same=typed===text&&!!auto;
      picking=true;try{say.set(text);}finally{picking=false;}
      if(!same)advance(IDEA_MS);
      return;
    }
    if(d.photo)return void work(async()=>{await api('/api/backgrounds/select',{id:d.photo});await global.refresh();if(alive()){draw(0,false);$('[aria-pressed=true]',body)?.focus();}});
    switch(d.fl){
      case 'later':return box.close('later');
      case 'end':return Date.now()-drawnAt<SETTLE_MS?undefined:end(false);
      case 'file':return q('input[type=file]').click();
      case 'rescan':return draw(0);
      case 'unmute':return void work(async()=>{const s=global.state.inputMixer.settings;await api('/api/input-mixer',{micMuted:false,...(s.micVolume===0?{micVolume:100}:{})});await global.refresh();});
      case 'back':return step?move(-1):undefined;
      case 'help':return void import('../ui/support.js').then(m=>{if(alive())m.openHelp(global,global.helpScreen);}).catch(()=>{});
      // 두 번 빨리 눌러도 새로 나온 질문까지 넘기지 않아요
      case 'next':clearTimeout(auto);auto=0;if(Date.now()-drawnAt<SETTLE_MS)return;return void work(next);
    }
  });
  box.addEventListener('close',()=>{clearInterval(timer);clearTimeout(auto);round++;art.close();// 마이크를 다시 찾는 동안은 [방송 시작]이 잠깐 꺼져 있어서, 다 찾은 뒤에 비춰요
    void Promise.resolve(screen.rescan()).catch(()=>{}).then(()=>{if(done)screen.showStart?.();});onclose(box.returnValue);});
  if(PAGES[step]==='account')account=chosenAccount();
  title=draft.title.trim()||firstTitle(nickname());
  draw(0);
  return box;
}

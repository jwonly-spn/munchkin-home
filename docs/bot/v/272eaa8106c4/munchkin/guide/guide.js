// 먼치킨 처음 안내(2026-12-29 지원 님이 고르신 2안 '보면서 고르기'). 봇과 모바일이 같이 써요.
//  큰 그림을 보면서 그 자리에서 혼자 끝낼 수 있는 것만 해요: 스푼 연결 · 인사 고르기 · 끝. 방송이나 청취자를 기다리지 않아요.
//  매니저 지정은 첫 방송 때 air.js 가 따로 알려요. 이 폴더 밖의 파일 · manager.js · localStorage 에 기대지 않아요.
//
// openGuide({host, scenes, start, phone, endText, account:{name}, link:{state, text}, records:{people, from}, api, onLink, onStep, onLater, onDone})
//   → {setLink({state, text}), setAccount({name}), setRecords({people, from}), close()}
//  scenes  보일 장면 이름의 차례(link records join start). records 는 이을 기록(records)이 있을 때만 나와요.
//  start   이어 갈 장면
//  phone   휴대폰 글로 말하기(스푼 화면) · endText 끝 장면의 작은 글
//  api     api('settings') 는 읽기, api('settings', {changes, groupRevisions}) 는 저장이에요. 실패하면 던져요.
//  onLink  [스푼 연결하기]를 눌렀을 때. 화면을 떠나도 돼요. 결과는 setLink 로 알려 줘요(idle · waiting · done · retry).
//  onStep  저장까지 끝나 다음 장면으로 왔을 때 그 장면 이름(다시 열 때 start 로 넘길 값)
//  onLater [나중에 하기] · Esc 로 닫을 때 보던 장면 이름 · onDone 끝까지 마쳤을 때
//  botName 봇 계정 이름 · dark 어두운 화면인지 알려 주는 함수
//  onMove(say) 다른 PC의 이사 파일 받기 — 연결 장면에 글자 단추가 생겨요. 받았으면 {records, scenes, account}, 아니면 거짓. say 는 까닭을 보일 자리
import {SAY,sayBox,sayText,readSaved,withSaved,esc} from './say.js';
import {allowPic,phonePic,cat,CHECK,NEXT,BACK} from './pics.js';
import {dress} from './dress.js';

export {dress};
export const SCENES=['link','records','join','start'];
const DONE_MS=1100,SETTLE_MS=350,REOPEN_MS=8000;
const FROM={bot:'PC에서 쓰던 ',studio:'무무스튜디오에서 쓰던 ',phone:'휴대폰에서 쓰던 ',file:'파일에 있던 '};
// 인사로 보여 주는 셋: 기본 글과 추천 글 둘
const PICKS=[SAY.join.base,SAY.join.ideas[0],SAY.join.ideas[1]],REST={like:'좋아요',gift:'후원'};

export function openGuide({host=document.body,scenes=SCENES,start,phone=false,endText='먼치킨은 켜 둔 채로 방송하세요.',account,link,records,api,onLink=()=>{},onStep=()=>{},onLater=()=>{},onDone=()=>{},botName='먼치킨',onMove=null,dark=()=>false}={}){
  const list=scenes.filter(s=>SCENES.includes(s)),box=document.createElement('dialog');
  let who={name:'',...account},wire={state:'idle',text:'',...link},kept=records||null;
  // picked: 고른 줄(0~2) · 'write' 직접 적기 · null 아직 안 고름(꺼 둔 답)
  let scene='',round=0,auto=0,drawnAt=0,busy=false,closed=false,saved=null,typed='',picked=null,failed=false,touched=false,shown=false,detour=false,passed=-1,wiredAt=0,wireTimer=0,left=false;
  const flow=()=>list.filter(s=>s!=='records'||kept?.people>0);
  const ready=()=>wire.state==='done'||!list.includes('link');
  const place=phone?'스푼 화면':'인터넷 창';

  box.className='mgGuide mgSkin';box.setAttribute('aria-label','먼치킨 처음 안내');
  box.innerHTML=`<header class="mgHead"><button type="button" class="mgIcon" data-mg="back" aria-label="뒤로">${BACK}</button><button type="button" class="mgPlain" data-mg="later">나중에 하기</button></header><div class="mgStage" aria-hidden="true"></div><div class="mgDesk"><ol class="mgSteps" aria-label="안내 차례"></ol><div class="mgBody"></div></div>`;
  const q=s=>box.querySelector(s),body=q('.mgBody'),stage=q('.mgStage'),alive=()=>!closed&&box.isConnected;

  const error=text=>{const e=q('.mgError');if(e)e.textContent=text||'';};
  const main=(text,cls='mgMain')=>`<p class="mgError" role="alert"></p><button type="button" class="${cls}" data-mg="next">${text}</button>`;
  const nextLabel=text=>{const b=q('[data-mg=next]');if(b&&b.textContent!==text)b.textContent=text;};
  const h2=text=>`<h2 tabindex="-1">${text}</h2>`;
  const pages={
    link:()=>h2('')+'<p class="mgSub mgLinkText" role="status"></p>'+main('스푼 연결하기')+(onMove&&!kept?'<button type="button" class="mgPlain mgOld" data-mg="move">다른 PC에서 쓰던 기록이 있어요</button>':'')+'<div class="mgMore"></div>',
    records:()=>h2('쓰던 기록을 가져왔어요')+`<p class="mgSub">${esc(FROM[kept.from]||'쓰던 ')}청취자 ${Number(kept.people).toLocaleString('ko-KR')}명의 기록이 그대로 있어요.</p>`+main('다음'),
    join:()=>h2('청취자가 들어오면 뭐라고 할까요?')+`<div class="mgPicks" role="group" aria-label="인사 고르기">${PICKS.map((t,i)=>`<button type="button" class="mgPick" data-pick="${i}" aria-pressed="false"><span>${esc(sayText(t))}</span><i>${CHECK}</i></button>`).join('')}<button type="button" class="mgPick mgWrite" data-pick="write" aria-pressed="false"><span>직접 적을래요</span>${NEXT}</button></div>
      <div class="mgOwn" hidden><div class="mgSayRow"></div><button type="button" class="mgPlain" data-mg="picks">추천 인사에서 고르기</button></div><p class="mgSmall mgRest"></p>`+main('이 인사로 할게요'),
    start:()=>ready()?h2('준비가 끝났어요!')+`<p class="mgLead">스푼에서 방송을 켜면\n제가 들어갈게요.</p><p class="mgSub mgEndText">${esc(endText)}</p>`+main('홈으로 가기')
      :h2('스푼만 연결하면\n준비가 끝나요')+'<p class="mgSub">연결해야 먼치킨이 방송에 들어갈 수 있어요.</p>'+main('스푼 연결하기')+'<button type="button" class="mgPlain" data-mg="end">나중에 하기</button>'
  };
  const pics={link:allowPic,records:()=>cat('lie'),join:phonePic,start:()=>cat('sit')};
  const paintName=()=>{const n=stage.querySelector('[data-pv=name]'),b=stage.querySelector('[data-pv=bot]');if(n)n.textContent=who.name?who.name+'의 방송':'내 방송';if(b)b.textContent=botName;};

  function chips(){
    const rows=[['link','스푼 연결'],['join','인사 고르기']].filter(([s])=>list.includes(s)),at=SCENES.indexOf(scene);
    q('.mgSteps').innerHTML=rows.map(([s,t],i)=>{
      // 인사를 고르는 차례는 records 까지도 아직 앞 단계예요
      const done=s==='link'?at>0&&ready():at>SCENES.indexOf(s),now=!done&&(s===scene||scene==='records'&&s==='join');
      return `<li class="${done?'mgDone':now?'mgNow':''}"${now?' aria-current="step"':''}><em>${done?CHECK:i+1}</em>${t}${done?'<span class="mgHush"> 끝</span>':''}</li>`;
    }).join('');
  }
  function draw(name,way=1){
    clearTimeout(auto);clearTimeout(wireTimer);auto=0;round++;busy=false;box.classList.remove('mgBusy','mgTrouble');failed=false;touched=false;shown=false;
    const same=scene===name;scene=name;drawnAt=Date.now();box.dataset.scene=name;
    q('[data-mg=back]').hidden=flow().indexOf(name)<1;
    chips();
    if(!same||!stage.firstChild)stage.innerHTML=pics[name]();
    body.innerHTML=`<section class="mgStep" data-way="${way}">${pages[name]()}</section>`;
    box.scrollTop=0;paintName();
    if(name==='link')paintLink();
    if(name==='join'){paintSay(SAY.join.base);void openSay(round);}
    q('h2').focus({preventScroll:true});
  }

  // 스푼 연결
  function paintLink(){
    if(scene!=='link')return;
    clearTimeout(wireTimer);
    const {state}=wire,b=q('[data-mg=next]'),text=q('.mgLinkText'),old=q('[data-mg=move]'),own=state==='idle'?'':wire.text;
    q('h2').textContent={waiting:'스푼에서 [허용]을 눌러 주세요',done:'스푼과 연결됐어요!',retry:'다시 연결해 주세요'}[state]||'스푼을 연결해 주세요';
    text.classList.toggle('mgWait',state==='waiting');stage.firstChild.classList.toggle('mgOk',state==='done');
    if(own)text.textContent=own;
    else if(state==='waiting')text.textContent='연결을 기다리고 있어요';
    else if(state==='done')text.textContent='이제 방송을 켜면 먼치킨이 들어가요.';
    else if(state==='retry')text.textContent='연결을 끝내지 못했어요.\n한 번만 더 눌러 주세요.';
    else text.innerHTML=`${place}이 열리면 방송하는 계정으로\n로그인하고 <b>[허용]</b>을 눌러요.`;
    if(old)old.hidden=state==='waiting';
    b.className=state==='waiting'?'mgSoft':'mgMain';
    nextLabel({waiting:phone?'스푼 다시 열기':'인터넷 창 다시 열기',done:'다음',retry:'다시 연결하기'}[state]||'스푼 연결하기');
    // 연 지 얼마 안 됐을 때 또 열면 앞의 창이 못 쓰게 돼요
    const rest=state==='waiting'?REOPEN_MS-(Date.now()-wiredAt):0;
    b.disabled=rest>0;
    if(rest>0)wireTimer=setTimeout(()=>{if(scene==='link'&&alive())b.disabled=false;},rest+20);
  }
  function setLink(next){
    if(closed)return;
    const before=wire.state;wire={state:'idle',text:'',...next};
    if(wire.state==='waiting'&&before!=='waiting'&&!wiredAt)wiredAt=Date.now();
    if(wire.state!=='waiting')wiredAt=0;
    if(scene==='start'&&(before==='done')!==(wire.state==='done')){draw('start',0);return;}
    if(scene)chips();
    paintLink();
    if(scene==='link'&&wire.state==='done'&&before!=='done'&&!auto){const turn=round;auto=setTimeout(()=>{auto=0;if(alive()&&turn===round)void work(next1);},DONE_MS);}
  }
  function askLink(){
    wiredAt=Date.now();wire={state:'waiting',text:''};paintLink();
    // 연결을 여는 일이 실패하면 까닭을 보여 주고 다시 누르게 해요
    void Promise.resolve().then(()=>onLink()).catch(e=>{if(!closed&&wire.state==='waiting')setLink({state:'retry',text:e?.message||''});});
  }

  // 인사 고르기
  const load=async()=>saved=await api('settings');
  const paintSay=text=>{const p=stage.querySelector('[data-pv=text]');if(p)p.textContent=sayText(text||SAY.join.base);};
  /** 좋아요와 후원 답 가운데 기본 글로 나가는 것(비었거나 이미 기본 글). 직접 적었거나 꺼 둔 답은 건드리지 않아요 */
  const basics=()=>Object.keys(REST).filter(k=>{const was=readSaved(k,saved);return !was.any||was.on&&!was.text;});
  function paintPicks(){
    for(const b of body.querySelectorAll('[data-pick]'))b.setAttribute('aria-pressed',String(String(picked)===b.dataset.pick));
    const write=picked==='write';
    q('.mgPicks').hidden=write;q('.mgOwn').hidden=!write;box.classList.toggle('mgWriting',write);
    const names=basics().map(k=>REST[k]),note=q('.mgRest');
    note.textContent=picked===null?'지금은 인사가 꺼져 있어요. 고르면 켜져요.':names.length?`${names.join('와 ')} 답은 기본 글로 넣어 둘게요.`:'';
    if(!failed)nextLabel(picked===null?'다음':'이 인사로 할게요');
    paintSay(typed);
  }
  // 저장이 안 될 때: 그 자리에 두 단추를 보여요. 넘어가도 저장된 글은 그대로 나가요
  function trouble(e){
    const was=saved&&readSaved('join',saved),empty=was&&!was.any,mine=was&&was.on&&was.text;
    failed=true;box.classList.add('mgTrouble');error((e?.message||'저장하지 못했어요.')+(empty?'\n지금은 이 답이 비어 있어요. 나중에 설정에서 넣을 수 있어요.':mine?'\n지금은 전에 적은 답으로 나가요. 나중에 바꿀 수 있어요.':'\n지금은 기본 답으로 나가요. 나중에 바꿀 수 있어요.'));nextLabel('다시 하기');q('[data-mg=next]').disabled=false;
    if(!q('[data-mg=pass]'))q('[data-mg=next]').insertAdjacentHTML('afterend','<button type="button" class="mgSoft" data-mg="pass">'+(empty||mine?'다음으로 넘어가기':'기본으로 넘어가기')+'</button>');
  }
  const calm=()=>{if(!failed)return;failed=false;box.classList.remove('mgTrouble');error('');q('[data-mg=pass]')?.remove();};
  function openWrite(focus){
    const row=q('.mgSayRow');
    sayBox(row,{value:typed,placeholder:SAY.join.base,label:'청취자가 들어오면 할 말',tokens:SAY.join.tokens,
      onchange(text){typed=text;touched=true;calm();paintSay(text);nextLabel('이 인사로 할게요');},onenter:()=>q('[data-mg=next]').click()});
    if(focus)row.firstElementChild.focus({preventScroll:true});
  }
  async function openSay(turn){
    const b=q('[data-mg=next]');b.disabled=true;nextLabel('불러오고 있어요');
    try{await load();}catch(e){if(alive()&&turn===round)trouble(e);return false;}
    if(!alive()||turn!==round)return false;
    calm();b.disabled=false;shown=true;
    const was=readSaved('join',saved),at=was.text?PICKS.indexOf(was.text):0;
    typed=was.text;touched=false;
    picked=was.any&&!was.on?null:at<0?'write':at;
    if(picked==='write')openWrite(false);
    paintPicks();
    return true;
  }
  function pick(key){
    if(!shown)return;
    touched=true;calm();
    if(key==='write'){
      // 추천 글에서 왔으면 그 글을 고쳐 쓸 수 있게 넣어 줘요. 기본 글이면 빈 칸(흐린 글로 보여요)
      picked='write';paintPicks();openWrite(true);return;
    }
    picked=+key;typed=picked?PICKS[picked]:'';paintPicks();
  }
  async function saveSay(){
    // 처음에 못 읽었으면 다시 읽고, 고를 수 있게 그 자리에 있어요
    if(!shown){await openSay(round);return false;}
    const turn=round,fresh=await load(),was=readSaved('join',fresh),text=typed.trim();
    // 기다리는 사이 [넘어가기]를 눌렀으면 뒤늦게 적지 않아요
    if(passed===turn||turn!==round)return false;
    let changes={},settings=fresh.settings;
    const put=(kind,line)=>{const more=withSaved(kind,{...fresh,settings},line);changes={...changes,...more};settings={...settings,...more};};
    // 그대로면 저장하지 않아요. 꺼 둔 답은 직접 고르면 켜요. 하나도 없던 답에는 기본 글을 넣어 첫 방송에서 정말 나가요
    if(!was.any||touched&&(text!==was.text||!was.on))put('join',text||SAY.join.base);
    // 인사를 꺼 둔 채 넘기면 다른 답도 켜지 않아요
    if(picked!==null)for(const k of Object.keys(REST))if(!readSaved(k,fresh).any)put(k,SAY[k].base);
    if(Object.keys(changes).length)await api('settings',{changes,groupRevisions:fresh.groupRevisions});
    return true;
  }

  async function work(fn){
    if(busy||!alive())return;
    busy=true;box.classList.add('mgBusy');
    const turn=round;
    try{await fn();}catch(e){if(alive()&&turn===round)scene==='join'?trouble(e):error(e?.message||'다시 눌러 주세요.');}
    finally{if(turn===round){busy=false;box.classList.remove('mgBusy');}}
  }
  const tell=to=>void Promise.resolve().then(()=>onStep(to)).catch(()=>{/* 멈춘 곳을 못 적어도 안내는 이어져요 */});
  function move(way,note=true){
    // 끝 장면에서 연결하러 왔으면 답한 질문을 다시 묻지 않고 끝 장면으로 돌아가요
    const steps=flow(),to=scene==='link'&&detour?'start':steps[steps.indexOf(scene)+way];
    detour=false;
    if(!to)return;
    draw(to,way);
    if(way>0&&note)tell(to);
  }
  async function next1(){
    const turn=round;
    if(scene==='link'&&wire.state!=='done')return askLink();
    if(scene==='start'){
      if(!ready()){draw('link',-1);detour=true;return;}
      return done();
    }
    if(scene==='join'&&!await saveSay())return;
    // 저장을 기다리는 사이 뒤로 가거나 넘어갔으면 또 넘기지 않아요
    if(alive()&&turn===round)move(1);
  }
  // 다른 PC의 기록을 받으면 바로 '쓰던 기록을 가져왔어요'를 보여 주고, 스푼 연결과 아직 없는 인사만 이어서 물어요
  async function moveIn(){
    error('');
    const got=await onMove(error);
    if(!got||!alive())return;
    kept=got.records||null;saved=null;who={...who,...got.account};
    const rest=['records','link','join','start'].filter(s=>list.includes(s)&&(!got.scenes||got.scenes.includes(s)));
    list.splice(0,list.length,...rest);
    const to=flow()[0];draw(to);tell(to);
  }
  function finish(){
    if(closed)return;
    clearTimeout(auto);clearTimeout(wireTimer);round++;closed=true;
    if(box.open)box.close();box.remove();
  }
  function done(){left=true;finish();void Promise.resolve().then(onDone).catch(()=>{});}
  function later(){if(closed)return;if(scene==='start'&&ready())return done();const at=scene;left=true;finish();void Promise.resolve().then(()=>onLater(at)).catch(()=>{});}

  box.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||b.disabled||busy&&(b.dataset.mg==='next'||b.dataset.pick!==undefined))return;
    // 두 번 빨리 눌러도 새로 나온 장면까지 넘기지 않아요
    const early=Date.now()-drawnAt<SETTLE_MS;
    if(b.dataset.pick!==undefined)return early?undefined:pick(b.dataset.pick);
    switch(b.dataset.mg){
      case 'later':return later();
      case 'end':return early?undefined:later();
      case 'back':return move(-1);
      case 'move':return early?undefined:void work(moveIn);
      case 'picks':{const at=PICKS.indexOf(typed);picked=at<0?0:at;typed=picked?PICKS[picked]:'';touched=true;calm();return paintPicks();}
      case 'pass':if(early)return;passed=round;return move(1,false);
      case 'next':if(early)return;clearTimeout(auto);auto=0;void work(next1);
    }
  });
  box.addEventListener('cancel',e=>{e.preventDefault();later();});
  // 다른 코드나 브라우저가 창을 닫아도 [나중에 하기]와 같아요
  box.addEventListener('close',()=>{if(!left)later();});

  void dress(box,dark).then(()=>{
    if(closed)return;
    host.append(box);
    try{box.showModal();}catch{box.setAttribute('open','');}
    const steps=flow(),from=list.indexOf(start);
    draw(steps.includes(start)?start:from>=0?steps.find(s=>list.indexOf(s)>from):steps[0],0);
  });
  return {
    setLink,
    setAccount(next){who={...who,...next};if(alive())paintName();},
    setRecords(next){kept=next||null;},
    close(){left=true;finish();}
  };
}

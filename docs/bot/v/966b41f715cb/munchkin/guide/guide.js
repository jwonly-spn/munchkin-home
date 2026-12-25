// 먼치킨 처음 안내(2026-12-23). 봇과 모바일이 같이 써요. 한 화면에 질문 하나, 틀과 누르는 횟수는 무무 first-live.js 와 같아요.
//  이 폴더 밖의 파일 · manager.js · localStorage 에 기대지 않아요. 안내는 방송을 켜지 않아요.
//
// openGuide({host, scenes, start, account:{name, avatar}, link:{state, text}, records:{people, from}, api, onLink, onStep, onLater, onDone})
//   → {setLink({state, text}), close()}
//  scenes  보일 장면 이름의 차례(hello link records join like gift manager start). records 는 이을 기록(records)이 있을 때만 나와요.
//  start   이어 갈 장면
//  api     api('settings') 는 읽기, api('settings', {changes, groupRevisions}) 는 저장이에요. 실패하면 던져요.
//  onLink  [스푼 연결하기]를 눌렀을 때. 화면을 떠나도 돼요. 결과는 setLink 로 알려 줘요(idle · waiting · done · retry).
//  onStep  저장까지 끝나 다음 장면으로 왔을 때 그 장면 이름(다시 열 때 start 로 넘길 값)
//  onLater [나중에 하기] · Esc 로 닫을 때 보던 장면 이름 · onDone 끝까지 마쳤을 때
// 더할 수 있는 것: botName(봇 계정 이름) · skipLink(연결을 미루고 답부터 정하기) · dark(어두운 화면인지 알려 주는 함수)
//   · onMove(say) 다른 PC의 이사 파일 받기 — 첫 장면에 글자 단추가 생겨요. 받았으면 {records, scenes, account}, 아니면 거짓. say 는 까닭을 보일 자리
//   · 돌려주는 setAccount({name}) · setRecords({people, from})
import {SAY,sayBox,sayText,readSaved,withSaved,esc} from './say.js';
import {guideArt,still} from './art.js';

export const SCENES=['hello','link','records','join','like','gift','manager','start'];
const IDEA_MS=1200,DONE_MS=1100,SETTLE_MS=350,REOPEN_MS=8000;
const FROM={bot:'PC에서 쓰던 ',studio:'무무스튜디오에서 쓰던 ',phone:'휴대폰에서 쓰던 ',file:'파일에 있던 '};
const BLANK='지금 안 골라도 돼요. <br>비워 두면 기본 반응이 나가요.',DEFAULT='기본으로 할게요';
const LINK_TEXT={idle:'',waiting:'열린 인터넷 창에서 방송하는 계정으로 로그인하고\n[허용]을 눌러 주세요.',done:'이제 방송을 켜면 먼치킨이 들어가요.',
  retry:'연결을 끝내지 못했어요.\n한 번만 더 눌러 주세요.'};
const back='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>';
const josa=(word,a,b)=>{const c=String(word).normalize('NFC').trim().slice(-1).charCodeAt(0);return c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28?a:b;};

// 모양 파일은 한 번만 붙이고, 다 읽은 뒤에 화면을 보여요
const sheets=new Map();
function sheet(name){
  const href=new URL(name,import.meta.url).href;
  if(!sheets.has(href))sheets.set(href,new Promise(done=>{const l=document.createElement('link');l.rel='stylesheet';l.href=href;l.onload=l.onerror=()=>done();document.head.append(l);}));
  return sheets.get(href);
}
// 화면 색(tokens.css)이 없는 자리에서는 심플 화이트 · 심플 블랙 값을 써요
const plain=()=>!getComputedStyle(document.documentElement).getPropertyValue('--edge2').trim();
/** 안내와 같은 옷을 입혀요. launch.js 의 한 줄 알림도 써요. */
export async function dress(node,dark=()=>false){
  const bare=plain();
  if(bare){node.dataset.plain=dark()?'dark':'light';}
  await Promise.all([sheet('guide.css'),...(bare?[sheet('plain.css')]:[])]);
}

export function openGuide({host=document.body,scenes=SCENES,start,account,link,records,api,onLink=()=>{},onStep=()=>{},onLater=()=>{},onDone=()=>{},botName='먼치킨',skipLink=false,onMove=null,dark=()=>false}={}){
  const list=SCENES.filter(s=>scenes.includes(s)),box=document.createElement('dialog');
  // 부르는 쪽이 정한 차례를 지켜요
  list.sort((a,b)=>scenes.indexOf(a)-scenes.indexOf(b));
  let who={name:'',...account},wire={state:'idle',text:'',...link},kept=records||null;
  let scene='',round=0,auto=0,autoOk=true,drawnAt=0,busy=false,closed=false,saved=null,say=null,typed='',picking=false,failed=false,touched=false,detour=false,passed=-1,wiredAt=0,wireTimer=0,left=false;
  const seen=name=>name!=='records'||kept?.people>0;
  const flow=()=>list.filter(seen);
  const ready=()=>wire.state==='done'||!list.includes('link');

  box.className='mgGuide';box.setAttribute('aria-label','먼치킨 처음 안내');
  box.innerHTML=`<header class="mgHead"><button type="button" class="mgIcon" data-mg="back" aria-label="뒤로">${back}</button><div class="mgBar" role="progressbar" aria-label="안내 진행" aria-valuemin="0"><i></i></div><button type="button" class="mgPlain" data-mg="later">나중에 하기</button></header><div class="mgArt" aria-hidden="true"></div><div class="mgBody"></div>`;
  const q=s=>box.querySelector(s),body=q('.mgBody'),alive=()=>!closed&&box.isConnected;
  const labels=()=>{const n=who.name?who.name+'님, 반가워요!':'반가워요!';return {hello:n,waiting:wire.state==='idle'?'같이 연결해요':'연결을 기다려요',done:'연결됐어요!',retry:'다시 해 볼까요?',listeners:'청취자 목록',munchkin:botName,manager:'매니저',button:'방송 시작',live:'방송 중'};};
  const art=guideArt(q('.mgArt'),{dark,labels:labels(),onstill:on=>box.classList.toggle('mgStill',on)});

  const error=text=>{const e=q('.mgError');if(e)e.textContent=text||'';};
  const foot=(next,small='',more='')=>`<p class="mgError" role="alert"></p><footer class="mgFoot"><button type="button" class="mgMain" data-mg="next">${next}</button>${more}${small?`<p class="mgSmall">${small}</p>`:''}</footer>`;
  const head=(title,sub='')=>`<h2 tabindex="-1">${title}</h2>${sub?`<p class="mgSub">${sub}</p>`:''}`;
  const nextLabel=text=>{const b=q('[data-mg=next]');if(b&&b.textContent!==text)b.textContent=text;};

  // 저절로 넘어가기: 한 장면에 한 번만 걸고, 다른 것을 누르거나 고치면 그 장면에서는 더 걸지 않아요
  const stay=()=>{clearTimeout(auto);auto=0;autoOk=false;};
  function advance(ms){
    if(auto)return stay();
    if(!autoOk)return;
    const turn=round;
    auto=setTimeout(()=>{auto=0;autoOk=false;if(alive()&&turn===round)void work(next);},ms);
  }

  const sayPage=kind=>{
    const s=SAY[kind];
    return head(s.title)+`<div class="mgSayRow"></div><div class="mgIdeas" role="group" aria-label="추천 글">${s.ideas.map((t,i)=>`<button type="button" data-idea="${i}" aria-pressed="false">${esc(sayText(t))}</button>`).join('')}</div>${foot(DEFAULT,BLANK)}`;
  };
  const pages={
    hello:()=>head('반가워요! <br>봇 준비, 잠깐이면 돼요','질문 몇 개만 같이 볼게요. <br>모르는 것은 넘어가도 돼요.')+foot('시작하기','',onMove&&!kept?'<button type="button" class="mgPlain mgWide" data-mg="move">다른 PC에서 쓰던 기록이 있어요</button>':''),
    link:()=>head('스푼을 연결해 주세요')+'<p class="mgSub mgLinkText" role="status"></p>'+foot('스푼 연결하기','',skipLink?'<button type="button" class="mgPlain mgWide" data-mg="skip">연결은 나중에 할게요</button>':''),
    records:()=>head('쓰던 기록을 가져왔어요',`${esc(FROM[kept.from]||'쓰던 ')}청취자 ${Number(kept.people).toLocaleString('ko-KR')}명의 기록이 <br>그대로 있어요.`)+foot('다음'),
    join:()=>sayPage('join'),like:()=>sayPage('like'),gift:()=>sayPage('gift'),
    manager:()=>{const n=esc(botName);return head('먼치킨을 <br>매니저로 둬 주세요','첫 방송을 켠 뒤에 하면 돼요. <br>매니저가 되면 인사가 바로 나가요.')
      +`<ol class="mgHow" hidden><li>스푼 앱에서 방송을 켜요.</li><li>청취자 목록에서 <b>${n}</b>${josa(botName,'을','를')} 눌러요.</li><li><b>매니저</b>로 지정해요.</li></ol>`
      +foot('방송 켜고 할게요','','<button type="button" class="mgSoft mgWide" data-mg="how" aria-expanded="false">방법 보기</button>');},
    start:()=>(ready()?head('방송은 <br>스푼에서 켜면 돼요','방송을 켜면 먼치킨이 저절로 들어와요.'):head('스푼만 연결하면 <br>준비가 끝나요','연결해야 먼치킨이 방송에 들어갈 수 있어요.'))
      +`<p class="mgError" role="alert"></p><footer class="mgFoot mgEnd"><button type="button" class="mgMain" data-mg="next">${ready()?'홈으로 가기':'스푼 연결하기'}</button>${ready()?'':'<button type="button" class="mgSoft" data-mg="end">나중에 하기</button>'}</footer>`
  };
  const after={
    link:()=>paintLink(),
    join:()=>void openSay('join',round),like:()=>void openSay('like',round),gift:()=>void openSay('gift',round)
  };
  const artFor=name=>name==='link'?{state:wire.state==='idle'?'waiting':wire.state}:SAY[name]?{viewer:'하늬',eventText:SAY[name].event,text:sayText(SAY[name].base)}:{};

  function draw(name,way=1){
    clearTimeout(auto);clearTimeout(wireTimer);auto=0;autoOk=way>0;round++;busy=false;box.classList.remove('mgBusy','mgTrouble');say=null;failed=false;touched=false;scene=name;drawnAt=Date.now();
    const steps=flow(),at=steps.indexOf(name),bar=q('.mgBar');
    box.dataset.scene=name;
    q('[data-mg=back]').disabled=at<1;
    bar.setAttribute('aria-valuemax',steps.length-1);bar.setAttribute('aria-valuenow',at);
    bar.firstElementChild.style.transform=`scaleX(${steps.length>1?at/(steps.length-1):1})`;
    body.innerHTML=`<section class="mgStep" data-way="${way}">${pages[name]()}</section>`;
    box.scrollTop=0;
    art.show(name,{labels:labels(),hello:labels().hello,...artFor(name)});
    q('h2').focus({preventScroll:true});
    after[name]?.();
  }

  // 스푼 연결
  function paintLink(){
    if(scene!=='link')return;
    clearTimeout(wireTimer);
    const {state}=wire,text=wire.text||LINK_TEXT[state]||'',b=q('[data-mg=next]'),skip=q('[data-mg=skip]');
    q('.mgLinkText').textContent=text;q('.mgLinkText').hidden=!text;
    q('h2').innerHTML={waiting:'스푼에서 <br>[허용]을 눌러 주세요',done:'스푼과 연결됐어요!',retry:'다시 연결해 주세요'}[state]||'스푼을 연결해 주세요';
    const paint=()=>{if(scene!=='link'||!alive())return;const wait=state==='waiting'&&Date.now()-wiredAt<REOPEN_MS;b.disabled=wait;nextLabel({waiting:wait?'기다리고 있어요':'인터넷 창 다시 열기',done:'다음',retry:'다시 연결하기'}[state]||'스푼 연결하기');};
    paint();
    if(state==='waiting')wireTimer=setTimeout(paint,Math.max(0,REOPEN_MS-(Date.now()-wiredAt))+20);
    if(skip)skip.hidden=state==='done';
    art.set({labels:labels(),state:state==='idle'?'waiting':state});
  }
  function setLink(next){
    if(closed)return;
    const before=wire.state;wire={state:'idle',text:'',...next};
    if(wire.state==='waiting'&&before!=='waiting'&&!wiredAt)wiredAt=Date.now();
    if(wire.state!=='waiting')wiredAt=0;
    if(scene==='start'&&(before==='done')!==(wire.state==='done')){draw('start',0);return;}
    paintLink();
    if(scene==='link'&&wire.state==='done'&&before!=='done'){autoOk=true;advance(DONE_MS);}
  }
  function askLink(){
    wiredAt=Date.now();wire={state:'waiting',text:''};paintLink();
    // 연결을 여는 일이 실패하면 까닭을 보여 주고 다시 누르게 해요
    void Promise.resolve().then(()=>onLink()).catch(e=>{if(!closed&&wire.state==='waiting')setLink({state:'retry',text:e?.message||''});});
  }

  // 봇이 할 말
  const load=async()=>saved=await api('settings');
  const paintSay=(kind,text)=>art.set({text:sayText(text||SAY[kind].base)});
  function paintIdeas(kind){
    const was=readSaved(kind,saved);
    if(!failed)nextLabel(typed||was.any&&!was.on?'다음':DEFAULT);
    for(const b of body.querySelectorAll('[data-idea]'))b.setAttribute('aria-pressed',String(SAY[kind].ideas[+b.dataset.idea]===typed));
  }
  // 저장이 안 될 때: 그 자리에 두 단추를 보여요. 넘어가도 기본 글은 그대로 나가요
  function trouble(e){
    const was=saved&&readSaved(scene,saved),empty=was&&!was.any,mine=was&&was.on&&was.text;
    failed=true;box.classList.add('mgTrouble');stay();error((e?.message||'저장하지 못했어요.')+(empty?'\n지금은 이 답이 비어 있어요. 나중에 설정에서 넣을 수 있어요.':mine?'\n지금은 전에 적은 답으로 나가요. 나중에 바꿀 수 있어요.':'\n지금은 기본 답으로 나가요. 나중에 바꿀 수 있어요.'));nextLabel('다시 하기');
    if(!q('[data-mg=pass]'))q('[data-mg=next]').insertAdjacentHTML('afterend','<button type="button" class="mgSoft mgWide" data-mg="pass">'+(empty||mine?'다음으로 넘어가기':'기본으로 넘어가기')+'</button>');
    const small=q('.mgSmall');if(small)small.hidden=true;
  }
  const calm=()=>{if(!failed)return;failed=false;box.classList.remove('mgTrouble');error('');q('[data-mg=pass]')?.remove();const small=q('.mgSmall');if(small)small.hidden=false;};
  async function openSay(kind,turn){
    try{await load();}catch(e){if(alive()&&turn===round)trouble(e);return;}
    if(!alive()||turn!==round)return;
    calm();
    const was=readSaved(kind,saved),s=SAY[kind];
    typed=was.text;
    say=sayBox(q('.mgSayRow'),{value:was.text,placeholder:s.base,label:s.title.replace(/\s*<br>/g,' '),tokens:s.tokens,
      onchange(text){typed=text;touched=true;if(!picking)stay();calm();paintSay(kind,text);paintIdeas(kind);},onenter:()=>q('[data-mg=next]').click()});
    if(was.any&&!was.on)q('.mgSmall').innerHTML='지금은 이 답이 꺼져 있어요. <br>고르거나 적으면 켜져요.';
    paintSay(kind,typed);paintIdeas(kind);
  }
  async function saveSay(kind){
    // 처음에 못 읽었으면 다시 읽고, 고를 수 있게 그 자리에 있어요
    if(!say){await openSay(kind,round);return false;}
    const was=readSaved(kind,saved),text=typed.trim();
    // 그대로면 저장하지 않아요. 줄이 하나도 없던 사람은 기본 글을 넣어, 비워 둬도 기본 반응이 정말 나가요
    // 꺼 둔 답은 같은 글이라도 직접 고르면 켜요
    if(text===was.text&&was.any&&(was.on||!touched||!text))return true;
    const turn=round,fresh=await load();
    // 기다리는 사이 [기본으로 넘어가기]를 눌렀으면 뒤늦게 적지 않아요
    if(passed===turn)return false;
    await api('settings',{changes:withSaved(kind,fresh,text||SAY[kind].base),groupRevisions:fresh.groupRevisions});
    return true;
  }

  async function work(fn){
    if(busy||!alive())return;
    busy=true;box.classList.add('mgBusy');
    const turn=round;
    try{await fn();}catch(e){if(alive()&&turn===round)SAY[scene]?trouble(e):error(e?.message||'다시 눌러 주세요.');}
    finally{if(turn===round){busy=false;box.classList.remove('mgBusy');}}
  }
  function move(way,tell=true){
    // 끝 장면에서 연결하러 왔으면 답한 질문을 다시 묻지 않고 끝 장면으로 돌아가요
    const steps=flow(),to=scene==='link'&&detour?'start':steps[steps.indexOf(scene)+way];
    detour=false;
    if(!to)return;
    draw(to,way);
    // 멈춘 곳을 못 적어도 안내는 이어져요
    if(way>0&&tell)void Promise.resolve().then(()=>onStep(to)).catch(()=>{});
  }
  async function next(){
    const turn=round;
    if(scene==='link'&&wire.state!=='done')return askLink();
    if(scene==='start'){
      if(!ready()){draw('link',-1);detour=true;return;}
      return done();
    }
    if(SAY[scene]&&!await saveSay(scene))return;
    // 저장을 기다리는 사이 뒤로 가거나 넘어갔으면 또 넘기지 않아요
    if(alive()&&turn===round)move(1);
  }
  // 다른 PC의 기록을 받으면 바로 '쓰던 기록을 가져왔어요'를 보여 주고, 스푼 연결과 아직 없는 답만 이어서 물어요
  async function moveIn(){
    error('');
    const got=await onMove(error);
    if(!got||!alive())return;
    kept=got.records||null;saved=null;who={...who,...got.account};
    const left=['hello','records','link','join','like','gift','manager','start'].filter(s=>list.includes(s)&&(!got.scenes||got.scenes.includes(s)));
    list.splice(0,list.length,...left);
    const to=flow()[1];draw(to);
    void Promise.resolve().then(()=>onStep(to)).catch(()=>{});
  }
  function finish(){
    if(closed)return;
    clearTimeout(auto);clearTimeout(wireTimer);round++;art.close();closed=true;
    if(box.open)box.close();box.remove();
  }
  function done(){left=true;finish();void Promise.resolve().then(onDone).catch(()=>{});}
  function later(){if(closed)return;if(scene==='start'&&ready())return done();const at=scene;left=true;finish();void Promise.resolve().then(()=>onLater(at)).catch(()=>{});}

  // 적는 칸을 누르거나 글자를 치기 시작하면(한글 조합 중 포함) 저절로 넘어가지 않아요
  for(const type of ['pointerdown','keydown','compositionstart'])body.addEventListener(type,e=>{if(e.target.closest?.('.mgSay')&&!['Tab','Shift','Control','Alt','Meta'].includes(e.key))stay();});
  box.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||b.disabled||busy&&(b.dataset.mg==='next'||b.dataset.idea!==undefined))return;
    if(b.dataset.idea!==undefined){
      if(!say)return;
      const text=SAY[scene].ideas[+b.dataset.idea],same=typed===text&&!!auto;
      picking=true;try{say.set(text);}finally{picking=false;}
      if(!same)advance(IDEA_MS);
      return;
    }
    const early=Date.now()-drawnAt<SETTLE_MS;
    switch(b.dataset.mg){
      case 'later':return later();
      case 'end':return early?undefined:later();
      case 'back':return move(-1);
      case 'move':return early?undefined:void work(moveIn);
      case 'skip':return early?undefined:move(1);
      case 'pass':if(early)return;passed=round;return move(1,false);
      case 'how':{const how=q('.mgHow'),open=how.hidden;how.hidden=!open;b.setAttribute('aria-expanded',String(open));b.textContent=open?'방법 접기':'방법 보기';return;}
      // 두 번 빨리 눌러도 새로 나온 질문까지 넘기지 않아요
      case 'next':clearTimeout(auto);auto=0;if(!early)void work(next);
    }
  });
  box.addEventListener('cancel',e=>{e.preventDefault();later();});
  // 다른 코드나 브라우저가 창을 닫아도 [나중에 하기]와 같아요
  box.addEventListener('close',()=>{if(!left)later();});

  void dress(box,dark).then(()=>{
    if(closed)return;
    host.append(box);
    try{box.showModal();}catch{box.setAttribute('open','');}
    const steps=flow();let first=steps.includes(start)?start:start&&list.includes(start)?steps.find(s=>list.indexOf(s)>list.indexOf(start)):steps[0];
    draw(first||steps[0],0);autoOk=true;
  });
  return {
    setLink,
    setAccount(next){who={...who,...next};if(alive())art.set({labels:labels(),hello:labels().hello});},
    setRecords(next){kept=next||null;},
    close(){left=true;finish();}
  };
}

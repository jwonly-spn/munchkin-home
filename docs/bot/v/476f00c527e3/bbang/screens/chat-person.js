// 무무 채팅창의 청취자(2026-12-19 지원 님 "기존 먼치킨 LIVE에서 다 만들어 놨던거야").
//  · 채팅 줄: 스푼 프로필 사진 · 이름 · 배지(DJ · 매니저 · 구독 단계 · VIP 등급).
//    구독 단계·VIP는 채팅 글에 실려 오고(src/chat.mjs), 매니저는 /api/chat 의 managerIds 로 바로 단다.
//    사진만 /api/chat-person 으로 묻는다 — 예전 먼치킨 LIVE(chat-ui.js)처럼 1.2초에 한 사람, 최근 줄부터, 30명까지만 기다린다
//    (큰 방에서 사람마다 바로 물으면 스푼 연결이 프로필 조회로 꽉 차 채팅·후원을 잃었다 — 2026-10-09).
//  · 이름(또는 사진)을 누르면 작은 창: 답하기 · 고유닉 복사 · 룰렛권·복권·포인트·통장 주기 · 매니저 지정/해제 · 채팅 금지/해제 · 강제퇴장.
//    관리 일은 엔진 /api/live-action, 주기는 봇 /api/bot/dj-give(DJ가 채팅에 치는 명령과 같은 길)라서 새 권한은 없다.
import {ico} from '../icons.js';
import {$,ask,dialog,esc,notify} from '../ui/common.js';
import {api} from '../api.js';
import {has} from '../look-name.js';
import {canPick,nameTag} from '../ui/person-key.js';

const VIP=/^(VIP|VVIP|SVIP|ROYAL)$/;
const SVG=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON={
  manager:SVG('<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6z"/><path d="m9 12 2 2 4-4"/>'),
  plan:SVG('<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7z"/>'),
  vip:SVG('<path d="M2 18h20"/><path d="m3 15 2-9 5 5 2-6 2 6 5-5 2 9z"/>'),
  dj:SVG('<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>'),
};

// 채팅 줄과 청취자 창에 다는 배지(순서: DJ → 매니저 → 구독 → VIP).
export function chatBadges({dj=false,manager=false,planLevel=null,vipGrade=null}={}){
  const out=[];
  if(dj)out.push({key:'dj',label:'DJ'});
  if(manager===true)out.push({key:'manager',label:'매니저'});
  if(Number.isSafeInteger(planLevel)&&planLevel>0&&planLevel<=9)out.push({key:'plan',label:`구독 ${planLevel}단계`,short:`${planLevel}`});
  if(typeof vipGrade==='string'&&VIP.test(vipGrade))out.push({key:'vip',label:vipGrade});
  return out;
}
export const badgesHtml=info=>chatBadges(info).map(b=>
  `<span class="chatBadge" data-badge="${b.key}" title="${esc(b.label)}">${ICON[b.key]}<span>${esc(b.key==='plan'?'구독 '+b.short:b.label)}</span></span>`).join('');

// 프로필 사진 묻기(한 방송·한 사람 한 번, 화면 메모리에만).
export function personLookup({valid}){
  const known=new Map(),waiting=new Map(),listeners=new Set();
  let timer=0,lastAt=0,epoch=null,liveId=null;
  const GAP=1200,MAX=30;
  function reset(nextEpoch,nextLive){
    if(nextEpoch===epoch&&nextLive===liveId)return;
    epoch=nextEpoch;liveId=nextLive;known.clear();waiting.clear();clearTimeout(timer);timer=0;
  }
  function ask_(userId,force=false){
    if(!force&&known.has(userId))return known.get(userId);
    const capturedEpoch=epoch;
    const task=api('/api/chat-person',{epoch,liveId,userId}).then(result=>{
      if(capturedEpoch!==epoch)throw Error('채팅이 다시 연결됐어요. 다시 눌러 주세요.');
      for(const f of listeners)f(userId,result);
      return result;
    });
    known.set(userId,task);task.catch(()=>{if(known.get(userId)===task)known.delete(userId);});
    while(known.size>400)known.delete(known.keys().next().value);
    return task;
  }
  function pump(){
    if(timer||!waiting.size)return;
    timer=setTimeout(()=>{
      timer=0;
      if(!valid()){waiting.clear();return;}
      const userId=[...waiting.keys()].at(-1);waiting.delete(userId);lastAt=Date.now();
      ask_(userId).catch(()=>{});
      pump();
    },Math.max(0,lastAt+GAP-Date.now()));
  }
  return{
    reset,
    onResult:f=>listeners.add(f),
    cached:userId=>known.get(userId),
    retain(ids){
      for(const table of [known,waiting])for(const id of table.keys())if(!ids.has(id))table.delete(id);
    },
    want(userId){
      if(!Number.isSafeInteger(userId)||known.has(userId))return;
      waiting.delete(userId);waiting.set(userId,true);
      while(waiting.size>MAX)waiting.delete(waiting.keys().next().value);
      pump();
    },
    get:(userId,force)=>ask_(userId,force),
    dispose(){clearTimeout(timer);waiting.clear();listeners.clear();},
  };
}

export function photoHtml(url,nickname){
  const first=esc(Array.from(nickname||'')[0]||'♪');
  return url&&String(url).startsWith('https://')?`<img src="${esc(url)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">${first}`:first;
}

export function photoError(event){
  if(event.target.matches?.('.avatar img'))event.target.remove();
}

export function spoonProfileUrl(id){
  return Number.isSafeInteger(id)&&id>0?'https://www.spooncast.net/kr/channel/'+id+'/tab/home':null;
}

// 청취자 창에 둘 단추. managerEdit:false(심사판)이면 매니저 지정·해제는 뺀다.
export function manageActions(result,{managerEdit=true}={}){
  const all=[['addManager','매니저 지정'],['removeManager','매니저 해제'],['banChat','채팅 금지'],['unbanChat','채팅 금지 해제'],['block','강제퇴장']];
  return all.filter(([a])=>{
    if(!managerEdit&&(a==='addManager'||a==='removeManager'))return false;
    return !(a==='addManager'&&result?.isManager===true||a==='removeManager'&&result?.isManager===false);
  });
}

const SAY={
  addManager:['매니저로 지정할까요?','매니저로 지정했어요.'],
  removeManager:['매니저에서 해제할까요?','매니저에서 해제했어요.'],
  banChat:['채팅을 금지할까요?','채팅을 금지했어요.'],
  unbanChat:['채팅 금지를 풀까요?','채팅 금지를 풀었어요.'],
  block:['이 방송에서 내보내고 다시 못 들어오게 할까요?','강제퇴장했어요.'],
};
const GIVE_ORDER=['roulette-give','lotto-give','points-give','bank-give','roulette-take','bank-take'];

// 이름을 눌렀을 때 뜨는 청취자 창.
//  hooks.giveOptions() → {ready,actions,roulettes} · hooks.give(person,action,options) → 주기 창
export async function openPerson({row,photo,lookup,manager,reply,hooks,canAct,managerEdit}){
  const profile=spoonProfileUrl(row.userId);
  const box=dialog('청취자',`<div class="personCard">
    <div class="row personHead"><span class="avatar big">${photoHtml(photo,row.nickname)}</span>
    <div class="grow"><b class="cut">${esc(row.nickname)}</b><small class="cut personTag">프로필을 불러오고 있어요</small>
    <div class="chatBadges">${badgesHtml({manager,planLevel:row.planLevel,vipGrade:row.vipGrade})}</div></div>
    ${profile?`<button type="button" class="soft personProfile" data-do="profile" title="스푼 프로필 열기" aria-label="자세히 보기 · 스푼 프로필 열기">자세히 보기${SVG('<path d="M14 4h6v6M20 4 10 14M10 5H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-5"/>')}</button>`:''}</div>
    <div class="personGroup personMain" data-group="talk"><button class="soft" data-do="reply">${ico('Reply')}답하기</button>
      <span class="personSlot" data-slot="points"></span><span class="personSlot" data-slot="manager"><button class="soft" disabled>${ico('Shield')}매니저 지정</button></span><span class="personSlot" data-slot="banChat"><button class="soft" disabled>${ico('Ban')}채팅 금지</button></span></div>
    <h3>더 하기</h3><div class="personGroup" data-group="give"><p class="quiet">주기 메뉴를 확인하고 있어요</p></div>
    <div class="personGroup" data-group="manage"><button class="soft" data-do="copy" disabled>고유닉 복사</button></div>
    <div class="personFar" data-slot="block"><p class="quiet" data-late>프로필을 불러오고 있어요</p></div>
    </div>`,'personDialog');
  box.addEventListener('error',photoError,true);
  const open=()=>box.isConnected&&box.open;
  let result=null,busy=false;
  box.onclick=async e=>{
    const b=e.target.closest('[data-do]');if(!b||busy)return;
    const job=b.dataset.do;
    if(job==='profile'&&profile){window.open(profile,'_blank','noopener,noreferrer');return;}
    if(job==='reply'){box.close();reply(row.nickname);return;}
    if(job==='copy'){
      try{await navigator.clipboard.writeText(result.person.tag);notify('고유닉을 복사했어요.');}catch{notify('복사하지 못했어요.');}
      return;
    }
    if(!result)return;
    if(!canAct())return notify('방송 중에만 할 수 있어요.');
    if(job.startsWith('give:')){
      const options=box.giveOptions,action=options?.actions.find(a=>a.id===job.slice(5));
      if(!action)return;
      box.close();
      hooks.give({id:result.person.id,tag:result.person.tag,nickname:result.person.nickname},action,options);
      return;
    }
    const [action,label]=manageActions(result,{managerEdit}).find(([a])=>a===job)||[];
    if(!action)return;
    const who=`${result.person.nickname} (${nameTag(result.person,'@')||'@고유닉 없음'})`;
    if(!await ask(label,`${who}\n${SAY[action][0]}`,label,'취소',action==='block'))return;
    if(!canAct())return notify('방송 연결을 확인해 주세요.');
    busy=true;
    try{
      await api('/api/live-action',{action,userId:result.person.id,token:result.token,liveId:result.liveId,requestId:crypto.randomUUID()});
      notify(`${result.person.nickname}님을 ${SAY[action][1]}`.replace('님을 채팅','님의 채팅'));
      if(action==='addManager'||action==='removeManager')hooks.managerChanged?.(result.person.id,action==='addManager');
    }catch(error){notify(`${label} 확인 실패: ${error.message} 다시 하기 전에 스푼에서 상태를 확인해 주세요.`);}
    finally{busy=false;}
  };
  // 주기 메뉴(봇에 그 명령이 있을 때만)
  hooks.giveOptions().then(options=>{
    if(!open())return;
    box.giveOptions=options;
    const list=GIVE_ORDER.map(id=>options?.actions?.find(a=>a.id===id)).filter(Boolean);
    // 포인트 주기는 위 큰 칸에, 나머지 주기·빼기는 ‘더 하기’에 둬요(시안 B 청취자 창).
    const points=options?.ready&&list.find(a=>a.id==='points-give'),rest=list.filter(a=>a!==points);
    $('[data-slot=points]',box).innerHTML=points?`<button class="soft" data-do="give:points-give" disabled>${ico('Coins')}${esc(points.label)}</button>`:'';
    $('[data-group=give]',box).innerHTML=!options?.ready?'<p class="quiet">봇이 방송에서 일할 때 줄 수 있어요.</p>'
      :rest.length?rest.map(a=>`<button class="soft" data-do="give:${esc(a.id)}" disabled>${esc(a.label)}</button>`).join(''):points?'':'<p class="quiet">쓸 수 있는 주기 명령이 없어요.</p>';
    if(result)for(const b of box.querySelectorAll('[data-do^="give:"]'))b.disabled=!canPick(result.person);
  },()=>{if(open())$('[data-group=give]',box).innerHTML='<p class="quiet">봇 연결을 확인해 주세요.</p>';});
  try{
    result=await lookup.get(row.userId,true);
    if(!open())return;
    const p=result.person,isManager=result.isManager===true||manager===true;
    if(p.profileUrl&&p.profileUrl!==photo)$('.avatar',box).innerHTML=photoHtml(p.profileUrl,p.nickname||row.nickname);
    $('.personTag',box).textContent=nameTag(p,'@')||(has.air?'고유닉을 확인하지 못했어요':'번호를 확인하지 못했어요');
    $('.chatBadges',box).innerHTML=badgesHtml({manager:isManager,planLevel:p.planLevel??row.planLevel,vipGrade:p.vipGrade??row.vipGrade});
    for(const b of box.querySelectorAll('[data-do^="give:"]'))b.disabled=!canPick(p);
    const manage=manageActions({...result,isManager:result.isManager??(manager===true?true:null)},{managerEdit});
    // 큰 칸: 매니저 지정(또는 해제) · 채팅 금지 / 더 하기: 채팅 금지 풀기 · 고유닉 복사 / 점선 아래 따로: 강제퇴장(한 번 더 물어요)
    const icon={addManager:'Shield',removeManager:'Shield',banChat:'Ban',unbanChat:'Ban',block:'LogOut'};
    const button=([a,label])=>`<button data-do="${a}" class="${a==='block'?'danger':'soft'}">${ico(icon[a])}${label}</button>`;
    const find=id=>manage.find(([a])=>a===id);
    const managerAction=find('addManager')||find('removeManager');
    $('[data-slot=manager]',box).innerHTML=managerAction?button(managerAction):'';
    $('[data-slot=banChat]',box).innerHTML=find('banChat')?button(find('banChat')):'';
    const extra=manage.filter(([a])=>a==='unbanChat');
    $('[data-group=manage]',box).innerHTML=extra.map(button).join('')+(p.tag||has.air?`<button class="soft" data-do="copy"${p.tag?'':' disabled'}>고유닉 복사</button>`:'');
    $('[data-slot=block]',box).innerHTML=find('block')?button(find('block'))+'<small>누르면 한 번 더 물어봐요</small>':'';
  }catch(error){
    if(open()){
      $('.personTag',box).textContent='프로필을 불러오지 못했어요';
      for(const slot of box.querySelectorAll('[data-slot=manager],[data-slot=banChat]'))slot.replaceChildren();
      $('[data-slot=block]',box).innerHTML=`<p class="quiet">${esc(error.message)}</p>`;
    }
  }
}

// 생중계 공지(2026-12-21 지원 님 "눌러서 청취자도 생중계 볼 수 있게 하기 … 공지사항이 자동으로 바뀌었다가 보스전 끝나면 다시 원래대로"):
//  보스전 동안 방송 공지를 생중계 주소로 바꾸고, 끝나면 원래 공지로 되돌린다. 무무에만 있다(먼치킨 봇은 공지를 바꿀 수 없다).
//  도는 곳은 앱에 하나(shell.js 가 만들고 1초마다 sync)이고, 작은 창과 보스 화면의 칸(mount)은 상태를 그리기만 한다.
import {api as call} from '../api.js';
import {ico} from '../icons.js';
import {normalizeLiveNotice} from '../../notice.js';

export const bossNoticeText=url=>normalizeLiveNotice('보스전 생중계 보러 오세요!\n'+url);
const ADDRESS=/^https:\/\/www\.xn--ok0bp87bn6g\.com\/b\/[a-hjkmnp-z2-9]{8}$/;
// 보스 상태를 읽는 간격: 자동으로만 기다릴 때 5초 · 보스전 중이거나 공지를 올려 둔 동안 2초
export const IDLE_MS=5000,FIGHT_MS=2000;
// 되돌리기가 안 될 때 다시 해 보는 간격 · 이만큼 안 되면 한 번 알린다(그 뒤에도 방송이 끝날 때까지 계속 해 본다)
const RETRY=[3000,6000,12000,30000],TELL_AFTER=3;
// 보스 상태를 아예 읽지 못할 때 끝난 것으로 보는 시간(보스전 하나는 몇 분이면 끝난다)
export const LOST_MS=10*60000;
const BUSY_TRIES=5;
// 스푼에 보내기 전에 멈춘 것이 확실한 엔진 답
const UNSENT=new Set(['BROADCAST_CHANGED','BROADCAST_NOT_STREAMING','NOTICE_CHANGED','NOTICE_UNREAD']);

export function createBossNotice({api=call,storage=globalThis.localStorage,notify=()=>{},now=Date.now,wait=ms=>new Promise(r=>setTimeout(r,ms))}={}){
  let account=null,scene=null,item=null,skip=null,auto=false;
  let fight=null,readAt=0,reading=false,working=false,fails=0,retryAt=0,missed={};
  const marks=new Set();
  const key=name=>'jun.bbang.boss-notice.'+account+(name?'.'+name:'');
  const load=name=>{try{return JSON.parse(storage.getItem(key(name)));}catch{return null;}};
  const paint=()=>{for(const m of marks)m();};
  const onAir=()=>!!scene&&scene.state==='streaming'&&Number.isSafeInteger(scene.liveId);
  const problem=(text,code)=>Object.assign(Error(text),{code});

  // 한 계정에 하나: {liveId, fightId, previous(보스전 전의 공지), target(우리가 올린 글), at, pending(보냈는지 아직 모름)}
  function keep(next){
    item=next;fails=0;retryAt=0;
    if(next)storage.setItem(key(),JSON.stringify(next));
    else try{storage.removeItem(key());}catch{/* 못 지워도 방송 번호가 다르면 쓰지 않는다. */}
  }
  // 이 판에는 저절로 바꾸지 않는다(직접 되돌림 · DJ가 공지를 고침)
  function rest(fightId){
    skip=fightId?{liveId:scene?.liveId??item?.liveId,fightId}:null;
    try{skip?storage.setItem(key('skip'),JSON.stringify(skip)):storage.removeItem(key('skip'));}catch{/* 이번에 켜 둔 동안은 기억한다. */}
  }
  const resting=(liveId,fightId)=>skip?.liveId===liveId&&skip.fightId===fightId;
  function open(id){
    account=id;item=skip=fight=null;auto=false;readAt=0;fails=0;retryAt=0;
    if(!id)return;
    const row=load();
    if(row&&Number.isSafeInteger(row.liveId)&&typeof row.previous==='string'&&typeof row.target==='string')item=row;
    skip=load('skip');auto=load('auto')===true;
  }

  // 이 방송은 끝났거나 다른 방송이 됐다. 같은 방송이 잠깐 끊긴 것(failed · 이어 붙이는 중)은 아니다.
  const gone=(b,liveId)=>b?.liveId!=null&&b.liveId!==liveId||b?.state==='idle'&&!b.resumable;
  // 보내기 바로 앞에서 다시 읽는다. 방송이나 계정이 바뀌었으면 보내지 않는다.
  async function current(liveId,owner){
    const {broadcast:b}=await api('/api/status');
    if(account!==owner||b?.liveId!==liveId||b.state!=='streaming'||(b.accountId!=null&&b.accountId!==owner))throw problem('방송이 바뀌었어요. 현재 방송을 확인해 주세요.',account===owner&&gone(b,liveId)?'GONE':'BROADCAST_CHANGED');
    return b.notice??'';
  }
  // 한 번만 바꾼다. 다른 곳에서 바꾸는 중이면 기다렸다 하고, 답이 끊겼으면 지금 공지로 확인한다.
  //  known: 보내기 앞에 엔진이 기억하던 글. 이미 보낼 글과 같았으면 그 기억으로는 바뀌었는지 확인할 수 없다.
  async function send(liveId,owner,notice,expect,known){
    for(let n=1;;n++){
      try{await api('/api/notice',{liveId,notice,expect});return;}
      catch(error){
        if(error?.code==='NOTICE_BUSY'&&n<BUSY_TRIES){await wait(700);continue;}
        // 엔진은 모든 오류에 code 를 붙인다. 스푼에 갔는지 모르는 실패는 problem.uncertain 으로 따로 알려 준다.
        const unsure=!error?.code||error.problem?.uncertain===true;
        if(!unsure&&UNSENT.has(error.code))throw error;
        const seen=await current(liveId,owner).catch(()=>null);
        if(seen===notice&&known!==notice)return;
        throw Object.assign(error,{unsure:unsure||seen===null||seen===notice});
      }
    }
  }
  async function work(fn){
    if(working)return false;
    working=true;paint();
    try{return await fn();}
    finally{working=false;paint();}
  }

  const target=()=>fight?.open&&ADDRESS.test(fight.url||'')?bossNoticeText(fight.url):null;
  const turnOn=({byHand=true}={})=>work(async()=>{
    const text=target(),liveId=scene?.liveId,owner=account,fightId=fight?.id;
    // 앞에서 보냈는지 모르던 기록은, 이번에 못 보냈어도 지우지 않는다.
    const held=item?.pending&&item.liveId===liveId?item:null;
    if(!text||!onAir())return false;
    if(byHand)rest(null);
    try{
      for(let n=1;;n++){
        const before=await current(liveId,owner);
        // 답이 끊긴 채 이미 올라간 글이면 먼저 적어 둔 원래 글을 지킨다. 앞 판의 글이 남아 있어도 같다.
        const previous=item?.liveId===liveId&&item.target===before?item.previous:before===text?'':before;
        const next={liveId,fightId,previous,target:text,at:now(),pending:true};
        try{keep(next);}catch{item=null;throw problem('이전 공지를 저장할 수 없어 공지를 바꾸지 않았어요.');}
        if(before===text)break;
        try{await send(liveId,owner,text,before,before);break;}
        catch(error){
          if(error?.code==='NOTICE_CHANGED'&&n<3)continue;
          // 바뀌지 않은 것이 확실하면 기록도 지운다. 모르면 남겨 두고, 다음에 보낼 때 엔진이 읽는 스푼의 지금 공지로 정한다.
          if(!error?.unsure)keep(held);
          throw error;
        }
      }
      const {pending,...row}=item,done={...row,at:now()};
      try{keep(done);}catch{item=done;/* 보내기 전에 남긴 값으로 이어 간다. */}
      notify('방송 공지를 생중계 링크로 바꿨어요.');
      return true;
    }catch(error){
      // 자동은 이 판에 세 번까지만 해 보고 알린다.
      missed={fightId,times:(missed.fightId===fightId?missed.times:0)+1};retryAt=now()+IDLE_MS;
      if(byHand)notify(error.message);
      else if(missed.times>=TELL_AFTER){rest(fightId);notify('생중계 공지를 올리지 못했어요. 보스 화면에서 단추를 눌러 다시 해 주세요.');}
      return false;
    }
  });

  const turnBack=({byHand=true}={})=>work(async()=>{
    const row=item,owner=account;
    if(!row||!onAir())return false;
    if(byHand)rest(row.fightId);
    try{
      const seen=await current(row.liveId,owner);
      // DJ가 그사이 공지를 직접 고쳤으면 그 글을 그대로 둔다.
      // 보냈는지 모르는 글은 엔진 기억이 틀릴 수 있어, 엔진이 스푼의 지금 글을 읽고 정하게 한다.
      if(seen!==row.target&&!row.pending){keep(null);return false;}
      // 보내는 사이 원래 글이 바뀌었으면(replaceUnder) 바뀐 글로 한 번 더 보낸다.
      for(let from=row.target;;){
        const to=item.previous;
        await send(row.liveId,owner,to,from,seen);
        if(item.previous===to)break;
        from=to;
        const next={...item,target:to,at:now()};
        try{keep(next);}catch{item=next;}
      }
      keep(null);
      notify('원래 공지로 되돌렸어요.');
      return true;
    }catch(error){
      if(error?.code==='GONE'||error?.code==='NOTICE_CHANGED'){if(account===owner)keep(null);return false;}
      retryAt=now()+RETRY[Math.min(fails,RETRY.length-1)];fails++;
      if(byHand)notify('원래 공지로 되돌리지 못했어요. 저절로 다시 해 볼게요.');
      else if(fails===TELL_AFTER)notify('원래 공지로 되돌리지 못했어요. 계속 다시 해 보고 있어요. 방송 공지를 한 번 확인해 주세요.');
      return false;
    }
  });

  async function read(){
    if(reading||!onAir()||now()<readAt)return;
    if(!auto&&!item&&!marks.size)return;
    reading=true;
    const owner=account,liveId=scene.liveId;
    try{
      const r=await api(`/api/bot/f/kiugi/fight/watch?dj=${owner}&room=${scene.room}`);
      if(account!==owner||scene?.liveId!==liveId)return;
      fight={id:typeof r?.id==='string'?r.id:null,open:r?.open===true,url:typeof r?.url==='string'?r.url:null,liveId};
    }catch{if(account===owner)fight=null;/* 모르는 것은 끝난 것이 아니다. */}
    finally{reading=false;readAt=now()+(item||fight?.open?FIGHT_MS:IDLE_MS);}
  }

  // 지금 할 일을 하나 고른다.
  async function step(){
    if(working||!account||!scene)return;
    if(item){
      // 방송이 바뀌었거나 끝났으면 보내지 않고 기록만 지운다. 이어 붙일 수 있는 방송은 기다린다.
      if(gone(scene,item.liveId)){keep(null);paint();return;}
      if(!onAir()||scene.updating)return;
      if(scene.notice===item.target){
        if(item.pending){const {pending,...done}=item;try{keep(done);}catch{item=done;}paint();}
      }else if(!item.pending&&scene.at>item.at){
        // 올린 뒤에 물은 상태인데 다른 글이다: DJ가 고쳤거나 편지함·자리 비움 공지가 올라왔다. 그 글을 지키고 이 판에는 저절로 바꾸지 않는다.
        const row=item;keep(null);rest(row.fightId);paint();return;
      }
      const over=resting(item.liveId,item.fightId)||(fight?.liveId===item.liveId?!fight.open||fight.id!==item.fightId:now()-item.at>LOST_MS);
      if(now()<retryAt)return;
      if(over)await turnBack({byHand:false});
      // 보냈는지 모르는 채 보스전이 이어지면 다시 올려 본다. 이미 올라가 있으면 엔진이 알려 줘 한 번만 올라간다.
      else if(item.pending&&target())await turnOn({byHand:false});
      return;
    }
    if(auto&&onAir()&&target()&&now()>=retryAt&&!resting(scene.liveId,fight.id))await turnOn({byHand:false});
  }

  // shell 이 그릴 때마다 부른다. s: /api/status 답 · room: 봇이 있는 방송 번호 · at: 그 상태를 물은 때(옛 상태로 다시 부를 수 있다)
  async function sync(s,room,at){
    const id=s?.bridge?.account?.id??null,b=s?.broadcast||{};
    if(id!==account&&!working)open(id);
    const before=scene;
    scene=id?{state:b.state,liveId:b.liveId??null,notice:b.notice??'',resumable:b.resumable===true,updating:s.noticeUpdating===true,room:room||0,at:at||0}:null;
    if(before?.liveId!==scene?.liveId){fight=null;readAt=0;}
    await step();
    await read();
    await step();
    paint();
  }

  function setAuto(on){
    if(!account)return;
    try{storage.setItem(key('auto'),JSON.stringify(on===true));}
    catch{paint();return notify('설정을 저장하지 못했어요. 남은 공간을 확인해 주세요.');}
    auto=on===true;missed={};retryAt=0;
    if(auto)rest(null);
    paint();void step();
  }
  function view(){
    const on=!!item&&!resting(item.liveId,item.fightId);
    const why=on?'':!onAir()?'방송을 시작하면 쓸 수 있어요.':fight?.open&&!target()?'키우기.com 주소를 아직 받지 못해 쓸 수 없어요. 잠깐 뒤에 다시 확인할게요.':!fight?.open?'보스가 나타나면 누를 수 있어요.':'';
    return{on,auto,busy:working,why,ready:!!account};
  }

  // 작은 창과 보스 화면의 칸. 지우는 함수를 돌려준다.
  function mount(el){
    const doc=el.ownerDocument,box=doc.createElement('div');
    box.className='bossNotice';
    box.innerHTML='<button type="button"></button><label><input type="checkbox">보스전마다 자동으로</label><small role="status"></small>';
    const [button,label,text]=box.children,check=label.querySelector('input');
    let shown='';
    button.onclick=()=>{void (view().on?turnBack():turnOn());};
    check.onchange=()=>setAuto(check.checked);
    const draw=()=>{
      const v=view(),mark=JSON.stringify(v);
      check.checked=v.auto;
      if(mark===shown)return;
      shown=mark;
      button.className=v.on?'soft':'primary';
      button.innerHTML=v.on?ico('Check')+'생중계 공지 올림 · 되돌리기':ico('Radio')+'청취자도 생중계 보게 하기';
      button.disabled=v.busy||!!v.why;
      check.disabled=!v.ready;
      text.textContent=v.on?'보스전이 끝나면 원래 공지로 저절로 돌아와요.':v.why||'방송 공지가 생중계 링크로 바뀌어요. 보스전이 끝나면 원래 공지로 돌아와요.';
    };
    marks.add(draw);readAt=0;draw();el.append(box);
    return()=>{marks.delete(draw);box.remove();};
  }

  const under=notice=>!!item&&item.liveId===scene?.liveId&&notice===item.target;
  return{sync,turnOn,turnBack,setAuto,view,mount,
    // 다른 공지(편지함·자리 비움)가 ‘이전 공지’로 적어 둘 글: 지금 글이 생중계 공지면 보스전 전의 글
    original:notice=>under(notice)?item.previous:notice,
    // 생중계 공지가 올라가 있는 동안 그 아래 깔린 글을 바꾼다(자리 비움에서 돌아올 때). 바꿨으면 true
    replaceUnder(notice,from,to){
      if(!under(notice)||item.previous!==from)return false;
      const {previous,...row}=item;
      try{keep({...row,previous:to});}catch{item={...row,previous:to};}
      return true;
    }};
}

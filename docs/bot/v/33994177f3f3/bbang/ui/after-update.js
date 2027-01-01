// 업데이트 뒤 가려지던 안내를 앞으로(2026-12-21 지원 님 "내가 말해서 업데이트는 했는데 씨발 안내팝업 이나 공지사항 처럼 가려져있던거"):
//  1) 제품 판(state.studioVersion — 설치판 0.28.x 가 아님)이 바뀐 뒤 처음 켜면 '업데이트 소식' 창을 한 번 저절로 연다.
//     이번 그림 안내를 제외하고 처음 설치(본 판 기록 없음)는 판만 적고 열지 않는다. 방송 중·큰 창이 떠 있으면 조용해질 때까지 미룬다.
//  2) '중요' 표시 주요공지를 안 읽었으면 게시판을 한 번 저절로 연다(한 글은 한 번만).
//  3) 받아 둔 새 판이 있거나 설치 숫자를 세는 중이면 화면 아래에 닫기 전까지 남는 줄을 둔다('업데이트 소식 알림'을 꺼도 보인다).
//     단추는 이미 있는 업데이트 동작(host.update 'install' · 'later')만 쓴다.
import {has,look} from '../look-name.js';
import {bigWindowOpen,SETTLE_MS} from '../../startup-gate.js';
import {broadcasting,watchTyping} from './announcements.js';
import {ask as askBox} from './common.js';

import {FEATURE_VERSION,showFeatures} from './feature-news.js';

export const NEWS_SEEN_KEY='jun.bbang.newsSeenVersion';
export const IMPORTANT_SHOWN_KEY='jun.bbang.importantShown';

// 첫 설치에도 이번 그림 소식을 보여 준다. 다른 판의 첫 설치는 판만 적는다.
export function newsDue(version,storage){
  const v=String(version||'').trim();
  if(!v)return false;
  let seen;
  try{seen=storage?.getItem(NEWS_SEEN_KEY);}catch{return false;}
  if(!seen && (!has.mumuNews || v!==FEATURE_VERSION)){try{storage?.setItem(NEWS_SEEN_KEY,v);}catch{}return false;}
  return seen!==v;
}
export function markNews(version,storage){try{storage?.setItem(NEWS_SEEN_KEY,String(version));}catch{}}

const shownList=storage=>{try{const a=JSON.parse(storage?.getItem(IMPORTANT_SHOWN_KEY)||'[]');return Array.isArray(a)?a:[];}catch{return [];}};
// 아직 저절로 보여 주지 않은 안 읽은 '중요' 글이 있나
export function importantDue(notices,storage){
  const shown=shownList(storage);
  return (Array.isArray(notices)?notices:[]).some(n=>n?.important&&n.unread&&!shown.includes(n.id));
}
// 게시판을 열었으면 지금 안 읽은 중요 글을 모두 보여 준 것으로 적는다(최근 50개만)
export function markImportant(notices,storage){
  const ids=(Array.isArray(notices)?notices:[]).filter(n=>n?.important&&n.unread).map(n=>n.id);
  const list=[...new Set([...shownList(storage),...ids])].slice(-50);
  try{storage?.setItem(IMPORTANT_SHOWN_KEY,JSON.stringify(list));}catch{}
}

// 큰 창을 저절로 띄워도 되는 때: 연결됨 · 방송 아님 · 첫 설정·저장·이동 중 아님 · 업데이트 예약 아님 · 화면 보임 · 큰 창 없음 · 켠 뒤 SETTLE_MS 지남
//  · 글 쓰는 중 아님(typing — announcements.js watchTyping 한 곳의 기준: 글자 칸에서 마지막 키 입력 TYPING_MS 안)
export function calmNow(ctx,{doc=globalThis.document,since=0,now=Date.now(),typing=()=>false}={}){
  return Boolean(ctx?.state && ctx.connected && !broadcasting(ctx) && !ctx.setupPending && !ctx.leaving && !ctx.saving &&
    !ctx.state.updateReserved && !doc?.hidden && !bigWindowOpen(doc) && now-since>=SETTLE_MS && !typing());
}

// 먼치킨 봇은 무무 소식 대신 자기 그림 안내(public/munchkin/news)를 띄운다. 무무 설치본에는 그 폴더가 없어 봇일 때만 불러온다.
const munchkinNews=look.id==='munchkin'?wire=>import('../../munchkin/news/bot.js').then(m=>m.botNews(wire)):null;

// 키우기 시즌3 참가 안내(1월 1일 0시부터 · 참가할 때까지 하루 한 번). 소식과 주요공지 다음 차례이고, 켜 둔 채 0시가 되어도 뜬다.
//  띄울지는 엔진이 서버 시각으로 정한다(state.season3.invite). 여기서는 언제 물어볼지만 정한다.
const S3_FROM=Date.parse('2027-01-01T00:00:00+09:00'),S3_TO=Date.parse('2027-01-31T00:00:00+09:00'),MIN=60000,BOARD_WAIT_MS=15000;
export function season3Invite(ctx,{doc=globalThis.document,now=Date.now,load=()=>Promise.all([import('/bot/v/33994177f3f3/kiugi-home/season3-invite.js'),import('../screens/kiugi.js')])}={}){
  let next=0,busy=false;
  return function look(){
    const at=now(),account=ctx.bot?.accountId;
    // 이 기기 시계가 하루까지 늦어도 묻고, 0시 앞뒤 5분은 10초마다 묻는다
    if(busy||!account||at<next||at<S3_FROM-1440*MIN||at>=S3_TO+1440*MIN)return;
    busy=true;next=at+(Math.abs(at-S3_FROM)<5*MIN?10000:MIN);
    void (async()=>{
      const [{openInvite},{kiugiApi}]=await load(),api=kiugiApi(ctx),state=await api('GET','f/kiugi/state');
      if(!state?.season3?.invite||account!==ctx.bot.accountId||!calmNow(ctx,{doc}))return;
      // 본 날을 먼저 적는다. 적지 못하면 띄우지 않아서 닫아도 자꾸 다시 뜨는 일이 없다
      await api('POST','f/kiugi/season3/seen');
      openInvite({doc,api,state});
    })().catch(e=>console.error(e)).finally(()=>{busy=false;});
  };
}

// shell.js paint 끝에서 부른다. 한 번 부를 때 하나만 연다(소식 먼저, 그다음 주요공지). 글 쓰는 중이면 다음 부름으로 미룬다.
export function startupOpeners(ctx,{openNews,openFeatures=showFeatures,ownNews=munchkinNews,storage=globalThis.localStorage,doc=globalThis.document,now=Date.now,invite=season3Invite(ctx,{doc,now}),holdBoard=()=>globalThis.MUNCHKIN_FIRST_DAY?.()===true}={}){
  const since=now(),typing=watchTyping(doc,now);
  let newsDone=false,boardDone=false,own=null;
  return function tick(){
    if(!calmNow(ctx,{doc,since,now:now(),typing}))return;
    if(newsDone&&boardDone){invite?.();return;}
    if(!newsDone&&ownNews){
      // 불러오지 못하면 이번 실행에서는 띄우지 않고 주요공지로 넘어간다
      if(!own){own=()=>'wait';void Promise.resolve(ownNews({live:()=>broadcasting(ctx)})).then(tick=>{own=tick;},e=>{console.error(e);own=()=>'done';});}
      const got=own();
      if(got==='wait')return;
      newsDone=true;if(got==='open')return;
    }
    if(!newsDone){
      const version=ctx.state.studioVersion;
      if(!version)return;
      if(newsDue(version,storage)){
        // 창을 만들다 오류가 나도 본 것으로 적는다 — 다시 띄우면 화면을 그릴 때마다 창이 또 떠서 메뉴를 못 누른다
        //  (2026-12-22 0.1.19·0.1.20 소식 글의 쉼표 하나 — 지원 님 "X눌러도 계속 떠서 아무것도 할수가 없어").
        let opened;try{opened=has.mumuNews&&version===FEATURE_VERSION?openFeatures(doc):openNews?.(ctx);}catch(e){console.error(e);opened=true;}
        if(!opened)return; // 열지 못했으면(다른 창이 막 뜸) 다음에 다시
        markNews(version,storage);newsDone=true;return;
      }
      newsDone=true;
    }
    if(!boardDone){
      const st=ctx.notices?.state?.();
      // 게시판 목록을 아직 못 받았으면 기다린다. 인터넷 문제로 끝내 못 받아도 시즌3 안내는 막지 않는다
      if(!st?.fetched){if(now()-since>=BOARD_WAIT_MS)invite?.();return;}
      // 휴대폰에 처음 온 DJ는 하루 동안 게시판을 저절로 열지 않는다(web/screen/m/news.js). 보여 준 것으로 적지 않아 하루 뒤에 열린다
      if(holdBoard()){invite?.();return;}
      boardDone=true;
      if(!importantDue(st.notices,storage))return;
      markImportant(st.notices,storage);
      if(!ctx.onBoard?.())void ctx.navigate('notices');
    }
  };
}

const BAR_CSS=`
.muUpdateBar{position:fixed;z-index:5;left:calc(var(--nav) + (100vw - var(--nav))/2);bottom:18px;transform:translateX(-50%);width:min(560px,calc(100vw - var(--nav) - 32px));
 display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 14px;border-radius:12px;background:var(--layer);color:var(--text);box-shadow:var(--rim),0 6px 24px #0003;line-height:1.55}
.muUpdateBar[hidden]{display:none}
.muUpdateBar p{flex:1 1 220px;margin:0;white-space:pre-line;overflow-wrap:anywhere}
.muUpdateBar .row{gap:6px;margin-left:auto}
`;
export const barReady=s=>['ready','countdown'].includes(s?.phase);
// 지금 설치할 수 있나: 무무는 쉴 때만(busy). 봇은 본체가 live(지금 방송 중인가)를 주고, 방송 중에도 한 번 물은 뒤 설치해요.
export const canInstall=(s,idle)=>barReady(s)&&(typeof s.live==='boolean'||!!idle&&s.busy===false);
export const askInstall=(s,ask=askBox)=>s?.live!==true||ask('방송 중에 설치할까요?','설치하는 1분쯤 봇이 방송에서 빠져요.\n그동안 온 채팅과 후원은 봇이 받지 못해요. 통장과 애청지수에도 안 들어가요.','지금 설치');
// 핫픽스 큰 창(ui/hotfix.js)이 맡는 때는 줄을 두지 않는다(같은 말 두 번 금지)
export const barShows=s=>barReady(s)&&!(s?.keepLive===true&&s?.hotfix===true);
// 줄에 보일 글: 본체 문구를 문장 끝마다 줄바꿈해서
export const barText=s=>String(s?.message||(s?.phase==='countdown'?'곧 업데이트하고 다시 켜요.':'새 버전을 받아 뒀어요.')).replace(/([.?!])\s+/g,'$1\n').trim();

export function updateBar(ctx,{host=globalThis.window?.studioWindow,doc=globalThis.document,every=(fn,ms)=>setInterval(fn,ms),stop=id=>clearInterval(id),ask=askBox}={}){
  if(typeof host?.update!=='function')return {check(){},el:null};
  const style=doc.createElement('style');style.textContent=BAR_CSS;doc.head.append(style);
  const bar=doc.createElement('div');
  bar.className='muUpdateBar';bar.hidden=true;bar.setAttribute('role','status');bar.setAttribute('aria-live','polite');
  bar.innerHTML='<p></p><div class="row"><button class="primary" data-op="install" hidden>지금 다시 켜기</button><button class="soft" data-op="later">나중에</button><button class="plain" data-op="close" aria-label="안내 닫기">닫기</button></div>';
  doc.body.append(bar);
  const text=bar.querySelector('p'),install=bar.querySelector('[data-op=install]'),closeButton=bar.querySelector('[data-op=close]');
  // closedFor: [나중에]·[닫기]를 누른 판. 그 판의 '받아 둠' 줄은 다시 띄우지 않지만, 15초 세기는 늘 보인다.
  let closedFor=null,last=null,timer=null,request=0,acting=false;
  const idle=()=>ctx.state?.broadcast?.state==='idle'&&!ctx.state?.startInProgress&&!ctx.starting;
  function paint(s){
    last=s;
    const show=barShows(s)&&(s.phase==='countdown'||closedFor!==String(s.version||''));
    bar.hidden=!show;
    if(!show){if(timer!==null){stop(timer);timer=null;}return;}
    text.textContent=barText(s);
    install.hidden=!canInstall(s,idle());
    closeButton.hidden=s.phase==='countdown';
    // 숫자 세기는 본체가 단계가 바뀔 때만 알려서, 세는 동안은 1초마다 다시 묻는다
    if(s.phase==='countdown'&&timer===null)timer=every(()=>void check(),1000);
    if(s.phase!=='countdown'&&timer!==null){stop(timer);timer=null;}
  }
  async function check(){
    const id=++request;let s;
    try{s=await host.update('status');}catch{return;}
    if(id===request)paint(s);
  }
  async function act(action){
    if(acting)return;acting=true;
    try{const s=await host.update(action);if(s&&typeof s==='object')paint({...last,...s});}catch{}
    finally{acting=false;void check();}
  }
  async function put(){
    if(typeof last?.live==='boolean'){await check();if(!canInstall(last)||!await askInstall(last,ask))return;}
    else if(!idle())return;
    await act('install');
  }
  bar.addEventListener('click',e=>{
    const op=e.target.closest?.('[data-op]')?.dataset.op;
    if(op==='install'){if(!install.hidden)void put();}
    else if(op==='later'){closedFor=String(last?.version||'');bar.hidden=true;void act('later');}
    else if(op==='close'){closedFor=String(last?.version||'');bar.hidden=true;}
  });
  host.onUpdate?.(()=>void check());
  void check();
  return {check,el:bar,get last(){return last;}};
}

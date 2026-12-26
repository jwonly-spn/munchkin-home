// 봇 프로그램의 방송 채팅 칸: 방송 관리 화면 오른쪽 칸, 그리고 따로 띄우는 채팅 창(manager.html?page=chat).
// 스푼 API 봇이 받은 채팅을 화면이 보일 때만 가져와 보여 준다(GET /api/open-chat?after=&boot=). 줄이 오는 동안은 1초마다, 30초 넘게 조용하면 2.5초마다.
// 채팅 글은 이 화면 메모리에만 최근 300줄 두고 아무 데도 저장하지 않는다. 방송이 바뀌거나 엔진이 다시 켜지면(boot) 비운다.
// 줄 종류(kind): listener(청취자) · dj(DJ) · bot(봇이 보낸 글) · gift(후원 알림 한 줄). 이름을 누르면 청취자 카드, ☆는 지정 채팅(focused-chat.js, 봇 프로그램 자리).
// 봇 글은 한 줄로 줄여 흐리게 보인다(누르면 펼친다). "봇 글 접기"를 켜면 봇 글을 숨긴다(이 PC에 기억).
// DJ는 아래 칸에서 봇 이름으로 글을 보낼 수 있다(POST /api/open-chat/send, 200자). DJ 자신의 이름으로 쓰는 채팅은 스푼 앱이나 송출 프로그램에서.
// 스푼 API 에는 채팅 가리기·내보내기가 없어서 이 칸에도 없다. "채팅 얼림"은 보이기만 한다.
// 위쪽(ChatFeed·composerState·roomText·pollDelay·giftText)은 문서 없이 돈다(노드 시험에서 바로 불러 쓴다). 화면 코드는 아래 mountBotChat. 모양은 bot-chat.css.
import {focusStore,starButton,FocusModel,refreshStars,dotColor,clock,badgeText,normName,normTag} from './focused-chat.js';
// 사람마다 같은 이름 색·같은 사람이 잇달아 쓴 줄 묶기(2026-10-10, 송출 창 DJ 채팅 칸과 같은 규칙 — 모양은 chat-view.css)
import {nameColor,continuesGroup} from './chat-view.js';
import {showId} from './listener-id.js';
// 방 상태 sync(기록 자동 잇기가 기다리게 함)의 짧은 말(2026-12-09)
import {syncRoomTitle,SYNC_ROOM_STATE} from './sync-ui.js';
// 채팅 단어 색칠(2026-12-12 대격변 묶음 3 — chat-paint.js): 청취자 줄을 내 단어·질문·명령으로 나눔(띠 색 + 글자 표 + 밑줄)
import {paintOf,splitHits,mountPaintTools,PAINT_KINDS} from './chat-paint.js';

export const CHAT_MAX=300,SEND_MAX=200;
// 받기 간격: 줄이 오는 동안 POLL_FAST_MS, QUIET_AFTER_MS 넘게 새 줄이 없으면 POLL_SLOW_MS
export const POLL_FAST_MS=1000,POLL_SLOW_MS=2500,QUIET_AFTER_MS=30000,ROOM_FED_MS=8000;
// 엔진이 잠깐 답하지 않을 때 쓰는 한 문장(프로그램 어디서나 같은 말)
export const ENGINE_DOWN_TEXT='먼치킨이 잠깐 응답하지 않아요. 곧 다시 이어져요.';
export const BOT_OFF_TEXT='봇이 꺼져 있어 채팅을 받지 못해요';
const FOLD_KEY='jun-bot-chat-fold';
// 채팅 글자 크기(2026-10-20): 보통·크게·아주 크게. 이 PC 에 기억한다(ui-preferences 가 창끼리 맞춘다). 배율은 bot-chat.css 의 data-size.
export const BOT_CHAT_SIZES=Object.freeze([['normal','보통'],['big','크게'],['huge','아주 크게']]);
export const BOT_CHAT_SIZE_KEY='jun-bot-chat-size';
export const chatSizeKey=v=>BOT_CHAT_SIZES.some(([k])=>k===v)?v:'normal';
export const nextChatSize=v=>BOT_CHAT_SIZES[(BOT_CHAT_SIZES.findIndex(([k])=>k===chatSizeKey(v))+1)%BOT_CHAT_SIZES.length][0];
// 글자 작게·크게 단추(2026-11-19 화이트 갤러리 '글자 보통 가 가'): 같은 세 단계를 한 칸씩, 끝에서는 그대로
export const stepChatSize=(v,d)=>{const at=BOT_CHAT_SIZES.findIndex(([k])=>k===chatSizeKey(v));return BOT_CHAT_SIZES[Math.max(0,Math.min(BOT_CHAT_SIZES.length-1,at+(d<0?-1:1)))][0];};
export const chatSizeLabel=v=>BOT_CHAT_SIZES.find(([k])=>k===chatSizeKey(v))[1];
export function readChatSize(storage){try{return chatSizeKey(storage?.getItem(BOT_CHAT_SIZE_KEY));}catch{return'normal';}}
export function writeChatSize(storage,value){const v=chatSizeKey(value);try{storage?.setItem(BOT_CHAT_SIZE_KEY,v);}catch{}return v;}
const KIND_LABEL={dj:'DJ',bot:'봇'};
const kindOf=v=>v==='dj'||v==='bot'||v==='gift'?v:'listener';
// 한 줄 정리. key: 지정 채팅이 같은 줄을 한 번만 받게(방송 번호 + 스푼 이벤트 번호). 후원 줄(gift)은 스푼 수(amount)를 함께 둔다.
export function chatRow(row,{liveId=null,boot=''}={}){
 const seq=Number(row?.seq);if(!Number.isSafeInteger(seq)||seq<0)return null;
 const at=Number(row?.at),kind=kindOf(row?.kind),id=String(row?.id??'').slice(0,120)||`${boot}:${seq}`,amount=Number(row?.amount);
 return{seq,id,key:`open:${row?.liveId??liveId??''}:${id}`,kind,tag:normTag(row?.tag),nickname:normName(row?.nickname),text:String(row?.text??'').slice(0,300),at:Number.isFinite(at)?at:null,...(kind==='gift'?{amount:Number.isFinite(amount)&&amount>0?Math.floor(amount):0}:{})};
}
// 후원 줄의 글: 스푼 수와 한마디(없으면 빈 글) → {amount:'300스푼', note:'“응원해요”'}
// 축하 순간(대격변 묶음 1): 방금(15초 안) 온 후원 줄마다 mk-feel.js 에 알린다 — 정한 스푼 수(처음 1,000) 이상이면 DJ 화면에만 폭죽. 지난 줄·처음 불러온 줄은 빼고.
export function celebrateGifts(rows,nowMs=Date.now(),send=detail=>{try{dispatchEvent(new CustomEvent('mk:celebrate',{detail}));}catch{}}){
 let sent=0;
 for(const r of rows||[]){if(r?.kind!=='gift'||!(r.amount>0)||!Number.isFinite(r.at))continue;const at=r.at<1e12?r.at*1000:r.at;if(nowMs-at>15000||at-nowMs>60000)continue;send({count:r.amount});sent++;}
 return sent;
}
// 받은 후원 줄을 창에 알린다(mk:gift-rows {rows, first}) — 방송 알림 캐릭터(broadcast-notice.js)가 채팅 칸이 이미 받은 것을 다시 쓴다.
export function tellGifts(win,rows,first=false){try{win?.dispatchEvent?.(new CustomEvent('mk:gift-rows',{detail:{rows,first}}));}catch{}}
export function giftText(row,num=v=>Number(v||0).toLocaleString('ko-KR')){return{amount:row?.amount>0?`${num(row.amount)}스푼`:'후원',note:row?.text?`“${row.text}”`:''};}
// 다음에 받을 때까지 기다릴 시간: 마지막 새 줄에서 quietMs 넘게 지났으면 느리게
export function pollDelay({now=Date.now(),lastLineAt=0,fast=POLL_FAST_MS,slow=POLL_SLOW_MS,quietMs=QUIET_AFTER_MS}={}){return now-(Number(lastLineAt)||0)>quietMs?Math.max(fast,slow):fast;}
// 받은 줄 모음. apply(엔진 답) → {reset: 지난 줄을 버렸는지, added: 새로 붙은 줄}. 같은 줄(seq)은 한 번만, 300줄까지.
export class ChatFeed{
 constructor(max=CHAT_MAX){this.max=max;this.boot='';this.liveId=null;this.last=0;this.rows=[];}
 query(){return{after:String(this.last),boot:this.boot};}
 apply(answer){
  const boot=String(answer?.boot??''),liveId=answer?.liveId??null;let reset=false;
  // 엔진을 다시 켰거나(boot) 다른 방송이 됐거나 방송이 끝났으면(liveId) 처음부터 다시 받는다.
  if(boot!==this.boot||String(liveId??'')!==String(this.liveId??'')){reset=this.rows.length>0;this.rows=[];this.last=0;this.boot=boot;this.liveId=liveId;}
  const added=[];
  for(const raw of Array.isArray(answer?.rows)?answer.rows:[]){
   const row=chatRow(raw,{liveId,boot});if(!row||row.seq<=this.last)continue;
   if(raw?.liveId!==undefined&&raw.liveId!==null&&String(raw.liveId)!==String(liveId??''))continue;
   this.rows.push(row);added.push(row);this.last=row.seq;
  }
  if(this.rows.length>this.max)this.rows.splice(0,this.rows.length-this.max);
  return{reset,added};
 }
 clear(){const had=this.rows.length>0;this.rows=[];return had;}
}
// 방 상태 한마디(채팅 칸 머리)
export function roomText(room){
 if(room?.state==='owner'||room?.ownerMismatch===true)return'기록 주인 확인 필요';
 if(room?.linked===false)return'스푼 연결 안 됨';
 // PC·휴대폰 기록 자동 잇기가 기다리게 함(방 상태 sync — 휴대폰 봇이 맡음 등, sync-ui.js)
 if(room?.state===SYNC_ROOM_STATE)return syncRoomTitle(room.error);
 return{live:'방송 중',waiting:'방송 대기',reconnecting:'다시 연결하는 중',relink:'다시 연결 필요',scope:'권한 확인 필요',blocked:'봇 계정 차단됨',error:'확인 필요',off:'봇 꺼짐',unavailable:'봇 꺼짐'}[room?.state]||'연결 확인 중';
}
// 채팅 칸이 비었을 때의 글
// unlinked: 스푼에 아직 연결하지 않았다(처음 실행) → 꺼져 있다는 말 대신 할 일을 적는다
export const UNLINKED_TEXT='스푼에 연결하면 여기에 채팅이 보여요.';
export function emptyText(room,{down=false}={}){
 if(down)return ENGINE_DOWN_TEXT;
 if(room?.linked===false||room?.state==='unlinked')return UNLINKED_TEXT;
 if(room?.state==='off'||room?.state==='unavailable'||room?.enabled===false)return BOT_OFF_TEXT;
 return room?.state==='live'?'아직 채팅이 없어요.':'방송이 시작되면 채팅이 여기에 보여요.';
}
// 보내기 칸: 봇이 방송에 들어가 있을 때(state 'live')만 쓸 수 있다. 200자까지.
export function composerState(room,text='',sending=false){
 const live=room?.state==='live'&&room?.enabled!==false&&!(room?.state==='owner'||room?.ownerMismatch===true),length=String(text??'').length,trimmed=String(text??'').trim().length;
 // 보내기 칸 안의 흐린 글로도 쓰여 짧게(380px 칸에서 잘리지 않게)
 const reason=live?'':room?.linked===false?'스푼에 연결하면 보낼 수 있어요.':room?.state==='waiting'?'방송이 시작되면 보낼 수 있어요.':room?.state==='reconnecting'?'다시 연결되면 보낼 수 있어요.':'봇이 방에 들어가면 보낼 수 있어요.';
 return{disabled:!live||sending,canSend:live&&!sending&&trimmed>0&&length<=SEND_MAX,length,left:SEND_MAX-length,over:length>SEND_MAX,reason};
}

// ── 화면 ──
function node(doc,tag,className,text){const e=doc.createElement(tag);if(className)e.className=className;if(text!==undefined)e.textContent=text;return e;}
const nearBottom=(el,gap=40)=>el.scrollHeight-el.scrollTop-el.clientHeight<gap;
// 채팅 칸 모양(bot-chat.css)은 bot.css 다음에 붙인다(같은 이름의 규칙을 덮는다).
function ensureCss(doc){
 try{
  if(!doc?.head||doc.querySelector?.('link[href="/bot/v/476f00c527e3/bot-chat.css"]'))return;
  const link=doc.createElement('link');link.rel='stylesheet';link.href='/bot/v/476f00c527e3/bot-chat.css';
  const base=doc.querySelector?.('link[href="/bot/v/476f00c527e3/bot.css"]');if(base?.after)base.after(link);else doc.head.append(link);
  // 이름 색 토큰(chat-view.css)은 채팅 칸 모양 다음에
  if(!doc.querySelector?.('link[href="/bot/v/476f00c527e3/chat-view.css"]')){const view=doc.createElement('link');view.rel='stylesheet';view.href='/bot/v/476f00c527e3/chat-view.css';if(link.after)link.after(view);else doc.head.append(view);}
 }catch{}
}
// host: 채팅 칸을 넣을 곳. popout: 따로 띄운 채팅 창(접기·새 창 단추 없음). fetchImpl: 시험에서 가짜 응답을 넣는다.
// openCard(row): 청취자 카드 열기. onClose: 접기 단추, onPopout: 새 창 단추. autostart:false 면 tick()·room() 을 직접 부른다(시험).
// now: 시험에서 시계를 바꿔 끼운다. 돌려주는 것: {tick, room, setRoom(room), focusInput(), wake(), stop(), delay() …}
export function mountBotChat({host,popout=false,fetchImpl=(...a)=>fetch(...a),store=focusStore(),openCard=null,onClose=null,onPopout=null,doc=document,win=typeof window!=='undefined'?window:null,pollMs=POLL_FAST_MS,roomMs=4000,autostart=true,now=()=>Date.now()}){
 ensureCss(doc);
 const feed=new ChatFeed(),model=new FocusModel();
 let room={state:'unknown'},stopped=false,timer=null,roomTimer=null,busy=false,sending=false,view='all',unread=0,fresh=0,lastLineAt=now(),fails=0,down=false,fedAt=0,note='',giftsTold=false;
 // 봇 글 접기: 따로 끄지 않았으면 켜 둔다(봇 글이 이어져도 청취자 글이 밀려나지 않게)
 const readFold=()=>{try{return win?.localStorage?.getItem(FOLD_KEY)!=='0';}catch{return true;}};
 let fold=readFold();
 // 알림 한 줄: DJ가 한 일의 결과(note)가 먼저, 없으면 엔진이 답하지 않는다는 안내
 // 방송 관리 창 오른쪽 칸에서는 머리 아래 알림 띠가 같은 말을 하므로 적지 않는다(칸 머리의 "연결 확인 중"만). 따로 띄운 채팅 창에는 띠가 없어 적는다.
 const paintStatus=()=>{status.textContent=note||(down&&popout&&feed.rows.length?ENGINE_DOWN_TEXT:'');};
 const say=text=>{note=String(text??'');paintStatus();};
 // 틀
 const box=node(doc,'section','bot-chat-box');box.setAttribute('aria-label','방송 채팅');
 const head=node(doc,'div','bc-head'),title=node(doc,'h2','bc-title','방송 채팅'),state=node(doc,'span','bc-state','연결 확인 중'),frozen=node(doc,'span','bc-frozen','채팅 얼림');frozen.hidden=true;frozen.title='스푼에서 채팅을 얼려 두었어요. 이 칸에서는 보기만 해요.';
 const tools=node(doc,'div','bc-tools');
 if(!popout){
  const pop=node(doc,'button','bc-icon','↗');pop.type='button';pop.title='채팅을 새 창으로 크게 보기';pop.setAttribute('aria-label','채팅 새 창으로 보기');pop.dataset.chatPopout='1';pop.addEventListener('click',()=>onPopout?.());
  const close=node(doc,'button','bc-icon','✕');close.type='button';close.title='채팅 칸 접기';close.setAttribute('aria-label','채팅 칸 접기');close.addEventListener('click',()=>onClose?.());
  tools.append(pop,close);
 }
 head.append(title,state,frozen,tools);
 const tabs=node(doc,'div','bc-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','채팅 보기');
 const allTab=node(doc,'button','bc-tab','채팅'),focusTab=node(doc,'button','bc-tab'),badge=node(doc,'span','bc-badge');allTab.type=focusTab.type='button';
 focusTab.append(node(doc,'span','','지정 채팅'),badge);badge.hidden=true;
 const foldButton=node(doc,'button','bc-fold','봇 글 접기');foldButton.type='button';
 const sizeButton=node(doc,'button','bc-size');sizeButton.type='button';
 // 2026-11-19 화이트 갤러리: 탭 둘은 한 묶음(bc-seg), 그 아래 줄(bc-opts)에 봇 글 접기 스위치와 글자 크기('글자 보통'은 예전처럼 누를 때마다 다음 크기, 옆의 가·가는 작게·크게)
 const seg=node(doc,'div','bc-seg'),opts=node(doc,'div','bc-opts'),sizes=node(doc,'span','bc-sizes');
 const smaller=node(doc,'button','bc-step','가'),bigger=node(doc,'button','bc-step bc-step-big','가');smaller.type=bigger.type='button';
 smaller.setAttribute('aria-label','채팅 글자 작게');bigger.setAttribute('aria-label','채팅 글자 크게');smaller.title='글자 작게';bigger.title='글자 크게';
 foldButton.setAttribute('role','switch');
 seg.append(allTab,focusTab);sizes.append(sizeButton,smaller,bigger);
 // [색칠] 단추와 작은 설정 칸(봇 글 접기 옆) — 바꾸면 채팅 줄을 다시 칠한다
 const paintTools=mountPaintTools({doc,storage:win?.localStorage,win,onChange:()=>{renderAll();if(view==='focus')renderFocus();}});
 opts.append(foldButton,paintTools.button,sizes);tabs.append(seg,opts,paintTools.panel);
 const chips=node(doc,'div','bc-chips');chips.setAttribute('role','group');chips.setAttribute('aria-label','지정한 사람');chips.hidden=true;
 const log=node(doc,'div','bc-log');log.setAttribute('role','log');log.setAttribute('aria-label','방송 채팅');
 const focusLog=node(doc,'div','bc-log bc-focus-log');focusLog.setAttribute('role','log');focusLog.setAttribute('aria-label','지정한 사람의 채팅');focusLog.hidden=true;
 const more=node(doc,'button','bc-more primary');more.type='button';more.hidden=true;
 const status=node(doc,'p','bc-status');status.setAttribute('role','status');
 // 보내기: 평소에는 한 줄, 칸에 들어가거나 적은 글이 있으면 커진다(bot-chat.css 의 [data-open])
 const compose=node(doc,'div','bc-compose'),label=node(doc,'label','bc-label','봇 이름으로 보내기'),input=node(doc,'textarea','bc-input');
 input.id=popout?'bc-text-pop':'bc-text';label.htmlFor=input.id;input.rows=1;input.maxLength=SEND_MAX;input.placeholder='봇 이름으로 보내기';
 const row=node(doc,'div','bc-row'),count=node(doc,'span','bc-count',`0/${SEND_MAX}`),send=node(doc,'button','primary bc-send','보내기');send.type='button';
 const why=node(doc,'p','bc-why');row.append(send,count);compose.append(label,input,row,why);
 box.append(head,tabs,chips,log,focusLog,more,status,compose);host.append(box);

 // 본 창은 visibilityState 가 늘 visible 이라 본체가 알려 준 windowHidden 도 본다(묶음 9 — 작업 표시줄로 내려도 채팅을 계속 받던 것. 따로 띄운 창은 알림이 없어 예전 그대로).
 //  방송 중(feed.liveId 있음)이면 내려 두어도 계속 받는다(검토 — 오래 내려 둔 동안의 줄·선물 연출을 놓치지 않게).
 const visible=()=>!stopped&&doc.visibilityState!=='hidden'&&(win?.studioWindow?.windowHidden?.()!==true||(feed.liveId!==null&&feed.liveId!==undefined))&&!host.hidden&&host.isConnected!==false;
 function personNode(r){
  const who=node(doc,'span','bc-who');
  if(r.kind==='dj'||r.kind==='bot'){who.append(node(doc,'b','bc-name',r.nickname||KIND_LABEL[r.kind]),node(doc,'span','bc-kind',KIND_LABEL[r.kind]));if(r.kind==='bot')who.append(node(doc,'span','bc-run'));return who;}
  const name=node(doc,'button','bc-name',r.nickname||(r.tag?showId(r.tag):'청취자'));name.type='button';name.title='주기·빼기 · 청취자 카드';
  if(r.tag&&openCard)name.addEventListener('click',()=>{Promise.resolve().then(()=>openCard(r)).catch(e=>say(e?.message||'청취자 카드를 열지 못했어요.'));});else name.disabled=!r.tag;
  who.append(name);
  if(r.kind==='gift'){who.append(node(doc,'span','bc-amount',giftText(r).amount));return who;}
  if(r.tag)who.append(starButton({tag:r.tag,nickname:r.nickname},{store,onError:say,onChange:added=>say(added?`${r.nickname||showId(r.tag)}님을 지정했어요. ‘지정 채팅’에서 모아 볼 수 있어요.`:`${r.nickname||showId(r.tag)}님을 지정 채팅에서 뺐어요.`)}));
  return who;
 }
 function lineNode(r,focused=false){
  const line=node(doc,'div','bc-line');line.dataset.kind=r.kind;line.dataset.seq=String(r.seq);
  // 청취자 줄은 사람마다 같은 이름 색(고유닉, 모르면 닉네임으로 정한다)
  if(r.kind==='listener'&&(r.tag||r.nickname))line.dataset.cn=String(nameColor(r.tag||r.nickname));
  const time=node(doc,'time','bc-time',clock(r.at));const body=node(doc,'div','bc-body');
  const who=personNode(r);if(focused&&r.tag){const dot=node(doc,'i','bc-dot');dot.style.setProperty('--fc-dot',dotColor(r.tag));who.prepend?.(dot);}
  const text=node(doc,'p','bc-text');
  // 청취자 줄만 색칠: 줄 띠(data-paint) + 이름 옆 글자 표 + 맞은 낱말 밑줄(색만으로 나누지 않는다)
  const mark=r.kind==='listener'?paintOf(r.text,paintTools.get()):{kind:null,hits:[]};
  if(mark.kind){line.dataset.paint=mark.kind;const tag=node(doc,'span','bc-paint-tag',PAINT_KINDS[mark.kind].tag);tag.dataset.paint=mark.kind;tag.title=PAINT_KINDS[mark.kind].label;who.append(tag);}
  if(mark.hits.length){for(const part of splitHits(r.text,mark.hits))text.append(part.hit?node(doc,'mark','bc-hit',part.text):doc.createTextNode(part.text));}
  else text.textContent=r.kind==='gift'?giftText(r).note:r.text;
  if(r.kind==='listener'||r.kind==='gift'){const target=r.kind==='gift'?body:text;target.title='누르면 봇 반응을 확인해요';target.addEventListener('click',()=>import('./reaction-log-ui.js').then(m=>m.explainLine(doc,r)));}
  body.append(who,text);line.append(body,time);
  // 봇 글은 한 줄로 줄여 두고, 누르면 그 줄을 펼친다. 접어 둔 묶음의 마지막 줄을 누르면 앞의 봇 글도 함께 펼친다(다시 누르면 접는다).
  if(r.kind==='bot'){line.title='누르면 펼쳐요';line.addEventListener('click',()=>{
   const on=!line.dataset.open;if(on)line.dataset.open='1';else delete line.dataset.open;
   if(!fold||line.nextElementSibling?.dataset?.kind==='bot')return;
   for(let p=line;p&&p.dataset?.kind==='bot';p=p.previousElementSibling){if(on)p.dataset.shown='1';else{delete p.dataset.shown;if(p!==line)delete p.dataset.open;}}
  });}
  return line;
 }
 // 봇 글이 이어지면 몇 번째인지 적어 둔다(접어 두었을 때 마지막 줄에 "+n"으로 보인다). 채팅 탭의 줄에만 쓴다.
 let runLen=0,lastLine=null;
 function stampRun(line,r){
  // 같은 청취자가 잇달아(90초 안에) 쓴 줄은 이름 줄을 감춘다(6줄마다 다시 보인다)
  const me={userId:r.tag||null,activity:r.kind!=='listener',mine:false,at:r.at,group:1};
  if(continuesGroup(lastLine,me)){me.group=lastLine.group+1;line.dataset.cont='1';}
  lastLine=me;
  if(r.kind!=='bot'){runLen=0;return line;}
  runLen++;if(runLen>1){line.dataset.run=String(runLen);const mark=line.querySelector?.('span.bc-run');if(mark){mark.textContent=`+${runLen-1}`;mark.title=`앞의 봇 글 ${runLen-1}개를 접어 두었어요. 누르면 펼쳐요.`;}}
  return line;
 }
 function paintTabs(){
  allTab.setAttribute('aria-pressed',String(view==='all'));focusTab.setAttribute('aria-pressed',String(view==='focus'));
  log.hidden=view!=='all';focusLog.hidden=view!=='focus';chips.hidden=view!=='focus';foldButton.hidden=view!=='all';
  const text=badgeText(unread);badge.textContent=text;badge.hidden=!text;focusTab.setAttribute('aria-label',text?`지정 채팅, 새 채팅 ${text}개`:'지정 채팅');
 }
 let size=readChatSize(win?.localStorage);
 function paintSize(){box.dataset.size=size;sizeButton.dataset.size=size;sizeButton.textContent='글자 '+chatSizeLabel(size);sizeButton.title='채팅 글자 크기를 바꿔요 (보통 → 크게 → 아주 크게)';sizeButton.setAttribute('aria-label','채팅 글자 크기: '+chatSizeLabel(size));smaller.disabled=stepChatSize(size,-1)===size;bigger.disabled=stepChatSize(size,1)===size;}
 function paintFold(){log.dataset.fold=fold?'on':'off';foldButton.setAttribute('aria-checked',String(fold));foldButton.title=fold?'이어진 봇 글은 마지막 한 줄만 보여요. 누르면 모두 보여요.':'이어진 봇 글을 마지막 한 줄로 접어요.';}
 function paintChips(){
  const marks=store.marks();chips.replaceChildren();
  if(!store.owner){chips.append(node(doc,'p','bc-empty',store.noOwnerText||'첫 방송 연결 뒤에 쓸 수 있어요.'));return;}
  if(!marks.tags.length){chips.append(node(doc,'p','bc-empty','채팅에서 이름 옆 ☆를 누르면 그 사람의 채팅만 여기에 모여요.'));return;}
  for(const tag of marks.tags){
   const chip=node(doc,'span','bc-chip');chip.style.setProperty('--fc-dot',dotColor(tag));
   chip.append(node(doc,'i','bc-dot'),node(doc,'span','',marks.names.get(tag)||showId(tag)));
   const x=node(doc,'button','bc-chip-x','✕');x.type='button';x.setAttribute('aria-label',`${marks.names.get(tag)||showId(tag)} 지정 빼기`);x.addEventListener('click',()=>{try{store.remove(tag);}catch(e){say(e.message);}});
   chip.append(x);chips.append(chip);
  }
 }
 function paintEmpty(){const old=log.querySelector?.('p.bc-empty'),text=down&&!popout?'연결을 다시 확인하고 있어요.':emptyText(room,{down});if(feed.rows.length){old?.remove();return;}if(old){if(old.textContent!==text)old.textContent=text;}else log.append(node(doc,'p','bc-empty',text));}
 function renderAll(){const follow=nearBottom(log);runLen=0;lastLine=null;log.replaceChildren(...feed.rows.map(r=>stampRun(lineNode(r),r)));paintEmpty();if(follow)log.scrollTop=log.scrollHeight;refreshStars(log,store);}
 function renderFocus(){const lines=model.view(),byKey=new Map(feed.rows.map(r=>[r.key,r]));focusLog.replaceChildren(...lines.map(l=>lineNode(byKey.get(l.key)||{seq:l.order,kind:'listener',tag:l.tag,nickname:l.nickname,text:l.text,at:l.at},true)));if(!lines.length)focusLog.append(node(doc,'p','bc-empty',store.marks().tags.length?'지정한 사람의 채팅을 기다리고 있어요.':'아직 지정한 사람이 없어요.'));focusLog.scrollTop=focusLog.scrollHeight;refreshStars(focusLog,store);}
 // 지정한 사람의 줄이면 지정 채팅에 넣는다. → 새로 들어가 보이는 줄인지
 function keep(r){if(r.kind!=='listener'||!r.tag)return false;const k=model.add({key:r.key,order:r.seq,tag:r.tag,nickname:r.nickname,text:r.text,at:r.at});if(k.line&&k.matched.length)store.learnName(r.tag,r.nickname);return k.kept&&k.visible;}
 function add(rows){
  if(!rows.length)return;
  const follow=nearBottom(log);log.querySelector?.('p.bc-empty')?.remove();
  // 접어 둔 봇 글은 "새 채팅 n개"에 세지 않는다
  let shown=0;
  const fx=rows.length<=5;
  for(const r of rows){const line=stampRun(lineNode(r),r);if(fx)line.classList?.add('mk-new');log.append(line);if(!(fold&&r.kind==='bot'))shown++;if(keep(r)&&view!=='focus')unread++;}
  while(log.childElementCount>CHAT_MAX)log.firstElementChild.remove();
  if(log.firstElementChild?.dataset?.cont)delete log.firstElementChild.dataset.cont;
  if(follow){log.scrollTop=log.scrollHeight;fresh=0;more.hidden=true;}else if(view==='all'&&shown){fresh+=shown;more.textContent=`새 채팅 ${fresh}개 ↓`;more.hidden=false;}
  if(view==='focus')renderFocus();
  paintTabs();
 }
 function paintRoom(){
  state.textContent=down?'연결 확인 중':roomText(room);state.dataset.state=down?'':room.state||'';
  frozen.hidden=room?.live?.isChatFrozen!==true;
  const bot=normName(room?.botName||room?.bot?.nickname);label.textContent=bot?`봇 이름으로 보내기 (${bot})`:'봇 이름으로 보내기';
  if(!feed.rows.length)paintEmpty();
  paintComposer();paintStatus();
 }
 // 보내기 칸의 흐린 글: 지금 보낼 수 없으면 그 까닭, 보낼 수 있으면 누구 이름으로 나가는지
 function paintComposer(){
  const st=composerState(room,input.value,sending);input.disabled=st.disabled;send.disabled=!st.canSend;count.textContent=`${st.length}/${SEND_MAX}`;count.dataset.over=String(st.over);why.textContent=st.reason;why.hidden=!st.reason;
  const bot=normName(room?.botName||room?.bot?.nickname),hint=st.reason||(bot?`${bot} 이름으로 채팅 올리기`:'봇 이름으로 채팅 올리기');if(input.placeholder!==hint){input.placeholder=hint;input.title=st.reason||'';}
  if(st.length)compose.dataset.open='1';else if(doc.activeElement!==input)delete compose.dataset.open;
 }
 async function json(url,init){const r=await fetchImpl(url,init);let data={};try{data=await r.json();}catch{}if(!r.ok){const e=Error(data.error||'요청을 처리하지 못했어요.');e.code=data.code;e.status=r.status;throw e;}return data;}
 // 엔진이 답하지 않는 것(요청이 닿지 않음)과 엔진이 거절한 것(status 있음)을 나눈다. 두 번 연달아 닿지 않으면 한 문장으로 알린다.
 function reached(ok){
  if(ok){fails=0;if(down){down=false;paintRoom();}return;}
  fails++;if(fails>=2&&!down){down=true;paintRoom();}
 }
 const delay=()=>pollDelay({now:now(),lastLineAt,fast:pollMs,slow:Math.max(pollMs,POLL_SLOW_MS)});
 // 채팅 한 번 받기
 async function tick(){
  if(busy||stopped)return;busy=true;
  try{
   if(visible()){
    let answer;
    try{answer=await json('/api/open-chat?'+new URLSearchParams(feed.query()),{cache:'no-store'});reached(true);}
    catch(e){if(e?.status===undefined)reached(false);return;}
    if(stopped)return;
    const {reset,added}=feed.apply(answer);
    if(added.length)lastLineAt=now();
    const live=feed.liveId!==null&&feed.liveId!==undefined;
    // 지난 줄을 버렸으면(다른 방송·엔진 다시 켬·방송 끝) 지정 채팅 줄도 새로 시작한다.
    if(reset){unread=0;fresh=0;more.hidden=true;if(live)model.reset(feed.liveId);else model.end();renderAll();for(const r of added)keep(r);renderFocus();paintTabs();}
    else{if(live)model.reset(feed.liveId);add(added);celebrateGifts(added,now());}
    // 방송 알림 캐릭터(2026-12-19 broadcast-notice.js — bot-shell.js 가 받는다): 받은 후원 줄을 알린다. 처음 받은 묶음·다시 받은 묶음은 first(지난 후원이라 띄우지 않는다).
    if(!popout&&(added.length||!giftsTold)){const first=reset||!giftsTold;giftsTold=true;tellGifts(win,added.filter(r=>r.kind==='gift'),first);}
   }
  }catch{}finally{busy=false;if(!stopped&&autostart){clearTimeout(timer);timer=setTimeout(()=>void tick(),delay());}}
 }
 // 방 상태: 틀(bot-shell.js)이 setRoom 으로 넣어 주는 동안(8초 안)에는 따로 받지 않는다. 따로 띄운 채팅 창은 스스로 받는다.
 async function loadRoom(){
  if(stopped)return;
  try{if(visible()&&!(fedAt&&now()-fedAt<ROOM_FED_MS)){room=await json('/api/open-room',{cache:'no-store'});paintRoom();}}catch(e){if(e?.status!==undefined){room={state:'unavailable'};paintRoom();}}
  finally{if(!stopped&&autostart){clearTimeout(roomTimer);roomTimer=setTimeout(()=>void loadRoom(),roomMs);}}
 }
 async function submit(){
  const st=composerState(room,input.value,sending);if(!st.canSend){if(st.over)say(`${SEND_MAX}자까지 보낼 수 있어요.`);else if(st.reason)say(st.reason);return;}
  sending=true;paintComposer();const text=input.value.trim();
  try{const r=await json('/api/open-chat/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text})});input.value='';lastLineAt=now();say(r.queued?'보낼 글에 넣었어요. 곧 봇 이름으로 올라가요.':'보냈어요.');}
  catch(e){say(e.code==='CHAT_UNAVAILABLE'?'지금은 보낼 수 없어요. 봇이 방송에 들어가 있는지 확인해 주세요.':e.status===undefined?ENGINE_DOWN_TEXT:e.message);}
  finally{sending=false;paintComposer();}
 }
 allTab.addEventListener('click',()=>{view='all';paintTabs();log.scrollTop=log.scrollHeight;});
 focusTab.addEventListener('click',()=>{view='focus';unread=0;paintChips();renderFocus();paintTabs();});
 sizeButton.addEventListener('click',()=>{size=writeChatSize(win?.localStorage,nextChatSize(size));paintSize();if(nearBottom(log))log.scrollTop=log.scrollHeight;});
 for(const [b,d] of [[smaller,-1],[bigger,1]])b.addEventListener('click',()=>{const next=stepChatSize(size,d);if(next===size)return;size=writeChatSize(win?.localStorage,next);paintSize();if(nearBottom(log))log.scrollTop=log.scrollHeight;});
 win?.addEventListener?.('storage',e=>{if(e.key===BOT_CHAT_SIZE_KEY||e.key===null){size=readChatSize(win?.localStorage);paintSize();}});
 foldButton.addEventListener('click',()=>{fold=!fold;try{win?.localStorage?.setItem(FOLD_KEY,fold?'1':'0');}catch{}paintFold();log.scrollTop=log.scrollHeight;fresh=0;more.hidden=true;});
 more.addEventListener('click',()=>{log.scrollTop=log.scrollHeight;fresh=0;more.hidden=true;});
 log.addEventListener('scroll',()=>{if(nearBottom(log)){fresh=0;more.hidden=true;}});
 input.addEventListener('input',()=>{if(note){note='';paintStatus();}paintComposer();});
 input.addEventListener('focus',()=>{compose.dataset.open='1';});
 input.addEventListener('blur',()=>{if(!input.value)delete compose.dataset.open;});
 // Enter 로 보내고 Shift+Enter 는 줄바꿈. 한글 입력 중(조합 중)에는 보내지 않는다.
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();void submit();}});
 send.addEventListener('click',()=>void submit());
 const unsubscribe=store.subscribe(()=>{model.setMarks(store.marks());paintChips();if(view==='focus')renderFocus();refreshStars(box,store);});
 const unforget=store.onForget(tag=>{model.forget(tag);const t=normTag(tag);feed.rows=feed.rows.filter(r=>r.tag!==t);renderAll();renderFocus();});
 const onVisible=()=>{if(doc.visibilityState!=='hidden'&&autostart){void tick();void loadRoom();}};
 doc.addEventListener?.('visibilitychange',onVisible);
 model.setMarks(store.marks());paintTabs();paintSize();paintFold();paintChips();renderAll();paintRoom();
 if(autostart){void tick();void loadRoom();}
 return{
  box,feed,model,tick,room:loadRoom,submit,delay,
  get view(){return view;},
  get fold(){return fold;},
  get down(){return down;},
  // 틀이 받은 방 상태(/api/open-room 의 답)를 넣어 준다. 그동안 이 칸은 방 상태를 따로 받지 않는다.
  setRoom(next){if(stopped||!next||typeof next!=='object')return;fedAt=now();room=next;paintRoom();},
  // 보내기 칸으로 간다(단축키 /)
  focusInput(){try{if(!input.disabled)input.focus();}catch{}},
  // 접었다 다시 열 때 바로 받는다.
  wake(){lastLineAt=now();if(autostart){clearTimeout(timer);clearTimeout(roomTimer);void tick();void loadRoom();}},
  stop(){stopped=true;clearTimeout(timer);clearTimeout(roomTimer);unsubscribe?.();unforget?.();doc.removeEventListener?.('visibilitychange',onVisible);}
 };
}

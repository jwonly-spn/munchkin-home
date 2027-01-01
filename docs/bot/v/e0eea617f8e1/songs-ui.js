// 신청곡 화면(방송 관리 창). 방송하면서 1~2초 보고 단추 하나로 처리하게: 위에 "지금 곡"과 [다음 곡], 아래에 기다리는 곡(곡마다 틀었음·건너뜀·지우기, 끌거나 ↑↓로 순서 바꾸기).
// 유튜브 자동 재생(12/5 결정)은 설정에서 켜면 봇이 가수·제목으로 찾아 숨은 창에서 틀고, 이 화면은 지금 곡·멈춤·다른 영상·볼륨만 보여 준다. 이 화면에 검색·복사·바깥 주소 열기는 없다(주소는 만들지도 열지도 않는다).
// 청취자가 유튜브 링크로 신청한 곡(yt.link)은 주소 대신 영상 제목(읽기 전엔 "유튜브 링크 신청")과 "링크로 신청" 표시만 — [다른 영상]은 없다(설계 8-3).
// render(ctx)는 방송 관리 페이지, boardWidget(el,data,ctx)는 방송 상황판의 신청곡 칸. ctx = {root,api,escape,num,head,toast,isCurrent,navigate,openListenerCard}
// 색은 프로그램 색(var(--…))만 쓴다(어두운 화면도 그대로). 목록은 화면이 보일 때만 3초마다 새로 읽는다.
// 켜기·끄기는 화면 머리줄의 스위치 하나("신청곡 쓰기"). [다음 곡]을 누르면 곡 이름을 알리고 [되돌리기]를 함께 보여 준다.
import {savedText} from './where-saved.js';
import {morph,switchHtml as headSwitchHtml,paintSwitch,dockSwitch,restNote,RESUME_HTML,bindResume} from './board-kit.js';
import {foldHtml,wireCalm} from './calm-ui.js';
import {headTip} from './games-ui.js';
// 2026-11-07 화면 정리: 설명은 제목 옆 ⓘ, 신청곡 설정은 "⚙ 신청곡 설정" 접는 칸(처음엔 닫힘), 명령어도 접는 칸, 긴 안내는 한 줄.
const POLL_MS=3000,ARM_MS=4000;
const STATUS_WORDS={done:'틀었음',skipped:'건너뜀',removed:'지움',cancelled:'청취자가 취소',cleared:'비움'};
const esc0=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n0=v=>Number(v||0).toLocaleString('ko-KR');
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
export const songLabel=x=>x?.artist?`${x.artist} - ${x.title}`:String(x?.title||'');
export function agoText(at,now=Date.now()){const s=Math.max(0,Math.round((now-Number(at||0))/1000));if(s<60)return '방금';const m=Math.floor(s/60);if(m<60)return m+'분 전';const h=Math.floor(m/60);return h<24?h+'시간 전':Math.floor(h/24)+'일 전';}
// 지금 곡이 언제 시작했는지: "방금 시작" / "3분 전부터"
export function startedText(at,now=Date.now()){const t=agoText(at,now);return t==='방금'?'방금 시작':t+'부터';}
export function boostText(b){
 if(!b)return '';if(!b.amount)return 'DJ가 앞당김';const p=n0(b.amount)+'포인트';
 return{reserved:p+'로 앞당김',committed:p+' 사용','commit-queued':p+' 사용',refunded:p+' 돌려줌','refund-queued':p+' 돌려줄 예정(통장이 켜지면)',missing:p+' · 통장 거래 내역 확인 필요'}[b.state]||p;
}
const nameHtml=(x,e)=>x.tag?`<button type="button" class="sg-name" data-sg-card="${e(x.tag)}" title="청취자 카드 열기">${e(x.nickname||x.tag)}</button>`:`<span>${e(x.nickname||'')}</span>`;
const boostPill=(x,e)=>x.boost?`<span class="sg-pill on">⏫ ${e(boostText(x.boost))}</span>`:x.boosting?'<span class="sg-pill on">앞당기는 중</span>':'';
// 단축 명령어와 이름이 겹칠 때 한 줄 안내
export function clashText(s){
 const names=(s?.clash||[]).join(' ');if(!names)return '';
 return s.enabled===false?`단축 명령어와 이름이 같아 켤 수 없어요: ${names}. 아래 "⚙ 신청곡 설정 › 더 자세히"에서 신청곡 명령어 이름을 바꾸거나, 단축 명령어 이름을 바꿔 주세요.`
  :`단축 명령어와 이름이 같아요: ${names}. 지금은 단축 명령어가 먼저 답하고 신청곡 명령은 답하지 않아요. 둘 중 하나의 이름을 바꿔 주세요.`;
}
// 저장하지 않은 변경 알리기(방송 관리 창의 changed·saved): 처음 고칠 때 changed(), 저장하거나 다시 불러오면 saved() → 다른 화면으로 갈 때 묻는다
export function unsavedEdits(changed,saved){let on=false;return{mark(){if(on)return;on=true;if(typeof changed==='function')changed();},clear(){if(!on)return;on=false;if(typeof saved==='function')saved();},has:()=>on};}
// [다음 곡]: 넘긴 뒤 알릴 글(곡 이름)과 되돌리는 길을 함께 돌려준다. before = 누르기 전의 지금 곡(없으면 null).
// 새 지금 곡이 생겼으면 그 곡을 대기 맨 앞으로 되돌리고(back), 지금 곡만 끝냈으면 끝낸 곡을 되살린다(restore).
export async function nextSong(api,{before=null}={}){
 const r=await api('f/songs/next',{}),now=r?.state?.playing||null,moved=!!now&&now.id!==before?.id;
 const quiet=/알리지 않았어요/.test(String(r?.message||''));
 return{result:r,text:moved?`지금 곡 · ${songLabel(now)}${quiet?' (채팅에는 알리지 못했어요)':''}`:r?.message||'다음 곡으로 넘겼어요.',undo:moved?{path:'back',body:{id:now.id}}:before?.id?{path:'restore',body:{id:before.id}}:null};
}
// 알림에 [되돌리기]를 붙여 보여 준다(toast(글,{label,run}) — 예전 알림은 글만 보인다). done(): 되돌린 뒤 화면을 새로 읽는다.
export function nextToast(next,{api,toast,done}={}){
 if(typeof toast!=='function')return;
 toast(next.text,next.undo?{label:'되돌리기',run:async()=>{try{const r=await api('f/songs/'+next.undo.path,next.undo.body);toast(r?.message||'되돌렸어요.');}catch(e){toast(e.message);}try{await done?.();}catch{}}}:undefined);
}

// 휴대폰 먼치킨(웹 봇 — html[data-web]): 서버에서 도는 봇이라 PC 소리로 노래를 틀 수 없다 → 유튜브 자동 재생 칸·안내를 그리지 않는다
//  (2026-12-12 지원 님 "자동 신청곡 같은거 웹봇에서 쓰는 의미가 없잖아" · 엔진도 웹에선 꺼진 것으로 본다 — songs.mjs cfg · 저장된 설정 값은 그대로)
export const onWeb=()=>typeof document!=='undefined'&&document.documentElement?.hasAttribute?.('data-web')===true;
// ── 유튜브 자동 재생 화면 조각 ──
const mmss=v=>{const t=Math.max(0,Math.floor(Number(v)||0));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');};
// 작은 선 그림(이모지·바깥 그림 없이): 경고 세모 · 멈춤 · 다시 틀기
const IC={warn:'<svg class="sg-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 3 20h18L12 4Zm0 6v4.5m0 3v.01"/></svg>',pause:'<svg class="sg-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>',play:'<svg class="sg-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 5 11 7-11 7V5Z"/></svg>'};
// 유튜브 문제 띠 글: [무슨 일, DJ 가 지금 할 수 있는 일] — 엔진(songs-auto.mjs)이 실제로 하는 것만 적는다.
//  쉬어요(serverOff): 틀던 곡은 끝까지(held), 다음 곡은 올리지 않는다 · 풀리면 다시 튼다.
//  못 찾음(broken): 찾기·영상 읽기가 잇달아 안 됨(연결·유튜브 화면) — 틀 차례인 곡은 넘기지 않고 붙잡아 다시 찾는다.
//  재생 안 됨(stuck): 지금 곡을 붙잡고 멈춤 — 지금 곡이 바뀌면([다음 곡]) 풀린다.
//  플레이어 창(playerGone): 창이 답이 없다 — 본체가 창을 다시 연다(yt-player.cjs).
//  소리가 한 번도 안 난 지금 곡을 [다음 곡]으로 넘기면 앞당기기 포인트는 돌려준다(markSilent).
export function ytBands(s){
 const y=s?.yt;if(!y)return [];
 const held=!y.on&&y.serverOff===true&&!!y.now;
 return [
  y.serverOff?['유튜브 자동 재생을 잠시 쉬어요.',held?'지금 곡은 끝까지 틀어요. 다음 곡부터는 다시 될 때까지 직접 틀고 [다음 곡]으로 넘겨 주세요.':'다시 될 때까지 곡을 직접 틀고 [다음 곡]으로 넘겨 주세요.']:null,
  y.on&&y.broken?['유튜브에서 곡을 찾지 못하고 있어요.','인터넷 연결을 확인해 주세요. 봇이 계속 다시 찾아보고, 급하면 곡을 직접 틀고 [다음 곡]으로 넘기면 돼요.']:null,
  y.on&&y.stuck?['유튜브 영상이 계속 재생되지 않아 자동 재생을 멈췄어요.','[다음 곡]을 누르면 다음 곡부터 다시 틀어 봐요. 소리가 안 난 곡의 앞당기기 포인트는 돌려줘요.']:null,
  y.on&&y.playerGone?['유튜브 플레이어 창이 답이 없어요.','봇이 창을 다시 열고 있어요. 잠깐 기다리면 이어서 틀어요.']:null,
 ].filter(Boolean);
}
// 곡마다 소리 크기 맞추기 꼬리표(설계 8-4 — 엔진 now.level, 정수 dB): 쉬운 말로 "조용한 곡이라 키웠어요"/"소리가 큰 곡이라 줄였어요"(숫자는 마우스를 올리면). 0·모름·끔이면 ''.
export function levelText(level,on=true){const lv=on!==false&&Number.isFinite(level)?Math.round(level):0;return lv>0?'조용한 곡이라 키웠어요':lv<0?'소리가 큰 곡이라 줄였어요':'';}
const ytSwitch=on=>headSwitchHtml('유튜브 자동 재생',on,{attrs:'data-sg-ytauto',hint:'끄면 봇이 노래를 틀지 않고 다음 곡만 채팅으로 알려요. 누르면 바로 저장돼요.'});
// 지금 곡 칸 안의 유튜브 플레이어 칸: 문제 띠(경고 모양 + 할 일 한 줄) + 한 덩어리 플레이어
//  머리 줄 "유튜브 자동 재생" 스위치(설정의 ytAuto 와 같은 값 — 누르면 바로 저장) · 영상 제목 · 채널 / 지난 시간 — 막대 — 전체 시간 / [멈춤]·[다른 영상]·[플레이어 보기] · 볼륨 · 소리 맞춤 꼬리표.
//  canShow=false 면 [플레이어 보기]는 감춘다(웹 미리 보기). 링크로 신청한 곡이면 "링크로 신청" 꼬리표가 붙고 [다른 영상]은 없다.
//  서버에서 끈 동안(serverOff) 끝까지 트는 곡이 있으면 그 곡과 [멈춤]·볼륨은 그대로 보인다([다른 영상]은 끈 동안 바뀌지 않아 감춤).
//  봇이 쉬는 동안(틀 수 없음)에는 스위치와 한 줄만 — 켜 둔 것이 보이고 여기서 끌 수 있게.
export function ytNowHtml(s,{escape:e=esc0,canShow=true}={}){
 const y=s?.yt,auto=s?.settings?.ytAuto===true;if(!y||!(y.on||auto))return '';
 const bands=ytBands(s).map(([head,todo])=>`<p class="sg-note warn">${IC.warn}<span><b>${e(head)}</b> ${e(todo)}</span></p>`).join('');
 const held=!y.on&&y.serverOff===true&&!!y.now,sw=ytSwitch(y.on||auto);
 if(!y.on&&!held)return `${bands}<div class="sg-yt"><div class="sg-yt-top">${sw}</div>${y.serverOff?'':'<div class="sg-yt-sub">봇이 켜지면 지금 곡부터 유튜브에서 저절로 틀어요.</div>'}</div>`;
 const n=y.now,pct=n&&n.dur>0?Math.min(100,Math.max(0,n.pos/n.dur*100)):0,cur=s.playing,link=cur?.yt?.link===true,vol=Math.round(Number(y.volume)||0);
 const lv=n?levelText(n.level,s.settings?.ytLevel):'';
 const level=lv?`<span class="sg-tag" title="곡마다 소리 크기 맞추기 · ${n.level>0?'+':'−'}${Math.abs(Math.round(n.level))}dB">${lv}</span>`:'';
 const info=n?`<div class="sg-yt-what"><span class="sg-yt-title" title="${e(n.title)}">${e(n.title)}</span><span class="sg-yt-sub">${e(n.channel)}</span>${link?'<span class="sg-tag">링크로 신청</span>':''}</div><div class="sg-yt-prog"><span>${mmss(n.pos)}</span><div class="sg-yt-bar" role="progressbar" aria-label="재생 위치" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><i style="width:${pct.toFixed(1)}%"></i></div><span>${mmss(n.dur)}</span></div>`
  :`<div class="sg-yt-sub">${cur?(y.stuck?'지금 곡에서 멈춰 있어요.':'유튜브 영상을 준비하고 있어요.'):'다음 곡이 지금 곡이 되면 유튜브에서 저절로 틀어요.'}${link?' <span class="sg-tag">링크로 신청</span>':''}</div>`;
 const other=!held&&!link&&n&&cur?.yt?.state==='found'?`<button type="button" class="sg-btn sm" data-yt-other="${e(cur.id)}">다른 영상</button>`:'';
 return `${bands}<div class="sg-yt"><div class="sg-yt-top">${sw}</div>${info}<div class="sg-yt-ctl"><button type="button" class="sg-btn sm sg-yt-pp" data-yt-pause>${y.paused?IC.play+'다시 틀기':IC.pause+'멈춤'}</button>${other}${canShow?'<button type="button" class="sg-btn sm" data-yt-show>플레이어 보기</button>':''}<span class="sg-yt-right">${level}<label class="sg-yt-vol"><span>볼륨</span><input type="range" min="0" max="100" step="1" value="${e(vol)}" data-yt-volume aria-label="유튜브 볼륨"><b>${e(vol)}</b></label></span></div></div>`;
}
// 유튜브 자동 재생이 꺼져 있을 때 "지금 곡" 칸의 한 줄: 무엇인지 한 문장 + [켜기](설정의 "유튜브에서 찾아 저절로 틀기"와 같은 값을 바로 저장). yt 칸이 없는 예전 자료·이미 켠 때는 ''.
export function ytOffHtml(s){
 if(!s?.yt||s.yt.on||s.settings?.ytAuto!==false)return '';
 return '<div class="sg-yt sg-yt-off"><div><div class="sg-yt-offh">유튜브에서 저절로 틀기</div><div class="sg-yt-sub">봇이 신청곡을 유튜브에서 찾아 차례대로 틀어요. 소리는 이 PC 스피커로 나와요.</div></div><button type="button" class="sg-btn sm" data-sg-ytauto="on">켜기</button></div>';
}
// 기다리는 곡 줄 아래 한 줄: 같은 모양 꼬리표 하나(유튜브 · 링크로 신청 · 찾는 중 · 못 찾음) + 작은 글. [다른 영상]은 오른쪽 단추 무리로(ytOtherBtn).
//  못 찾음(none): 틀 차례에 한 번 더 찾아보고 없으면 넘어간다(설계 5-2·5-3) · 아직 못 찾음(failed — 연결·화면 모양): 틀 차례에 넘기지 않고 다시 찾는다.
//  링크로 신청한 곡: 곡 이름 자리가 이미 영상 제목이라 꼬리표 + 채널·길이만.
export function ytRowHtml(x,{escape:e=esc0}={}){
 const y=x?.yt;if(!y)return '';
 const row=(tag,text='',sub='',warn=false)=>`<div class="sg-yt-row"><span class="sg-tag${warn?' warn':''}">${tag}</span>${text?`<span class="sg-yt-st" title="${e(text)}">${e(text)}</span>`:''}${sub?`<span class="sg-yt-ch">${e(sub)}</span>`:''}</div>`;
 const meta=[y.channel,y.sec?mmss(y.sec):''].filter(Boolean).join(' · ');
 if(y.link===true)return row('링크로 신청','',meta);
 if(y.state==='searching')return row('유튜브에서 찾는 중');
 if(y.state==='none')return row('유튜브에서 못 찾음','','차례가 오면 한 번 더 찾아보고, 없으면 넘어가요',true);
 if(y.state==='failed')return row('아직 못 찾음','','차례가 오면 다시 찾아요',true);
 if(y.state!=='found')return '';
 return row('유튜브',y.title,meta);
}
// 기다리는 곡 줄 오른쪽 단추 무리의 [다른 영상]: 글로 찾은 곡에만(링크 곡·못 찾은 곡은 '')
export function ytOtherBtn(x,{escape:e=esc0}={}){const y=x?.yt;return y&&y.link!==true&&y.state==='found'?`<button type="button" class="sg-btn sm" data-yt-other="${e(x.id)}">다른 영상</button>`:'';}

// 유튜브 단추 → 서버 요청(순수). dataset = 눌린 칸의 data-*, yt = 화면 자료의 yt, value = 볼륨 막대 값. 해당 없으면 null.
export function ytRequest(dataset,yt,value){
 const d=dataset||{};
 if('ytPause' in d)return{kind:'pause',path:'yt/pause',body:{paused:!yt?.paused}};
 if('ytOther' in d)return{kind:'other:'+d.ytOther,path:'yt/other',body:{id:d.ytOther}};
 if('ytVolume' in d){const v=Number(value);return Number.isFinite(v)?{kind:'volume',path:'yt/volume',body:{volume:Math.min(100,Math.max(0,Math.round(v)))}}:null;}
 return null;
}
// 유튜브 요청 줄: 같은 종류는 가장 새것 하나만 남기고(볼륨은 마지막 값), 앞 요청이 끝나면 차례로 보낸다 — 눌림을 말없이 버리지 않는다.
export function createYtQueue(call){
 const pending=new Map();let running=false;
 const drain=async()=>{if(running)return;running=true;try{while(pending.size){const [k,r]=pending.entries().next().value;pending.delete(k);try{await call(r.path,r.body);}catch{}}}finally{running=false;}};
 return{push(r){if(!r)return;pending.delete(r.kind);pending.set(r.kind,r);return drain();},size:()=>pending.size,busy:()=>running};
}
// 다시 그린 뒤 눌러 둔 칸에 초점을 돌려주기 위한 선택자(없으면 '')
export function ytFocusSelector(el){
 const d=el?.dataset||{},q=v=>String(v).replace(/["\\]/g,'\\$&');
 // 신청곡 줄(2026-12-12 대격변 묶음 3 신청곡 줄): ↑↓ 단추나 줄을 누른 채 순서가 바뀌어도 같은 곡에 초점이 남게
 const row=el?.closest?.('li[data-id][draggable]'),rid=row?.dataset?.id;
 if(rid&&'sgMove' in d)return `li[data-id="${q(rid)}"] [data-sg-move="${q(d.sgMove)}"]:not(:disabled), li[data-id="${q(rid)}"]`;
 if(rid&&el===row)return `li[data-id="${q(rid)}"]`;
 if('ytVolume' in d)return '[data-yt-volume]';if('ytPause' in d)return '[data-yt-pause]';if('ytShow' in d)return '[data-yt-show]';if('ytOther' in d)return `[data-yt-other="${q(d.ytOther)}"]`;if('sgYtauto' in d)return '[data-sg-ytauto]';
 return '';
}

// ── 화면 조각(문자열만 만든다: 시험에서 바로 부를 수 있게) ──
export function liveHtml(s,{escape:e=esc0,armed=null,historyOpen=false,fresh=new Set(),status,canShow=true}={}){
 const ytOn=!!(s.yt&&(s.yt.on||s.settings?.ytAuto)),cur=s.playing,w=s.waiting||[],cfg=s.settings||{},open=s.open!==false,on=s.enabled!==false,clash=clashText(s);
 // 꺼져 있으면 맨 위에 한 문장(켜기는 화면 머리줄의 스위치 하나로)
 const off=on?'':`<section class="sg-card"><h2 class="sg-h">신청곡 <span class="sg-pill">꺼짐</span></h2><p class="sg-sub">오른쪽 위 "신청곡 쓰기"를 켜면 청취자가 채팅으로 곡을 신청하고, 신청한 곡이 여기에 차례대로 모여요.</p>${clash?`<p class="sg-note">${e(clash)}</p>`:''}</section>`;
 // 봇이 쉬고 있을 때: 방송 중에 멈춘 것이면 [봇 다시 켜기]를 함께
 const rest=on&&!s.running?restNote(status):null;
 // 통장 안내는 봇이 켜져 있을 때만(쉬고 있으면 통장도 아직 안 켜졌을 뿐이라 "꺼져 있다"고 하지 않는다)
 const notes=on?[s.running&&cfg.boostPrice>0&&!s.bank?'통장이 꺼져 있어 지금은 앞당기기를 쓸 수 없어요.':'',clash].filter(Boolean):[];
 const hist=(s.history||[]).map(x=>`<li data-id="${e(x.id)}"><div><div class="sg-title">${e(songLabel(x))}</div><div class="sg-who"><span class="sg-pill">${e(STATUS_WORDS[x.status]||x.status)}</span>${x.dj?'':nameHtml(x,e)}<span>${e(agoText(x.doneAt||x.at,s.at))}</span>${x.boost?`<span>${e(boostText(x.boost))}</span>`:''}</div></div>
   ${['done','skipped','removed','cleared'].includes(x.status)?'<div class="sg-btns"><button type="button" class="sg-btn sm" data-sg-restore>되돌리기</button></div>':''}</li>`).join('');
 const histHtml=hist?`<details class="sg-card sg-fold" data-sg-history ${historyOpen?'open':''}><summary>지난 곡 ${(s.history||[]).length}곡</summary><ul class="sg-list sg-history">${hist}</ul></details>`:'';
 // 꺼져 있고 남은 곡도 없으면 켜기 칸과 지난 곡만
 if(!on&&!cur&&!w.length)return off+histHtml;
 const now=cur?`<div class="sg-now"><div class="sg-title">${e(songLabel(cur))}</div><div class="sg-who">${cur.dj?'<span>DJ가 넣은 곡</span>':`<span>신청</span>${nameHtml(cur,e)}`}<span>${e(startedText(cur.playedAt||cur.at,s.at))}</span>${boostPill(cur,e)}
   <button type="button" class="sg-btn sm" data-sg-back="${e(cur.id)}" title="잘못 넘겼을 때 눌러요. 이 곡은 대기 맨 앞으로, 앞 곡은 다시 지금 곡으로 돌아가요.">되돌리기</button></div></div>`
  :`<p class="sg-sub">${w.length?(cfg.announceNext===false?'[다음 곡]을 누르면 대기 1번 곡이 지금 곡이 돼요.':'[다음 곡]을 누르면 대기 1번 곡이 지금 곡이 되고, 채팅에도 알려요.'):'지금 곡이 없어요.'}</p>`;
 const rows=w.map(x=>{
  const arm=armed===x.id;
  return `<li data-id="${e(x.id)}" draggable="true" tabindex="0" aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown" aria-label="${x.pos}번 ${e(songLabel(x))} — Alt+↑↓로 순서 바꾸기" class="${fresh.has(x.id)?'in':''}"><span class="sg-no" title="끌어서 순서 바꾸기"><i class="sg-grip" aria-hidden="true"></i>${x.pos}</span>
   <div><div class="sg-title">${e(songLabel(x))}</div><div class="sg-who">${x.dj?'<span>DJ가 넣은 곡</span>':nameHtml(x,e)}<span>${e(agoText(x.at,s.at))}</span>${boostPill(x,e)}</div>${ytOn?ytRowHtml(x,{escape:e}):''}</div>
   <div class="sg-btns">${ytOn?ytOtherBtn(x,{escape:e}):''}<span class="sg-moves"><button type="button" class="sg-btn sm arrow quiet" data-sg-move="-1" aria-label="${x.pos}번 곡 위로" ${x.pos===1?'disabled':''}>↑</button><button type="button" class="sg-btn sm arrow quiet" data-sg-move="1" aria-label="${x.pos}번 곡 아래로" ${x.pos===w.length?'disabled':''}>↓</button></span>
   <button type="button" class="sg-btn sm" data-sg-status="done">틀었음</button><button type="button" class="sg-btn sm" data-sg-status="skipped">건너뜀</button><button type="button" class="sg-btn sm${arm?' armed':' quiet'}" data-sg-status="removed">${arm?'한 번 더 누르면 지워요':'지우기'}</button></div></li>`;
 }).join('');
 // 위 칸의 주 단추는 [다음 곡] 하나. 받기·마감은 보통 단추. 꺼져 있으면(남은 곡만 정리) "신청 안 받음"이고 마감·다시 받기는 없다.
 const pill=!on?'<span class="sg-pill">신청 안 받음</span>':`<span class="sg-pill${open?' on':''}">${open?'신청 받는 중':'신청 마감'}</span>`;
 const toggle=!on?'':open?'<button type="button" class="sg-btn" data-sg-open="false">신청 마감</button>':'<button type="button" class="sg-btn" data-sg-open="true">다시 받기</button>';
 return `${off}<section class="sg-card"><div class="sg-head"><div><h2 class="sg-h">지금 곡 ${pill}</h2>${now}</div>
   <div class="sg-actions">${toggle}
   <button type="button" class="sg-btn primary" data-sg-next ${w.length||cur?'':'disabled'}>${w.length?'다음 곡 ▶':cur?'지금 곡 끝내기':'다음 곡 ▶'}</button></div></div>
   ${onWeb()?'':ytNowHtml(s,{escape:e,canShow})+(on?ytOffHtml(s):'')}${rest?`<p class="sg-note jf-rest"><span>${e(rest.text)} 봇이 켜지면 채팅으로 신청을 받아요.</span>${rest.resume?RESUME_HTML:''}</p>`:''}${notes.map(t=>`<p class="sg-note">${e(t)}</p>`).join('')}</section>
  <section class="sg-card"><h2 class="sg-h">기다리는 곡 <span class="sg-count">${w.length}곡</span><button type="button" class="sg-later" data-sg-later hidden>순서가 바뀌었어요 · 눌러서 새로 보기</button></h2>
   ${w.length?`<ol class="sg-list" data-sg-list>${rows}</ol><p class="calm-note">끌어서 순서를 바꾸거나 ↑↓를 눌러요(곡을 고르고 Alt+↑↓ 도 돼요). [다음 곡]은 맨 위 곡부터 틀어요. 지우거나 건너뛴 곡의 앞당기기 포인트는 설정대로 돌려줘요.</p>`:`<p class="sg-empty">아직 기다리는 곡이 없어요. 청취자가 <b>${e(cfg.cmd||'!신청곡')} 가수-제목</b>으로 신청해요.</p>`}</section>
  ${histHtml}`;
}
export function commandsHtml(c,{escape:e=esc0}={}){
 const code=v=>`<code>${e(v)}</code>`;
 return `<div class="sg-cmds cg-cmds"><ul>
  <li>${code(c.cmd+' 가수-제목')} 곡을 신청해요(제목만 써도 돼요) · ${Number(c.perPerson)>0?`한 사람이 한 번에 ${e(String(c.perPerson))}곡까지 기다려요`:'한 사람이 기다리는 곡 수는 제한이 없어요'}</li>
  ${c.ytAuto&&!onWeb()?`<li>${code(c.cmd+' 유튜브 링크')} 그 영상을 그대로 틀어요(유튜브 자동 재생을 켰을 때)</li>`:''}
  <li>${code(c.cmd)} 내 순서를 봐요 · ${code(c.listCmd)} 기다리는 곡을 봐요</li>
  <li>${code(c.listCmd+' 지금')} 지금 곡 · ${code(c.listCmd+' 지난')} 지난 곡 · ${code(c.listCmd+' 찾기 노래 제목')} 이번 방송에서 찾기</li>
  <li>${code(c.cancelCmd)} 내 신청곡을 취소해요</li>
  ${c.boostPrice>0?`<li>${code(c.boostCmd)} ${e(n0(c.boostPrice))}포인트로 내 곡을 앞당겨요(먼저 앞당긴 곡이 먼저)</li>`:''}
  <li>DJ·매니저: ${code(c.nextCmd)} · ${code(c.removeCmd+' 번호')} · ${code(c.closeCmd)} · ${code(c.openCmd)}</li></ul></div>`;
}
const COMMAND_FIELDS=[['cmd','신청'],['listCmd','대기열 보기'],['cancelCmd','취소'],['boostCmd','앞당기기'],['nextCmd','다음 곡(DJ·매니저)'],['removeCmd','지우기(DJ·매니저)'],['closeCmd','마감(DJ·매니저)'],['openCmd','다시 받기(DJ·매니저)']];
// 화면 머리줄의 켜기·끄기 스위치("신청곡 쓰기"): 모든 봇 기능 화면이 같은 모양(board-kit.js). 누르면 바로 저장한다.
export const SWITCH_HINT='끄면 봇이 신청곡 명령어에 답하지 않아요. 누르면 바로 저장돼요.';
export const switchHtml=on=>headSwitchHtml('신청곡 쓰기',on,{attrs:'data-sg-switch',hint:SWITCH_HINT});
export function moreHtml(c,{escape:e=esc0}={}){
 const field=(key,label,help,min,max)=>`<label class="sg-field"><span>${label}</span><input type="number" data-sg-set="${key}" min="${min}" max="${max}" step="1" value="${e(c[key])}"><small>${help}</small></label>`;
 // 한 사람이 한 번에 기다릴 수 있는 곡 수: 1~10곡 + 제한 없음(0)
 const perSel=()=>{const v=Number(c.perPerson);const opts=[1,2,3,4,5,6,7,8,9,10,0].map(n=>`<option value="${n}"${n===v?' selected':''}>${n?n+'곡':'제한 없음'}</option>`).join('');return `<label class="sg-field"><span>한 사람이 한 번에 기다릴 수 있는 곡</span><select data-sg-set="perPerson" data-sg-num>${opts}</select><small>처음엔 1곡이에요. 넘치면 봇이 "곡이 나온 뒤에 또 신청해 주세요"라고 알려요.</small></label>`;};
 const check=(key,label)=>`<label class="sg-check"><input type="checkbox" data-sg-set="${key}" ${c[key]?'checked':''}> ${label}</label>`;
 const hint=t=>`<small class="sg-hint">${t}</small>`;
 return foldHtml('⚙ 신청곡 설정',`<section class="sg-set"><h3 class="sg-set-h">신청 받기</h3>
   <div class="sg-fields">${perSel()}${field('maxQueue','대기열에 둘 수 있는 곡','이만큼 차면 새 신청을 받지 않아요.',1,150)}</div></section>
  ${onWeb()?'':`<section class="sg-set"><h3 class="sg-set-h">유튜브 자동 재생</h3>
   ${check('ytAuto','유튜브에서 찾아 저절로 틀기')}${hint('봇이 신청곡을 유튜브에서 찾아 차례대로 틀어요.')}<p class="sg-note" data-sg-ytinfo hidden>소리는 PC 스피커로 나가요.<br>PC 소리를 방송에 넣는 DJ만 방송에 들려요(유튜브 광고도 같이 나갈 수 있어요).</p>
   ${check('ytLevel','곡마다 소리 크기 맞추기')}${hint('방송 첫 곡 소리 크기에 맞춰 곡마다 볼륨을 올리고 내려요.')}
   <div class="sg-fields one">${field('ytMaxMin','한 곡 최대 길이(분)','제목으로 찾을 때 이보다 긴 영상은 고르지 않아요. 3~30분. 링크 신청은 길이 제한이 없어요.',3,30)}</div></section>`}
  <section class="sg-set"><h3 class="sg-set-h">앞당기기</h3><p class="calm-note">앞당기기는 청취자가 포인트(게임·이벤트 보상으로 모이고, 통장 스푼과 따로)로 자기 신청곡을 앞으로 옮기는 기능이에요. 포인트는 앞당길 때 빠지고, 그 곡을 틀기 전에 지우거나 취소하면 돌려줘요.</p>
   <div class="sg-fields">${field('boostPrice','앞당기기 포인트','0이면 앞당기기를 쓰지 않아요.',0,100000)}</div></section>
  <details class="sg-more calm-fold plain"><summary>더 자세히 (돌려주기 · 알림 · 이어 가기 · 명령어 이름 · 모두 비우기)</summary><div class="calm-fold-body">
   ${check('refundOnRemove','틀기 전에 지우거나 취소하면 앞당기기 포인트 돌려주기')}${check('announceNext','[다음 곡]을 누르면 채팅에 알리기')}${check('carryOver','방송이 끝나도 기다리던 곡을 다음 방송에 이어 가기')}
   <div class="sg-fields">${COMMAND_FIELDS.map(([k,l])=>`<label class="sg-field"><span>${l} 명령어</span><input type="text" data-sg-set="${k}" value="${e(c[k])}" maxlength="30"></label>`).join('')}</div>
   <div class="sg-save"><button type="button" class="sg-btn" data-sg-clear>기다리는 곡 모두 비우기</button><small class="sg-sub">앞당기기 포인트는 돌려줘요.</small></div>
  </div></details>
  <div class="sg-save"><button type="button" class="sg-btn primary" data-sg-save>저장</button></div>`,{key:'songs-settings',sub:onWeb()?'한 사람 곡 수 · 대기열 · 앞당기기 · 명령어':'한 사람 곡 수 · 대기열 · 유튜브 자동 재생 · 앞당기기 · 명령어'})
  +foldHtml('청취자가 쓰는 명령어',commandsHtml(c,{escape:e}),{key:'songs-cmds',plain:true})
  +'<p class="calm-note">'+savedText('신청곡 기록은 이 PC에 저장돼요.<br>이어 가기를 켜고 먼치킨 모바일을 쓰면 기다리던 곡을 먼치킨 서버에도 저장해 이어 줘요.')+' 기다리던 곡은 방송이 끝나면 비우고(이어 가기를 켜면 다음 방송까지, 길어도 30일), 끝난 곡은 7일 뒤 지워요.</p>';
}
// 설정 저장 값: 그릴 때 읽어 둔 저장값(stored)에 화면에서 고친 칸을 덮는다(화면에 없는 칸 — 켜짐 등 — 을 잃지 않게)
export function settingsValue(stored,inputs){
 const value=plain(stored)?{...stored}:{};
 for(const {key,type,checked,value:v}of inputs)value[key]=type==='checkbox'?!!checked:type==='number'?Number(v):String(v??'').trim();
 return value;
}
// 상황판 "진행 중" 줄의 신청곡 칸(한 줄): 신청곡 · n곡 대기 · 지금(또는 다음) 곡 · [다음 곡]. 기다리는 곡도 지금 곡도 없으면 비운다.
// runLine: 상황판이 주는 한 줄 모양(이름 · 값). 없으면 같은 모양을 직접 만든다.
export function widgetHtml(d,{escape:e=esc0,runLine=null}={}){
 if(!d||d.error||!d.active)return '';
 const value=d.waiting?`${d.waiting}곡 대기`:'기다리는 곡 없음',next=(d.next||[])[0];
 const line=typeof runLine==='function'?runLine({label:'신청곡',value}):`<span class="jb-run-k">신청곡</span><span class="jb-run-v">${e(value)}</span>`;
 const sub=d.playing?`지금 ${songLabel(d.playing)}`:next?`다음 ${next.boosted?'⏫ ':''}${songLabel(next)}`:'';
 // 곡 이름은 한 줄(넘치면 …, 마우스를 올리면 전부): 칸이 좁아도 [다음 곡]이 아래로 밀려 줄이 두꺼워지지 않게
 return `${line}${d.open===false?'<span class="sg-pill">마감</span>':''}${sub?`<span class="sg-w-sub" title="${e(sub)}">${e(sub)}</span>`:''}<button type="button" class="sg-btn sm primary sg-w-btn jb-mini" data-sg-next>${d.waiting?'다음 곡 ▶':'지금 곡 끝내기'}</button>`;
}

// 화이트 갤러리 목록 보기의 신청곡 칸(2026-11-19 작업 6 — 봇 프로그램 상황판의 [목록 ›], ctx.list): 제목 "신청곡 n" · ● 신청 받는 중 + [마감](또는 ○ 신청 마감 + [다시 받기])
//  · [전체 보기](신청곡 화면) / 지금 곡 · 다음 곡 + [다음 곡]. 자료·엔진 길은 위 한 줄 칸·신청곡 화면과 같다(f/songs/next · f/songs/open). 모양은 board.css 봇 범위.
// 상황판 목록 칸의 ↑↓(2026-12-12 대격변 묶음 3 신청곡 줄): 다음 곡 몇 개의 순서를 상황판에서도 바꾼다(엔진 f/songs/move — 신청곡 화면의 ↑↓ 와 같은 길)
const moveBtns=(x,i,total,e)=>`<span class="sg-l-mv"><button type="button" class="jb-ghost jb-sm" data-sg-mv="-1" data-id="${e(x.id)}" aria-label="${i+1}번 곡 위로" ${i===0?'disabled':''}>↑</button><button type="button" class="jb-ghost jb-sm" data-sg-mv="1" data-id="${e(x.id)}" aria-label="${i+1}번 곡 아래로" ${i+1>=total?'disabled':''}>↓</button></span>`;
export function listWidgetHtml(d,{escape:e=esc0}={}){
 if(!d||d.error||!d.active)return '';
 const open=d.open!==false,next=(d.next||[])[0],n=Number(d.waiting)||0;
 const who=x=>x?.nickname?`<i>${e(x.nickname)}</i>`:'',btn=`<button type="button" class="jb-chk sg-l-next" aria-pressed="false" data-sg-next><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 5 9 7-9 7V5Zm12 0v14"/></svg>${n?'다음 곡':'지금 곡 끝내기'}</button>`;
 const rows=(d.playing?`<li><span class="sg-l-tag">지금</span><span class="sg-l-say"><b>${e(songLabel(d.playing))}</b>${who(d.playing)}</span>${next?'':btn}</li>`:'')
  +(d.next||[]).slice(0,3).map((x,i,all)=>`<li data-sg-row="${e(x.id)}"><span class="sg-l-tag">${i?i+1:'다음'}</span><span class="sg-l-say"><b>${x.boosted?'⏫ ':''}${e(songLabel(x))}</b>${who(x)}</span>${i?'':btn}${moveBtns(x,i,n||all.length,e)}</li>`).join('');
 return `<div class="sg-l"><div class="jb-sec-head wg-h"><h2>신청곡${n?` <span class="jb-count">${e(n0(n))}</span>`:''}</h2><span class="sg-l-state" data-open="${open}"><i aria-hidden="true"></i>${open?'신청 받는 중':'신청 마감'}</span>`
  +`<button type="button" class="jb-ghost jb-sm" data-sg-open="${open?'false':'true'}">${open?'마감':'다시 받기'}</button><button type="button" class="jb-link" data-sg-all>전체 보기</button></div><ul class="sg-l-rows">${rows}</ul></div>`;
}

const CSS=`.sg{display:grid;gap:14px;max-width:980px;font-size:15px;line-height:1.55;word-break:keep-all;overflow-wrap:break-word;}
.sg-card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:18px 20px;min-width:0}
.sg-head{display:flex;flex-wrap:wrap;align-items:flex-start;gap:12px 16px}.sg-head>div:first-child{flex:1;min-width:240px}
.sg-h{margin:0;font-size:18px;font-weight:800;display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;color:var(--ink)}
.sg-sub{margin:6px 0 0;color:var(--muted);font-size:15px}
.sg-note{margin:12px 0 0;padding:10px 14px;border-radius:12px;background:var(--soft);color:var(--ink);font-size:15px}
.sg-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.sg-btn{min-height:44px;padding:10px 18px;font-size:16px;font-weight:700;border-radius:11px;border:1px solid var(--line);background:var(--surface);color:var(--ink);white-space:nowrap}
.sg-btn.primary{background:var(--accent-fill,var(--accent));border-color:var(--accent-fill,var(--accent));color:var(--on-accent-fill,var(--surface))}
.sg-btn:disabled{opacity:.5;cursor:default}
.sg-btn.sm{min-height:40px;padding:6px 14px;font-size:15px}.sg-btn.arrow{min-width:40px;padding:6px 0}
.sg-ic{flex:none;width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.sg-note.warn{display:flex;align-items:flex-start;gap:10px;background:var(--warn-soft);color:var(--ink)}.sg-note.warn .sg-ic{margin-top:3px;color:var(--warn-ink)}.sg-note.warn b{font-weight:800;color:var(--warn-ink)}
.sg-tag{display:inline-flex;align-items:center;flex:none;font-size:13px;font-weight:700;line-height:1.4;border-radius:6px;padding:2px 8px;white-space:nowrap;background:var(--soft);color:var(--muted)}
.sg-yt .sg-tag,.sg-yt-row .sg-tag{box-shadow:inset 0 0 0 1px var(--line)}
.sg-tag.warn,.sg-yt-row .sg-tag.warn{background:var(--warn-soft);color:var(--warn-ink);box-shadow:none}
.sg-yt{margin-top:14px;padding:12px 16px 14px;border-radius:12px;background:var(--soft);display:grid;gap:10px;min-width:0}
.sg-yt-top{display:flex;align-items:center;min-width:0}.sg-yt-top .jf-switch{flex:1;justify-content:space-between;margin:0;font-size:14px;color:var(--muted)}
.sg-yt-top .jf-switch .jf-switch-b{min-height:32px;min-width:84px;padding:3px 12px 3px 6px;font-size:14px;background:var(--surface)}
.sg-yt-what{display:flex;align-items:baseline;gap:10px;min-width:0}
.sg-yt-title{min-width:0;font-size:16px;font-weight:800;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sg-yt-sub{font-size:14px;color:var(--muted)}.sg-yt-what .sg-yt-sub{flex:none;max-width:40%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sg-yt-what .sg-tag{align-self:center}
.sg-yt-prog{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:10px;font-size:14px;color:var(--muted);font-variant-numeric:tabular-nums}
.sg-yt-bar{height:6px;border-radius:999px;background:var(--line);overflow:hidden}.sg-yt-bar i{display:block;height:100%;border-radius:999px;background:var(--accent-fill,var(--accent))}
.sg-yt-ctl{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.sg-yt-pp{display:inline-flex;align-items:center;gap:6px}
.sg-yt-right{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:8px 14px;margin-left:auto}
.sg-yt-vol{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:700;color:var(--ink)}.sg-yt-vol input{width:120px}.sg-yt-vol b{min-width:2.2em;text-align:right;font-variant-numeric:tabular-nums}
.sg-yt-off{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 16px;padding:12px 16px}.sg-yt-off>div{flex:1 1 260px;min-width:0}.sg-yt-offh{font-size:15px;font-weight:800;color:var(--ink)}
.sg-yt-row{display:flex;align-items:center;gap:8px;margin-top:6px;font-size:14px;color:var(--muted);min-width:0}
.sg-yt-st{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sg-yt-ch{flex:none;max-width:60%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sg-yt-st+.sg-yt-ch::before{content:"· "}
.sg-set{margin-top:6px;padding:14px 16px 16px;border:1px solid var(--line);border-radius:12px}.sg-set+.sg-set{margin-top:12px}
.sg-set-h{margin:0 0 2px;font-size:15px;font-weight:800;color:var(--ink)}.sg-set .calm-note{margin:2px 0 0}
.sg-set .sg-hint{display:block;margin:-4px 0 0 30px;font-size:14px;color:var(--muted)}.sg-set .sg-note{margin:8px 0 4px 30px}.sg-set .sg-fields.one{grid-template-columns:minmax(0,300px)}
.sg .sg-btn.quiet,body[data-theme=on] .sg .sg-btn.quiet{border-color:transparent;background:none;box-shadow:none;color:var(--muted)}.sg .sg-btn.quiet:not(:disabled):hover{background:var(--soft);color:var(--ink)}.sg .sg-btn.arrow.quiet:not(:disabled){color:var(--ink)}
.sg-moves{display:inline-flex}
.sg-btn.armed{background:var(--blue-soft);border-color:var(--accent);color:var(--accent)}
body[data-theme=on] .sg-btn:not(.primary):not(.armed):not(.quiet){background:var(--soft)}body[data-theme=on] .sg-btn:not(.primary):not(.armed):not(.quiet):not(:disabled):hover{background:var(--blue-soft)}body[data-theme=on] .sg-yt .sg-btn:not(.primary):not(.armed){background:var(--surface)}body[data-theme=on] .sg-later{background:var(--blue-soft)}
.sg-pill{display:inline-flex;align-items:center;font-size:14px;font-weight:700;border-radius:999px;padding:3px 11px;white-space:nowrap;background:var(--soft);color:var(--muted)}
.sg-pill.on{background:var(--blue-soft);color:var(--accent)}
.sg-count{background:var(--soft);color:var(--muted);border-radius:999px;padding:0 10px;font-size:14px;font-weight:700}
.sg-now{margin-top:12px}.sg-now .sg-title{font-size:24px;line-height:1.3}
.sg-title{font-size:18px;font-weight:800;color:var(--ink);overflow-wrap:break-word;word-break:keep-all}
.sg-who{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-top:3px;font-size:15px;color:var(--muted)}
.sg .sg-name,.sg .sg-name:not(:disabled):hover{border:0;background:none;padding:0;min-height:0;font:inherit;font-weight:700;color:var(--ink);cursor:pointer;text-decoration:underline dotted;text-underline-offset:3px}
.sg-list{list-style:none;margin:12px 0 0;padding:0;display:grid}
.sg-list>li{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;padding:12px 4px;border-bottom:1px solid var(--line)}
.sg-list>li:last-child{border-bottom:0}
.sg-no{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:2.2em;text-align:center;font-size:18px;font-weight:800;color:var(--muted);cursor:grab;user-select:none}
.sg-grip{flex:none;width:8px;height:14px;background:radial-gradient(circle,currentColor 1.2px,transparent 1.5px) 0 0/4px 4.7px;opacity:.55}
.sg-list>li[draggable]:focus-visible{outline:2px solid var(--accent);outline-offset:-2px;border-radius:10px}
.sg-list>li[draggable]:focus-within{background:var(--acc-soft,var(--blue-soft));box-shadow:inset 3px 0 0 var(--accent-fill,var(--accent));border-radius:10px}
.sg-list>li[draggable]:focus-within .sg-no{color:var(--acc-ink,var(--accent))}
.sg-l-mv{display:inline-flex;gap:2px;margin-left:4px}.sg-l-mv button{min-width:32px;padding:0}
.sg-btns{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}
.sg-list>li.sg-drag{opacity:.45}.sg-list>li.sg-before{box-shadow:inset 0 3px 0 var(--accent)}.sg-list>li.sg-after{box-shadow:inset 0 -3px 0 var(--accent)}
.sg-list>li.in{animation:sg-in .35s ease-out}@keyframes sg-in{from{opacity:0;transform:translateY(-6px)}}
.sg-history>li{grid-template-columns:minmax(0,1fr) auto}.sg-history .sg-title{font-size:16px;font-weight:700}
.sg-later{border:0;background:var(--blue-soft);color:var(--accent);border-radius:999px;padding:3px 12px;font-size:14px;font-weight:700;min-height:0}
.sg-empty{text-align:center;color:var(--muted);padding:22px 0;font-size:15px;margin:0}
.sg-fold>summary,.sg-more:not(.calm-fold)>summary{cursor:pointer;font-weight:700;color:var(--muted);font-size:15px}
.sg-more:not(.calm-fold){margin-top:16px;border-top:1px solid var(--line);padding-top:12px}
.sg-more.calm-fold{margin-top:10px}
.sg>[data-sg-more]{display:grid;gap:10px}
.sg [data-sg-more]>.calm-note{margin:0 4px}
.sg-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:14px;margin-top:14px}
.sg-field{display:grid;gap:6px;align-content:start}.sg-field>span{font-weight:700;font-size:15px;color:var(--ink)}.sg-field small{color:var(--muted);font-size:14px}
.sg .sg-field input:not([type=checkbox]),.sg .sg-field select{font-size:16px;min-height:44px}
.sg-check{display:flex;align-items:center;gap:10px;font-size:15px;min-height:40px;margin-top:8px;color:var(--ink)}.sg-check input{width:20px;height:20px}
.sg-save{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-top:16px}
.sg-w-sub{flex:1 1 60px;min-width:0;font-size:14px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sg-w-btn{margin-left:auto}
@media (max-width:640px){.sg-card{padding:16px}.sg-list>li{grid-template-columns:auto minmax(0,1fr)}.sg-list>li .sg-btns{grid-column:1/-1;justify-content:flex-start}}
@media (prefers-reduced-motion:reduce){.sg-list>li.in{animation:none}}`;
function ensureStyle(){if(typeof document==='undefined'||document.getElementById('songs-ui-style'))return;const st=document.createElement('style');st.id='songs-ui-style';st.textContent=CSS;document.head.append(st);}
const sameKey=s=>JSON.stringify({...s,at:Math.floor(Number(s?.at||0)/60000)});
// 기다리는 곡의 순서가 바뀌었는가(뒤에 새 곡이 붙기만 한 것은 아니다)
export function orderChanged(prev,next){const a=(prev?.waiting||[]).map(x=>x.id),b=(next?.waiting||[]).map(x=>x.id);return !a.every((id,i)=>b[i]===id);}
// 지금 다시 그리지 않고 미룰까: 끄는 중이거나(끌던 곡이 사라지지 않게), 마우스가 목록 위에 있는데 순서가 바뀌었을 때(잘못 누르지 않게)
export function deferPaint({state,next,dragId=null,hoverList=false,force=false,hold=false}){return !force&&!!state&&(!!hold||!!dragId||!!hoverList&&orderChanged(state,next));}
// 끌어 놓은 뒤의 순서(곡 id 목록). before: 놓은 곡의 위쪽 절반에 놓았는지. 바뀐 것이 없거나 놓을 수 없으면 null.
export function dropOrder(ids,dragId,targetId,before){
 if(!dragId||!ids.includes(dragId)||targetId===dragId)return null;
 const rest=ids.filter(x=>x!==dragId);let at=rest.indexOf(targetId);if(at<0)return null;
 if(!before)at++;rest.splice(at,0,dragId);
 return rest.every((x,i)=>x===ids[i])?null:rest;
}

export async function render(ctx){
 const {root,api,head,toast=()=>{},isCurrent=()=>true,openListenerCard}=ctx,e=ctx.escape||esc0;
 // 설정 칸에 적고 저장하지 않은 것이 있으면 방송 관리 창에 알린다(다른 화면으로 갈 때 묻게). 켜기·끄기는 누르면 바로 저장된다.
 const edits=unsavedEdits(ctx.changed,ctx.saved);
 ensureStyle();
 root.innerHTML=(head?head('신청곡'):'<h1>신청곡</h1>')+'<div class="sg"><div class="sg" data-sg-live><section class="sg-card"><p class="sg-sub">불러오는 중이에요.</p></section></div><div data-sg-more></div></div>';
 headTip(root,'청취자가 채팅으로 신청한 곡이 차례대로 모여요. 기본은 다음 곡만 채팅으로 알려 주고, 지금 곡 칸의 "유튜브에서 저절로 틀기" [켜기]를 누르면 봇이 노래도 틀어요.');
 const live=root.querySelector('[data-sg-live]'),more=root.querySelector('[data-sg-more]'),page=live?.parentElement||root;
 // 머리줄 스위치("신청곡 쓰기"): 한 번 만들어 머리줄에 두고, 값만 고친다
 const holder=typeof document!=='undefined'?document.createElement('span'):null;let onoff=null;
 if(holder){holder.innerHTML=switchHtml(true);const sw=dockSwitch(root,holder.firstElementChild);if(sw&&!sw.parentElement)page.prepend?.(sw);onoff=sw?.querySelector?.('[data-sg-switch]')||null;}
 // form: 설정 칸을 그릴 때 읽은 저장값과 판 번호(저장할 때 그대로 보낸다 → 그사이 다른 곳에서 바뀌었으면 덮어쓰지 않고 알려 준다)
 let state=null,later=null,lastJson='',timer=null,stopped=false,busy=false,armed=null,armTimer=null,historyOpen=false,hoverList=false,dragId=null,clearArmed=0,form=null,volDrag=false;
 const alive=()=>!stopped&&isCurrent()&&root.isConnected!==false;
 const paint=(next,{force=false}={})=>{
  if(!alive())return;
  // 마우스가 목록 위에 있을 때는 순서를 갑자기 바꾸지 않는다(잘못 누르지 않게). 마우스가 나가면 바꾼다. 끄는 중에는 다시 그리지 않는다.
  // 볼륨 막대를 잡고 있는 동안(hold)은 다시 그리지 않는다(막대가 사라져 값이 안 보내지지 않게)
  if(deferPaint({state,next,dragId,hoverList,force,hold:volDrag})){later=next;const b=live.querySelector('[data-sg-later]');if(b&&orderChanged(state,next))b.hidden=false;return;}
  const fresh=new Set(state?(next.waiting||[]).map(x=>x.id).filter(id=>!(state.waiting||[]).some(x=>x.id===id)):[]);
  const sel=live.contains?.(document.activeElement)?ytFocusSelector(document.activeElement):'';
  state=next;later=null;live.innerHTML=liveHtml(state,{escape:e,armed,historyOpen,fresh,canShow:typeof window!=='undefined'&&typeof window.studioWindow?.ytPlayer==='function'});
  paintSwitch(onoff,state.enabled!==false);
  ctx.arrangeSongs?.({live,more,state,setYtAuto});
  if(sel)try{live.querySelector(sel)?.focus?.({preventScroll:true});}catch{}
 };
 const load=async({force=false}={})=>{
  let next;try{next=await api('f/songs/state');}catch(err){if(!state&&alive())live.innerHTML=`<section class="sg-card"><p class="sg-note">${e(err.message)}</p></section>`;return;}
  // 바뀐 것이 없으면 다시 그리지 않는다("n분 전"은 1분마다 한 번 새로)
  const json=sameKey(next);if(!force&&json===lastJson)return;lastJson=json;paint(next,{force});
 };
 const schedule=()=>{clearTimeout(timer);if(!stopped)timer=setTimeout(poll,POLL_MS);};
 const poll=async()=>{if(!alive()){stop();return;}if(!busy&&typeof document!=='undefined'&&document.visibilityState!=='hidden')await load();schedule();};
 const onVisible=()=>{if(document.visibilityState==='visible'&&alive())void load();};
 const stop=()=>{stopped=true;clearTimeout(timer);clearTimeout(armTimer);document.removeEventListener('visibilitychange',onVisible);};
 const act=async(path,body)=>{
  if(busy)return;busy=true;
  try{const r=await api('f/songs/'+path,body);if(!alive())return;if(r?.state){lastJson=sameKey(r.state);paint(r.state,{force:true});}if(r?.message)toast(r.message);}
  catch(err){if(alive())toast(err.message);}
  finally{busy=false;}
 };
 // 설정: 처음 한 번과 저장한 뒤에만 그린다(3초마다 새로 읽어도 적던 글이 지워지지 않게). 그릴 때 저장값과 판 번호를 함께 읽어 둔다.
 // keep: 적던 칸(저장 전)은 그대로 두고 판 번호·저장값만 새로 읽는다(켜기·끄기를 바로 저장한 뒤)
 const paintMore=async({keep=false}={})=>{
  if(!alive())return;let s=null;
  try{s=await api('settings');}catch{s=null;}
  if(!alive())return;
  const stored=plain(s?.settings?.songSettings)?s.settings.songSettings:{};
  form=s?{revision:s.revision,groupRevisions:s.groupRevisions,stored}:null;
  if(keep&&edits.has()&&more.querySelector('[data-sg-set]'))return;
  const open=!!more.querySelector('details.sg-more')?.open;
  more.innerHTML=moreHtml({...(state?.settings||{}),...stored},{escape:e});wireCalm(more);ctx.arrangeSongNotes?.(more);
  if(open)more.querySelector('details.sg-more')?.setAttribute('open','');
  edits.clear();
 };
 // 켜기·끄기: 지금 저장값에 켜짐만 바꿔 바로 저장한다(명령어 이름이 다른 명령과 겹치면 저장되지 않고 이유가 나온다). 설정 칸에 적던 것은 그대로 둔다.
 const setEnabled=async(on,btn)=>{
  if(busy)return;busy=true;if(btn)btn.disabled=true;
  try{
   const s=await api('settings'),stored=plain(s?.settings?.songSettings)?s.settings.songSettings:{};
   await api('settings',{changes:{songSettings:{...stored,enabled:on}},revision:s.revision,groupRevisions:s.groupRevisions});
   toast(on?'신청곡을 켰어요. 이제 채팅으로 신청을 받아요.':'신청곡을 껐어요. 봇이 신청곡 명령어에 답하지 않아요.');
   await load({force:true});await paintMore({keep:true});
  }catch(err){if(alive())toast(err.message);}
  finally{busy=false;if(btn?.isConnected)btn.disabled=false;}
 };
 // 유튜브 자동 재생 켜기·끄기(지금 곡 칸의 [켜기]·스위치): 설정의 "유튜브에서 찾아 저절로 틀기" 체크와 같은 값(songSettings.ytAuto)을 같은 저장 길로 바로 저장한다.
 // 설정 칸에 적던 것이 있어 다시 그리지 않을 때는 그 체크만 맞춘다([저장]이 옛 값으로 되돌리지 않게).
 const setYtAuto=async(on,btn)=>{
  if(busy)return;busy=true;if(btn)btn.disabled=true;
  try{
   const s=await api('settings'),stored=plain(s?.settings?.songSettings)?s.settings.songSettings:{};
   await api('settings',{changes:{songSettings:{...stored,ytAuto:on}},revision:s.revision,groupRevisions:s.groupRevisions});
   toast(on?'유튜브 자동 재생을 켰어요. 소리는 PC 스피커로 나가요.':'유튜브 자동 재생을 껐어요. 다음 곡은 채팅으로만 알려요.');
   await load({force:true});await paintMore({keep:true});
   const c=more.querySelector('[data-sg-set="ytAuto"]');if(c&&c.checked!==on){c.checked=on;const n=more.querySelector('[data-sg-ytinfo]');if(n)n.hidden=!on;}
  }catch(err){if(alive())toast(err.message);}
  finally{busy=false;if(btn?.isConnected)btn.disabled=false;}
 };
 // [다음 곡]: 넘긴 곡 이름을 알리고 [되돌리기]를 함께 보여 준다(잘못 눌렀을 때 바로 되돌리게)
 const next=async()=>{
  if(busy)return;busy=true;
  try{const r=await nextSong(api,{before:state?.playing||null});if(!alive())return;if(r.result?.state){lastJson=sameKey(r.result.state);paint(r.result.state,{force:true});}nextToast(r,{api,toast,done:()=>load({force:true})});}
  catch(err){if(alive())toast(err.message);}
  finally{busy=false;}
 };
 // 유튜브 단추(멈춤·다른 영상·볼륨): 다른 일 중이어도 버리지 않고 줄로 보낸다(같은 종류는 마지막 것만)
 const ytq=createYtQueue(async(path,body)=>{
  try{const r=await api('f/songs/'+path,body);if(!alive())return;if(r?.state){lastJson=sameKey(r.state);paint(r.state,{force:true});}if(r?.message)toast(r.message);}
  catch(err){if(alive())toast(err.message);}
 });
 const disarm=()=>{clearTimeout(armTimer);if(armed!==null){armed=null;if(state)paint(state,{force:true});}};
 if(onoff)onoff.onclick=()=>void setEnabled(!(state?.enabled!==false),onoff);
 bindResume(live,{api,toast,after:()=>load({force:true})});
 live.addEventListener('click',ev=>{
  const t=ev.target.closest?.('button');if(!t||t.disabled||!live.contains(t))return;
  const id=t.closest('li[data-id]')?.dataset.id;
  if(t.matches('[data-yt-pause],[data-yt-other]'))return void ytq.push(ytRequest(t.dataset,state?.yt));
  if(t.matches('[data-sg-ytauto]'))return void setYtAuto(t.dataset.sgYtauto==='on'||t.getAttribute('aria-checked')==='false',t);
  if(t.matches('[data-yt-show]')){try{void window.studioWindow?.ytPlayer?.('show');}catch{}return;}
  if(t.matches('[data-sg-next]'))return void next();
  if(t.matches('[data-sg-back]'))return void act('back',{id:t.dataset.sgBack});
  if(t.matches('[data-sg-open]'))return void act('open',{open:t.dataset.sgOpen==='true'});
  if(t.matches('[data-sg-later]')){if(later)paint(later,{force:true});return;}
  if(t.matches('[data-sg-card]')){if(openListenerCard)void openListenerCard({api,escape:e,toast,navigate:ctx.navigate,tag:t.dataset.sgCard});return;}
  if(t.matches('[data-sg-move]'))return void act('move',{id,dir:Number(t.dataset.sgMove)});
  if(t.matches('[data-sg-restore]'))return void act('restore',{id});
  if(t.matches('[data-sg-status]')){
   const status=t.dataset.sgStatus;
   // 지우기는 두 번 눌러야 한다(방송 중 잘못 누르지 않게)
   if(status==='removed'&&armed!==id){armed=id;paint(state,{force:true});clearTimeout(armTimer);armTimer=setTimeout(disarm,ARM_MS);return;}
   clearTimeout(armTimer);armed=null;return void act('status',{id,status});
  }
 });
 // 볼륨 막대: 놓을 때(change — 키보드 화살표도 같다)마다 값을 보낸다. 잡고 있는 동안은 다시 그리지 않고, 놓은 뒤에(change 가 먼저 지나가도록 한 박자 뒤) 미룬 화면을 그린다. 끄는 동안 값은 글자만 바꾼다.
 const volRelease=()=>{setTimeout(()=>{volDrag=false;if(later&&alive())paint(later,{force:true});},0);};
 live.addEventListener('pointerdown',ev=>{if(ev.target.matches?.('[data-yt-volume]')){volDrag=true;try{ev.target.setPointerCapture?.(ev.pointerId);}catch{}}});
 live.addEventListener('pointerup',ev=>{if(volDrag&&ev.target.matches?.('[data-yt-volume]'))volRelease();});
 live.addEventListener('pointercancel',ev=>{if(volDrag&&ev.target.matches?.('[data-yt-volume]'))volRelease();});
 live.addEventListener('input',ev=>{if(ev.target.matches?.('[data-yt-volume]')){const b=ev.target.parentElement?.querySelector('b');if(b)b.textContent=ev.target.value;}});
 live.addEventListener('change',ev=>{if(!ev.target.matches?.('[data-yt-volume]'))return;void ytq.push(ytRequest(ev.target.dataset,state?.yt,ev.target.value));if(!volDrag&&later)volRelease();});
 live.addEventListener('toggle',ev=>{if(ev.target.matches?.('[data-sg-history]'))historyOpen=ev.target.open;},true);
 live.addEventListener('pointermove',ev=>{const over=!!ev.target.closest?.('[data-sg-list]');if(hoverList&&!over&&later&&!dragId)paint(later,{force:true});hoverList=over;});
 live.addEventListener('pointerleave',()=>{hoverList=false;if(later&&!dragId)paint(later,{force:true});});
 // 키보드로 순서 바꾸기(2026-12-12 대격변 묶음 3 — 끌기만으로 하지 않게): 기다리는 곡 줄(또는 그 안 단추)에 초점을 두고 Alt+↑ / Alt+↓
 live.addEventListener('keydown',ev=>{
  if(!ev.altKey||ev.ctrlKey||ev.metaKey||ev.isComposing||(ev.key!=='ArrowUp'&&ev.key!=='ArrowDown'))return;
  const li=ev.target.closest?.('[data-sg-list] li[data-id][draggable]');if(!li||ev.target.matches?.('input,textarea,select'))return;
  ev.preventDefault();
  if(ev.target!==li)li.focus?.({preventScroll:true});
  void act('move',{id:li.dataset.id,dir:ev.key==='ArrowUp'?-1:1});
 });
 // 끌어서 순서 바꾸기
 const marks=()=>live.querySelectorAll('.sg-before,.sg-after').forEach(li=>li.classList.remove('sg-before','sg-after'));
 live.addEventListener('dragstart',ev=>{const li=ev.target.closest?.('li[data-id][draggable]');if(!li)return;dragId=li.dataset.id;li.classList.add('sg-drag');try{ev.dataTransfer.effectAllowed='move';ev.dataTransfer.setData('text/plain',dragId);}catch{}});
 live.addEventListener('dragover',ev=>{const li=ev.target.closest?.('[data-sg-list] li[data-id]');if(!dragId||!li)return;ev.preventDefault();marks();if(li.dataset.id===dragId)return;const r=li.getBoundingClientRect();li.classList.add(ev.clientY<r.top+r.height/2?'sg-before':'sg-after');});
 live.addEventListener('drop',ev=>{
  const li=ev.target.closest?.('[data-sg-list] li[data-id]');if(!dragId||!li||!state)return;ev.preventDefault();
  const ids=dropOrder((state.waiting||[]).map(x=>x.id),dragId,li.dataset.id,li.classList.contains('sg-before'));
  marks();dragId=null;live.querySelectorAll('.sg-drag').forEach(x=>x.classList.remove('sg-drag'));
  if(ids)void act('reorder',{ids});else if(later)paint(later,{force:true});
 });
 live.addEventListener('dragend',()=>{marks();live.querySelectorAll('.sg-drag').forEach(li=>li.classList.remove('sg-drag'));dragId=null;if(later)paint(later,{force:true});});
 for(const type of ['input','change'])more.addEventListener(type,ev=>{if(ev.target?.matches?.('[data-sg-set]'))edits.mark();});
 // 유튜브 자동 재생을 켜는 순간 안내 두 줄을 보여 준다
 more.addEventListener('change',ev=>{if(ev.target?.matches?.('[data-sg-set="ytAuto"]')){const n=more.querySelector('[data-sg-ytinfo]');if(n)n.hidden=!ev.target.checked;}});
 more.addEventListener('click',async ev=>{
  const t=ev.target.closest?.('button');if(!t||t.disabled)return;
  if(t.matches('[data-sg-clear]')){
   if(Date.now()-clearArmed>ARM_MS){clearArmed=Date.now();t.textContent='한 번 더 누르면 모두 비워요';t.classList.add('armed');setTimeout(()=>{if(t.isConnected){t.textContent='기다리는 곡 모두 비우기';t.classList.remove('armed');}},ARM_MS);return;}
   clearArmed=0;t.textContent='기다리는 곡 모두 비우기';t.classList.remove('armed');return void act('clear',{confirm:true});
  }
  if(!t.matches('[data-sg-save]'))return;
  const inputs=[...more.querySelectorAll('[data-sg-set]')].map(i=>({key:i.dataset.sgSet,type:'sgNum' in i.dataset?'number':i.type,checked:i.checked,value:i.value}));
  t.disabled=true;
  try{
   // 그릴 때 읽은 판 번호로 저장한다. 그때 읽지 못했으면 지금 읽는다.
   const rev=form||await api('settings').then(s=>({revision:s.revision,groupRevisions:s.groupRevisions,stored:plain(s?.settings?.songSettings)?s.settings.songSettings:{}}));
   await api('settings',{changes:{songSettings:settingsValue(rev.stored,inputs)},revision:rev.revision,groupRevisions:rev.groupRevisions});
   toast('신청곡 설정을 저장했어요.');await load({force:true});await paintMore();
  }catch(err){
   if(/다른 곳에서 변경/.test(err.message)){toast('다른 곳에서 신청곡 설정이 바뀌었어요. 바뀐 설정을 다시 불러왔으니 확인하고 다시 저장해 주세요.');await load({force:true});await paintMore();}
   else toast(err.message);
  }finally{if(t.isConnected)t.disabled=false;}
 });
 if(typeof document!=='undefined')document.addEventListener('visibilitychange',onVisible);
 await load({force:true});await paintMore();schedule();
 return stop;
}
// 방송 상황판 "진행 중" 줄의 신청곡 칸. data = 상황판 data.features.songs, ctx = 상황판이 주는 {api,escape,toast,refresh,runLine,…}
// 아무것도 없으면 빈 칸(상황판이 숨긴다). [다음 곡]은 화면의 다음 곡 단추와 같다(설정대로 채팅에 알린다).
// 같은 것을 다시 받으면 칸을 건드리지 않고, 곡 이름·수만 바뀌면 글자만 고친다(단추를 새로 만들지 않는다).
export function boardWidget(el,data,ctx={}){
 ensureStyle();const html=ctx.list?listWidgetHtml(data,{escape:ctx.escape||esc0}):widgetHtml(data,{escape:ctx.escape||esc0,runLine:ctx.runLine});
 if(!html){if(el.innerHTML)el.innerHTML='';el._jbHtml='';return false;}
 morph(el,html);
 // 목록 보기의 [마감]·[다시 받기](신청곡 화면의 같은 단추와 같은 길 f/songs/open) · [전체 보기](신청곡 화면)
 const t=el.querySelector?.('[data-sg-open]'),all=el.querySelector?.('[data-sg-all]');
 if(t)t.onclick=async()=>{
  if(!ctx.api||t.disabled)return;t.disabled=true;
  try{const r=await ctx.api('f/songs/open',{open:t.dataset.sgOpen==='true'});if(r?.message)ctx.toast?.(r.message);ctx.refresh?.();}
  catch(err){ctx.toast?.(err.message);}
  finally{t.disabled=false;}
 };
 if(all)all.onclick=()=>void ctx.navigate?.('songs');
 for(const mv of el.querySelectorAll?.('[data-sg-mv]')||[])mv.onclick=async()=>{
  if(!ctx.api||mv.disabled)return;mv.disabled=true;
  try{const r=await ctx.api('f/songs/move',{id:mv.dataset.id,dir:Number(mv.dataset.sgMv)});if(r?.message)ctx.toast?.(r.message);ctx.refresh?.();}
  catch(err){ctx.toast?.(err.message);mv.disabled=false;}
 };
 const b=el.querySelector?.('[data-sg-next]');
 if(b)b.onclick=async()=>{
  if(!ctx.api||b.disabled)return;b.disabled=true;b.dataset.busy='1';
  try{nextToast(await nextSong(ctx.api,{before:data?.playing||null}),{api:ctx.api,toast:ctx.toast,done:()=>ctx.refresh?.()});ctx.refresh?.();}
  catch(err){ctx.toast?.(err.message);}
  finally{delete b.dataset.busy;b.disabled=false;}
 };
 return true;
}

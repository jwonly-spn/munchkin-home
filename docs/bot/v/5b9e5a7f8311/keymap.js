// 먼치킨 단축키 한 곳(2026-12-12 대격변 묶음 1 — 지원 님 "기획서에 있는거 전부 진행하자 하나도 빠짐없이").
// 지도(누가 어떤 키를 쓰나·왜 이 키인가) = 작업 폴더 기획\대격변-20261212\단축키-지도.md. 이 표가 코드 쪽 단 하나의 기준이다.
//  · 새 기능이 키를 쓰려면 KEY_ACTIONS 에 줄 하나를 더한다 — 단축키 화면(keys-ui.js)·겹침 검사·전역 등록이 저절로 따라온다.
//  · ready:false 줄은 지도에만 있고 화면에는 안 보인다(그 기능을 만드는 묶음에서 true 로).
//  · 키를 받는 쪽은 onKeyAction(id, fn) 하나 — 앱 안 키는 이 파일이 문서 keydown 으로, 전역 키는 본체(desktop/global-keys.cjs)가 받아 같은 이름으로 부른다.
//  · DJ 가 바꾼 키는 이 PC 화면 설정 'jun-keys'(ui-preferences 백업·이사에 같이 들어감). 처음 키와 같으면 적지 않는다.
// 키 글자 모양: 'Ctrl+Alt+Shift+K' 순서 고정. 글자는 자판 자리(event.code)로 읽어서 한글 자판이어도 같은 키다.

// scope: 'app' = 그 창이 앞에 있을 때만 · 'global' = 다른 창이 앞에 있어도(PC 프로그램만, 웹봇엔 없음) · 'fixed' = 바꿀 수 없는 안내 줄
// typing: true 면 글 칸 안에서도 받는다 · modal: true 면 대화상자가 열려 있어도 받는다(그때 할 일은 받는 쪽이 정한다)
export const KEY_ACTIONS=Object.freeze([
 // 묶음 1 — 지금 있는 봇 키(봇·웹봇·송출 한 창 안 먼치킨 칸)
 {id:'bot.search',apps:['bot','web'],scope:'app',group:'찾기·이동',label:'기능 찾기 (전체 메뉴)',key:'Ctrl+K',bundle:1,ready:true,typing:true,modal:true},
 {id:'bot.save',apps:['bot','web'],scope:'app',group:'찾기·이동',label:'지금 화면 저장',key:'Ctrl+S',bundle:1,ready:true,typing:true,modal:true},
 {id:'bot.board',apps:['bot','web'],scope:'app',group:'찾기·이동',label:'방송 상황판으로',key:'Ctrl+1',bundle:1,ready:true},
 {id:'bot.chat',apps:['bot','web'],scope:'app',group:'찾기·이동',label:'봇 채팅 쓰기',key:'/',bundle:1,ready:true,chatOnly:true},
 {id:'bot.keys',apps:['bot','web'],scope:'app',group:'찾기·이동',label:'단축키 설정 열기',key:'Ctrl+/',bundle:1,ready:true,typing:true},
 {id:'bot.stopSounds',apps:['bot','web'],scope:'app',group:'소리',label:'읽어 주기(TTS)·효과음 모두 멈추기',key:'Ctrl+.',bundle:1,ready:true,typing:true,modal:true},
 {id:'bot.close',apps:['bot','web'],scope:'fixed',group:'찾기·이동',label:'메뉴·창 닫기',key:'Esc',bundle:1,ready:true},
 // 송출(송출 창 index.html) — 지금 키. 송출 키는 송출 창 안내로만 보인다(바꾸는 것은 묶음 3·6)
 {id:'studio.quick',apps:['studio'],scope:'fixed',group:'송출',label:'바로 버튼 1~8 (봇 칸 빠른 단추 — 받는 범위는 방송판에서)',key:'F1~F8',bundle:1,ready:true},
 {id:'studio.background',apps:['studio'],scope:'fixed',group:'송출',label:'배경 1~9 (방송 중·글 칸 밖)',key:'1~9',bundle:1,ready:true},
 {id:'studio.thanks',apps:['studio'],scope:'fixed',group:'송출',label:'뜬 후원 카드에 감사 인사',key:'Alt+Enter',bundle:1,ready:true},
 {id:'studio.ritualSkip',apps:['studio'],scope:'fixed',group:'송출',label:'방송 시작 의식 건너뛰기',key:'Esc',bundle:1,ready:true},
 // 묶음 2 — 화면 자유도(미리 잡아 둔 키)
 {id:'bot.passThrough',apps:['bot'],scope:'global',group:'창',label:'뒤가 비치는 창 켜고 끄기',key:'Ctrl+Alt+T',bundle:2,ready:true},
 ...[1,2,3,4,5].map(n=>({id:'bot.scene'+n,apps:['bot'],scope:'global',group:'창',label:`장면 ${n} 열기`,key:'Ctrl+Alt+'+n,bundle:2,ready:true})),
 {id:'bot.miniBar',apps:['bot'],scope:'global',group:'창',label:'미니 바 켜고 끄기',key:'Ctrl+Alt+M',bundle:2,ready:true},
 {id:'bot.focusMode',apps:['bot','web'],scope:'app',group:'창',label:'집중 모드',key:'Ctrl+Shift+F',bundle:2,ready:true},
 {id:'bot.pip',apps:['bot'],scope:'app',group:'창',label:'지금 화면 따로 띄우기',key:'Ctrl+Shift+P',bundle:2,ready:true},
 // 묶음 3 — 방송 중 편의
 // 바로 버튼 1~8(quick-deck.js): 봇 화면 키만 여기서 바꾼다. 송출 창 F1~F8 은 위 'studio.quick' 줄 그대로(같은 8칸 — 같은 번호 = 같은 일).
 //  globalOk: DJ 가 바로 버튼 판에서 "다른 창이 앞에 있어도"를 고르면 setGlobalWanted 로 전역 등록(송출이 켜져 있으면 송출이 받으므로 봇은 등록하지 않는다 — 지도 69줄)
 ...[1,2,3,4,5,6,7,8].map(n=>({id:'quick.'+n,apps:['bot'],scope:'app',globalOk:true,group:'바로 버튼',label:`바로 버튼 ${n}`,key:'F'+n,bundle:3,ready:true})),
 // 5초 되돌리기(undo-band.js): 지급·회수·박제 칸·게임 끝내기를 누른 뒤 5초 안에 취소 — 글 칸 안에서는 글 되돌리기 그대로(typing:false)
 {id:'bot.undo',apps:['bot','web'],scope:'app',group:'방송 중',label:'5초 되돌리기',key:'Ctrl+Z',bundle:3,ready:true},
 // 후원 카드 한 번에(board-stage-ui.js): 홈 무대에 뜬 후원 카드의 [감사 인사 보내기] — 송출의 Alt+Enter 와 같은 키
 {id:'bot.thanks',apps:['bot','web'],scope:'app',group:'방송 중',label:'뜬 후원 카드에 감사 인사 보내기',key:'Alt+Enter',bundle:3,ready:true},
 // 원버튼 루틴(routine-ui.js): 처음 키 없음(지도 규칙 4 — 채팅을 보내는 일이라 실수로 눌리지 않게). DJ 가 붙이면 바로 버튼 판의 [오프닝]·[클로징]과 같은 일.
 {id:'bot.opening',apps:['bot'],scope:'app',group:'방송 중',label:'오프닝 루틴',key:'',bundle:3,ready:true},
 {id:'bot.closing',apps:['bot'],scope:'app',group:'방송 중',label:'클로징 루틴',key:'',bundle:3,ready:true},
 // 묶음 6 — 송출 전용
 {id:'studio.memo',apps:['studio'],scope:'global',group:'송출',label:'방송 중 메모장 보이기/숨기기',key:'Ctrl+Alt+N',bundle:6,ready:true,typing:true},
 {id:'studio.listenerView',apps:['studio'],scope:'app',group:'송출',label:'청취자 눈 미리보기 (시청 화면 따로 띄우기)',key:'Ctrl+Shift+V',bundle:6,ready:true},
 {id:'studio.duck',apps:['studio'],scope:'app',group:'송출',label:'자동 배경음 줄이기 켜고 끄기',key:'',bundle:6,ready:false},
 // 묶음 7 — 음성 변조
 {id:'studio.voice',apps:['studio'],scope:'global',group:'목소리',label:'목소리 변조 켜고 끄기',key:'Ctrl+Alt+V',bundle:7,ready:true},
 // 묶음 8 — 음성 명령(전역은 누를 때만 알 수 있어 "한 번 누르면 듣고 저절로 멈춤", 창이 앞이면 누르는 동안만 — 지도 4절)
 {id:'bot.voiceCommand',apps:['bot'],scope:'global',group:'목소리',label:'음성 명령 (누르는 동안 듣기)',key:'Ctrl+Alt+C',bundle:8,ready:true,hold:true},
].map(a=>Object.freeze({typing:false,modal:false,...a})));

// 다른 프로그램이 이미 쓰는 키 — 고를 때 경고만 한다(그래도 쓸 수 있다 · 시키지 않은 제한을 만들지 않기).
// web:true 는 웹봇(브라우저)에서만 걸리는 키.
export const RESERVED_KEYS=Object.freeze([
 ...['1','2','3','4','5','6','7','8','9','0'].map(n=>({key:'Alt+'+n,who:'사운드덱',why:'사운드덱이 켜져 있으면 소리 '+(n==='0'?10:n)+'번으로 가요'})),
 {key:'Alt+Space',who:'사운드덱',why:'사운드덱 음악 재생/정지예요'},
 {key:'Alt+Tab',who:'윈도우',why:'창 바꾸기예요'},{key:'Alt+F4',who:'윈도우',why:'창 닫기예요'},{key:'Alt+Esc',who:'윈도우',why:'창 바꾸기예요'},
 {key:'Ctrl+Esc',who:'윈도우',why:'시작 메뉴예요'},{key:'Ctrl+Shift+Esc',who:'윈도우',why:'작업 관리자예요'},{key:'Ctrl+Alt+Delete',who:'윈도우',why:'보안 화면이에요'},
 {key:'Ctrl+Alt+Tab',who:'윈도우',why:'창 바꾸기예요'},
 ...['Up','Down','Left','Right'].map(k=>({key:'Ctrl+Alt+'+k,who:'그래픽 카드',why:'화면 돌리기로 쓰는 PC가 있어요'})),
 {key:'Shift+Space',who:'한글 입력',why:'한/영 바꾸기로 쓰는 PC가 있어요'},{key:'Ctrl+Space',who:'한글 입력',why:'한자·입력기 바꾸기로 쓰는 PC가 있어요'},
 {key:'Alt+Z',who:'엔비디아',why:'엔비디아 화면이 떠요'},{key:'Alt+F1',who:'엔비디아',why:'엔비디아 스크린샷이에요'},{key:'Alt+F9',who:'엔비디아',why:'엔비디아 녹화예요'},
 {key:'Alt+F10',who:'엔비디아',why:'엔비디아 다시보기 저장이에요'},{key:'Alt+F12',who:'엔비디아',why:'엔비디아 FPS 표시예요'},
 {key:'F12',who:'스팀',why:'스팀 스크린샷이에요'},{key:'Shift+Tab',who:'스팀',why:'스팀 오버레이예요'},
 {key:'Ctrl+Shift+M',who:'디스코드',why:'디스코드 마이크 끄기예요'},{key:'Ctrl+Shift+D',who:'디스코드',why:'디스코드 헤드셋 끄기예요'},
 ...['T','W','N','L','R','Tab','1','2','3','4','5','6','7','8','9'].map(k=>({key:'Ctrl+'+k,who:'브라우저',why:'먼치킨 모바일에서는 브라우저가 먼저 가져가요',web:true})),
 {key:'F5',who:'브라우저',why:'먼치킨 모바일에서는 새로고침이에요',web:true},{key:'F11',who:'브라우저',why:'먼치킨 모바일에서는 전체 화면이에요',web:true},
]);

const STORE='jun-keys';
const CODE_NAMES={Space:'Space',Enter:'Enter',NumpadEnter:'Enter',Escape:'Esc',Tab:'Tab',Backspace:'Backspace',Delete:'Delete',Insert:'Insert',Home:'Home',End:'End',PageUp:'PageUp',PageDown:'PageDown',
 ArrowUp:'Up',ArrowDown:'Down',ArrowLeft:'Left',ArrowRight:'Right',Slash:'/',NumpadDivide:'/',Period:'.',NumpadDecimal:'.',Comma:',',Minus:'-',NumpadSubtract:'-',Equal:'=',NumpadAdd:'+',NumpadMultiply:'*',
 BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:"'",Backquote:'`',Backslash:'\\',IntlBackslash:'\\'};
const MOD_CODES=/^(Control|Shift|Alt|Meta|OS)(Left|Right)?$|^(CapsLock|NumLock|ScrollLock|Lang\d|HangulMode|Hanja|KanaMode|Fn|ContextMenu)$/;
const MODS=['Ctrl','Alt','Shift'];

// event.code → 키 이름(글자·숫자·F키·이름 키). 받을 수 없는 키(수식키만·한/영 등)는 ''.
export function codeName(code){
 const c=String(code||'');if(!c||MOD_CODES.test(c))return'';
 let m=/^Key([A-Z])$/.exec(c);if(m)return m[1];
 m=/^(?:Digit|Numpad)(\d)$/.exec(c);if(m)return m[1];
 m=/^F([1-9]|1\d|2[0-4])$/.exec(c);if(m)return c;
 return CODE_NAMES[c]||'';
}
// 키 글자를 늘 같은 모양으로('ctrl + k' → 'Ctrl+K', 'Control+Alt+t' → 'Ctrl+Alt+T'). 읽을 수 없으면 ''.
export function normalizeKey(text){
 const raw=String(text??'').trim();if(!raw)return'';
 const parts=raw.split(/\s*\+\s*(?!$)/).map(p=>p.trim()).filter(Boolean);
 const mods=new Set();let main='';
 for(const p of parts){
  const low=p.toLowerCase();
  if(['ctrl','control','cmd','command','commandorcontrol','meta'].includes(low))mods.add('Ctrl');
  else if(['alt','option'].includes(low))mods.add('Alt');
  else if(low==='shift')mods.add('Shift');
  else if(main)return'';
  else main=/^[a-z]$/.test(low)?low.toUpperCase():/^f([1-9]|1\d|2[0-4])$/.test(low)?low.toUpperCase():low==='escape'||low==='esc'?'Esc':low==='space'?'Space':
   {up:'Up',down:'Down',left:'Left',right:'Right',arrowup:'Up',arrowdown:'Down',arrowleft:'Left',arrowright:'Right',enter:'Enter',return:'Enter',tab:'Tab',delete:'Delete',backspace:'Backspace',home:'Home',end:'End',pageup:'PageUp',pagedown:'PageDown',insert:'Insert',plus:'+'}[low]||(p.length===1?p:'');
 }
 if(!main)return'';
 return[...MODS.filter(k=>mods.has(k)),main].join('+');
}
// 눌린 키 → 키 글자. 수식키만 눌렸거나 한글 조합 중이면 ''.
export function eventKey(e){
 if(!e||e.isComposing||e.keyCode===229)return'';
 const main=codeName(e.code);if(!main)return'';
 const mods=[];if(e.ctrlKey||e.metaKey)mods.push('Ctrl');if(e.altKey)mods.push('Alt');if(e.shiftKey)mods.push('Shift');
 return[...mods,main].join('+');
}
// 화면에 보일 글자('Ctrl+K' → 'Ctrl + K'). 없으면 '안 씀'.
export const keyLabel=key=>key?String(key).replace(/\+(?!$)/g,' + '):'안 씀';
// 전자(Electron) 전역 키 글자로('Ctrl+Alt+T' → 'Control+Alt+T'). 바꿀 수 없으면 ''.
export function toAccelerator(key){
 const k=normalizeKey(key);if(!k)return'';
 return k.split('+').map((p,i,all)=>i<all.length-1?(p==='Ctrl'?'Control':p):({Esc:'Escape'}[p]||p)).join('+');
}

// 이 화면이 어느 프로그램인가 — 송출 창(index.html)은 'studio', 봇 화면(manager.html — 송출 한 창 안 먼치킨 칸 포함)은 'bot', 웹봇은 'web'.
//  휴대폰(먼치킨 모바일)은 web-shim.js 가 모듈보다 먼저 html[data-web] 를 붙인다 — 그 층이 studioWindow 흉내(web-bridge.js)도 만들어서
//  studioWindow 유무로만 가르면 'bot' 이 나왔다(2026-12-12 사용성 점검 3번). data-web 를 먼저 본다.
export function currentApp(doc=globalThis.document,win=globalThis.window){
 const body=doc?.body;if(!body)return'bot';
 if(body.dataset?.program==='studio'||body.classList?.contains('studio-app'))return'studio';
 try{if(doc?.documentElement?.hasAttribute?.('data-web'))return'web';}catch{}
 const path=String(win?.location?.pathname||'');
 if(!win?.studioWindow&&path.startsWith('/bot/'))return'web';
 return'bot';
}
const forApp=(a,app)=>a.apps.includes(app);
// 봇의 새 화면(2026-12-23)은 무무와 같은 화면이라 currentApp 이 'studio' 예요. 봇 키는 onBotKey 로 적은 것만 거기서도 받아요(무무는 부르지 않아요).
const faceKeys=new Set();
const receives=(a,app)=>forApp(a,app)||app==='studio'&&faceKeys.has(a.id);
export const allowBotKey=id=>{faceKeys.add(id);};
export const onBotKey=(id,fn)=>{allowBotKey(id);return onKeyAction(id,fn);};
// 전역으로 받고 싶은 globalOk 줄(바로 버튼 판이 정한다 — 처음엔 비어 있음 = 그 창이 앞에 있을 때만)
const globalWanted=new Set();
const canGlobal=(a,app)=>app!=='web'&&(a.scope==='global'||(a.globalOk===true&&globalWanted.has(a.id)));
// globalOk 줄 가운데 전역으로 받을 것을 정한다(나머지는 앱 안 키로). 같은 것이면 아무것도 안 한다.
export function setGlobalWanted(ids){
 const next=new Set([...(ids||[])].filter(id=>ACTION_BY_ID.get(id)?.globalOk===true));
 if(next.size===globalWanted.size&&[...next].every(id=>globalWanted.has(id)))return;
 globalWanted.clear();for(const id of next)globalWanted.add(id);
 syncGlobalKeys();
}
// 화면이 정한 키로 어디서나 받을 것(먼치킨 봇의 바로 버튼 F1~F8). 할 일은 onKeyAction 에 같은 이름으로 적어 둔다.
let globalFixed=[];
export function setGlobalFixed(list){globalFixed=[...(list||[])];syncGlobalKeys();}
export const globalWantedIds=()=>[...globalWanted];

// ── 저장 ──
const store={
 read(){try{const v=JSON.parse(globalThis.localStorage?.getItem(STORE)||'{}');return v&&typeof v==='object'&&v.keys&&typeof v.keys==='object'?v.keys:{};}catch{return{};}},
 write(keys){try{const clean=Object.fromEntries(Object.entries(keys).filter(([id])=>ACTION_BY_ID.has(id)));if(Object.keys(clean).length)globalThis.localStorage?.setItem(STORE,JSON.stringify({v:1,keys:clean}));else globalThis.localStorage?.removeItem(STORE);}catch{}},
};
const ACTION_BY_ID=new Map(KEY_ACTIONS.map(a=>[a.id,a]));
export const actionById=id=>ACTION_BY_ID.get(id)||null;
// 지금 키('' = 안 씀). 고정 줄은 늘 처음 키.
export function keyOf(id,saved=store.read()){
 const a=ACTION_BY_ID.get(id);if(!a)return'';
 if(a.scope==='fixed')return a.key;
 if(Object.hasOwn(saved,id)){const v=saved[id];return v===''?'':normalizeKey(v)||a.key;}
 return a.key;
}
const listeners=new Set();
export const onKeysChange=fn=>{listeners.add(fn);return()=>listeners.delete(fn);};
const changed=()=>{for(const fn of[...listeners]){try{fn();}catch{}}};
// 키 바꾸기 — key 가 '' 면 안 씀. 처음 키와 같으면 저장에서 지운다.
// 다른 창이 앞에 있어도 받는 키(scope global)는 Ctrl 이나 Alt 를 꼭 함께(F키만 예외) — 본체 global-keys.cjs validAccelerator 와 같은 규칙
export const globalKeyOk=k=>/^F\d+$/.test(String(k).split('+').pop())||/(^|\+)(Ctrl|Alt)\+/.test(String(k));
export function setKey(id,key){
 const a=ACTION_BY_ID.get(id);if(!a||a.scope==='fixed')return false;
 const k=key===''?'':normalizeKey(key);if(key!==''&&!k)return false;
 if(k&&a.scope==='global'&&!globalKeyOk(k))return false;
 const saved=store.read();if(k===a.key)delete saved[id];else saved[id]=k;store.write(saved);changed();return true;
}
export const resetKey=id=>{const saved=store.read();delete saved[id];store.write(saved);changed();};
export const resetAllKeys=()=>{store.write({});changed();};

// 그 프로그램 화면에 보일 줄(ready 만, 고정 줄 포함).
export const actionsFor=(app,{all=false}={})=>KEY_ACTIONS.filter(a=>forApp(a,app)&&(all||a.ready));
// 같은 프로그램 안에서 같은 키를 쓰는 줄 모음 — [{key, ids:[…]}]. 안 씀·고정 줄은 빼고 본다.
export function findConflicts(app,saved=store.read()){
 const byKey=new Map();
 for(const a of actionsFor(app)){if(a.scope==='fixed')continue;const k=keyOf(a.id,saved);if(!k)continue;if(!byKey.has(k))byKey.set(k,[]);byKey.get(k).push(a.id);}
 // 고정 줄과 겹쳐도 알린다(예: Esc).
 for(const a of actionsFor(app)){if(a.scope!=='fixed')continue;const k=normalizeKey(a.key);if(k&&byKey.has(k))byKey.get(k).push(a.id);}
 return[...byKey].filter(([,ids])=>ids.length>1).map(([key,ids])=>({key,ids}));
}
// 이 키를 고르면 보일 경고(다른 프로그램 키·글 칸에서 쓰는 키) — 글 몇 줄.
export function keyWarnings(key,app){
 const k=normalizeKey(key);if(!k)return[];
 const out=RESERVED_KEYS.filter(r=>r.key===k&&(!r.web||app==='web')).map(r=>`${r.who}: ${r.why}`);
 if(/^(Shift\+)?[^+]$/.test(k)&&k!=='Esc')out.push('글을 적을 때 쓰는 키예요. 글 칸 밖에서만 돼요');
 return out;
}

// ── 키 받기 ──
const handlers=new Map();
let installed=false;
const typingEl=el=>Boolean(el&&(el.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName||'')));
// 받는 쪽 등록. fn(event) 가 false 를 돌려주면 "안 받음"(다음 받는 쪽으로, 기본 동작도 그대로). first:true 면 앞에 선다.
export function onKeyAction(id,fn,{first=false}={}){
 if(!ACTION_BY_ID.has(id))throw new Error('지도에 없는 단축키예요: '+id);
 if(!handlers.has(id))handlers.set(id,[]);
 const list=handlers.get(id);if(first)list.unshift(fn);else list.push(fn);
 install();syncGlobalKeys();
 return()=>{const i=list.indexOf(fn);if(i>=0)list.splice(i,1);syncGlobalKeys();};
}
// 한 번 눌림을 처리한다(시험에서도 부른다). 받았으면 true.
// 단축키 화면에서 새 키를 받는 동안은 아무 키도 일하지 않게(pauseKeys(true)).
let paused=false;
export const pauseKeys=on=>{paused=Boolean(on);};
export function dispatchKey(e,{app=currentApp(),saved=store.read(),doc=globalThis.document}={}){
 if(paused||!e||e.defaultPrevented||e.isComposing||e.keyCode===229)return false;
 const key=eventKey(e);if(!key)return false;
 const typing=typingEl(e.target?.shadowRoot?.activeElement||e.target),modal=Boolean(doc?.querySelector?.('dialog[open]'));
 const chatOnly=Boolean(doc?.body?.classList?.contains('bot-chat-page'));
 for(const a of KEY_ACTIONS){
  if(!a.ready||a.scope==='fixed'||!receives(a,app==='web'?'web':app)||keyOf(a.id,saved)!==key)continue;
  if(app!=='web'&&globalLive.has(a.id))continue; // 본체가 전역으로 받는 중이면 여기서 또 받지 않는다(바로 버튼을 전역으로 고른 때도)
  if(e.repeat&&!a.hold)continue;
  if(typing&&!a.typing)continue;
  if(modal&&!a.modal)continue;
  if(chatOnly&&!a.chatOnly)continue;
  for(const fn of handlers.get(a.id)||[]){
   let r;try{r=fn(e);}catch{r=undefined;}
   if(r!==false){e.preventDefault?.();return true;}
  }
 }
 return false;
}
function install(){
 if(installed||!globalThis.document?.addEventListener)return;installed=true;
 // 먼저 받는다(capture) — 화면 안 다른 처리보다 앞서, 기본 동작(브라우저 Ctrl+S 저장 등)을 막을 수 있게.
 document.addEventListener('keydown',e=>{dispatchKey(e);},true);
 globalThis.addEventListener?.('storage',e=>{if(e.key===STORE)changed();});
 onKeysChange(syncGlobalKeys);
}

// ── 전역 키(PC 프로그램만) — 본체 global-keys.cjs 가 등록하고, 눌리면 id 를 보내 준다 ──
const globalLive=new Set();
let globalFailed=[],globalOff=null,globalTimer=0;
const failListeners=new Set();
export const globalKeyFailures=()=>[...globalFailed];
// 전역 키가 안 걸린 것(다른 프로그램이 씀)이 바뀌면 알려 준다 — 단축키 화면이 그 줄에 안내를 붙인다.
export const onGlobalKeyFailures=fn=>{failListeners.add(fn);return()=>failListeners.delete(fn);};
export function syncGlobalKeys(){
 const sw=globalThis.window?.studioWindow;
 if(typeof sw?.globalKeys!=='function')return;
 clearTimeout(globalTimer);
 globalTimer=setTimeout(()=>{
  const app=currentApp();if(app==='web')return;
  const want=KEY_ACTIONS.filter(a=>a.ready&&canGlobal(a,app)&&receives(a,app)&&handlers.get(a.id)?.length).map(a=>({id:a.id,accelerator:toAccelerator(keyOf(a.id))})).filter(x=>x.accelerator).concat(globalFixed);
  globalLive.clear();for(const w of want)globalLive.add(w.id);
  if(!globalOff&&typeof sw.onGlobalKey==='function'){try{globalOff=sw.onGlobalKey(id=>{for(const fn of handlers.get(id)||[]){try{if(fn({type:'global',id})!==false)break;}catch{}}});}catch{globalOff=null;}}
  Promise.resolve(sw.globalKeys(want)).then(r=>{globalFailed=Array.isArray(r?.failed)?r.failed.filter(id=>ACTION_BY_ID.has(id)):[];for(const id of globalFailed)globalLive.delete(id);for(const fn of[...failListeners]){try{fn(globalKeyFailures());}catch{}}},()=>{});
 },60);
}

// 화면 곳곳의 단축키 안내(<kbd data-key-hint="bot.search">)를 지금 키로 — DJ 가 키를 바꾸면 안내도 바뀐다. 안 씀이면 숨긴다.
export function paintKeyHints(root=globalThis.document){
 for(const el of root?.querySelectorAll?.('[data-key-hint]')||[]){
  const k=keyOf(el.dataset.keyHint);el.hidden=!k;el.textContent=k.replace(/\+(?!$)/g,' ');
 }
 const more=root?.querySelector?.('.more-keys');
 if(more){
  const line=(id,what)=>{const k=keyOf(id);return k?`${k} ${what}`:'';};
  const a=[line('bot.search','찾기'),line('bot.save','저장'),line('bot.board','상황판')].filter(Boolean).join(' · ');
  const b=[line('bot.stopSounds','소리 정지'),line('bot.chat','채팅 쓰기'),line('bot.keys','단축키')].filter(Boolean).join(' · ');
  more.textContent='';more.append(a);if(a&&b)more.append(globalThis.document.createElement('br'));more.append(b);
 }
}

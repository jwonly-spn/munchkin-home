// 배치 공유 코드(2026-12-12 대격변 묶음 2 — 기획서 "배치 공유 코드: 내 화면 배치를 코드 한 줄로 다른 DJ에게 나눠요").
// 코드 = 'MK1-' + base64url(JSON). 안에 넣는 것: 장면 하나(창 자리·화면 이름·따로 띄운 창) · 상황판 장면 · 칸 나누기 판 배치 · 테마.
// 넣지 않는 것: 청취자 닉네임·채팅·고유닉·스푼 번호 같은 사람 정보 — 배치와 모양뿐이다(받는 쪽도 아는 열쇠만 남기고 버린다).
// 서버로 보내지 않는다 — DJ 가 복사해서 디스코드 등에 직접 붙여 넣는다.
export const SHARE_PREFIX='MK1-';
export const SHARE_MAX=12000;
const KEY=/^(?:[a-z][a-z0-9-]{0,30}|[fp]:[a-z][a-z0-9-]{0,30})$/;
const PAGE=/^[a-z][a-z0-9-]{1,30}$/;
const SCENE_ID=/^[A-Za-z0-9_-]{1,24}$/;
const HEX=/^#[0-9a-fA-F]{6}$/;

const n=v=>typeof v==='number'&&Number.isFinite(v)?Math.round(v):null;
const text=(v,max)=>String(v??'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,max);
function bounds(b){if(!b||typeof b!=='object')return null;const o={x:n(b.x),y:n(b.y),width:n(b.width),height:n(b.height)};return Object.values(o).some(v=>v===null)?null:o;}

// 장면(desk-scenes 의 get 이 꺼낸 모양)
export function cleanShareScene(s){
 if(!s||typeof s!=='object')return null;
 const pieces=(Array.isArray(s.pieces)?s.pieces:[]).filter(p=>p&&KEY.test(String(p.key||''))).slice(0,31).map(p=>({key:String(p.key),bounds:bounds(p.bounds),top:p.top!==false,alpha:typeof p.alpha==='number'&&Number.isFinite(p.alpha)?Math.max(.3,Math.min(1,p.alpha)):1}));
 const m=s.main&&typeof s.main==='object'?s.main:{};
 return{name:text(s.name,20)||'받은 장면',main:{bounds:bounds(m.bounds),page:PAGE.test(String(m.page||''))?m.page:null,maximized:m.maximized===true},pieces,board:SCENE_ID.test(String(s.board||''))?s.board:null};
}
// 상황판 장면 묶음(f/board/layout 의 scenes·current — 칸 열쇠·크기만). 받은 쪽 엔진이 다시 고른다.
export function cleanShareBoard(b){
 if(!b||typeof b!=='object'||!Array.isArray(b.scenes))return null;
 const scenes=b.scenes.slice(0,12).filter(x=>x&&SCENE_ID.test(String(x.id||''))&&Array.isArray(x.cards)).map(x=>({id:x.id,name:text(x.name,20)||'장면',cards:x.cards.slice(0,40).filter(c=>Array.isArray(c)&&KEY.test(String(c[0]||''))).map(c=>{const out=[String(c[0]),['s','m','l'].includes(c[1])?c[1]:'m'];const box=c[2];if(box&&typeof box==='object'){const w=n(box.w),h=n(box.h),bx={};if(w!==null)bx.w=w;if(h!==null)bx.h=h;if(Object.keys(bx).length)out.push(bx);}return out;})}));
 if(!scenes.length)return null;
 return{scenes,current:scenes.some(x=>x.id===b.current)?b.current:scenes[0].id};
}
// 테마(desk-theme.js cleanTheme 와 같은 칸)
export function cleanShareTheme(t){
 if(!t||typeof t!=='object')return null;
 const out={};
 if(HEX.test(String(t.accent||'')))out.accent=t.accent.toUpperCase();
 if(['s','m','l','xl'].includes(t.text))out.text=t.text;
 if(['sharp','soft','round'].includes(t.round))out.round=t.round;
 if(typeof t.season==='string'&&/^[a-z]{1,12}$/.test(t.season))out.season=t.season;
 return Object.keys(out).length?out:null;
}
// 칸 나누기 판(desk-dock.js 의 저장 모양 — 칸 열쇠 목록과 dockview 배치 JSON). 배치 JSON 안 칸 이름·열쇠만 남긴다.
export function cleanShareDock(d){
 if(!d||typeof d!=='object'||!Array.isArray(d.panels))return null;
 const panels=d.panels.filter(k=>KEY.test(String(k||''))).slice(0,8);
 if(!panels.length)return null;
 let layout=null;try{layout=d.layout&&typeof d.layout==='object'?JSON.parse(JSON.stringify(d.layout)):null;}catch{layout=null;}
 if(layout&&JSON.stringify(layout).length>8000)layout=null;
 return{panels,layout};
}

const b64url=s=>{const bytes=new TextEncoder().encode(s);let bin='';for(const b of bytes)bin+=String.fromCharCode(b);return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');};
const unb64url=s=>{const bin=atob(s.replace(/-/g,'+').replace(/_/g,'/'));const bytes=Uint8Array.from(bin,c=>c.charCodeAt(0));return new TextDecoder().decode(bytes);};

export function makeShareCode({scene=null,board=null,dock=null,theme=null}={}){
 const body={v:1};
 const s=cleanShareScene(scene);if(s)body.scene=s;
 const b=cleanShareBoard(board);if(b)body.board=b;
 const d=cleanShareDock(dock);if(d)body.dock=d;
 const t=cleanShareTheme(theme);if(t)body.theme=t;
 if(Object.keys(body).length===1)throw Error('나눌 배치가 없어요. 먼저 장면을 저장해 주세요.');
 const code=SHARE_PREFIX+b64url(JSON.stringify(body));
 if(code.length>SHARE_MAX)throw Error('배치가 너무 커서 코드로 만들지 못했어요.');
 return code;
}
// 받은 코드 읽기 — 잘못된 코드는 알아듣는 글로 오류
export function readShareCode(raw){
 const code=String(raw??'').replace(/\s+/g,'');
 if(!code.startsWith(SHARE_PREFIX))throw Error("먼치킨 배치 코드가 아니에요. 'MK1-'로 시작하는 글을 붙여 넣어 주세요.");
 if(code.length>SHARE_MAX)throw Error('코드가 너무 길어요.');
 let body;try{body=JSON.parse(unb64url(code.slice(SHARE_PREFIX.length)));}catch{throw Error('코드를 읽지 못했어요. 끝까지 다 복사했는지 봐 주세요.');}
 if(!body||body.v!==1)throw Error('이 판의 먼치킨이 모르는 코드예요.');
 const out={scene:cleanShareScene(body.scene),board:cleanShareBoard(body.board),dock:cleanShareDock(body.dock),theme:cleanShareTheme(body.theme)};
 if(!out.scene&&!out.board&&!out.dock&&!out.theme)throw Error('코드 안에 쓸 배치가 없어요.');
 return out;
}

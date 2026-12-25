// 지정 채팅: DJ가 ☆를 눌러 고른 청취자의 채팅만 따로 모아 본다(DJ 채팅 칸의 "지정 채팅" 탭과 "채팅 아래에 함께 보기" 줄).
// 저장하는 것은 고른 사람 목록(고유닉·표시용 닉네임)뿐이고, 이 PC에 DJ 계정별로 둔다. 채팅 글은 저장하지 않는다 — 화면 메모리에 최근 300줄까지만.
// 위쪽 함수들은 DOM 없이 돈다(노드 시험에서 바로 불러 쓴다). 화면 코드는 아래 "화면" 부분.
import {savedText} from './where-saved.js';
export const MAX_LINES=300,MAX_PEOPLE=50,MAX_NAMES=200,STRIP_LINES=40,PALETTE=8,RAW_LIMIT=4000;
// 예전 "지정 청취자 채팅 모아보기" 칸이 쓰던 자리 그대로("@고유닉, @고유닉"). 화면 설정 백업(ui-preferences)에 함께 들어간다.
export const listKey=owner=>'jun.focused-chat.'+owner;
// 표시용 닉네임 {고유닉:닉네임}. 화면에 이름을 보여 줄 때만 쓴다(채팅을 찾을 때는 고유닉만 본다).
export const namesKey=owner=>'jun.focused-chat-names.'+owner;
// 고른 때 {고유닉:시각}. 기록을 지운 청취자가 백업 복원 등으로 목록에 돌아왔는지 가릴 때만 쓴다(지운 뒤에 다시 고른 사람은 남긴다).
// 이 PC에만 둔다(화면 설정 백업에 넣지 않는다 — 복원한 목록의 예전 사람은 고른 때가 없어서 가려진다).
export const timesKey=owner=>'jun.focused-chat-at.'+owner;
// 송출 창이 마지막으로 본 DJ 계정. 방송 관리 창(상황판·청취자 카드)의 ☆ 단추가 이 값으로 같은 목록을 쓴다.
export const OWNER_KEY='jun.focused-chat-owner',VIEW_KEY='jun.focused-chat-view';
// 청취자 기록을 지울 때 열린 창들에 알리는 자리. 쓰자마자 지워서 아무것도 남지 않는다.
export const FORGET_KEY='jun.focused-chat-forget';
// 봇 프로그램(스푼 API 봇만 쓰는 판)은 따로 둔 자리를 쓴다: jun.focused-chat.open.<기록 주인 번호>.
// 예전 통합판 시절 목록(진짜 고유닉이 섞인 jun.focused-chat.<송출 계정>)은 봇 프로그램에서 읽지 않는다(2026-10-02 검토 지적).
export const openListKey=owner=>'jun.focused-chat.open.'+owner,openNamesKey=owner=>'jun.focused-chat-names.open.'+owner,openTimesKey=owner=>'jun.focused-chat-at.open.'+owner;
const LIST_RE=/^jun\.focused-chat\.(?:open\.)?\d+$/,NAMES_RE=/^jun\.focused-chat-names\.(?:open\.)?\d+$/,TIMES_RE=/^jun\.focused-chat-at\.(?:open\.)?\d+$/;
const NO_OWNER='송출 창에서 DJ 계정을 연결하면 지정할 수 있어요.';
// scope: 'web'(송출 창·통합판: 송출 계정 기준, 예전 그대로) · 'open'(봇 프로그램: 기록 주인 번호 기준, jl-번호만) · 'wait'(아직 모름: 아무도 지정하지 않는다)
export const FOCUS_SCOPES=['web','open','wait'];
const NO_OWNER_TEXT={web:NO_OWNER,open:'첫 방송 연결 뒤에 쓸 수 있어요.',wait:'잠시 후 다시 눌러 주세요.'};
const NOT_OPEN='스푼 API 봇으로 들어온 청취자만 지정할 수 있어요.';
export const validOwner=value=>/^\d{1,20}$/.test(String(value??''))?String(value):null;
export function normTag(value){
 const tag=String(value??'').trim().replace(/^@+/,'').trim().toLowerCase();
 if(!tag||tag.length>150||/[\s,\u0000-\u001f]/.test(tag)||['__proto__','constructor','prototype'].includes(tag))return null;
 return tag;
}
// 스푼 API 봇이 매긴 번호(jl-12). 이 번호로 들어온 채팅만 그 사람으로 본다(닉네임으로 다른 고유닉과 이어 보지 않는다).
export const isJlTag=tag=>/^jl-\d+$/.test(String(tag??''));
export const normName=value=>String(value??'').normalize('NFC').replace(/[\u0000-\u001f\u007f]/g,'').replace(/\s+/g,' ').trim().slice(0,100);
export function parseTagList(text,max=MAX_PEOPLE){
 const out=[];
 for(const part of String(text??'').split(/[\s,]+/)){const tag=normTag(part);if(tag&&!out.includes(tag))out.push(tag);if(out.length>=max)break;}
 return out;
}
export const formatTagList=tags=>tags.map(t=>'@'+t).join(', ');
export function parseNames(raw){
 const out=new Map();let value;
 try{value=JSON.parse(raw||'{}');}catch{return out;}
 if(value&&typeof value==='object'&&!Array.isArray(value))for(const [key,name]of Object.entries(value)){const tag=normTag(key),clean=normName(name);if(tag&&clean&&out.size<MAX_NAMES)out.set(tag,clean);}
 return out;
}
// 지금 고른 사람의 닉네임만 남긴다.
export const formatNames=(names,tags)=>JSON.stringify(Object.fromEntries(tags.filter(t=>names.get(t)).slice(0,MAX_NAMES).map(t=>[t,names.get(t)])));
export function parseTimes(raw){
 const out=new Map();let value;
 try{value=JSON.parse(raw||'{}');}catch{return out;}
 if(value&&typeof value==='object'&&!Array.isArray(value))for(const [key,at]of Object.entries(value)){const tag=normTag(key),n=Number(at);if(tag&&Number.isFinite(n)&&n>0&&out.size<MAX_NAMES)out.set(tag,n);}
 return out;
}
// 사람마다 같은 점 색(고유닉으로 정해서 순서가 바뀌어도 그대로).
export function dotIndex(tag){let h=0;for(const ch of String(tag??''))h=(Math.imul(h,31)+ch.codePointAt(0))>>>0;return h%PALETTE;}
export const dotColor=tag=>`var(--fc-c${dotIndex(tag)})`;
export const badgeText=n=>n>99?'99+':n>0?String(n):'';
export function clock(ms){const d=new Date(ms);if(!Number.isFinite(ms)||!Number.isFinite(d.getTime()))return'';return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');}
export const emptyMarks=()=>({tags:[],names:new Map()});
export const markIndex=marks=>({byTag:new Set(marks.tags)});
// 한 사람의 고유닉들. tag = 채팅 줄이 싣고 오는 고유닉(스푼의 지금 고유닉, 스푼 API 봇이면 jl-번호)이고, ☆를 누르면 이것을 저장한다.
// aka = 같은 기록의 다른 고유닉(청취자 카드의 바뀐 고유닉 등). 이미 그중 하나로 골라 두었으면 ★로 보이고 누르면 뺀다.
export function personTags(person){
 const out=[];for(const value of [person?.tag,...(Array.isArray(person?.aka)?person.aka:[])]){const tag=normTag(value);if(tag&&!out.includes(tag))out.push(tag);}
 return out;
}
// 이 사람(채팅 한 줄이나 목록의 한 명)이 고른 사람 중 누구인지. 고유닉(jl-번호 포함)이 똑같을 때만 그 사람이다.
// 닉네임이 같아도 다른 사람으로 본다(스푼 API 번호와 진짜 고유닉을 닉네임으로 잇지 않는다 — 스푼 답변 3번).
export function matchTags(marks,person,index=markIndex(marks)){return personTags(person).filter(tag=>index.byTag.has(tag));}
// 줄 순서: 보낸 때(at)로 줄 세운다. 보낸 때가 같거나 모르면 채팅 칸에 들어온 순서(order)로.
// (스푼 API 봇 채팅은 한꺼번에 늦게 들어와도 보낸 때 자리에 끼어든다.)
export function compareLines(a,b){
 if(Number.isFinite(a?.at)&&Number.isFinite(b?.at)&&a.at!==b.at)return a.at-b.at;
 return (Number(a?.order)||0)-(Number(b?.order)||0);
}
// 새 줄을 그릴 때(last = 마지막으로 그린 줄): 그보다 뒤면 붙이고, 같은 줄이면 그대로, 앞쪽(늦게 확인되거나 늦게 받은 줄)이면 다시 그린다.
export const placeStep=(last,line)=>!last?'append':last.key===line.key?'skip':compareLines(line,last)>0?'append':'redraw';
// ☆ 한 번: 이미 고른 사람이면(aka 포함) 빼고, 아니면 tag 를 넣는다.
// only: 넣을 수 있는 고유닉(봇 프로그램은 jl-번호만). 그런 고유닉이 없으면 넣지 않는다.
export function toggleMark(marks,person,max=MAX_PEOPLE,only=null){
 const hit=matchTags(marks,person),names=new Map(marks.names);
 if(hit.length){for(const t of hit)names.delete(t);return{tags:marks.tags.filter(t=>!hit.includes(t)),names,added:false};}
 const tags=personTags(person),tag=(only?tags.filter(only):tags)[0];if(!tag)throw Error(only&&tags.length?NOT_OPEN:'고유닉을 몰라서 지정하지 못했어요.');
 if(marks.tags.length>=max)throw Error(`지정은 ${max}명까지 할 수 있어요. 먼저 한 명을 빼 주세요.`);
 const name=normName(person?.nickname);if(name)names.set(tag,name);
 return{tags:[...marks.tags,tag],names,added:true};
}
function insertByOrder(list,line){let i=list.length;while(i>0&&compareLines(list[i-1],line)>0)i--;list.splice(i,0,line);return i;}
function cleanLine(input){
 const key=typeof input?.key==='string'&&input.key?input.key.slice(0,200):null,order=Number(input?.order);
 if(!key||!Number.isFinite(order))return null;
 const at=Number(input.at);
 const fn=value=>typeof value==='function'?value:null;
 return{key,order,tag:normTag(input.tag),nickname:normName(input.nickname)||'',text:String(input.text??'').slice(0,2000),at:Number.isFinite(at)?at:null,open:fn(input.open),canOpen:fn(input.canOpen)};
}
// 화면 메모리의 채팅 줄. pool = 최근 채팅 전체(나중에 고른 사람의 최근 줄을 바로 보여 주려고, 채팅 칸과 같은 300줄),
// kept = 고른 사람의 줄(최근 300줄). 줄 순서는 보낸 때(at), 같으면 채팅 칸에 들어온 순서(order). 같은 줄(key)은 한 번만.
export class FocusModel{
 constructor(max=MAX_LINES){this.max=max;this.order=0;this.liveId=null;this.pool=[];this.poolMap=new Map();this.kept=[];this.keptKeys=new Set();this.hidden=new Set();this.setMarks(emptyMarks());}
 nextOrder(){return ++this.order;}
 setMarks(marks){
  this.marks={tags:[...marks.tags],names:new Map(marks.names)};this.index=markIndex(this.marks);
  for(const t of [...this.hidden])if(!this.index.byTag.has(t))this.hidden.delete(t);
  let pulled=0;for(const line of this.pool)if(!this.keptKeys.has(line.key)&&this.match(line).length){this.keep(line);pulled++;}
  return pulled;
 }
 match(line){return matchTags(this.marks,line,this.index);}
 keep(line){insertByOrder(this.kept,line);this.keptKeys.add(line.key);while(this.kept.length>this.max)this.keptKeys.delete(this.kept.shift().key);}
 shown(matched){return matched.some(t=>!this.hidden.has(t));}
 // {kept: 지정 채팅에 새로 들어갔는지, visible: 지금 보이는지, matched: 누구로 찾았는지, line}
 add(input){
  const line=cleanLine(input),none={kept:false,visible:false,matched:[],line:null};if(!line)return none;
  const old=this.poolMap.get(line.key);
  if(old){
   // 같은 줄이 다시 왔다. 처음엔 고유닉을 몰랐다가 이번에 알게 된 경우만 다시 맞춰 본다.
   if(old.tag||!line.tag)return none;
   old.tag=line.tag;if(line.open&&!old.open){old.open=line.open;old.canOpen=line.canOpen;}
   const matched=this.match(old);if(!matched.length||this.keptKeys.has(old.key))return{...none,matched};
   this.keep(old);return{kept:true,visible:this.shown(matched),matched,line:old};
  }
  insertByOrder(this.pool,line);this.poolMap.set(line.key,line);while(this.pool.length>this.max)this.poolMap.delete(this.pool.shift().key);
  const matched=this.match(line);if(!matched.length)return{...none,matched};
  this.keep(line);return{kept:true,visible:this.shown(matched),matched,line};
 }
 view(){return this.kept.filter(line=>this.shown(this.match(line)));}
 // 한 사람만 잠깐 숨기기(저장하지 않는다).
 toggleHidden(tag){const t=normTag(tag);if(!t||!this.index.byTag.has(t))return false;if(this.hidden.has(t))this.hidden.delete(t);else this.hidden.add(t);return this.hidden.has(t);}
 // 다른 방송이 시작되면 지난 방송의 줄을 비운다. 같은 방송의 채팅 다시 연결에서는 그대로 둔다.
 reset(liveId){const id=liveId===null||liveId===undefined||liveId===''?null:String(liveId);if(!id||id===this.liveId)return false;const had=this.pool.length>0||this.kept.length>0;this.liveId=id;this.clear();return had;}
 // 방송이 끝나면(채팅 칸도 비워질 때) 줄을 모두 버린다.
 end(){const had=this.pool.length>0||this.kept.length>0;this.liveId=null;this.clear();return had;}
 clear(){this.pool=[];this.poolMap.clear();this.kept=[];this.keptKeys.clear();}
 // 청취자 기록을 지울 때: 그 사람의 줄을 화면 메모리에서도 버린다.
 forget(tag){
  const t=normTag(tag);if(!t)return 0;
  const before=this.pool.length+this.kept.length;
  this.pool=this.pool.filter(line=>line.tag!==t);this.poolMap=new Map(this.pool.map(line=>[line.key,line]));
  this.kept=this.kept.filter(line=>line.tag!==t);this.keptKeys=new Set(this.kept.map(line=>line.key));
  this.hidden.delete(t);
  return before-this.pool.length-this.kept.length;
 }
}
// 고른 사람 목록 저장소. storage = localStorage 같은 것, events = storage 이벤트를 받을 창(다른 창에서 바꾼 것도 바로 따라간다).
// scope(위 FOCUS_SCOPES): 기본 'web' = 예전 그대로. 'open' 은 봇 프로그램 — 자리 이름이 다르고(open.<번호>), jl-번호만 넣고 읽으며,
// 계정은 송출 창이 아니라 화면이 setOwner(기록 주인 번호)로 정한다. 'wait' 는 판을 아직 모를 때(아무도 지정하지 않는다).
export function createFocusStore({storage=null,events=null,scope:initialScope='web'}={}){
 let owner=null,pinned=false,scope=FOCUS_SCOPES.includes(initialScope)?initialScope:'web';const subs=new Set(),forgetSubs=new Set();
 const read=key=>{try{return storage?.getItem(key)??null;}catch{return null;}};
 const write=(key,value)=>{try{if(value===null)storage?.removeItem(key);else storage?.setItem(key,value);return Boolean(storage);}catch{return false;}};
 const emit=()=>{for(const fn of [...subs])try{fn();}catch{}};
 const forgotten=tag=>{for(const fn of [...forgetSubs])try{fn(tag);}catch{}};
 const open=()=>scope==='open',only=()=>open()?isJlTag:null;
 const K={list:o=>open()?openListKey(o):listKey(o),names:o=>open()?openNamesKey(o):namesKey(o),times:o=>open()?openTimesKey(o):timesKey(o)};
 const noOwner=()=>NO_OWNER_TEXT[scope]||NO_OWNER;
 // 이 PC에 저장된 모든 칸 이름(모든 DJ 계정의 목록을 찾으려고).
 function keys(){
  try{if(typeof storage?.key!=='function')return owner?[K.list(owner),K.names(owner)]:[];const out=[];for(let i=0;i<storage.length;i++){const key=storage.key(i);if(key!==null)out.push(key);}return out;}
  catch{return[];}
 }
 // 봇 프로그램은 jl-번호가 아닌 고유닉을 읽지 않는다(예전 통합판의 진짜 고유닉이 섞여 들어오지 않게).
 const pick=tags=>open()?tags.filter(isJlTag):tags;
 const marks=()=>owner?{tags:pick(parseTagList(read(K.list(owner)))),names:parseNames(read(K.names(owner)))}:emptyMarks();
 const times=()=>owner?parseTimes(read(K.times(owner))):new Map();
 // 고른 때: 새로 들어온 고유닉에 지금 시각을 적고, 빠진 고유닉은 지운다.
 function stamp(tags){
  const old=times(),now=Date.now(),next={};for(const t of tags)next[t]=old.get(t)??now;
  write(K.times(owner),Object.keys(next).length?JSON.stringify(next):null);
 }
 function save(next){
  if(!owner)throw Error(noOwner());
  if(!write(K.list(owner),formatTagList(next.tags)))throw Error('이 PC에 저장하지 못했어요. 다시 눌러 주세요.');
  write(K.names(owner),formatNames(next.names,next.tags));stamp(next.tags);emit();return next;
 }
 owner=scope==='web'?validOwner(read(OWNER_KEY)):null;
 events?.addEventListener?.('storage',event=>{
  if(event.storageArea&&storage&&event.storageArea!==storage)return;
  if(event.key===OWNER_KEY){if(scope==='web'&&!pinned){const next=validOwner(event.newValue);if(next&&next!==owner){owner=next;emit();}}return;}
  if(event.key===FORGET_KEY){let tag=null;try{tag=normTag(JSON.parse(event.newValue||'null')?.tag);}catch{}if(tag)forgotten(tag);return;}
  if(event.key===null||owner&&(event.key===K.list(owner)||event.key===K.names(owner)))emit();
 });
 return{
  get owner(){return owner;},
  get scope(){return scope;},
  get noOwnerText(){return noOwner();},
  // 판이 정해지면 부른다. 'web' 은 예전처럼 송출 창이 알려 준 계정을, 'open'·'wait' 는 계정 없이 시작한다(open 은 setOwner 로 정한다).
  setScope(next){if(!FOCUS_SCOPES.includes(next)||next===scope)return false;scope=next;pinned=false;owner=scope==='web'?validOwner(read(OWNER_KEY)):null;emit();return true;},
  // 이 사람의 고유닉 중 이 판에서 지정할 수 있는 것(봇 프로그램은 jl-번호만)
  tagsOf(person){return pick(personTags(person));},
  // 송출 창은 지금 연결된 DJ 계정을 정해 준다(그 뒤로는 다른 창의 값으로 바뀌지 않는다).
  // 봇 프로그램(open)은 기록 주인 번호를 정한다. 송출 창이 쓰는 자리(OWNER_KEY)는 건드리지 않는다. 판을 모를 때(wait)는 받지 않는다.
  setOwner(value){const next=validOwner(value);if(!next||scope==='wait')return false;pinned=true;if(scope==='web'&&read(OWNER_KEY)!==next)write(OWNER_KEY,next);if(next===owner)return false;owner=next;emit();return true;},
  marks,
  raw:()=>owner?read(K.list(owner))??'':'',
  // 고급: 고유닉을 직접 적는 칸. 적은 글 그대로 둔다(예전 칸과 같은 방식). 봇 프로그램은 jl-번호만 남긴다.
  setRaw(text){if(!owner)throw Error(noOwner());const value=open()?formatTagList(pick(parseTagList(text))):String(text??'').slice(0,RAW_LIMIT);write(K.list(owner),value);stamp(pick(parseTagList(value)));emit();},
  // 이 사람을 고른 때(모르면 0: 예전에 고른 사람·복원으로 돌아온 사람)
  starredAt(tag){const t=normTag(tag);return t&&times().get(t)||0;},
  toggle(person){const next=toggleMark(marks(),person,MAX_PEOPLE,only());save(next);return next.added;},
  remove(tag){const m=marks(),t=normTag(tag);if(!t||!m.tags.includes(t))return false;const names=new Map(m.names);names.delete(t);save({tags:m.tags.filter(x=>x!==t),names});return true;},
  // 고른 사람의 채팅이 오면 표시용 이름만 최신으로 고친다.
  learnName(tag,nickname){if(!owner)return false;const m=marks(),t=normTag(tag),name=normName(nickname);if(!t||!name||!m.tags.includes(t)||m.names.get(t)===name)return false;const names=new Map(m.names);names.set(t,name);write(K.names(owner),formatNames(names,m.tags));emit();return true;},
  // 청취자 기록을 모두 지울 때 부른다: 이 PC의 모든 DJ 계정 목록에서 그 사람을 빼고, 열린 창들이 화면 메모리의 그 사람 채팅도 버리게 한다.
  forget(tag){
   const t=normTag(tag);if(!t)return false;let changed=false;
   for(const key of keys()){
    if(LIST_RE.test(key)){const tags=parseTagList(read(key),Infinity);if(tags.includes(t)){const rest=tags.filter(x=>x!==t);write(key,rest.length?formatTagList(rest):null);changed=true;}}
    else if(NAMES_RE.test(key)){const names=parseNames(read(key));if(names.delete(t)){write(key,names.size?formatNames(names,[...names.keys()]):null);changed=true;}}
    else if(TIMES_RE.test(key)){const at=parseTimes(read(key));if(at.delete(t))write(key,at.size?JSON.stringify(Object.fromEntries(at)):null);}
   }
   write(FORGET_KEY,JSON.stringify({tag:t,at:Date.now()}));write(FORGET_KEY,null);
   forgotten(t);if(changed)emit();
   return changed;
  },
  onForget(fn){forgetSubs.add(fn);return()=>forgetSubs.delete(fn);},
  subscribe(fn){subs.add(fn);return()=>subs.delete(fn);}
 };
}

// ── 화면 ──
let shared=null;
// 한 창에 하나. 바뀌면 그 창의 모든 ☆ 단추를 다시 칠한다.
export function focusStore(){
 if(shared)return shared;
 const win=typeof window!=='undefined'?window:null;let storage=null;
 try{storage=win?.localStorage??null;}catch{}
 shared=createFocusStore({storage,events:win});
 if(typeof document!=='undefined')shared.subscribe(()=>refreshStars(document,shared));
 return shared;
}
// 방송 관리 창(manager.js)이 판을 알게 되면 부른다. 봇 프로그램은 'open' + 기록 주인 번호(/api/bot/status 의 ownerId), 통합판은 'web'.
// 바뀌면 이 창의 ☆ 단추를 모두 다시 칠한다(focusStore 의 subscribe).
export function setFocusScope(scope,owner=null){const s=focusStore();s.setScope(scope);if(owner!==null&&owner!==undefined)s.setOwner(owner);return s;}
// "이 청취자 기록 모두 지우기"·기록 삭제 요청을 DJ가 확인했을 때 부른다(tag = 기록의 고유닉, jl-번호도 됨).
// 이 PC의 지정 목록에서 빼고, 열린 송출 창·채팅 창이 화면 메모리의 그 사람 채팅도 버린다. 지정돼 있었으면 true.
export const forgetPerson=tag=>focusStore().forget(tag);
// 기록을 지운 청취자가 지정 목록에 남아 있으면(지우기 전에 만든 백업을 복원한 경우 등) 지금 DJ 계정 목록에서 뺀다.
// check(tags) = 기록 지키기에 묻기(POST f/guard/check) → {erased:[고유닉], at:{고유닉: 마지막으로 지운 때}}.
// 지운 뒤에 다시 고른 사람(고른 때가 지운 때보다 늦은 사람)은 남긴다. 묻지 못하면 아무것도 바꾸지 않는다. → 뺀 고유닉
export async function dropErased(check,store=focusStore()){
 const owner=store.owner;if(!owner||typeof check!=='function')return[];
 const tags=store.marks().tags;if(!tags.length)return[];
 let answer;try{answer=await check(tags);}catch{return[];}
 if(store.owner!==owner)return[];
 const out=[],at=answer?.at&&typeof answer.at==='object'?answer.at:{};
 for(const raw of Array.isArray(answer?.erased)?answer.erased:[]){
  const tag=normTag(raw),when=Number(at[raw]??at[tag]);if(!tag||!Number.isFinite(when)||store.starredAt(tag)>when)continue;
  try{if(store.remove(tag))out.push(tag);}catch{}
 }
 return out;
}
// ☆ 단추가 가리키는 사람(data-fc-tag·data-fc-aka·data-fc-name)
export function starPerson(button){const d=button?.dataset||{};return{tag:d.fcTag||'',aka:String(d.fcAka||'').split(/[\s,]+/).filter(Boolean),nickname:d.fcName||''};}
function ensureStyle(){
 if(typeof document==='undefined'||document.querySelector('link[href="/bot/v/5b9e5a7f8311/focused-chat.css"]'))return;
 const link=document.createElement('link');link.rel='stylesheet';link.href='/bot/v/5b9e5a7f8311/focused-chat.css';document.head.append(link);
}
function node(tag,className,text){const e=document.createElement(tag);if(className)e.className=className;if(text!==undefined)e.textContent=text;return e;}
export function paintStar(button,store=focusStore(),marks=store.marks(),index=markIndex(marks)){
 const person=starPerson(button),name=person.nickname||(person.tag?'@'+person.tag:'이 청취자');
 const on=Boolean(store.owner&&person.tag&&matchTags(marks,person,index).length);
 // 봇 프로그램: jl-번호가 없는 사람(예전 기록만 있는 사람)은 지정할 수 없다(이미 ★이면 뺄 수는 있다).
 const usable=on||!store.tagsOf||store.tagsOf(person).length>0;
 button.textContent=on?'★':'☆';button.setAttribute('aria-pressed',String(on));button.disabled=!store.owner||!person.tag||!usable;
 const label=!store.owner?(store.noOwnerText||NO_OWNER):!usable?NOT_OPEN:on?`${name} 지정 채팅에서 빼기`:`${name} 지정 채팅에 넣기`;button.title=label;button.setAttribute('aria-label',label);
}
export function refreshStars(root,store=focusStore()){
 const marks=store.marks(),index=markIndex(marks);
 for(const button of root?.querySelectorAll?.('button.fc-star[data-fc-tag]')||[])paintStar(button,store,marks,index);
}
// 다른 화면(상황판의 사람 목록, 청취자 카드 등)에서 쓰는 ☆ 단추. person = {tag, aka, nickname}:
// tag = 채팅 줄이 싣고 오는 고유닉(스푼의 지금 고유닉 또는 jl-번호 — 기록의 고유닉이 아니다), aka = 같은 사람의 다른 고유닉(있으면).
// 누르면 지정 채팅에 넣거나 빼고, 송출 창의 지정 채팅이 바로 따라간다. onError(글) = 안 될 때 보여 줄 곳, onChange(넣었는지, person).
export function starButton(person,{store=focusStore(),onError=null,onChange=null}={}){
 ensureStyle();
 const button=node('button','fc-star');button.type='button';
 const tags=personTags(person);button.dataset.fcTag=tags[0]||'';button.dataset.fcName=normName(person?.nickname);if(tags.length>1)button.dataset.fcAka=tags.slice(1).join(' ');
 button.addEventListener('click',event=>{
  event.preventDefault();event.stopPropagation();
  try{const added=store.toggle(starPerson(button));onChange?.(added,person);}
  catch(error){if(onError)onError(error.message);else button.title=error.message;}
  paintStar(button,store);
 });
 paintStar(button,store);return button;
}
const nearBottom=(el,gap=40)=>el.scrollHeight-el.scrollTop-el.clientHeight<gap;
function readView(){try{return JSON.parse(localStorage.getItem(VIEW_KEY)||'{}')||{};}catch{return{};}}
function writeView(value){try{localStorage.setItem(VIEW_KEY,JSON.stringify(value));}catch{}}

// 송출 창 DJ 채팅 칸: "지정 채팅" 탭, 그 칸, 채팅 아래 함께 보기 줄을 만든다. chat-ui.js가 부른다.
// 탭 전환은 live-dashboard-ui.js의 채팅·청취자·순위·보관함 탭과 함께 움직인다(그 파일은 고치지 않는다).
// check(tags): 기록을 지운 청취자를 묻는 곳(dropErased). 없으면 묻지 않는다. store: 시험에서만 따로 넘긴다.
export function setupFocusedChat({list,getState,feedback=null,check=null,store=focusStore()}){
 ensureStyle();
 const model=new FocusModel();
 const chatTab=list.closest('.chat-tab')||list.parentElement,nav=document.querySelector('.studio-tabs');
 const chatButton=nav?.querySelector('button[data-panel="chat"]')||null;
 // owner: 송출 계정이 연결되기 전에는 이 PC가 마지막으로 본 DJ 계정(목록을 그대로 보고 고칠 수 있게). 연결되면 그 계정(synced).
 let owner=store.owner,synced=false,shown=false,unread=0,fresh=0,current=emptyMarks(),index=markIndex(current),stripOn=readView().strip===true,lastLine=null,stripLine=null,tellOnce=true;
 const sweep=()=>{if(check&&owner)void dropErased(check,store);};

 // 탭 단추: 채팅 바로 옆.
 const tab=node('button','fc-tab');tab.type='button';tab.dataset.focusTab='';tab.setAttribute('aria-pressed','false');
 const badge=node('span','fc-tab-badge');badge.hidden=true;tab.append(node('span','','지정 채팅'),badge);
 if(chatButton)chatButton.after(tab);else nav?.append(tab);

 // 지정 채팅 칸
 const box=node('div','focus-tab');box.id='focusTab';box.hidden=true;
 const head=node('div','fc-head');head.append(node('h2','','지정 채팅'));
 const stripLabel=node('label','fc-switch'),stripBox=node('input');stripBox.type='checkbox';stripBox.checked=stripOn;
 stripLabel.append(stripBox,node('span','','채팅 아래에 함께 보기'));stripLabel.title='채팅 탭에서도 지정한 사람의 채팅을 아래 작은 칸에 함께 보여 줘요.';head.append(stripLabel);
 const chips=node('div','fc-chips');chips.setAttribute('role','group');chips.setAttribute('aria-label','지정한 사람');
 const empty=node('p','fc-empty');
 const log=node('div','fc-log');log.setAttribute('role','log');log.setAttribute('aria-label','지정한 사람의 채팅');
 const more=node('button','fc-more primary');more.type='button';more.hidden=true;
 // 이 칸을 보고 있을 때의 알림(채팅 탭 아래 알림 줄은 이 칸에서는 안 보인다).
 const status=node('p','fc-status');status.setAttribute('role','status');
 const advanced=node('details','fc-advanced'),input=node('input');
 input.type='text';input.autocomplete='off';input.spellcheck=false;input.placeholder='@고유닉1, @고유닉2';input.setAttribute('aria-label','지정할 고유닉');
 const inputLabel=node('label','');inputLabel.append(node('span','','고유닉을 쉼표나 띄어쓰기로 나눠 적어요.'),input);
 advanced.append(node('summary','','고유닉으로 직접 지정하기'),inputLabel);
 const note=node('p','fc-note',savedText('지정한 사람 목록만 이 PC에 저장해요.','device')+' 채팅 글은 저장하지 않고, 이 화면에 최근 300줄까지만 보여요.');
 box.append(head,chips,empty,log,more,status,advanced,note);chatTab.after(box);
 const say=text=>{if(shown||!feedback)status.textContent=text;else feedback.textContent=text;};

 // 채팅 아래 함께 보기
 const strip=node('section','fc-strip');strip.hidden=true;strip.setAttribute('aria-label','지정 채팅 함께 보기');
 const stripHead=node('div','fc-strip-head'),stripCount=node('span','fc-strip-count');
 const stripOpen=node('button','fc-strip-btn','크게 보기'),stripClose=node('button','fc-strip-btn','닫기');stripOpen.type=stripClose.type='button';
 stripClose.title='채팅 아래에 함께 보기를 꺼요.';stripHead.append(node('strong','','★ 지정 채팅'),stripCount,stripOpen,stripClose);
 const stripLog=node('div','fc-strip-log');stripLog.setAttribute('aria-live','off');strip.append(stripHead,stripLog);list.after(strip);

 const visibleStrip=()=>!strip.hidden&&!chatTab.hidden;
 function paintBadge(){
  const text=badgeText(unread);badge.textContent=text;badge.hidden=!text;
  tab.setAttribute('aria-label',text?`지정 채팅, 새 채팅 ${text}개`:'지정 채팅');
 }
 function paintStrip(){
  strip.hidden=!(stripOn&&current.tags.length>0);
  stripCount.textContent=current.tags.length?`${current.tags.length}명`:'';
  chatTab.classList.toggle('fc-has-strip',!strip.hidden);
  chatTab.style.setProperty('--fc-strip-h',strip.hidden?'0px':strip.offsetHeight+'px');
 }
 function nameOf(tag){return current.names.get(tag)||'@'+tag;}
 function openLine(line){Promise.resolve().then(()=>line.open()).catch(error=>say(`프로필을 열지 못했어요. ${error?.message||''}`.trim()));}
 function lineNode(line,compact){
  const color=dotColor(line.tag||line.nickname),who=line.nickname||(line.tag?'@'+line.tag:'청취자');
  if(compact){
   const row=node('div','fc-sline');row.dataset.key=line.key;row.style.setProperty('--fc-dot',color);
   row.append(node('i','fc-dot'),node('b','',who),node('span','',line.text));return row;
  }
  const row=node('div','fc-line');row.dataset.key=line.key;row.style.setProperty('--fc-dot',color);
  const time=node('time','',clock(line.at));if(line.at)time.dateTime=new Date(line.at).toISOString();
  // 지난 채팅 연결의 줄은 프로필을 열 수 없어서 이름만 보인다.
  const openable=Boolean(line.open&&(!line.canOpen||line.canOpen()));
  const body=node('div',''),name=node(openable?'button':'span','fc-name');
  if(openable){name.type='button';name.title='프로필 보기';name.addEventListener('click',()=>openLine(line));}
  name.append(node('i','fc-dot'),node('span','',who));body.append(name,node('p','',line.text));
  row.append(time,body);return row;
 }
 // 계정이 없거나 고른 사람이 없을 때의 안내는 위 칸(empty) 한 곳에만 쓴다.
 function waiting(){return owner&&current.tags.length?node('p','fc-wait','지정한 사람의 채팅을 기다리고 있어요.'):null;}
 // 다시 그려도 보던 줄이 제자리에 있게 한다(위쪽에 늦게 확인된 줄이 끼어도 화면이 밀리지 않게).
 function topRow(){
  const edge=log.getBoundingClientRect().top;
  for(const row of log.children){const box=row.getBoundingClientRect();if(box.bottom>edge)return row.dataset.key?{key:row.dataset.key,offset:box.top-edge}:null;}
  return null;
 }
 function keepRow(mark){
  if(!mark)return;
  for(const row of log.children)if(row.dataset.key===mark.key){log.scrollTop+=row.getBoundingClientRect().top-log.getBoundingClientRect().top-mark.offset;return;}
 }
 function renderLog(){
  const follow=nearBottom(log),top=log.scrollTop,mark=follow?null:topRow(),lines=model.view();
  log.replaceChildren(...lines.map(line=>lineNode(line,false)));
  if(!lines.length){const w=waiting();if(w)log.append(w);}
  lastLine=lines.at(-1)||null;
  if(follow){log.scrollTop=log.scrollHeight;fresh=0;more.hidden=true;}else{log.scrollTop=top;keepRow(mark);}
 }
 function renderStrip(){
  const lines=model.view().slice(-STRIP_LINES);
  stripLog.replaceChildren(...lines.map(line=>lineNode(line,true)));
  if(!lines.length)stripLog.append(node('p','fc-wait','지정한 사람의 채팅을 기다리고 있어요.'));
  stripLine=lines.at(-1)||null;
  stripLog.scrollTop=stripLog.scrollHeight;paintStrip();
 }
 function renderChips(){
  chips.replaceChildren();
  for(const tag of current.tags){
   const name=nameOf(tag),hidden=model.hidden.has(tag),jl=isJlTag(tag);
   const chip=node('span','fc-chip');chip.style.setProperty('--fc-dot',dotColor(tag));if(hidden)chip.dataset.hidden='true';
   const toggle=node('button','fc-chip-name');toggle.type='button';toggle.setAttribute('aria-pressed',String(!hidden));
   toggle.append(node('i','fc-dot'),node('span','fc-chip-text',name));
   if(hidden)toggle.append(node('small','fc-chip-tag','숨김'));else if(jl)toggle.append(node('small','fc-chip-tag','API 봇 번호'));
   toggle.title=(hidden?`${name} 채팅 다시 보기`:`${name} 채팅 잠깐 숨기기`)+(jl?` · 스푼 연결로 받은 번호(@${tag})예요. 이 번호로 들어온 채팅만 모아요.`:` · @${tag}`);
   toggle.addEventListener('click',()=>{model.toggleHidden(tag);renderChips();renderLog();renderStrip();});
   const x=node('button','fc-chip-x','✕');x.type='button';x.title='지정 빼기';x.setAttribute('aria-label',`${name} 지정 빼기`);
   x.addEventListener('click',()=>{try{store.remove(tag);}catch(error){say(error.message);}});
   chip.append(toggle,x);chips.append(chip);
  }
  empty.hidden=Boolean(owner&&current.tags.length);
  empty.textContent=!owner?'송출 계정을 연결하면 지정 채팅을 쓸 수 있어요.':'아직 지정한 사람이 없어요. 채팅에서 이름 옆 ☆를 누르면 그 사람의 채팅만 여기에 모여요.';
 }
 function paintRow(row){
  const hit=matchTags(current,{tag:row.dataset.fcTag},index);
  row.classList.toggle('fc-marked',hit.length>0);
  if(hit.length)row.style.setProperty('--fc-dot',dotColor(hit[0]));else row.style.removeProperty('--fc-dot');
 }
 function reload(){
  if(!synced)owner=store.owner;
  current=store.marks();index=markIndex(current);model.setMarks(current);
  if(document.activeElement!==input)input.value=store.raw();
  input.disabled=!owner;
  renderChips();renderLog();renderStrip();
  for(const row of list.querySelectorAll('.chat-message[data-fc-tag]'))paintRow(row);
 }
 store.subscribe(reload);
 // 청취자 기록을 지우면(이 창이든 방송 관리 창이든) 그 사람의 줄을 화면 메모리에서도 버린다.
 store.onForget(tag=>{if(model.forget(tag)){renderChips();renderLog();renderStrip();}});

 // 새 줄은 살짝 내려앉게. 보이는 칸에서만 움직이고, 끝나면 표시를 지운다(탭을 다시 열 때 모든 줄이 또 움직이지 않게).
 function arrive(row,visible){
  if(!visible)return;row.classList.add('fc-in');const done=()=>row.classList.remove('fc-in');
  row.addEventListener('animationend',done,{once:true});row.addEventListener('animationcancel',done,{once:true});setTimeout(done,1000)?.unref?.();
 }
 // 새 줄 하나: 맨 끝이면 붙이고, 앞쪽(늦게 확인되거나 늦게 받은 줄)이면 다시 그린다. 보고 있지 않으면 탭에 새 채팅 수를 띄운다.
 function place(line){
  const follow=nearBottom(log),step=placeStep(lastLine,line);
  if(step==='append'){
   log.querySelector('.fc-wait')?.remove();
   const row=lineNode(line,false);arrive(row,shown);log.append(row);lastLine=line;
   while(log.childElementCount>MAX_LINES){const first=log.firstElementChild,height=first.getBoundingClientRect().height;first.remove();if(!follow)log.scrollTop=Math.max(0,log.scrollTop-height);}
   if(follow)log.scrollTop=log.scrollHeight;
  }else if(step==='redraw')renderLog();
  if(stripOn){
   const stripStep=placeStep(stripLine,line);
   if(stripStep==='append'){
    stripLog.querySelector('.fc-wait')?.remove();
    const row=lineNode(line,true);arrive(row,visibleStrip());stripLog.append(row);stripLine=line;
    while(stripLog.childElementCount>STRIP_LINES)stripLog.firstElementChild.remove();
    stripLog.scrollTop=stripLog.scrollHeight;
   }else if(stripStep==='redraw')renderStrip();
  }
  // 이 칸을 보고 있으면 위로 올려 본 동안만 "새 채팅 n개" 단추, 안 보고 있으면 탭에 숫자(아래 줄이 보이면 본 것으로 친다).
  if(shown){if(!follow){fresh++;more.textContent=`새 채팅 ${fresh}개 ↓`;more.hidden=false;}}
  else if(!visibleStrip()){unread++;paintBadge();}
 }

 function show(){
  // 청취자·순위 목록 조회를 멈추게 먼저 채팅 탭으로 돌린 뒤 이 칸을 연다.
  if(chatButton&&chatButton.getAttribute('aria-pressed')!=='true')chatButton.click();
  for(const b of nav?.querySelectorAll('button[data-panel]')||[])b.setAttribute('aria-pressed','false');
  tab.setAttribute('aria-pressed','true');chatTab.hidden=true;const data=document.getElementById('liveDataTab');if(data)data.hidden=true;
  box.hidden=false;shown=true;status.textContent='';log.scrollTop=log.scrollHeight;fresh=0;more.hidden=true;unread=0;paintBadge();
 }
 function hide(){
  if(shown){shown=false;box.hidden=true;tab.setAttribute('aria-pressed','false');}
  // 채팅 탭으로 돌아왔고 아래 줄이 보이면 새 채팅은 본 것으로 친다(탭 표시는 다른 탭 코드가 바꾼 뒤에 본다).
  setTimeout(()=>{if(visibleStrip()&&unread){unread=0;paintBadge();}paintStrip();},0);
 }
 tab.addEventListener('click',()=>{if(shown){log.scrollTop=log.scrollHeight;return;}show();});
 for(const b of nav?.querySelectorAll('button[data-panel]')||[])b.addEventListener('click',hide);
 log.addEventListener('scroll',()=>{if(nearBottom(log)){fresh=0;more.hidden=true;}});
 more.addEventListener('click',()=>{log.scrollTop=log.scrollHeight;fresh=0;more.hidden=true;});
 stripBox.addEventListener('change',()=>{stripOn=stripBox.checked;writeView({...readView(),strip:stripOn});renderStrip();});
 stripClose.addEventListener('click',()=>{stripOn=false;stripBox.checked=false;writeView({...readView(),strip:false});paintStrip();});
 stripOpen.addEventListener('click',show);
 input.addEventListener('input',()=>{try{store.setRaw(input.value);}catch(error){say(error.message);}});
 if(typeof ResizeObserver==='function')new ResizeObserver(()=>{if(!strip.hidden)chatTab.style.setProperty('--fc-strip-h',strip.offsetHeight+'px');}).observe(strip);
 addEventListener('storage',event=>{if(event.key===VIEW_KEY){stripOn=readView().strip===true;stripBox.checked=stripOn;renderStrip();}});
 reload();paintBadge();sweep();

 const cleared=()=>{unread=0;fresh=0;paintBadge();renderLog();renderStrip();};
 return{
  // 지금 연결된 DJ 계정으로 목록을 고른다. 잠깐 상태가 비는 것(null)은 무시한다.
  // 연결 전에 보던 계정(이 PC가 마지막으로 본 계정)과 같으면 그대로 두고, 다르면 지난 계정의 줄을 버린다.
  sync(){
   const id=validOwner(getState()?.bridge?.account?.id);if(!id||synced&&id===owner)return;
   const was=owner,changed=was!==null&&was!==id;owner=id;synced=true;
   if(changed){model.clear();unread=0;fresh=0;paintBadge();}
   store.setOwner(id);reload();if(was!==id)sweep();
  },
  reset(liveId){if(model.reset(liveId))cleared();},
  // 방송이 끝나 채팅 칸이 비워질 때 지정 채팅의 줄도 버린다.
  end(){if(model.end())cleared();},
  // 채팅이 다시 연결되면 지난 연결의 줄은 프로필 단추 없이 다시 그린다.
  redraw(){renderLog();renderStrip();},
  nextOrder:()=>model.nextOrder(),
  // 지정한 사람이 있는지(없으면 스푼 API 봇 채팅을 가져오지 않는다)
  hasMarks:()=>Boolean(owner&&current.tags.length),
  // 지정한 사람의 마지막 닉네임과 같은 줄인가(송출 채팅 칸이 그 줄의 고유닉을 먼저 찾는다 — 2026-10-09). 고유닉으로 잇는 것은 찾은 뒤에 한다.
  isMarkedName:nickname=>{const n=normName(nickname);if(!owner||!n)return false;for(const v of current.names.values())if(v===n)return true;return false;},
  // line = {key(채팅 연결+순번), order, tag(모르면 null), nickname, text, at, open(프로필 열기, 실패하면 오류), canOpen(지금 열 수 있는지)}
  add(line){
   const result=model.add(line);
   // 줄을 먼저 그리고 나서 이름을 고친다(이름을 저장하면 화면을 다시 그린다 — 거꾸로 하면 같은 줄이 두 번 붙었다).
   if(result.kept&&result.visible)place(result.line);
   if(result.line&&result.matched.length)store.learnName(result.line.tag,result.line.nickname);
   return result;
  },
  // 채팅 줄에 ☆ 단추를 단다(지정한 사람의 줄은 이름 앞에 점이 붙는다).
  decorate(row,person){
   if(row.querySelector('.fc-star'))return;
   row.dataset.fcTag=normTag(person.tag)||'';row.dataset.fcName=normName(person.nickname);
   row.append(starButton(person,{store,onError:say,onChange:added=>{
    const name=normName(person.nickname)||'@'+normTag(person.tag);
    if(added)say(tellOnce?`${name}님을 지정했어요. ‘지정 채팅’ 탭에서 모아 볼 수 있어요.`:`${name}님을 지정했어요.`);else say(`${name}님을 지정 채팅에서 뺐어요.`);
    if(added)tellOnce=false;
   }}));
   paintRow(row);
  }
 };
}

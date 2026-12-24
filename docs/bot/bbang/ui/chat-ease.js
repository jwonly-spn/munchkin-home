import {esc} from './common.js';

const list=(values,max)=>Array.isArray(values)
 ? [...new Set(values.filter(x=>typeof x==='string').map(x=>x.trim()).filter(x=>x&&x.length<=max))].slice(0,20)
 : [];
export const switches=[
 ['bookmarks','중요한 채팅 보관'],['position','읽은 위치 표시'],['highlight','단어 강조'],
 // 봇 채팅 색칠(app/public/chat-paint.js)의 질문·명령 두 가지 — 처음엔 켜짐(봇과 같다)
 ['paintAsk','질문(?) 채팅 색칠'],['paintCmd','명령(!) 채팅 색칠'],
 ['notes','입장한 청취자 메모 보기'],['reactions','후원 리액션 관리'],
 ['calm','채팅이 몰리면 효과와 반복 줄이기'],['shortcuts','자주 쓰는 채팅'],
 ['large','글자 크게'],['hideEnter','입장 숨기기'],['hideLike','좋아요 숨기기'],
];
export function chatPrefs(raw={}){
 const prefs={words:list(raw?.words,40),quick:list(raw?.quick,200)};
 prefs.color=['yellow','mint','pink','blue'].includes(raw?.color)?raw.color:'yellow';
 for(const [key] of switches)prefs[key]=['large','hideLike','hideEnter'].includes(key)?raw?.[key]===true:raw?.[key]!==false;
 return prefs;
}
export function loadChatPrefs(account){
 try{if(Number.isSafeInteger(account))return chatPrefs(JSON.parse(localStorage.getItem('jun.bbang.chat.'+account)));}
 catch{}
 return chatPrefs();
}
export function highlighter(words){
 if(!words.length)return esc;
 const options=[...words].sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
 const matcher=new RegExp('('+options.join('|')+')','giu');
 return text=>String(text??'').split(matcher).map((s,i)=>i%2?'<mark>'+esc(s)+'</mark>':esc(s)).join('');
}
// 청취자 채팅 한 줄의 색칠 종류 → 'cmd' | 'ask' | ''. 봇 chat-paint.js paintOf 와 같은 차례(명령이 먼저).
export function chatTone(text,prefs){
 const t=String(text??'');
 if(prefs?.paintCmd&&/^[!！]\S/.test(t.trimStart()))return 'cmd';
 if(prefs?.paintAsk&&/[?？]/.test(t))return 'ask';
 return '';
}
export const TONE_TAGS=Object.freeze({ask:'질문',cmd:'명령'});

// 계정 설정 외에는 디스크에 쓰지 않아요. 같은 방송에서 화면을 옮기는 동안만 유지해요.
let active=null;
export function pendingReactions(ctx){
 const state=ctx.current?.().state||ctx.state;
 if(!active?.ready||!active.enabled||active.account!==state?.bridge?.account?.id||active.liveId!==state?.broadcast?.liveId)return null;
 return active.pending();
}
export function chatRoom(account,liveId){
 if(active&&account&&liveId&&active.account===account&&active.liveId===liveId)return active;
 let epoch,latest=0;
 const snapshot=({seq,nickname,text,receivedAt})=>({epoch,seq,nickname,text,receivedAt});
 const same=(a,row)=>a?.epoch===epoch&&a?.seq===row.seq;
 return active={
  account,liveId,saved:[],marker:null,gifts:[],ready:false,enabled:true,
  begin(next){
   if(epoch!==next){epoch=next;latest=0;}
   this.ready=true;
  },
  mark(row){this.marker=row?snapshot(row):null;},
  isMarked(row){return same(this.marker,row);},
  isSaved(row){return this.saved.some(item=>same(item,row));},
  save(row){
   const i=this.saved.findIndex(item=>same(item,row));
   if(i>=0){this.saved.splice(i,1);return false;}
   if(this.saved.length>=100)return null;
   this.saved.unshift(snapshot(row));return true;
  },
  gift(row){
   if(row.seq<=latest)return;
   latest=row.seq;
   this.gifts.unshift({...snapshot(row),status:'대기'});
   if(this.gifts.length>200)this.gifts.pop();
  },
  pending(){return this.gifts.filter(item=>item.status!=='완료').length;},
 };
}

// 원문은 항상 남기고 표시만 접어요. 이전 묶음의 끝까지 이어서 접을 수 있어요.
export function calmBatch(rows,batch,enabled,now=Date.now()){
 const recent=rows.slice(-12).concat(batch.slice(-12)).slice(-12);
 const busy=enabled&&recent.length===12&&recent.every(r=>r.receivedAt>=now-2000);
 let prev=rows.at(-1);
 if(prev?.folded)prev=rows.findLast(r=>r.seq===prev.folded);
 for(const row of batch){
  row.folded=0;row.repeats=1;
  if(busy&&prev&&Number.isSafeInteger(row.userId)&&prev.userId===row.userId&&
     !!row.automatic===!!prev.automatic&&!prev.activity&&!row.activity&&
     ['chat',undefined].includes(row.kind)&&prev.kind===row.kind&&row.text===prev.text&&row.receivedAt-prev.receivedAt<10000){
   row.folded=prev.seq;prev.repeats++;
  }else prev=row;
 }
 return busy;
}
export function entrants(row){
 if(row.kind!=='enter')return [];
 if(row.who?.length)return row.who;
 return Number.isSafeInteger(row.userId)?[{id:row.userId,nickname:row.nickname}]:[];
}
export function noteHtml(row,notes){
 return entrants(row).filter(({id})=>notes.has(id)).map(({id,nickname})=>
  '<small class="chatMemo"><b>DJ 메모 · '+esc(nickname)+'</b> '+esc(notes.get(id))+'</small>').join('');
}

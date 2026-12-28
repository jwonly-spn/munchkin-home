import {active,rowsFor,append,separateHeart,basicRow,summaryText} from './rows.js';

export const reactions=[
 {name:'인사',ids:[0,1],tabs:['들어올 때','나갈 때']},
 {name:'지정 인사',ids:[5]},
 {name:'후원 감사',ids:[2]},
 {name:'좋아요와 팔로우',ids:[3,9,8,10],tabs:['좋아요','하트','팔로우','플랜']},
 {name:'반복 안내',ids:[4,11],tabs:['몇 분마다','시각 정해 보내기']},
 {name:'신청곡·출석 답장',ids:[6,7],tabs:['신청곡','출석']}
];
export const groupOf=i=>reactions.find(g=>g.ids.includes(i));
const allowed=(x,free)=>!free||basicRow(x.row);
export function on(d,i,free){
 return active(d,i)&&(!free||i!==5&&([6,7,11].includes(i)||rowsFor(d,i).some(x=>allowed(x,true)&&x.row.enabled!==false)));
}
export const groupOn=(d,g,free)=>g.ids.some(i=>on(d,i,free));
export const focusOf=(d,g,free)=>g.ids.find(i=>on(d,i,free))??g.ids[0];
export function summary(d,g,free){
 const ids=g.ids.filter(i=>on(d,i,free));
 if(g.tabs)return (ids.length?ids:g.ids).map(i=>g.tabs[g.ids.indexOf(i)]).join(' · ');
 return summaryText(rowsFor(d,g.ids[0]).find(x=>x.row.enabled!==false&&allowed(x,free))?.row)||'반응 설정하기';
}
export function namedRows(d,tag,away=false){
 return rowsFor(d,5).filter(x=>x.row.tag===tag&&(x.group==='leaveMsgs')===away);
}
export function newNamed(d,tag,away=false){
 if(!tag)throw Error('청취자를 먼저 골라 주세요.');
 if(!away){const x=append(d,5);x.row.tag=tag;return x;}
 const old=namedRows(d,tag,true)[0];
 if(old)return old; // 지정 퇴장은 한 고유닉에 한 행만 허용한다.
 const row={tag,text:'',enabled:true,volume:15};
 (d.leaveMsgs??=[]).push(row);
 return {row,group:'leaveMsgs',key:null,index:d.leaveMsgs.length-1};
}

// 원문·고유닉은 따로 담지 않는다. 같은 설정 판의 같은 위치에서만 스위치를 복원한다.
export function switches(doc,owner,free){
 const d=doc.draft,scope='jun.bot.paused.'+owner+'.',pending=new Map();
 const rev=g=>doc.response.groupRevisions?.[g];
 const load=k=>{
  if(pending.has(k))return pending.get(k);
  try{
   const s=JSON.parse(localStorage.getItem(scope+k));
   if(s&&s.groups.every(g=>rev(g)===s.revs[g]))return s.changes;
  }catch{}
 };
 // 같은 저장 묶음의 다른 반응을 고쳐도 잠시 꺼 둔 줄의 상태는 이어 간다.
 // 이 화면은 행 순서를 바꾸지 않는다. 다른 창에서 판이 바뀐 경우 load에서 걸러 낸다.
 const paused=new Map();
 for(const {ids} of reactions)for(const key of ['g'+ids[0],...ids.map(i=>'i'+i)]){
  const changes=load(key);if(changes)paused.set(key,changes);
 }
 function commit(){
  for(const [key,changes] of paused)if(!pending.has(key))pending.set(key,changes);
  for(const [k,changes] of pending)try{
   if(!changes){paused.delete(k);localStorage.removeItem(scope+k);continue;}
   paused.set(k,changes);
   const groups=[...new Set(changes.map(c=>c.group))],revs=Object.fromEntries(groups.map(g=>[g,rev(g)]));
   localStorage.setItem(scope+k,JSON.stringify({groups,revs,changes}));
  }catch{}
  pending.clear();
 }
 function toggle(g,single){
  const ids=single==null?g.ids:[single],key=single==null?'g'+ids[0]:'i'+single;
  const enabled=ids.filter(i=>on(d,i,free)),off=enabled.length>0;
  const touched=new Set(),changes=[];
  const set=(x,field,value)=>{
   if(x.row[field]===value)return;
   const {group,key,index}=x;
   changes.push({group,key,index,field,was:x.row[field],value});
   x.row[field]=value;touched.add(group);
  };
  const apply=i=>{
   if(i===11){
    const p=d.playroomSettings??={};
    set({group:'playroomSettings',key:'on',row:p.on??={}},'clock',!off);return;
   }
   if(i===1&&!off&&d.autoSettings?.leaveOn===false)set({group:'autoSettings',row:d.autoSettings},'leaveOn',true);
   if(single!=null&&[3,9].includes(i)&&separateHeart(d))touched.add('thankSettings');
   const all=rowsFor(d,i).filter(x=>allowed(x,free));
   if(!all.length&&i===5)return;
   const fresh=!all.length;
   if(fresh){all.push(append(d,i,'small'));touched.add(all[0].group);}
   if(i===6||i===7){
    const x=all[0];
    // enabled=false 는 기본 답장으로 돌아간다. 답장과 소리를 함께 쉴 때는 명시적으로 끈다.
    set(x,'enabled',true);set(x,'talk',!off);
    if(fresh&&off)changes.at(-1).fresh=true;
    if(off&&x.row.audioData)set(x,'volume',0);
   }else for(const x of off?all:[all[0]])if(!off||x.row.enabled!==false)set(x,'enabled',!off);
  };
  if(off){
   for(const i of enabled)apply(i);
   pending.set(key,changes);
  }else{
   const saved=load(key);
   if(saved?.length){
    for(const {group,key,index,field,was,value,fresh} of saved){
     if(!['autoSettings','thankSettings','greetingRules','joinMsgs','leaveMsgs','playroomSettings'].includes(group)||
      key!=null&&!Object.hasOwn(d[group]||{},key)||index!=null&&!Number.isInteger(index)||
      !['volume','enabled','talk','clock'].includes(field)||was!==undefined&&typeof was!==(field==='volume'?'number':'boolean'))continue;
     const list=key==null?d[group]:d[group]?.[key],row=index==null?list:list?.[index];
     if(!row||row[field]!==value||free&&!basicRow(row))continue;
     if(was===undefined)delete row[field];else row[field]=was;
     if(fresh&&group==='autoSettings'&&['songReaction','attendReaction'].includes(key)&&
        row.text===''&&row.enabled===true&&row.volume===15&&Object.keys(row).length===3)delete d[group][key];
     touched.add(group);
    }
   }else apply(single==null&&ids[0]===6&&!d.songSettings?.enabled?7:ids[0]);
   pending.set(key,null);
  }
  if(single!=null)pending.set('g'+g.ids[0],null);
  return [...touched];
 }
 return {toggle,commit};
}

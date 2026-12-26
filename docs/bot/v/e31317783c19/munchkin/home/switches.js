// ‘먼치킨이 할 일’ 스위치 여덟 개(2026-12-23). 새 설정을 만들지 않고 봇 설정에 이미 있는 줄을 켜고 꺼요.
//  끌 때 켜져 있던 줄을 기억해 두어서, 다시 켜면 DJ가 쓰던 대로 돌아와요. 글이 하나도 없으면 추천 글을 넣어요.
import {api} from '/bot/v/e31317783c19/bbang/api.js';
const WORDS={
  join:'{nickname}님 어서 오세요!\n편하게 듣다 가세요 😊',
  like:'{nickname}님 좋아요 고마워요',
  gift:'와, {nickname}님 {count}스푼! 🎉\n오늘 방송 성공이에요',
  follow:'🎉 {nickname}님 팔로우 고마워요\n앞으로 자주 봐요!',
  repeat:'📋 이렇게 놀아요\n• !명령어 모든 명령어 보기\n• !출석 오늘 출석하기\n• !내정보 내 포인트 보기'
};
const filled=r=>!!(String(r?.text??r?.response??'').trim()||r?.audioData);
const lit=r=>filled(r)&&r.enabled!==false;
// 감사 글은 thankSettings 에 없으면 예전 칸(autoSettings)을 써요(엔진 thankRows 와 같은 차례).
const thank=k=>({group:'thankSettings',key:k,get:s=>s.thankSettings?.[k]??(k==='gift'?s.autoSettings?.gift:k==='like'||k==='heart'?s.autoSettings?.like:undefined)});
const auto=k=>({group:'autoSettings',key:k,get:s=>s.autoSettings?.[k]});
const list=group=>({group,get:s=>s[group]});
const rowsJob=(id,icon,name,main,seed,...rest)=>({id,icon,name,main,seed,parts:[main,...rest]});
const flagJob=(id,icon,name,group,on,off,test)=>({id,icon,name,group,flag:{on,off,test}});

export const JOBS=[
  {...rowsJob('greet','UserRound','들어온 분께 인사',auto('join'),{text:WORDS.join,enabled:true,delay:0},list('joinMsgs'),list('greetingRules')),visits:true},
  rowsJob('like','Heart','좋아요에 답하기',thank('like'),{text:WORDS.like,enabled:true,delay:0}),
  rowsJob('gift','Gift','후원 감사',thank('gift'),{text:WORDS.gift,enabled:true,delay:0},thank('heart')),
  flagJob('songs','Music2','신청곡 받기','songSettings',{enabled:true},{enabled:false},s=>s.enabled!==false),
  flagJob('attend','MessageCircle','출석 답하기','actSettings',{ptAttendOn:true,ptAttendNotice:true},{ptAttendNotice:false},s=>s.ptAttendOn!==false&&s.ptAttendNotice!==false),
  rowsJob('follow','Sparkles','팔로우 감사',thank('follow'),{text:WORDS.follow,enabled:true,delay:0}),
  rowsJob('repeat','Clock','예약 메시지',auto('repeat'),{text:WORDS.repeat,enabled:true,delay:1800,extraMsgs:[]}),
  {id:'sound',icon:'Volume2',name:'효과음 내기'}
];
const rowsOf=(part,data)=>{const v=part.get(data.settings);return Array.isArray(v)?v:[];};
const visitsOf=data=>Object.entries(data.settings.autoSettings?.visits||{});
const merged=(data,group)=>({...data.defaults?.[group],...data.settings[group]});

export function isOn(job,data){
  if(job.flag)return job.flag.test(merged(data,job.group));
  return job.parts.some(p=>rowsOf(p,data).some(lit))||!!job.visits&&visitsOf(data).some(([,v])=>v?.enabled===true);
}

/** 여러 묶음을 한 번에 저장해요(하나라도 안 되면 아무것도 바뀌지 않아요). 저장된 새 값을 돌려줘요. */
export async function change(id,data,changes){
  const r=await api('/api/bot/settings?dj='+id,{accountId:id,revision:data.revision,groupRevisions:data.groupRevisions,changes});
  return {...data,...(r?.revision?{revision:r.revision}:{}),...(r?.groupRevisions?{groupRevisions:r.groupRevisions}:{}),settings:{...data.settings,...changes}};
}
const keep=(id,job)=>'munchkin.do.'+id+'.'+job.id;
const recall=(id,job)=>{try{return JSON.parse(localStorage.getItem(keep(id,job)));}catch{return null;}};

for(const job of JOBS)if(job.flag)job.set=(id,data,on)=>change(id,data,{[job.group]:{...data.settings[job.group],...(on?job.flag.on:job.flag.off)}});
else if(job.parts)job.set=(id,data,on)=>{
  const old=on?recall(id,job):null,changes={},sig=r=>JSON.stringify([r.text??r.response??'',r.tag??'',r.fileName??'']);
  const write=(part,rows)=>{changes[part.group]=part.key?{...(changes[part.group]??data.settings[part.group]),[part.key]:rows}:rows;};
  const memory=[];
  job.parts.forEach((part,i)=>{
    const rows=rowsOf(part,data),was=new Set(old?.rows?.[i]||[]);
    memory.push(rows.filter(lit).map(sig));
    if(!on){if(rows.some(lit))write(part,rows.map(r=>filled(r)?{...r,enabled:false}:r));return;}
    const back=rows.map(r=>was.has(sig(r))?{...r,enabled:true}:r);
    if(back.some(lit)){if(back.some((r,n)=>r!==rows[n]))write(part,back);return;}
    if(part!==job.main||old?.rows?.some(x=>x.length)||old?.visits?.length)return;
    write(part,rows.some(filled)?rows.map(r=>filled(r)?{...r,enabled:true}:r):[{...job.seed}]);
  });
  const lines=job.visits?visitsOf(data):[],seen=lines.filter(([,v])=>v?.enabled===true).map(([k])=>k);
  if(!on&&seen.length||on&&old?.visits?.length){
    const next=Object.fromEntries(lines.map(([k,v])=>[k,{...v,enabled:on?old.visits.includes(k)||v?.enabled===true:false}]));
    changes.autoSettings={...(changes.autoSettings??data.settings.autoSettings),visits:next};
  }
  if(on&&!Object.keys(changes).length)write(job.main,[...rowsOf(job.main,data).filter(filled).map(r=>({...r,enabled:true}))].concat(rowsOf(job.main,data).some(filled)?[]:[{...job.seed}]));
  if(!on)try{localStorage.setItem(keep(id,job),JSON.stringify({rows:memory,visits:seen}));}catch{}
  return change(id,data,changes);
};

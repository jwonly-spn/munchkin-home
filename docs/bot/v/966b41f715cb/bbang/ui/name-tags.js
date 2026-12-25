// 봇 글에 끼워 넣는 말: 저장은 {nickname}, 화면은 [닉네임]. 저장된 옛 글은 그대로 읽어요.
export const variables={nickname:'닉네임',user:'닉네임',유저:'닉네임',tag:'고유닉',number:'고유 번호',title:'칭호',count:'스푼 수',amount:'스푼 수',host_nickname:'DJ 닉네임',choice_rank:'이번 달 순위',like_rank:'좋아요 순위',planLevel:'플랜 단계',result:'결과',content:'내용',date:'날짜',min:'분'};
const labelOf=(key,countLabel)=>key==='count'&&countLabel||variables[key];

/** 저장된 글 → 보이는 글. 모르는 표시({message} 등)는 그대로 두고, 글에 [닉네임]이 이미 글자로 있으면 그 이름은 바꾸지 않아요(저장할 때 뜻이 바뀌지 않게). */
export function showTags(text,countLabel=''){
 const raw=String(text??'');
 return raw.replace(/\{([^{}]+)\}/g,(all,key)=>{
  const name=Object.hasOwn(variables,key)?'['+labelOf(key,countLabel)+']':'';
  return name&&!raw.includes(name)?name:all;
 });
}
/** 보이는 글 → 저장할 글. 같은 이름의 표시가 여럿이면({nickname} · {user}) 앞 글에서 쓰던 것을, 없으면 처음 것을 써요. */
export function readTags(text,before='',countLabel=''){
 const old=String(before??''),used=[...old.matchAll(/\{([^{}]+)\}/g)].map(m=>m[1]).filter(k=>Object.hasOwn(variables,k));
 const seen={};
 return String(text).replace(/\[([^\[\]]+)\]/g,(all,name)=>{
  if(old.includes(all))return all;
  const mine=used.filter(k=>labelOf(k,countLabel)===name),at=seen[name]=(seen[name]??-1)+1;
  const key=mine[Math.min(at,mine.length-1)]??Object.keys(variables).find(k=>labelOf(k,countLabel)===name);
  return key?'{'+key+'}':all;
 });
}

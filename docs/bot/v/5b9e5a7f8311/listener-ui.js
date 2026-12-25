export function badgeLabels(person,isManager){
 return[...(isManager===true?['매니저']:[]),...(person.planLevel>0?[`플랜 ${person.planLevel}단계`]:[]),...(person.vipGrade?[person.vipGrade]:[])];
}
// 청취자 관리 창의 단추. managerEdit:false(심사용)이면 매니저 지정·해제 단추는 만들지 않는다.
export function moderationActions(result,{managerEdit=true}={}){
 const all=[["addManager","매니저 지정"],["removeManager","매니저 해제"],["banChat","채팅 금지"],["unbanChat","채팅 금지 해제"],["block","이 방송에서 강제퇴장·차단"]];
 return all.filter(([action])=>{
  if(!managerEdit&&(action==="addManager"||action==="removeManager"))return false;
  return !((action==="addManager"&&result?.isManager===true)||(action==="removeManager"&&result?.isManager===false));
 });
}
export function badgeNode(person,isManager){
 const node=document.createElement('span');node.className='listener-badges';
 for(const label of badgeLabels(person,isManager)){const b=document.createElement('span');b.className='listener-badge';b.textContent=label;node.append(b);}return node;
}
// 지정 청취자 채팅 모아보기는 focused-chat.js(지정 채팅 탭·☆ 단추)로 옮겼다. 같은 저장 자리(jun.focused-chat.<DJ 계정>)를 그대로 읽는다.

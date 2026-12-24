// BOT과 LIVE가 같은 검색 상태와 설정 저장 절차를 쓴다.
const normal=s=>String(s||'').toLowerCase().replace(/[\s!·]/g,'');
export function shortcuts(value,state){
 const q=normal(value);if(!q||!state)return [];
 return state.commands.filter(r=>normal(r.name).includes(q)||normal(r.label).includes(q))
  .sort((a,b)=>Number(normal(b.name)===q)-Number(normal(a.name)===q)).slice(0,5)
  .map(c=>({name:c.name+' · '+c.label,page:c.page,command:c,kind:c.kind}));
}
export function actionFor(r,state,query){
 if(!state)return {label:'상태 확인 중'};
 const {page,command:c}=r,k=page==='thanklist'?'':page;
 if(state.locks[k])return {label:'잠김 · '+state.locks[k]};
 if(c?.shadowed)return {label:'같은 이름의 내 명령어가 먼저 실행돼요'};
 if(c?.locked)return {label:'잠김 · '+(c.tier||'PLUS')};
 const item=state.pages[k],on=c?c.enabled:item?.enabled;
 if(on===false&&(c?.kind||c?.trigger||item?.group&&item.enabled===false)){
  return {label:'꺼짐',action:'바로 켜기',async run(api){
   const group=c?.kind?'playroomSettings':c?.trigger?'hotkeys':item.group;
   const {settings,groupRevisions,defaults}=await api('settings');
   const value=settings[group]??defaults[group];
   if(c?.kind)value.on={...value.on,[c.kind]:true};
   else if(c?.trigger){
    const row=value?.find(v=>v.trigger===c.trigger);if(!row)throw Error('명령어를 다시 찾아 주세요.');
    row.enabled=true;
   }else if(item?.field){
    const rows=value[item.field];
    if(rows?.length!==1)throw Error('켜려는 문구를 편집기에서 골라 주세요.');
    rows[0].enabled=true;
   }else value.enabled=true;
   await api('settings',{group,value,groupRevisions:{[group]:groupRevisions[group]}});
   return '켰어요.';
  }};
 }
 const gameName=c?.name||query,game=/업다운/.test(gameName)?'updown':/초성/.test(gameName)?'chosung':'';
 if(page==='games'&&game&&on){
  if(!state.running)return {label:'켜짐 · 방송 연결 필요'};
  return {label:'켜짐',action:'바로 시작',async run(api){await api('f/games/start',{game});return '게임을 시작했어요.';}};
 }
 if(c?.kind&&on&&['reaction','slides','typing','quiz'].includes(c.kind)){
  if(!state.running)return {label:'켜짐 · 방송 연결 필요'};
  return {label:'켜짐',action:'바로 실행',async run(api){return (await api('f/playroom/run',{name:c.name})).message;}};
 }
 return {label:(!c&&item?.note)||(on===undefined?'열기':on?'켜짐':'꺼짐')};
}

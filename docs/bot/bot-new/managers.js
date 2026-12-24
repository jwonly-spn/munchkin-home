import {btn,esc,icon,sw,paint} from './ui.js';
import {badge,locked,preview} from '../plan-ui.js';
import {feature} from './bank.js';
import {ACTIONS} from '../managers-ui.js';
import {MANAGER_FIXED_NOTE} from '../manager-note.js';

export async function mountManagers(ctx){
 const {host,view,isCurrent,openPerson,kind}=ctx;
 const light=document.createElement('div');
 light.className='crowdForm';host.host.append(light);
 const $=s=>light.querySelector(s),get=s=>view.querySelector(s);
 let tab=['limits','log','fixed','invite','addManager'].includes(kind)?kind:'roles',selected;
 const owner=ctx.status()?.ownerId;
 const current=()=>isCurrent()&&owner===ctx.status()?.ownerId;
 // 설정을 따로 읽는 동안 권한이 바뀌어도 이전 초안으로 덮지 않는다.
 const api=async(route,body)=>{
  if(body!==undefined&&!current())throw Error('방송 계정이 바뀌었어요. 매니저 메뉴를 다시 열어 주세요.');
  if(route==='settings'&&body===undefined)return ctx.api('settings?view=bot-managers');
  if(route!=='settings'||!body?.changes?.managerSettings)return ctx.api(route,body);
  host.host.dataset.botSaving='';
  try{
   const latest=await ctx.api('settings?view=bot-managers');
   if(!current()||!body.groupRevisions?.managerSettings||latest.groupRevisions?.managerSettings!==body.groupRevisions.managerSettings)
    throw Error('매니저 권한이 다른 곳에서 변경됐어요. 다시 확인해 주세요.');
   return await ctx.api(route,body);
  }finally{delete host.host.dataset.botSaving;}
 };
 const stop=await feature({...ctx,api},light,'managers');
 if(!isCurrent())return stop;
 // 지정·해제·저장·지급 재확인은 기존 화면의 같은 단추와 검사 절차를 사용한다.
 const items=()=>[...light.querySelectorAll('#bm-rows [data-bm-id]')].map(li=>{
  const b=li.querySelector('[data-bm-card]');
  return {id:li.dataset.bmId,tag:b.dataset.bmCard,name:b.textContent,remove:li.querySelector('[data-bm-remove]')};
 });
 const person=r=>'<span class="uFace">'+esc(Array.from(r.name)[0])+'</span><b class="grow">'+esc(r.name)+'</b>';
 view.innerHTML='<div class="between uNotice">'+icon('CircleHelp')+'<span class="grow"><b>봇 계정을 스푼 매니저로 두기</b><br>봇 계정도 스푼 앱에서 고정 매니저로 두어야 인사가 빨라요.</span>'+btn('fixed','두는 법 보기','ChevronRight','plain')+'</div>'+
  '<div class="grow uGrid"><section class="panel col uRail"><div class="between"><h2>청취자에게 명령 맡기기</h2>'+btn('addManager','매니저 지정'+badge('PRO'),'Plus','plain')+'</div><small id="count"></small><div class="col" id="assigned"></div>'+
  [['limits','지급 한도'],['log','매니저가 지급한 기록']].map(([a,t])=>btn(a,t+icon('ChevronRight'),'','between')).join('')+
  '<div class="grow"></div><div class="between" id="master"></div><small id="masterNote"></small><small>봇 명령에만 적용돼요. 스푼 앱의 권한은 바뀌지 않아요.</small></section>'+
  '<section class="panel uBody col"><div id="mgrMain"></div><slot></slot><div class="grow"></div><div id="mgrBottom" class="between"></div></section></div>';
 function draw(){
  const rows=items(),r=rows.find(x=>x.id===selected)||rows[0];selected=r?.id;
  const enabled=$('#mgr-enabled')?.getAttribute('aria-checked')==='true';
  paint(get('#count'),'봇 명령을 맡긴 사람 '+rows.length+'명');
  paint(get('#assigned'),rows.map(x=>btn('select:'+x.id,person(x),'','row uPerson '+(selected===x.id&&tab==='roles'?'soft':''))).join(''));
  paint(get('#master'),'맡긴 사람이 명령 쓰기'+sw('master','맡긴 사람이 명령 쓰기',enabled));
  paint(get('#masterNote'),rows.length?'':'아직 맡긴 사람이 없어요. 맨 위 [매니저 지정]을 먼저 눌러 주세요.');
  const title={limits:'지급 한도',log:'매니저가 지급한 기록',addManager:'매니저 지정 '+badge('PRO'),fixed:'봇을 스푼 매니저로 두는 법',invite:'매니저 함께 보기 '+badge('PRO')};
  light.dataset.part=tab;
  const roles=tab==='roles';
  let html=roles?(r?'<div class="row uWho">'+person(r)+'<small>'+esc(r.tag)+'</small></div>':'')+
   '<div class="between"><h2>맡길 명령</h2>'+btn('limits','지급 한도','ChevronRight','plain')+'</div><small>맡긴 사람 모두에게 같은 설정이 적용돼요.</small>':
   '<div class="between">'+btn('roles','맡긴 사람 목록','ChevronLeft','plain')+'<h2>'+title[tab]+'</h2></div>';
  if(roles){
   html+=ACTIONS.map(({title,key,text},n)=>{
    const b=$('[data-toggle="'+key+'"]');
    return '<div class="row uRow" title="'+esc(text)+'">'+icon(['Gamepad2','Music2','Gift','Coins','Ticket'][n])+'<span class="grow">'+title+'</span>'+sw('toggle:'+key,title,b?.getAttribute('aria-pressed')==='true').replace('<button',enabled?'<button':'<button disabled')+'</div>';
   }).join('')+'<div class="between uDivider"><h2>매니저 함께 보기 '+badge('PRO')+'</h2>'+btn('invite','초대 링크 열기','Link','primary')+'</div>';
  }else if(tab==='fixed')html+='<p>'+esc(MANAGER_FIXED_NOTE)+'</p>';
  else if(tab==='limits')html+='<p>한 방송의 지급 한도는 매니저 한 명마다 적용돼요.</p>';
  paint(get('#mgrMain'),html);
  paint(get('#mgrBottom'),roles&&r?btn('person','청취자 카드','UserRound','plain')+btn('remove','목록에서 빼기','UserRound','plain'):'');
 }
 const observer=new MutationObserver(draw);
 for(const selector of ['#bm-rows','#mgr-acts','#mgr-enabled']){
  const el=$(selector);if(el)observer.observe(el,{childList:true,attributes:true,attributeFilter:['aria-checked']});
 }
 function switchTo(next){
  const feature=next==='invite'?'manager-invite':next==='addManager'?'manager-appoint':null;
  if(feature&&locked(ctx.status()?.plan,feature)){
   if(tab===next){tab='roles';draw();}
   preview(feature);return;
  }
  tab=next;ctx.setPlace?.(tab);draw();get('.uBody').scrollTop=0;
  if(tab==='addManager')$('#bm-q')?.focus();
  if(tab==='limits')for(const el of light.querySelectorAll('.mgr details:has(#mgr-cmds),.mgr-rename'))el.open=true;
 }
 view.onclick=e=>{
  const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;
  if(!current())return ctx.toast('방송 계정을 확인하고 매니저 메뉴를 다시 열어 주세요.');
  const [op,id]=a.split(':'),r=items().find(x=>x.id===selected);
  if(op==='select'){selected=id;switchTo('roles');}
  else if(op==='person'&&r)void openPerson(r.tag);
  else if(op==='remove')r?.remove.click();
  else if(op==='master')$('#mgr-enabled').click();
  else if(op==='toggle')$('[data-toggle="'+id+'"]')?.click();
  else switchTo(op);
 };
 switchTo(tab);
 return ()=>{observer.disconnect();if(typeof stop==='function')stop();};
}

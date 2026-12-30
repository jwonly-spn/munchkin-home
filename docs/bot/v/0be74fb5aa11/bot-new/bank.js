import {btn,esc,fmt,icon} from './ui.js';
import {badge} from '../plan-ui.js';

const tabs=[['balances','청취자 잔액'],['ledger','거래 내역'],['menus','메뉴판'],['thanklist','후원 감사'],['tiers','등급·이자'],['settings','통장 설정'],['cmd','명령어'],['subscriber','구독자 혜택']];
export function bankPart(page,kind){
 return page==='bank'?['menus','settings','tiers','cmd','balances'].includes(kind)?kind:'balances':page;
}
// 기존 표 안의 입력 요소·수집·순서 변경·저장 핸들러를 유지하고 한 줄씩 보여 준다.
function menuEditor(root){
 const menus=root.querySelector('#menus'),add=root.querySelector('#add-menu');
 const chips=document.createElement('div');chips.className='menuChoices';menus.before(chips);
 let active=0;
 const paint=()=>{
  const rows=[...menus.querySelectorAll('[data-menu-row]')];
  active=Math.max(0,Math.min(active,rows.length-1));chips.replaceChildren();
  rows.forEach((r,i)=>{
   const name=r.querySelector('[data-menu=name]'),button=document.createElement('button');
   button.type='button';button.textContent=name.value||'메뉴 '+(i+1);
   button.setAttribute('aria-pressed',String(active===i));button.onclick=()=>{active=i;paint();};
   chips.append(button);r.hidden=i!==active;
   name.oninput=()=>{button.textContent=name.value||'메뉴 '+(i+1);};
   [...r.cells].forEach((cell,j)=>cell.dataset.caption=['순서','판매 중','메뉴 이름','값 (스푼)','구매 보상','수량','설명','관리'][j]);
  });
  chips.append(add);
 };
 add.addEventListener('click',()=>{active=menus.querySelectorAll('[data-menu-row]').length-1;});
 const observer=new MutationObserver(paint);
 observer.observe(menus,{childList:true});paint();
 return ()=>observer.disconnect();
}
function settings(root,part){
 const [basic,tiers,admin]=root.querySelectorAll('.bank-settings'),direct=root.querySelector('#bank-direct');
 const wipe=tiers.querySelector('#field-dailyWipe')?.closest('label');
 if(wipe)basic.querySelector('.bank-switches').append(wipe);
 basic.after(direct);
 basic.hidden=direct.hidden=part!=='settings';tiers.hidden=part!=='tiers';admin.hidden=part!=='cmd';
 if(part==='tiers'){
  const note=tiers.querySelector('p.muted'),more=document.createElement('details');
  more.innerHTML='<summary>자세히</summary>';
  more.append(note,...tiers.querySelectorAll('.field small'));
  tiers.append(more);
  tiers.querySelector('h2').append(tiers.querySelector('.bank-tier-add'));
  tiers.querySelector('.bank-switches').insertAdjacentHTML('afterend','<p>월요일 0시부터 한 주에 한 번, !이자받기로 잔액 × 이율만큼 받아요. 당일 잔액 지우기를 켜면 이자는 쉬어요.</p>');
 }
 if(part==='cmd'){
  const title=admin.querySelector('h2');
  title.insertAdjacentHTML('beforebegin','<h2>명령어</h2>'+[['!내통장','내 잔액 보기'],['!포인트','포인트와 살 수 있는 것 보기'],['!포인트 번호','포인트 상점에서 사기'],['!이자받기','주간 이자 받기'],['!메뉴판','메뉴 보기'],['!메뉴 번호 [개수]','메뉴 사기'],['!후원지급 청취자번호 스푼','빠진 후원 넣기 (예: !후원지급 jl-12 100)'],['!후원지급 취소 청취자번호 스푼','잘못 넣은 후원 되돌리기']].map(([cmd,what])=>'<p class="bankCommand"><b>'+cmd+'</b>'+what+'</p>').join(''));
 }

}
export async function feature(ctx,root,page){
 const {api,toast,navigate,pages,openListenerCard,changed,setClean,isCurrent,status}=ctx;
 return pages.find(x=>x.key===page).module.render({root,api,compact:true,escape:esc,num:fmt,toast,head:name=>'<div class="uTitle"><h2>'+esc(name)+'</h2></div>',navigate,openListenerCard,
  changed:()=>{if(isCurrent())changed();},saved:setClean,isCurrent,plan:status().plan});
}
export async function mountBank(ctx){
 const {key,kind,bankView,navigate,host,view,isCurrent,tools}=ctx;
 const part=bankPart(key,kind),light=document.createElement('div');
 light.className='crowdForm';light.dataset.part=part;host.host.append(light);
 view.innerHTML='<div class="grow uGrid uBank"><section class="panel col uRail">'+tabs.map(([id,label])=>btn(id,'<span>'+label+(id==='subscriber'?badge():'')+'</span>'+icon('ChevronRight'),'','between '+(id===part?'soft accent':''))).join('')+
  '</section><section class="panel uBody">'+
  (part==='menus'?'<div class="between"><h2>메뉴판</h2>'+btn('shop','메뉴 신청','ChevronRight','plain')+'</div>':'')+'<slot></slot></section></div>';
 view.onclick=e=>{
  const a=e.target.closest('[data-a]')?.dataset.a;
  if(!a)return;
  if(a==='ledger')return tools.show('ledger');
  if(['thanklist','shop','subscriber'].includes(a))return navigate(a);
  void navigate('bank',{kind:a});
 };
 if(key!=='bank'){
  const stop=await feature(ctx,light,key);
  return typeof stop==='function'?stop:()=>{};
 }
 light.innerHTML='<div hidden><button id="balances-tab"></button><button id="menus-tab"></button><button id="bank-settings-tab"></button></div><div id="bank-body"></div>';
 light.querySelector('#bank-settings-tab').onclick=()=>navigate('bank',{kind:'settings'});
 await bankView(['menus','balances'].includes(part)?part:'settings',isCurrent);
 if(!isCurrent())return;
 if(part==='menus')return menuEditor(light);
 if(part!=='balances')settings(light,part);
 return ()=>{};
}

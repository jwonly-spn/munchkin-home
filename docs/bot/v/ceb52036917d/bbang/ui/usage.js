import {assistance} from './ease-options.js';
import {mountUsage} from './usage-panel.js';
import {usageMenu} from '../screens/find.js';
import {allowed} from '../screens/play-catalog.js';
import {notify} from './common.js';

import {canAsk,kakaoReady,openWay} from '../../support-choice.js';

let guide;
export function clearUsage(){
 guide?.remove();
 guide=null;
}

export function installChatbot(ctx,issue){
 const dock=document.querySelector('#muChatDock');
 document.querySelector('#muChatbot').onclick=()=>guide?guide.toggle():openUsage(ctx,issue);
 // 모달이 열리면 그 밖의 단추는 눌리지 않으므로 챗봇만 열린 창 안으로 옮겨요.
 function place(event){
  if(!(event.target instanceof HTMLDialogElement))return;
  const parent=[...document.querySelectorAll('dialog:modal')].at(-1)||document.body;
  if(dock.parentElement===parent)return;
  const focused=document.activeElement;
  parent.append(dock);
  if(parent===document.body)dock.removeAttribute('popover');
  else {dock.popover='manual';dock.showPopover()}
  if(dock.contains(focused))focused.focus({preventScroll:true});
 }
 document.addEventListener('toggle',place,true);
 document.addEventListener('close',place,true);
 for(const type of ['click','input','submit','keydown'])dock.addEventListener(type,e=>e.stopPropagation());
}

export function openUsage(ctx,issue){
 // ‘문제가 있나요?’를 닫은 직후에는 아직 close 이벤트가 오지 않았어요.
 const dock=document.querySelector('#muChatDock');
 if(dock.closest('dialog:not([open])')){
  document.body.append(dock);
  dock.removeAttribute('popover');
 }
 if(guide){guide.open();return}
 function status(){
  return {connected:!!ctx.connected,live:ctx.state?.broadcast?.state==='streaming'};
 }
 guide=mountUsage({
  menu:usageMenu,status,close:clearUsage,
  issue(){if(document.querySelector('dialog:modal'))return notify('열린 창을 닫고 오류 알리기를 눌러 주세요.');issue()},
  chat:{
   discord:canAsk(),kakaoReady:()=>kakaoReady(),
   // 기존 문의 창과 같은 고정 주소만 연다. 질문과 진단 자료는 전달하지 않는다.
   open:(way,notify)=>openWay(way,{notify})
  },
  launcher:document.querySelector('#muChatbot'),
  assist:name=>assistance(ctx,name),
  action(name,menu){
   if(!menu)return;
   if(document.querySelector('dialog:modal'))return;
   if(!ctx.connected){
    if(['처음 시작하기','스푼 로그인'].includes(name))return {title:'로그인 버튼 위치 보기',run:fold=>{
     const btn=document.querySelector('#connect');
     if(!btn)return notify('연결 상태를 다시 확인해 주세요.');
     fold();btn.scrollIntoView({block:'center'});btn.focus();
    }};
    return;
   }
   if(name==='방송 종료'&&!status().live||name==='방송 시작'&&status().live)return;
   const {id,target,tier}=menu;
   if(target?.startsWith('ease-'))return {title:name+' 열기',run:fold=>{fold();return ctx.navigate(id,target);}};
   if(status().live&&(id==='records'||id==='studio'&&name!=='방송 종료'))return;
   const locked=tier&&!allowed(menu,ctx.bot);
   return {title:locked?tier+' 이용권 안내 보기':name==='방송 종료'?'방송 화면으로 돌아가기':menu.name+' 위치 보기',run:fold=>{
    if(!ctx.connected||ctx.starting||ctx.saving||ctx.leaving)return notify('화면이 준비되면 다시 눌러 주세요.');
    if(tier&&!allowed(menu,ctx.bot)){
     if(!locked)return notify('현재 이용권을 다시 확인해 주세요.');
     fold();return ctx.navigate('settings','5');
    }
    if(!['idle','streaming'].includes(ctx.state.broadcast.state))return notify('방송 상태가 바뀌고 있어요. 잠시 후 다시 시도해 주세요.');
    if(status().live&&(id==='records'||id==='studio'&&name!=='방송 종료'))return notify('방송을 마친 뒤에 열어 주세요.');
    fold();
    // 메뉴 이동만 허용해요. 재생, 지급, 송출, 검색어 실행은 사용자가 직접 결정해요.
    ctx.navigate(id,target);
   }};
  }
 });
}

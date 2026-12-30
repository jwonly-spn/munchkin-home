import {nyangOpen} from '../season-kind.js';
import {btn,esc,fmt,icon,panel} from './ui.js';
import {badge,locked,preview} from '../plan-ui.js';
import {line} from './rounds.js';

const amount=(v,unit)=>v==null?'—':fmt(v)+unit;
const stat=(n,v)=>'<div class="panel"><small>'+n+'</small><strong>'+esc(v)+'</strong></div>';

// 닉네임은 표시만 한다. 기록 번호로 확인한 청취자 한 명에게만 동작한다.
export async function openDrawer({api,status,navigate,toast,tools},tag){
 if(!tag||document.getElementById('bot-drawer'))return;
 const host=panel(document.body,'bot-drawer'),view=host.querySelector('#view');
 view.innerHTML='<dialog aria-label="청취자 카드"><div class="between"><h2>청취자 카드</h2>'+btn('close','','X','icon','aria-label="닫기"')+'</div><section>불러오는 중이에요.</section></dialog>';
 const dialog=view.firstChild,body=dialog.querySelector('section');
 const close=()=>dialog.close();
 dialog.onclose=()=>{host.host.remove();window.removeEventListener('jun-page-start',close);};
 window.addEventListener('jun-page-start',close);
 dialog.onclick=e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left||e.target.closest('[data-a="close"]'))close();};
 dialog.showModal();
 try{
  const q=encodeURIComponent(tag),[card,pets,board]=await Promise.all([api('f/people/card?tag='+q),api('f/kiugi/people?q='+q).catch(()=>null),api('board')]);
  if(!dialog.open)return;
  const {activity,bank,thisLive:live,subscriber}=card,account=board.scope.accountId;
  const storage=account?'jun.bot.memo.'+account+'.'+card.tag:null;
  const pet=pets?.rows.find(p=>p.tag===card.tag||p.actualTag===tag);
  let memo='',busy=false;
  if(storage)try{memo=localStorage.getItem(storage)||'';}catch{}
  const draw=()=>{
   body.innerHTML='<div class="row">'+btn('manager','매니저 지정 '+badge('PRO'),locked(status().plan,'manager-appoint')?'Lock':'ShieldCheck','soft')+btn('memo','메모','PencilLine','plain')+'</div>'+
    '<div class="row who"><span class="avatar">'+esc(Array.from(card.nickname||tag)[0])+'</span><div class="grow"><h2>'+esc(card.nickname)+'</h2><small>'+esc(card.tag)+(activity?'　·　Lv. '+fmt(activity.level):'')+(subscriber?.plan?'　·　구독 '+fmt(subscriber.plan)+'단계':'')+'</small></div>'+btn('balance','잔액 고치기','PencilLine','primary')+'</div>'+
    '<div class="metrics">'+stat('통장 잔액',amount(bank?.points,' 스푼'))+stat('포인트',amount(bank?.rewardPoints,' 점'))+(nyangOpen()?stat('냥',amount(pet?.nyang,' 냥')):'')+stat('복권',amount(activity?.lotto,' 장'))+stat('경험치',amount(activity?.exp,''))+stat('몬스터',amount(pet?.count,'마리'))+'</div>'+
    '<div class="row">'+btn('ledger','거래 내역','History','plain')+btn('card','청취자 기록','UserRound','plain')+'</div>'+
    '<div class="between"><h2>이번 방송</h2>'+btn('thanks','후원 감사 목록','ChevronRight','plain')+'</div>'+
    line('후원',amount(live?.spoon,'스푼'))+line('출석',activity?.attendedToday?'오늘 완료':activity?'오늘 아직':'—')+
    line('채팅 · 하트',live?fmt(live.chat)+'회　·　'+fmt(live.like+live.paidHeart)+'개':'—')+
    '<div class="between"><h2>메모</h2>'+btn('memo','고치기','PencilLine','plain')+'</div><div id="memo">'+esc(memo||'이 PC에 남긴 메모가 없어요.')+'</div>';
  };
  draw();
  body.onclick=async e=>{
   const a=e.target.closest('[data-a]')?.dataset.a;
   if(busy||!a)return;
   busy=true;
   try{
    if(a==='memo'){
     if(!storage)throw Error('방송 계정을 확인한 뒤 다시 열어 주세요.');
     const box=body.querySelector('#memo');
     box.innerHTML='<textarea aria-label="청취자 메모">'+esc(memo)+'</textarea>'+btn('save','저장','Check','primary');
     box.firstChild.focus();return;
    }
    if(a==='save'){
     const next=body.querySelector('textarea').value;
     localStorage.setItem(storage,next);memo=next;draw();return;
    }
    if(a==='manager'){
     if(locked(status().plan,'manager-appoint')){close();return preview('manager-appoint');}
     const m=await api('bot-managers?q='+q);
     if(!dialog.open)return;
     const matches=[...m.rows,...m.chatters,...m.listeners,...m.found].filter(x=>x.tag===tag||x.tag===card.tag||card.actualTags?.includes(x.tag));
     if(new Set(matches.map(x=>x.userId)).size!==1||matches.some(x=>x.appointed)){close();return navigate('managers');}
     body.innerHTML='<p>'+esc(card.nickname)+' ('+esc(card.tag)+')님에게 먼치킨 명령을 맡길까요?</p>'+btn('assign','매니저 지정','ShieldCheck','primary')+btn('cancel','취소');
     body.querySelector('[data-a=assign]').dataset.uid=String(matches[0].userId);return;
    }
    if(a==='cancel')return draw();
    if(a==='assign'){
     if(locked(status().plan,'manager-appoint')){close();return preview('manager-appoint');}
     await api('bot-managers',{action:'add',userId:Number(e.target.closest('button').dataset.uid),q:tag});
     draw();toast('먼치킨 명령을 맡겼어요.');return;
    }
    close();
    if(a==='balance')return await window.junApp.editBalance([{id:card.tag}]);
    if(a==='ledger')return tools.show('ledger',card.tag);
    if(a==='card')return window.junApp.openCard(card.tag);
    if(a==='thanks')return navigate('thanklist');
   }catch(err){toast(err.message);}finally{busy=false;}
  };
 }catch(err){body.textContent=err.message;}
}

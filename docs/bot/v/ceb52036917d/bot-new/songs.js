import {render} from '../songs-ui.js';
import {sendBotChat} from '../routine-ui.js';
import {btn,esc,icon,sw,paint} from './ui.js';

export function instructions(cmd,on){
 const c=esc(cmd);
 return '<b>'+(on?'정확한 가수-제목이나 링크로 신청해 주세요.':'가수와 제목을 정확히 적어 주세요.')+'</b>'+
  '<div><b>'+c+' 가수-제목</b><small>예　'+c+' 푸른다락-밤의 속도</small></div>'+
  (on?'<div><b>'+c+' 유튜브 링크</b><small>예　'+c+' https://youtu.be/영상번호</small></div>':
   '<p>직접 곡을 틀어요. 자동 재생을 끄면 링크 신청은 받지 않아요.</p>');
}

// 대기열·재생·되돌리기·볼륨·설정의 이벤트와 저장 판 번호는 songs-ui가 계속 소유한다.
export function mountSongs(ctx){
 const {view,openPerson,toast}=ctx;
 let guide,help,expanded,submitting=false;
 function arrangeSongs({live,more,state,setYtAuto}){
  if(!guide){
   live.classList.add('panel');live.parentElement.classList.add('playlist','grow');
   guide=document.createElement('section');guide.className='panel col guide';
   more.before(guide);
   guide.innerHTML='<div class="col how"></div>';
   help=guide.firstChild;
   guide.append(more);
   const sw=view.querySelector('[data-sg-switch]')?.closest('.jf-switch');
   if(sw)guide.prepend(sw);
  }
  const cmd=state.settings.cmd,auto=state.settings.ytAuto===true;
  paint(help,'<p class="songStatus">'+(!state.enabled?'신청곡을 켜면 곡을 받을 수 있어요.':!state.running?'방송을 시작하면 신청곡을 받을 수 있어요.':'신청곡이 켜져 있어요.')+'</p><div class="between"><h2>유튜브 자동 재생</h2>'+sw('auto','유튜브 자동 재생',auto)+'</div>'+instructions(cmd,auto)+btn('send','청취자에게 신청 방법 알리기','MessageCircle','soft',state.enabled&&state.running?'':'disabled'));
  help.onclick=async e=>{
   const b=e.target.closest('button');
   if(!b||submitting)return;
   if(b.dataset.a==='auto')return setYtAuto(!auto,b);
   submitting=true;b.disabled=true;
   try{
    await sendBotChat(cmd+' 가수-제목\n가수와 제목을 정확히 적어 주세요.'+(auto?'\n'+cmd+' 유튜브 링크\n신청한 영상을 그대로 틀어요.':''));
    toast('신청 방법을 보냈어요.');
   }catch(err){toast(err.message);}finally{submitting=false;b.disabled=false;}
  };
  const title=live.querySelector('.sg-now .sg-title'),song=state.playing;
  if(title&&song?.artist)title.innerHTML=esc(song.title)+'<small>'+esc(song.artist)+'</small>';
  const next=live.querySelector('[data-sg-next]');
  if(next){
   next.closest('.sg-card').append(next);
   next.innerHTML=icon('SkipForward')+esc(next.textContent.replace(' ▶',''));
  }
  for(const li of live.querySelectorAll('[data-sg-list] li')){
   const actions=li.querySelector('.sg-btns');
   const menu=document.createElement('details');menu.className='songActions';
   menu.innerHTML='<summary aria-label="순서와 지우기">'+icon('Ellipsis')+'</summary>';
   actions.before(menu);menu.append(actions);
   menu.open=expanded===li.dataset.id||!!li.querySelector('.armed');
   menu.ontoggle=()=>{if(menu.isConnected)expanded=menu.open?li.dataset.id:expanded===li.dataset.id?null:expanded;};
  }
 }
 function arrangeSongNotes(more){
  const retention=more.querySelector(':scope > .calm-note');
  if(retention)more.querySelector('details .calm-fold-body')?.append(retention);
 }
 // 신청곡 대기열을 읽는 동안 설정을 미리 요청한다. 저장 뒤에는 새 판을 읽는다.
 const read=()=>ctx.api('settings?view=bot-songs');
 let first=read().catch(()=>null);
 const api=async(route,body)=>{
  if(route!=='settings'||body!==undefined)return ctx.api(route,body);
  const pending=first;first=null;
  return (await pending)||read();
 };
 return render({...ctx,api,arrangeSongNotes,root:view,head:()=>'<div class="page-head"></div>',escape:esc,saved:ctx.setClean,openListenerCard:({tag})=>openPerson(tag),arrangeSongs});
}

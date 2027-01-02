// 키우기 화면(2026-12-21): 안쪽은 봇과 같은 파일인 공용 부품(/kiugi-home/)이 그리고, 여기서는 무무의 부름·그림·이동만 이어 준다.
import {api} from '../api.js';
import {ico} from '../icons.js';
import {notify} from '../ui/common.js';

export const places=['home','war','pets','cmd','set'];
// 시즌 3 작은 창(폭탄 투표·드래곤볼 획득): 앱이 켜져 있는 동안 shell 이 한 번만 건다. 방송이 꺼져 있으면 엔진에 묻지 않는다.
export function startSeasonPip(ctx){
  void import('/bot/v/65ceb9e7972d/kiugi-home/pip.js').then(({mountSeasonPip})=>mountSeasonPip({doc:document,bottom:76,
    isLive:()=>!!ctx.connected&&!!ctx.bot.accountId&&ctx.state?.broadcast.state==='streaming',
    api:(method,path,body)=>call(ctx,ctx.bot.accountId,method,path,body)
  })).catch(()=>{/* 작은 창이 없어도 키우기는 그대로 돼요 */});
}
const placeKey=id=>'jun.bbang.kiugi-place.'+id;
const call=(ctx,account,method,path,body)=>api('/api/bot/'+path+(path.includes('?')?'&':'?')+'dj='+account+'&room='+((ctx.current?.()??ctx).bot.liveId||0),method==='GET'?undefined:body??{});
// 화면을 연 계정에만 묻는다(계정을 바꾸면 화면이 새로 열린다)
export const kiugiApi=ctx=>{const account=ctx.bot.accountId;return (method,path,body)=>call(ctx,account,method,path,body);};

export function kiugi(ctx){
  const root=ctx.root,key=placeKey(ctx.bot.accountId),live=()=>ctx.current().state?.broadcast.state==='streaming';
  let home,season,gone=false,onAir,place=places.includes(String(ctx.target).split(':')[0])?ctx.target:'';
  if(!place)try{place=localStorage.getItem(key);}catch{/* 저장 공간을 못 읽으면 홈부터 */}
  if(!places.includes(String(place).split(':')[0]))place='home';
  root.className='kiugiPage';
  // 놀이 목록에서 들어왔으면 보던 자리로 돌아가는 단추를 둬요.
  const back=ctx.current().from==='play'?'<button type="button" class="plain icon kiugiBack" aria-label="놀이 목록으로" title="놀이 목록으로"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H4m7-7-7 7 7 7"/></svg></button>':'';
  root.innerHTML='<header class="between"><div>'+back+'<h1>키우기</h1><small></small></div><span class="onAirPill" role="status"></span></header><div class="kiugiBody"></div>';
  if(back)root.querySelector('.kiugiBack').onclick=()=>ctx.navigate('play','','kiugi');
  const [head,body]=root.children,pill=head.lastElementChild,line=head.querySelector('small');
  const update=()=>{if(live()!==onAir){onAir=live();pill.innerHTML='<i class="'+(onAir?'on':'')+'"></i>'+(onAir?'방송 중':'방송 전');}};
  update();
  void Promise.all([import('/bot/v/65ceb9e7972d/kiugi-home/index.js'),import('/bot/v/65ceb9e7972d/kiugi-home/views.js')]).then(([{mountKiugiHome},views])=>{
    if(gone)return;
    season=views.seasonLine;
    home=mountKiugiHome({root:body,api:kiugiApi(ctx),icon:ico,go:(page,target)=>ctx.navigate(page,target),toast:notify,
      openPerson:tag=>ctx.navigate('people','tag:'+tag),openSite:window.studioWindow?.openKiugi?()=>window.studioWindow.openKiugi():undefined,
      copy:text=>navigator.clipboard.writeText(text),isCurrent:()=>ctx.active(),place,siteMain:true,
      onState:s=>{const text=season(s);if(line.textContent!==text)line.textContent=text;},
      onPlace(next){try{localStorage.setItem(key,next);}catch{/* 이번에만 기억 */}}});
  }).catch(()=>{if(!gone)body.textContent='키우기 화면을 불러오지 못했어요. 다른 메뉴를 눌렀다가 다시 열어 주세요.';});
  return {update,openTarget:next=>home?.show?.(next),dispose(){gone=true;home?.dispose();}};
}

// 키우기 화면(2026-12-21): 안쪽은 봇과 같은 파일인 공용 부품(/kiugi-home/)이 그리고, 여기서는 무무의 부름·그림·이동만 이어 준다.
import {api} from '../api.js';
import {ico} from '../icons.js';
import {notify} from '../ui/common.js';

export const places=['home','boss','war','land','pets','log','cmd','set'];
const placeKey=id=>'jun.bbang.kiugi-place.'+id;
const call=(ctx,account,method,path,body)=>api('/api/bot/'+path+(path.includes('?')?'&':'?')+'dj='+account+'&room='+((ctx.current?.()??ctx).bot.liveId||0),method==='GET'?undefined:body??{});
// 화면을 연 계정에만 묻는다(계정을 바꾸면 화면이 새로 열린다)
export const kiugiApi=ctx=>{const account=ctx.bot.accountId;return (method,path,body)=>call(ctx,account,method,path,body);};

// 보스전 작은 창: 앱이 켜져 있는 동안 shell 이 한 번만 건다. 방송이 꺼져 있으면 엔진에 묻지 않는다.
export function startBossPip(ctx,isKiugi){
  void import('/bot/v/966b41f715cb/kiugi-home/pip.js').then(({mountBossPip})=>mountBossPip({doc:document,icon:ico,bottom:76,
    isLive:()=>!!ctx.connected&&!!ctx.bot.accountId&&ctx.state?.broadcast.state==='streaming',
    api:(method,path,body)=>call(ctx,ctx.bot.accountId,method,path,body),
    openBoss:()=>ctx.navigate('kiugi','boss'),isBossScreen:()=>isKiugi()&&ctx.kiugiPlace==='boss',extra:el=>ctx.bossNotice.mount(el)
  })).catch(()=>notify('보스전 작은 창을 불러오지 못했어요. 키우기 → 보스 토벌에서 볼 수 있어요.'));
}
export function kiugi(ctx){
  const root=ctx.root,key=placeKey(ctx.bot.accountId),live=()=>ctx.current().state?.broadcast.state==='streaming';
  let home,season,gone=false,onAir,place=places.includes(String(ctx.target).split(':')[0])?ctx.target:'';
  if(!place)try{place=localStorage.getItem(key);}catch{/* 저장 공간을 못 읽으면 홈부터 */}
  if(!places.includes(String(place).split(':')[0]))place='home';
  const at=next=>{ctx.current().kiugiPlace=next;};
  at(place.split(':')[0]);
  root.className='kiugiPage';
  // 놀이 목록에서 들어왔으면 보던 자리로 돌아가는 단추를 둬요.
  const back=ctx.current().from==='play'?'<button type="button" class="plain icon kiugiBack" aria-label="놀이 목록으로" title="놀이 목록으로"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H4m7-7-7 7 7 7"/></svg></button>':'';
  root.innerHTML='<header class="between"><div>'+back+'<h1>키우기</h1><small></small></div><span class="onAirPill" role="status"></span></header><div class="kiugiBody"></div>';
  if(back)root.querySelector('.kiugiBack').onclick=()=>ctx.navigate('play','','kiugi');
  const [head,body]=root.children,pill=head.lastElementChild,line=head.querySelector('small');
  const update=()=>{if(live()!==onAir){onAir=live();pill.innerHTML='<i class="'+(onAir?'on':'')+'"></i>'+(onAir?'방송 중':'방송 전');}};
  update();
  void Promise.all([import('/bot/v/966b41f715cb/kiugi-home/index.js'),import('/bot/v/966b41f715cb/kiugi-home/views.js')]).then(([{mountKiugiHome},views])=>{
    if(gone)return;
    season=views.seasonLine;
    home=mountKiugiHome({root:body,api:kiugiApi(ctx),icon:ico,go:(page,target)=>ctx.navigate(page,target),toast:notify,
      openPerson:tag=>ctx.navigate('people','tag:'+tag),openSite:window.studioWindow?.openKiugi?()=>window.studioWindow.openKiugi():undefined,
      copy:text=>navigator.clipboard.writeText(text),isCurrent:()=>ctx.active(),place,siteMain:true,
      onState:s=>{const text=season(s);if(line.textContent!==text)line.textContent=text;},
      onPlace(next){at(next);try{localStorage.setItem(key,next);}catch{/* 이번에만 기억 */}},
      bossExtra:el=>ctx.current().bossNotice.mount(el)});
  }).catch(()=>{if(!gone)body.textContent='키우기 화면을 불러오지 못했어요. 다른 메뉴를 눌렀다가 다시 열어 주세요.';});
  return {update,openTarget:next=>home?.show?.(next),dispose(){gone=true;at(null);home?.dispose();}};
}

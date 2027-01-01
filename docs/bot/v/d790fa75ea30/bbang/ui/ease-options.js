import {dialog,esc,notify,ask,$,toggle} from './common.js';
import {owner,preferences,patchPrefs,readEase,saveEase} from './ease-store.js';
import {api} from '../api.js';

export function easeOptions(ctx,focus){
 const p=preferences(ctx),box=dialog('편의 설정',
  toggle('focus','방송 집중 모드',p.focus)+
  '<small>편지와 선물 효과, 업데이트 창은 방송이 끝날 때 모아 봐요. 중요한 문제는 바로 알려요.</small>'+
  toggle('remember','최근 사용 기능 기억하기',p.remember)+
  toggle('saveHistory','설정 변경 이력 남기기',p.saveHistory)+
  toggle('recover','방송 준비에서 쓰던 내용 보관',p.recover)+
  toggle('preview','공지와 프리셋 적용 전 미리보기',p.preview)+
  toggle('assist','챗봇에서 설정 변경 제안',p.assist!==false)+
  '<div class="buttons row"><button class="primary">저장</button></div>','easeBox');
 const field={18:'remember',21:'saveHistory',22:'focus',35:'recover',38:'preview',39:'assist'}[focus];
 if(field)$('#'+field,box).focus();
 $('.primary',box).onclick=()=>{
   try{
     const patch=Object.fromEntries([...box.querySelectorAll('input')].map(el=>[el.id,el.checked]));
     patchPrefs(ctx,patch);
     if(!patch.recover)saveEase(ctx,'recovery',null);
     if(!patch.remember)saveEase(ctx,'recent',[]);
     box.close();notify('편의 설정을 저장했어요.');void ctx.refresh().catch(()=>{});
   }catch(err){notify(err.message);}
 };
}
export function focusMode(ctx){
 return ctx.state?.broadcast?.state==='streaming'&&preferences(ctx).focus;
}
export function deferNotice(ctx,kind,count=1){
 if(!focusMode(ctx)||!owner(ctx))return false;
 try{
   const items=readEase(ctx,'deferred',{});
   if(kind==='update'&&items.update)return true;
   items[kind]=(items[kind]||0)+count;
   saveEase(ctx,'deferred',items);return true;
 }catch{return false;}
}
export function showDeferred(ctx){
 if(!ctx.connected||ctx.state.broadcast.state!=='idle'||ctx.starting||!owner(ctx))return;
 const items=readEase(ctx,'deferred',{});
 if(!Object.keys(items).length||$('#easeSummary'))return;
 const where=$('#prepare .prep12');if(!where)return;
 const holder=document.createElement('div');holder.id='easeSummary';holder.className='easeItem';
 const lines=[items.gift&&'선물 알림 '+items.gift+'건',items.letter&&'편지 알림 '+items.letter+'건',items.update&&'업데이트 소식'].filter(Boolean);
 holder.innerHTML='<span>집중 모드 · '+esc(lines.join(' · '))+'</span><button class="soft">모아 보기</button>';
 where.after(holder);
 $('button',holder).onclick=()=>{
   const box=dialog('방송 중 모아 둔 알림','<p>'+esc(lines.join(' · '))+'</p>'+
     (items.gift?'<button class="soft" data-open="records">후원 기록</button>':'')+
     (items.update?'<button class="soft" data-open="settings">프로그램 정보</button>':'')+
     (items.letter?'<p>추억앨범 편지함에서 새 편지를 볼 수 있어요.</p>':'')+
     '<div class="buttons row"><button class="primary">확인했어요</button></div>','easeBox');
   $('.primary',box).onclick=()=>{saveEase(ctx,'deferred',{});holder.remove();box.close();};
   for(const b of box.querySelectorAll('[data-open]'))b.onclick=()=>{box.close();ctx.navigate(b.dataset.open,b.dataset.open==='settings'?'8':'gifts');};
 };
}
export function assistance(ctx,name){
 if(!ctx.connected||preferences(ctx).assist===false)return;
 const {broadcast:b,inputMixer:m}=ctx.state,id=owner(ctx),room=b?.liveId;
 const offer=(title,what,run)=>({title,run:async fold=>{
    fold();
    if(!await ask('이렇게 바꿀까요?',what,'동의하고 적용'))return;
    if(!ctx.connected||owner(ctx)!==id||ctx.state.broadcast.liveId!==room||ctx.state.broadcast.state!==b.state||ctx.saving||ctx.starting)return notify('방송 상태가 바뀌었어요. 다시 확인해 주세요.');
    try{await run();await ctx.refresh();notify('설정을 바꿨어요.');}catch(e){notify(e.message);}
 }});
 if(name==='마이크가 안 들려요'&&b.state==='idle'&&m?.settings?.mode==='split'&&(m.settings.micMuted||!m.settings.micVolume))
    return offer('마이크 소리 해결 방법','방송 전에 마이크 음소거를 풀어요.'+(!m.settings.micVolume?' 마이크 크기를 50%로 맞춰요.':''),()=>api('/api/input-mixer',{requireIdle:true,requireSplit:true,micMuted:false,...(!m.settings.micVolume?{micVolume:50}:{})}));
 if(name==='PC 음악이 안 들려요'&&b.state==='idle'&&m?.settings?.mode==='split'&&m.settings.pcEnabled&&(m.settings.pcMuted||!m.settings.pcVolume))
    return offer('음악 소리 해결 방법','선택한 PC 소리의 음소거를 풀어요.'+(!m.settings.pcVolume?' 음악 크기를 40%로 맞춰요.':''),()=>api('/api/input-mixer',{requireIdle:true,requireSplit:true,pcMuted:false,...(!m.settings.pcVolume?{pcVolume:40}:{})}));
 if(['소리가 끊겨요','방송 집중 모드','챗봇 설정 도움'].includes(name)&&!preferences(ctx).focus)
    return offer('방송 집중 모드 켜기','화면 부담을 줄이기 위해 선물과 편지 효과를 쉬고 업데이트 안내를 접어요. 중요한 오류는 바로 알려요.',()=>patchPrefs(ctx,{focus:true}));
 if(name==='음소거 깜빡 방지'&&!preferences(ctx).warnMuted)
    return offer('마이크 알림 켜기','음소거 중 마이크에 큰 소리가 들어오면 나에게만 알려요.',()=>patchPrefs(ctx,{warnMuted:true}));
}

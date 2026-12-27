// 방송 전 화면의 두 가지: 방송이 켜지면 저절로 시작할 놀이 줄 · 신청곡 받기 스위치.
//  무무의 방송 준비(ready.js)와 송출이 없는 먼치킨 봇의 홈(ready-bot.js)이 같이 써요(2026-12-23 ready.js 에서 옮김).
import {api} from '../api.js';
import {$,notify} from '../ui/common.js';
import {games} from './play-catalog.js';
import {scheduled,setStart,nativeStart} from './play-start.js';
export const waitingLine='<div id="waitingGame" class="pAwait between" hidden><b></b><button class="soft" id="cancelWaiting">대기 취소</button></div>';
export const songsLine='<label class="switch" id="songsLine" hidden>신청곡 받기<input id="songsOn" type="checkbox"></label>';
/** 돌려주는 것: 지금 저절로 시작할 놀이를 모두 알려 주는 함수([방송 시작]이 놀이 시작에 넘겨요). */
export function mountWaiting(ctx){
  const {active}=ctx,id=ctx.bot.accountId;
  let native=[];
  const pending=scheduled(id);
  if(pending.length){
    $('#waitingGame').hidden=false;
    $('#waitingGame b').textContent='방송 시작 시 자동 실행 · '+pending.map(g=>g.name).join(', ');
    $('#cancelWaiting').textContent=pending.map(g=>g.name).join(' · ')+' 끄기';
    $('#cancelWaiting').onclick=()=>{
      for(const g of pending)setStart(id,g,false);
      $('#waitingGame').hidden=!native.length;$('#waitingGame b').textContent='';$('#cancelWaiting').hidden=true;
      notify('자동 실행을 껐어요.');
    };
  }
  if(ctx.bot.settings)void api('/api/bot/settings?dj='+id).then(data=>{
    if(!active()||!data.settings)return;
    songsSwitch(data);
    native=games.filter(g=>nativeStart(g)&&data.settings[g.group]?.autoStart&&data.settings[g.group]?.enabled!==false);
    if(!native.length)return;
    const box=$('#waitingGame');
    box.hidden=false;
    if(!scheduled(id).length)$('#cancelWaiting').hidden=true;
    for(const g of native){
      const b=document.createElement('button');b.className='soft';b.textContent=g.name+' 자동 실행 끄기';
      b.onclick=async()=>{
        b.disabled=true;
        try{
          const group=g.group;
          await api('/api/bot/settings?dj='+id,{accountId:id,group,groupRevisions:data.groupRevisions,value:{...data.settings[group],autoStart:false}});
          native=native.filter(x=>x!==g);b.remove();box.hidden=!native.length&&!scheduled(id).length;
        }catch(e){notify(e.message);b.disabled=false;}
      };
      box.append(b);
    }
  }).catch(e=>{if(active())notify(e.message);});
  // 신청곡 받기(봇 설정 '신청곡 사용' — 놀이 → 신청곡과 같은 값): 봇을 쓰는 계정만 보여요. 바꾸면 바로 저장해요.
  function songsSwitch(data){
    const line=$('#songsLine'),box=$('#songsOn'),group='songSettings';
    const current=()=>({...data.defaults?.[group],...data.settings[group]});
    line.hidden=false;box.checked=current().enabled!==false;
    box.onchange=async()=>{
      const want=box.checked;box.disabled=true;
      try{
        const result=await api('/api/bot/settings?dj='+id,{accountId:id,group,groupRevisions:data.groupRevisions,value:{...current(),enabled:want}});
        data.settings[group]={...current(),enabled:want};
        if(result?.groupRevisions)data.groupRevisions=result.groupRevisions;
      }catch(e){box.checked=!want;if(active())notify(e.message);}
      finally{box.disabled=false;}
    };
  }
  return ()=>[...scheduled(id),...native];
}

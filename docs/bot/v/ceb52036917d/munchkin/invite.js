// 매니저 함께 보기 초대(봇에서만, PRO). 만들기·끊기·글은 옛 봇 화면과 같은 /manager-invite-ui.js 하나를 써요.
import {api} from '/bot/v/ceb52036917d/bbang/api.js';
import {$,label} from '/bot/v/ceb52036917d/bbang/ui/common.js';
import {mountPcInvite} from '/bot/v/ceb52036917d/manager-invite-ui.js';
import {locked} from '/bot/v/ceb52036917d/plan-ui.js';

/** 봇 매니저 창 맨 아래에 초대 칸을 붙여요. PRO가 아니면 무엇인지만 알려 주고 이용권으로 이어 줘요. */
export function managerInvite(box,ctx){
  const at=document.createElement('div');at.className='mkInvite';at.innerHTML='<i hidden></i>';box.append(at);
  if(locked((ctx.current?.()||ctx).bot?.plan,'manager-invite')){
    at.innerHTML=`<div class="between"><div><h3>매니저 함께 보기 ${label('PRO')}</h3><p class="quiet">초대 링크를 받은 매니저가 휴대폰에서 놀이 단추를 누르고 봇 이름으로 채팅을 써요.</p></div><button type="button" class="soft">이용권 보기</button></div>`;
    $('button',at).onclick=()=>{box.close();ctx.navigate('settings','5');};
    return;
  }
  mountPcInvite($('i',at),(route,body)=>api('/api/bot/'+route,body));
}

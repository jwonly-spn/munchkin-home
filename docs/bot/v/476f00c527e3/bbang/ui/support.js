import {has,look,named} from '../look-name.js';
import {$,dialog,esc} from './common.js';
import {openUsage} from './usage.js';
import {ico} from '../icons.js';

// 화면에서 처리하지 못한 오류만 앱 안에 최대 여섯 건. 메시지·URL·입력값은 저장하지 않는다.
const screenErrors=[];
function remember(error,filename,line) {
  const match=/\/((?:bbang|munchkin)\/(?:[a-z-]{1,32}\/)?[a-z0-9-]{1,32}\.js):(\d{1,5}):\d+/.exec(String(error?.stack||'').slice(0,2000));
  const file=filename?.startsWith(location.origin+'/') ? filename.slice(location.origin.length+1).replace(/^bot\/(?:v\/[a-z0-9]{1,40}\/)?/,'') : match?.[1];
  if(!file||!/^(?:bbang|munchkin)\/(?:[a-z-]{1,32}\/)?[a-z0-9-]{1,32}\.js$/.test(file))return;
  const type=['TypeError','SyntaxError','RangeError','ReferenceError'].includes(error?.name)?error.name:'Error';
  screenErrors.push({at:Date.now(),type,file,line:line||Number(match?.[2])});
  if(screenErrors.length>6)screenErrors.shift();
}
window.addEventListener('error',e=>remember(e.error,e.filename,e.lineno));
window.addEventListener('unhandledrejection',e=>remember(e.reason));

const choices=`<div class="muChoices">
  <button id="muFirst">${ico('Radio')}<span>처음 방송 켜기<small>마이크부터 방송 시작까지 차례대로 도와드려요.</small></span>${ico('ChevronRight')}</button>
  <button id="muHow">${ico("Bot")}<span>어떻게 하는지 모르겠어요<small>${look.name} 안에서 사용법을 바로 물어보세요.</small></span>${ico('ChevronRight')}</button>
  <button id="muIssue">${ico('MessageCircle')}<span>${named('가')} 이상해요 (오류 알리기)<small>무슨 일이 있었는지 적으면 운영팀에 바로 전해요.</small></span>${ico('ChevronRight')}</button>
  <button id="muTalk" hidden>${ico('MessageCircle')}<span>디스코드나 카카오톡으로 문의<small>먼치킨 챗봇이나 채널에 메시지로 물어보세요.</small></span>${ico('ChevronRight')}</button>
</div>`;
const editor=`<div class="muEditor" hidden>
  <div class="muFields">
    <label>DJ 닉네임<input id="muName" maxlength="60" autocomplete="off" placeholder="방송 닉네임"></label>
    <label>문제 유형<span class="muSelect"><select id="muType"></select>${ico('ChevronDown')}</span></label>
  </div>
  <label for="muMessage" class="between">어떤 문제가 생겼나요?<small id="muCount">0 / 1,200</small></label>
  <textarea id="muMessage" rows="5" maxlength="1200" placeholder="언제, 무엇을 하다가 어떤 일이 생겼는지 적어 주세요.&#10;예) 밤 9시쯤 방송 중에 마이크를 다시 꽂았더니 음악만 들리고 목소리가 안 나갔어요."></textarea>
  <small>비밀번호, 연락처, 청취자 정보는 적지 마세요.</small>
  <details><summary>함께 보낼 진단 자료 보기</summary><pre tabindex="0"></pre></details>
  <p class="muConsent">보내기를 누르면 닉네임, 본문, 앱·${window.MUNCHKIN_WEB?'휴대폰':'PC'} 상태와 최근 오류 요약이 운영팀에 전달돼요. 채팅, 녹음 파일, 화면 사진은 첨부하지 않아요.</p>
</div>`;

export function openHelp(ctx,screen,report=false) {
  if($('dialog[open]:not(.firstLive)'))return;
  const box=dialog('문제가 있나요?',choices+editor+`
    <div role="status" class="muResult"></div>
    <div class="buttons row" hidden><button class="soft" id="muBack">뒤로</button>
      <button class="primary" id="muSend">${ico('SendHorizontal')}보내기</button></div>`,'muHelp');
  const get=s=>$(s,box), close=get('[aria-label="닫기"]'), back=get('#muBack'), send=get('#muSend');
  const name=get('#muName'), body=get('#muMessage'), type=get('#muType'), result=get('.muResult');
  const host=window.studioWindow;
  let snapshot, sending=false, account;
  const title=t=>{get('h2').textContent=t;box.setAttribute('aria-label',t);};
  const discard=()=>{if(snapshot)void host?.djReport?.({op:'discard'}).catch(()=>{});snapshot=null;};
  const validate=()=>{
    get('#muCount').textContent=body.value.length.toLocaleString('ko-KR')+' / 1,200';
    send.disabled=sending||!snapshot?.ok||!body.value.trim()||!name.value.trim();
  };
  body.oninput=name.oninput=validate;
  box.addEventListener('cancel',e=>{if(sending)e.preventDefault();});
  box.addEventListener('close',discard,{once:true});
  // 방송을 켤 수 있을 때만 보여요(로그인 뒤 · 방송 전). 안내는 방송 준비 화면 위에서 열려요.
  get('#muFirst').hidden=!has.air||!ctx.connected||ctx.state?.broadcast?.state!=='idle'||!!ctx.bot?.remote||!!$('.firstLive[open]');
  get('#muFirst').onclick=()=>{box.close();void ctx.navigate('studio','firstLive');};
  // 봇에는 방송 켜기 안내 대신 자기 처음 안내(munchkin/guide)가 있어요. 방송 중에는 열지 않아요.
  const guide=!has.air&&window.junGuide;
  if(guide){
    const first=get('#muFirst');
    first.hidden=!!ctx.state?.broadcast?.liveId;
    first.querySelector('span').innerHTML='처음 안내 다시 보기<small>스푼 연결과 인사·감사 말을 하나씩 다시 골라요.</small>';
    first.onclick=()=>{box.close();void guide.open();};
  }
  get('#muHow').onclick=()=>{
    box.close();
    openUsage(ctx,()=>openHelp(ctx,ctx.helpScreen||screen,true));
  };
  // 먼치킨 모바일은 디스코드와 카카오톡으로 가는 길이 여기뿐이에요.
  get('#muTalk').hidden=!window.MUNCHKIN_WEB;
  get('#muTalk').onclick=()=>{box.close();void import('../../support-choice.js').then(m=>m.chooseSupport());};
  back.onclick=()=>{
    discard();
    title('문제가 있나요?');
    get('.muChoices').hidden=false;
    get('.muEditor').hidden=get('.buttons').hidden=true;
    body.value=name.value=result.textContent=get('pre').textContent='';
    get('details').open=false;
    get('#muIssue').focus();
  };
  get('#muIssue').onclick=async()=>{
    title('오류 알리기');
    get('.muChoices').hidden=true;
    result.textContent='이 화면의 진단 자료를 준비하고 있어요…';
    const pending=snapshot={};
    account=ctx.state?.bridge?.account?.id;
    try{
      const chat=$('#chatStatus')?.dataset.connected;
      const data=await host.djReport({op:'prepare',screen,botConnected:!!account&&account===ctx.bot.accountId,
        chatConnected:chat==null?null:chat==='true',screenErrors:screenErrors.slice()});
      if(!box.open||snapshot!==pending)return;
      if(!data?.ok)throw Error();
      snapshot=data;
      name.value=data.nickname || ctx.state?.bridge?.account?.nickname || '';
      name.readOnly=!!data.nickname;
      type.innerHTML=data.categories.map(c=>`<option>${esc(c)}</option>`).join('');
      type.value=({account:'계정 연결',bot:'봇·채팅',records:'녹음·기록',import:'녹음·기록',live:'송출·소리',ready:'송출·소리'})[screen]||'기타';
      if(type.selectedIndex<0)type.selectedIndex=0; // 봇은 유형이 달라요(송출이 없어요)
      get('pre').textContent=data.diagnostics;
      get('.muEditor').hidden=get('.buttons').hidden=send.hidden=false;
      result.textContent='';
      validate();
      (name.value?body:name).focus();
    }catch{
      result.textContent=`진단 자료를 준비하지 못했어요. ${look.title}에서 다시 열어 주세요.`;
      get('.buttons').hidden=false;
      send.hidden=true;
      back.focus();
    }
  };
  send.onclick=async()=>{
    if(sending||send.disabled)return;
    if(account!==ctx.state?.bridge?.account?.id){
      result.textContent='계정이 바뀌었어요. 닉네임을 확인하려면 뒤로 가서 다시 열어 주세요.';
      return;
    }
    sending=true;
    for(const el of [name,body,type,close,back,send])el.disabled=true;
    result.textContent='운영팀에 보내고 있어요…';
    try{
      const reply=await host.djReport({op:'send',id:snapshot.id,nickname:name.value,category:type.value,message:body.value});
      if(!reply?.ok){result.textContent=reply?.error||'접수하지 못했어요. 다시 보내 주세요.';return;}
      snapshot=null;
      get('.muEditor').hidden=back.hidden=true;
      title('오류 문의가 접수됐어요');
      result.textContent=`접수 번호 #${reply.id} · 운영팀에 문제 내용과 진단 자료를 보냈어요.`;
      send.textContent='확인';
      send.onclick=()=>box.close();
    }catch{result.textContent='접수를 확인하지 못했어요. 잠시 후 다시 보내 주세요.';}
    finally{
      sending=false;
      for(const el of [name,body,type,close,back,send])el.disabled=false;
      send.focus();
    }
  };
  if(report)get('#muIssue').click();
}

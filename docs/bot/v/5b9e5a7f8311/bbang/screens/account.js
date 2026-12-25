import {look,has} from '../look-name.js';
import {ico} from '../icons.js';
import {$, notify, dialog, errorText} from '../ui/common.js';
import {passDay,passTime} from '../../pass-ui.js';

// 봇은 송출의 로그인 창이 없어요. 봇의 스푼 연결 창으로 이어요(2026-12-23). 방송 중에는 계정이 바뀌지 않게 저절로 시작하지 않아요.
const own=has.air?null:await import('/bot/v/5b9e5a7f8311/munchkin/home/parts.js');
export async function login({name='',live=false}={}) {
  if(own)return void own.spoonDialog({name,live,now:!live});
  try { await window.studioWindow.openLogin(); }
  catch (error) { notify(errorText(error.message)); }
}

export function account({root}) {
  root.className = 'rmFirst';
  // 계정 연결은 방송을 시작하지 않는다. 로그인 창과 테마 선택은 기존 동작을 유지한다.
  const levels = [4,8,16,9,23,36,14,8,22,44,68,40,25,48,76,100,60,28,16,36,54,30,14,20,8,12,22,9,4];
  const wave = '<div class="rmWave">'+levels.map(h=>'<i style="height:'+h+'%"></i>').join('')+'</div>';
  root.innerHTML = `${look.marks.login}
    <section class="rmLogin" aria-labelledby="rmHeading">
      <div class="rmPlayer" aria-hidden="true">
        ${wave}
        <div class="rmDisc">
          <div class="rmLabel"><img src="${look.art.face}" alt=""></div>
          <svg viewBox="0 0 240 240" fill="none" class="rmArm">
            <path d="M219 42v77q0 8-6 14l-33 33" stroke="#17192c" stroke-width="10" stroke-linecap="round"/>
            <path d="M219 42v77q0 8-6 14l-33 33" stroke="#edf0fa" stroke-width="6"/>
            <path d="M217 42v77q0 8-6 14l-33 33" stroke="white" stroke-width="2"/>
            <circle cx="219" cy="42" r="19" fill="#181924"/>
            <circle cx="219" cy="42" r="15" fill="#f3f4ff"/>
            <circle cx="219" cy="42" r="10" fill="#252634"/>
            <circle cx="219" cy="42" r="4" fill="#fff"/>
            <g transform="rotate(45 180 166)">
              <rect x="171" y="148" width="18" height="36" rx="5" fill="#1b1b28"/>
              <path d="M176 154h8m-8 5h8" stroke="#f5f5ff" stroke-width="2" stroke-linecap="round"/>
              <rect x="171" y="173" width="18" height="8" rx="2" fill="currentColor"/>
            </g>
          </svg>
        </div>
        ${wave}
      </div>
      <h1 id="rmHeading">스푼 계정 연결</h1>
      <p>방송에 사용할 스푼 계정으로 로그인해 주세요.</p>
      <button class="primary" id="connect" aria-describedby="rmNotice">스푼 로그인 창 열기
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>
      </button>
      <small id="rmNotice">${ico('CircleCheck')}로그인만으로 방송이 시작되지는 않아요.</small>
    </section>
    <div class="rmThemes"><mumu-theme></mumu-theme></div>`;
  $('#connect').onclick = async e=>{
    const button=e.currentTarget;
    await login();
    if(button.isConnected)button.focus({preventScroll:true});
  };
}

// 내 계정 창(2026-12-19 지원 님 "먼치킨 계정 로그인 정보 / 그 밑에 남은 기간 / 그 밑에 스푼 로그인 정보 / 그 밑에 지금처럼 기록 가져오기 다른 스푼 계정으로 바꾸기. / 이쁘고 세련되고 깔끔하게."
//  시안 기획/무무-계정-주요공지-20261219/시안-내계정.png 그대로 · 단추는 "지금처럼"(부품 모양 그대로). 실명은 쓰지 않는다(닉네임·아이디만).
//  값: 먼치킨 계정 = 본체 account('status').member · 남은 기간 = account('pass')(설정 › 이용권과 같은 답) · 스푼 = 엔진 bridge.account
export const DAY_MS=86400000;
export function passLine(view,now=Date.now()){
  const plan=view?.plan;
  if(!view||view.applies!==true||!plan)return null;
  if(plan.unverified&&!plan.trial)return {sub:'아직 확인하지 못했어요'};
  const left=end=>{const n=Math.ceil((Number(end)-now)/DAY_MS);return n>0?n+'일 남음':'';};
  if(plan.trial)return {tier:'체험 기간',sub:passDay(view.paidFrom)+'까지',end:left(view.paidFrom)};
  if(!plan.plus)return {sub:'기본 기능'};
  const tier=plan.pro?'PRO':'PLUS';
  if(view.temp===true&&view.tempUntil)return {tier,sub:'입금 확인 전 · '+passTime(view.tempUntil)+'까지'};
  // 운영자 지정처럼 끝이 아주 먼 이용권은 날짜를 쓰지 않는다
  if(!view.until||Number(view.until)-now>3*365*DAY_MS)return {tier,sub:'사용 중'};
  return {tier,sub:passDay(view.until)+'까지',end:left(view.until)};
}
export function memberLine(status){
  const m=status?.loggedIn?status.member:null;
  if(!m)return {sub:status?.unavailable?'확인하지 못했어요':'로그인 안 됨'};
  return {name:m.nickname||'',sub:m.kakao?'카카오 로그인':m.loginId?'아이디 '+m.loginId:''};
}
export function profile(ctx) {
  const {bridge,broadcast} = ctx.state;
  // 연결된 때는 '다른 계정으로 바꾸기', 끊긴 때는 '다시 연결하기'. 방송 중에 흐린 까닭을 한 줄로 알려요(방송 중 화면과 같은 말).
  const live = ctx.connected && broadcast.state !== 'idle';
  const row=(id,label)=>`<div class="meRow" id="${id}"><small>${label}</small><div class="meLine"><span class="meSub">확인하는 중이에요</span></div></div>`;
  const box = dialog('내 계정', `<div class="meList">${row('meMunchkin','먼치킨 계정')}${row('mePass','남은 기간')}
    <div class="meRow" id="meSpoon"><small>스푼 계정</small><div class="meLine"><b></b><span class="meSub"></span><span class="meEnd"><i class="meDot"></i></span></div></div></div>
    <div class="row buttons"><button id="another" class="primary">${ico('Enter')}${ctx.connected?'다른 스푼 계정으로 바꾸기':'스푼 다시 연결하기'}</button></div>${live?'<small class="meLive">방송을 마친 뒤 바꿀 수 있어요.</small>':''}`, 'meBox');
  const spoon=$('#meSpoon',box);
  $('b',spoon).textContent=bridge.account?.nickname||'';
  $('.meSub',spoon).textContent=bridge.account?.tag?'고유 번호 @'+bridge.account.tag:'';
  $('.meEnd',spoon).append(ctx.connected?'연결됨':'연결 필요');
  spoon.classList.toggle('meOff',!ctx.connected);
  $('#another',box).disabled = live;
  if(ctx.connected && broadcast.state==='idle'){
    $('.buttons',box).insertAdjacentHTML('afterbegin',`<button class="soft" id="goImport">${ico('Import')}기록 가져오기</button>`);
    $('#goImport',box).onclick=()=>{box.close();void ctx.navigate('import');};
  }
  $('#another',box).onclick = ()=>{box.close();void login({name:bridge.account?.nickname,live});};
  const fill=(id,v)=>{
    const line=$('#'+id+' .meLine',box);
    if(!line)return;
    line.textContent='';
    if(!v){$('#'+id,box).remove();return;}
    const add=(tag,cls,text)=>{if(!text)return;const n=document.createElement(tag);if(cls)n.className=cls;n.textContent=text;line.append(n);};
    add('b','',v.name);add('i','meTier',v.tier);add('span','meSub',v.sub);add('span','meEnd meDays',v.end);
  };
  const host=window.studioWindow;
  void Promise.resolve(host?.account?.('status')).then(s=>fill('meMunchkin',memberLine(s)),()=>fill('meMunchkin',memberLine({unavailable:true})));
  void Promise.resolve(host?.account?.('pass')).then(v=>fill('mePass',passLine(v)),()=>fill('mePass',{sub:'확인하지 못했어요'}));
  return box;
}

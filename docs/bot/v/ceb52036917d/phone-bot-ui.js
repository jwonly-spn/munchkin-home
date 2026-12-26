// 휴대폰 방송 봇: 휴대폰으로 방송해도 이 PC의 봇이 "봇용 부계정"으로 방송에 들어가 같은 기록으로 일한다.
const STATE = {
  off: ['꺼짐', '휴대폰 방송에 봇이 들어가지 않아요.'],
  'no-bot': ['봇 부계정 로그인 필요', '아래 "봇 부계정 로그인"을 눌러 봇으로 쓸 스푼 부계정에 로그인해 주세요.'],
  'no-dj': ['송출 계정 확인 중', 'DJ 본계정(송출 계정) 로그인을 확인하고 있어요. 계속 이 상태면 송출 화면에서 "송출 계정 로그인"을 눌러 주세요.'],
  'pc-live': ['PC로 방송 중', 'PC 프로그램으로 방송할 때는 먼치킨 BOT이 맡아요.'],
  waiting: ['대기 중', '휴대폰으로 방송을 켜면 1분 안에 봇 부계정이 들어가요. 이 PC와 먼치킨이 켜져 있어야 해요.'],
  joining: ['들어가는 중', '방송방에 들어가고 있어요…'],
  live: ['작동 중', '지금 휴대폰 방송에서 봇이 일하고 있어요.'],
  error: ['확인 필요', ''],
  unavailable: ['사용할 수 없음', '먼치킨 프로그램에서만 쓸 수 있어요.'],
};
export async function renderPhoneBot({root, escape, head, toast, isCurrent}) {
  const call = (action) => window.studioWindow?.phoneBot ? window.studioWindow.phoneBot(action) : Promise.resolve({state: 'unavailable', enabled: false});
  let timer = null;
  const paint = async () => {
    clearTimeout(timer);
    if (!isCurrent()) return;
    let s;
    try { s = await call('status'); } catch (e) { root.innerHTML = head('휴대폰 방송 봇') + `<section class="panel error">${escape(e.message)}</section>`; return; }
    if (!isCurrent()) return;
    const [title, desc] = STATE[s.state] || STATE.error;
    root.innerHTML = head('휴대폰 방송 봇', '휴대폰으로 방송해도 이 PC의 봇이 같은 기록(통장·애청지수·룰렛)으로 일해요.') + `
      <section class="panel"><div class="panel-head"><h2>${escape(title)}</h2>
        <button id="pb-toggle"${s.state === 'unavailable' ? ' disabled' : ''}>${s.enabled ? '끄기' : '켜기'}</button></div>
        <p class="muted">${escape(s.error || desc)}</p>
        <div class="stats"><div class="stat"><span>봇 부계정</span><strong style="font-size:15px">${s.bot ? escape(s.bot.nickname) + ' <small>@' + escape(s.bot.tag) + '</small>' : '로그인 안 됨'}</strong></div>
        ${s.bot ? `<div class="stat"><span>DJ 팔로우</span><strong style="font-size:15px">${s.following ? '완료' : '확인 중'}</strong></div>` : ''}
        ${s.liveId ? `<div class="stat"><span>들어가 있는 방송</span><strong style="font-size:15px">${escape(s.liveId)}</strong></div>` : ''}</div>
        <div class="toolbar"><button id="pb-login" class="${s.bot ? '' : 'primary'}">${s.bot ? '봇 부계정 창 열기' : '봇 부계정 로그인'}</button>${s.bot ? '<button id="pb-logout">봇 부계정 로그아웃</button>' : ''}</div></section>
      <section class="panel"><h2>처음 한 번만 준비해요</h2><ol class="muted" style="line-height:1.9;padding-left:20px">
        <li>봇으로 쓸 <b>스푼 부계정</b>을 하나 만들어요. (DJ 본계정과 다른 계정)</li>
        <li>위의 <b>봇 부계정 로그인</b>을 눌러 그 부계정으로 로그인해요.</li>
        <li>프로그램이 부계정으로 <b>DJ 본계정을 팔로우</b>해 둬요. (스푼은 나를 팔로우한 계정만 고정 매니저로 지정할 수 있어요)</li>
        <li>DJ 본계정의 스푼 앱에서 부계정을 <b>고정 매니저</b>로 지정해요.</li>
        <li>이제 <b>이 PC에서 먼치킨을 켜 둔 채</b> 휴대폰으로 방송하면 봇이 들어와요.</li></ol>
        <p class="muted">효과음·음성 읽기 같은 소리는 휴대폰 방송에 들어가지 않아요. PC 프로그램으로 방송할 때는 이 기능 대신 원래 먼치킨 BOT이 일해요.</p></section>`;
    root.querySelector('#pb-toggle').onclick = async (e) => { e.target.disabled = true; try { await call(s.enabled ? 'off' : 'on'); } catch (err) { toast(err.message); } await paint(); };
    root.querySelector('#pb-login').onclick = async () => { try { await call('login'); toast('열린 창에서 봇 부계정으로 로그인해 주세요. 로그인하면 창이 저절로 닫혀요.'); } catch (err) { toast(err.message); } };
    const out = root.querySelector('#pb-logout');
    if (out) { let sure = 0; out.onclick = async () => { if (Date.now() - sure > 5000) { sure = Date.now(); out.textContent = '한 번 더 누르면 로그아웃'; return; } try { await call('logout'); } catch (err) { toast(err.message); } await paint(); }; }
    timer = setTimeout(paint, 5000);
  };
  await paint();
}

// 송출 창 › 방송 준비 아래 "문제 보고 파일 만들기"(2026-10-11 송출 안정성 점검): 진단 기록을 zip 한 파일로 바탕화면에 만든다(본체 desktop/problem-report.cjs).
// 방송 관리 창(먼치킨 봇 프로그램) ⋯ 메뉴의 같은 단추(2026-10-20, 1.0.0 준비 W4): 봇 쪽 진단 기록(엔진·본체 오류·송출 연결)으로 만든다.
// 청취자 닉네임·채팅·로그인 정보는 넣지 않는다. 먼치킨 프로그램 밖(브라우저)에서는 칸·단추를 숨긴다.
const available = Boolean(window.studioWindow?.problemReport);
const done = (r) => r?.ok ? `${r.place || '바탕화면'}에 "${r.name}" 파일을 만들었어요. 이 파일을 디스코드 상담원(먼치킨 챗봇)에게 메시지로 보내 주세요. #오류-제보에 올려도 돼요.` : '파일을 만들지 못했어요. 다시 눌러 주세요.';
const failed = (error) => `파일을 만들지 못했어요: ${String(error?.message || error).replace(/^Error invoking remote method '[^']+': (?:Error: )?/, '')}`;

// 송출 창: 칸 + 상태 글
const panel = document.getElementById('reportPanel');
const button = document.getElementById('reportMake');
const status = document.getElementById('reportStatus');
if (panel && button && status) {
  if (!available) panel.hidden = true;
  else {
    panel.hidden = false;
    button.addEventListener('click', async () => {
      button.disabled = true; status.textContent = '문제 보고 파일을 만드는 중이에요…';
      try { status.textContent = done(await window.studioWindow.problemReport()); } catch (error) { status.textContent = failed(error); }
      finally { button.disabled = false; }
    });
  }
}

// 방송 관리 창: ⋯ 메뉴의 단추 하나 + 알림
const menuButton = document.getElementById('problem-report');
const notify = (message) => {
  if (typeof window.junApp?.toast === 'function') return window.junApp.toast(message);
  const toast = document.querySelector('#toast');
  if (toast) { toast.textContent = message; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 6000); }
};
if (menuButton) {
  menuButton.hidden = !available;
  if (available) menuButton.addEventListener('click', async () => {
    menuButton.disabled = true; notify('문제 보고 파일을 만드는 중이에요…');
    try { notify(done(await window.studioWindow.problemReport())); } catch (error) { notify(failed(error)); }
    finally { menuButton.disabled = false; }
  });
}

// 상담원에게 문의(2026-10-26): 방송 관리 머리줄 "문의하기"·송출 문제 보고 칸의 단추. 본체가 상담원 챗봇의 디스코드 프로필을 연다(주소는 본체에 고정).
const askSupport = typeof window.studioWindow?.openSupport === 'function';
for (const ask of document.querySelectorAll('[data-support-open]')) {
  ask.hidden = !askSupport;
  if (askSupport) ask.addEventListener('click', async () => {
    try { await window.studioWindow.openSupport(); notify('디스코드에서 먼치킨 챗봇 프로필이 열려요. "메시지 보내기"를 눌러 편하게 물어봐 주세요.'); }
    catch { notify('디스코드를 열지 못했어요. 먼치킨 디스코드에서 "먼치킨 챗봇"에게 메시지를 보내 주세요.'); }
  });
}

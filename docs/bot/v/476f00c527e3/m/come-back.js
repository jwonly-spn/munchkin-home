// 뒤로 가기로 되살아난 화면(2026-12-24). 브라우저는 떠난 화면을 그대로 두었다가 다시 보여 줘요. 그 사이 로그아웃했거나 다른 계정이면 앞 사람 것이 보여요.
//  떠날 때 가려 두고, 돌아왔을 때 같은 로그인이고 처음 화면을 다시 지나오지 않았을 때만 다시 보여요. 아니면 새로 열어요.
//  (처음 화면은 들어올 때마다 이 탭에 시각을 적어요 — gate.js mk_bot_enter_at. 스푼 계정을 바꿔도 거기를 지나와요.)
export function guardBack({win = window, web = win.MUNCHKIN_WEB} = {}) {
  const root = win.document.documentElement;
  const mark = () => { let at = '', gate = ''; try { at = win.sessionStorage.getItem('mk_bot_enter_at') || ''; gate = win.sessionStorage.getItem('mk_bot_gate') || ''; } catch { return null; } return JSON.stringify([web?.token?.() || '', at, gate]); };
  const mine = mark();
  win.addEventListener('pagehide', () => { root.style.visibility = 'hidden'; });
  win.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    if (mine !== null && mark() === mine) root.style.visibility = ''; else win.location.reload();
  });
}
if (globalThis.window?.MUNCHKIN_WEB && globalThis.document?.documentElement) guardBack();

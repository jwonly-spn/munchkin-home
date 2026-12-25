// 먼치킨 계정 로그인 마감 띠(2026-11-07 — 보고서 6번 "12/31 로그인 필수 준비").
//  12월 1일(한국 시각)부터 먼치킨 계정에 로그인하지 않은 기존 사용자 PC 에 작은 띠 한 줄:
//   "12월 31일까지 먼치킨 계정에 로그인해 주세요 · D-n · [지금 로그인] [×]"
//  ×(오늘은 닫기)를 누르면 그날(한국 날짜)은 다시 보이지 않는다(이 창에만 기억 — 저장이 안 되면 다음 새로 그릴 때까지만).
//  12월 31일이 지났는데 로그인하지 않은 채 켜져 있으면 "이제 로그인이 꼭 필요해요"로 바뀐다(다음에 켤 때는 로그인해야 켜진다).
//  [지금 로그인]: 본체가 로그인 창을 띄운다(다시 로그인 — 닫아도 프로그램은 그대로). DJ 가 누를 때만 뜬다(방송 중에 저절로 띄우지 않는다).
// 띠를 정하는 값은 본체 studio:account 'status' 의 deadline(account.cjs deadlineInfo — 로그인하지 않은 PC 에만 있다).
// 방송 관리 창(manager.html)은 머리줄 바로 아래, 그 밖의 창(송출 창)은 화면 아래쪽에 떠 있는 띠. 본체가 없는 화면(브라우저 미리 보기)에서는 아무것도 하지 않는다.
// 띠의 글은 모두 글자(textContent)로만 넣는다. 1분마다 다시 그린다(서버에 묻지 않는다 — 본체가 아는 상태만).
export const CLOSED_KEY = 'jun.accountBand.closed';
const REFRESH_MS = 60000;
export const kstDay = (ms) => new Date(ms + 9 * 3600000).toISOString().slice(0, 10);

// 본체 상태 → 띠 하나(없으면 null): {kind:'soon'|'passed', title, body, chip}
export function bandModel(s, {now = Date.now(), closedDay = null} = {}) {
  if (!s || typeof s !== 'object' || s.loggedIn === true || s.unavailable === true) return null;
  const d = s.deadline;
  if (!d || typeof d !== 'object' || d.notice !== true) return null;
  if (closedDay && closedDay === kstDay(now)) return null;
  const name = d.program === 'studio' ? 'MUMU Studio' : '먼치킨';
  if (d.passed === true) return {kind: 'passed', title: '이제 먼치킨 계정 로그인이 꼭 필요해요', body: `다음에 ${name}${d.program === 'studio' ? '를' : '을'} 켤 때는 로그인해야 켜져요.`, chip: ''};
  if (!Number.isSafeInteger(d.daysLeft) || d.daysLeft < 0) return null;
  return {kind: 'soon', title: '12월 31일까지 먼치킨 계정에 로그인해 주세요', body: `1월 1일부터는 로그인해야 ${name}${d.program === 'studio' ? '가' : '이'} 켜져요.`, chip: d.daysLeft === 0 ? 'D-day' : `D-${d.daysLeft}`};
}

const CSS = `.jun-account-band{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:0;padding:7px 14px 7px 20px;border-bottom:1px solid var(--line,#dedee3);border-left:4px solid #d39b16;background:var(--surface,#fff);color:var(--ink,#1d1d1f);font-size:13px;line-height:1.45}
.jun-account-band[data-kind=passed]{border-left-color:#d0365c}
.jun-account-band strong{font-size:13.5px}
.jun-account-band .jab-chip{padding:2px 8px;border-radius:999px;background:#fbe3a6;color:#7a4c00;font-size:12px;font-weight:800;white-space:nowrap;font-variant-numeric:tabular-nums}
.jun-account-band .jab-body{color:var(--muted,#636368);flex:1 1 200px;min-width:0}
.jun-account-band button{min-height:30px;padding:3px 12px;border:1px solid var(--accent,#0066cc);border-radius:8px;background:transparent;color:var(--accent,#0066cc);font:inherit;font-weight:700;cursor:pointer;white-space:nowrap}
.jun-account-band button.jab-close{border-color:transparent;color:var(--muted,#636368);padding:3px 8px;font-size:15px;line-height:1}
.jun-account-band button:disabled{opacity:.5;cursor:default}
body[data-theme=on] .jun-account-band .jab-chip{background:#4a3a14;color:#ffd27a}
.jun-account-band.floating{position:fixed;left:16px;bottom:16px;z-index:90;max-width:min(620px,calc(100vw - 32px));border:1px solid var(--line,#dedee3);border-left:4px solid #d39b16;border-radius:12px;box-shadow:0 10px 28px #10172a33}
.jun-account-band.floating[data-kind=passed]{border-left-color:#d0365c}`;

// 그날 닫았는지(이 창의 저장소 — 안 되면 이 창이 켜져 있는 동안만 기억)
function memory(win) {
  let kept = null;
  return {
    get() { try { const v = win?.localStorage?.getItem(CLOSED_KEY); if (typeof v === 'string') return v; } catch {} return kept; },
    set(v) { kept = v; try { win?.localStorage?.setItem(CLOSED_KEY, v); } catch {} }
  };
}

// 화면 쪽: 본체 길이 있으면(studioWindow.account) 띠를 그리고 1분마다 다시 그린다. 시험은 이 함수에 가짜 문서·본체·시계를 넘긴다.
export function mountAccountBand({doc = globalThis.document, win = globalThis.window, now = () => Date.now(), setTimer = (fn, ms) => setInterval(fn, ms)} = {}) {
  const account = win?.studioWindow?.account;
  if (!doc?.body || typeof account !== 'function') return null;
  const closed = memory(win);
  let band = null, shown = '', busy = false, last = null;
  const toast = (text) => { if (typeof win.junApp?.toast === 'function') win.junApp.toast(text); };
  function place(el) {
    const head = doc.querySelector?.('.workspace > header');
    if (head) { head.after(el); return; }
    el.classList?.add('floating');
    // 송출 창: 사용 승인 띠(access-mode-ui.js)가 아래에 떠 있으면 그 위에
    const other = doc.querySelector?.('.jun-access-band.floating');
    if (other && el.style) el.style.bottom = `${Math.round((other.getBoundingClientRect?.().height || 60) + 28)}px`;
    doc.body.append(el);
  }
  function ensureCss() {
    if (doc.getElementById?.('jun-account-band-css')) return;
    const style = doc.createElement('style'); style.id = 'jun-account-band-css'; style.textContent = CSS; (doc.head || doc.body).append(style);
  }
  function paint(s) {
    last = s;
    const model = bandModel(s, {now: now(), closedDay: closed.get()});
    const key = model ? JSON.stringify(model) : '';
    if (key === shown) return model;
    shown = key;
    band?.remove(); band = null;
    if (!model) return null;
    ensureCss();
    band = doc.createElement('div'); band.className = 'jun-account-band'; band.dataset.kind = model.kind; band.setAttribute('role', 'status');
    const title = doc.createElement('strong'); title.textContent = model.title; band.append(title);
    if (model.chip) { const chip = doc.createElement('span'); chip.className = 'jab-chip'; chip.textContent = model.chip; band.append(chip); }
    const body = doc.createElement('span'); body.className = 'jab-body'; body.textContent = model.body; band.append(body);
    const login = doc.createElement('button'); login.type = 'button'; login.className = 'jab-login'; login.textContent = '지금 로그인';
    login.onclick = async () => {
      if (busy) return; busy = true; login.disabled = true;
      try { const next = await account('login'); paint(next); if (next?.loggedIn === true) toast('먼치킨 계정으로 로그인했어요.'); }
      catch { toast('로그인 창을 열지 못했어요. 잠시 뒤 다시 눌러 주세요.'); }
      finally { busy = false; login.disabled = false; }
    };
    const close = doc.createElement('button'); close.type = 'button'; close.className = 'jab-close'; close.textContent = '×';
    close.title = '오늘은 닫기'; close.setAttribute('aria-label', '오늘은 닫기');
    close.onclick = () => { closed.set(kstDay(now())); paint(last); };
    band.append(login, close);
    place(band);
    return model;
  }
  const refresh = async () => { try { return paint(await account('status')); } catch { return null; } };
  const timer = setTimer(() => { void refresh(); }, REFRESH_MS);
  return {refresh, paint, stop: () => clearInterval(timer), get band() { return band; }};
}

if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  const started = mountAccountBand();
  if (started) void started.refresh();
}

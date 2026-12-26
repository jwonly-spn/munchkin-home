// 사용 승인 띠(2026-10-20, 1.0.0 준비 W4 — 결정 12).
//  · 기록만 보기(사용 승인 유예 30일이 끝났거나 승인이 취소된 PC 가 승인 창에서 고른 것): "사용 승인이 없어 기록 보기만 돼요" + 다시 확인·디스코드.
//    봇 켜기·스푼 연결은 본체가 막고(bot-side.cjs), 방송에 붙기·PC 방송 시작은 엔진의 사용 승인 확인이 막는다. 여기서는 알리고 "봇 다시 켜기"를 흐리게만 한다.
//  · 먼치킨 운영자의 판 안내(승인 서버가 이 판에만 돌려준 글 — 문제 있는 판·업데이트 부탁): 그 글 그대로. updateRequired 면 업데이트 한 줄을 더한다.
//  · 유예 중(승인 서버에 오래 닿지 못함) 남은 날이 7일 이하면 미리 알린다.
// 방송 관리 창(manager.html)은 머리줄 바로 아래, 그 밖의 창(송출 창)은 화면 아래쪽에 떠 있는 띠. 본체가 없는 화면(브라우저 미리 보기)에서는 아무것도 하지 않는다.
// 띠의 글은 본체가 아는 마지막 확인 결과(studio:access 'status' — 서버에 묻지 않는다)로 1분마다 다시 그린다. "다시 확인"만 서버에 묻는다.
// 띠에 넣는 글은 모두 글자(textContent)로만 넣는다.
export const VIEW_TITLE = '사용 승인이 없어 기록 보기만 돼요';
export const VIEW_TEXT = '봇 켜기·스푼 연결·방송 시작은 막혀 있어요. 기록·설정 보기와 백업 내보내기는 그대로 돼요.';
export const GRACE_WARN_DAYS = 7;
export const NOTICE_TITLE = '먼치킨 운영자 안내';
export const UPDATE_LINE = '이 판은 업데이트가 필요해요. 새 버전이 오면 방송이 끝난 뒤 꼭 설치해 주세요.';
const REFRESH_MS = 60000;

// 본체가 준 상태(studio:access) → 띠 하나(없으면 null). {kind, title, body, actions:['check'|'discord']}
// 차례: 기록만 보기(판 안내가 있으면 함께) → 판 안내 → 유예 알림.
export function bandModel(s) {
  if (!s || typeof s !== 'object') return null;
  const reason = typeof s.message === 'string' ? s.message.trim().slice(0, 400) : '';
  const notice = typeof s.notice === 'string' ? s.notice.trim().slice(0, 300) : '';
  const noticeText = notice ? notice + (s.updateRequired === true ? '\n' + UPDATE_LINE : '') : '';
  if (s.mode === 'view') return {kind: 'view', title: VIEW_TITLE, body: [reason, VIEW_TEXT, noticeText].filter(Boolean).join('\n'), actions: ['check', 'discord']};
  if (noticeText) return {kind: 'notice', title: NOTICE_TITLE, body: noticeText, actions: ['discord']};
  if (s.grace === true && Number.isSafeInteger(s.graceDays) && s.graceDays <= GRACE_WARN_DAYS)
    return {kind: 'grace', title: '승인 서버에 오래 연결하지 못하고 있어요', body: `${s.graceDays}일 안에 인터넷에 연결된 채로 승인을 확인해 주세요. 그 뒤에는 기록만 볼 수 있어요.`, actions: ['check', 'discord']};
  return null;
}

const CSS = `.jun-access-band{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin:0;padding:10px 20px;border-bottom:1px solid #f1c9a5;background:#fff6ec;color:#5b3a12;font-size:13px;line-height:1.5}
.jun-access-band[data-kind=view]{border-color:#f0b3b3;background:#fff1f1;color:#6b1f1f}.jun-access-band[data-kind=notice]{border-color:#bcc8f5;background:#f2f5ff;color:#1f2b5c}
.jun-access-band>div{flex:1 1 320px;min-width:0}.jun-access-band strong{display:block;font-size:14px}.jun-access-band span{display:block;white-space:pre-line}
.jun-access-band button{min-height:32px;padding:4px 12px;border:1px solid currentColor;border-radius:8px;background:transparent;color:inherit;font:inherit;font-weight:700;cursor:pointer}
.jun-access-band button:disabled{opacity:.5;cursor:default}
.jun-access-band.floating{position:fixed;left:16px;bottom:16px;z-index:90;max-width:min(560px,calc(100vw - 32px));border:1px solid;border-radius:12px;box-shadow:0 10px 28px #10172a33}
body[data-access-mode=view] :is(#toggle-run,#bot-pause){opacity:.45;pointer-events:none}`;

// 화면 쪽: 본체 길이 있으면(studioWindow.access) 띠를 그리고 1분마다 다시 그린다. 시험은 이 함수에 가짜 문서·본체를 넘긴다.
export function mountAccessBand({doc = globalThis.document, win = globalThis.window, setTimer = (fn, ms) => setInterval(fn, ms)} = {}) {
  const access = win?.studioWindow?.access;
  if (!doc?.body || typeof access !== 'function') return null;
  let band = null, busy = false, shown = '';
  const toast = (text) => { if (typeof win.junApp?.toast === 'function') win.junApp.toast(text); };
  function place(el) {
    const head = doc.querySelector?.('.workspace > header');
    if (head) head.after(el); else { el.classList?.add('floating'); doc.body.append(el); }
  }
  function ensureCss() {
    if (doc.getElementById?.('jun-access-band-css')) return;
    const style = doc.createElement('style'); style.id = 'jun-access-band-css'; style.textContent = CSS; (doc.head || doc.body).append(style);
  }
  function paint(s) {
    const model = bandModel(s);
    if (s?.mode === 'view') doc.body.dataset.accessMode = 'view'; else delete doc.body.dataset.accessMode;
    const key = model ? JSON.stringify(model) : '';
    if (key === shown) return model;
    shown = key;
    band?.remove(); band = null;
    if (!model) return null;
    ensureCss();
    band = doc.createElement('div'); band.className = 'jun-access-band'; band.dataset.kind = model.kind; band.setAttribute('role', model.kind === 'view' ? 'alert' : 'status');
    const words = doc.createElement('div'), title = doc.createElement('strong'), body = doc.createElement('span');
    title.textContent = model.title; body.textContent = model.body; words.append(title, body); band.append(words);
    if (model.actions.includes('check')) {
      const again = doc.createElement('button'); again.type = 'button'; again.textContent = '다시 확인';
      again.onclick = async () => {
        if (busy) return; busy = true; again.disabled = true;
        try { const next = await access('check'); paint(next); toast(next?.mode === 'full' && s?.mode === 'view' ? '사용 승인을 확인했어요. 봇을 다시 켤 수 있어요.' : next?.state === 'approved' ? '사용 승인을 확인했어요.' : '아직 승인을 확인하지 못했어요.'); }
        catch { toast('승인을 확인하지 못했어요. 잠시 뒤 다시 눌러 주세요.'); }
        finally { busy = false; again.disabled = false; }
      };
      band.append(again);
    }
    if (model.actions.includes('discord') && typeof win.studioWindow?.openDiscord === 'function') {
      const discord = doc.createElement('button'); discord.type = 'button'; discord.textContent = '디스코드';
      discord.onclick = () => { void Promise.resolve(win.studioWindow.openDiscord()).catch(() => toast('디스코드를 열지 못했어요.')); };
      band.append(discord);
    }
    place(band);
    return model;
  }
  const refresh = async () => { try { return paint(await access('status')); } catch { return null; } };
  const timer = setTimer(() => { void refresh(); }, REFRESH_MS);
  return {refresh, paint, stop: () => clearInterval(timer), get band() { return band; }};
}

if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  const started = mountAccessBand();
  if (started) void started.refresh();
}

// 2026-12-05 사용자 "송출 창 하나로" / 송출 한 창(설계 5.10): 송출 창 안 먼치킨 화면 자리를 덮는 안내 판(munchkin-cover.html).
//  송출 본체(desktop/munchkin-embed.cjs)가 먼치킨 화면이 없을 때(처음·꺼짐·불러오기 실패) 그 뷰에 ?phase=<상태> 로 띄운다.
//  글은 munchkin-embed.cjs 의 COVER_TEXT 와 같아야 한다(tests/split/munchkin-embed.test.mjs 가 견준다). 바깥 자원 없음.
//  단추: [먼치킨 켜기](꺼짐일 때만 — studioWindow.embedStartBot) · [다시 열기](멈춤 덮개 — studioWindow.embedRetry, 2026-12-06 다음 판 고침 4) ·
//  [시청 화면으로](studioWindow.embedClose). 본체 다리가 없으면 단추를 숨긴다.
export const COVER = Object.freeze({
  off: Object.freeze({title: '먼치킨이 꺼져 있어요', body: '먼치킨을 켜면 여기에 저절로 열려요.', button: Object.freeze({label: '먼치킨 켜기', action: 'start-bot'})}),
  restarting: Object.freeze({title: '먼치킨이 다시 켜지는 중이에요', body: '켜지면 보던 화면으로 저절로 돌아와요.'}),
  updating: Object.freeze({title: '먼치킨을 업데이트하고 있어요', body: '업데이트가 끝나면 저절로 다시 열려요.'}),
  busy: Object.freeze({title: '먼치킨이 처리하고 있어요', body: '잠시 뒤 결과를 확인해 주세요.'}),
  crashed: Object.freeze({title: '먼치킨 화면을 다시 열지 못했어요', body: '화면이 잇달아 멈췄어요. 다시 열어 보거나 시청 화면으로 돌아가 주세요.', button: Object.freeze({label: '다시 열기', action: 'retry'})})
});
// 단추 동작(COVER 의 button.action) → 본체 다리 이름 · 누른 뒤 글 · 안 될 때 글
const ACTIONS = Object.freeze({
  'start-bot': Object.freeze({call: 'embedStartBot', busy: '먼치킨을 켜고 있어요. 켜지면 여기에 저절로 열려요.', failed: '먼치킨을 켜지 못했어요. 먼치킨을 직접 켜 주세요.'}),
  retry: Object.freeze({call: 'embedRetry', busy: '먼치킨 화면을 다시 열고 있어요.', failed: '먼치킨 화면을 다시 열지 못했어요. 시청 화면으로 돌아가 주세요.'})
});

// 주소의 phase → 보여 줄 글(모르는 값이면 꺼짐)
export function coverFor(search = '') {
  let phase = null;
  try { phase = new URLSearchParams(search).get('phase'); } catch {}
  const key = phase && Object.hasOwn(COVER, phase) ? phase : 'off';
  return {phase: key, ...COVER[key]};
}

// 본체 오류 글에서 Electron 이 덧붙이는 앞부분을 뺀다
const plainError = (error, fallback) => String(error?.message || '').replace(/^Error invoking remote method '[^']+': (?:Error: )?/, '') || fallback;

export function render(doc, sw, search) {
  const c = coverFor(search);
  const $ = (id) => doc.getElementById(id);
  $('cover-title').textContent = c.title;
  $('cover-body').textContent = c.body;
  const start = $('cover-start'), back = $('cover-back'), status = $('cover-status');
  const act = c.button ? ACTIONS[c.button.action] || null : null;
  const canStart = Boolean(act) && typeof sw?.[act.call] === 'function';
  start.hidden = !canStart;
  if (canStart) start.textContent = c.button.label;
  back.hidden = typeof sw?.embedClose !== 'function';
  start.addEventListener('click', async () => {
    if (!canStart) return;
    start.disabled = true;
    status.textContent = act.busy;
    try { await sw[act.call](); }
    catch (error) { status.textContent = plainError(error, act.failed); start.disabled = false; }
  });
  back.addEventListener('click', () => { void Promise.resolve(sw?.embedClose?.()).catch(() => {}); });
  (canStart ? start : back.hidden ? null : back)?.focus?.();
  return c;
}

if (typeof document !== 'undefined') render(document, window.studioWindow, location.search);

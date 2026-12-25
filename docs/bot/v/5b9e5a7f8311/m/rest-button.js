// 쉬는 줄의 단추(기능표 방송-41): 봇이 꺼져 있으면 [봇 켜기], 방송에 못 들어가고 있으면 [지금 다시].
//  엔진 길은 PC 봇과 같은 POST /api/live-bot {wake} · {recheck}. 이용권 · 매니저 지정처럼 다시 눌러도 안 풀리는 까닭에는 단추를 두지 않아요.
const STUCK = /이용권|아직 기록이 없/;
export function restAsk(bot) {
  const t = bot?.trouble;
  if (!t || bot.accountId == null) return null;
  if (t.kind === 'off') return ['wake', '봇 켜기', '켜고 있어요'];
  return t.kind === 'start' && !t.fix && !STUCK.test(t.text || '') ? ['recheck', '지금 다시', '다시 해 보고 있어요'] : null;
}
let busy = '';
export function restButton(bot) {
  const a = restAsk(bot);
  return a ? `<button class="btn out" data-rest="${a[0]}" data-id="${Number(bot.accountId)}"${busy === a[0] ? ' disabled' : ''}>${busy === a[0] ? a[2] : a[1]}</button>` : '';
}
export async function restSend(kind, id, fetchFn = globalThis.fetch) {
  const r = await fetchFn('/api/live-bot', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({accountId: id, [kind]: true})});
  if (r.ok) return '';
  const d = await r.json().catch(() => ({}));
  return d.error || '지금은 안 돼요. 잠시 뒤 다시 해 주세요.';
}
if (typeof document !== 'undefined') document.addEventListener('click', async (e) => {
  const b = e.target.closest?.('[data-rest]');
  if (!b || busy) return;
  const line = b.parentElement;
  busy = b.dataset.rest; b.disabled = true; b.textContent = busy === 'wake' ? '켜고 있어요' : '다시 해 보고 있어요';
  let say = '';
  try { say = await restSend(busy, Number(b.dataset.id)); } catch { say = '인터넷 연결을 확인하고 다시 눌러 주세요.'; }
  busy = '';
  // 되면 다음에 상태를 읽을 때 줄이 저절로 사라져요
  if (!say || !line?.isConnected) return;
  const p = line.querySelector('[data-rest-say]') || line.appendChild(Object.assign(document.createElement('small'), {role: 'alert'}));
  p.dataset.restSay = ''; p.textContent = say;
  if (b.isConnected) { b.disabled = false; b.textContent = b.dataset.rest === 'wake' ? '봇 켜기' : '지금 다시'; }
});

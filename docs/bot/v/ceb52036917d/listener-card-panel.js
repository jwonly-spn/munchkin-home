// 청취자 정보 칸(A5-5, 2026-11-17): 채팅에서 이름을 누르면 채팅 기록 위에 열리고, 닫으면 그 자리를 채팅 기록에 돌려준다.
// 새 서버 요청은 없다 — 채팅의 이름 누르기가 이미 받아 오는 프로필(live-dashboard-ui.js)을 그린다.
const num = (v) => (Number.isFinite(Number(v)) && v !== null && v !== '' && v !== undefined ? Number(v) : null);
const spoon = (v) => `${num(v).toLocaleString('ko-KR')}스푼`;

// 값이 없는 항목은 빼고 돌려준다(없는 값을 0 이나 "확인 안 됨"으로 채우지 않는다).
export function cardFields(listener) {
  const l = listener && typeof listener === 'object' ? listener : {}, rows = [];
  if (l.tag) rows.push({label: '고유닉', value: `@${String(l.tag).replace(/^@/, '')}`});
  if (num(l.level) !== null) rows.push({label: '애청지수', value: `Lv.${num(l.level)}`});
  if (num(l.spoons) !== null) rows.push({label: '이번 방송 후원', value: spoon(l.spoons)});
  if (num(l.cumulative) !== null) rows.push({label: '내 방송 누적 후원', value: spoon(l.cumulative)});
  if (num(l.bank) !== null) rows.push({label: '통장', value: spoon(l.bank)});
  return rows;
}

let current = null;
export const openListenerCard = (listener) => current?.open(listener);
export const closeListenerCard = () => current?.close();

export function setupListenerCard({host}) {
  const doc = globalThis.document;
  const node = (tag, className, text) => { const e = doc.createElement(tag); if (className) e.className = className; if (text !== undefined) e.textContent = text; return e; };
  const el = node('section', 'lc-card');
  el.hidden = true; el.setAttribute('aria-label', '청취자 정보'); el.setAttribute('role', 'group');
  const head = node('div', 'lc-head'), avatar = node('span', 'lc-avatar'), who = node('div', 'lc-who'), name = node('strong', 'lc-name'), sub = node('small', 'lc-sub');
  const close = node('button', 'lc-close secondary small', '닫기'); close.type = 'button'; close.dataset.cardClose = '1'; close.setAttribute('aria-label', '청취자 정보 닫기');
  avatar.setAttribute('aria-hidden', 'true'); who.append(name, sub); head.append(avatar, who, close);
  const badges = node('div', 'lc-badges'), exp = node('div', 'lc-exp'), rows = node('dl', 'lc-rows'), actions = node('div', 'lc-actions'), note = node('p', 'lc-note hint');
  note.hidden = true; note.setAttribute('role', 'status');
  el.append(head, badges, rows, exp, actions, note);
  let busy = false;
  const lock = () => { for (const b of actions.children) if (!b.dataset.cardDetail) b.disabled = busy; };
  host.append(el);
  const api = {
    el,
    open(listener) {
      const l = listener && typeof listener === 'object' ? listener : {};
      avatar.replaceChildren(); avatar.textContent = '';
      if (l.avatarNode) avatar.append(l.avatarNode); else avatar.textContent = String(l.nickname || '♪').slice(0, 1);
      badges.replaceChildren(); if (l.badgeNode) badges.append(l.badgeNode); badges.hidden = !l.badgeNode;
      const x = l.exp && num(l.exp.nextExp) ? l.exp : null;
      exp.replaceChildren(); exp.hidden = !x;
      if (x) { const bar = node('progress'); bar.max = Number(x.nextExp); bar.value = Number(x.exp) || 0; bar.setAttribute('aria-label', '애청지수 경험치'); const t = node('small', '', `${num(l.level) !== null ? `Lv.${num(l.level)} · ` : ''}${Number(x.exp || 0).toLocaleString('ko-KR')} / ${Number(x.nextExp).toLocaleString('ko-KR')} EXP${num(x.percent) !== null ? ` (${Number(x.percent).toFixed(1)}%)` : ''}`); exp.append(bar, t); }
      name.textContent = String(l.nickname || '이름 없음');
      const subText = [l.role, l.tag ? `@${String(l.tag).replace(/^@/, '')}` : ''].filter(Boolean).join(' ');
      sub.textContent = subText; sub.hidden = !subText;
      rows.replaceChildren();
      // 고유닉은 이름 아래에, 애청지수는 EXP 줄에 있으니 표에서 뺀다(없으면 표에 둔다)
      const shown = cardFields(l).filter((r) => r.label !== '고유닉' && !(x && r.label === '애청지수'));
      for (const r of shown) { const dt = node('dt', '', r.label), dd = node('dd', '', r.value); rows.append(dt, dd); }
      rows.hidden = !shown.length;
      actions.replaceChildren();
      for (const a of Array.isArray(l.actions) ? l.actions : []) {
        const b = node('button', `${a.danger ? 'danger' : 'secondary'} small`, a.label); b.type = 'button'; b.dataset.cardAct = '1'; if (a.detail) b.dataset.cardDetail = '1';
        b.addEventListener('click', () => { try { void a.run?.(); } catch {} });
        actions.append(b);
      }
      actions.hidden = !actions.children.length; lock();
      note.hidden = !l.note; note.textContent = l.note ? String(l.note) : '';
      el.hidden = false;
    },
    // 불러오는 동안·실패했을 때 한 줄(칸은 열어 둔다)
    say(text) { note.textContent = String(text || ''); note.hidden = !text; },
    // 조치 중에는 조치 단추를 잠근다(옛 창과 같은 규칙 — 자세히는 그대로)
    setBusy(v) { busy = Boolean(v); lock(); },
    close() { el.hidden = true; },
  };
  close.addEventListener('click', () => api.close());
  current = api;
  return api;
}

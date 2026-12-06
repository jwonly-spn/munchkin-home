// 송출 화이트 갤러리 — 왼쪽(세로 탭 줄 · 여덟 판)에서 쓰는 조각(2026-11-20 과제 4). 송출 프로그램(body[data-program=studio])에서만 쓴다.
//  · 탭 딱지: 소리 탭 "!"(윗줄 꼬리와 같은 view — studio-lcd.js tailModel 결과만 본다) · 봇 탭 점(켜짐)/빈 고리(꺼짐 — 탭 이름도 "봇 꺼짐")
//  · 준비 판: "준비 n/5" + 가는 막대 + 다섯 줄(app.js 가 만드는 확인 목록 그대로 — 새 기준 없음) · "더 정하기" 접는 칸(지금 값 한 줄)
// 요소는 옮기기만 한다(id · 처리기 그대로). 새 요청 · 새 저장 열쇠 없음.

// ── 탭 딱지 ──
// 소리 일인가: 꼬리(tailModel)가 소리 끊김(audio · input · 이어서 송출) · 소리 없음(quiet)을 말할 때. 인터넷 · 계정 · PC 바쁨은 소리 탭의 일이 아니다.
export const SOUND_TAIL_KINDS = Object.freeze(['audio', 'input', 'quiet']);
export const SOUND_TAIL_TEXT = '소리 끊김';
// tail = tailModel(view, protect) 결과 → {text:'!', say} | null
export function soundTabMark(tail) {
  if (!tail) return null;
  return SOUND_TAIL_KINDS.includes(tail.kind) || tail.text === SOUND_TAIL_TEXT ? {text: '!', say: String(tail.text || SOUND_TAIL_TEXT)} : null;
}
// 봇 칸 상태(studio-bot-panel.js panelView 의 state) → 탭 딱지. name = 탭 이름(보이는 글 · 읽는 이름), say = 읽는 이름 뒤에 붙는 말.
export const BOT_TAB_OFF = '봇 꺼짐';
export function botTabMark(state) {
  if (state === 'linked') return {mark: 'on', name: '봇', say: '켜짐'};
  if (state === 'off') return {mark: 'off', name: BOT_TAB_OFF, say: ''};
  if (['old', 'mismatch', 'outdated'].includes(state)) return {mark: 'off', name: '봇', say: '연결 안 됨'};
  return {mark: '', name: '봇', say: ''};
}

// ── 준비 판 ──
export const PREP_KEYS = Object.freeze(['account', 'audio', 'topic', 'title', 'access']);
// 빠진 줄의 짧은 말: 확인 목록의 긴 글("라이브 토픽을 골라 주세요")의 끝 두 낱말("골라 주세요") — 글을 새로 짓지 않는다
export const prepTodo = (next) => String(next || '').trim().split(/\s+/).slice(-2).join(' ');
// checks = app.js 의 확인 목록([{ok,label,next,…}] — 계정 연결 · 오디오 장치 · 라이브 토픽 · 방송 제목 · 공개 범위·목표), values = 끝난 줄에 보일 지금 값(key → 글)
export function prepRows(checks, values = {}) {
  return (Array.isArray(checks) ? checks : []).map((c, i) => {
    const key = PREP_KEYS[i] || 'row' + i, ok = Boolean(c?.ok);
    return {key, label: String(c?.label || ''), ok, value: ok ? String(values[key] ?? '').trim() : prepTodo(c?.next)};
  });
}
export function prepHead(rows) {
  const total = rows.length, done = rows.filter((r) => r.ok).length;
  return {total, done, text: total && done === total ? '준비 끝' : `준비 ${done}/${total}`, percent: total ? Math.round(done / total * 100) : 0};
}
const CHECK_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.8 8.4l2.8 2.8 5.6-6"/></svg>';
const WARN_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.2l6.2 11H1.8z"/><path d="M8 6.6v3.2M8 11.7v.2"/></svg>';
// 준비 칸(#prepProgress) 그리기: 머리("준비 4/5" + 막대) + 줄마다 단추(누르면 그 칸으로 — onGo(i)). 끝난 줄 = 초록 동그라미 ✓ + 지금 값, 빠진 줄 = 호박 바탕 + ⚠ + "골라 주세요".
export function paintPrep(box, rows, onGo = () => {}, doc = box?.ownerDocument || globalThis.document) {
  if (!box || !doc) return;
  const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const head = prepHead(rows), top = el('p', 'prep-head wg-prog'), bar = el('span', 'wg-prog-bar'), fill = el('i');
  bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', '방송 준비'); bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', String(head.total)); bar.setAttribute('aria-valuenow', String(head.done));
  fill.style.width = head.percent + '%'; bar.append(fill); top.append(el('strong', '', head.text), bar);
  const list = el('ol', 'prep-list wg-checks');
  rows.forEach((r, i) => {
    const item = el('li'), b = el('button', 'wg-check'), mark = el('span', 'wg-check-mark');
    item.dataset.done = r.ok ? '1' : '0'; item.dataset.key = r.key;
    b.type = 'button'; b.setAttribute('aria-label', `${r.label}: ${r.ok ? (r.value ? r.value + ', 끝남' : '끝남') : r.value + ', 아직 안 됨'}`);
    mark.innerHTML = r.ok ? CHECK_ICON : WARN_ICON; mark.setAttribute('aria-hidden', 'true');
    const val = el('span', 'wg-check-val', r.value); if (r.value) val.title = r.value;
    b.append(mark, el('span', 'wg-check-nm', r.label), val);
    b.addEventListener('click', () => onGo(i));
    item.append(b); list.append(item);
  });
  box.replaceChildren(top, list);
}
// "더 정하기" 한 줄: 접어 둔 칸의 지금 값(해시태그 수 · 후원 목표 · 전체이용가 · 다시듣기) — 값은 그 입력칸 그대로
export function moreSummary({tags = '', goal = false, allAges = true, replay = false} = {}) {
  const n = String(tags || '').trim().split(/\s+/).filter(Boolean).length;
  return [n ? `해시태그 ${n}` : '해시태그 없음', goal ? '후원 목표 켜짐' : '후원 목표 꺼짐', allAges ? '전체이용가' : '성인 방송', replay ? '다시듣기 남김' : '다시듣기 안 남김'].join(' · ');
}
export const MORE_LABEL = '더 정하기';
// 준비 판 차례(시안): [준비 n/5 · 다섯 줄] → 프리셋 → 라이브 토픽 → 방송 제목 → 누가 들을 수 있나요(+ 팬 · 구독 플랜 고르기) → "더 정하기"(해시태그 · 후원 목표 · 방송 부가 설정)
//  → 송출 계정 연결 → 그 밖(방송 뒤 확인할 것 · 예전 설정 가져오기 · 업데이트 — 그대로 맨 아래).
// 요소는 옮기기만 한다. → {more(접는 칸), paint()(한 줄 다시 쓰기), reveal()(확인 목록이 이 칸을 가리킬 때 — 목표를 쓰는 중이면 펼친다)} | null
export function arrangePrep(doc = globalThis.document) {
  const $ = (id) => doc.getElementById(id), setup = $('broadcastSetupSection'), page = setup?.parentElement;
  if (!setup || !page || setup.dataset.wgPrep) return null;
  setup.dataset.wgPrep = '1';
  const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const labelFor = (id) => setup.querySelector(`label[for="${id}"]`);
  const more = el('details', 'wg-more'), sum = el('summary', 'wg-more-sum'), now = el('span', 'wg-more-now'), body = el('div', 'wg-more-body');
  more.id = 'wgPrepMore'; sum.append(el('b', '', MORE_LABEL), now); more.append(sum, body);
  for (const part of [labelFor('tagsInput'), $('tagsInput'), $('tagsHint'), setup.querySelector('.goal-config'), setup.querySelector('.broadcast-options')]) if (part) body.append(part);
  for (const part of [$('topicOptions'), labelFor('titleInput'), $('titleInput'), $('visibilityOptions'), $('fanPanel'), $('planPanel'), more, $('accessNotice')]) if (part) setup.append(part);
  // 프리셋은 방송 정보 앞, 송출 계정 연결은 방송 정보 뒤
  //  (셋 뒤에 있던 것 — 방송 뒤 확인할 것 · 예전 설정 가져오기 · 업데이트 — 은 그 차례 그대로 뒤에 다시 붙인다)
  const kids = [...page.children], three = [$('presetSection'), setup, $('accountSection')].filter((e) => e && e.parentElement === page);
  const tail = kids.slice(Math.max(...three.map((e) => kids.indexOf(e))) + 1);
  for (const part of [...three, ...tail]) page.append(part);
  const read = () => ({tags: $('tagsInput')?.value, goal: Boolean($('goalEnabled')?.checked), allAges: $('allAges') ? Boolean($('allAges').checked) : true, replay: Boolean($('saveReplay')?.checked)});
  const paint = () => { const text = moreSummary(read()); if (now.textContent !== text) now.textContent = text; };
  const reveal = () => { if ($('goalEnabled')?.checked) more.open = true; };
  body.addEventListener('input', paint); body.addEventListener('change', paint);
  paint();
  return {more, paint, reveal};
}
// 방제 판(시안): 방송 제목 칸은 접지 않고 늘 보인다(접는 칸을 펼쳐 두고 CSS 가 그 머리를 숨긴다) · 단추 이름 "제목 바꾸기"(하는 일은 그대로 — #applyLiveEdit 의 처리기).
export const TITLE_APPLY = '제목 바꾸기';
export function arrangeNotice(doc = globalThis.document) {
  const box = doc.getElementById('liveConsole'), fold = box?.querySelector('details'), apply = doc.getElementById('applyLiveEdit');
  if (fold) { fold.open = true; fold.classList.add('wg-open'); }
  if (apply) apply.textContent = TITLE_APPLY;
}

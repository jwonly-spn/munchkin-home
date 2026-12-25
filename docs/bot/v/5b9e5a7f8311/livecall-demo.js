// 라이브콜 판 미리 보기·사진용 지어낸 장면(2026-11-28). 진짜 방송에서는 불러오지 않는다
// (주소에 lcdemo 가 있고 송출 본체가 없을 때 — 디자인 미리 보기 — 만 늦게 불러온다).
// 이름은 모두 지어낸 것(시안3 의 15명, DJ 는 "먼치"). 사진은 코드로 만든 색 동그라미 그림(data 주소) — 파일도 인터넷도 쓰지 않는다.

// [닉네임, 바탕색, 무늬색]
const RAW = [['밤톨', '#E8C9A0', '#8A5A2B'], ['달무리', '#5B6480', '#F3E9C6'], ['별사탕', '#FBE3EC', '#F08BB0'], ['호두', '#3F5BD9', '#C9D4FF'], ['솜사탕', '#EADCF8', '#F59BB8'],
  ['구름빵', '#BFE3F7', '#FFFFFF'], ['모카', '#EFE2D2', '#9A6B45'], ['유자차', '#DDEFC2', '#F2B632'], ['초록우산', '#CFE0E6', '#2E8B6E'], ['밤바다', '#27345E', '#F4E6A6'], ['들꽃', '#DCEBF5', '#E79AC0'],
  ['감귤', '#FFE2B8', '#F08A24'], ['무지개', '#E6F1FF', '#7B8CF0'], ['새벽두시의작은고양이발자국', '#DAD3F0', '#5D4E99'], ['노을', '#FFD9C7', '#E8663C']];
const svg = (bg, fg) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="${bg}"/><circle cx="48" cy="52" r="24" fill="${fg}"/><circle cx="66" cy="30" r="8" fill="${fg}" opacity=".55"/></svg>`);

// 지어낸 15명. 번호는 스냅숏과 같은 숫자 글자.
export const DEMO_PEOPLE = Object.freeze(RAW.map(([name, bg, fg], i) => Object.freeze({id: String(9001 + i), name, pic: svg(bg, fg)})));
// 지어낸 DJ(내 카드) — 사진이 비어 있으면 판이 먼치킨 그림을 쓴다.
export const DEMO_ME = Object.freeze({name: '먼치', pic: ''});

const who = (name) => DEMO_PEOPLE.find((p) => p.name === name);
const guest = (name, x = {}) => ({...who(name), muted: false, reconnect: false, level: 0, ...x});
const ask = (name) => ({...who(name)});
// 본체가 보내는 상태(view)와 같은 모양
const view = (guests, asks, x = {}) => ({armed: true, phase: 'live', error: '', page: true,
  snapshot: {ok: true, page: 'broadcast', status: 1, sing: 'ACTIVE', liveId: 1, isLiveCall: true, me: {muted: false}, mic: {enabled: true, list: [], selected: '', level: 0},
    guests, asks: asks.map(ask), invites: [], server: ''},
  health: {pc: 'ok', mix: 'ok', ctx: 'running', rtc: {connected: 1, inTracks: 1}}, spoonShown: false, sound: true, ...x});

// 장면: live(게스트 3 · 신청 2) · full(8명 꽉 참 — 둘은 마이크 꺼짐 · 신청 3) · full9(8명 모두 무대 — 내 카드까지 9장 · 신청 3) · fault(판이 멈춤). 모르는 이름이면 live.
export function demoView(scene) {
  if (scene === 'full') return view([guest('밤톨', {level: 40}), guest('별사탕'), guest('호두'), guest('달무리', {muted: true}), guest('솜사탕'), guest('초록우산'), guest('밤바다'), guest('들꽃', {muted: true})], ['구름빵', '모카', '유자차']);
  if (scene === 'full9') return view(['밤톨', '별사탕', '호두', '달무리', '솜사탕', '초록우산', '밤바다', '들꽃'].map((n, i) => guest(n, {level: i ? 0 : 40})), ['구름빵', '모카', '유자차']);
  const live = [[guest('밤톨', {level: 40}), guest('별사탕'), guest('달무리', {muted: true})], ['구름빵', '모카']];
  // ⋯ 메뉴 사진용(과제 13): invite = 보낸 초대 둘 · fullinvite = 꽉 찼는데 보낸 초대 하나 · lostinvite = 초대 목록을 못 읽음(demoActs)
  if (scene === 'invite') return invited(view(...live), ['감귤', '무지개']);
  if (scene === 'fullinvite') return invited(demoView('full'), ['노을']);
  return scene === 'fault' ? view(...live, {phase: 'fault', error: 'SPOON_REQUEST_FAILED'}) : view(...live);
}
function invited(v, names) { v.snapshot.invites = names.map(ask); return v; }

// 미리 보기의 가짜 단추(본체 window.studio.livecall 자리): 지어낸 상태에서만 돈다 — 아무 데도 안 간다.
// 일을 하면 상태를 고쳐 push(새 상태 — 복사본)로 판에 돌려준다. 초대할 수 있는 사람 = 지어낸 15명 가운데 지금 무대·신청에 없는 사람.
export function demoActs(scene, push) {
  const v = demoView(scene), s = v.snapshot, idOf = (p) => String(p?.userId ?? '');
  const out = () => { try { push(structuredClone(v)); } catch { /* 판이 이미 치워졌다 */ } };
  const kick = (id) => { s.guests = s.guests.filter((g) => g.id !== id); };
  const rise = (id) => { const a = s.asks.find((p) => p.id === id); if (!a || s.guests.length >= 8) return false; s.asks = s.asks.filter((p) => p !== a); s.guests.push({...a, muted: false, reconnect: false, level: 0}); return true; };
  return async (name, payload) => {
    const id = idOf(payload);
    if (name === 'invitable') {
      if (scene === 'lostinvite') return {ok: false, error: 'LC_INVITABLE_UNAVAILABLE'};
      const here = new Set([...s.guests, ...s.asks].map((p) => p.id));
      return {ok: true, list: DEMO_PEOPLE.filter((p) => !here.has(p.id)).map((p) => ({...p}))};
    }
    if (name === 'invite') { const p = DEMO_PEOPLE.find((x) => x.id === id); if (!p) return {ok: false, error: 'LC_NO_TARGET'}; if (s.guests.length >= 8) return {ok: false, error: 'LC_FULL'}; if (!s.invites.some((x) => x.id === id)) s.invites.push({...p}); }
    else if (name === 'cancel-invite') s.invites = s.invites.filter((p) => p.id !== id);
    else if (name === 'accept') { if (!rise(id)) return {ok: false, error: s.guests.length >= 8 ? 'LC_FULL' : 'LC_NO_TARGET'}; }
    else if (name === 'mute') { const g = s.guests.find((x) => x.id === id); if (g) g.muted = true; }
    else if (name === 'mute-all') { for (const g of s.guests) g.muted = true; }
    else if (name === 'kick') kick(id);
    else if (name === 'swap') { kick(String(payload?.targetId ?? '')); rise(String(payload?.askId ?? '')); }
    else if (name === 'my-mic') s.me = {muted: payload?.on === false};
    else if (name === 'sound') v.sound = payload?.on === true;
    else if (name !== 'show-spoon') return {ok: false, error: ''};
    out();
    return {ok: true};
  };
}

// ── 방송 전 화면 미리 보기(과제 12 — livecall-prep.js 의 상자·라콜 마이크 칸) ──
// 장면: ready(준비 끝) · arming(준비 중 — 시작 잠금) · refused(켤 수 없음 띠). 이 장면들은 판을 띄우지 않는다(방송 전에는 라이브콜 칸이 없다).
export const PREP_SCENES = Object.freeze(['ready', 'arming', 'refused']);
// 지어낸 마이크 둘(이 PC 의 장치를 읽지 않는다)
const DEMO_MIC = Object.freeze({enabled: true, list: [{id: 'demo-mic-1', label: 'USB 마이크'}, {id: 'demo-mic-2', label: '헤드셋 마이크'}], selected: 'demo-mic-1', level: 35});
const prepView = (phase, error = '') => ({armed: phase === 'arming' || phase === 'ready', phase, error, page: phase === 'ready',
  snapshot: phase === 'ready' ? {ok: true, page: 'broadcast', status: 0, sing: '', liveId: null, isLiveCall: false, mic: structuredClone(DEMO_MIC), guests: [], asks: [], invites: [], server: ''} : null,
  health: {pc: phase === 'ready' ? 'ok' : 'off', mix: 'ok', ctx: '', rtc: {connected: 0, inTracks: 0}}, spoonShown: false, sound: true, ...(phase === 'ready' ? {pcDb: -24} : {})});
// 본체 흉내(window.studio.livecall · onLivecall 자리) — 아무 데도 안 간다
export function demoPrepApi(scene) {
  const subs = []; let now = prepView('off');
  const push = (view) => { now = view; for (const fn of subs.slice()) fn(structuredClone(view)); };
  return {
    onLivecall(fn) { subs.push(fn); return () => { const i = subs.indexOf(fn); if (i >= 0) subs.splice(i, 1); }; },
    async livecall(name, payload) {
      if (name === 'arm') {
        push(prepView('arming'));
        if (scene === 'arming') return new Promise(() => {}); // 준비 중에 머문다
        if (scene === 'refused') { push(prepView('fault', 'LC_NAMES_MISSING')); return {ok: false, error: 'LC_NAMES_MISSING'}; }
        push(prepView('ready')); return {ok: true};
      }
      if (name === 'disarm') { push(prepView('off')); return {ok: true}; }
      if (name === 'state') return {ok: true, view: structuredClone(now)};
      if (name === 'mic-set') { if (now.snapshot) push({...now, snapshot: {...now.snapshot, mic: {...now.snapshot.mic, selected: String(payload?.deviceId || '')}}}); return {ok: true}; }
      return {ok: false, error: ''};
    }
  };
}

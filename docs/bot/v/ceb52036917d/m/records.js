// 먼치킨 모바일 [기록] = 지난 방송 기록(기능표 기록-02~11 · 설정-13).
// 봇 기록 화면(bbang/screens/records.js)과 같은 엔진 길을 써요: POST /api/live-history {action:'records'} · /api/live-sets.
// 넣기: 지난 방송 고르기 · 요약(시간 · 후원 · 좋아요 · 최고 청취자 · 그래프) · 후원 찾기 · 같은 시간 비교(숫자만) · 설정 묶음(저장 · 적용 · 되돌리기).
// 빼기: 채팅 되짚기 · 전체 채팅 · 채팅 재생 · 채팅 보관 기간(채팅 글은 서버에 안 남겨요) · 박제 장면 · 녹방.
// 봇 PC 는 방송 중에 기록을 막아요(shell.js). 휴대폰은 지난 방송 보기만 열고, 설정 묶음 적용 · 저장은 방송 중에 막아요.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

const num = (n) => Number(n || 0).toLocaleString('ko-KR');
const pad = (n) => String(n).padStart(2, '0');
export const clock = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return (s >= 3600 ? Math.floor(s / 3600) + ':' + pad(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + pad(s % 60); };
export const duration = (ms) => ms >= 3600000 ? Math.floor(ms / 3600000) + '시간 ' + Math.floor(ms / 60000 % 60) + '분' : ms < 60000 ? '1분 미만' : Math.floor(ms / 60000) + '분';
export const day = (t) => { const d = new Date(t); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`; };
const norm = (s) => String(s || '').trim().toLowerCase().replace(/[.\s/-]/g, '');
export const EMPTY = '첫 방송이 끝나면 여기에 나와요.';
export const TABS = ['요약', '후원 찾기', '같은 시간 비교'];

export function roomsOf(rooms, q) {
  const k = norm(q);
  return (Array.isArray(rooms) ? rooms : []).filter((r) => !k || norm(r.title + ' ' + day(r.started)).includes(k));
}

export function recListHtml({rooms, err, q = '', I}) {
  const list = roomsOf(rooms, q);
  const body = err ? `<div class="none"><p>${esc(err)}</p><button class="btn out" data-act="recLoad">다시 불러오기</button></div>`
    : !rooms ? '<p class="rest mLate">기록을 불러오는 중이에요.</p>'
    : !rooms.length ? `<p class="rest">${EMPTY}</p>`
    : !list.length ? `<p class="rest">‘${esc(q)}’ 방송이 없어요.</p>`
    : `<ul class="people recRooms">${list.slice(0, 300).map((r) => `<li><button data-act="recRoom" data-arg="${esc(r.id)}"><div><b>${esc(r.title || '방송')}</b><small>${esc(day(r.started))} · ${esc(duration(r.length))}</small></div><strong class="num">${num(r.spoons)}스푼</strong>${I.ChevronRight}</button></li>`).join('')}</ul>`;
  return `<main><div class="head"><h1>기록</h1><button class="link" data-act="recSets">설정 묶음${I.ChevronRight}</button></div>
  ${rooms?.length ? `<label class="field">${I.Search}<input placeholder="제목이나 날짜 검색" aria-label="제목이나 날짜 검색" data-in="rec" value="${esc(q)}" autocomplete="off"></label>` : ''}<div id="mRooms">${body}</div></main>`;
}

// 듣는 사람 흐름: 봇과 같은 모양(700×150, 최다 점)이에요.
export function chartHtml(r, samples = [], gone = null) {
  if (!samples.length) return gone?.flow ? '<p class="rest">오래된 방송이라<br>듣는 사람 흐름은 남아 있지 않아요.</p>' : '<p class="rest">아직 청취자 기록이 부족해요.</p>';
  const peak = samples.reduce((b, s) => (!b || s.listeners > b.listeners ? s : b), null);
  const top = peak?.listeners || 0;
  const x = (t) => Math.min(1, Math.max(0, (t - r.started) / (r.length || 1)));
  const pts = samples.map((p) => (x(p.at) * 700).toFixed(1) + ',' + (145 - 140 * p.listeners / (top || 1)).toFixed(1)).join(' ');
  const ticks = [0, 1, 2, 3, 4].map((i) => `<time>${clock(r.length * i / 4)}</time>`).join('');
  return `<div class="recPlot"><svg viewBox="0 0 700 150" preserveAspectRatio="none" role="img" aria-label="듣는 사람 수"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>${samples.length === 1 ? `<i class="recPeak" style="left:${(100 * x(samples[0].at)).toFixed(1)}%;top:${(100 * (145 - 140 * samples[0].listeners / (top || 1)) / 150).toFixed(1)}%"></i>` : ''}${top ? `<i class="recPeak" style="left:${(100 * x(peak.at)).toFixed(1)}%"></i>` : ''}</div><div class="recTicks">${ticks}</div>`;
}

export const peakOf = (samples = []) => samples.reduce((m, s) => Math.max(m, Number(s.listeners) || 0), 0);

export function recDetailHtml({room, data, err, tab = 0, giftQ = '', cmp = null, rooms = [], I}) {
  const back = `<button class="back" data-act="recBack">${I.ChevronLeft || '‹'}지난 방송</button>`;
  if (err) return `<main>${back}<div class="none"><p>${esc(err)}</p><button class="btn out" data-act="recRoom" data-arg="${esc(room?.id)}">다시 불러오기</button></div></main>`;
  if (!data) return `<main>${back}<p class="rest mLate">불러오는 중이에요.</p></main>`;
  const r = data.room || room;
  const head = `<div class="recHead"><h1>${esc(r.title || '방송')}</h1><small>${esc(day(r.started))} · ${esc(duration(r.length))}</small></div>`;
  const tabs = `<div class="seg" role="tablist">${TABS.map((t, i) => `<button role="tab" data-act="recTab" data-arg="${i}" aria-selected="${tab === i}" aria-pressed="${tab === i}">${t}</button>`).join('')}</div>`;
  let body;
  if (tab === 0) {
    const peak = peakOf(data.samples);
    const metrics = [['방송 시간', duration(r.length)], ['후원', num(r.spoons) + '스푼'], ['좋아요', num(r.hearts) + '개'], ['최고 청취자', peak ? num(peak) + '명' : '—']];
    body = `<div class="recNums">${metrics.map(([k, v]) => `<div><small>${k}</small><b class="num">${esc(v)}</b></div>`).join('')}</div>
    <section class="sec"><div class="secHead"><h2>듣는 사람 흐름</h2>${peak ? `<small>최다 ${num(peak)}명</small>` : ''}</div>${chartHtml(r, data.samples, data.gone)}</section>`;
  } else if (tab === 2) {
    body = compareHtml({room: r, cmp, rooms});
  } else {
    const k = norm(giftQ);
    const rows = (data.thanks || []).filter((t) => t.spoons > 0 && (!k || norm(t.name).includes(k)));
    const times = k ? [] : (data.gifts || []);
    body = `<label class="field">${I.Search}<input placeholder="후원한 분 이름" aria-label="후원한 분 이름" data-in="gift" value="${esc(giftQ)}" autocomplete="off"></label>
    <div id="mGifts">${giftRows(rows, times, r, giftQ, data.gone)}</div>`;
  }
  return `<main>${back}${head}${tabs}${body}</main>`;
}

export function giftRows(rows, times, r, q, gone = null) {
  const who = rows.length ? `<ul class="people">${rows.map((t) => `<li><div class="recRow"><b>${esc(t.name || '청취자')}</b><strong class="num">${num(t.spoons)}스푼</strong></div></li>`).join('')}</ul>`
    : `<p class="rest">${q ? `‘${esc(q)}’ 후원이 없어요.` : gone?.thanks ? '석 달이 지난 방송이라<br>후원 기록은 남아 있지 않아요.' : '이 방송에는 후원이 없어요.'}</p>`;
  const when = times.length ? `<section class="sec"><div class="secHead"><h2>후원 들어온 때</h2></div><ul class="people">${times.map((g) => `<li><div class="recRow"><span class="num">${clock(g.at - r.started)}</span><strong class="num">${num(g.n)}스푼</strong></div></li>`).join('')}</ul></section>` : '';
  return who + when;
}

// 설정 묶음: 봇과 같은 글(‘지금 설정 저장’ · ‘적용’ · ‘↶ 되돌리기’)과 같은 확인 한 번이에요.
export function setsHtml({sets, err, live, old = false, I}) {
  const back = `<button class="back" data-act="recBack">${I.ChevronLeft || '‹'}지난 방송</button>`;
  if (err) return `<main>${back}<div class="head"><h1>설정 묶음</h1></div><div class="none"><p>${esc(err)}</p><button class="btn out" data-act="recSets">다시 불러오기</button></div></main>`;
  if (!sets) return `<main>${back}<div class="head"><h1>설정 묶음</h1></div><p class="rest mLate">불러오는 중이에요.</p></main>`;
  const lock = live || old ? ' disabled' : '';
  return `<main>${back}<div class="head"><h1>설정 묶음</h1></div>
  ${live ? '<p class="rest">방송을 마친 뒤 저장하거나 적용해 주세요.</p>' : ''}
  <div class="recSave"><input class="mInput" data-in="setName" aria-label="묶음 이름" placeholder="묶음 이름" autocomplete="off"${lock}><button class="btn out" data-act="setOp" data-arg="save"${lock}>지금 설정 저장</button></div>
  ${sets.items.length ? `<ul class="people">${sets.items.map((s, i) => `<li><div class="recRow"><div><b>${esc(s.name)}</b>${s.scene?.title ? `<small>${esc(s.scene.title)}</small>` : ''}</div><button class="btn out sm" data-act="setOp" data-arg="apply:${i}"${lock}>적용</button></div></li>`).join('')}</ul>` : '<p class="rest">저장한 묶음이 없어요.</p>'}
  ${sets.undo ? `<button class="btn out" data-act="setOp" data-arg="undo"${lock}>↶ 되돌리기</button>` : ''}</main>`;
}

// 같은 시간 비교: 봇 records.js compare 와 같은 글 · 같은 칸(방송일 · 청취자 · 채팅 · 좋아요 · 후원) · 같은 차례예요. 채팅은 수만 써요.
export const cmpStart = (r) => Math.min(Math.max(0, r?.length || 0), 1200000);
const val = (n, unit) => n == null ? '—' : num(n) + unit;
export function cmpBody({room, cmp, rooms = []}) {
  if (!cmp || (!cmp.data && !cmp.err)) return '<p class="rest mLate">불러오는 중이에요.</p>';
  if (cmp.err) return `<p class="compareHint" role="status">${esc(cmp.err)}</p>`;
  const ms = cmp.ms;
  const rows = (cmp.data.rooms || []).filter((r) => r.length >= ms);
  const usable = rows.filter((r) => [r.people, r.chats, r.hearts, r.spoons].some((v) => v != null));
  const hint = !usable.some((r) => r.id === room.id) ? '이 시점에는 기록이 부족해요. 다른 시점을 선택해 주세요.'
    : usable.length < 2 ? ((rooms || []).filter((r) => !r.bot).length > 1 ? '이 시점까지 기록된 방송이 한 편뿐이에요. 더 이른 시점을 선택해 보세요.'
      : '아직 비교할 방송이 부족해요. 먼치킨에서 다음 방송을 마치면 두 방송을 비교할 수 있어요.') : '';
  return `${hint ? `<p class="compareHint" role="status">${esc(hint)}</p>` : ''}${rows.length ? `<table class="recCmp"><thead><tr><th>방송일</th><th>청취자</th><th>채팅</th><th>좋아요</th><th>후원</th></tr></thead><tbody>${rows.map((r) => `<tr aria-current="${r.id === room.id}"><td>${esc(day(r.started))}</td><td>${val(r.people, '명')}</td><td>${val(r.chats, '개')}</td><td>${val(r.hearts, '개')}</td><td>${val(r.spoons, '스푼')}</td></tr>`).join('')}</tbody></table>` : ''}`;
}
export function compareHtml({room, cmp, rooms}) {
  const max = Math.max(0, room.length || 0), ms = cmp?.ms ?? cmpStart(room);
  const ticks = [0, 1, 2, 3, 4].map((i) => `<time>${clock(max * i / 4)}</time>`).join('');
  return `<h2 class="recSentence">방송을 시작하고 <span class="accent" id="mCmpAt">${clock(ms)}</span> 지났을 때</h2>
  <input class="recRange" data-in="cmp" aria-label="비교 시점" type="range" min="0" max="${max}" step="1" value="${ms}"><div class="recTicks">${ticks}</div>
  <div id="mCmp">${cmpBody({room, cmp, rooms})}</div>`;
}

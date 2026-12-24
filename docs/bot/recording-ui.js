// 녹화방송(송출 창 · 방송 설정 › 콘텐츠 미리설정 › "녹화방송" 탭, 2026-10-14). 엔진은 src/broadcast-recording.mjs(/api/recordings…).
// 사용자 "배경사진도 내가 녹화본을 재생하면 실제 실시간 방송 당시에 바뀌었던 그 시간대에 자동으로 바뀌었으면 좋겠어."
// 방송할 때 바뀐 배경 사진과 그 시각(방송 시작부터)이 저절로 적힌다. DJ가 녹화본(내가 녹음·녹화한 파일)을 붙여 여기서 틀면
// 그때와 같은 시각에 배경이 바뀐다 — 방송 중이면 스푼 배경까지(엔진 apply), 방송 전이면 "리허설"로 이 PC 화면에서만.
//  - 녹화본 소리는 이 PC 스피커로 튼다 → 송출의 "PC 소리 함께 송출"(또는 루프백 장치)로 방송에 들어간다
//    (봇 TTS·효과음·콘텐츠 녹음과 같은 길 — 방송에 직접 섞지 않는다, AGENTS.md).
//  - 지금 배경 = (녹화본 위치 × 1000 + 시작 맞추기 ms) 이하인 마지막 줄. 방송 중 재생하는 동안 그 줄이 바뀌면 엔진에 보낸다.
//    재생 시작·앞뒤로 옮긴 직후는 0.4초 기다렸다가(빠르게 여러 번 옮겨도 마지막 것만), 그냥 흘러가며 바뀔 때는 바로.
//  - 콘텐츠 미리설정(cue-ui.js)이 세 번째 탭으로 mountRecording 을 부른다. 봇 프로그램 설치본에는 이 파일이 없다(tools/strip-lists.mjs).
// 맨 위에서는 아무것도 만들지 않는다(시험이 그냥 불러올 수 있게 — 아래 순수 함수들).
import {confirmAction, askName} from './dialogs.js';
import {showPcSound} from './studio-program.js';

export const REC_API = '/api/recordings';
export const REC_TEXT = Object.freeze({
  intro: '방송하며 바꾼 배경 사진과 그 시각이 저절로 적혀요. 녹화본(내가 녹음·녹화한 파일)을 붙여 여기서 틀면 그때와 같은 시각에 배경도 바뀌어요.',
  live: '방송 중 · 녹화본을 틀면 그 시각마다 방송 배경도 바뀌어요. 녹화본 소리는 PC 소리로 방송에 나가요.',
  rehearsal: '리허설 · 방송 전이에요. 틀어도 이 PC에서만 보여 주고 들려줘요. 스푼에는 아무것도 보내지 않아요.',
  pcOff: 'PC 소리를 방송에 보내지 않고 있어서 녹화본 소리가 청취자에게 들리지 않아요.',
  single: '녹화본은 이 PC 스피커로 재생돼요. 오디오 입력(루프백 장치)이 PC 소리를 받아야 방송에 들어가요.',
  offsetHint: '녹화본이 방송 시작보다 늦게 시작했으면 +, 일찍 시작했으면 − 로 맞춰요.',
  sameLive: '지금 적고 있는 방송이에요. 방송이 끝나면 녹화본을 붙여 다시 틀 수 있어요.',
  empty: '아직 녹화방송이 없어요. PC 송출로 방송하면 배경이 바뀐 때가 저절로 적혀요.',
  noAudio: '녹화본을 붙이면 재생할 수 있어요. 그 전에는 줄을 눌러 사진만 볼 수 있어요.'
});
// 라콜(라이브콜) 방송(2026-11-28 과제 8): 라콜 방송은 녹화방송 타임라인에 적히지 않는다(엔진 recordLive) → 안내 한 줄. 녹화본 재생(이 PC 소리 → 방송)은 그대로 된다.
//  PC 소리 안내 두 줄(분리 입력의 "PC 소리 꺼짐" · 하나로 받기의 "루프백 장치")은 라콜에 맞지 않는다 — 라콜은 스푼 화면이 PC 소리를 잡는다.
//  방송 전 모드 고르기 상자(과제 12)가 setRecordingMode('livecall'|그 밖)로 알린다. 방송 중에는 엔진 상태(broadcast.mode)를 따른다.
export const REC_LIVECALL_NOTE = '라콜 방송은 녹화가 안 돼요.';
export const recordingModeNote = (mode) => (mode === 'livecall' ? REC_LIVECALL_NOTE : '');
export function pcSoundHints({settings, hasAudio, mode} = {}) {
  if (mode === 'livecall' || !hasAudio || !settings) return {warn: false, single: false};
  return {warn: settings.mode === 'split' && (settings.pcEnabled === false || settings.pcMuted === true), single: settings.mode !== 'split'};
}
let prepMode = '';
const modeWatchers = new Set();
export function setRecordingMode(mode) { prepMode = mode === 'livecall' ? 'livecall' : ''; for (const repaint of modeWatchers) { try { repaint(); } catch {} } }
export const REC_UI_LIMITS = Object.freeze({audio: 2 * 1024 * 1024 * 1024, name: 40, offsetMs: 12 * 3600 * 1000});
export const REC_AUDIO_EXTS = Object.freeze(['mp3', 'm4a', 'mp4', 'aac', 'wav', 'ogg', 'oga', 'opus', 'flac']);
export const SOURCE_TEXT = Object.freeze({start: '처음 배경', list: '배경 목록', temporary: '잠깐 바꾼 배경', restore: '되돌림', cue: '콘텐츠 미리설정', replay: '녹화방송'});
export const APPLY_DEBOUNCE_MS = 400;

// ── 순수 함수(시험한다) ──
// 그 시각(방송 시작부터 ms)에 나가 있던 배경: t <= ms 인 마지막 줄(없으면 -1). 엔진의 activeIndex 와 같다.
export function activeIndex(events, ms) {
  let lo = 0, hi = (events?.length ?? 0) - 1, found = -1;
  while (lo <= hi) { const mid = (lo + hi) >> 1; if (events[mid].t <= ms) { found = mid; lo = mid + 1; } else hi = mid - 1; }
  return found;
}
// 녹화본 위치(초) → 방송 시각(ms). 시작 맞추기: 녹화본이 방송보다 늦게 시작했으면 +(녹화본 0초 = 방송 offset ms).
export const broadcastMs = (audioSec, offsetMs = 0) => Math.round((Number(audioSec) || 0) * 1000) + (Number(offsetMs) || 0);
// 방송 시각(ms) → 녹화본 위치(초, 0 아래는 0)
export const audioSec = (t, offsetMs = 0) => Math.max(0, ((Number(t) || 0) - (Number(offsetMs) || 0)) / 1000);
export function clampOffset(ms, max = REC_UI_LIMITS.offsetMs) { const n = Math.round(Number(ms)); return Number.isFinite(n) ? Math.max(-max, Math.min(max, n)) : 0; }
// 0:00:00(타임라인 줄)
export function hms(ms) {
  const s = Math.max(0, Math.floor((Number(ms) || 0) / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}
// 0:12 · 1:02:33(재생 시각)
export function clock(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
}
export const lengthText = (ms) => (Number.isFinite(ms) && ms !== null ? clock(ms / 1000) : '길이 모름');
export function offsetText(ms) {
  const n = clampOffset(ms); if (!n) return '0초';
  const abs = Math.abs(n) / 1000;
  return `${n > 0 ? '+' : '−'}${Number.isInteger(abs) ? abs : abs.toFixed(1)}초`;
}
// 한국 시각: "10월 14일 (화) 오후 8:03"(Intl 모양에 기대지 않고 직접 — 늘 같은 글)
export function kstWhen(epoch) {
  const n = Number(epoch); if (!Number.isFinite(n) || n <= 0) return '';
  const d = new Date(n + 9 * 3600 * 1000), hour = d.getUTCHours(), h12 = hour % 12 || 12;
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${'일월화수목금토'[d.getUTCDay()]}) ${hour < 12 ? '오전' : '오후'} ${h12}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}
export const displayName = (e) => e?.name || e?.title || (e?.id ? `방송 ${e.id}` : '녹화방송');
export const sizeText = (bytes) => bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toFixed(1)}GB` : bytes >= 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024 / 1024))}MB` : `${Math.max(1, Math.round((Number(bytes) || 0) / 1024))}KB`;
// 다음 배경까지(ms)와 그 줄. 없으면 null.
export function nextChange(events, ms) {
  const i = activeIndex(events, ms) + 1;
  return events?.[i] ? {index: i, wait: Math.max(0, events[i].t - ms), event: events[i]} : null;
}
// 재생 막대 위 눈금: 방송 시각 t → 녹화본 위치의 % (녹화본 안에 드는 줄만)
export function tickMarks(events, offsetMs, durationSec) {
  if (!(durationSec > 0)) return [];
  return (events ?? []).map((e, i) => ({i, at: (e.t - offsetMs) / 1000})).filter((x) => x.at >= 0 && x.at <= durationSec).map(({i, at}) => ({i, pct: Math.round((at / durationSec) * 10000) / 100}));
}
// 붙일 수 있는 파일인가 → 안 되면 까닭(엔진도 다시 본다)
export function audioProblem(file, max = REC_UI_LIMITS.audio) {
  const name = String(file?.name ?? ''), ext = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1).toLowerCase() : '', type = String(file?.type ?? '').toLowerCase();
  if (!(type.startsWith('audio/') || type === 'video/mp4' || REC_AUDIO_EXTS.includes(ext))) return `녹화본은 MP3·M4A(MP4)·WAV·OGG·FLAC 소리 파일만 붙일 수 있어요. (${name})`;
  if (!file.size) return `빈 파일이에요. (${name})`;
  if (file.size > max) return `녹화본은 하나에 ${sizeText(max)}까지 붙일 수 있어요. (${name})`;
  return '';
}
// 방송 배경을 보낼까: 방송 중이고 재생 중이며(지금 적는 방송이 아님) 줄이 있으면 — 그 줄이 마지막으로 보낸 줄과 다르거나 force(재생을 막 시작함)일 때.
export function applyTarget({live, playing, sameLive = false, index, lastSent = -1, force = false}) {
  if (!live || !playing || sameLive || !Number.isSafeInteger(index) || index < 0) return null;
  return force || index !== lastSent ? index : null;
}
// Space 로 재생/멈춤: 글 쓰는 칸·조합 키는 넘긴다(재생 막대에서는 된다).
export function isTyping(el) {
  if (!el) return false;
  const tag = String(el.tagName ?? '').toUpperCase(), type = String(el.type ?? '').toLowerCase();
  return (tag === 'INPUT' && !['range', 'button', 'checkbox', 'radio', 'file'].includes(type)) || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true;
}
export const spaceKey = (event) => Boolean(event) && !event.altKey && !event.ctrlKey && !event.metaKey && !event.isComposing && (event.key === ' ' || event.code === 'Space' || event.key === 'Spacebar') && !isTyping(event.target);

// ── 화면 ──
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k in el && !k.startsWith('aria') && k !== 'role') el[k] = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const kid of kids.flat(3)) if (kid !== null && kid !== undefined && kid !== false) el.append(kid);
  return el;
}
const fill = (el, ...kids) => el.replaceChildren(...kids.flat(3).filter((k) => k !== null && k !== undefined && k !== false));
const btn = (text, onclick, cls = 'secondary', extra = {}) => h('button', {type: 'button', class: cls, text, onclick, ...extra});
async function call(path, body) {
  const r = await fetch(path, body === undefined ? {cache: 'no-store'} : {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)});
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(Error(d.error || '요청이 실패했어요.'), {status: r.status, code: d.code});
  return d;
}
const mediaUrl = (file, thumb = false) => `${REC_API}/media/${file}${thumb ? '?thumb=1' : ''}`;
// 붙이기 전에 녹화본 길이를 알아 둔다(못 알면 0 — 재생할 때 다시 안다)
function probeDuration(file) {
  return new Promise((resolve) => {
    let url = null; const a = new Audio(); const done = (v) => { clearTimeout(timer); a.removeAttribute('src'); try { a.load(); } catch {} if (url) URL.revokeObjectURL(url); resolve(v); };
    const timer = setTimeout(() => done(0), 8000);
    a.preload = 'metadata';
    a.addEventListener('loadedmetadata', () => done(Number.isFinite(a.duration) ? a.duration : 0), {once: true});
    a.addEventListener('error', () => done(0), {once: true});
    try { url = URL.createObjectURL(file); a.src = url; } catch { done(0); }
  });
}

// container: 그릴 칸(콘텐츠 미리설정 안). → {show, hide, reload}
// opts.onDetail(detail|null, {host, toast, isLive}): 고른 방송이 바뀌거나 새로 불러올 때마다 — 고른 방송 아래 칸(host)에 다른 기능(예: 유튜브 영상 만들기)을 붙일 자리.
export function mountRecording(container, opts = {}) {
  if (!container) return null;
  if (container.recView) return container.recView;
  container.classList.add('rec');
  container.tabIndex = -1;

  let status = null, wasLive = false, visible = false;
  let list = [], listSig = '', limits = {...REC_UI_LIMITS, audio: REC_UI_LIMITS.audio};
  let selId = null, detail = null, detailSig = '', loadError = '';
  let ui = {}, shown = -2, cursorMs = 0;                  // cursorMs: 녹화본이 없을 때 고른 줄의 시각
  let sent = {key: null, index: -1}, applyWant = null, applyTimer = null, applyBusy = false, applyState = null, seekAt = 0;
  let uploading = null, offsetTimer = null, listTimer = null, detailTimer = null, dragging = false; // dragging: 재생 막대를 끄는 중(그동안 막대를 재생 위치로 되돌리지 않는다)
  addEventListener('pointerup', () => { dragging = false; }); addEventListener('pointercancel', () => { dragging = false; });
  const audio = new Audio();
  audio.preload = 'auto';
  let audioFor = null;                                      // 녹화본을 불러 둔 방송 id

  const banner = h('div', {class: 'rec-banner', role: 'status'});
  // 큰 창(cue.html) 안에서는 송출 창의 소리 칸을 열 수 없다 — 글로만 알린다.
  const inWindow = typeof document !== 'undefined' && document.body?.classList.contains('cue-window');
  const warn = h('div', {class: 'cue-warn rec-warn', role: 'status', hidden: true}, h('span', {text: REC_TEXT.pcOff}),
    inWindow ? h('span', {text: '송출 창 › 소리 칸에서 "PC 소리 함께 송출"을 켜 주세요.'}) : btn('PC 소리 켜기', () => showPcSound()));
  const single = h('p', {class: 'hint rec-single', hidden: true, text: REC_TEXT.single});
  const listBox = h('div', {class: 'rec-list-box'});
  const detailBox = h('div', {class: 'rec-detail'});
  const extraBox = h('div', {class: 'rec-extra'}); // 고른 방송 아래에 붙는 칸(opts.onDetail 이 채운다 — 다시 그려도 지우지 않는다)
  const toastBox = h('div', {class: 'cue-toast rec-toast', role: 'status', hidden: true});
  // 처음 안내는 방송을 고르기 전에만(고른 뒤에는 안내 띠가 같은 말을 한다 — 좁은 칸에서 재생 단추가 너무 아래로 밀리지 않게)
  const intro = h('p', {class: 'hint rec-intro', text: REC_TEXT.intro});
  const lcNote = h('p', {class: 'hint rec-livecall', role: 'status', hidden: true, text: REC_LIVECALL_NOTE}); // 라콜 모드·라콜 방송 중에만 보인다
  container.replaceChildren(intro, lcNote, banner, warn, single, h('div', {class: 'rec-layout'}, listBox, h('div', {class: 'rec-main'}, detailBox, extraBox)), toastBox);

  let toastTimer = null;
  function toast(text) { clearTimeout(toastTimer); fill(toastBox, h('span', {text})); toastBox.hidden = false; toastTimer = setTimeout(() => { toastBox.hidden = true; }, 5000); }

  // ── 상태 ──
  const isLive = () => status?.broadcast?.state === 'streaming' && Number.isSafeInteger(status?.broadcast?.liveId);
  const liveId = () => (isLive() ? status.broadcast.liveId : null);
  const sameLive = () => Boolean(detail && (detail.live || detail.id === liveId()));
  const playing = () => Boolean(detail && audioFor === detail.id && !audio.paused);
  const offset = () => clampOffset(detail?.offsetMs ?? 0);
  const duration = () => (detail && audioFor === detail.id && Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : detail?.audio?.duration || Math.max(0, (detail?.length ?? 0) / 1000));
  const position = () => (detail?.audio && audioFor === detail.id ? broadcastMs(audio.currentTime, offset()) : cursorMs);
  // 고른 방송 아래 칸에 알린다(opts.onDetail). 실패해도 녹화방송 화면은 그대로.
  function notify() { extraBox.hidden = !detail; try { opts.onDetail?.(detail, {host: extraBox, toast, isLive}); } catch {} }

  async function loadList() {
    try {
      const r = await call(REC_API);
      list = r.recordings ?? []; limits = {...limits, audio: r.limits?.audioBytes ?? limits.audio}; loadError = '';
    } catch (error) { loadError = error.message; }
    paintList();
    if (selId && !list.some((e) => e.id === selId)) { selId = null; detail = null; paintDetail(); notify(); }
  }
  async function loadDetail(id = selId) {
    if (!id) return;
    try {
      const d = await call(`${REC_API}/${id}`);
      if (id !== selId) return;
      detail = d;
      if (detail.audio && audioFor !== detail.id && !playing()) loadAudio();
      if (!detail.audio && audioFor === detail.id) unloadAudio();
      const sig = JSON.stringify([d.id, d.events.length, d.steps?.length ?? 0, d.audio?.file, d.name, d.live, d.end]);
      if (sig !== detailSig) { detailSig = sig; paintDetail(); } else paintHead();
      notify();
    } catch (error) { if (id === selId) { toast(error.message); if (error.status === 404) { selId = null; detail = null; paintDetail(); notify(); void loadList(); } } }
  }
  function loadAudio() {
    if (!detail?.audio) return;
    audioFor = detail.id; shown = -2;
    audio.src = mediaUrl(detail.audio.file);
    audio.currentTime = 0;
  }
  // 불러 둔 녹화본을 놓는다(엔진이 그 사본을 지우거나 바꿀 수 있게 — 열어 둔 파일은 Windows 에서 지워지지 않는다)
  function unloadAudio() { audio.pause(); if (audio.getAttribute('src')) { audio.removeAttribute('src'); try { audio.load(); } catch {} } audioFor = null; }
  async function select(id) {
    if (id === selId) return;
    if (playing() && !await confirmAction('녹화본을 틀고 있어요.\n멈추고 다른 녹화방송을 볼까요?')) return;
    unloadAudio();
    selId = id; detail = null; detailSig = ''; cursorMs = 0; shown = -2; applyState = null; applyWant = null; clearTimeout(applyTimer);
    paintList(); paintDetail(); notify();
    await loadDetail(id);
  }

  // ── 방송 배경 보내기 ──
  function maybeApply(index, {force = false} = {}) {
    if (!detail) return;
    const key = `${detail.id}:${liveId()}`;
    const target = applyTarget({live: isLive(), playing: playing(), sameLive: sameLive(), index, lastSent: sent.key === key ? sent.index : -1, force});
    if (target === null) return;
    sent = {key, index: target};
    applyWant = {id: detail.id, index: target};
    clearTimeout(applyTimer); applyTimer = null;
    // 재생을 막 시작했거나 앞뒤로 옮긴 직후(1초 안)는 0.4초 기다린다 — 빠르게 여러 번 옮겨도 마지막 줄만 보낸다.
    if (Date.now() - seekAt < 1000) applyTimer = setTimeout(() => { applyTimer = null; void sendApply(); }, APPLY_DEBOUNCE_MS);
    else void sendApply();
  }
  async function sendApply() {
    if (applyBusy || !applyWant) return;
    const want = applyWant; applyWant = null; applyBusy = true;
    applyState = {...want, state: 'pending'}; paintApply();
    try { const r = await call(`${REC_API}/${want.id}/apply`, {index: want.index}); applyState = {...want, state: r.skipped ? 'skipped' : 'ok'}; }
    catch (error) { applyState = {...want, state: 'error', error: error.message}; }
    finally { applyBusy = false; paintApply(); if (applyWant && !applyTimer) void sendApply(); }
  }
  // "이 배경 지금 방송에 내보내기"(멈춰 있을 때 — 재생 중에는 저절로)
  async function pushNow() {
    const index = activeIndex(detail?.events, position());
    if (!detail || index < 0 || !isLive() || sameLive()) return;
    sent = {key: `${detail.id}:${liveId()}`, index};
    applyWant = {id: detail.id, index}; clearTimeout(applyTimer); applyTimer = null;
    await sendApply();
  }

  // ── 재생 ──
  function togglePlay() {
    if (!detail?.audio || sameLive()) return;
    if (audioFor !== detail.id) loadAudio();
    if (audio.paused) audio.play().catch(() => toast('녹화본을 재생하지 못했어요. 파일을 다시 붙여 주세요.'));
    else audio.pause();
  }
  function seekTo(sec) {
    if (detail?.audio && audioFor === detail.id) { seekAt = Date.now(); audio.currentTime = Math.max(0, Math.min(Number(sec) || 0, duration() || Number(sec) || 0)); }
    paintPlayer();
  }
  // 줄을 누르면 그 배경이 나간 때로 옮긴다(녹화본이 없으면 사진만 본다)
  function seekToEvent(i) {
    const e = detail?.events?.[i]; if (!e) return;
    if (detail.audio && audioFor === detail.id) seekTo(audioSec(e.t, offset()) + 0.05);
    else { cursorMs = e.t; paintPlayer(); }
  }
  for (const ev of ['timeupdate', 'loadedmetadata', 'durationchange', 'pause', 'ended']) audio.addEventListener(ev, () => tick());
  audio.addEventListener('play', () => { seekAt = Date.now(); tick({force: true}); });
  audio.addEventListener('seeking', () => { seekAt = Date.now(); });
  audio.addEventListener('seeked', () => { seekAt = Date.now(); tick(); });
  audio.addEventListener('error', () => { if (audio.getAttribute('src')) toast('녹화본을 재생하지 못했어요. 파일을 다시 붙여 주세요.'); paintPlayer(); });
  // 녹화본 길이를 엔진에 알려 둔다(붙일 때 몰랐거나 달랐으면 — 목록에 보인다)
  audio.addEventListener('loadedmetadata', () => {
    const d = detail; if (!d?.audio || audioFor !== d.id || !Number.isFinite(audio.duration)) return;
    if (Math.abs((d.audio.duration || 0) - audio.duration) > 1) { d.audio.duration = Math.round(audio.duration * 10) / 10; void call(`${REC_API}/${d.id}`, {duration: d.audio.duration}).then(() => loadList()).catch(() => {}); }
  });
  function tick({force = false} = {}) {
    paintPlayer();
    if (playing()) maybeApply(activeIndex(detail.events, position()), {force});
  }
  // "TTS·효과음 정지"(방송 이벤트 칸)도 녹화본을 멈춘다.
  addEventListener('jun-stop-sounds', () => { if (!audio.paused) audio.pause(); });
  // 라콜 방송 모드가 되면(이 탭이 감춰진다) 틀던 녹화본도 멈춘다
  addEventListener('jun-livecall-mode', (event) => { if (event?.detail?.mode === 'livecall' && !audio.paused) audio.pause(); });

  // ── 녹화본 붙이기 ──
  function sendAudio(id, file, duration, onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${REC_API}/${id}/audio?name=${encodeURIComponent(file.name || '')}&duration=${encodeURIComponent(String(duration || 0))}`);
      xhr.setRequestHeader('Content-Type', 'application/octet-stream');
      xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress?.(e.loaded / e.total); };
      xhr.onload = () => { let d = {}; try { d = JSON.parse(xhr.responseText || '{}'); } catch {} if (xhr.status >= 200 && xhr.status < 300) resolve(d); else reject(Object.assign(Error(d.error || '녹화본을 붙이지 못했어요.'), {status: xhr.status, code: d.code})); };
      xhr.onerror = () => reject(Error('녹화본을 붙이지 못했어요. 다시 시도해 주세요.'));
      xhr.send(file);
    });
  }
  async function attach(file) {
    const d = detail; if (!d || uploading) return;
    const problem = audioProblem(file, limits.audio);
    if (problem) return toast(problem);
    if (d.audio && !await confirmAction(`붙여 둔 녹화본(${d.audio.name})을 이 파일로 바꿀까요?`)) return;
    if (audioFor === d.id) unloadAudio();
    uploading = {id: d.id, name: file.name, pct: 0}; paintAudio();
    try {
      const dur = await probeDuration(file);
      await sendAudio(d.id, file, dur, (p) => { if (uploading) { uploading.pct = Math.round(p * 100); paintUpload(); } });
      toast('녹화본을 붙였어요. ▶ 를 눌러 틀어 보세요.');
    } catch (error) { toast(error.message); }
    finally { uploading = null; detailSig = ''; await loadDetail(d.id); void loadList(); }
  }

  // ── 이름·시작 맞추기·지우기 ──
  async function rename() {
    const d = detail; if (!d) return;
    const name = await askName('이 녹화방송의 이름을 적어 주세요. (비우면 방송 제목을 써요)', d.name || d.title || '');
    if (name === null) return;
    try { const r = await call(`${REC_API}/${d.id}`, {name: [...String(name).trim()].slice(0, REC_UI_LIMITS.name).join('')}); if (detail?.id === d.id) { detail.name = r.name; paintHead(); } void loadList(); }
    catch (error) { toast(error.message); }
  }
  async function remove() {
    const d = detail; if (!d) return;
    if (!await confirmAction(`‘${displayName(d)}’ 녹화방송을 지울까요?\n배경 기록과 붙여 둔 녹화본 사본이 함께 지워져요. (내 PC의 원래 녹화본 파일은 그대로예요)`)) return;
    try {
      if (audioFor === d.id) unloadAudio();
      await call(`${REC_API}/${d.id}/delete`, {confirm: d.id});
      selId = null; detail = null; detailSig = ''; paintDetail(); notify(); toast('녹화방송을 지웠어요.');
    } catch (error) { toast(error.message); }
    void loadList();
  }
  function setOffset(ms) {
    const d = detail; if (!d) return;
    d.offsetMs = clampOffset(ms, limits.offsetMs ?? REC_UI_LIMITS.offsetMs);
    seekAt = Date.now();
    if (ui.offsetInput && document.activeElement !== ui.offsetInput) ui.offsetInput.value = String(d.offsetMs / 1000);
    if (ui.offsetText) ui.offsetText.textContent = offsetText(d.offsetMs);
    paintTicks(); tick();
    clearTimeout(offsetTimer);
    offsetTimer = setTimeout(() => void call(`${REC_API}/${d.id}`, {offsetMs: d.offsetMs}).catch((error) => toast(error.message)), 600);
  }

  // ── 그리기 ──
  function paintBanner() {
    const live = isLive();
    banner.dataset.tone = live ? 'live' : 'rehearsal';
    fill(banner, h('b', {class: 'cue-chip', text: live ? 'LIVE' : '리허설'}), h('span', {text: live ? REC_TEXT.live : REC_TEXT.rehearsal}));
    // 틀 방송을 고르기 전에는 띠를 숨긴다(2026-11-07 화면 정리 — 고르기 전에는 맨 위 안내가 같은 일을 한다)
    banner.hidden = !selId;
    // 라콜: 방송 중이면 엔진 상태의 모드, 방송 전이면 방송 전 상자에서 고른 모드
    const mode = status?.broadcast?.mode === 'livecall' && status.broadcast.state !== 'idle' ? 'livecall' : live ? '' : prepMode;
    lcNote.hidden = !recordingModeNote(mode);
    const hints = pcSoundHints({settings: status?.inputMixer?.settings, hasAudio: Boolean(detail?.audio), mode});
    warn.hidden = !hints.warn;
    single.hidden = !hints.single;
  }
  function paintList() {
    const sig = JSON.stringify([selId, loadError, list.map((e) => [e.id, e.name, e.title, e.changes, e.audio?.file, e.live, e.endedAt, e.live ? 0 : e.length])]);
    if (sig === listSig) { for (const row of listBox.querySelectorAll('.rec-item.live')) { const e = list.find((x) => String(x.id) === row.dataset.id); const meta = row.querySelector('.rec-item-len'); if (e && meta) meta.textContent = lengthText(e.length); } return; }
    listSig = sig;
    const rows = list.map((e) => h('li', {}, h('button', {type: 'button', class: `rec-item${e.id === selId ? ' on' : ''}${e.live ? ' live' : ''}`, dataset: {id: String(e.id)}, 'aria-pressed': String(e.id === selId), onclick: () => void select(e.id)},
      h('span', {class: 'rec-item-when', text: kstWhen(e.startedAt)}),
      h('strong', {class: 'rec-item-name', text: displayName(e)}),
      h('span', {class: 'rec-item-meta'}, e.live ? h('b', {class: 'rec-rec', text: '● 기록 중'}) : null, h('span', {class: 'rec-item-len', text: lengthText(e.length)}), h('span', {text: `배경 ${e.changes}번`}),
        h('span', {class: `rec-tag${e.audio ? ' ok' : ''}`, text: e.audio ? '🎧 녹화본' : '녹화본 없음'})))));
    fill(listBox, h('div', {class: 'rec-list-head'}, h('h4', {text: '녹화된 방송'}), h('span', {class: 'hint', text: list.length ? `${list.length}개` : ''})),
      loadError ? h('p', {class: 'hint rec-error', text: loadError}) : null,
      list.length ? h('ul', {class: 'rec-list'}, rows) : h('p', {class: 'hint rec-empty', text: REC_TEXT.empty}));
  }
  function paintHead() {
    const d = detail; if (!d || !ui.headName) return;
    ui.headName.textContent = displayName(d);
    ui.headMeta.textContent = [kstWhen(d.startedAt), lengthText(d.length), `배경 ${d.events.length}번`, d.steps?.length ? `콘텐츠 단계 ${d.steps.length}번` : '', d.title && d.name ? `방송 제목 ‘${d.title}’` : ''].filter(Boolean).join(' · ');
  }
  function paintDetail() {
    paintBanner();
    intro.hidden = Boolean(selId);
    ui = {}; shown = -2;
    // 고른 방송이 없을 때 빈 칸만 남지 않게 한 줄 안내(녹화된 방송이 아직 없으면 방송 뒤에 무엇을 할 수 있는지)
    if (!selId) { fill(detailBox, h('div', {class: 'rec-pick'}, h('p', {class: 'hint', text: list.length ? '왼쪽에서 다시 틀 방송을 골라 주세요.' : '방송이 끝나면 여기에서 녹화본을 붙여 그때 배경 그대로 다시 틀 수 있어요.'}))); return; }
    if (!detail) { fill(detailBox, h('p', {class: 'hint rec-pick', text: '불러오는 중이에요…'})); return; }
    const d = detail, same = sameLive();
    ui.headName = h('h4', {class: 'rec-name'}); ui.headMeta = h('p', {class: 'hint rec-meta'});
    const head = h('div', {class: 'rec-head'}, h('div', {class: 'rec-head-text'}, ui.headName, ui.headMeta),
      h('div', {class: 'rec-head-actions'}, btn('이름 바꾸기', () => void rename()), btn('지우기', () => void remove(), 'secondary cue-danger', {disabled: d.live, title: d.live ? '방송이 끝난 뒤에 지울 수 있어요' : ''})));
    ui.audioBox = h('div', {class: 'rec-audio-wrap'});
    // 시작 맞추기
    ui.offsetInput = h('input', {type: 'number', class: 'rec-offset-input', step: '0.5', value: String(offset() / 1000), 'aria-label': '시작 맞추기(초)',
      onchange: () => setOffset(Number(ui.offsetInput.value) * 1000)});
    ui.offsetText = h('b', {class: 'rec-offset-now', text: offsetText(offset())});
    const nudge = (ms) => setOffset(offset() + ms);
    const offsetBox = h('div', {class: 'rec-offset'}, h('span', {class: 'rec-label', text: '시작 맞추기'}),
      h('div', {class: 'rec-offset-ctl'}, btn('−5초', () => nudge(-5000)), btn('−0.5초', () => nudge(-500)), ui.offsetInput, h('span', {class: 'rec-unit', text: '초'}), btn('+0.5초', () => nudge(500)), btn('+5초', () => nudge(5000)), ui.offsetText),
      h('span', {class: 'hint rec-offset-hint', text: REC_TEXT.offsetHint}));
    // 무대(지금 배경) + 재생
    ui.screen = h('div', {class: 'rec-screen'});
    ui.now = h('strong', {class: 'rec-now'}); ui.nowSrc = h('span', {class: 'rec-src'});
    ui.next = h('p', {class: 'rec-next'}); ui.apply = h('p', {class: 'rec-apply'});
    ui.push = btn('이 배경 지금 방송에 내보내기', () => void pushNow(), 'secondary rec-push', {hidden: true});
    const stage = h('div', {class: 'rec-stage'}, ui.screen, h('div', {class: 'rec-stage-info'}, h('span', {class: 'rec-stage-label', text: '지금 배경'}), h('div', {class: 'rec-now-row'}, ui.now, ui.nowSrc), ui.next, ui.apply, ui.push));
    ui.play = h('button', {type: 'button', class: 'cue-play rec-play', text: '▶', 'aria-label': '재생', onclick: () => togglePlay()});
    ui.seek = h('input', {type: 'range', class: 'rec-seek-input', min: '0', max: '1', step: 'any', value: '0', 'aria-label': '녹화본 위치', oninput: () => seekTo(Number(ui.seek.value)),
      onpointerdown: () => { dragging = true; }});
    ui.fill = h('span', {class: 'rec-seek-fill'}); ui.ticks = h('div', {class: 'rec-ticks', 'aria-hidden': 'true'});
    ui.time = h('span', {class: 'rec-time'});
    ui.player = h('div', {class: 'rec-player'}, ui.play, h('div', {class: 'rec-seek'}, h('div', {class: 'rec-seek-track'}, ui.fill), ui.ticks, ui.seek), ui.time);
    ui.playNote = h('p', {class: 'hint rec-play-note'});
    // 타임라인(배경 + 콘텐츠 단계, 시각 순서)
    const rows = [...d.events.map((e, i) => ({t: e.t, kind: 'bg', i, e})), ...(d.steps ?? []).map((s) => ({t: s.t, kind: 'step', s}))].sort((a, b) => a.t - b.t || (a.kind === 'step' ? -1 : 1));
    ui.rows = [];
    const items = rows.map((r) => {
      if (r.kind === 'step') return h('li', {class: 'rec-chapter'}, h('span', {class: 'rec-row-time', text: hms(r.t)}), h('span', {class: 'rec-chapter-text', text: `📌 ${r.s.sheetName ? `${r.s.sheetName} · ` : ''}${r.s.index + 1}번 ${r.s.title || '단계'}`}));
      const e = r.e;
      const row = h('button', {type: 'button', class: 'rec-row', dataset: {i: String(r.i)}, onclick: () => seekToEvent(r.i)},
        h('span', {class: 'rec-row-time', text: hms(e.t)}),
        h('span', {class: 'rec-thumb'}, e.file ? h('img', {src: mediaUrl(e.file, true), alt: '', loading: 'lazy', decoding: 'async'}) : h('span', {class: 'rec-thumb-none', text: '사진\n없음'})),
        h('span', {class: 'rec-row-label', text: e.label || '배경'}),
        h('span', {class: 'rec-src', text: SOURCE_TEXT[e.source] ?? ''}));
      ui.rows[r.i] = row;
      return h('li', {}, row);
    });
    const timeline = h('div', {class: 'rec-timeline-box'}, h('h5', {text: '배경이 바뀐 때'}),
      items.length ? h('ol', {class: 'rec-timeline'}, items) : h('p', {class: 'hint', text: '이 방송에서는 배경이 바뀌지 않았어요.'}));
    fill(detailBox, head, same ? h('p', {class: 'cue-warn rec-note', text: REC_TEXT.sameLive}) : null, ui.audioBox, offsetBox, stage, ui.player, ui.playNote, timeline);
    paintHead(); paintAudio(); paintTicks(); paintPlayer(); paintApply();
    if (same) ui.player.hidden = offsetBox.hidden = ui.audioBox.hidden = true;
  }
  function paintAudio() {
    const d = detail; if (!d || !ui.audioBox) return;
    const input = h('input', {type: 'file', accept: 'audio/*,video/mp4,.mp3,.m4a,.mp4,.aac,.wav,.ogg,.oga,.opus,.flac', hidden: true, onchange: () => { const f = input.files?.[0]; input.value = ''; if (f) void attach(f); }});
    const busy = uploading?.id === d.id;
    const pick = btn(d.audio ? '다른 파일로 바꾸기' : '파일 고르기', () => input.click(), d.audio ? 'secondary' : 'primary', {disabled: Boolean(uploading)});
    ui.upload = busy ? h('div', {class: 'rec-upload'}, h('div', {class: 'rec-upload-bar'}, h('span', {})), h('span', {class: 'hint rec-upload-text'})) : null;
    const box = h('div', {class: `rec-audio${d.audio ? '' : ' empty'}`},
      h('span', {class: 'rec-audio-icon', 'aria-hidden': 'true', text: '🎧'}),
      d.audio ? h('div', {class: 'rec-audio-text'}, h('strong', {text: d.audio.name}), h('span', {class: 'hint', text: `${sizeText(d.audio.size)}${d.audio.duration ? ` · ${clock(d.audio.duration)}` : ''} · 붙여 둔 사본을 틀어요(원래 파일은 그대로)`}))
        : h('div', {class: 'rec-audio-text'}, h('strong', {text: '녹화본을 붙여 주세요'}), h('span', {class: 'hint', text: '내가 녹음·녹화한 파일을 여기에 끌어다 놓거나 고르세요 · MP3·M4A(MP4)·WAV·OGG·FLAC, 2GB까지'})),
      pick, input, ui.upload);
    box.addEventListener('dragover', (e) => { if ([...(e.dataTransfer?.types ?? [])].includes('Files')) { e.preventDefault(); box.classList.add('drop-over'); } });
    box.addEventListener('dragleave', () => box.classList.remove('drop-over'));
    box.addEventListener('drop', (e) => { e.preventDefault(); box.classList.remove('drop-over'); const f = e.dataTransfer?.files?.[0]; if (f) void attach(f); });
    fill(ui.audioBox, box);
    paintUpload();
  }
  function paintUpload() {
    if (!ui.upload || !uploading) return;
    ui.upload.querySelector('.rec-upload-bar span').style.width = `${uploading.pct}%`;
    ui.upload.querySelector('.rec-upload-text').textContent = `붙이는 중 ${uploading.pct}% · ${uploading.name} (끝날 때까지 이 창을 닫지 마세요)`;
  }
  function paintTicks() {
    if (!ui.ticks || !detail) return;
    fill(ui.ticks, tickMarks(detail.events, offset(), duration()).map(({i, pct}) => { const s = h('span', {class: 'rec-tick', dataset: {i: String(i)}}); s.style.left = `${pct}%`; return s; }));
    ui.ticksFor = duration();
  }
  function paintPlayer() {
    const d = detail; if (!d || !ui.play) return;
    const same = sameLive(), dur = duration(), pos = position(), on = playing();
    const sec = d.audio && audioFor === d.id ? audio.currentTime || 0 : audioSec(pos, offset());
    if (Math.abs((ui.ticksFor ?? 0) - dur) > 0.5) paintTicks();
    ui.play.disabled = !d.audio || same;
    ui.play.textContent = on ? '❚❚' : '▶'; ui.play.classList.toggle('playing', on); ui.play.setAttribute('aria-label', on ? '일시정지' : '재생');
    ui.seek.max = String(dur || 1); ui.seek.disabled = !d.audio || same || audioFor !== d.id;
    if (!dragging) ui.seek.value = String(Math.min(sec, dur || sec));
    ui.fill.style.width = dur ? `${Math.min(100, (sec / dur) * 100)}%` : '0%';
    ui.time.textContent = `${clock(sec)} / ${dur ? clock(dur) : '-:--'}`;
    ui.playNote.textContent = same ? '' : !d.audio ? REC_TEXT.noAudio : isLive() ? (on ? '틀고 있어요 · 배경이 바뀔 때마다 방송 배경도 바꿔요.' : '▶ 를 누르면 지금 자리의 배경부터 방송에 내보내요.') : '리허설 · 이 PC에서만 보여 주고 들려줘요.';
    const idx = activeIndex(d.events, pos);
    if (idx !== shown) {
      shown = idx;
      const e = d.events[idx];
      ui.screen.dataset.state = isLive() && !same ? 'live' : 'rehearsal';
      fill(ui.screen, e?.file ? h('img', {src: mediaUrl(e.file), alt: e.label || '배경'}) : h('span', {class: 'rec-screen-none', text: e ? '이 배경은 사진을 남기지 못했어요' : d.events.length ? '첫 배경 전이에요' : '배경 기록이 없어요'}));
      ui.now.textContent = e ? e.label || '배경' : '—';
      ui.nowSrc.textContent = e ? SOURCE_TEXT[e.source] ?? '' : '';
      ui.nowSrc.hidden = !e;
      for (const [i, row] of ui.rows.entries()) if (row) { row.classList.toggle('on', i === idx); row.setAttribute('aria-current', i === idx ? 'true' : 'false'); }
      for (const t of ui.ticks.children) t.classList.toggle('on', Number(t.dataset.i) === idx);
      // 틀고 있으면 지금 줄이 보이게 — 타임라인 칸 안에서만 굴린다(방송 설정 칸 전체를 끌고 가지 않게)
      const row = ui.rows[idx], box = row?.closest('.rec-timeline');
      if (on && row && box && (row.offsetTop < box.scrollTop || row.offsetTop + row.offsetHeight > box.scrollTop + box.clientHeight)) box.scrollTop = Math.max(0, row.offsetTop - box.clientHeight / 3);
    }
    const nx = nextChange(d.events, pos);
    ui.next.textContent = nx ? `다음 배경까지 ${clock(nx.wait / 1000)} · ${nx.event.label || '배경'}` : d.events.length && idx >= 0 ? '마지막 배경이에요' : '';
    ui.push.hidden = !(isLive() && !same && !on && idx >= 0);
  }
  function paintApply() {
    if (!ui.apply) return;
    const a = applyState && detail && applyState.id === detail.id ? applyState : null;
    const label = a ? detail.events[a.index]?.label || '배경' : '';
    ui.apply.className = `rec-apply${a ? ` ${a.state}` : ''}`;
    ui.apply.textContent = !a || !isLive() ? '' : a.state === 'pending' ? `방송 배경을 ‘${label}’(으)로 바꾸는 중…` : a.state === 'ok' ? `방송 배경: ‘${label}’` : a.state === 'skipped' ? '더 새 배경을 내보내느라 건너뛰었어요' : `방송 배경을 바꾸지 못했어요: ${a.error}`;
  }

  // ── 키: Space = 재생/멈춤(이 칸에 손이 있을 때) ──
  container.addEventListener('keydown', (event) => {
    if (!visible || document.querySelector('dialog[open]') || !spaceKey(event)) return;
    event.preventDefault();
    if (!event.repeat) togglePlay();
  });
  container.addEventListener('keyup', (event) => { if (spaceKey(event)) event.preventDefault(); });
  container.addEventListener('pointerdown', (event) => { if (!isTyping(event.target) && !container.contains(document.activeElement)) container.focus({preventScroll: true}); });

  // ── 송출 상태(1초마다 app.js 가 보낸다) ──
  addEventListener('jun-input-status', (event) => {
    status = event.detail;
    const live = isLive();
    if (wasLive && !live) {
      // 방송이 끝나면 방송에 틀던 녹화본을 멈춘다.
      if (playing()) { audio.pause(); toast('방송이 끝나 녹화본을 멈췄어요.'); }
      applyState = null; sent = {key: null, index: -1};
    }
    if (live !== wasLive) { wasLive = live; shown = -2; notify(); if (visible) void loadList().then(() => { if (selId) void loadDetail(); }); }
    paintBanner();
    if (detail) { paintPlayer(); paintApply(); }
  });

  function show() {
    visible = true;
    void loadList().then(() => { if (!selId && list.length) void select((list.find((e) => !e.live) ?? list[0]).id); else if (selId) void loadDetail(); });
    clearInterval(listTimer); clearInterval(detailTimer);
    // 보이는 동안: 목록 10초마다, 지금 적는 방송을 보고 있으면 타임라인 5초마다
    listTimer = setInterval(() => { if (!document.hidden) void loadList(); }, 10000);
    detailTimer = setInterval(() => { if (!document.hidden && detail?.live) void loadDetail(); }, 5000);
    paintBanner();
  }
  function hide() { visible = false; clearInterval(listTimer); clearInterval(detailTimer); listTimer = detailTimer = null; }
  modeWatchers.add(paintBanner);
  paintList(); paintDetail();
  container.recView = {show, hide, stop: () => audio.pause(), reload: () => loadList(), get playing() { return playing(); }};
  return container.recView;
}

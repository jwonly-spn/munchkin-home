import {markMenu,preview as previewPlan} from './plan-ui.js';
import {passView,PASS_VIEW_MS} from './pass-ui.js';
// 콘텐츠 미리설정(송출 창 · 방송 설정 › 콘텐츠 미리설정, 2026-10-09).
// 방송 전에 "콘텐츠"(예: 공포라디오)를 PPT처럼 단계별로 준비해 두고, 방송 중에는 단계를 한 번 눌러
// 배경 사진·채팅·녹음을 한꺼번에 내보낸다.
//  - 준비하기: 사진 여러 장을 끌어다 놓으면 파일 이름 순서대로 단계가 생긴다(이름이 같은 녹음은 그 단계에 붙는다).
//    배경 목록에서 고르기, 끌어서 순서 바꾸기, 끼워 넣기·복제·지우기(되돌리기), 녹음 끌어다 놓기, 미리 듣기. 저절로 저장.
//  - 진행하기: 가운데 큰 화면 + 아래 필름 줄. 단계를 누르면 그 단계가 가운데로 오고 방송에 나간다.
//    방송 전에는 "리허설"(스푼에 보내지 않고 이 PC에서만 보여 주고 들려줌). ← → 이전·다음, Space 재생/일시정지.
//  - 녹음은 이 PC 스피커로 재생한다 → 송출의 "PC 소리 함께 송출"(또는 루프백 장치)로 방송에 들어간다(봇 TTS·효과음과 같은 길).
// 엔진 쪽은 src/cue-store.mjs(/api/cue…). 봇 프로그램 설치본에는 이 파일이 없다(tools/strip-lists.mjs).
// 맨 위에서는 화면이 있을 때만 만든다(시험에서 그냥 불러올 수 있게 — 아래 순수 함수들).
// 2026-10-14 대본 진행: 대본 붙여 넣어 단계 만들기, 단계마다 대본·목표 시간·스푼 투표함, 콘텐츠마다 소리 단추판(BGM·효과음),
//  진행하기의 큰 대본·진행 시간(계획보다 늦음/빠름)·투표 열기/결과/끝내기, 제목 글자 카드(배경).
import {confirmAction, askName} from './dialogs.js';
import {showPcSound} from './studio-program.js';
import {parseScript, scriptBlocks, scriptSummary, splitTitle, schedule, diffText, htmlToScript, cueAction, scriptCues, nextCue, soundLabels} from './cue-script.js';
// 녹화방송(2026-10-14): 세 번째 탭 — 화면은 모두 recording-ui.js 가 그린다(아래 modeRec·recBox 만 여기서 잇는다).
import {mountRecording} from './recording-ui.js';

export const API = '/api/cue';
export const CUE_TEXT = Object.freeze({
  rehearsal: '리허설 · 방송 전이에요. 누르면 이 PC에서만 보여 주고 들려줘요. 스푼에는 아무것도 보내지 않아요.',
  live: '방송 중 · 단계를 누르면 배경 사진과 채팅이 바로 방송에 나가요.',
  // 끌어다 놓는 방법은 바로 아래 놓는 칸에 적혀 있어 여기서는 저장만 말한다(2026-11-07 같은 말 두 번 빼기)
  edit: '고친 내용은 저절로 저장돼요.',
  pcOff: 'PC 소리를 방송에 보내지 않고 있어서 녹음이 청취자에게 들리지 않아요.',
  single: '녹음은 이 PC 스피커로 재생돼요. 오디오 입력(루프백 장치)이 PC 소리를 받아야 방송에 들어가요.',
  previewLive: '방송 중에는 미리 듣기 소리도 방송에 들어가요. 방송 전에 들어 보세요.'
});
export const AUDIO_EXTS = Object.freeze(['mp3', 'm4a', 'aac', 'wav', 'ogg', 'oga', 'opus', 'flac']);
export const IMAGE_EXTS = Object.freeze(['jpg', 'jpeg', 'png', 'webp']);
export const UI_LIMITS = Object.freeze({audio: 500 * 1024 * 1024, image: 50 * 1024 * 1024, chat: 200, title: 40, memo: 300, name: 30, steps: 100, sheets: 30,
  script: 10000, scriptTotal: 60000, minutes: 600, pads: 12, padLabel: 20, pollTitle: 100, pollItem: 50, pollItems: 5, photos: 30, photoLabel: 20});

// ── 순수 함수(시험한다) ──
export const extOf = (name) => { const s = String(name ?? ''), i = s.lastIndexOf('.'); return i < 0 ? '' : s.slice(i + 1).toLowerCase(); };
export const stemOf = (name) => { const s = String(name ?? '').split(/[\\/]/).pop(), i = s.lastIndexOf('.'); return (i > 0 ? s.slice(0, i) : s).trim(); };
// 파일 이름 → 단계 이름: 순서를 맞추려고 붙인 앞 번호(01 · 01_ · 1.)는 뗀다(순서는 파일 이름 그대로 정한다).
export const titleFromName = (name, max = 40) => [...(stemOf(name).replace(/^\d{1,3}(?:\s*[-_.)\]]\s*|\s+)/, '').trim() || stemOf(name))].slice(0, max).join('');
export function fileKind(file) {
  const type = String(file?.type ?? '').toLowerCase(), ext = extOf(file?.name);
  if (/^image\/(jpeg|png|webp)$/.test(type) || IMAGE_EXTS.includes(ext)) return 'image';
  if (type.startsWith('audio/') || AUDIO_EXTS.includes(ext)) return 'audio';
  return null;
}
export const byName = (a, b) => String(a?.name ?? a).localeCompare(String(b?.name ?? b), 'ko', {numeric: true, sensitivity: 'base'});
// 끌어다 놓은 파일 → 단계 묶음. 사진마다 단계 하나(파일 이름 순서), 이름이 같은 녹음은 그 단계에, 짝 없는 녹음은 녹음만 든 단계.
export function groupDrop(files) {
  const list = [...(files ?? [])], groups = new Map();
  let skipped = 0;
  for (const file of list.sort(byName)) {
    const kind = fileKind(file);
    if (!kind) { skipped++; continue; }
    const key = stemOf(file.name).toLowerCase();
    if (!groups.has(key)) groups.set(key, {stem: stemOf(file.name), image: null, audio: null});
    const g = groups.get(key);
    if (g[kind]) groups.set(`${key}\u0000${groups.size}`, {stem: stemOf(file.name), image: kind === 'image' ? file : null, audio: kind === 'audio' ? file : null});
    else g[kind] = file;
  }
  return {groups: [...groups.values()].sort((a, b) => byName(a.stem, b.stem)), skipped};
}
// 진행하기의 키: ← → 이전·다음, Space 재생/일시정지. 글자를 쓰는 칸·조합 키·누르고 있기(화살표)는 넘긴다.
export function isTypingTarget(el) {
  if (!el) return false;
  const tag = String(el.tagName ?? '').toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true;
}
export function keyAction(event) {
  if (!event || event.altKey || event.ctrlKey || event.metaKey || event.isComposing || isTypingTarget(event.target)) return null;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') return event.repeat ? null : event.key === 'ArrowLeft' ? 'prev' : 'next';
  if (event.key === ' ' || event.code === 'Space' || event.key === 'Spacebar') return 'toggle';
  return null;
}
// 대본 진행 키(2026-10-14): Enter = 다음 신호, 1~9·0 = 소리 단추, Shift+1~9 = 이 단계 사진(자판 위치로 — 한글 자판에서도 같다).
// 단추·링크에 손이 가 있을 때의 Enter 는 그 단추가 눌리게 넘긴다.
export function runKey(event) {
  if (!event || event.altKey || event.ctrlKey || event.metaKey || event.isComposing || isTypingTarget(event.target) || event.repeat) return null;
  const tag = String(event.target?.tagName ?? '').toUpperCase();
  if (event.key === 'Enter' && !event.shiftKey) return ['BUTTON', 'A', 'SUMMARY'].includes(tag) ? null : {type: 'cue'};
  const m = /^Digit(\d)$/.exec(String(event.code ?? '')) ?? /^Numpad(\d)$/.exec(String(event.code ?? ''));
  if (!m) return null;
  const n = Number(m[1]) || 10;
  return event.shiftKey ? (n <= 9 ? {type: 'photo', n} : null) : {type: 'pad', n};
}
// 단계에 들어갈 때 소리: 바로 재생이면 틀고(앞 소리는 멈춤), 재생 단추로면 큰 ▶ 가 이 녹음을 가리킨다(앞 소리는 계속).
export function enterAudio(step, missing = new Set()) {
  if (!step?.audio?.file || missing.has(step.audio.file)) return 'none';
  return step.audioMode === 'auto' ? 'play' : 'ready';
}
// 다음·이전 단계(아직 아무 단계도 안 나갔으면 다음 = 첫 단계)
export function neighbor(steps, currentId, dir) {
  if (!steps?.length) return null;
  const at = steps.findIndex((s) => s.id === currentId);
  if (at < 0) return steps[0].id;
  return steps[Math.max(0, Math.min(steps.length - 1, at + (dir === 'prev' ? -1 : 1)))].id;
}
// 방송 중 다음·이전(2026-10-09): 지금 나간 단계가 없으면(방송을 다시 켬·나간 단계를 지움) 이 콘텐츠에서 마지막으로 낸 단계(last = {stepId, index})
// 다음부터 이어 간다(이전 = 그 단계 다시). 지운 단계면 그 자리(index)의 단계. 그것도 모르면 {ask: true} — 화면이 "1번부터 할까요?"라고 묻는다.
export function stepTarget(steps, {current = null, last = null} = {}, dir = 'next') {
  if (!steps?.length) return null;
  if (current && steps.some((s) => s.id === current)) return {id: neighbor(steps, current, dir)};
  if (last) {
    const at = steps.findIndex((s) => s.id === last.stepId);
    if (at >= 0) return {id: steps[dir === 'prev' ? at : Math.min(steps.length - 1, at + 1)].id, resumed: true};
    if (Number.isSafeInteger(last.index) && last.index >= 0) return {id: steps[Math.max(0, Math.min(steps.length - 1, dir === 'prev' ? last.index - 1 : last.index))].id, resumed: true};
  }
  return {id: steps[0].id, ask: true};
}
// 지금 나간 단계의 배경 결과 한 줄(상태 → [색, 글]).
export function backgroundResult(bg) {
  const st = bg?.state;
  if (st === 'ok') return ['ok', '바꿨어요'];
  if (st === 'error') return ['bad', bg.error];
  if (st === 'pending') return ['wait', '바꾸는 중…'];
  if (st === 'replaced') return ['soft', `지금은 다른 배경이에요${bg.by ? ` (${bg.by})` : ''} · 다시 내보낼 수 있어요`];
  if (st === 'skipped') return ['soft', '다음 단계를 눌러 이 배경은 건너뛰었어요'];
  return ['wait', '기다리는 중'];
}
export function clock(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
}
export const sizeText = (bytes) => bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toFixed(1)}GB` : bytes >= 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024 / 1024))}MB` : `${Math.max(1, Math.round((Number(bytes) || 0) / 1024))}KB`;
export function newId() {
  const c = globalThis.crypto;
  return c?.randomUUID ? c.randomUUID().replace(/-/g, '').slice(0, 20) : Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
}
export const blankStep = (over = {}) => ({id: newId(), title: '', memo: '', chat: '', image: null, audio: null, audioMode: 'button', volume: 100, script: '', minutes: 0, poll: null, photos: [], ...over});
export const blankPad = (over = {}) => ({id: newId(), label: '', audio: null, loop: false, volume: 80, ...over});
export function copySheet(sheet, name) { return {id: newId(), name, steps: sheet.steps.map((s) => ({...structuredClone(s), id: newId()})), pads: (sheet.pads ?? []).map((p) => ({...structuredClone(p), id: newId()}))}; }
// 투표 선택지 칸(한 줄에 하나) → 선택지 목록. 빈 줄은 빼고, 한 줄 50자·5개까지. extra: 5개를 넘어 쓰지 않는 줄 수
export function pollItemsOf(text, limits = UI_LIMITS) {
  const lines = String(text ?? '').split('\n').map((x) => [...x.trim()].slice(0, limits.pollItem).join('')).filter(Boolean);
  return {items: lines.slice(0, limits.pollItems), extra: Math.max(0, lines.length - limits.pollItems)};
}
// 투표를 열 수 없는 까닭(열 수 있으면 '')
export function pollProblem(poll, limits = UI_LIMITS) {
  if (!poll?.title?.trim()) return '투표 질문을 적어 주세요.';
  const items = (poll.items ?? []).map((x) => String(x).trim()).filter(Boolean);
  if (items.length < 2) return '선택지를 2개 이상 적어 주세요.';
  if (items.length > limits.pollItems) return `선택지는 ${limits.pollItems}개까지예요.`;
  if (new Set(items).size !== items.length) return '선택지가 서로 달라야 해요.';
  return '';
}
// 단계의 목표 시간 입력(분) → 0~600 정수
export const minutesOf = (value) => Math.max(0, Math.min(UI_LIMITS.minutes, Math.round(Number(value) || 0)));
// 대본 붙여 넣기 결과 → 새 단계들(콘텐츠 하나 안에 다 들어가는지 함께 본다)
export function stepsFromScript(parsed, {room = UI_LIMITS.steps, scriptRoom = UI_LIMITS.scriptTotal} = {}) {
  const steps = (parsed?.steps ?? []).slice(0, Math.max(0, room)).map((s) => blankStep({title: s.title, chat: s.chat ?? '', script: s.script ?? '', minutes: minutesOf(s.minutes),
    poll: s.poll ? {title: s.poll.title ?? '', items: (s.poll.items ?? []).slice(0, UI_LIMITS.pollItems), mode: 'button'} : null}));
  const chars = steps.reduce((n, s) => n + s.script.length, 0);
  return {steps, dropped: Math.max(0, (parsed?.steps?.length ?? 0) - steps.length), chars, tooLong: chars > scriptRoom};
}
// 투표 결과 줄: 스푼이 준 투표(표 수 포함)가 있으면 그것, 없으면 미리설정한 선택지(표 수 없음)
export function pollRowsOf(data, items = []) {
  const list = Array.isArray(data?.items) ? data.items : Array.isArray(data?.result) ? data.result : null;
  if (!list) return (items ?? []).map((name) => ({name: String(name), count: null}));
  return list.map((item) => {
    const raw = typeof item === 'string' ? null : item?.count ?? item?.vote_count ?? item?.votes;
    const count = typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 ? raw : typeof raw === 'string' && /^\d{1,9}$/.test(raw.trim()) ? Number(raw.trim()) : null;
    return {name: typeof item === 'string' ? item : String(item?.name ?? item?.title ?? '선택지'), count};
  });
}
export function clockMin(minutes) { const m = Math.max(0, Math.round(Number(minutes) || 0)); return m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}` : `${m}분`; }
export function moveItem(list, from, to) {
  const out = [...list];
  if (from < 0 || from >= out.length) return out;
  const [item] = out.splice(from, 1);
  out.splice(Math.max(0, Math.min(out.length, to)), 0, item);
  return out;
}
// 넣을 수 있는 파일인가(엔진도 다시 본다). → 안 되면 까닭
export function fileProblem(file, kind, limits = UI_LIMITS) {
  if (kind === 'image' && file.size > limits.image) return `사진은 하나에 ${sizeText(limits.image)}까지 넣을 수 있어요. (${file.name})`;
  if (kind === 'audio' && file.size > limits.audio) return `녹음 파일은 하나에 ${sizeText(limits.audio)}까지 넣을 수 있어요. (${file.name})`;
  if (!file.size) return `빈 파일이에요. (${file.name})`;
  return '';
}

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
// 비어 있는 칸(null·false)은 빼고 채운다(replaceChildren 은 null 을 글자로 넣는다).
const fill = (el, ...kids) => el.replaceChildren(...kids.flat(3).filter((k) => k !== null && k !== undefined && k !== false));
const btn = (text, onclick, cls = 'secondary', extra = {}) => h('button', {type: 'button', class: cls, text, onclick, ...extra});
// 그림 문자(📜🖼🗳🔊🔁💬🔔🎵📁🔒⏱) 대신 송출 다른 곳과 같은 선 아이콘(2026-12-06 1.0.0 다듬기 아이콘1).
//  모양은 studio-layout.js 의 icon()(16칸·1.5px 선) 그대로 — 사진·채팅은 TAB_ICONS, 소리는 VIEWER_ICONS 와 같은 그림.
//  화면에 보이는 자리만 바꾼다: 대본에 넣는 [사진]·[BGM]·[효과음] 값, 채팅으로 나가는 글, 저장되는 값은 그대로.
export const CUE_ICON_PATHS = Object.freeze({
  script: '<path d="M4 2.5h5.5L12 5v8.5H4z"/><path d="M9.5 2.5V5H12M6 8h4M6 10.5h4"/>',
  photo: '<rect x="2.5" y="3" width="11" height="10" rx="1"/><path d="M2.5 11l3-3 2.5 2.5L10.5 8l3 3"/>',
  poll: '<path d="M2.5 9.5h11v4h-11z"/><path d="M5 9.5V3h6v6.5"/><path d="M6.8 5.5h2.4"/>',
  sound: '<path d="M2.5 6v4h2.5l3.5 3V3L5 6z"/><path d="M11 6a3 3 0 0 1 0 4"/>',
  loop: '<path d="M2.5 7.5V7a2.5 2.5 0 0 1 2.5-2.5h8"/><path d="M11 2.5l2 2-2 2"/><path d="M13.5 8.5V9a2.5 2.5 0 0 1-2.5 2.5H3"/><path d="M5 13.5l-2-2 2-2"/>',
  chat: '<path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z"/>',
  bell: '<path d="M4 11.5v-4a4 4 0 0 1 8 0v4l1 1H3z"/><path d="M6.8 14.5h2.4"/>',
  music: '<path d="M6 12V3.5l7-1.5v8.5"/><circle cx="4.5" cy="12" r="1.5"/><circle cx="11.5" cy="10.5" r="1.5"/>',
  folder: '<path d="M2.5 4h4L8 5.5h5.5v7.5h-11z"/>',
  lock: '<rect x="3.5" y="7" width="9" height="6.5" rx="1"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/>',
  clock: '<circle cx="8" cy="9" r="5"/><path d="M8 6.5V9l1.5 1.5M6.5 2.5h3"/>'
});
function ico(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, v] of Object.entries({class: 'cue-li', viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round', 'stroke-linejoin': 'round'})) svg.setAttribute(k, v);
  svg.innerHTML = CUE_ICON_PATHS[name];
  return svg;
}
// 아이콘 + 글 단추(글은 그대로, 앞의 그림 문자만 선 아이콘으로)
const ibtn = (name, text, onclick, cls = 'secondary', extra = {}) => h('button', {type: 'button', class: `${cls} cue-ibtn`, onclick, ...extra}, ico(name), text);
async function call(path, body) {
  const r = await fetch(path, body === undefined ? {cache: 'no-store'} : {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)});
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(Error(d.error || '요청이 실패했어요.'), {status: r.status, code: d.code});
  return d;
}
const mediaUrl = (file) => `${API}/media/${file}`;
// 진행하기 큰 화면: 방송에 올리는 크기로 줄인 사진(원본이 8000px여도 화면이 멈추지 않게, 2026-10-09)
const viewUrl = (file) => `${API}/view/${file}`;

// 글자 줄 나누기(글자 카드): 띄어쓰기에서 먼저 끊고, 한 낱말이 너무 길면 글자로 끊는다. measure(text) → 너비
export function wrapText(measure, text, maxWidth, maxLines = 3) {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean), lines = [];
  let line = '';
  const push = (s) => { if (s) lines.push(s); };
  for (const word of words) {
    const tryLine = line ? `${line} ${word}` : word;
    if (measure(tryLine) <= maxWidth) { line = tryLine; continue; }
    push(line); line = '';
    if (measure(word) <= maxWidth) { line = word; continue; }
    let part = '';
    for (const ch of word) { if (measure(part + ch) > maxWidth && part) { push(part); part = ch; } else part += ch; }
    line = part;
  }
  push(line);
  if (lines.length > maxLines) { const kept = lines.slice(0, maxLines); kept[maxLines - 1] = kept[maxLines - 1].replace(/.$/u, '…'); return kept; }
  return lines;
}
// 단계 제목으로 만드는 배경(1080×1920, 9:16 — 스푼 방송 화면 비율). 어두운 바탕 + 작은 머리말 · 큰 제목 · 부제 · 아래 콘텐츠 이름.
export async function makeTitleCard({eyebrow = '', title = '', subtitle = '', footer = ''}) {
  const W = 1080, H = 1920, FONT = "JunSans, 'Malgun Gothic', 'Segoe UI', sans-serif";
  try { await Promise.all(['800 112px', '500 54px', '700 42px'].map((f) => document.fonts.load(`${f} JunSans`))); } catch {}
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const bg = g.createRadialGradient(W / 2, H * 0.42, 60, W / 2, H * 0.5, H * 0.75);
  bg.addColorStop(0, '#2a2e44'); bg.addColorStop(0.55, '#161927'); bg.addColorStop(1, '#07080d');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = `800 112px ${FONT}`;
  const titleLines = wrapText((s) => g.measureText(s).width, title, W - 170, 3);
  g.font = `500 54px ${FONT}`;
  const subLines = subtitle ? wrapText((s) => g.measureText(s).width, subtitle, W - 200, 2) : [];
  const block = (eyebrow ? 92 : 0) + titleLines.length * 136 + (subLines.length ? 40 + subLines.length * 72 : 0);
  let y = (H - block) / 2 - 40;
  if (eyebrow) {
    g.font = `700 42px ${FONT}`; g.fillStyle = '#e9b44c';
    try { g.letterSpacing = '8px'; } catch {}
    g.fillText(eyebrow.toUpperCase(), W / 2, y + 42);
    try { g.letterSpacing = '0px'; } catch {}
    g.fillStyle = '#e9b44c'; g.fillRect(W / 2 - 36, y + 66, 72, 4);
    y += 92;
  }
  g.font = `800 112px ${FONT}`; g.fillStyle = '#f6f4ee';
  g.shadowColor = '#000000a0'; g.shadowBlur = 30;
  for (const line of titleLines) { y += 136; g.fillText(line, W / 2, y - 22); }
  g.shadowBlur = 0;
  if (subLines.length) { y += 40; g.font = `500 54px ${FONT}`; g.fillStyle = '#c4c8d8'; for (const line of subLines) { y += 72; g.fillText(line, W / 2, y - 14); } }
  if (footer) { g.font = `600 34px ${FONT}`; g.fillStyle = '#7f86a0'; g.fillText(footer, W / 2, H - 150); }
  const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
  if (!blob) throw Error('글자 카드를 만들지 못했어요.');
  return new File([blob], `${[...(title || '글자 카드')].slice(0, 30).join('')}.png`, {type: 'image/png'});
}

export function setupCue(root = document.getElementById('cueSection')) {
  if (!root || root.dataset.cueReady) return null;
  root.dataset.cueReady = '1';
  root.classList.add('cue');
  root.tabIndex = -1;

  let doc = null, usage = null, missing = new Set(), loadError = '';
  let status = null, liveState = null, wasLive = false;
  let mode = 'edit';
  let rehearsalId = null, pendingId = null, applying = false;
  let saveTimer = null, saving = false, dirty = false, saveError = '';
  const uploads = new Map();   // 단계 id → {kind, pct, error}
  let undo = null;             // 마지막으로 지운 단계 {sheetId, step, index}
  let stripSig = '', listSig = '';
  const openMemos = new Set(); // 메모 칸을 펼쳐 둔 단계
  const openScripts = new Set(), openPolls = new Set(); // 대본·투표함 칸을 펼쳐 둔 단계
  let rehearsalAt = 0, rehearsalStart = 0, rehearsalSheet = null, rehearsalFrom = 0; // 리허설 진행 시간(이 PC에서만, rehearsalFrom = 처음 누른 단계)
  let pollLive = null, pollTimer = null, pollBusy = false;      // 진행하기: 지금 열린 투표의 표 수(6초마다)
  const pref = (key, fallback) => { try { return localStorage.getItem(`cue.${key}`) ?? fallback; } catch { return fallback; } };
  const setPref = (key, value) => { try { localStorage.setItem(`cue.${key}`, String(value)); } catch {} };
  let scriptSize = Math.max(13, Math.min(30, Number(pref('scriptSize', 17)) || 17)), scriptBig = pref('scriptBig', '0') === '1';

  // 소리: 방송용(진행하기)과 미리 듣기(준비하기)를 따로 둔다.
  const player = {el: new Audio(), key: null, stepId: null, title: '', name: '', live: false};
  player.el.preload = 'auto';
  const preview = {el: new Audio(), file: null};
  // 소리 단추판(콘텐츠마다, 진행하기에서 누름): 단추마다 소리 하나. 반복(BGM)은 한 번에 하나 — 다른 BGM 을 누르면 앞 BGM 은 천천히 줄어든다.
  const pads = new Map();      // 단추 id → {el, fade}
  for (const ev of ['play', 'pause', 'ended', 'timeupdate', 'loadedmetadata', 'error']) player.el.addEventListener(ev, () => paintPlayer());
  player.el.addEventListener('error', () => { if (player.key) toast('녹음을 재생하지 못했어요. 파일을 다시 넣어 주세요.'); });
  preview.el.addEventListener('ended', () => { preview.file = null; paintPreviewButtons(); });
  preview.el.addEventListener('pause', () => paintPreviewButtons());

  // ── 뼈대 ──
  const sheetSelect = h('select', {class: 'cue-sheet-select', 'aria-label': '콘텐츠 고르기', onchange: () => { if (!doc) return; doc.active = sheetSelect.value; rehearsalId = null; stopPreview(); changed(true); }});
  const moreMenu = h('details', {class: 'cue-more'}, h('summary', {'aria-label': '콘텐츠 더 보기', title: '이름 바꾸기·복제·지우기', text: '···'}),
    h('div', {class: 'cue-more-menu'}, btn('이름 바꾸기', () => renameSheet()), btn('복제', () => duplicateSheet()), btn('지우기', () => deleteSheet(), 'secondary cue-danger')));
  const addSheetBtn = btn('＋ 새 콘텐츠', () => createSheet(), 'secondary cue-new-sheet');
  // 큰 창(2026-10-14): 송출 창에서 누르면 콘텐츠 미리설정만 큰 창으로 따로 띄운다(cue.html). 큰 창 안에서는 이 단추를 숨긴다.
  const inWindow = typeof document !== 'undefined' && document.body?.classList.contains('cue-window');
  const bigBtn = !inWindow && globalThis.studioWindow?.openCue ? btn('↗ 따로 띄우기', () => { Promise.resolve(globalThis.studioWindow.openCue()).catch(() => toast('따로 띄우지 못했어요.')); }, 'secondary cue-big', {title: '콘텐츠 미리설정만 큰 창으로 따로 띄워요'}) : null;
  const modeEdit = h('button', {type: 'button', class: 'cue-mode', role: 'tab', text: '준비하기', onclick: () => setMode('edit')});
  const modeRun = h('button', {type: 'button', class: 'cue-mode', role: 'tab', text: '진행하기', onclick: () => setMode('run')});
  const modeRec = h('button', {type: 'button', class: 'cue-mode', role: 'tab', text: '녹화방송', onclick: async () => {
    const p=(await passView())?.plan;
    if(p?.plus===false){previewPlan('recording');return;}
    setMode('rec');
  }}); // 녹화방송(2026-10-14)
  const refreshRecording = async () => {
    const p=(await passView())?.plan;
    markMenu(modeRec,'recording',p);
    if(p?.plus===false && mode==='rec'){recView?.stop?.();setMode('edit');}
  };
  void refreshRecording();
  const planTimer=setInterval(()=>{if(modeRec.isConnected)void refreshRecording();else clearInterval(planTimer);},PASS_VIEW_MS);
  const head = h('div', {class: 'cue-head'},
    h('div', {class: 'cue-heading'}, h('p', {class: 'eyebrow', text: '방송 순서'}), h('h2', {text: '콘텐츠 미리설정'})),
    h('div', {class: 'cue-sheet-bar'}, sheetSelect, addSheetBtn, moreMenu, bigBtn),
    h('div', {class: 'cue-modes', role: 'tablist', 'aria-label': '콘텐츠 미리설정 화면'}, modeEdit, modeRun, modeRec));
  const banner = h('div', {class: 'cue-banner', role: 'status'});
  const soundWarn = h('div', {class: 'cue-warn', role: 'status', hidden: true}, h('span', {text: CUE_TEXT.pcOff}),
    inWindow ? h('span', {text: '송출 창 › 소리 칸에서 "PC 소리 함께 송출"을 켜 주세요.'}) : btn('PC 소리 켜기', () => showPcSound(), 'secondary'));
  const editBox = h('div', {class: 'cue-edit'});
  const runBox = h('div', {class: 'cue-run'});
  const emptyBox = h('div', {class: 'cue-empty'});
  const toastBox = h('div', {class: 'cue-toast', role: 'status', hidden: true});
  const recBox = h('div', {class: 'cue-rec', hidden: true}); let recView = null; // 녹화방송 칸(처음 열 때 recording-ui.js 가 채운다)
  root.replaceChildren(head, banner, soundWarn, emptyBox, editBox, runBox, recBox, toastBox);

  let toastTimer = null;
  function toast(text, action = null) {
    clearTimeout(toastTimer);
    fill(toastBox, h('span', {text}), action ? btn(action.label, () => { toastBox.hidden = true; action.run(); }, 'secondary') : null);
    toastBox.hidden = false;
    toastTimer = setTimeout(() => { toastBox.hidden = true; }, action ? 9000 : 5000);
  }

  // ── 상태 ──
  const isLive = () => status?.broadcast?.state === 'streaming' && Number.isSafeInteger(status?.broadcast?.liveId);
  const live = () => { const s = liveState?.liveId && liveState.liveId === status?.broadcast?.liveId ? liveState : status?.cue; return s ?? null; };
  const activeSheet = () => doc?.sheets.find((s) => s.id === doc.active) ?? null;
  const onAirFor = (sheet) => { const o = live()?.onAir; return isLive() && sheet && o && o.sheetId === sheet.id && o.liveId === status.broadcast.liveId ? o : null; };
  const currentId = (sheet) => { const id = isLive() ? onAirFor(sheet)?.stepId : rehearsalId; return id && sheet?.steps.some((s) => s.id === id) ? id : null; };
  const focusId = (sheet) => pendingId ?? currentId(sheet) ?? sheet?.steps[0]?.id ?? null;
  const stepOf = (sheet, id) => sheet?.steps.find((s) => s.id === id) ?? null;
  const limits = () => ({...UI_LIMITS, audio: usage?.audioMax ?? UI_LIMITS.audio, image: usage?.imageMax ?? UI_LIMITS.image});

  async function load() {
    try { const r = await call(API); doc = r.doc; usage = r.usage; missing = new Set(r.missing ?? []); liveState = r.live ?? null; loadError = ''; }
    catch (error) { loadError = error.message; }
    stripSig = listSig = '';
    render();
  }

  // ── 저장(저절로) ──
  const sigOf = (sheet) => JSON.stringify([sheet.id, sheet.steps.map((s) => [s.id, s.image?.file, s.image?.thumb, s.audio?.file, s.audioMode, s.poll ? 1 : 0, s.poll?.mode, (s.photos ?? []).map((p) => p.id).join()]),
    (sheet.pads ?? []).map((p) => [p.id, p.audio?.file, p.loop]), [...missing], isLive()]);
  // 글을 쓰던 칸은 다시 그린 뒤에도 그대로 이어 쓰게 한다(뒤에서 사진·녹음이 들어올 때).
  function focusState() {
    const a = document.activeElement; if (!a || !editBox.contains(a)) return null;
    const row = a.closest?.('.cue-row,.cue-pad'), cls = [...a.classList].find((c) => /^cue-(title|chat|memo-text|script-text|minutes|poll-title|poll-items|pad-label)$/.test(c));
    return row && cls ? {step: row.dataset.step ?? row.dataset.pad, cls, start: a.selectionStart, end: a.selectionEnd} : null;
  }
  function restoreFocus(keep) {
    if (!keep) return;
    const el = editBox.querySelector(`[data-step="${CSS.escape(keep.step)}"] .${keep.cls}, [data-pad="${CSS.escape(keep.step)}"] .${keep.cls}`);
    if (!el) return;
    el.focus({preventScroll: true}); try { el.setSelectionRange(keep.start, keep.end); } catch {}
  }
  // 단계 하나만 바뀜(사진·녹음 넣기·빼기, 재생 방식): 그 줄만 다시 그린다.
  function changedStep(stepId) {
    dirty = true; saveError = ''; stripSig = '';
    clearTimeout(saveTimer); saveTimer = setTimeout(() => void flush(), 450);
    const sheet = activeSheet(), index = sheet ? sheet.steps.findIndex((s) => s.id === stepId) : -1;
    const row = editBox.querySelector(`[data-step="${CSS.escape(String(stepId))}"]`);
    if (mode === 'edit' && row && index >= 0 && listSig) {
      const keep = focusState();
      row.replaceWith(rowNode(sheet, sheet.steps[index], index));
      restoreFocus(keep); listSig = sigOf(sheet); paintHeader();
    } else { listSig = ''; render(); }
  }
  function changed(structure = false) {
    dirty = true; saveError = '';
    clearTimeout(saveTimer); saveTimer = setTimeout(() => void flush(), 450);
    if (structure) { stripSig = listSig = ''; render(); } else paintHeader();
  }
  async function flush() {
    if (saving || !dirty || !doc) return;
    saving = true; dirty = false; paintHeader();
    try {
      const r = await call(`${API}/save`, {rev: doc.rev, doc});
      doc.rev = r.doc.rev; usage = r.usage; missing = new Set(r.missing ?? []);
    } catch (error) {
      if (error.status === 409) { toast(error.message); dirty = false; await load(); }
      else { dirty = true; saveError = error.message || '저장하지 못했어요.'; }
    } finally {
      saving = false; paintHeader();
      if (dirty && !saveError) { clearTimeout(saveTimer); saveTimer = setTimeout(() => void flush(), 300); }
    }
  }
  addEventListener('pagehide', () => { if (dirty && doc) try { navigator.sendBeacon(`${API}/save`, new Blob([JSON.stringify({rev: doc.rev, doc})], {type: 'application/json'})); } catch {} });
  // 다른 창(큰 창 ↔ 송출 창)에서 고친 내용: 이 창으로 돌아오면 저장된 목록이 바뀌었는지 보고 새로 불러온다(고치던 중이면 그대로 — 저장할 때 맞춘다).
  addEventListener('focus', async () => {
    if (!doc || dirty || saving) return;
    try { const r = await call(API); if (r.doc?.rev !== doc.rev && !dirty && !saving) { doc = r.doc; usage = r.usage; missing = new Set(r.missing ?? []); stripSig = listSig = ''; render(); } } catch {}
  });

  // ── 콘텐츠(묶음) ──
  async function createSheet() {
    if (doc.sheets.length >= UI_LIMITS.sheets) return toast(`콘텐츠는 ${UI_LIMITS.sheets}개까지 만들 수 있어요.`);
    const name = await askName('새 콘텐츠 이름을 적어 주세요. (예: 공포라디오, 노래 방송)', '');
    const clean = String(name ?? '').trim();
    if (!clean) return;
    const sheet = {id: newId(), name: [...clean].slice(0, UI_LIMITS.name).join(''), steps: []};
    doc.sheets.push(sheet); doc.active = sheet.id; rehearsalId = null; mode = 'edit';
    changed(true);
  }
  async function renameSheet() {
    moreMenu.open = false;
    const sheet = activeSheet(); if (!sheet) return;
    const name = await askName('콘텐츠 이름을 바꿔 주세요.', sheet.name);
    const clean = String(name ?? '').trim();
    if (!clean) return;
    sheet.name = [...clean].slice(0, UI_LIMITS.name).join(''); changed(true);
  }
  function duplicateSheet() {
    moreMenu.open = false;
    const sheet = activeSheet(); if (!sheet) return;
    if (doc.sheets.length >= UI_LIMITS.sheets) return toast(`콘텐츠는 ${UI_LIMITS.sheets}개까지 만들 수 있어요.`);
    const copy = copySheet(sheet, [...`${sheet.name} 복사`].slice(0, UI_LIMITS.name).join(''));
    doc.sheets.splice(doc.sheets.indexOf(sheet) + 1, 0, copy); doc.active = copy.id; rehearsalId = null;
    changed(true); toast(`‘${sheet.name}’을 복제했어요.`);
  }
  async function deleteSheet() {
    moreMenu.open = false;
    const sheet = activeSheet(); if (!sheet) return;
    if (!await confirmAction(`‘${sheet.name}’ 콘텐츠를 지울까요?\n단계 ${sheet.steps.length}개와 그 안의 사진·녹음이 함께 지워져요.`)) return;
    doc.sheets = doc.sheets.filter((s) => s.id !== sheet.id); doc.active = doc.sheets[0]?.id ?? null; rehearsalId = null;
    changed(true); toast(`‘${sheet.name}’을 지웠어요.`);
  }
  function setMode(next) { mode = next; stopPreview(); stripSig = listSig = ''; render(); if (next === 'run') requestAnimationFrame(() => centerCard(focusId(activeSheet()), false)); }

  // ── 파일 넣기 ──
  function sendFile(kind, blob, name, onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${API}/media?kind=${kind}&name=${encodeURIComponent(name || '')}`);
      xhr.setRequestHeader('Content-Type', 'application/octet-stream');
      xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress?.(e.loaded / e.total); };
      xhr.onload = () => { let d = {}; try { d = JSON.parse(xhr.responseText || '{}'); } catch {} if (xhr.status >= 200 && xhr.status < 300) resolve(d); else reject(Object.assign(Error(d.error || '파일을 넣지 못했어요.'), {status: xhr.status, code: d.code})); };
      xhr.onerror = () => reject(Error('파일을 넣지 못했어요. 다시 시도해 주세요.'));
      xhr.send(blob);
    });
  }
  async function thumbOf(blob) {
    try {
      const bmp = await createImageBitmap(blob), s = Math.min(1, 720 / Math.max(bmp.width, bmp.height));
      const c = h('canvas', {width: Math.max(1, Math.round(bmp.width * s)), height: Math.max(1, Math.round(bmp.height * s))});
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close?.();
      return await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.86));
    } catch { return null; }
  }
  function probeAudio(file) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file), a = new Audio();
      let done = false;
      const finish = (ok, duration) => { if (done) return; done = true; clearTimeout(timer); a.removeAttribute('src'); a.load(); URL.revokeObjectURL(url); resolve({ok, duration}); };
      const timer = setTimeout(() => finish(true, 0), 15000);
      a.preload = 'metadata';
      a.onloadedmetadata = () => finish(true, Number.isFinite(a.duration) ? a.duration : 0);
      a.onerror = () => finish(false, 0);
      a.src = url;
    });
  }
  const progress = (stepId, kind) => (pct) => { uploads.set(stepId, {kind, pct}); paintUpload(stepId); };
  const findById = (id) => { for (const sheet of doc?.sheets ?? []) { const step = sheet.steps.find((s) => s.id === id); if (step) return step; } return null; };
  async function attachImage(stepId, source) {
    const lim = limits();
    if (source instanceof Blob) { const why = fileProblem(source, 'image', lim); if (why) return toast(why); }
    uploads.set(stepId, {kind: 'image', pct: 0}); paintUpload(stepId);
    try {
      let desc, blob;
      if (source instanceof Blob) { desc = await sendFile('image', source, source.name, progress(stepId, 'image')); blob = source; }
      else { desc = await call(`${API}/media/from-background`, {id: source.backgroundId}); blob = await (await fetch(mediaUrl(desc.file))).blob(); }
      const small = await thumbOf(blob);
      const thumb = small ? (await sendFile('thumb', small, 'thumb.jpg')).file : null;
      const step = findById(stepId);
      if (!step) return;
      step.image = {file: desc.file, thumb, name: desc.name};
      if (!step.title) step.title = titleFromName(desc.name, UI_LIMITS.title);
      uploads.delete(stepId); changedStep(stepId);
    } catch (error) { uploads.set(stepId, {kind: 'image', error: error.message}); paintUpload(stepId); toast(error.message); }
  }
  async function attachAudio(stepId, file) {
    const why = fileProblem(file, 'audio', limits());
    if (why) return toast(why);
    uploads.set(stepId, {kind: 'audio', pct: 0}); paintUpload(stepId);
    try {
      const probe = await probeAudio(file);
      if (!probe.ok) throw Error(`이 녹음 파일은 이 PC에서 재생할 수 없어요. MP3로 바꿔서 넣어 주세요. (${file.name})`);
      const desc = await sendFile('audio', file, file.name, progress(stepId, 'audio'));
      const step = findById(stepId);
      if (!step) return;
      step.audio = {file: desc.file, name: desc.name, size: desc.size, duration: Math.round(probe.duration * 10) / 10};
      if (!step.title) step.title = titleFromName(desc.name, UI_LIMITS.title);
      uploads.delete(stepId); changedStep(stepId);
    } catch (error) { uploads.set(stepId, {kind: 'audio', error: error.message}); paintUpload(stepId); toast(error.message); }
  }
  const findPad = (id) => { for (const sheet of doc?.sheets ?? []) { const pad = (sheet.pads ?? []).find((p) => p.id === id); if (pad) return pad; } return null; };
  async function attachPadAudio(padId, file) {
    const why = fileProblem(file, 'audio', limits());
    if (why) return toast(why);
    uploads.set(padId, {kind: 'audio', pct: 0}); paintPadUpload(padId);
    try {
      const probe = await probeAudio(file);
      if (!probe.ok) throw Error(`이 소리 파일은 이 PC에서 재생할 수 없어요. MP3로 바꿔서 넣어 주세요. (${file.name})`);
      const desc = await sendFile('audio', file, file.name, (pct) => { uploads.set(padId, {kind: 'audio', pct}); paintPadUpload(padId); });
      const pad = findPad(padId);
      if (!pad) return;
      pad.audio = {file: desc.file, name: desc.name, size: desc.size, duration: Math.round(probe.duration * 10) / 10};
      if (!pad.label) pad.label = titleFromName(desc.name, UI_LIMITS.padLabel);
      // 30초가 넘는 소리는 배경 음악(반복)일 때가 많다 — 처음 넣을 때만 반복을 켠다.
      if (!pad.touchedLoop && probe.duration > 30) pad.loop = true;
      uploads.delete(padId); changed(true);
    } catch (error) { uploads.set(padId, {kind: 'audio', error: error.message}); paintPadUpload(padId); toast(error.message); }
  }
  function addPads(files) {
    const sheet = activeSheet(); if (!sheet) return;
    sheet.pads ??= [];
    const audios = [...files].filter((f) => fileKind(f) === 'audio').sort(byName), room = UI_LIMITS.pads - sheet.pads.length;
    if (!audios.length) return toast('소리 단추에는 녹음·음악 파일(MP3·M4A·WAV·OGG·FLAC)만 넣을 수 있어요.');
    if (room <= 0) return toast(`소리 단추는 ${UI_LIMITS.pads}개까지 만들 수 있어요.`);
    const made = audios.slice(0, room).map((file) => ({file, pad: blankPad({label: titleFromName(file.name, UI_LIMITS.padLabel)})}));
    sheet.pads.push(...made.map((m) => m.pad)); changed(true);
    if (audios.length > room) toast(`소리 단추는 ${UI_LIMITS.pads}개까지라 ${audios.length - room}개는 뺐어요.`);
    void (async () => { for (const m of made) await attachPadAudio(m.pad.id, m.file); })();
  }
  // 여러 파일 → 단계 여러 개(at: 넣을 자리, 없으면 끝)
  async function addFiles(files, at = null) {
    const sheet = activeSheet(); if (!sheet) return;
    const {groups, skipped} = groupDrop(files);
    const room = UI_LIMITS.steps - sheet.steps.length;
    if (!groups.length) return toast(skipped ? '사진(JPEG·PNG·WebP)이나 녹음(MP3·M4A·WAV·OGG·FLAC) 파일만 넣을 수 있어요.' : '넣을 파일이 없어요.');
    if (room <= 0) return toast(`한 콘텐츠에는 단계를 ${UI_LIMITS.steps}개까지 둘 수 있어요.`);
    const take = groups.slice(0, room), created = take.map((g) => ({g, step: blankStep({title: titleFromName(g.stem, UI_LIMITS.title)})}));
    sheet.steps.splice(at ?? sheet.steps.length, 0, ...created.map((c) => c.step));
    changed(true);
    toast(`단계 ${created.length}개를 만들었어요.${groups.length > take.length ? ` (${UI_LIMITS.steps}개가 넘어 ${groups.length - take.length}개는 뺐어요)` : ''}${skipped ? ` 넣을 수 없는 파일 ${skipped}개는 건너뛰었어요.` : ''}`);
    for (const {g, step} of created) {
      if (g.image) await attachImage(step.id, g.image);
      if (g.audio) await attachAudio(step.id, g.audio);
    }
  }
  function pickFiles(accept, multiple, onFiles) {
    const input = h('input', {type: 'file', accept, multiple});
    input.addEventListener('change', () => { if (input.files?.length) onFiles([...input.files]); }, {once: true});
    input.click();
  }
  const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp', AUDIO_ACCEPT = 'audio/*,.mp3,.m4a,.aac,.wav,.ogg,.oga,.opus,.flac';

  // 배경 목록에서 고르기(여러 장이면 단계를 만들고, 한 장이면 그 단계 사진을 바꾼다)
  async function pickBackgrounds({multiple, title}) {
    let list = status?.backgrounds;
    try { list = (await call('/api/backgrounds')).backgrounds; } catch {}
    list = Array.isArray(list) ? list : [];
    return new Promise((resolve) => {
      const chosen = [];
      const dialog = h('dialog', {class: 'studio-dialog cue-picker', 'aria-label': title});
      const grid = h('div', {class: 'cue-picker-grid'});
      const okBtn = btn('', () => { dialog.close(); resolve([...chosen]); }, 'primary');
      const paint = () => {
        okBtn.disabled = !chosen.length;
        okBtn.textContent = multiple ? (chosen.length ? `${chosen.length}장으로 단계 만들기` : '사진을 골라 주세요') : '이 사진으로';
        for (const card of grid.children) { const n = chosen.indexOf(card.dataset.id); card.classList.toggle('on', n >= 0); card.querySelector('.cue-pick-no').textContent = n >= 0 ? String(n + 1) : ''; }
      };
      if (!list.length) grid.append(h('p', {class: 'hint', text: '배경 목록이 비어 있어요. "배경" 칸에서 사진을 등록하거나 사진 폴더를 연결해 주세요.'}));
      for (const bg of list) {
        grid.append(h('button', {type: 'button', class: 'cue-pick', dataset: {id: bg.id}, title: bg.name, onclick: () => {
          const i = chosen.indexOf(bg.id);
          if (!multiple) chosen.splice(0, chosen.length, bg.id); else if (i >= 0) chosen.splice(i, 1); else chosen.push(bg.id);
          paint();
        }}, h('img', {src: `${bg.thumbnailUrl}?v=${encodeURIComponent(bg.updatedAt ?? '')}`, alt: ''}), h('span', {class: 'cue-pick-no'}), h('small', {}, bg.source === 'folder' ? ico('folder') : null, bg.name)));
      }
      dialog.append(h('div', {class: 'section-heading'}, h('h2', {text: title})),
        h('p', {class: 'hint', text: multiple ? '누른 순서대로 단계가 만들어져요. 사진은 콘텐츠 쪽에 따로 복사해 둬서, 배경 목록에서 지워도 남아요.' : '고른 사진을 이 단계의 배경으로 써요.'}),
        grid, h('div', {class: 'row cue-picker-actions'}, btn('취소', () => { dialog.close(); resolve([]); }), okBtn));
      dialog.addEventListener('close', () => { dialog.remove(); resolve([]); }, {once: true});
      document.body.append(dialog); paint(); dialog.showModal();
    });
  }
  async function addFromBackgrounds(at = null) {
    const sheet = activeSheet(); if (!sheet) return;
    const ids = await pickBackgrounds({multiple: true, title: '배경 목록에서 고르기'});
    if (!ids.length) return;
    const room = UI_LIMITS.steps - sheet.steps.length;
    if (room <= 0) return toast(`한 콘텐츠에는 단계를 ${UI_LIMITS.steps}개까지 둘 수 있어요.`);
    const names = new Map((status?.backgrounds ?? []).map((b) => [b.id, b.name]));
    const created = ids.slice(0, room).map((id) => ({id, step: blankStep({title: [...String(names.get(id) ?? '')].slice(0, UI_LIMITS.title).join('')})}));
    sheet.steps.splice(at ?? sheet.steps.length, 0, ...created.map((c) => c.step));
    changed(true);
    for (const c of created) await attachImage(c.step.id, {backgroundId: c.id});
  }

  // ── 단계 고치기 ──
  function removeStep(sheet, step) {
    const index = sheet.steps.indexOf(step); if (index < 0) return;
    sheet.steps.splice(index, 1);
    if (preview.file && step.audio?.file === preview.file) stopPreview();
    undo = {sheetId: sheet.id, step, index};
    changed(true);
    toast(`${index + 1}번 단계를 지웠어요.`, {label: '되돌리기', run: () => {
      const target = doc.sheets.find((s) => s.id === undo?.sheetId);
      if (!target || !undo) return;
      target.steps.splice(Math.min(undo.index, target.steps.length), 0, undo.step); undo = null; changed(true);
    }});
  }
  function insertBlank(sheet, at) {
    if (sheet.steps.length >= UI_LIMITS.steps) return toast(`한 콘텐츠에는 단계를 ${UI_LIMITS.steps}개까지 둘 수 있어요.`);
    const step = blankStep(); sheet.steps.splice(at, 0, step); changed(true);
    requestAnimationFrame(() => editBox.querySelector(`[data-step="${step.id}"] .cue-title`)?.focus());
  }

  // ── 소리 ──
  const audioKey = (step) => `${step.audio.file}#${step.id}`;
  function playStep(step, restart = false) {
    if (!step?.audio) return;
    const key = audioKey(step);
    if (player.key !== key) { player.el.src = mediaUrl(step.audio.file); player.key = key; player.stepId = step.id; restart = true; }
    player.title = step.title; player.name = step.audio.name;
    player.el.volume = Math.max(0, Math.min(1, (Number(step.volume) || 0) / 100));
    if (restart) { try { player.el.currentTime = 0; } catch {} }
    player.live = isLive();
    player.el.play().catch((error) => { if (error?.name !== 'AbortError') toast('녹음을 재생하지 못했어요. 파일과 PC 스피커를 확인해 주세요.'); });
    paintPlayer();
  }
  function stopPlayer() {
    player.el.pause(); player.el.removeAttribute('src'); try { player.el.load(); } catch {}
    player.key = null; player.stepId = null; player.live = false; paintPlayer();
  }
  function togglePlay() {
    const sheet = activeSheet(), step = stepOf(sheet, focusId(sheet));
    if (step?.audio && !missing.has(step.audio.file)) {
      if (player.key === audioKey(step)) { if (player.el.paused) { if (player.el.ended) player.el.currentTime = 0; player.live = isLive(); void player.el.play().catch(() => {}); } else player.el.pause(); }
      else playStep(step, true);
    } else if (player.key) { if (player.el.paused) void player.el.play().catch(() => {}); else player.el.pause(); }
    paintPlayer();
  }
  function togglePreview(step) {
    if (isLive()) return toast(CUE_TEXT.previewLive);
    if (preview.file === step.audio.file && !preview.el.paused) { stopPreview(); return; }
    preview.el.src = mediaUrl(step.audio.file); preview.file = step.audio.file;
    preview.el.volume = Math.max(0, Math.min(1, (Number(step.volume) || 0) / 100));
    void preview.el.play().catch(() => toast('미리 듣기를 하지 못했어요.'));
    paintPreviewButtons();
  }
  function stopPreview() { preview.el.pause(); preview.file = null; paintPreviewButtons(); }
  // ── 소리 단추 ──
  const padState = (id) => { const p = pads.get(id); return p && !p.el.paused && !p.fading ? 'playing' : 'idle'; };
  function fadeOut(id, ms = 1500) {
    const p = pads.get(id); if (!p) return;
    clearInterval(p.fade);
    if (p.el.paused) { pads.delete(id); paintPads(); return; }
    p.fading = true;
    const start = p.el.volume, steps = Math.max(1, Math.round(ms / 50));
    let n = 0;
    p.fade = setInterval(() => {
      n++; p.el.volume = Math.max(0, start * (1 - n / steps));
      if (n >= steps) { clearInterval(p.fade); p.el.pause(); pads.delete(id); paintPads(); }
    }, 50);
    paintPads();
  }
  function stopPads(ms = 0) { for (const id of [...pads.keys()]) { if (ms) fadeOut(id, ms); else { const p = pads.get(id); clearInterval(p.fade); p.el.pause(); pads.delete(id); } } paintPads(); }
  const padVolume = (pad) => Math.max(0, Math.min(1, (Number(pad.volume) || 0) / 100));
  // 소리 크기를 천천히 바꾼다(BGM 줄이기·되돌리기)
  function rampTo(id, target, ms = 900) {
    const p = pads.get(id); if (!p || p.fading) return;
    clearInterval(p.fade);
    const from = p.el.volume, steps = Math.max(1, Math.round(ms / 50));
    let n = 0;
    p.fade = setInterval(() => { n++; p.el.volume = Math.max(0, Math.min(1, from + (target - from) * (n / steps))); if (n >= steps) clearInterval(p.fade); }, 50);
  }
  // 소리 하나 틀기(이미 나오면 효과음은 처음부터, BGM 은 그대로 — 크기만 원래대로)
  function startPad(pad) {
    if (!pad?.audio?.file || missing.has(pad.audio.file)) { toast(`‘${pad?.label || '소리'}’ 단추에는 아직 소리 파일이 없어요. "준비하기" › 소리 단추판에서 넣어 주세요.`); return false; }
    const old = pads.get(pad.id);
    if (old && pad.loop && !old.fading && !old.el.paused) { old.ducked = false; rampTo(pad.id, padVolume(pad), 600); return true; }
    if (old) { clearInterval(old.fade); old.el.pause(); }
    const el = new Audio(mediaUrl(pad.audio.file));
    el.loop = Boolean(pad.loop); el.volume = padVolume(pad);
    el.addEventListener('ended', () => { if (pads.get(pad.id)?.el === el) { pads.delete(pad.id); paintPads(); } });
    pads.set(pad.id, {el, fade: null, fading: false, ducked: false});
    el.play().catch(() => { pads.delete(pad.id); paintPads(); toast('소리를 재생하지 못했어요. 파일과 PC 스피커를 확인해 주세요.'); });
    paintPads();
    return true;
  }
  // 나오고 있는 BGM(반복 소리) 중 keep 에 없는 것은 천천히 끈다.
  function fadeLoops(keep = new Set(), ms = 1800) { const sheet = activeSheet(); for (const other of sheet?.pads ?? []) if (other.loop && !keep.has(other.id) && pads.has(other.id)) fadeOut(other.id, ms); }
  function tapPad(pad) {
    if (padState(pad.id) === 'playing') { if (pad.loop) fadeOut(pad.id, 1500); else { const p = pads.get(pad.id); p.el.pause(); pads.delete(pad.id); paintPads(); } return; }
    // 다른 반복 소리(BGM)는 천천히 줄이고 이것으로 바꾼다.
    if (pad.loop && pad.audio && !missing.has(pad.audio.file)) fadeLoops(new Set([pad.id]));
    startPad(pad);
  }
  // 대본의 신호 하나 실행(cueAction 결과). 소리는 이 PC 에서, 사진은 방송 배경으로(리허설이면 이 PC 화면에만).
  function runCue(cue, step, sheet = activeSheet()) {
    const a = cueAction(cue, {pads: sheet?.pads ?? [], photos: step?.photos ?? []});
    if (a.act === 'none') { toast(a.why || '이 신호로 할 일이 없어요.'); return false; }
    if (a.act === 'play') {
      if (cue.kind === 'bgm') fadeLoops(new Set(a.pads.filter((p) => p.loop).map((p) => p.id)));
      let ok = false; for (const pad of a.pads) ok = startPad(pad) || ok;
      return ok;
    }
    const loops = (sheet?.pads ?? []).filter((p) => p.loop && pads.has(p.id) && !pads.get(p.id).fading);
    if (a.act === 'fade') { if (!loops.length) toast('지금 나오는 BGM 이 없어요.'); fadeLoops(new Set(), 2500); return true; }
    if (a.act === 'duck') { for (const p of loops) { pads.get(p.id).ducked = true; rampTo(p.id, padVolume(p) * 0.45, 1200); } if (!loops.length) toast('지금 나오는 BGM 이 없어요.'); return true; }
    if (a.act === 'up') { for (const p of loops) { pads.get(p.id).ducked = false; rampTo(p.id, padVolume(p), 1000); } return true; }
    if (a.act === 'photo') { void showPhoto(step, a.photo.id); return true; }
    if (a.act === 'next-photo') { void nextPhoto(step); return true; }
    return false;
  }
  // 대본 중간 사진: 방송 중이면 스푼 배경으로(가장 마지막에 누른 것만 나간다), 리허설이면 이 PC 화면에만.
  const cueProgress = new Map(); // 단계 id → 마지막으로 실행한 신호 줄 번호
  let rehearsalPhoto = null;     // 리허설에서 보여 주는 사진 id('main' = 대표 사진)
  const photoNow = (sheet, step) => { if (!step) return null; if (isLive()) { const o = onAirFor(sheet); return o?.stepId === step.id ? o.photo?.id ?? 'main' : null; } return rehearsalId === step.id ? rehearsalPhoto ?? 'main' : null; };
  async function showPhoto(step, photoId) {
    const sheet = activeSheet(); if (!sheet || !step) return;
    if (!isLive()) {
      if (rehearsalId !== step.id) { toast('이 단계를 먼저 눌러 주세요(리허설).'); return; }
      rehearsalPhoto = photoId; paintRun(); return;
    }
    if (onAirFor(sheet)?.stepId !== step.id) { toast('이 단계를 먼저 방송에 내보낸 뒤 사진을 바꿀 수 있어요.'); return; }
    try { liveState = await call(`${API}/photo`, {sheetId: sheet.id, stepId: step.id, photoId}); }
    catch (error) { toast(error.message); }
    paintRun();
  }
  function nextPhoto(step) {
    const list = ['main', ...(step?.photos ?? []).map((p) => p.id)].filter((id) => id !== 'main' || step.image);
    if (list.length < 2 && !(step?.photos?.length)) { toast('이 단계에는 "대본 중간에 바꿀 사진"이 없어요.'); return; }
    const now = photoNow(activeSheet(), step) ?? 'main', at = list.indexOf(now);
    return showPhoto(step, list[(at + 1) % list.length]);
  }
  // "TTS·효과음 정지"(방송 이벤트 칸)도 녹음·소리 단추를 멈춘다.
  addEventListener('jun-stop-sounds', () => { stopPlayer(); stopPreview(); stopPads(); });
  // 라콜 방송 모드가 되면(app.js — 이 탭이 감춰진다): 틀던 녹음·미리 듣기·소리 단추(반복 BGM)·리허설을 멈춘다 — 감춘 탭 뒤에서 계속 나오면 PC 소리로 방송에 들어가고 멈출 길이 없다.
  addEventListener('jun-livecall-mode', (event) => { if (event?.detail?.mode !== 'livecall') return; stopPlayer(); stopPreview(); stopPads(); rehearsalId = null; try { render(); } catch {} });

  // ── 진행하기: 단계 누르기 ──
  async function go(stepId, resend = null) {
    const sheet = activeSheet(), step = stepOf(sheet, stepId);
    if (!step) return;
    if (applying) return toast('앞 단계를 적용하는 중이에요. 잠시만 기다려 주세요.');
    const same = currentId(sheet) === stepId;
    if (!resend && !same && enterAudio(step, missing) === 'play') playStep(step, true);
    if (!isLive()) {
      if (!resend && !same) {
        rehearsalId = stepId; rehearsalAt = Date.now(); rehearsalPhoto = null; cueProgress.delete(stepId);
        if (rehearsalSheet !== sheet.id || !rehearsalStart) { rehearsalSheet = sheet.id; rehearsalStart = rehearsalAt; rehearsalFrom = Math.max(0, sheet.steps.indexOf(step)); }
      }
      if (resend === 'poll') toast('리허설이라 투표를 열지 않았어요. 방송 중에 누르면 스푼 투표함이 열려요.');
      paintRun(); centerCard(stepId);
      return;
    }
    if (!resend && !same) cueProgress.delete(stepId);
    applying = true; pendingId = resend ? null : stepId; paintRun(); if (!resend) centerCard(stepId);
    try { liveState = await call(`${API}/apply`, {sheetId: sheet.id, stepId, resend}); }
    catch (error) { toast(error.message); }
    finally { applying = false; pendingId = null; paintRun(); watchPoll(); }
  }
  // 열린 투표의 표 수: 진행하기를 보고 있는 동안 6초마다(스푼 요청 2번 — 상태 + 그 투표)
  function watchPoll() {
    const o = onAirFor(activeSheet()), open = o?.poll?.state === 'open' && mode === 'run' && isLive();
    if (!open) { clearInterval(pollTimer); pollTimer = null; if (o?.poll?.state !== 'open') pollLive = null; return; }
    if (pollTimer) return;
    const tick = async () => {
      if (pollBusy || document.hidden) return;
      pollBusy = true;
      try { const r = await call(`${API}/poll`); pollLive = {id: onAirFor(activeSheet())?.poll?.id, poll: r.poll, open: r.open, at: Date.now()}; if (r.live) liveState = r.live; }
      catch (error) { pollLive = {...(pollLive ?? {}), error: error.message}; }
      finally { pollBusy = false; paintRun(); if (onAirFor(activeSheet())?.poll?.state !== 'open') { clearInterval(pollTimer); pollTimer = null; } }
    };
    void tick(); pollTimer = setInterval(() => void tick(), 6000);
  }
  async function closePoll() {
    if (!await confirmAction('지금 열린 스푼 투표를 끝낼까요?\n끝내면 청취자가 더 이상 표를 낼 수 없어요.')) return;
    try { liveState = await call(`${API}/poll/close`, {}); toast('투표를 끝냈어요.'); }
    catch (error) { toast(error.message); }
    paintRun(); watchPoll();
  }
  function centerCard(stepId, smooth = true) {
    const strip = runBox.querySelector('.cue-strip'), card = strip?.querySelector(`[data-step="${CSS.escape(String(stepId))}"]`);
    if (!strip || !card) return;
    strip.scrollTo({left: card.offsetLeft - (strip.clientWidth - card.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto'});
  }
  // 다음·이전: 방송 중이면 마지막으로 낸 단계에서 이어 가고(stepTarget), 모르면 1번부터 할지 묻는다.
  async function navigate(dir) {
    const sheet = activeSheet(); if (!sheet?.steps.length) return;
    const now = currentId(sheet);
    const target = isLive() ? stepTarget(sheet.steps, {current: now ?? pendingId, last: live()?.progress?.[sheet.id] ?? null}, dir) : {id: neighbor(sheet.steps, now ?? (pendingId || null), dir)};
    if (!target?.id || target.id === now) return;
    if (target.ask && !await confirmAction('이 콘텐츠를 어디까지 진행했는지 몰라요.\n1번 단계부터 방송에 내보낼까요?')) return;
    void go(target.id);
  }
  root.addEventListener('keydown', (event) => {
    if (mode !== 'run' || document.querySelector('dialog[open]')) return;
    // 진행하기 칸 안에서만(위의 콘텐츠 고르기·모드 단추에서 Space 를 누르면 그 단추가 눌린다). 글 쓰는 칸은 keyAction 이 넘긴다.
    if (event.target !== root && !runBox.contains(event.target)) return;
    const extra = runKey(event);
    if (extra) {
      event.preventDefault();
      const sheet = activeSheet(), step = stepOf(sheet, focusId(sheet));
      if (extra.type === 'cue') fireNextCue();
      else if (extra.type === 'pad') { const list = (sheet?.pads ?? []).filter((p) => p.label?.trim() || p.audio); if (list[extra.n - 1]) tapPad(list[extra.n - 1]); }
      else if (extra.type === 'photo') { const photo = step?.photos?.[extra.n - 1]; if (photo) void showPhoto(step, photo.id); }
      return;
    }
    const action = keyAction(event);
    if (!action) return;
    event.preventDefault();
    if (action === 'toggle') togglePlay();
    else void navigate(action);
  });
  // Space 를 뗄 때 눌려 있던 단추가 함께 눌리지 않게
  root.addEventListener('keyup', (event) => { if (mode === 'run' && keyAction(event) === 'toggle') event.preventDefault(); });
  root.addEventListener('pointerdown', (event) => { if (mode === 'run' && !isTypingTarget(event.target) && !root.contains(document.activeElement)) root.focus({preventScroll: true}); });

  // ── 그리기 ──
  function render() {
    paintHeader();
    // 녹화방송(2026-10-14): 콘텐츠와 따로 — 이 칸만 보인다. 다른 탭으로 가도 틀던 녹화본은 계속 나간다(recording-ui.js).
    recBox.hidden = mode !== 'rec';
    if (mode === 'rec') { emptyBox.hidden = editBox.hidden = runBox.hidden = true; (recView ??= mountRecording(recBox))?.show(); return; }
    recView?.hide();
    const sheet = activeSheet();
    emptyBox.hidden = Boolean(sheet) || !doc;
    editBox.hidden = !sheet || mode !== 'edit';
    runBox.hidden = !sheet || mode !== 'run';
    if (!doc) { banner.textContent = loadError || '콘텐츠 미리설정을 불러오는 중이에요…'; return; }
    if (!sheet) { paintEmpty(); return; }
    if (mode === 'edit') paintEdit(sheet); else paintRun();
  }
  function paintHeader() {
    const sheet = activeSheet();
    if (doc) {
      const sig = JSON.stringify([doc.active, doc.sheets.map((s) => [s.id, s.name, s.steps.length])]);
      if (sheetSelect.dataset.sig !== sig) {
        sheetSelect.dataset.sig = sig;
        sheetSelect.replaceChildren(...doc.sheets.map((s) => h('option', {value: s.id, text: `${s.name} · ${s.steps.length}단계`, selected: s.id === doc.active})));
      }
    }
    sheetSelect.hidden = moreMenu.hidden = !sheet;
    sheetSelect.disabled = applying;
    modeEdit.setAttribute('aria-selected', String(mode === 'edit')); modeRun.setAttribute('aria-selected', String(mode === 'run'));
    // 녹화방송 탭(2026-10-14)은 콘텐츠가 없어도 고를 수 있게 탭 줄을 늘 보인다. 녹화방송 화면에서는 콘텐츠 고르기·안내 띠를 숨긴다.
    modeRec.setAttribute('aria-selected', String(mode === 'rec'));
    head.querySelector('.cue-modes').hidden = !doc;
    head.querySelector('.cue-sheet-bar').hidden = banner.hidden = mode === 'rec';
    const liveNow = isLive();
    root.dataset.mode = mode; root.dataset.live = String(liveNow);
    banner.dataset.tone = mode === 'edit' ? 'edit' : liveNow ? 'live' : 'rehearsal';
    const chip = mode === 'edit' ? '준비하기' : liveNow ? 'LIVE' : '리허설';
    const saveText = saving ? '저장 중…' : saveError ? `저장하지 못했어요: ${saveError}` : dirty ? '저장 대기' : '저장됨';
    // 저장하지 못했으면 진행하기 화면에서도 보여 준다(2026-10-09 — 방송 중 고친 내용이 저장 안 된 줄 모르고 지나가지 않게).
    fill(banner, h('b', {class: 'cue-chip', text: chip}), h('span', {text: mode === 'edit' ? CUE_TEXT.edit : liveNow ? CUE_TEXT.live : CUE_TEXT.rehearsal}),
      (mode === 'edit' || saveError) && doc ? h('span', {class: `cue-save${saveError ? ' bad' : ''}`, text: saveText}) : null,
      saveError ? btn('다시 저장', () => { saveError = ''; dirty = true; void flush(); }, 'secondary') : null);
    const s = status?.inputMixer?.settings;
    soundWarn.hidden = mode === 'rec' || !(sheet && s?.mode === 'split' && (s.pcEnabled === false || s.pcMuted === true) && sheet.steps.some((x) => x.audio));
  }
  function paintEmpty() {
    emptyBox.replaceChildren(
      h('div', {class: 'cue-empty-art', 'aria-hidden': 'true'}, h('span', {}), h('span', {}), h('span', {})),
      h('h3', {text: '방송 순서를 미리 만들어 두세요'}),
      h('p', {class: 'hint', text: '방송 순서를 단계로 차례차례 놓아 두면, 방송 중에 한 번만 눌러도 배경 사진·채팅·녹음이 함께 바뀌어요.'}),
      h('ol', {class: 'cue-example'}, h('li', {text: '방송 전 대기 화면'}), h('li', {text: '오늘 이야기 순서 안내'}), h('li', {text: '1화 배경 + 1화 설명 채팅 + 1화 녹음'})),
      btn('＋ 첫 콘텐츠 만들기', () => createSheet(), 'primary'));
  }

  // 준비하기
  function paintEdit(sheet) {
    const sig = sigOf(sheet);
    if (sig === listSig && editBox.childElementCount) { paintUsage(); return; }
    listSig = sig;
    const keep = focusState();
    const drop = h('div', {class: 'cue-drop', tabIndex: 0},
      dropIcon(),
      h('div', {class: 'cue-drop-text'}, h('strong', {text: '사진·녹음을 여기에 끌어다 놓으세요'}), h('span', {text: '여러 장을 한 번에 놓으면 파일 이름 순서대로 단계가 생겨요. 사진과 이름이 같은 녹음은 그 단계에 붙어요.'})),
      h('div', {class: 'cue-drop-actions'},
        btn('사진 고르기', () => pickFiles(`${IMAGE_ACCEPT},${AUDIO_ACCEPT}`, true, (f) => void addFiles(f)), 'primary'),
        ibtn('script', '대본으로 단계 만들기', () => void openScriptImport(), 'secondary cue-script-btn'),
        btn('배경 목록에서 고르기', () => void addFromBackgrounds()),
        btn('빈 단계 추가', () => insertBlank(sheet, sheet.steps.length))));
    dropTarget(drop, (files) => void addFiles(files));
    const list = h('ol', {class: 'cue-list'});
    sheet.steps.forEach((step, index) => list.append(rowNode(sheet, step, index)));
    if (!sheet.steps.length) list.append(h('li', {class: 'cue-list-empty hint', text: '아직 단계가 없어요. 위 칸에 사진을 끌어다 놓거나, 대본을 붙여 넣거나, "빈 단계 추가"를 눌러 주세요.'}));
    reorderTarget(list, sheet);
    const plan = sheet.steps.reduce((n, s) => n + (Number(s.minutes) || 0), 0);
    editBox.replaceChildren(drop, padsNode(sheet), list,
      h('div', {class: 'cue-list-foot'}, btn('＋ 단계 추가', () => insertBlank(sheet, sheet.steps.length)),
        plan ? h('span', {class: 'cue-plan-total'}, ico('clock'), `계획 모두 ${clockMin(plan)}`) : null, h('span', {class: 'hint cue-usage'})));
    restoreFocus(keep);
    paintUsage();
  }
  function dropIcon() {
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('class', 'cue-drop-icon'); svg.setAttribute('aria-hidden', 'true');
    for (const [tag, attrs] of [['rect', {x: 3, y: 4, width: 13, height: 16, rx: 2.5}], ['path', {d: 'M3 16l4-4 3 3 3-3 3 3'}], ['circle', {cx: 8, cy: 9, r: 1.6}], ['path', {d: 'M19 8v8M15 12h8'}]]) {
      const el = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v)); svg.append(el);
    }
    return svg;
  }
  // 소리 단추판(준비하기): 콘텐츠 하나에 BGM·효과음 단추 12개까지. 진행하기에서 어느 단계에서든 눌러 튼다.
  function padsNode(sheet) {
    sheet.pads ??= [];
    const box = h('details', {class: 'cue-pads-edit', open: sheet.pads.length > 0 || pref(`pads.${sheet.id}`, '0') === '1'});
    box.addEventListener('toggle', () => setPref(`pads.${sheet.id}`, box.open ? '1' : '0'));
    const count = sheet.pads.length;
    box.append(h('summary', {}, h('span', {class: 'cue-field-label'}, ico('sound'), '소리 단추판'),
      h('span', {class: 'hint', text: count ? `${count}개 · 진행하기에서 어느 단계에서든 눌러 틀어요` : 'BGM·효과음을 넣어 두면 진행하기에서 한 번에 틀어요'})));
    const list = h('div', {class: 'cue-pad-list'});
    sheet.pads.forEach((pad, i) => list.append(padRow(sheet, pad, i)));
    const drop = h('div', {class: 'cue-pad-drop', tabIndex: 0},
      h('span', {class: 'hint', text: '음악·효과음 파일을 여기에 끌어다 놓으면 파일마다 단추가 생겨요. 30초가 넘는 소리는 "반복(BGM)"으로 넣어요.'}),
      h('div', {class: 'cue-pad-actions'},
        btn('소리 파일 고르기', () => pickFiles(AUDIO_ACCEPT, true, (f) => addPads(f))),
        btn('＋ 빈 단추', () => { if (sheet.pads.length >= UI_LIMITS.pads) return toast(`소리 단추는 ${UI_LIMITS.pads}개까지 만들 수 있어요.`); sheet.pads.push(blankPad()); changed(true); }),
        // 대본의 [BGM]·[효과음] 신호에서 소리 이름을 뽑아 빈 단추를 미리 만든다 → DJ는 파일만 끌어다 놓으면 된다.
        ibtn('script', '대본에 나온 소리로 빈 단추 만들기', () => {
          const found = soundLabels(sheet.steps.map((s) => s.script), sheet.pads.map((p) => p.label)), room = UI_LIMITS.pads - sheet.pads.length;
          if (!found.length) return toast('대본에서 새 소리 이름을 찾지 못했어요. 대본에 [효과음] 종이 넘기는 소리 처럼 적어 주세요.');
          if (room <= 0) return toast(`소리 단추는 ${UI_LIMITS.pads}개까지 만들 수 있어요.`);
          sheet.pads.push(...found.slice(0, room).map((f) => blankPad({label: f.label, loop: f.loop}))); changed(true);
          toast(`대본에 나온 소리 ${Math.min(room, found.length)}개로 빈 단추를 만들었어요. 단추마다 소리 파일을 끌어다 놓아 주세요.${found.length > room ? ` (${found.length - room}개는 자리가 없어 뺐어요)` : ''}`);
        })));
    dropTarget(drop, (files) => addPads(files));
    box.append(list, drop);
    return box;
  }
  function padRow(sheet, pad, index) {
    const gone = pad.audio && missing.has(pad.audio.file);
    const row = h('div', {class: 'cue-pad', dataset: {pad: pad.id}});
    const label = h('input', {class: 'cue-pad-label', value: pad.label, maxLength: UI_LIMITS.padLabel, placeholder: pad.loop ? '예: 저음 드론' : '예: 종이 넘기는 소리', 'aria-label': `${index + 1}번 소리 단추 이름`,
      oninput: () => { pad.label = label.value; changed(); }});
    const loop = h('button', {type: 'button', class: 'cue-seg cue-pad-loop cue-ibtn', title: '켜면 멈출 때까지 되풀이해요. 다른 BGM 단추를 누르면 천천히 바뀌어요.',
      onclick: () => { pad.loop = !pad.loop; pad.touchedLoop = true; changed(true); }}, ico('loop'), '반복(BGM)');
    loop.setAttribute('aria-pressed', String(pad.loop));
    const vol = h('input', {type: 'range', min: 0, max: 100, step: 5, value: pad.volume, 'aria-label': `${index + 1}번 소리 단추 크기`});
    const volText = h('span', {class: 'cue-vol-text', text: `${pad.volume}%`});
    vol.addEventListener('input', () => { pad.volume = Number(vol.value); volText.textContent = `${pad.volume}%`; const p = pads.get(pad.id); if (p && !p.fading) p.el.volume = pad.volume / 100; changed(); });
    const file = pad.audio ? h('span', {class: `cue-pad-file${gone ? ' bad' : ''}`, title: pad.audio.name, text: gone ? '파일을 찾지 못했어요' : `${pad.audio.name || '소리'}${pad.audio.duration ? ` · ${clock(pad.audio.duration)}` : ''}`})
      : h('span', {class: 'cue-pad-file empty', text: '아직 소리가 없어요'});
    const playing = padState(pad.id) === 'playing';
    row.append(h('span', {class: 'cue-pad-no', text: String(index + 1)}), label, file,
      h('div', {class: 'cue-pad-ctl'}, loop, h('label', {class: 'cue-vol'}, h('span', {text: '크기'}), vol, volText),
        btn(playing ? '■' : '▶', () => { if (isLive() && padState(pad.id) !== 'playing') return toast(CUE_TEXT.previewLive); tapPad(pad); }, 'secondary cue-icon', {disabled: !pad.audio || gone, title: '들어 보기', 'aria-label': `${index + 1}번 소리 들어 보기`, dataset: {padPlay: pad.id}}),
        btn(pad.audio ? '바꾸기' : '파일 넣기', () => pickFiles(AUDIO_ACCEPT, false, (f) => void attachPadAudio(pad.id, f[0]))),
        btn('↑', () => { sheet.pads = moveItem(sheet.pads, index, index - 1); changed(true); }, 'secondary cue-icon', {disabled: index === 0, title: '앞으로'}),
        btn('지우기', () => { fadeOut(pad.id, 300); sheet.pads.splice(sheet.pads.indexOf(pad), 1); changed(true); toast(`‘${pad.label || `${index + 1}번`}’ 소리 단추를 지웠어요.`, {label: '되돌리기', run: () => { sheet.pads.splice(Math.min(index, sheet.pads.length), 0, pad); changed(true); }}); }, 'secondary cue-danger')),
      h('p', {class: 'cue-upload hint', role: 'status', hidden: true}));
    dropTarget(row, (files) => { const a = files.find((f) => fileKind(f) === 'audio'); if (a) void attachPadAudio(pad.id, a); else toast('녹음·음악 파일만 넣을 수 있어요.'); });
    queueMicrotask(() => paintPadUpload(pad.id));
    return row;
  }
  function paintPadUpload(padId) {
    const row = editBox.querySelector(`[data-pad="${CSS.escape(String(padId))}"]`), up = uploads.get(padId), line = row?.querySelector('.cue-upload');
    if (!line) return;
    line.hidden = !up; row.classList.toggle('busy', Boolean(up && !up.error));
    if (!up) return;
    line.classList.toggle('bad', Boolean(up.error));
    line.textContent = up.error ? `소리를 넣지 못했어요: ${up.error}` : `소리 넣는 중… ${Math.round((up.pct ?? 0) * 100)}%`;
  }
  function paintUsage() {
    const el = editBox.querySelector('.cue-usage'); if (!el || !usage) return;
    el.textContent = `이 PC에 복사해 둔 사진·녹음 ${sizeText(usage.bytes)} / ${sizeText(usage.limit)} · 녹음은 하나에 ${sizeText(usage.audioMax)}까지`;
  }
  function rowNode(sheet, step, index) {
    const lost = (file) => file && missing.has(file);
    const row = h('li', {class: 'cue-row', dataset: {step: step.id}});
    const handle = h('span', {class: 'cue-handle', title: '끌어서 순서 바꾸기', 'aria-hidden': 'true', text: '⋮⋮'});
    handle.addEventListener('pointerdown', () => { row.draggable = true; });
    row.addEventListener('dragend', () => { row.draggable = false; row.classList.remove('dragging'); });
    row.addEventListener('dragstart', (event) => { if (!row.draggable) return; event.dataTransfer.setData('application/x-cue-step', step.id); event.dataTransfer.effectAllowed = 'move'; row.classList.add('dragging'); });
    // 사진 칸
    const pic = h('div', {class: 'cue-pic'});
    const picFile = step.image?.thumb || step.image?.file;
    if (step.image && !lost(step.image.file)) pic.append(h('img', {src: mediaUrl(picFile), alt: ''}));
    else pic.append(h('span', {class: 'cue-pic-none', text: step.image ? '사진을 찾지 못했어요' : '사진 없음\n(배경 그대로)'}));
    pic.append(h('span', {class: 'cue-num', text: String(index + 1)}));
    const picTools = h('div', {class: 'cue-pic-tools'},
      btn(step.image ? '사진 바꾸기' : '사진 넣기', () => pickFiles(IMAGE_ACCEPT, false, (f) => void attachImage(step.id, f[0]))),
      btn('목록에서', async () => { const [id] = await pickBackgrounds({multiple: false, title: `${index + 1}번 단계 사진 고르기`}); if (id) void attachImage(step.id, {backgroundId: id}); }),
      btn('글자 카드', () => void cardFor(sheet, step), 'secondary', {title: '단계 이름으로 어두운 바탕 글자 배경을 만들어요(예: 사건 1 · 메리 셀레스트호)'}),
      step.image ? btn('빼기', () => { step.image = null; changedStep(step.id); }, 'secondary cue-danger') : null);
    const picCol = h('div', {class: 'cue-pic-col'}, pic, picTools);
    // 제목·목표 시간·채팅
    const title = h('input', {class: 'cue-title', value: step.title, maxLength: UI_LIMITS.title, placeholder: index === 0 ? '단계 이름 (예: 방송 전 대기 화면)' : '단계 이름 (예: 1화 하얀 방)', 'aria-label': `${index + 1}번 단계 이름`,
      oninput: () => { step.title = title.value; changed(); }});
    const minutes = h('input', {class: 'cue-minutes', type: 'number', min: 0, max: UI_LIMITS.minutes, step: 1, value: step.minutes || '', placeholder: '–', 'aria-label': `${index + 1}번 단계 목표 시간(분)`,
      oninput: () => { step.minutes = minutesOf(minutes.value); changed(); }});
    const titleRow = h('div', {class: 'cue-title-row'}, title, h('label', {class: 'cue-minutes-box', title: '이 단계를 몇 분 동안 할지(진행하기에서 남은 시간·계획보다 늦음을 알려 줘요)'}, ico('clock'), minutes, h('span', {text: '분'})));
    const count = h('small', {class: 'cue-count', text: `${step.chat.length}/${UI_LIMITS.chat}`});
    const chat = h('textarea', {class: 'cue-chat', rows: 2, maxLength: UI_LIMITS.chat, value: step.chat, placeholder: '이 단계에서 보낼 채팅 (비워 두면 보내지 않아요)', 'aria-label': `${index + 1}번 단계 채팅`,
      oninput: () => { step.chat = chat.value; count.textContent = `${chat.value.length}/${UI_LIMITS.chat}`; changed(); }});
    const memo = h('textarea', {class: 'cue-memo-text', rows: 2, maxLength: UI_LIMITS.memo, value: step.memo, placeholder: '진행 메모 — 나만 보여요 (예: 불 끄고 시작하기)', 'aria-label': `${index + 1}번 단계 메모`,
      oninput: () => { step.memo = memo.value; changed(); }});
    const memoBox = h('details', {class: 'cue-memo', open: Boolean(step.memo) || openMemos.has(step.id)}, h('summary', {text: '메모 (나만 보기)'}), memo);
    memoBox.addEventListener('toggle', () => { if (memoBox.open) openMemos.add(step.id); else openMemos.delete(step.id); });
    const body = h('div', {class: 'cue-body'}, titleRow,
      h('div', {class: 'cue-chat-box'}, h('span', {class: 'cue-field-label'}, ico('chat'), '채팅', count), chat),
      audioNode(step, index), photosNode(step, index), scriptNode(step, index), pollNode(step, index), memoBox, h('p', {class: 'cue-upload hint', role: 'status', hidden: true}));
    const actions = h('div', {class: 'cue-row-actions'},
      btn('↑', () => { sheet.steps = moveItem(sheet.steps, index, index - 1); changed(true); }, 'secondary cue-icon', {disabled: index === 0, title: '위로', 'aria-label': `${index + 1}번 단계 위로`}),
      btn('↓', () => { sheet.steps = moveItem(sheet.steps, index, index + 1); changed(true); }, 'secondary cue-icon', {disabled: index === sheet.steps.length - 1, title: '아래로', 'aria-label': `${index + 1}번 단계 아래로`}),
      btn('＋', () => insertBlank(sheet, index + 1), 'secondary cue-icon', {title: '아래에 빈 단계 넣기', 'aria-label': `${index + 1}번 단계 아래에 빈 단계 넣기`}),
      btn('복제', () => { if (sheet.steps.length >= UI_LIMITS.steps) return toast(`한 콘텐츠에는 단계를 ${UI_LIMITS.steps}개까지 둘 수 있어요.`); sheet.steps.splice(index + 1, 0, {...structuredClone(step), id: newId(), photos: (step.photos ?? []).map((p) => ({...structuredClone(p), id: newId()}))}); changed(true); }, 'secondary'),
      btn('지우기', () => removeStep(sheet, step), 'secondary cue-danger'));
    row.append(h('div', {class: 'cue-grip'}, handle), picCol, body, actions);
    // 파일을 단계 위에 놓기: 사진 한 장 → 이 단계 사진, 녹음 → 이 단계 녹음, 사진 여러 장 → 이 단계 뒤에 새 단계들
    dropTarget(row, (files) => {
      const images = files.filter((f) => fileKind(f) === 'image'), audios = files.filter((f) => fileKind(f) === 'audio');
      if (images.length > 1) return void addFiles(files, index + 1);
      if (images[0]) void attachImage(step.id, images[0]);
      if (audios[0]) void attachAudio(step.id, audios[0]);
      if (!images.length && !audios.length) toast('사진이나 녹음 파일만 넣을 수 있어요.');
    });
    queueMicrotask(() => paintUpload(step.id));
    return row;
  }
  function audioNode(step, index) {
    const box = h('div', {class: 'cue-audio'});
    if (!step.audio) {
      box.classList.add('empty');
      // 2026-11-07 화면 정리: 빈 녹음 칸은 한 줄로(파일 종류·크기는 단추에 마우스를 올리면 보인다 — 이 단계 위에 끌어다 놓아도 돼요)
      box.append(h('span', {class: 'cue-field-label'}, ico('music'), '녹음'), h('span', {class: 'hint', text: '없음'}),
        btn('녹음 파일 고르기', () => pickFiles(AUDIO_ACCEPT, false, (f) => void attachAudio(step.id, f[0])), 'secondary', {title: `이 단계 위에 끌어다 놓아도 돼요 · MP3·M4A·WAV·OGG·FLAC · ${sizeText(limits().audio)}까지`}));
      return box;
    }
    const gone = missing.has(step.audio.file);
    const previewBtn = btn('▶ 미리 듣기', () => togglePreview(step), 'secondary cue-preview', {dataset: {file: step.audio.file}, disabled: gone});
    const modeAuto = h('button', {type: 'button', class: 'cue-seg', text: '바로 재생', title: '단계를 누르면 배경과 함께 바로 재생해요', onclick: () => { step.audioMode = 'auto'; changedStep(step.id); }});
    const modeBtn = h('button', {type: 'button', class: 'cue-seg', text: '재생 단추로', title: '단계를 눌러도 기다렸다가, ▶ 를 누를 때 재생해요(먼저 설명하고 싶을 때)', onclick: () => { step.audioMode = 'button'; changedStep(step.id); }});
    modeAuto.setAttribute('aria-pressed', String(step.audioMode === 'auto')); modeBtn.setAttribute('aria-pressed', String(step.audioMode !== 'auto'));
    const vol = h('input', {type: 'range', min: 0, max: 100, step: 5, value: step.volume, 'aria-label': `${index + 1}번 단계 녹음 크기`});
    const volText = h('span', {class: 'cue-vol-text', text: `${step.volume}%`});
    vol.addEventListener('input', () => {
      step.volume = Number(vol.value); volText.textContent = `${step.volume}%`;
      if (player.stepId === step.id) player.el.volume = step.volume / 100;
      if (preview.file === step.audio.file) preview.el.volume = step.volume / 100;
      changed();
    });
    box.append(
      h('div', {class: 'cue-audio-top'}, h('span', {class: 'cue-field-label'}, ico('music'), '녹음'),
        h('span', {class: `cue-audio-name${gone ? ' bad' : ''}`, title: step.audio.name, text: gone ? '녹음 파일을 찾지 못했어요 — 다시 넣어 주세요' : step.audio.name || '녹음'}),
        h('span', {class: 'hint', text: [step.audio.duration ? clock(step.audio.duration) : '', step.audio.size ? sizeText(step.audio.size) : ''].filter(Boolean).join(' · ')})),
      h('div', {class: 'cue-audio-ctl'},
        h('div', {class: 'cue-segs', role: 'group', 'aria-label': '녹음 재생 방식'}, modeAuto, modeBtn),
        h('label', {class: 'cue-vol'}, h('span', {text: '크기'}), vol, volText),
        previewBtn,
        btn('바꾸기', () => pickFiles(AUDIO_ACCEPT, false, (f) => void attachAudio(step.id, f[0]))),
        btn('빼기', () => { if (preview.file === step.audio?.file) stopPreview(); step.audio = null; changedStep(step.id); }, 'secondary cue-danger')));
    if (isLive()) { previewBtn.disabled = true; previewBtn.title = CUE_TEXT.previewLive; }
    return box;
  }
  // 대본(나만 보기): 진행하기에서 크게 보여 준다. [BGM]·[SFX]·(잠시 쉼)은 색으로 표시돼요.
  function scriptNode(step, index) {
    const sheet = activeSheet();
    const label = () => { const s = scriptSummary(step.script); return s.chars ? `대본 · ${s.chars.toLocaleString('ko-KR')}자${s.bgm ? ` · BGM ${s.bgm}` : ''}${s.sfx ? ` · 효과음 ${s.sfx}` : ''}${s.photo ? ` · 사진 ${s.photo}` : ''}` : '대본 (나만 보기 · 진행하기에서 크게 보여요)'; };
    const sumLabel = h('span', {text: label()}), summary = h('summary', {}, ico('script'), sumLabel);
    const countText = () => `${[...step.script].length.toLocaleString('ko-KR')}/${UI_LIMITS.script.toLocaleString('ko-KR')}자`;
    const cnt = h('small', {class: 'cue-count', text: countText()});
    const area = h('textarea', {class: 'cue-script-text', rows: 9, maxLength: UI_LIMITS.script, value: step.script,
      placeholder: '이 단계에서 읽을 대본을 붙여 넣으세요.\n[사진] 선장 · [효과음] 종이 넘기는 소리 · [BGM] 저음 드론 · [BGM] 끄기 처럼 적은 줄은 진행하기에서 누르면(또는 Enter) 바로 실행돼요.', 'aria-label': `${index + 1}번 단계 대본`,
      oninput: () => { step.script = area.value; cnt.textContent = countText(); sumLabel.textContent = label(); changed(); }});
    // 신호 넣기: 커서 자리에 [사진]·[효과음]·[BGM] 줄을 한 줄로 넣는다(이름은 이 단계 사진·소리 단추판에서).
    const insert = h('select', {class: 'cue-insert', 'aria-label': '대본에 신호 넣기'}, h('option', {value: '', text: '＋ 신호 넣기…'}),
      (step.photos ?? []).length ? h('optgroup', {label: '사진 바꾸기'}, step.photos.map((p, i) => h('option', {value: `[사진] ${p.label || `#${i + 1}`}`, text: `${i + 1}. ${p.label || '사진'}`})), h('option', {value: '[사진] 다음', text: '다음 사진'})) : null,
      (sheet?.pads ?? []).length ? h('optgroup', {label: '소리 단추'}, sheet.pads.filter((p) => p.label).map((p) => h('option', {value: `${p.loop ? '[BGM]' : '[효과음]'} ${p.label}`, text: `${p.loop ? 'BGM' : '효과음'} · ${p.label}`}))) : null,
      h('optgroup', {label: 'BGM'}, h('option', {value: '[BGM] 작게', text: '↘ BGM 작게'}), h('option', {value: '[BGM] 원래 크기', text: '↗ BGM 원래 크기'}), h('option', {value: '[BGM] 끄기', text: '■ BGM 천천히 끄기'})),
      h('optgroup', {label: '그 밖'}, h('option', {value: '(잠시 쉼)', text: '(잠시 쉼)'})));
    insert.addEventListener('change', () => {
      const v = insert.value; insert.value = ''; if (!v) return;
      const at = area.selectionStart ?? area.value.length, before = area.value.slice(0, at);
      const line = v.startsWith('(') ? v : `${before && !before.endsWith('\n') ? '\n' : ''}${v}\n`;
      area.focus(); area.setRangeText(line, at, area.selectionEnd ?? at, 'end');
      area.dispatchEvent(new Event('input'));
    });
    const tools = h('div', {class: 'cue-script-bar'}, insert, h('span', {class: 'hint', text: '[사진]·[효과음]·[BGM] 줄은 진행하기에서 그 자리 단추가 돼요'}), cnt);
    const box = h('details', {class: 'cue-script-edit', open: openScripts.has(step.id)}, summary, h('div', {class: 'cue-script-wrap'}, tools, area));
    box.addEventListener('toggle', () => { if (box.open) openScripts.add(step.id); else openScripts.delete(step.id); });
    return box;
  }
  // 대본 중간에 바꿀 사진(단계마다 30장까지): 진행하기의 사진 줄·대본의 [사진] 줄·Shift+숫자로 그 자리에서 배경을 바꾼다.
  const openPhotos = new Set();
  function photosNode(step, index) {
    step.photos ??= [];
    const count = step.photos.length;
    const box = h('details', {class: 'cue-photos-edit', open: openPhotos.has(step.id) || count > 0},
      h('summary', {}, ico('photo'), h('span', {text: count ? `대본 중간에 바꿀 사진 · ${count}장` : '대본 중간에 바꿀 사진 넣기'})));
    box.addEventListener('toggle', () => { if (box.open) openPhotos.add(step.id); else openPhotos.delete(step.id); });
    const grid = h('ol', {class: 'cue-photo-grid'});
    step.photos.forEach((p, i) => {
      const name = h('input', {class: 'cue-photo-label', value: p.label, maxLength: UI_LIMITS.photoLabel, placeholder: '이름', 'aria-label': `${index + 1}번 단계 ${i + 1}번 사진 이름`, oninput: () => { p.label = name.value; changed(); }});
      grid.append(h('li', {class: 'cue-photo-item', dataset: {photo: p.id}},
        h('span', {class: 'cue-photo-thumb'}, missing.has(p.image.file) ? h('span', {class: 'cue-card-none', text: '없음'}) : h('img', {src: mediaUrl(p.image.thumb || p.image.file), alt: '', draggable: false}), h('span', {class: 'cue-num', text: String(i + 1)})),
        name,
        h('span', {class: 'cue-photo-tools'},
          btn('←', () => { step.photos = moveItem(step.photos, i, i - 1); changedStep(step.id); }, 'secondary cue-icon', {disabled: i === 0, title: '앞으로'}),
          btn('×', () => { step.photos.splice(i, 1); changedStep(step.id); toast(`${i + 1}번 사진을 뺐어요.`, {label: '되돌리기', run: () => { step.photos.splice(Math.min(i, step.photos.length), 0, p); changedStep(step.id); }}); }, 'secondary cue-icon cue-danger', {title: '빼기'}))));
    });
    const status = h('p', {class: 'cue-photo-status hint', role: 'status', hidden: !photoUploads.has(step.id), text: photoUploads.get(step.id) ?? ''});
    const drop = h('div', {class: 'cue-photo-drop', tabIndex: 0},
      h('span', {class: 'hint', text: '사진 여러 장을 여기에 끌어다 놓으세요(파일 이름 순서). 대본에 [사진] 이름 또는 [사진] 2 라고 적으면 그 자리에서 바로 바꿀 수 있어요 · 진행하기에서 Shift+숫자'}),
      h('div', {class: 'cue-pad-actions'},
        btn('사진 고르기', () => pickFiles(IMAGE_ACCEPT, true, (f) => void addStepPhotos(step, f))),
        btn('배경 목록에서', async () => { const ids = await pickBackgrounds({multiple: true, title: `${index + 1}번 단계 · 대본 중간에 바꿀 사진`}); if (ids.length) void addStepPhotos(step, ids.map((id) => ({backgroundId: id}))); })));
    dropTarget(drop, (files) => void addStepPhotos(step, files));
    dropTarget(grid, (files) => void addStepPhotos(step, files));
    box.append(grid, drop, status);
    return box;
  }
  const photoUploads = new Map(); // 단계 id → 진행 글
  async function addStepPhotos(step, sources) {
    const images = sources.filter((s) => !(s instanceof Blob) || fileKind(s) === 'image');
    const files = images.filter((s) => s instanceof Blob).sort(byName), picked = images.filter((s) => !(s instanceof Blob));
    const list = [...files, ...picked], room = UI_LIMITS.photos - (step.photos?.length ?? 0);
    if (!list.length) return toast('사진(JPEG·PNG·WebP)만 넣을 수 있어요.');
    if (room <= 0) return toast(`한 단계에는 사진을 ${UI_LIMITS.photos}장까지 넣을 수 있어요.`);
    const names = new Map((status?.backgrounds ?? []).map((b) => [b.id, b.name]));
    const take = list.slice(0, room);
    let done = 0, failed = 0;
    for (const src of take) {
      photoUploads.set(step.id, `사진 넣는 중… ${done + 1}/${take.length}`); paintPhotoStatus(step.id);
      try {
        if (src instanceof Blob) { const why = fileProblem(src, 'image', limits()); if (why) throw Error(why); }
        const desc = src instanceof Blob ? await sendFile('image', src, src.name) : await call(`${API}/media/from-background`, {id: src.backgroundId});
        const blob = src instanceof Blob ? src : await (await fetch(mediaUrl(desc.file))).blob();
        const small = await thumbOf(blob), thumb = small ? (await sendFile('thumb', small, 'thumb.jpg')).file : null;
        const label = titleFromName(src instanceof Blob ? src.name : names.get(src.backgroundId) ?? desc.name, UI_LIMITS.photoLabel);
        const target = findById(step.id); if (!target) break;
        (target.photos ??= []).push({id: newId(), label, image: {file: desc.file, thumb, name: desc.name}});
        done++; changedStep(step.id);
      } catch (error) { failed++; toast(error.message || '사진을 넣지 못했어요.'); }
    }
    photoUploads.delete(step.id); paintPhotoStatus(step.id);
    if (done) toast(`사진 ${done}장을 넣었어요.${list.length > take.length ? ` (${UI_LIMITS.photos}장이 넘어 ${list.length - take.length}장은 뺐어요)` : ''}${failed ? ` ${failed}장은 넣지 못했어요.` : ''}`);
  }
  function paintPhotoStatus(stepId) {
    const el = editBox.querySelector(`[data-step="${CSS.escape(String(stepId))}"] .cue-photo-status`); if (!el) return;
    el.hidden = !photoUploads.has(stepId); el.textContent = photoUploads.get(stepId) ?? '';
  }
  // 스푼 투표함 미리설정: 질문 + 선택지(한 줄에 하나, 2~5개) + 여는 방식(단계 누르면 바로 / 진행하기의 단추로)
  function pollNode(step, index) {
    const has = Boolean(step.poll);
    const p = step.poll ?? {title: '', items: [], mode: 'button'};
    const state = h('p', {class: 'cue-poll-state hint'});
    const paintState = () => {
      if (!step.poll) { state.textContent = ''; return; }
      const why = pollProblem(step.poll), extra = pollItemsOf(items.value).extra;
      state.className = `cue-poll-state hint${why || extra ? ' bad' : ' ok'}`;
      state.textContent = why || (extra ? `선택지는 ${UI_LIMITS.pollItems}개까지예요 — 아래 ${extra}줄은 쓰지 않아요.` : step.poll.mode === 'auto' ? '준비됐어요 · 이 단계를 누르면 스푼 투표함이 바로 열려요.' : '준비됐어요 · 진행하기에서 "투표 열기"를 누르면 열려요.');
    };
    const ensure = () => { step.poll ??= {title: '', items: [], mode: 'button'}; return step.poll; };
    const q = h('input', {class: 'cue-poll-title', value: p.title, maxLength: UI_LIMITS.pollTitle, placeholder: '투표 질문 (예: 오늘 가장 무서웠던 사건은?)', 'aria-label': `${index + 1}번 단계 투표 질문`,
      oninput: () => { ensure().title = q.value; paintState(); sumLabel.textContent = sumText(); changed(); }});
    const items = h('textarea', {class: 'cue-poll-items', rows: 5, value: p.items.join('\n'), placeholder: '선택지 · 한 줄에 하나, 2~5개\n메리 셀레스트호\n소머턴 맨', 'aria-label': `${index + 1}번 단계 투표 선택지`,
      oninput: () => { ensure().items = pollItemsOf(items.value).items; paintState(); changed(); }});
    const segAuto = h('button', {type: 'button', class: 'cue-seg', text: '단계 누르면 바로 열기', onclick: () => { ensure().mode = 'auto'; changedStep(step.id); }});
    const segBtn = h('button', {type: 'button', class: 'cue-seg', text: '"투표 열기" 단추로', onclick: () => { ensure().mode = 'button'; changedStep(step.id); }});
    segAuto.setAttribute('aria-pressed', String(p.mode === 'auto')); segBtn.setAttribute('aria-pressed', String(p.mode !== 'auto'));
    const sumText = () => step.poll ? `투표함 · ${step.poll.title.trim() || '질문을 적어 주세요'}` : '스푼 투표함 미리 만들기';
    const sumLabel = h('span', {text: sumText()}), summary = h('summary', {}, ico('poll'), sumLabel);
    const box = h('details', {class: `cue-poll-edit${has ? ' on' : ''}`, open: openPolls.has(step.id)}, summary,
      h('div', {class: 'cue-poll-body'}, q, items,
        h('div', {class: 'cue-poll-ctl'}, h('div', {class: 'cue-segs', role: 'group', 'aria-label': '투표 여는 방식'}, segAuto, segBtn),
          has ? btn('투표 빼기', () => { step.poll = null; openPolls.delete(step.id); changedStep(step.id); }, 'secondary cue-danger') : null),
        state, h('p', {class: 'hint', text: '스푼 자체 투표예요. 이미 열린 투표나 편지함이 있으면 열리지 않아요 — "편지함·투표" 칸에서 먼저 끝내 주세요.'})));
    box.addEventListener('toggle', () => { if (box.open) openPolls.add(step.id); else openPolls.delete(step.id); });
    paintState();
    return box;
  }
  // 단계 이름으로 글자 카드(배경)를 만들어 이 단계 사진으로 넣는다.
  async function cardFor(sheet, step, {quiet = false} = {}) {
    const index = sheet.steps.indexOf(step);
    const t = splitTitle(step.title || `${index + 1}번 단계`);
    try { const file = await makeTitleCard({...t, footer: sheet.name}); await attachImage(step.id, file); if (!quiet) toast('글자 카드를 배경으로 넣었어요.'); }
    catch (error) { toast(error.message || '글자 카드를 만들지 못했어요.'); }
  }

  // ── 대본으로 단계 만들기 ──
  async function openScriptImport() {
    const sheet = activeSheet();
    let parsed = null, timer = null;
    const dialog = h('dialog', {class: 'studio-dialog cue-import', 'aria-label': '대본으로 단계 만들기'});
    const area = h('textarea', {class: 'cue-import-text', rows: 12, placeholder: '대본 전체를 여기에 붙여 넣으세요.\n\n예)\n오프닝 (0:00–0:07)\n[BGM] 저음 드론, 작게 시작\n토요일 밤입니다…\n\n사건 1. 메리 셀레스트호 — 아무도 없는 배 (0:07–0:19)\n…'});
    const sub = h('input', {type: 'checkbox'}), subLabel = h('label', {class: 'cue-check'}, sub, h('span', {text: '작은 제목마다 더 잘게 나누기'}));
    const cards = h('input', {type: 'checkbox', checked: true}), cardsLabel = h('label', {class: 'cue-check'}, cards, h('span', {text: '단계마다 제목 글자 카드를 배경으로 만들기'}));
    const where = h('select', {'aria-label': '어디에 만들까요'},
      h('option', {value: 'new', text: '새 콘텐츠로 만들기'}), sheet ? h('option', {value: 'append', text: `지금 콘텐츠(‘${sheet.name}’) 뒤에 붙이기`}) : null);
    where.value = sheet && !sheet.steps.length ? 'append' : 'new';
    const preview = h('div', {class: 'cue-import-preview', role: 'status'});
    const okBtn = btn('단계 만들기', () => void create(), 'primary');
    const fileBtn = btn('대본 파일 열기 (.txt·.md)', () => pickFiles('.txt,.md,.markdown,text/plain,text/markdown', false, async (f) => { try { area.value = await f[0].text(); refresh(); } catch { toast('파일을 읽지 못했어요.'); } }));
    // 문서 프로그램에서 복사하면 제목(큰 글씨)을 # 로 받아 단계를 더 정확히 나눈다.
    area.addEventListener('paste', (event) => {
      const html = event.clipboardData?.getData('text/html');
      if (!html || !/<h[1-6][\s>]/i.test(html)) return;
      const text = htmlToScript(html);
      if (!text) return;
      event.preventDefault();
      area.setRangeText(text, area.selectionStart, area.selectionEnd, 'end');
      refresh();
    });
    const refresh = () => { clearTimeout(timer); timer = setTimeout(paint, 200); };
    area.addEventListener('input', refresh); sub.addEventListener('change', paint); where.addEventListener('change', paint);
    function paint() {
      const text = area.value;
      parsed = text.trim() ? parseScript(text, {split: sub.checked ? 'sub' : 'auto'}) : null;
      subLabel.hidden = !parsed?.hasSub;
      if (!parsed) { preview.replaceChildren(h('p', {class: 'hint', text: '대본을 붙여 넣으면 어떻게 나뉘는지 여기에 보여 줘요. "오프닝 (0:00–0:07)"처럼 시간이 적힌 제목이 있으면 그 제목마다 단계가 되고, 시간은 목표 시간이 돼요.'})); okBtn.disabled = true; okBtn.textContent = '단계 만들기'; return; }
      const target = where.value === 'append' ? activeSheet() : null;
      const room = UI_LIMITS.steps - (target?.steps.length ?? 0), scriptRoom = UI_LIMITS.scriptTotal - (target ? target.steps.reduce((n, s) => n + s.script.length, 0) : 0);
      const made = stepsFromScript(parsed, {room, scriptRoom});
      const how = {time: '시간이 적힌 제목마다 나눴어요.', heading: '제목마다 나눴어요.', plain: '"오프닝·사건 1·클로징"처럼 혼자 선 줄마다 나눴어요.', single: '나눌 제목을 찾지 못해 한 단계로 만들어요. 각 구간 제목 끝에 "(0:00–0:07)"처럼 시간을 적으면 구간마다 나뉘어요.'}[parsed.mode];
      const total = made.steps.reduce((n, s) => n + s.minutes, 0);
      preview.replaceChildren(
        h('p', {class: 'cue-import-sum'}, h('b', {text: `${made.steps.length}단계`}), h('span', {text: ` · ${how}${total ? ` 계획 모두 ${clockMin(total)}.` : ''}`})),
        parsed.name && where.value === 'new' ? h('p', {class: 'hint', text: `콘텐츠 이름: ${parsed.name}`}) : null,
        h('ol', {class: 'cue-import-list'}, made.steps.map((s, i) => {
          const c = parsed.steps[i].cues;
          return h('li', {}, h('b', {text: s.title || `${i + 1}번 단계`}),
            h('span', {class: 'hint', text: [s.minutes ? `${s.minutes}분` : '', `대본 ${s.script.length.toLocaleString('ko-KR')}자`, c.bgm ? `BGM ${c.bgm}` : '', c.sfx ? `효과음 ${c.sfx}` : '', s.chat ? '채팅' : '', s.poll ? '투표' : '', parsed.steps[i].cut ? '⚠ 1만 자에서 잘려요' : ''].filter(Boolean).join(' · ')}));
        })),
        parsed.before || parsed.after ? h('p', {class: 'hint', text: `첫 구간 앞${parsed.after ? '·마지막 구간 뒤' : ''}의 글(${(parsed.before + parsed.after).toLocaleString('ko-KR')}자 — 개요·준비물·출처 등)은 단계에 넣지 않아요.`}) : null,
        made.dropped ? h('p', {class: 'hint bad', text: `한 콘텐츠에는 단계를 ${UI_LIMITS.steps}개까지 둘 수 있어 ${made.dropped}개는 빼요.`}) : null,
        made.tooLong ? h('p', {class: 'hint bad', text: `대본이 너무 길어요. 한 콘텐츠의 대본은 모두 ${UI_LIMITS.scriptTotal.toLocaleString('ko-KR')}자까지예요 — 새 콘텐츠로 나눠 만들어 주세요.`}) : null,
        h('p', {class: 'hint', text: '[채팅] 한 줄은 그 단계 채팅으로, [투표] 질문 / 선택1 / 선택2 는 그 단계 투표함으로 들어가요.'}));
      okBtn.disabled = !made.steps.length || made.tooLong || (where.value === 'new' && doc.sheets.length >= UI_LIMITS.sheets);
      okBtn.textContent = `${made.steps.length}단계 만들기`;
    }
    async function create() {
      if (!parsed) return;
      let target = where.value === 'append' ? activeSheet() : null;
      if (!target) {
        if (doc.sheets.length >= UI_LIMITS.sheets) return toast(`콘텐츠는 ${UI_LIMITS.sheets}개까지 만들 수 있어요.`);
        target = {id: newId(), name: [...(parsed.name || '대본 콘텐츠')].slice(0, UI_LIMITS.name).join(''), steps: [], pads: []};
        doc.sheets.push(target);
      }
      const made = stepsFromScript(parsed, {room: UI_LIMITS.steps - target.steps.length, scriptRoom: UI_LIMITS.scriptTotal - target.steps.reduce((n, s) => n + s.script.length, 0)});
      if (made.tooLong || !made.steps.length) return;
      target.steps.push(...made.steps); doc.active = target.id; rehearsalId = null; mode = 'edit';
      dialog.close();
      changed(true);
      toast(`단계 ${made.steps.length}개를 만들었어요.${cards.checked ? ' 글자 카드를 만드는 중…' : ''}`);
      if (cards.checked) { for (const s of made.steps) await cardFor(target, s, {quiet: true}); toast(`단계 ${made.steps.length}개와 글자 카드를 만들었어요. 사진을 바꾸려면 단계의 "사진 바꾸기"를 눌러 주세요.`); }
    }
    dialog.append(h('div', {class: 'section-heading'}, h('h2', {}, ico('script'), '대본으로 단계 만들기')),
      h('p', {class: 'hint', text: '대본을 붙여 넣으면 구간마다 단계를 만들어요. 대본은 진행하기에서 크게 보이고(나만 보기), 구간 시간은 목표 시간이 돼요.'}),
      area, h('div', {class: 'cue-import-opts'}, fileBtn, subLabel, cardsLabel, where), preview,
      h('div', {class: 'row cue-picker-actions'}, btn('취소', () => dialog.close()), okBtn));
    dialog.addEventListener('close', () => { clearTimeout(timer); dialog.remove(); }, {once: true});
    document.body.append(dialog); paint(); dialog.showModal(); area.focus();
  }
  function paintPreviewButtons() {
    for (const b of editBox.querySelectorAll('.cue-preview')) b.textContent = preview.file === b.dataset.file && !preview.el.paused ? '■ 멈추기' : '▶ 미리 듣기';
  }
  function paintUpload(stepId) {
    const row = editBox.querySelector(`[data-step="${CSS.escape(String(stepId))}"]`), up = uploads.get(stepId);
    const line = row?.querySelector('.cue-upload'); if (!line) return;
    line.hidden = !up; row.classList.toggle('busy', Boolean(up && !up.error));
    if (!up) return;
    const what = up.kind === 'audio' ? '녹음' : '사진';
    line.classList.toggle('bad', Boolean(up.error));
    line.textContent = up.error ? `${what}을 넣지 못했어요: ${up.error}` : `${what} 넣는 중… ${Math.round((up.pct ?? 0) * 100)}%`;
  }
  // 파일 놓는 곳
  function dropTarget(el, onFiles) {
    const hasFiles = (event) => [...(event.dataTransfer?.types ?? [])].includes('Files');
    el.addEventListener('dragover', (event) => { if (!hasFiles(event)) return; event.preventDefault(); event.stopPropagation(); event.dataTransfer.dropEffect = 'copy'; el.classList.add('drop-over'); });
    el.addEventListener('dragleave', (event) => { if (!el.contains(event.relatedTarget)) el.classList.remove('drop-over'); });
    el.addEventListener('drop', (event) => { if (!hasFiles(event)) return; event.preventDefault(); event.stopPropagation(); el.classList.remove('drop-over'); const files = [...event.dataTransfer.files]; if (files.length) onFiles(files); });
  }
  // 끌어서 순서 바꾸기(단계끼리)
  function reorderTarget(list, sheet) {
    const isStep = (event) => [...(event.dataTransfer?.types ?? [])].includes('application/x-cue-step');
    const clear = () => { for (const r of list.querySelectorAll('.drop-before,.drop-after')) r.classList.remove('drop-before', 'drop-after'); };
    let target = null;
    list.addEventListener('dragover', (event) => {
      if (!isStep(event)) return;
      event.preventDefault(); event.dataTransfer.dropEffect = 'move';
      const row = event.target.closest?.('.cue-row'); clear(); if (!row) { target = null; return; }
      const r = row.getBoundingClientRect(), after = event.clientY > r.top + r.height / 2;
      row.classList.add(after ? 'drop-after' : 'drop-before'); target = {id: row.dataset.step, after};
    });
    list.addEventListener('dragleave', (event) => { if (!list.contains(event.relatedTarget)) clear(); });
    list.addEventListener('drop', (event) => {
      if (!isStep(event)) return;
      event.preventDefault(); clear();
      const id = event.dataTransfer.getData('application/x-cue-step'), from = sheet.steps.findIndex((s) => s.id === id);
      if (from < 0 || !target) return;
      let to = sheet.steps.findIndex((s) => s.id === target.id) + (target.after ? 1 : 0);
      if (from < to) to--;
      if (to !== from) { sheet.steps = moveItem(sheet.steps, from, to); changed(true); }
    });
  }

  // 진행하기
  const run = {};
  function buildRun() {
    run.pic = h('div', {class: 'cue-stage-pic'});
    run.badge = h('span', {class: 'cue-onair'});
    run.picWrap = h('div', {class: 'cue-stage-screen'}, run.pic, run.badge);
    run.pos = h('span', {class: 'cue-stage-pos'});
    run.title = h('h3', {class: 'cue-stage-title'});
    run.memoText = h('span', {});
    run.memo = h('p', {class: 'cue-stage-memo'}, ico('lock'), run.memoText);
    run.chat = h('div', {class: 'cue-stage-chat'});
    run.result = h('div', {class: 'cue-results'});
    run.play = h('button', {type: 'button', class: 'cue-play', 'aria-label': '재생', onclick: () => togglePlay()});
    run.stop = btn('■', () => stopPlayer(), 'secondary cue-stop', {title: '녹음 멈추기', 'aria-label': '녹음 멈추기'});
    run.prev = btn('◀ 이전', () => void navigate('prev'), 'secondary cue-nav');
    // 2026-11-17 UI 검토 S12: 가장 많이 누르는 "다음"이 58×38 회색 단추였고 옆 큰 파란 동그라미는 녹음 재생이었다 → "다음 단계"를 이 화면에서 가장 큰 파란 단추로(→ 키도 적는다)
    run.next = btn('', () => void navigate('next'), 'primary cue-nav cue-next-big', {title: '다음 단계로 넘겨요 (→ 키)', 'aria-keyshortcuts': 'ArrowRight'});
    run.next.append('다음 단계 ▶', h('kbd', {class: 'cue-next-key', text: '→'}));
    run.trackName = h('b', {class: 'cue-track-name'});
    run.trackMode = h('span', {class: 'cue-track-mode'});
    run.bar = h('div', {class: 'cue-progress', role: 'slider', 'aria-label': '녹음 위치', tabIndex: -1}, h('span', {}));
    run.bar.addEventListener('pointerdown', (event) => {
      if (!player.key || !Number.isFinite(player.el.duration)) return;
      const r = run.bar.getBoundingClientRect(); player.el.currentTime = Math.max(0, Math.min(1, (event.clientX - r.left) / r.width)) * player.el.duration; paintPlayer();
    });
    run.time = h('span', {class: 'cue-time'});
    run.other = h('p', {class: 'cue-other hint'});
    run.speaker = h('p', {class: 'cue-speaker hint', text: CUE_TEXT.single});
    run.player = h('div', {class: 'cue-player'}, run.prev, run.play,
      h('div', {class: 'cue-track'}, h('div', {class: 'cue-track-top'}, run.trackName, run.trackMode), run.bar, run.time), run.stop, run.next);
    run.strip = h('div', {class: 'cue-strip', role: 'listbox', 'aria-label': '단계 목록'});
    run.keys = h('p', {class: 'hint cue-keys', text: '← → 이전·다음 단계 · Space 녹음 재생/일시정지 (이 칸을 누른 뒤 써요)'});
    // 진행 시간·다음 단계·투표함·소리 단추·대본(2026-10-14)
    run.clockText = h('span', {});
    run.clock = h('span', {class: 'cue-clock'}, ico('clock'), run.clockText);
    run.stepClock = h('span', {class: 'cue-clock step'});
    run.diff = h('span', {class: 'cue-clock diff'});
    run.nextLine = h('p', {class: 'cue-next'});
    run.poll = h('div', {class: 'cue-poll-run'});
    run.pads = h('div', {class: 'cue-pads-run', role: 'group', 'aria-label': '소리 단추'});
    run.scriptBody = h('div', {class: 'cue-script-body', tabIndex: 0});
    run.scriptSize = h('span', {class: 'cue-script-size'});
    run.scriptBigBtn = btn('', () => { scriptBig = !scriptBig; setPref('scriptBig', scriptBig ? '1' : '0'); paintScriptTools(); }, 'secondary');
    run.nextCue = h('button', {type: 'button', class: 'cue-next-cue', onclick: () => fireNextCue()});
    run.script = h('section', {class: 'cue-script-run', 'aria-label': '대본'},
      h('div', {class: 'cue-script-head'}, h('b', {}, ico('script'), '대본'), h('span', {class: 'hint', text: '나만 보여요 · 색 있는 줄은 누르면 바로 실행돼요'}),
        h('div', {class: 'cue-script-tools'}, btn('가−', () => sizeBy(-1), 'secondary cue-icon', {title: '글자 작게'}), run.scriptSize, btn('가+', () => sizeBy(1), 'secondary cue-icon', {title: '글자 크게'}), run.scriptBigBtn)),
      run.nextCue, run.scriptBody);
    // 이 단계의 사진(대표 사진 + 대본 중간에 바꿀 사진): 누르면 배경이 바로 바뀐다. Shift+숫자.
    run.photos = h('div', {class: 'cue-photos-run', role: 'group', 'aria-label': '이 단계 사진'});
    runBox.replaceChildren(
      h('div', {class: 'cue-stage'}, run.picWrap, h('div', {class: 'cue-stage-info'}, h('div', {class: 'cue-stage-top'}, run.pos, run.clock, run.stepClock, run.diff), run.title, run.nextLine, run.memo, run.chat, run.poll, run.result)),
      run.photos, run.player, run.pads, run.other, run.speaker, run.script, run.strip, run.keys);
    run.keys.textContent = '← → 이전·다음 단계 · Enter 다음 신호 · 1~9 소리 단추 · Shift+1~9 사진 · Space 녹음 재생/일시정지 (이 칸을 누른 뒤 써요)';
    paintScriptTools();
  }
  function paintPhotos(sheet, step) {
    const list = step ? [...(step.image ? [{id: 'main', label: '대표 사진', image: step.image}] : []), ...(step.photos ?? [])] : [];
    run.photos.hidden = !(step?.photos?.length);
    const sig = JSON.stringify([step?.id, list.map((p) => [p.id, p.label, p.image.thumb ?? p.image.file]), [...missing]]);
    if (run.photos.dataset.sig !== sig) {
      run.photos.dataset.sig = sig;
      let n = 0;
      run.photos.replaceChildren(h('span', {class: 'cue-pads-label'}, ico('photo'), '사진'),
        ...list.map((p) => {
          const key = p.id === 'main' ? '' : String(++n);
          return h('button', {type: 'button', class: 'cue-photo-btn', dataset: {photo: p.id}, title: `${p.label || '사진'}${key && n <= 9 ? ` · Shift+${key}` : ''}`, onclick: () => void showPhoto(step, p.id)},
            missing.has(p.image.file) ? h('span', {class: 'cue-card-none', text: '없음'}) : h('img', {src: mediaUrl(p.image.thumb || p.image.file), alt: '', draggable: false}),
            h('span', {class: 'cue-photo-name', text: `${key && n <= 9 ? `${key} ` : ''}${p.label || '사진'}`}));
        }),
        btn('다음 사진 ▶', () => void nextPhoto(step), 'secondary cue-photo-next'));
    }
    const now = photoNow(sheet, step), o = onAirFor(sheet);
    for (const b of run.photos.querySelectorAll('.cue-photo-btn')) {
      const on = b.dataset.photo === now;
      b.classList.toggle('on', on);
      b.classList.toggle('pending', on && isLive() && o?.photo?.state === 'pending');
      b.classList.toggle('bad', on && isLive() && o?.photo?.state === 'error');
    }
  }
  function sizeBy(d) { scriptSize = Math.max(13, Math.min(30, scriptSize + d)); setPref('scriptSize', scriptSize); paintScriptTools(); }
  function paintScriptTools() {
    if (!run.scriptBody) return;
    run.scriptBody.style.fontSize = `${scriptSize}px`;
    run.scriptSize.textContent = `${scriptSize}`;
    run.scriptBigBtn.textContent = scriptBig ? '대본 보통' : '대본 크게';
    root.dataset.script = scriptBig ? 'big' : 'normal';
  }
  // 신호가 할 일을 짧게(대본 속 단추 오른쪽)
  function actText(a, cue) {
    if (a.act === 'play') return [ico(a.pads.some((p) => p.loop) ? 'loop' : 'bell'), `${a.pads.map((p) => p.label || '소리').join(' + ')}${a.pads.some((p) => !p.audio) ? ' (파일 없음)' : ''}`];
    if (a.act === 'fade') return '■ BGM 천천히 끄기';
    if (a.act === 'duck') return '↘ BGM 작게';
    if (a.act === 'up') return '↗ BGM 원래 크기';
    if (a.act === 'photo') return [ico('photo'), a.photo.label || '사진'];
    if (a.act === 'next-photo') return [ico('photo'), '다음 사진'];
    return cue.kind === 'photo' ? '연결된 사진 없음' : '연결된 소리 없음';
  }
  // 대본 그리기(단계·대본·단추가 바뀔 때만 — 읽던 자리가 1초마다 처음으로 돌아가지 않게).
  // [효과음]·[BGM]·[사진] 줄은 그 자리의 단추: 누르면 바로 실행, Enter = 다음 신호.
  function paintScript(step) {
    const sheet = activeSheet();
    const sig = step ? JSON.stringify([step.id, step.script.length, step.script.slice(0, 40), (sheet?.pads ?? []).map((p) => [p.id, p.label, p.loop, Boolean(p.audio)]), (step.photos ?? []).map((p) => [p.id, p.label])]) : '';
    if (run.scriptBody.dataset.sig !== sig) {
      const same = run.scriptBody.dataset.step === (step?.id ?? '');
      run.scriptBody.dataset.sig = sig; run.scriptBody.dataset.step = step?.id ?? '';
      run.script.hidden = !step?.script?.trim();
      const blocks = scriptBlocks(step?.script ?? '');
      run.scriptBody.replaceChildren(...blocks.map((b, i) => {
        if (b.type === 'gap') return h('div', {class: 'cue-sb-gap'});
        if (b.type === 'head') return h('h4', {class: 'cue-sb-head', text: b.text});
        if (b.type === 'cue') {
          if (!['bgm', 'sfx', 'photo'].includes(b.kind)) return h('p', {class: `cue-sb-cue ${b.kind}`}, h('b', {text: b.label}), h('span', {class: 'cue-sb-text', text: b.text}));
          const a = cueAction(b, {pads: sheet?.pads ?? [], photos: step.photos ?? []});
          return h('button', {type: 'button', class: `cue-sb-cue ${b.kind} act${a.act === 'none' ? ' off' : ''}`, dataset: {cue: String(i)}, title: a.act === 'none' ? (a.why || '') : '누르면 바로 실행해요',
            onclick: () => { if (runCue({...b, index: i}, step)) { cueProgress.set(step.id, i); paintCueMarks(step); } }},
            h('b', {text: b.label}), h('span', {class: 'cue-sb-text', text: b.text}), h('span', {class: 'cue-sb-act'}, actText(a, b)));
        }
        return h('p', {class: 'cue-sb-line'}, b.parts.map((p) => p.t === 'pause' ? h('span', {class: 'cue-sb-pause', text: p.v}) : document.createTextNode(p.v)));
      }));
      if (!same) run.scriptBody.scrollTop = 0;
    }
    paintCueMarks(step);
  }
  // 실행한 신호는 ✓, 다음 신호는 강조 + 맨 위 "다음 신호" 단추
  const resolverFor = (step) => (c) => cueAction(c, {pads: activeSheet()?.pads ?? [], photos: step?.photos ?? []});
  function paintCueMarks(step) {
    const last = step ? cueProgress.get(step.id) ?? -1 : -1, cues = step ? scriptCues(step.script) : [];
    const next = step ? nextCue(cues, last, resolverFor(step)) : null;
    for (const el of run.scriptBody.querySelectorAll('[data-cue]')) {
      const i = Number(el.dataset.cue);
      el.classList.toggle('done', i <= last); el.classList.toggle('next', i === next?.index);
    }
    run.nextCue.hidden = !cues.length;
    run.nextCue.disabled = !next;
    const sig = `${next?.index ?? -1}:${cues.length}`;
    if (run.nextCue.dataset.sig !== sig) {
      run.nextCue.dataset.sig = sig;
      run.nextCue.replaceChildren(h('span', {class: 'cue-key', text: 'Enter'}), h('span', {text: next ? `다음 신호 · [${next.label}] ${next.text}` : cues.length ? '이 단계의 신호를 모두 냈어요' : ''}));
    }
  }
  function fireNextCue({scroll = true} = {}) {
    const sheet = activeSheet(), step = stepOf(sheet, focusId(sheet));
    if (!step) return;
    const cue = nextCue(scriptCues(step.script), cueProgress.get(step.id) ?? -1, resolverFor(step));
    if (!cue) return toast('이 단계에는 더 낼 신호가 없어요. → 로 다음 단계로 넘어가세요.');
    runCue(cue, step, sheet);
    cueProgress.set(step.id, cue.index); paintCueMarks(step);
    // 실행한 신호를 대본 칸 위쪽에 두어, 이어서 읽을 글이 보이게
    const el = scroll && run.scriptBody.querySelector(`[data-cue="${cue.index}"]`);
    if (el) run.scriptBody.scrollTo({top: Math.max(0, el.offsetTop - 24), behavior: 'smooth'});
  }
  function paintPads() {
    for (const b of editBox.querySelectorAll('[data-pad-play]')) b.textContent = padState(b.dataset.padPlay) === 'playing' ? '■' : '▶';
    if (!run.pads || mode !== 'run') return;
    const sheet = activeSheet(), list = (sheet?.pads ?? []).filter((p) => p.label?.trim() || p.audio);
    run.pads.hidden = !list.length;
    const sig = JSON.stringify(list.map((p) => [p.id, p.label, p.audio?.file, p.loop, missing.has(p.audio?.file)]));
    if (run.pads.dataset.sig !== sig) {
      run.pads.dataset.sig = sig;
      run.pads.replaceChildren(h('span', {class: 'cue-pads-label'}, ico('sound'), '소리'),
        ...list.map((p, i) => h('button', {type: 'button', class: `cue-pad-btn${p.loop ? ' loop' : ''}`, dataset: {pad: p.id}, disabled: !p.audio || missing.has(p.audio.file),
          title: !p.audio ? '준비하기 › 소리 단추판에서 소리를 넣어 주세요' : p.loop ? '누르면 되풀이해 틀고, 다시 누르면 천천히 꺼져요' : '누르면 한 번 틀어요', onclick: () => tapPad(p)},
          i < 10 ? h('span', {class: 'cue-key', text: String((i + 1) % 10)}) : null, h('span', {class: 'cue-pad-icon'}, ico(p.loop ? 'loop' : 'bell')), h('span', {text: p.label || p.audio?.name || '소리'}))),
        btn('■ 모두 끄기', () => stopPads(1200), 'secondary cue-pads-stop'));
    }
    for (const b of run.pads.querySelectorAll('.cue-pad-btn')) { const st = padState(b.dataset.pad); b.classList.toggle('playing', st === 'playing'); b.classList.toggle('fading', Boolean(pads.get(b.dataset.pad)?.fading)); }
    const stop = run.pads.querySelector('.cue-pads-stop'); if (stop) stop.disabled = !pads.size;
  }
  const barOf = (pct) => { const i = h('i'); i.style.width = `${pct}%`; return h('span', {class: 'cue-poll-bar'}, i); };
  // 투표함(진행하기): 리허설엔 모양만, 방송 중엔 열기·지금 표 수·끝내기·마지막 결과
  function paintPoll(step, shown, liveNow, onAir) {
    if (!step?.poll) { run.poll.hidden = true; run.poll.replaceChildren(); run.poll.dataset.sig = ''; return; }
    run.poll.hidden = false;
    const why = pollProblem(step.poll), st = shown && liveNow ? onAir?.poll : null;
    // 바뀐 것이 있을 때만 다시 그린다(1초마다 다시 그리면 누르는 중인 단추가 사라질 수 있다).
    const sig = JSON.stringify([step.id, step.poll, why, shown, liveNow, applying, st, st?.state === 'open' && pollLive?.id === st.id ? [pollLive.poll, pollLive.error] : null]);
    if (run.poll.dataset.sig === sig) return;
    run.poll.dataset.sig = sig;
    const rows = (data) => {
      const list = pollRowsOf(data, step.poll.items), sum = list.reduce((n, r) => n + (r.count ?? 0), 0);
      return h('ol', {class: 'cue-poll-rows'}, list.map((r) => h('li', {}, h('span', {class: 'cue-poll-name', text: r.name}),
        barOf(sum && r.count !== null ? Math.round((r.count / sum) * 100) : 0),
        h('b', {text: r.count === null ? '–' : `${r.count}표`}))));
    };
    const head = h('div', {class: 'cue-poll-head'}, h('b', {}, ico('poll'), '투표함'), h('span', {class: 'cue-poll-q', text: step.poll.title || '(질문 없음)'}));
    const kids = [head];
    if (why) kids.push(h('p', {class: 'cue-poll-note bad', text: `${why} ("준비하기"에서 채워 주세요)`}));
    else if (!liveNow) kids.push(rows(null), h('p', {class: 'cue-poll-note', text: step.poll.mode === 'auto' ? '방송 중엔 이 단계를 누르면 바로 열려요 · 리허설이라 열지 않아요' : '방송 중엔 "투표 열기"를 눌러 열어요 · 리허설이라 열지 않아요'}));
    else if (!shown) kids.push(h('p', {class: 'cue-poll-note', text: step.poll.mode === 'auto' ? '이 단계를 누르면 투표가 바로 열려요' : '이 단계를 내보낸 뒤 "투표 열기"로 열어요'}));
    else if (st?.state === 'pending') kids.push(h('p', {class: 'cue-poll-note', text: '투표를 여는 중…'}));
    else if (st?.state === 'open') {
      const data = pollLive?.id === st.id ? pollLive.poll : null;
      kids.push(rows(data), h('div', {class: 'cue-poll-actions'}, h('span', {class: 'cue-poll-live', text: '● 투표 중'}),
        h('span', {class: 'hint', text: pollLive?.error ? `표 수를 읽지 못했어요: ${pollLive.error}` : data ? '6초마다 새로 읽어요' : '표 수를 읽는 중…'}), btn('투표 끝내기', () => void closePoll(), 'secondary cue-danger')));
    } else if (st?.state === 'closed') kids.push(rows(st.result), h('div', {class: 'cue-poll-actions'}, h('span', {class: 'hint', text: '투표가 끝났어요 · 최종 결과'}), btn('다시 열기', () => void go(step.id, 'poll'), 'secondary')));
    else if (st?.state === 'error') kids.push(h('p', {class: 'cue-poll-note bad', text: st.error}), h('div', {class: 'cue-poll-actions'}, btn('다시 열기', () => void go(step.id, 'poll'), 'primary')));
    else kids.push(rows(null), h('div', {class: 'cue-poll-actions'}, ibtn('poll', '투표 열기', () => void go(step.id, 'poll'), 'primary cue-poll-open', {disabled: applying})));
    run.poll.replaceChildren(...kids);
  }
  function paintClock(sheet, step, index, shown, liveNow) {
    const now = Date.now(), prog = live()?.progress?.[sheet.id];
    const startAt = liveNow ? (prog?.liveId === status.broadcast.liveId ? prog.startedAt : 0) : rehearsalSheet === sheet.id ? rehearsalStart : 0;
    const stepAt = shown ? (liveNow ? onAirFor(sheet)?.at : rehearsalAt) : 0;
    const showSec = startAt ? (now - startAt) / 1000 : 0, stepSec = stepAt ? (now - stepAt) / 1000 : 0;
    const fromIndex = liveNow ? (prog?.liveId === status.broadcast.liveId ? prog.startIndex ?? 0 : 0) : rehearsalFrom;
    const plan = schedule(sheet.steps, index, {showSec, stepSec, fromIndex});
    run.clock.hidden = !startAt; run.clockText.textContent = startAt ? `진행 ${clock(showSec)}${plan.total ? ` / 계획 ${clock(plan.total * 60)}` : ''}` : '';
    run.stepClock.hidden = !(shown && (stepAt || step?.minutes));
    run.stepClock.dataset.tone = shown ? plan.step.tone : 'none';
    run.stepClock.textContent = !shown ? '' : step?.minutes ? (plan.step.over ? `이 단계 ${clock(stepSec)} · ${clock(plan.step.over)} 넘었어요` : `이 단계 ${clock(stepSec)} / ${step.minutes}분`) : `이 단계 ${clock(stepSec)}`;
    const dt = shown && startAt ? diffText(plan.diff) : '';
    run.diff.hidden = !dt; run.diff.textContent = dt;
    run.diff.dataset.tone = plan.diff === null ? 'none' : plan.diff >= 300 ? 'over' : plan.diff >= 120 ? 'warn' : 'ok';
  }
  function cardNode(step, index) {
    const file = step.image?.thumb || step.image?.file;
    const icons = [];
    if (step.chat.trim()) icons.push(h('span', {class: 'cue-ico', title: '채팅을 보내요', role: 'img', 'aria-label': '채팅을 보내요'}, ico('chat')));
    if (step.audio) icons.push(h('span', {class: `cue-ico${step.audioMode === 'auto' ? ' auto' : ''}`, title: step.audioMode === 'auto' ? '녹음을 바로 재생해요' : '녹음은 ▶ 를 눌러 재생해요'}, ico('sound'), step.audioMode === 'auto' ? '바로' : '단추'));
    if (step.photos?.length) icons.push(h('span', {class: 'cue-ico', title: '대본 중간에 바꿀 사진'}, ico('photo'), String(step.photos.length)));
    if (step.script?.trim()) icons.push(h('span', {class: 'cue-ico', title: '대본이 있어요', role: 'img', 'aria-label': '대본이 있어요'}, ico('script')));
    if (step.poll) icons.push(h('span', {class: `cue-ico${step.poll.mode === 'auto' ? ' auto' : ''}`, title: step.poll.mode === 'auto' ? '누르면 투표가 바로 열려요' : '투표는 "투표 열기"로 열어요', role: 'img', 'aria-label': step.poll.mode === 'auto' ? '누르면 투표가 바로 열려요' : '투표는 "투표 열기"로 열어요'}, ico('poll')));
    if (step.minutes) icons.push(h('span', {class: 'cue-ico muted', title: '목표 시간', text: `${step.minutes}분`}));
    if (!step.image) icons.push(h('span', {class: 'cue-ico muted', title: '배경은 그대로 둬요', text: '배경 그대로'}));
    return h('button', {type: 'button', class: 'cue-card', role: 'option', dataset: {step: step.id}, onclick: () => void go(step.id), title: step.title || `${index + 1}번 단계`},
      h('span', {class: 'cue-card-pic'}, file && !missing.has(step.image.file) ? h('img', {src: mediaUrl(file), alt: '', draggable: false}) : h('span', {class: 'cue-card-none', text: step.image ? '사진 없음' : '배경 그대로'}),
        h('span', {class: 'cue-num', text: String(index + 1)}), h('span', {class: 'cue-card-flag'})),
      h('span', {class: 'cue-card-title', text: step.title || `${index + 1}번 단계`}),
      h('span', {class: 'cue-card-icons'}, icons));
  }
  function paintRun() {
    const sheet = activeSheet(); if (!sheet || mode !== 'run') return;
    if (!run.strip || !runBox.contains(run.strip)) buildRun();
    const sig = JSON.stringify([sheet.id, sheet.steps.map((s) => [s.id, s.title, s.image?.thumb ?? s.image?.file, s.chat.trim() ? 1 : 0, s.audio?.file, s.audioMode, s.script ? 1 : 0, s.poll ? 1 : 0, s.photos?.length ?? 0, s.minutes]), [...missing]]);
    if (sig !== stripSig) {
      stripSig = sig;
      run.strip.replaceChildren(...sheet.steps.map(cardNode));
      if (!sheet.steps.length) run.strip.append(h('p', {class: 'hint cue-strip-empty', text: '단계가 없어요. "준비하기"에서 사진을 넣어 주세요.'}));
      requestAnimationFrame(() => centerCard(focusId(sheet), false));
    }
    const liveNow = isLive(), current = currentId(sheet), focus = focusId(sheet), onAir = onAirFor(sheet);
    for (const card of run.strip.querySelectorAll('.cue-card')) {
      const id = card.dataset.step, on = id === current;
      card.classList.toggle('current', on); card.classList.toggle('live', on && liveNow); card.classList.toggle('pending', id === pendingId);
      card.setAttribute('aria-selected', String(on));
      card.querySelector('.cue-card-flag').textContent = id === pendingId ? '내보내는 중…' : on ? (liveNow ? 'ON AIR' : '리허설') : '';
      card.disabled = applying && id !== pendingId;
    }
    const step = stepOf(sheet, focus), index = sheet.steps.indexOf(step);
    run.pos.textContent = step ? `${index + 1} / ${sheet.steps.length}` : `0 / ${sheet.steps.length}`;
    run.title.textContent = step ? step.title || `${index + 1}번 단계` : '단계가 없어요';
    run.memo.hidden = !step?.memo; run.memoText.textContent = step?.memo ?? '';
    const nextStep = index >= 0 ? sheet.steps[index + 1] : null;
    run.nextLine.hidden = !nextStep; run.nextLine.textContent = nextStep ? `다음 ▶ ${index + 2}. ${nextStep.title || `${index + 2}번 단계`}${nextStep.minutes ? ` · ${nextStep.minutes}분` : ''}` : '';
    // 큰 화면: 지금 나간 사진(대본 중간에 바꾼 사진이면 그 사진)
    const nowPhoto = photoNow(sheet, step), extraPhoto = nowPhoto && nowPhoto !== 'main' ? step.photos?.find((p) => p.id === nowPhoto) : null;
    const file = extraPhoto?.image?.file ?? step?.image?.file;
    const picKey = file && !missing.has(file) ? file : '';
    if (run.pic.dataset.file !== picKey) {
      run.pic.dataset.file = picKey;
      run.pic.replaceChildren(picKey ? h('img', {src: viewUrl(picKey), alt: '', decoding: 'async'}) : h('span', {class: 'cue-stage-none', text: step?.image ? '사진 파일을 찾지 못했어요' : '이 단계는 배경을 그대로 둬요'}));
    }
    const shown = step && step.id === current;
    run.picWrap.dataset.state = !step ? 'none' : step.id === pendingId ? 'pending' : shown ? (liveNow ? 'live' : 'rehearsal') : 'waiting';
    const bgFailed = shown && liveNow && onAir?.background?.state === 'error';
    run.badge.textContent = bgFailed ? 'ON AIR · 배경은 그대로예요' : run.picWrap.dataset.state === 'live' ? 'ON AIR' : run.picWrap.dataset.state === 'rehearsal' ? '리허설' : run.picWrap.dataset.state === 'pending' ? '내보내는 중…' : liveNow ? '아직 안 나갔어요 · 누르면 시작' : '눌러서 미리 보기';
    // 채팅·결과
    const text = step?.chat?.trim();
    run.chat.replaceChildren(text ? h('div', {class: 'cue-bubble'}, h('span', {class: 'cue-bubble-who', text: '내 채팅'}), h('p', {text})) : h('p', {class: 'hint', text: '이 단계에는 채팅이 없어요.'}));
    const lines = [];
    if (shown && liveNow && onAir) {
      const bg = onAir.background, ch = onAir.chat;
      // 배경: 바뀌는 중이 아니면 언제나 "배경 다시 내보내기"(캐치마인드·배경 목록으로 바뀐 뒤에도 이 단계 사진으로 돌릴 수 있게, 2026-10-09).
      if (step.image) lines.push(resultLine('배경', backgroundResult(bg),
        bg?.state === 'pending' ? null : btn(bg?.state === 'error' ? '다시 해 보기' : '배경 다시 내보내기', () => void go(step.id, 'background'), 'secondary cue-rebg')));
      // 채팅: 보냈는지 모르면(시간 초과 등) "결과 불확실" — 채팅 창에서 확인한 뒤에만 다시 보내세요(두 번 나갈 수 있어요).
      if (text) lines.push(resultLine('채팅', ch?.state === 'sent' ? ['ok', '보냈어요'] : ch?.state === 'error' ? ['bad', ch.error] : ch?.state === 'uncertain' ? ['wait', ch.error] : ch?.state === 'pending' ? ['wait', '보내는 중…'] : ['wait', '기다리는 중'],
        ch?.state === 'pending' ? null : btn('다시 보내기', () => void go(step.id, 'chat'), 'secondary cue-resend')));
    } else if (shown && !liveNow) {
      if (step.image) lines.push(resultLine('배경', ['soft', '리허설이라 스푼에 보내지 않았어요']));
      if (text) lines.push(resultLine('채팅', ['soft', '리허설이라 보내지 않았어요']));
    }
    run.result.replaceChildren(...lines);
    paintClock(sheet, step, index, Boolean(shown), liveNow);
    paintPoll(step, Boolean(shown), liveNow, onAir);
    paintPhotos(sheet, step);
    paintScript(step);
    paintPads();
    run.prev.disabled = !sheet.steps.length || applying || (current !== null && sheet.steps[0]?.id === current);
    run.next.disabled = !sheet.steps.length || applying || sheet.steps.at(-1)?.id === current;
    paintPlayer();
  }
  function resultLine(label, [tone, text], action = null) {
    return h('div', {class: `cue-result ${tone}`}, h('b', {text: label}), h('span', {text}), action);
  }
  function paintPlayer() {
    if (!run.play || mode !== 'run') return;
    const sheet = activeSheet(), step = stepOf(sheet, focusId(sheet));
    const has = step?.audio && !missing.has(step.audio.file), mine = has && player.key === audioKey(step);
    const playing = Boolean(player.key) && !player.el.paused;
    const target = mine || !has ? player.key : null;
    run.play.disabled = !has && !player.key;
    // 녹음이 없는 단계면 재생 단추를 작게(큰 파란 동그라미가 "다음"보다 눈에 띄지 않게)
    run.play.classList.toggle('cue-play-empty', !has && !player.key);
    run.play.classList.toggle('playing', (mine || !has) && playing);
    run.play.textContent = (mine || !has) && playing ? '❚❚' : '▶';
    run.play.setAttribute('aria-label', (mine || !has) && playing ? '일시정지' : '재생');
    run.stop.disabled = !player.key;
    const dur = target && Number.isFinite(player.el.duration) ? player.el.duration : has ? step.audio.duration : 0;
    const pos = target ? player.el.currentTime || 0 : 0;
    run.trackName.textContent = has ? step.audio.name || '녹음' : player.key ? player.name : '이 단계에는 녹음이 없어요';
    run.trackMode.textContent = has ? (step.audioMode === 'auto' ? '바로 재생' : '재생 단추로') : '';
    run.trackMode.hidden = !has;
    run.bar.firstElementChild.style.width = dur ? `${Math.min(100, (pos / dur) * 100)}%` : '0%';
    run.time.textContent = dur ? `${clock(pos)} / ${clock(dur)} · 남은 ${clock(dur - pos)}` : has || player.key ? '0:00' : '';
    // 다른 단계의 녹음이 아직 나오고 있으면 알려 준다(■ 로 멈출 수 있다).
    const otherStep = player.key && !mine ? stepOf(sheet, player.stepId) : null;
    run.other.hidden = !(player.key && !mine && has && playing);
    run.other.textContent = run.other.hidden ? '' : `지금 나오는 녹음: ${otherStep ? `${sheet.steps.indexOf(otherStep) + 1}번 ${otherStep.title || ''}`.trim() : player.name} · ▶ 를 누르면 이 단계 녹음으로 바뀌어요.`;
    const s = status?.inputMixer?.settings;
    run.speaker.hidden = !(s?.mode !== 'split');
  }

  // ── 송출 상태(1초마다 app.js 가 보낸다) ──
  addEventListener('jun-input-status', (event) => {
    status = event.detail;
    const liveNow = isLive();
    // 방송이 시작되면 진행하기로 넘어간다(방송마다 한 번 — 그 뒤에 DJ가 준비하기로 바꾸면 그대로 둔다).
    if (liveNow && !wasLive) { rehearsalId = null; if (mode !== 'run' && mode !== 'rec') setMode('run'); } // 녹화방송 탭을 보고 있으면 그대로(녹화본을 틀려는 중)
    if (!liveNow && wasLive) { if (player.live) stopPlayer(); liveState = null; }
    if (liveNow !== wasLive) listSig = '';
    wasLive = liveNow;
    if (!applying && status?.cue) liveState = status.cue;
    paintHeader();
    if (mode === 'run') paintRun(); else if (mode === 'edit' && !listSig && activeSheet()) paintEdit(activeSheet());
  });

  void load().then(() => { mode = isLive() ? 'run' : 'edit'; render(); });
  return {load, go, togglePlay, stopPlayer, get doc() { return doc; }};
}

if (typeof document !== 'undefined' && !new URLSearchParams(location.search).has('chatOnly')) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setupCue(), {once: true}); else setupCue();
}

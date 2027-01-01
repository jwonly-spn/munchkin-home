// 송출 장면(2026-12-12 대격변 묶음 6) — 배경 1~9 숫자 키를 "배경 + 방제 + 소리" 묶음으로 넓힌다.
//  장면 하나 = {name, bg(배경 id | null=그대로), title(방제 | null=그대로), pc·mic(음량 0~100 | null=그대로), echo('off'|'soft'|'karaoke' | null=그대로)}.
//  저장은 이 PC 에만(localStorage jun-studio-scenes — ui-preferences 백업·이사에 같이 들어간다). 서버로 보내지 않는다.
//  바꾸는 길은 모두 이미 있는 길: 배경 /api/backgrounds/select(방송 중이면 엔진의 배경 바꾸기 줄 — 겹쳐 눌러도 마지막 것만) ·
//   방제 /api/live-edit(방송 중에만 · 엔진이 다른 변경 중이면 거절) · 음량 /api/input-mixer(따로 받기에서만, 1초에 걸쳐 조금씩 = 부드럽게) · 에코 /api/voice-echo.
//  배경 사진이 바뀌는 모습(페이드)은 스푼 앱이 그리는 것이라 여기서 바꿀 수 없다.
//  숫자 키: 방송 중 1~9 — 그 번호 장면이 있으면 장면, 없으면 예전처럼 배경판의 n 번째 사진(app.js). 조건(글 칸·창·콘텐츠 진행 중)은 배경 키와 같다.
//  봇 설치본에는 이 파일이 없다(tools/strip-lists.mjs).
import {bgHotkeyIndex, isTypingElement} from './bg-hotkeys.js';

export const SCENES_KEY = 'jun-studio-scenes';
export const SCENE_MAX = 9, NAME_MAX = 12, TITLE_MAX = 60;
export const ECHO_NAMES = Object.freeze({off: '에코 끄기', soft: '에코 약하게', karaoke: '에코 노래방'});
const RAMP_STEPS = 5, RAMP_MS = 1000;

const vol = (v) => (v === null || v === undefined || v === '' ? null : Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 100 ? Number(v) : null);
const text = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
export function normalizeScene(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const scene = {
    name: text(raw.name, NAME_MAX), bg: typeof raw.bg === 'string' && raw.bg ? raw.bg.slice(0, 120) : null, title: text(raw.title, TITLE_MAX),
    pc: vol(raw.pc), mic: vol(raw.mic), echo: Object.hasOwn(ECHO_NAMES, raw.echo) ? raw.echo : null
  };
  if (!scene.name) return null;
  return scene;
}
// 빈 자리는 null(번호 = 자리 + 1)
export function readScenes(storage) {
  let list = [];
  try { const v = JSON.parse(storage?.getItem(SCENES_KEY) || 'null'); if (Array.isArray(v?.scenes)) list = v.scenes; } catch {}
  return Array.from({length: SCENE_MAX}, (_, i) => normalizeScene(list[i]));
}
export function writeScenes(storage, scenes) {
  const clean = Array.from({length: SCENE_MAX}, (_, i) => normalizeScene(scenes[i]));
  try { if (clean.every((s) => !s)) storage?.removeItem(SCENES_KEY); else storage?.setItem(SCENES_KEY, JSON.stringify({v: 1, scenes: clean})); } catch { return false; }
  return true;
}
// 장면이 바꾸는 것들(쉬운 글) — 장면 칩 아래 작은 글
export function sceneSummary(scene, backgrounds = []) {
  if (!scene) return '';
  const parts = [];
  if (scene.bg) parts.push('배경 ' + (backgrounds.find((b) => b.id === scene.bg)?.name || '(지워진 사진)'));
  if (scene.title) parts.push('방제');
  if (scene.pc !== null) parts.push(`PC 소리 ${scene.pc}`);
  if (scene.mic !== null) parts.push(`마이크 ${scene.mic}`);
  if (scene.echo) parts.push(ECHO_NAMES[scene.echo]);
  return parts.join(' · ') || '바꾸는 것 없음';
}
// 음량을 부드럽게: from → to 를 RAMP_STEPS 번에 나눈 정수들(마지막은 꼭 to)
export function rampValues(from, to, steps = RAMP_STEPS) {
  if (from === to) return [];
  return Array.from({length: steps}, (_, i) => (i === steps - 1 ? to : Math.round(from + (to - from) * (i + 1) / steps)));
}

// 장면 하나 적용. state: 엔진 상태(마지막 것). 돌려주는 값: {done:[글], skipped:[글], failed:[글]}
export async function applyScene(scene, {state, api, post, wait = (ms) => new Promise((r) => setTimeout(r, ms))}) {
  const out = {done: [], skipped: [], failed: []};
  const live = state?.broadcast?.state === 'streaming';
  const step = async (label, fn) => { try { await fn(); out.done.push(label); } catch (e) { out.failed.push(`${label}(${e?.message || '실패'})`); } };
  if (scene.bg) {
    const exists = (state?.backgrounds || []).some((b) => b.id === scene.bg);
    if (!exists) out.skipped.push('배경(사진이 없어요)');
    else if ((live ? state?.broadcast?.currentBackground?.id : (state?.backgrounds || []).find((b) => b.selected)?.id) !== scene.bg) await step('배경', () => post('/api/backgrounds/select', {id: scene.bg}));
  }
  if (scene.title) {
    if (!live) out.skipped.push('방제(방송 중에만)');
    else if (scene.title !== state?.broadcast?.title) await step('방제', async () => { const s = await api('/api/live-dashboard?kind=summary'); await post('/api/live-edit', {token: s.token, liveId: s.liveId, title: scene.title}); });
  }
  const set = state?.inputMixer?.settings;
  if (scene.pc !== null || scene.mic !== null) {
    if (!set || set.mode !== 'split' || !state?.inputMixer?.available) out.skipped.push('음량(따로 받기에서만)');
    else await step('음량', async () => {
      const pcs = scene.pc === null ? [] : rampValues(set.pcVolume, scene.pc), mics = scene.mic === null ? [] : rampValues(set.micVolume, scene.mic);
      const n = Math.max(pcs.length, mics.length);
      const send = async (pc, mic) => {
        // 보낼 때마다 지금 설정을 다시 읽고 음량 칸만 바꾼다 — 그 사이 DJ 가 누른 음소거·모노 등을 옛 값으로 덮지 않게(독립 검토 1)
        const now = (await api('/api/status'))?.inputMixer?.settings || set;
        if (now.mode !== 'split') throw new Error('따로 받기가 아니에요');
        await post('/api/input-mixer', {requireSplit:true, ...(scene.pc === null ? {} : {pcVolume: pc}), ...(scene.mic === null ? {} : {micVolume: mic})});
      };
      try {
        for (let i = 0; i < n; i++) {
          await send(pcs[i] ?? scene.pc, mics[i] ?? scene.mic);
          if (i < n - 1) await wait(RAMP_MS / RAMP_STEPS);
        }
      } catch (e) {
        // 중간에 실패하면 어정쩡한 크기에 멈추지 않게 마지막 값으로 한 번 더(두 번째 검토)
        try { await send(scene.pc, scene.mic); } catch { throw new Error('음량이 중간에 멈췄어요 — ' + (e?.message || '실패')); }
      }
    });
  }
  if (scene.echo && scene.echo !== state?.voiceEcho?.level) await step('에코', () => post('/api/voice-echo', {level: scene.echo}));
  return out;
}
export function resultText(name, r) {
  if (!r.done.length && !r.failed.length) return `「${name}」 장면 그대로예요` + (r.skipped.length ? ` — ${r.skipped.join(', ')}` : '');
  const lines = [`「${name}」 장면으로 바꿨어요` + (r.done.length ? `: ${r.done.join(' · ')}` : '')];
  if (r.failed.length) lines.push('못 바꾼 것: ' + r.failed.join(', '));
  if (r.skipped.length) lines.push('건너뜀: ' + r.skipped.join(', '));
  return lines.join(' / ');
}

// ── 화면 ──
function mount(doc, win) {
  const host = doc.getElementById('sceneBoard');
  if (!host) return null;
  const storage = win.localStorage;
  let scenes = readScenes(storage), latest = null, busy = false, editing = false;
  const el = (tag, cls, txt) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (txt !== undefined) n.textContent = txt; return n; };
  async function call(path, options = {}) {
    // 엔진이 답하지 않아도 장면 키가 영영 막히지 않게 8초 제한(두 번째 검토)
    const r = await win.fetch(path, {...options, headers: {'Content-Type': 'application/json'}, ...(win.AbortSignal?.timeout ? {signal: win.AbortSignal.timeout(8000)} : {})});
    const body = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(body.error || '요청이 실패했어요.');
    return body;
  }
  const api = (path) => call(path), post = (path, body) => call(path, {method: 'POST', body: JSON.stringify(body)});
  const say = (t) => { const m = doc.getElementById('sceneMessage'); if (m) m.textContent = t; win.junStudioToast?.(t); };

  const head = el('div', 'scene-head');
  const h = el('h3', 'scene-title', '장면');
  const hint = el('span', 'scene-hint', '배경·방제·소리를 한 번에 · 방송 중 숫자 키 1~9');
  const editBtn = el('button', 'small secondary scene-edit-toggle', '장면 고치기'); editBtn.type = 'button';
  head.append(h, hint, editBtn);
  const row = el('div', 'scene-row'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', '송출 장면');
  const msg = el('p', 'hint scene-message'); msg.id = 'sceneMessage'; msg.setAttribute('role', 'status');
  host.replaceChildren(head, row, msg);

  // 고치기 창
  const dlg = el('dialog', 'scene-dialog'); dlg.setAttribute('aria-labelledby', 'sceneDlgTitle');
  dlg.innerHTML = `<form method="dialog" class="scene-form">
    <h3 id="sceneDlgTitle">장면</h3>
    <label>이름 <input name="name" maxlength="${NAME_MAX}" required placeholder="예: 토크"></label>
    <label>배경 <select name="bg"></select></label>
    <label>방제 <small>방송 중에만 바뀌어요</small><input name="title" maxlength="${TITLE_MAX}" placeholder="비워 두면 그대로"></label>
    <div class="scene-vols"><label>PC 소리 (0~100) <input name="pc" type="number" min="0" max="100" step="1" placeholder="그대로"></label><label>마이크 (0~100) <input name="mic" type="number" min="0" max="100" step="1" placeholder="그대로"></label></div>
    <small class="scene-note">음량은 소리 칸에서 '따로 받기'를 쓸 때만 바뀌어요. 1초 동안 부드럽게 바뀌어요.</small>
    <label>목소리 에코 <select name="echo"><option value="">그대로</option>${Object.entries(ECHO_NAMES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
    <div class="scene-actions"><button type="button" class="secondary scene-del">이 장면 지우기</button><span></span><button type="button" class="secondary scene-cancel">닫기</button><button type="submit" class="scene-save">저장</button></div>
  </form>`;
  doc.body.append(dlg);
  const form = dlg.querySelector('form');
  let editIndex = -1;
  function openEditor(i) {
    editIndex = i;
    const s = scenes[i] || {name: '', bg: null, title: null, pc: null, mic: null, echo: null};
    dlg.querySelector('#sceneDlgTitle').textContent = scenes[i] ? `장면 ${i + 1} 고치기` : `장면 ${i + 1} 만들기`;
    const sel = form.elements.bg; sel.replaceChildren(new Option('그대로', ''));
    for (const b of latest?.backgrounds || []) sel.append(new Option(b.name, b.id));
    if (s.bg && !(latest?.backgrounds || []).some((b) => b.id === s.bg)) sel.append(new Option('(지워진 사진)', s.bg));
    form.elements.name.value = s.name || ''; sel.value = s.bg || ''; form.elements.title.value = s.title || '';
    form.elements.pc.value = s.pc ?? ''; form.elements.mic.value = s.mic ?? ''; form.elements.echo.value = s.echo || '';
    dlg.querySelector('.scene-del').hidden = !scenes[i];
    dlg.showModal(); form.elements.name.focus();
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const s = normalizeScene({name: form.elements.name.value, bg: form.elements.bg.value || null, title: form.elements.title.value, pc: form.elements.pc.value, mic: form.elements.mic.value, echo: form.elements.echo.value || null});
    if (!s) { form.elements.name.focus(); return; }
    scenes[editIndex] = s; writeScenes(storage, scenes); dlg.close(); paint(); say(`장면 ${editIndex + 1} 「${s.name}」을 저장했어요.`);
  });
  dlg.querySelector('.scene-cancel').addEventListener('click', () => dlg.close());
  dlg.querySelector('.scene-del').addEventListener('click', () => { const n = scenes[editIndex]?.name; scenes[editIndex] = null; writeScenes(storage, scenes); dlg.close(); paint(); say(`장면 ${editIndex + 1} 「${n}」을 지웠어요.`); });
  editBtn.addEventListener('click', () => { editing = !editing; paint(); });

  async function run(i) {
    const s = scenes[i]; if (!s) return false;
    if (busy) { say('장면을 바꾸는 중이에요. 잠시 뒤 다시 눌러 주세요.'); return false; }
    busy = true; paint();
    try { say(resultText(s.name, await applyScene(s, {state: latest, api, post}))); }
    catch (e) { say(`「${s.name}」 장면을 바꾸지 못했어요: ${e?.message || ''}`); }
    finally { busy = false; paint(); }
    return true;
  }
  function paint() {
    editBtn.textContent = editing ? '다 고쳤어요' : '장면 고치기';
    editBtn.setAttribute('aria-pressed', String(editing));
    const last = scenes.reduce((n, s, i) => (s ? i + 1 : n), 0);
    const shown = editing ? Math.min(SCENE_MAX, last + 1) : last;
    const chips = [];
    for (let i = 0; i < shown; i++) {
      const s = scenes[i], b = el('button', 'scene-chip'); b.type = 'button';
      b.dataset.state = s ? 'on' : 'empty'; b.disabled = busy && !editing;
      const num = el('span', 'scene-num', String(i + 1)), name = el('span', 'scene-name', s ? s.name : '+ 새 장면');
      b.append(num, name);
      if (s) { const sub = el('span', 'scene-sub', sceneSummary(s, latest?.backgrounds)); b.append(sub); b.title = editing ? '눌러서 고쳐요' : `숫자 키 ${i + 1} · ${s.name} (장면이 없는 번호는 배경 사진 순서대로) — ${sceneSummary(s, latest?.backgrounds)}`; }
      b.addEventListener('click', () => (editing || !s ? openEditor(i) : void run(i)));
      chips.push(b);
    }
    if (!shown) { const empty = el('button', 'scene-chip', ''); empty.type = 'button'; empty.dataset.state = 'empty'; empty.append(el('span', 'scene-name', '+ 첫 장면 만들기')); empty.addEventListener('click', () => openEditor(0)); chips.push(empty); }
    row.replaceChildren(...chips);
    host.dataset.editing = String(editing);
  }
  win.addEventListener('jun-input-status', ({detail}) => { const first = !latest; latest = detail; if (first) paint(); });
  win.addEventListener('storage', (e) => { if (e.key === SCENES_KEY) { scenes = readScenes(storage); paint(); } });
  // 숫자 키: 그 번호 장면이 있으면 장면(배경 키 app.js 보다 먼저 받는다 — 붙잡는 단계 capture)
  win.addEventListener('keydown', (event) => {
    const index = bgHotkeyIndex(event, {
      live: latest?.broadcast?.state === 'streaming',
      typing: isTypingElement(event.target) || isTypingElement(doc.activeElement),
      dialogOpen: Boolean(doc.querySelector("dialog[open], [aria-haspopup][aria-expanded='true']")),
      cueRunning: doc.getElementById('cueSection')?.dataset.mode === 'run'
    });
    if (index === null || !scenes[index]) return;
    event.preventDefault(); event.stopImmediatePropagation();
    void run(index);
  }, true);
  paint();
  return {run, state: () => ({scenes, editing, busy})};
}
if (typeof document !== 'undefined' && document.getElementById('sceneBoard')) window.junScenes = mount(document, window);

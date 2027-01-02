// 송출 "목소리 바꾸기"(음성 변조, 2026-12-12 대격변 묶음 7) 화면. 송출 프로그램만 studio-layout.js 가 늦게 불러온다(봇 설치본에는 이 파일이 없다 — tools/strip-lists.mjs).
//  ① 윗줄 목소리 단추(상태 표시창 바로 옆): 꺼져 있으면 작은 단추, 켜져 있으면 크게 "🤖 로봇 목소리 켜짐" — 누르면 켜고 끈다(Ctrl+Alt+V 와 같다).
//  ② 소리 탭 "목소리 바꾸기" 카드(목소리 에코 카드 바로 위 — 소리가 지나는 차례도 변조 → 에코): 켜기 · 목소리 9가지(고른 것은 기억) · 변조한 내 목소리 듣기 ·
//     5초 녹음해서 목소리마다 들어 보기(이어폰으로만 — 저장하지 않는다) · 맨 끝 "실험실 · 목소리 변환 — 준비 중"(누를 수 없다).
//  엔진 길: POST /api/voice-change {on|voice|monitor} → 상태 voiceChange. 소리 처리는 desktop/voice-change.js(이 화면은 사본 voice-change-kit.js 로 미리 듣기만).
import {onKeyAction} from './keymap.js';

// 목소리 이름(src/voice-change-rules.cjs VOICE_NAMES 와 같은 순서 — 시험이 견준다). 여자 목소리는 자연스럽지 않아 "재미용".
export const VOICES = Object.freeze([
  ['robot', '🤖', '로봇', '금속 울림'], ['criminal', '🕵', '범죄자', '낮고 거칠게'], ['male', '🧔', '남자', '낮게'], ['female', '👩', '여자', '재미용'],
  ['helium', '🎈', '헬륨', '아주 높게'], ['phone', '☎', '전화기', '좁은 소리'], ['radio', '📻', '무전기', '지직'], ['cave', '🦇', '동굴', '울림'], ['monster', '👹', '괴물', '아주 낮게']]);
export const VC_TEXT = Object.freeze({
  title: '목소리 바꾸기',
  about: '내 목소리만 바뀌어요. 음악·효과음·게스트 목소리는 그대로예요.',
  on: '켜기', key: 'Ctrl+Alt+V',
  single: "지금은 '하나로 받기'라 일반 방송 목소리는 안 바뀌어요. '따로 받기'와 라콜 방송에서 바뀌어요.",
  failed: '목소리를 바꾸지 못했어요. 원래 목소리가 나가요.',
  protect: 'PC 가 바빠서 가볍게 바꾸고 있어요. 청취자 !변조는 잠깐 쉬어요.',
  monitor: '바뀐 내 목소리 듣기',
  monitorHelp: '이어폰으로 들어 주세요. 일반 방송은 방송 전 소리 확인 동안만, 라콜은 방송 중에도 들려요.',
  preview: '5초 녹음해서 들어 보기', previewAgain: '다시 녹음',
  previewHelp: '녹음한 소리는 저장하지 않아요. 이어폰으로 들어 주세요.',
  previewLive: '방송 중에는 미리 듣기 소리가 방송에 섞일 수 있어 방송 뒤에 해 주세요.',
  recording: (n) => `녹음 중이에요… ${n}초`,
  micFail: '마이크를 열지 못했어요. 소리 탭의 오디오 장치를 확인해 주세요.',
  lab: '실험실 · 목소리 변환', labSoon: '준비 중',
  requestFailed: '바꾸지 못했어요. 잠시 뒤 다시 눌러 주세요.'
});
const T = VC_TEXT;
const NAMES = VOICES.map(([k]) => k);
const byKey = Object.fromEntries(VOICES.map((row) => [row[0], row]));

// 엔진 상태 → 그릴 값(순수)
export function voiceModel(state, {livecall = false} = {}) {
  const v = state?.voiceChange && typeof state.voiceChange === 'object' ? state.voiceChange : {};
  const voice = NAMES.includes(v.voice) ? v.voice : 'robot', on = v.on === true;
  const temp = v.temp && NAMES.includes(v.temp.voice) && Number.isFinite(v.temp.until) ? v.temp : null;
  const now = temp ? temp.voice : on ? voice : 'off';
  const route = livecall ? 'livecall' : (v.route === 'single' ? 'single' : v.route === 'livecall' ? 'livecall' : 'split');
  const live = (state?.broadcast?.state ?? 'idle') !== 'idle' || state?.startInProgress === true;
  const latency = Number.isInteger(v.latencyMs) && v.latencyMs > 0 && v.latencyMs < 500 ? v.latencyMs : 0;
  const note = v.failed === true && now !== 'off' ? T.failed : v.protect === true && now !== 'off' ? T.protect : route === 'single' && on ? T.single : '';
  return {on, voice, now, temp, route, live, latency, note, failed: v.failed === true, monitor: v.monitor === true, known: Boolean(state?.voiceChange)};
}
// 윗줄 단추 글: 켜져 있으면 "🤖 로봇 목소리 켜짐", 청취자가 바꾼 동안이면 "🤖 청취자 변조 7초", 꺼져 있으면 "🎙 목소리"
export function badgeText(model, now = Date.now()) {
  if (model.temp) { const [, icon, name] = byKey[model.temp.voice]; return {icon, text: `청취자 변조 · ${name} ${Math.max(1, Math.ceil((model.temp.until - now) / 1000))}초`, on: true}; }
  if (model.on) { const [, icon, name] = byKey[model.voice]; return {icon, text: `${name} 목소리 켜짐`, on: true}; }
  return {icon: '🎙', text: '목소리 변조', on: false};
}

// 마이크 5초 → Float32(한 줄). 저장하지 않는다. device = 소리 탭에서 고른 장치 이름(같은 이름의 마이크를 찾고, 없으면 기본 마이크)
async function record5(win, device, onTick) {
  const md = win.navigator?.mediaDevices;
  if (!md?.getUserMedia) throw Error('no-media');
  let deviceId;
  try { const list = await md.enumerateDevices(); deviceId = list.find((d) => d.kind === 'audioinput' && device && (d.label === device || d.label.includes(device) || device.includes(d.label)))?.deviceId; } catch {}
  const stream = await md.getUserMedia({audio: {...(deviceId ? {deviceId: {exact: deviceId}} : {}), echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1}});
  try {
    const rec = new win.MediaRecorder(stream), parts = [];
    rec.ondataavailable = (e) => { if (e.data?.size) parts.push(e.data); };
    const done = new Promise((resolve) => { rec.onstop = resolve; });
    rec.start();
    for (let left = 5; left > 0; left--) { onTick(left); await new Promise((r) => win.setTimeout(r, 1000)); }
    rec.stop(); await done;
    const ctx = new win.AudioContext();
    try { const buf = await ctx.decodeAudioData(await new win.Blob(parts).arrayBuffer()); return {samples: buf.getChannelData(0).slice(), rate: buf.sampleRate}; }
    finally { void ctx.close(); }
  } finally { for (const t of stream.getTracks()) t.stop(); }
}

// doc·win = 송출 창 · post(path, body) → 상태 · device() → 고른 마이크 이름
export function mountVoiceChange(doc = document, win = window, {post, device = () => doc.getElementById('deviceSelect')?.value || ''} = {}) {
  const send = post || (async (path, body) => { const r = await win.fetch(path, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)}); const j = await r.json(); if (!r.ok) throw Error(j.error || T.requestFailed); return j; });
  const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  let last = null, model = voiceModel(null), flying = 0, livecall = false;

  // ① 윗줄 단추
  const badge = el('button', 'vc-badge'); badge.type = 'button'; badge.id = 'voiceBadge';
  const badgeIcon = el('span', 'vc-badge-icon'), badgeText2 = el('span', 'vc-badge-text'), badgeKey = el('kbd', 'vc-badge-key', T.key);
  badge.append(badgeIcon, badgeText2, badgeKey);
  const placeBadge = () => { const lcd = doc.getElementById('studioLcd'); if (lcd?.parentElement && badge.previousElementSibling !== lcd) lcd.after(badge); };

  // ② 카드
  const box = el('section', 'card shared-section vc'); box.id = 'voiceChangeSection'; box.setAttribute('aria-labelledby', 'voiceChangeTitle');
  const title = el('h2', 'vc-title', T.title); title.id = 'voiceChangeTitle';
  const onRow = el('label', 'toggle-row vc-on'), onWords = el('span'), onInput = el('input');
  onInput.type = 'checkbox'; onInput.id = 'voiceChangeOn'; onRow.setAttribute('for', 'voiceChangeOn');
  onWords.append(el('strong', '', T.on), el('small', 'vc-key', `단축키 ${T.key} — 다른 창이 앞에 있어도 돼요`)); onRow.append(onWords, onInput);
  const grid = el('div', 'vc-grid'); grid.setAttribute('role', 'radiogroup'); grid.setAttribute('aria-labelledby', 'voiceChangeTitle');
  const radios = VOICES.map(([key, icon, name, sub]) => {
    const label = el('label', 'vc-voice'), input = el('input'), face = el('span', 'vc-face');
    input.type = 'radio'; input.name = 'voiceChangeVoice'; input.value = key;
    face.append(el('span', 'vc-icon', icon), el('strong', '', name), el('small', key === 'female' ? 'vc-sub vc-fun' : 'vc-sub', sub));
    label.append(input, face); grid.append(label); return input;
  });
  // 실험실 칸: 그래픽 카드로 목소리는 만들지 않는다(누를 수 없는 줄 하나만)
  const lab = el('div', 'vc-voice vc-lab'); lab.setAttribute('aria-disabled', 'true');
  const labFace = el('span', 'vc-face'); labFace.append(el('span', 'vc-icon', '🧪'), el('strong', '', T.lab), el('small', 'vc-sub', T.labSoon)); lab.append(labFace); grid.append(lab);
  const note = el('p', 'hint vc-note'); note.setAttribute('role', 'status'); note.hidden = true;
  const msg = el('p', 'field-error vc-msg'); msg.setAttribute('role', 'alert'); msg.hidden = true;
  const monRow = el('label', 'toggle-row'), monWords = el('span'), monInput = el('input');
  monInput.type = 'checkbox'; monInput.id = 'voiceChangeMonitor'; monRow.setAttribute('for', 'voiceChangeMonitor');
  monWords.append(el('strong', '', T.monitor), el('small', '', T.monitorHelp)); monRow.append(monWords, monInput);
  // 미리 듣기
  const pv = el('div', 'vc-preview'), pvHead = el('div', 'vc-preview-head'), pvButton = el('button', 'secondary vc-rec', `🎙 ${T.preview}`);
  pvButton.type = 'button';
  const pvMsg = el('p', 'hint vc-preview-msg', T.previewHelp); pvMsg.setAttribute('role', 'status');
  const pvList = el('div', 'vc-play'); pvList.hidden = true;
  pvHead.append(pvButton); pv.append(pvHead, pvMsg, pvList);
  const latency = el('p', 'hint vc-latency');
  box.append(title, onRow, grid, note, msg, monRow, latency, pv, el('p', 'hint vc-about', T.about));

  // 자리: 소리 탭의 목소리 에코 카드 바로 위(없으면 맨 끝 — 에코 카드는 늘 자기를 맨 끝에 둔다)
  const placeCard = () => {
    const page = doc.querySelector('.dock-page[data-page="audio"]'); if (!page) return;
    const echo = doc.getElementById('voiceEchoSection');
    if (echo?.parentElement) { if (echo.previousElementSibling !== box) echo.before(box); }
    else if (box.parentElement !== page) page.append(box);
  };

  const put = (node, key, value) => { if (node[key] !== value) node[key] = value; };
  const say = (text) => { put(msg, 'textContent', text || ''); put(msg, 'hidden', !text); };
  function paint() {
    model = voiceModel(last, {livecall});
    const b = badgeText(model);
    put(badgeIcon, 'textContent', b.icon); put(badgeText2, 'textContent', b.text);
    badge.dataset.on = String(b.on); badge.dataset.temp = String(Boolean(model.temp));
    badge.setAttribute('aria-pressed', String(model.on));
    put(badge, 'title', model.on ? `목소리 바꾸기 끄기 (${T.key})` : `목소리 바꾸기 켜기 (${T.key})`);
    badge.hidden = !model.known;
    put(onInput, 'checked', model.on);
    for (const r of radios) put(r, 'checked', r.value === model.voice);
    box.dataset.on = String(model.on);
    put(monInput, 'checked', model.monitor);
    put(note, 'textContent', model.note); put(note, 'hidden', !model.note);
    put(latency, 'textContent', model.on && model.latency ? `목소리가 약 ${model.latency}ms 늦게 나가요(사람 귀로는 거의 모르는 정도예요).` : '');
    put(latency, 'hidden', !(model.on && model.latency));
    put(pvButton, 'disabled', recording || model.live);
    if (!recording) put(pvMsg, 'textContent', model.live ? T.previewLive : T.previewHelp);
    for (const b2 of pvList.querySelectorAll('button')) put(b2, 'disabled', model.live);
  }
  async function change(body) {
    flying++; say('');
    try { const next = await send('/api/voice-change', body); if (next?.voiceChange) last = next; return true; }
    catch (error) { say(error?.message || T.requestFailed); return false; }
    finally { flying--; if (!flying) paint(); }
  }
  const toggle = () => change({on: !model.on});
  badge.addEventListener('click', () => void toggle());
  onInput.addEventListener('change', () => void change({on: onInput.checked === true}));
  for (const r of radios) r.addEventListener('change', () => { if (r.checked) void change({voice: r.value, ...(model.on ? {} : {on: true})}); });
  monInput.addEventListener('change', () => void change({monitor: monInput.checked === true}));

  // 미리 듣기: 녹음 → 목소리마다 단추(누르면 그 목소리로 바꿔 이 창 스피커 쪽 = 이어폰으로). 방송 중에는 막는다(PC 소리 잡기로 방송에 들어갈 수 있어서).
  let recording = false, clip = null, kit = null, player = null, playCtx = null;
  const stop = () => { try { player?.stop(); } catch {} player = null; for (const b2 of pvList.querySelectorAll('button')) b2.removeAttribute('aria-pressed'); };
  async function play(name, button) {
    if (!clip || model.live) return;
    stop();
    try {
      kit ||= (await import('./voice-change-kit.js')).default();
      const out = await kit.render(win.OfflineAudioContext, clip.samples, clip.rate, name === 'off' ? null : name);
      playCtx ||= new win.AudioContext();
      const buf = playCtx.createBuffer(1, out.length, clip.rate); buf.getChannelData(0).set(out);
      const src = playCtx.createBufferSource(); src.buffer = buf; src.connect(playCtx.destination);
      src.onended = () => { if (player === src) stop(); };
      player = src; button.setAttribute('aria-pressed', 'true'); src.start();
    } catch { put(pvMsg, 'textContent', T.requestFailed); }
  }
  pvButton.addEventListener('click', async () => {
    if (recording || model.live) return;
    recording = true; stop(); paint(); pvList.hidden = true;
    try {
      clip = await record5(win, device(), (n) => { pvMsg.textContent = T.recording(n); });
      pvList.replaceChildren(...[['off', '🎙', '원래']].concat(VOICES.map(([k, i, n]) => [k, i, n])).map(([k, i, n]) => {
        const b2 = el('button', 'secondary vc-play-btn', `▶ ${i} ${n}`); b2.type = 'button'; b2.addEventListener('click', () => void play(k, b2)); return b2;
      }));
      pvList.hidden = false; pvButton.textContent = `🎙 ${T.previewAgain}`; pvMsg.textContent = T.previewHelp;
    } catch { clip = null; pvMsg.textContent = T.micFail; }
    finally { recording = false; paint(); }
  });

  // 단축키(keymap.js studio.voice — 다른 창이 앞에 있어도)
  onKeyAction('studio.voice', () => void toggle());
  // 1초 상태(app.js jun-input-status)마다: 자리 잡기 · 다시 그리기(보내는 중엔 기다린다)
  win.addEventListener('jun-input-status', ({detail}) => {
    placeBadge(); placeCard();
    livecall = detail?.broadcast?.mode === 'livecall' || doc.documentElement.dataset.studioMode === 'livecall';
    if (flying) return; last = detail && typeof detail === 'object' ? detail : null; paint();
  });
  placeBadge(); placeCard(); paint();
  return {badge, box, paint, model: () => model};
}

// 소리 탭 "목소리 에코" 카드(2026-11-28 과제 18 — 목소리 에코(노래방)·노래 싱크). 송출 프로그램에서만 app.js 가 늦게 불러온다(통합판·봇 판에는 이 파일이 없다).
//  · 끄기 / 약하게 / 노래방 — 누르면 바로 적용·저장(POST /api/voice-echo). 내 목소리에만 울림이 붙는다(소리 처리는 desktop/voice-echo.js).
//  · 내 울림 듣기 — 젖은 소리만 이어폰으로(일반 방송은 방송 전 소리 확인 동안만, 라콜은 방송 전·중). 저장하지 않는다.
//  · 노래 싱크 맞추기 — 방송에 섞이는 PC 소리(MR)를 조금 늦춰 목소리와 박자를 맞춘다. 꺼 두면 지금 방송 그대로. −/+ 10ms · 자동으로 · 딸깍 소리로 재기(방송 전에만).
//  · 하나로 받기에서는 일반 방송에 에코가 안 들어간다(장치 안에서 마이크와 음악이 이미 섞여 음악까지 울려서) → 한 줄 + [따로 받기로 바꾸기]. 단추는 막지 않는다(라콜에는 쓰인다).
// 자리(2026-11-28 마지막 고침 — 사용자 화면 판정): 일반 방송은 소리 탭 맨 아래(오디오 입력 칸을 밀지 않게). 라콜 모드에서는 "지금 들어오는 소리" 칸 바로 아래
//  (= "라콜 마이크" 칸 아래 — 그 사이 칸들은 라콜에서 접혀 있다). 모드가 바뀔 때만 옮긴다. 모습은 화이트 갤러리 기존 조각만 쓴다.
//  노란 "하나로 받기" 안내는 에코가 약하게·노래방일 때만(끄기면 일반 방송에 걸 것이 없으니 띄우지 않는다).
export const LEVELS = Object.freeze([['off', '끄기'], ['soft', '약하게'], ['karaoke', '노래방']]);
// 노래 싱크 값(desktop/voice-echo.js SYNC 와 같은 값 — 시험이 견준다): 한 번에 10ms · 0~1000ms · 라콜은 딸깍으로 잰 값(과 자동 값)에만 10ms 를 더한다(손으로 정한 값은 그대로)
export const SYNC_STEP = 10, SYNC_MAX = 1000, LIVECALL_EXTRA_MS = 10;
export const ECHO_TEXT = Object.freeze({
  title: '목소리 에코',
  about: '내 목소리에만 울림이 붙어요. 게스트 목소리·음악·효과음은 그대로예요.',
  liveChange: '방송 중에 에코를 바꾸면 울림 꼬리가 짧게 사라지고, 노래 싱크를 바꾸면 음악이 0.5초쯤 살짝 늘어지거나 당겨져요.',
  single: "지금은 '하나로 받기'라 일반 방송에는 에코가 안 들어가요. 에코는 '따로 받기'에서 돼요. 라콜 방송에는 들어가요.",
  toSplit: '따로 받기로 바꾸기',
  failed: '에코를 걸지 못했어요. 목소리는 그대로 나가요.',
  syncFailed: '노래 싱크를 걸지 못했어요. 소리는 그대로 나가요.',
  monitor: '내 울림 듣기',
  monitorHelp: '이어폰·헤드셋으로 들어 주세요. 스피커로 들으면 소리가 돌아 울려요. 울림만 들려요(내 목소리는 원래 들리는 대로).',
  monitorNormal: '일반 방송은 방송 전 [소리 확인](따로 받기) 동안만 들려요.',
  monitorLivecall: '라콜 방송은 방송 전에도, 방송 중에도 들려요.',
  sync: '노래 싱크 맞추기',
  syncHelp: '노래할 때 MR 과 목소리 박자를 방송에서 맞춰요. 꺼 두면 지금 방송 그대로예요.',
  syncBox: '노래 싱크(ms) — 방송에 나가는 음악을 늦추는 시간',
  minus: '10ms 줄이기', plus: '10ms 늘리기', auto: '자동으로', autoWord: '자동',
  measure: '딸깍 소리로 재기', measureLocked: '방송 전에만 잴 수 있어요',
  clickHint: '딸깍 소리가 5번 나요. 방송에는 안 나가요. 재는 동안 음악·봇 소리는 잠깐 꺼 주세요.',
  measuring: '재는 중이에요…',
  measureNoDevice: '소리 탭의 오디오 입력에서 마이크를 먼저 골라 주세요.',
  measureFail: Object.freeze({
    'no-mic-click': '못 쟀어요 — 이어폰 한쪽을 마이크 가까이 대고 다시 눌러 주세요.',
    scattered: '못 쟀어요 — 이어폰 한쪽을 마이크 가까이 대고 다시 눌러 주세요.',
    'no-pc-click': '못 쟀어요 — PC 소리에서 딸깍을 가려내지 못했어요. 음악·봇 소리를 잠깐 끄고 다시 재 주세요. 그래도 안 되면 Windows 기본 재생 장치를 확인해 주세요.',
    'no-result': '못 쟀어요. 잠시 뒤 다시 눌러 주세요.'
  }),
  bluetooth: '블루투스 이어폰은 소리가 많이 늦어요. 노래할 때는 유선 이어폰을 권해요.',
  ultra: "PC 가 버거우면 '약하게'나 '끄기'로 해 주세요.",
  requestFailed: '바꾸지 못했어요. 잠시 뒤 다시 눌러 주세요.'
});
const T = ECHO_TEXT;
const okMs = (v) => Number.isInteger(v) && v >= 0 && v <= SYNC_MAX;

// 엔진 상태 → 카드가 그릴 값(순수). opts.livecall = 라콜 모드인가(고른 모드·방송 중인 모드) · opts.ultra = PC 모드가 초경량인가
export function echoModel(state, {livecall = false, ultra = false} = {}) {
  const v = state?.voiceEcho && typeof state.voiceEcho === 'object' ? state.voiceEcho : {};
  const level = LEVELS.some(([key]) => key === v.level) ? v.level : 'off', sync = v.sync === true, syncMs = okMs(v.syncMs) ? v.syncMs : null;
  // measured: 그 숫자가 딸깍 소리로 잰 값인가(라콜은 잰 값에만 처리 몫 10ms 를 더한다 — 손으로 정한 값은 숫자 그대로)
  const measured = syncMs !== null && v.measured === true;
  const lc = livecall && v.livecall && typeof v.livecall === 'object' ? v.livecall : null;
  const applied = livecall ? (lc && okMs(lc.appliedMs) ? lc.appliedMs : null) : (okMs(v.appliedMs) ? v.appliedMs : null);
  // 하나로 받기(일반 방송에는 안 걸린다) — 엔진이 값을 안 준 판(옛 엔진)에서는 안내를 띄우지 않는다
  const single = !livecall && v.appliesToNormal === false;
  const failed = livecall ? lc?.failed === true : v.failed === true;
  const syncFailed = sync && (livecall ? lc?.syncFailed === true : v.syncFailed === true);
  const busy = state?.startInProgress === true || state?.audioActive === true || (state?.broadcast?.state ?? 'idle') !== 'idle';
  let syncLine = '';
  if (sync) {
    if (livecall) syncLine = applied !== null ? `지금 ${applied}ms` + (syncMs === null ? '(자동)' : measured ? `(잰 값 ${syncMs}ms 에 라콜 ${LIVECALL_EXTRA_MS}ms 를 더했어요)` : '')
      : syncMs === null ? '자동 — 라콜 방송 준비가 끝나면 정해져요.'
      : measured ? `라콜 방송에서 ${Math.min(SYNC_MAX, syncMs + LIVECALL_EXTRA_MS)}ms 로 맞춰요(잰 값 ${syncMs}ms + 라콜 ${LIVECALL_EXTRA_MS}ms).` : `라콜 방송에서 ${syncMs}ms 로 맞춰요.`;
    else if (single) syncLine = syncMs === null ? "'따로 받기'와 라콜 방송에서 자동으로 맞춰요." : `'따로 받기'와 라콜 방송에서 ${syncMs}ms 로 맞춰요.`;
    else syncLine = applied !== null ? `지금 ${applied}ms` + (syncMs === null ? '(자동)' : '')
      : syncMs === null ? '자동 — 방송이나 소리 확인을 시작하면 정해져요.' : `${syncMs}ms 로 맞춰요.`;
  }
  // −/+ 가 시작하는 값: 손으로 정한 값, 없으면(자동) 지금 쓰는 값(라콜은 더한 10ms 를 뺀 것), 그것도 모르면 0
  const base = syncMs !== null ? syncMs : applied !== null ? Math.max(0, applied - (livecall ? LIVECALL_EXTRA_MS : 0)) : 0;
  // 상태 한 줄: 못 건 것(에코·노래 싱크 — 둘 다면 두 글 모두)이 먼저, 없으면 하나로 받기 안내(에코가 약하게·노래방일 때만 — 끄기면 걸 것이 없다)
  const trouble = [failed ? T.failed : '', syncFailed ? T.syncFailed : ''].filter(Boolean).join(' ');
  const singleNote = single && level !== 'off';
  return {level, sync, syncMs, measured, monitor: v.monitor === true, applied, single, failed, syncFailed, busy, syncLine, base,
    note: trouble || (singleNote ? T.single : ''), canSwitch: singleNote && !trouble,
    monitorWhen: livecall ? T.monitorLivecall : T.monitorNormal, ultra: ultra === true && level !== 'off',
    settings: state?.inputMixer?.settings && typeof state.inputMixer.settings === 'object' ? state.inputMixer.settings : null};
}

// audioPage = 소리 탭 판(.dock-page[data-page=audio]) · post(path, body) = 엔진에 보내기(답 = 상태) · device() = 지금 고른 마이크 이름(딸깍 소리로 재기)
// → {box, update(state, {livecall, ultra})}
export function mountVoiceEcho(audioPage, {post = async () => ({}), device = () => '', doc = audioPage?.ownerDocument || globalThis.document} = {}) {
  const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const button = (cls, text, label) => { const b = el('button', cls, text); b.type = 'button'; if (label) b.setAttribute('aria-label', label); return b; };
  const box = el('section', 'card shared-section ve'); box.id = 'voiceEchoSection'; box.setAttribute('aria-labelledby', 'voiceEchoTitle');
  const title = el('h2', 've-title', T.title); title.id = 'voiceEchoTitle';
  // ① 단추 셋(한 묶음)
  const levels = el('fieldset', 'l3-mode ve-levels'); levels.setAttribute('role', 'radiogroup'); levels.setAttribute('aria-labelledby', 'voiceEchoTitle');
  const radios = LEVELS.map(([key, name]) => {
    const label = el('label'), input = el('input'), span = el('span');
    input.type = 'radio'; input.name = 'voiceEchoLevel'; input.value = key;
    span.append(el('strong', '', name)); label.append(input, span); levels.append(label);
    return input;
  });
  // ② 상태 한 줄(하나로 받기 안내·에코를 못 걸었을 때) + [따로 받기로 바꾸기], 요청이 거절됐을 때 글
  const note = el('div', 've-note'), noteText = el('p', 'hint ve-note-text'), toSplit = button('secondary ve-switch', T.toSplit);
  note.setAttribute('role', 'status'); note.hidden = true; note.append(noteText, toSplit);
  const msg = el('p', 'field-error ve-msg'); msg.setAttribute('role', 'alert'); msg.hidden = true;
  // ③ 스위치 둘
  const toggle = (id, name, helps) => {
    const row = el('label', 'toggle-row'), words = el('span'), input = el('input');
    input.type = 'checkbox'; input.id = id; row.setAttribute('for', id);
    words.append(el('strong', '', name), ...helps); row.append(words, input);
    return {row, input};
  };
  const monitorWhen = el('small', 've-monitor-when', T.monitorNormal);
  const monitor = toggle('voiceEchoMonitor', T.monitor, [el('small', 've-monitor-help', T.monitorHelp), monitorWhen]);
  const sync = toggle('voiceEchoSync', T.sync, [el('small', 've-sync-help', T.syncHelp)]);
  // ④ 노래 싱크 줄(스위치를 켜야 보인다)
  const syncBox = el('div', 've-sync'), row = el('div', 've-sync-row'), number = el('input', 've-ms');
  number.type = 'number'; number.id = 'voiceEchoSyncMs'; number.setAttribute('min', '0'); number.setAttribute('max', String(SYNC_MAX)); number.setAttribute('step', String(SYNC_STEP));
  number.setAttribute('inputmode', 'numeric'); number.setAttribute('placeholder', T.autoWord); number.setAttribute('aria-label', T.syncBox);
  const minus = button('secondary ve-minus', '−', T.minus), plus = button('secondary ve-plus', '+', T.plus), auto = button('secondary ve-auto', T.auto), measure = button('secondary ve-measure', T.measure);
  const stepper = el('div', 've-stepper'); stepper.append(minus, number, el('span', 've-unit', 'ms'), plus);
  row.append(stepper, auto, measure);
  const syncNow = el('p', 'hint ve-sync-now'), measureMsg = el('p', 'hint ve-measure-msg'), clickHint = el('p', 'hint ve-click-hint', T.clickHint);
  syncNow.setAttribute('role', 'status'); measureMsg.setAttribute('role', 'status'); measureMsg.hidden = true;
  syncBox.hidden = true; syncBox.append(row, syncNow, clickHint, measureMsg);
  const ultra = el('p', 'hint ve-ultra', T.ultra); ultra.hidden = true;
  box.append(title, levels, el('p', 'hint ve-about', T.about), note, msg, monitor.row, sync.row, syncBox, el('p', 'hint ve-bluetooth', T.bluetooth), ultra, el('p', 'hint ve-live', T.liveChange));
  // 자리: 일반 방송은 맨 끝 · 라콜 모드는 "지금 들어오는 소리" 칸 바로 아래(그 칸이 없으면 맨 끝). 이미 그 자리면 옮기지 않는다(초점·화면 읽기가 흔들리지 않게).
  function place(livecall) {
    const kids = Array.from(audioPage.children).filter((kid) => kid !== box), meter = kids.findIndex((kid) => kid.id === 'soundMeterSection');
    const next = livecall && meter >= 0 ? kids[meter + 1] ?? null : null;
    const here = box.parentElement === audioPage && (next ? Array.from(audioPage.children)[Array.from(audioPage.children).indexOf(next) - 1] === box : audioPage.children[audioPage.children.length - 1] === box);
    if (!here) audioPage.insertBefore(box, next);
  }
  place(false);

  let last = null, opts = {}, model = echoModel(null), measuring = false, sending = 0, flying = 0;
  const say = (text) => { msg.textContent = text || ''; msg.hidden = !text; };
  // 값이 바뀔 때만 화면에 쓴다(상태는 1초마다 온다 — 같은 글을 다시 써서 화면 읽기 프로그램이 상태 줄을 되풀이해 읽지 않게)
  const put = (node, key, value) => { if (node[key] !== value) node[key] = value; };
  function paint() {
    model = echoModel(last, opts);
    for (const input of radios) put(input, 'checked', input.value === model.level);
    put(monitor.input, 'checked', model.monitor); put(sync.input, 'checked', model.sync);
    put(monitorWhen, 'textContent', model.monitorWhen);
    put(note, 'hidden', !model.note); put(noteText, 'textContent', model.note); put(toSplit, 'hidden', !model.canSwitch);
    put(syncBox, 'hidden', !model.sync);
    if (doc.activeElement !== number) put(number, 'value', model.syncMs === null ? '' : String(model.syncMs));   // 적는 중에는 덮어쓰지 않는다
    put(minus, 'disabled', model.base <= 0); put(plus, 'disabled', model.base >= SYNC_MAX);
    put(syncNow, 'textContent', model.syncLine);
    put(measure, 'disabled', measuring || model.busy); put(measure, 'title', model.busy ? T.measureLocked : '');
    put(ultra, 'hidden', !model.ultra);
  }
  // 엔진에 보내고 답(상태)으로 다시 그린다. 거절되면 글로 알리고 엔진 값으로 되돌린다.
  async function send(path, body) {
    const my = ++sending; say(''); flying++;
    try { const next = await post(path, body); if (next && typeof next === 'object' && next.voiceEcho) last = next; return true; }
    catch (error) { if (my === sending) say(typeof error?.message === 'string' && error.message ? error.message : T.requestFailed); return false; }
    finally { flying--; if (!flying) paint(); }
  }
  for (const input of radios) input.addEventListener('change', () => { if (input.checked && input.value !== model.level) void send('/api/voice-echo', {level: input.value}); });
  monitor.input.addEventListener('change', () => void send('/api/voice-echo', {monitor: monitor.input.checked === true}));
  sync.input.addEventListener('change', () => void send('/api/voice-echo', {sync: sync.input.checked === true}));
  const step = (dir) => { const next = Math.max(0, Math.min(SYNC_MAX, model.base + dir * SYNC_STEP)); if (next !== model.base) void send('/api/voice-echo', {syncMs: next}); };
  minus.addEventListener('click', () => step(-1)); plus.addEventListener('click', () => step(1));
  number.addEventListener('change', () => { const text = String(number.value).trim(), value = /^\d{1,4}$/.test(text) ? Number(text) : NaN; if (okMs(value)) void send('/api/voice-echo', {syncMs: value}); else paint(); });
  auto.addEventListener('click', () => void send('/api/voice-echo', {syncMs: null}));
  toSplit.addEventListener('click', () => { if (model.settings) void send('/api/input-mixer', {...model.settings, mode: 'split'}); });
  // 딸깍 소리로 재기: 방송 전에만. 재고(3초쯤) 잰 값으로 맞춘다 — 못 재면 값은 그대로 두고 까닭을 적는다.
  measure.addEventListener('click', async () => {
    if (measuring || model.busy) return;
    const tell = (text) => { measureMsg.textContent = text; measureMsg.hidden = !text; };
    const name = String(device() || '');
    if (!name) { tell(T.measureNoDevice); return; }
    const before = model.syncMs !== null ? `${model.syncMs}ms` : T.autoWord;   // 재기 전 값(되돌리고 싶을 때 볼 수 있게)
    measuring = true; measure.disabled = true; tell(T.measuring);
    try {
      const result = await post('/api/voice-echo/measure', {device: name});
      if (result?.ok === true && okMs(result.ms)) { const saved = await send('/api/voice-echo', {sync: true, syncMs: result.ms, measured: true}); tell(saved ? `${result.ms}ms 로 맞췄어요(이전 값 ${before}). 어긋나면 − / + 로 고쳐 주세요.` : ''); }
      else tell(T.measureFail[result?.reason] || T.measureFail['no-result']);
    } catch (error) { tell(typeof error?.message === 'string' && error.message ? error.message : T.measureFail['no-result']); }
    finally { measuring = false; paint(); }
  });
  paint();
  // 보내는 중에 온 상태(1초마다 오는 옛 값)로는 다시 그리지 않는다 — 누른 단추가 잠깐 되돌아가 보이지 않게. 답이 오면 그 답으로 그린다.
  return {box, update(state, next = {}) { opts = next && typeof next === 'object' ? next : {}; place(opts.livecall === true); if (flying) return; last = state && typeof state === 'object' ? state : null; paint(); }};
}

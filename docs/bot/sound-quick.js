// 누를 때 나는 소리 한 번에 끄기·켜기(2026-12-12 지원 님 "이거 클릭같은 거 할 때 나는 반응형 효과음 별로 안 좋아하는 사람도 많을 거 같아서 끌 수도 있게해줘 잘 보이는곳에").
//  봇 머리줄 · 송출 윗줄의 밝게/어둡게(해·달 — theme-quick.js) 단추 바로 왼쪽에 스피커 단추 하나. 누르면 jun-feel sound 를 끄기 ↔ 자동으로 바꾼다.
//  ⋯ [움직임·소리] 창의 "먼치킨 소리"와 같은 값이라 어느 쪽에서 바꿔도 둘 다 맞는다(onFeelChange).
//  "소리 정지"(방송에 나가는 봇 효과음 멈춤)와 다른 것이라 이름을 "누를 때 나는 소리"로 쓴다.
//  휴대폰 먼치킨은 머리줄이 좁고 소리가 처음부터 꺼져 있어 달지 않는다(⋯ 움직임·소리에서 켬). 끼워 넣은 먼치킨 화면·칸 따로 띄우기 창도 달지 않는다.
//  송출은 송출 안 먼치킨 화면에도 같은 값을 알린다(studioWindow.munchkin('sound') → munchkin-embed.cjs → 'jun-embed' {type:'sound'} — mk-feel.js 가 저장하지 않고 따른다).
import {getFeel, setFeel, onFeelChange, playSound} from './mk-feel.js';

export const SOUND_QUICK_TEXT = Object.freeze({title: '누를 때 나는 소리 켜기/끄기', toOff: '누를 때 나는 소리 끄기', toOn: '누를 때 나는 소리 켜기',
  // 누른 뒤 단추 아래 잠깐(2.6초): 옆의 "소리 정지"(방송 효과음)와 헷갈리지 않게 한 줄 더
  saidOff: ['누를 때 나는 소리를 껐어요', '방송에 나가는 소리는 그대로예요'], saidOn: ['누를 때 나는 소리를 켰어요', '방송 중에는 늘 조용해요'],
  // 봇 머리줄에서 아이콘 옆 작은 이름(사용성 점검 16 — 옆의 "소리 정지"와 둘로 헷갈림). 송출 윗줄은 자리가 좁아 아이콘만.
  caption: '클릭음'});
export const SOUND_HINT_MS = 2600;
const SVG = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const BODY = '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z"/>';
export const SPEAKER_ON = SVG(`${BODY}<path d="M15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.6a7.6 7.6 0 0 1 0 10.8"/>`);
export const SPEAKER_OFF = SVG(`${BODY}<path d="m16 9.5 5 5M21 9.5l-5 5"/>`);
export const soundIsOn = (f) => f?.sound !== 'off';
// 끄기 → 자동(헤드셋이면 그대로·스피커면 작게) · 켜짐(자동·늘 켜기) → 끄기
export const nextSound = (f) => (soundIsOn(f) ? 'off' : 'auto');
export function quickSoundView(f) {
  return soundIsOn(f) ? {icon: SPEAKER_ON, label: SOUND_QUICK_TEXT.toOff, pressed: 'false'} : {icon: SPEAKER_OFF, label: SOUND_QUICK_TEXT.toOn, pressed: 'true'};
}

// 단추 바로 아래 작은 말풍선(화면 읽기 프로그램도 읽음 — role=status). 다시 누르면 글만 바꾸고 시간을 새로 센다.
//  알림 칸은 단추를 붙일 때 미리 만들어 둔다(화면 읽기 프로그램은 이미 있던 칸의 글이 바뀔 때 잘 읽는다).
let hintTimer = 0;
function hintBox(doc) {
  let hint = doc.getElementById('sound-quick-hint');
  if (!hint) { hint = doc.createElement('div'); hint.id = 'sound-quick-hint'; hint.className = 'mk-sound-hint'; hint.setAttribute('role', 'status'); hint.hidden = true; doc.body.append(hint); }
  return hint;
}
function say(doc, button, [head, sub]) {
  const hint = hintBox(doc);
  hint.textContent = '';
  const b = doc.createElement('b'); b.textContent = head; const s = doc.createElement('span'); s.textContent = sub; hint.append(b, s);
  const r = button.getBoundingClientRect(), w = doc.defaultView?.innerWidth || 0;
  hint.style.top = `${Math.round(r.bottom + 8)}px`;
  hint.style.right = `${Math.max(8, Math.round(w - r.right - 8))}px`;
  hint.hidden = false;
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => { hint.hidden = true; }, SOUND_HINT_MS);
}

// place(button) 이 단추를 놓는다. 이미 있으면 그 단추를 돌려준다(두 번 붙이지 않는다).
//  caption = true 면 아이콘 옆에 작은 이름(클릭음)을 붙인다(봇 머리줄 — wg-frame.css 가 단추를 알약으로).
export function mountSoundQuick({doc = globalThis.document, place, id = 'sound-quick', caption = false} = {}) {
  if (!doc?.body || typeof place !== 'function') return null;
  const had = doc.getElementById(id);
  if (had) return had;
  const b = doc.createElement('button');
  b.type = 'button'; b.id = id; b.className = 'mk-sound-quick'; b.title = SOUND_QUICK_TEXT.title;
  if (caption) b.dataset.cap = '1';
  const cap = caption ? `<span class="mk-sound-cap" aria-hidden="true">${SOUND_QUICK_TEXT.caption}</span>` : '';
  const paint = (f = getFeel()) => {
    const v = quickSoundView(f), on = String(soundIsOn(f));
    if (b.dataset.on !== on) { b.innerHTML = v.icon + cap; b.dataset.on = on; }
    b.setAttribute('aria-label', v.label);
    // 끈 상태를 "눌림"으로 알린다(화면 읽기 프로그램: "누를 때 나는 소리 켜기, 눌림")
    b.setAttribute('aria-pressed', v.pressed);
  };
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    const mode = nextSound(getFeel());
    setFeel({sound: mode});
    // 켰을 때만 작은 "켜짐" 소리로 알려 준다(방송 중에는 mk-sound.js 가 늘 막는다)
    if (mode !== 'off') playSound('on');
    say(doc, b, mode === 'off' ? SOUND_QUICK_TEXT.saidOff : SOUND_QUICK_TEXT.saidOn);
  });
  place(b);
  hintBox(doc);
  paint();
  onFeelChange((f) => paint(f));
  return b;
}

// ── 붙이기: 봇 본 창(manager.html — 끼워 넣기·채팅만 띄운 창 빼고) · 송출 본 창(index.html) ──
export function autoMountSoundQuick({doc = globalThis.document, win = globalThis.window} = {}) {
  const body = doc?.body;
  if (!body) return null;
  const studio = body.classList.contains('studio-app');
  if (studio && (body.classList.contains('cue-window') || body.classList.contains('bot-window') || body.classList.contains('popup-overlay'))) return null;
  if (!studio && !body.classList.contains('manager-app')) return null;
  // 송출: 바뀔 때마다 송출 안 먼치킨 화면에도 알린다(처음 한 번 포함)
  if (studio) {
    const tell = (f = getFeel()) => { try { void win?.studioWindow?.munchkin?.('sound', {mode: f.sound})?.catch?.(() => {}); } catch {} };
    tell();
    onFeelChange(tell);
  }
  // 해·달 단추(theme-quick.js)가 생기면 그 바로 왼쪽에 — 송출은 윗줄이 늦게 그려져 기다린다
  const tryMount = () => {
    const theme = doc.getElementById('theme-quick');
    if (!theme) return false;
    mountSoundQuick({doc, place: (b) => theme.before(b), caption: !studio});
    return true;
  };
  if (tryMount()) return doc.getElementById('sound-quick');
  const Obs = win?.MutationObserver;
  // 해·달 단추가 끝내 안 생기는 창(채팅만 띄운 창 등)에서 계속 지켜보지 않게 20초 뒤 그만둔다
  if (Obs) { const o = new Obs(() => { if (tryMount()) o.disconnect(); }); o.observe(body, {childList: true, subtree: true}); win?.setTimeout?.(() => o.disconnect(), 20000); }
  return null;
}

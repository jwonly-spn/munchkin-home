// 콘텐츠 미리설정 · 대본 진행(2026-10-14, 사용자 "토요미스테리 라이브 대본 같은 방송을 미리설정으로 수월하게").
// 순수 함수만 둔다(화면·파일 없음 — 시험에서 그냥 불러온다). 화면은 cue-ui.js.
//  - parseScript: 붙여 넣은 대본을 단계로 나눈다. 시간이 적힌 큰 제목 "오프닝 (0:00–0:07)"이 있으면 그 제목마다, 없으면 마크다운 제목(##)마다,
//    그것도 없으면 "오프닝·사건 1·클로징·1부"처럼 혼자 선 줄마다. 한 단계 = 제목 + 목표 시간(분) + 대본(+ [채팅]·[투표] 줄이 있으면 채팅·투표함).
//  - scriptBlocks: 진행하기에서 대본을 크게 보여 줄 때 줄 종류([BGM]·[SFX] 연출 신호, (잠시 쉼), 작은 제목)를 나눈다.
//  - splitTitle: 단계 제목 → 글자 카드(배경) 세 줄. schedule: 진행 시간 · 계획보다 늦음/빠름.
//  봇 프로그램 설치본에는 이 파일이 없다(tools/strip-lists.mjs).

export const SCRIPT_LIMITS = Object.freeze({script: 10000, scriptTotal: 60000, title: 40, chat: 200, name: 30, pollTitle: 100, pollItem: 50, pollItems: 5, minutes: 600});

// 마크다운으로 내보낸 대본의 이스케이프(&#91; \[ \] \~ **굵게**)를 보통 글자로
export function cleanScript(text) {
  return String(text ?? '').replace(/\r\n?/g, '\n').replace(/ /g, ' ')
    .replace(/&#91;/g, '[').replace(/&#93;/g, ']').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/\\([[\]~*_#().!`>+|{}-])/g, '$1').replace(/\*\*|__/g, '');
}
// "1:02" → 62(분). 방송 대본의 시간은 시:분.
export function parseClock(s) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(s ?? '').trim());
  return m && Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : null;
}
// 제목 끝의 "(0:07–0:19)" / "(0:07~0:19)" / "[0:07-0:19]"
const TIME_RANGE = /\s*[([]\s*(\d{1,2}:\d{2})\s*(?:[–—~〜-]|to)\s*(\d{1,2}:\d{2})\s*[)\]]\s*$/i;
// 마크다운 제목이면 괄호 없이 "## 오프닝 0:00–0:07" 도 받는다(보통 줄은 괄호가 있어야 — "방송 시간 9:00-10:00" 같은 줄을 제목으로 보지 않게).
const TIME_BARE = /\s+(\d{1,2}:\d{2})\s*(?:[–—~〜-]|to)\s*(\d{1,2}:\d{2})\s*$/i;
const MD_HEAD = /^(#{1,6})\s+(.+?)\s*#*\s*$/;
// 시간이 없는 대본에서 단계로 볼 줄(혼자 선 짧은 줄)
const KNOWN_HEAD = /^(?:오프닝|인트로|도입부?|클로징|엔딩|마무리|아웃트로|에필로그|프롤로그|(?:코너|사연|사건|이야기|파트|part|chapter|순서)\s*\d{1,2}|\d{1,2}\s*(?:부|화|장|코너|번째 이야기))(?=$|[\s.:)\]·—–-])/i;
const CUE_LINE = /^\s*\[([^\]\n]{1,12})\]\s*(.*)$/;
const PAUSE = /\((?:잠시\s*)?쉼\)|\((?:길게|짧게)[^()\n]{0,14}쉼\)|\(\s*\d{1,2}\s*초[^()\n]{0,8}\)/g;

export function cueKind(label) {
  const k = String(label ?? '').trim().toLowerCase();
  if (/^(bgm|배경음악?|음악|브금)$/.test(k)) return 'bgm';
  if (/^(sfx|효과음?|사운드)$/.test(k)) return 'sfx';
  if (/^(채팅|chat)$/.test(k)) return 'chat';
  if (/^(투표|poll|vote)$/.test(k)) return 'poll';
  if (/^(사진|배경|배사|배경사진|이미지|화면|자막|그림|photo|image|bg)$/.test(k)) return 'photo';
  return 'note';
}

// ── 대본 속 신호 → 할 일(2026-10-14, 사용자 "읽으면서 배경 사진도 자주자주, 효과음도 자주자주 — 더 편하게") ──
// 진행하기의 대본에서 [효과음]·[BGM]·[사진] 줄은 그 자리의 단추가 되고, Enter 로 "다음 신호"를 차례로 실행한다.
const norm = (s) => String(s ?? '').toLowerCase().replace(/[\s.,·:;!?'"“”‘’()（）[\]{}<>~\-–—_/|→]+/g, '');
const numRef = (text) => { const m = /(?:^|\s)#\s*(\d{1,2})(?=\s|$)|^\s*(\d{1,2})\s*$/.exec(String(text ?? '')); return m ? Number(m[1] ?? m[2]) : null; };
// 이름이 신호 글 안에 들어 있는 단추들(긴 이름 먼저 — "바람"보다 "해변 바람"). "#2"처럼 번호로 고를 수도 있다.
export function matchByLabel(text, list, labelOf = (x) => x.label) {
  const n = numRef(text);
  if (n && list[n - 1]) return [list[n - 1]];
  const t = norm(text), found = [];
  for (const item of list) {
    const l = norm(labelOf(item));
    if (l && t === l) return [item]; // 이름과 똑같으면 그것 하나("배"처럼 한 글자 이름도)
    if (l.length >= 2 && t.includes(l)) found.push({item, len: l.length, at: t.indexOf(l), inside: true});
    else if (t.length >= 2 && l.includes(t)) found.push({item, len: l.length, at: -1, inside: false});
  }
  // 신호 글 안에 이름이 통째로 든 단추가 있으면 그것만("저음 드론"이 "바람 소리 아래로 저음 드론"보다 먼저)
  if (found.some((f) => f.inside)) for (let i = found.length - 1; i >= 0; i--) if (!found[i].inside) found.splice(i, 1);
  found.sort((a, b) => b.len - a.len);
  const kept = [];
  for (const f of found) if (!kept.some((k) => norm(labelOf(k.item)).includes(norm(labelOf(f.item))))) kept.push(f);
  return kept.sort((a, b) => (a.at < 0 ? 999 : a.at) - (b.at < 0 ? 999 : b.at)).map((f) => f.item);
}
const BGM_STOP = /끄기|꺼\s*주|끄고|페이드\s*아웃|fade\s*out|멈추|멈춰|정지|정적|음악\s*없이|끝$|→\s*끝/i;
const BGM_DUCK = /낮추|줄이|줄여|작게\s*깔|한\s*단계\s*낮/;
const BGM_UP = /올리|키우|키워|원래\s*크기|다시\s*크게/;
// 신호 하나가 할 일: {act: 'play', pads} | {act: 'fade'} | {act: 'duck'} | {act: 'up'} | {act: 'photo', photo} | {act: 'next-photo'} | {act: 'none', why}
export function cueAction(cue, {pads = [], photos = []} = {}) {
  const text = String(cue?.text ?? '');
  if (cue?.kind === 'photo') {
    if (!photos.length) return {act: 'none', why: '이 단계에 "대본 중간에 바꿀 사진"이 없어요'};
    if (!text.trim() || /^(다음|next)/i.test(text.trim())) return {act: 'next-photo'};
    const [photo] = matchByLabel(text, photos);
    return photo ? {act: 'photo', photo} : {act: 'none', why: `‘${cut(text, 20)}’ 이름의 사진이 없어요`};
  }
  if (cue?.kind === 'bgm' || cue?.kind === 'sfx') {
    // "파도 → 해변 바람 소리로"는 바뀐 뒤의 소리로. BGM 신호는 반복(BGM) 단추를 먼저 고른다.
    const target = cue.kind === 'bgm' && text.includes('→') ? text.slice(text.lastIndexOf('→') + 1) : text;
    let matched = matchByLabel(target, pads);
    if (cue.kind === 'bgm' && matched.some((p) => p.loop)) matched = matched.filter((p) => p.loop);
    if (cue.kind === 'bgm' && !matched.length) {
      if (BGM_STOP.test(text)) return {act: 'fade'};
      if (BGM_UP.test(text)) return {act: 'up'};
      if (BGM_DUCK.test(text)) return {act: 'duck'};
    }
    if (cue.kind === 'bgm' && BGM_STOP.test(text) && !/다시|시작/.test(text)) return {act: 'fade'};
    if (cue.kind === 'bgm' && BGM_DUCK.test(text) && !/시작|다시|넘어가|로$/.test(text)) return {act: 'duck'};
    return matched.length ? {act: 'play', pads: matched} : {act: 'none', why: '이름이 맞는 소리 단추가 없어요'};
  }
  return {act: 'none', why: ''};
}
// 대본의 신호 줄들(차례대로). index = 몇 번째 줄인지(scriptBlocks 의 줄 번호와 같다)
export function scriptCues(script) {
  return scriptBlocks(script).map((b, i) => ({...b, index: i})).filter((b) => b.type === 'cue' && ['bgm', 'sfx', 'photo'].includes(b.kind));
}
// "다음 신호": last(마지막으로 실행한 줄 번호) 뒤의 첫 실행할 수 있는 신호. 없으면 null
export function nextCue(cues, last = -1, resolve = () => ({act: 'none'})) {
  return cues.find((c) => c.index > last && resolve(c).act !== 'none') ?? null;
}
// 대본의 [BGM]·[효과음] 신호에서 소리 단추 이름 뽑기(빈 단추를 미리 만들어 파일만 끌어다 놓게). 끄기·줄이기 같은 동작 신호는 뺀다.
export function soundLabels(scripts, have = []) {
  const out = [], seen = new Set(have.map(norm));
  const add = (label, loop) => {
    const l = cut(label.replace(/\s*(?:으로|로)\s*(?:넘어가기|바꾸기|전환)?$/, '').replace(/\s*(?:한\s*번|두\s*번|살짝|작게|크게|천천히|점점\s*\S+)$/, '').trim(), 20);
    if (l.length < 2 || /^(아주|조금|살짝|점점|완전히|천천히)?\s*(작게|크게|천천히|거세게|길게|짧게)?$/.test(l) || /^(아주|조금|살짝|점점)?\s*(작게|크게|천천히|거세게|길게|짧게)/.test(l) || seen.has(norm(l))) return;
    seen.add(norm(l)); out.push({label: l, loop});
  };
  for (const script of scripts) for (const cue of scriptCues(script)) {
    if (cue.kind === 'photo') continue;
    const text = cue.text.replace(/\([^)]*\)/g, '').trim();
    if (cue.kind === 'bgm' && (BGM_STOP.test(text) || (BGM_DUCK.test(text) && !/로$|넘어가/.test(text)) || BGM_UP.test(text))) continue;
    const part = text.includes('→') ? text.slice(text.lastIndexOf('→') + 1) : text;
    for (const piece of part.split(/[,，]|\s(?:아래로|위로|위에|아래에|와\s함께|그리고)\s/)) add(piece.split(/[.。]/)[0], cue.kind === 'bgm');
  }
  return out;
}
// "[투표] 질문 / 선택1 / 선택2" → {title, items, mode}
export function parsePollLine(text) {
  const parts = String(text ?? '').split(/\s+[/|｜]\s+|\s*[|｜]\s*/).map((x) => x.trim()).filter(Boolean);
  if (!parts.length) return null;
  const [title, ...items] = parts;
  return {title: [...title].slice(0, SCRIPT_LIMITS.pollTitle).join(''), items: items.slice(0, SCRIPT_LIMITS.pollItems).map((x) => [...x].slice(0, SCRIPT_LIMITS.pollItem).join('')), mode: 'button'};
}
const cut = (s, n) => [...String(s ?? '')].slice(0, n).join('');
const isBlank = (s) => !String(s ?? '').trim();

function headingOf(line) {
  const md = MD_HEAD.exec(line);
  const raw = (md ? md[2] : line).trim();
  const time = TIME_RANGE.exec(raw) ?? (md ? TIME_BARE.exec(raw) : null);
  const text = (time ? raw.slice(0, time.index) : raw).trim();
  const start = time ? parseClock(time[1]) : null, end = time ? parseClock(time[2]) : null;
  return {level: md ? md[1].length : 0, text, time: Boolean(time && start !== null && end !== null), start, end};
}

// 대본 → 단계들. split: 'auto'(큰 구간마다) | 'sub'(작은 제목까지 — 마크다운 제목이 있을 때만)
export function parseScript(input, {split = 'auto'} = {}) {
  const lines = cleanScript(input).split('\n');
  const heads = lines.map((line, i) => {
    if (isBlank(line) || /^\s*\|/.test(line) || /\t/.test(line) || line.length > 120) return null;
    const h = headingOf(line);
    return h.text ? {...h, i} : null;
  });
  const mdHeads = heads.filter((h) => h?.level);
  const top = mdHeads.find((h) => h.level === 1 && mdHeads.filter((x) => x.level === 1).length === 1 && h === mdHeads[0]);
  let name = top ? cut(top.text.replace(TIME_RANGE, ''), SCRIPT_LIMITS.name) : '';
  let bounds = [], mode = 'single', level = 0;
  const timed = heads.filter((h) => h?.time && (h.level || h.text.length <= 60));
  if (timed.length) {
    bounds = timed; mode = 'time'; level = Math.min(...timed.map((h) => h.level || 99));
    if (level === 99) level = 0;
  } else if (mdHeads.length) {
    const counts = new Map();
    for (const h of mdHeads) if (h !== top) counts.set(h.level, (counts.get(h.level) ?? 0) + 1);
    const pick = [...counts].filter(([, n]) => n >= 2).map(([lv]) => lv).sort((a, b) => a - b)[0] ?? [...counts.keys()].sort((a, b) => a - b)[0];
    if (pick) { level = pick; bounds = mdHeads.filter((h) => h.level === pick && h !== top); mode = 'heading'; }
  }
  if (!bounds.length) {
    const plain = heads.filter((h) => h && !h.level && h.text.length <= 50 && KNOWN_HEAD.test(h.text) && (h.i === 0 || isBlank(lines[h.i - 1])) && !/[.?!…]$/.test(h.text));
    if (plain.length >= 2) { bounds = plain; mode = 'plain'; }
  }
  // 구간의 끝: 다음 구간 제목, 또는 (마크다운이면) 같은 높이 이상의 다른 제목(예: "## 출처") — 그 뒤 글은 건너뛴다.
  const ends = (b, k) => {
    const next = bounds[k + 1]?.i ?? lines.length;
    if (!level) return next;
    for (let i = b.i + 1; i < next; i++) { const h = heads[i]; if (h?.level && h.level <= level) return i; }
    return next;
  };
  const chars = (from, to) => lines.slice(from, to).filter((l, i) => !isBlank(l) && !(top && from + i === top.i)).join('').length;
  let sections;
  // 마크다운 제목이 없는 대본(문서에서 글자만 복사): 첫 구간 앞의 짧은 첫 줄을 콘텐츠 이름으로
  if (!name) {
    const first = lines.findIndex((l) => !isBlank(l));
    const line = first >= 0 && (!bounds.length || first < bounds[0].i) ? lines[first].trim() : '';
    if (line && line.length <= 40 && !/^[|\-*>[(]/.test(line) && !TIME_RANGE.test(line)) name = cut(line, SCRIPT_LIMITS.name);
  }
  if (!bounds.length) {
    sections = [{title: name || '대본', minutes: 0, body: lines.filter((_, i) => !(top && i === top.i))}];
    return finish({name, mode, sections, before: 0, after: 0, hasSub: false, split});
  }
  sections = bounds.map((b, k) => ({title: b.text, minutes: b.time && b.end > b.start ? Math.min(SCRIPT_LIMITS.minutes, b.end - b.start) : 0, start: b.time ? b.start : null, body: lines.slice(b.i + 1, ends(b, k)), from: b.i + 1, level: b.level}));
  const before = chars(0, bounds[0].i);
  let after = 0;
  bounds.forEach((b, k) => { const e = ends(b, k), next = bounds[k + 1]?.i ?? lines.length; if (e < next) after += chars(e, next); });
  const hasSub = sections.some((s) => s.body.some((l) => { const h = MD_HEAD.exec(l); return h && h[1].length > (s.level || 0) && (s.level || 0) > 0; }));
  return finish({name, mode, sections, before, after, hasSub, split});
}

function finish({name, mode, sections, before, after, hasSub, split}) {
  let list = sections;
  if (split === 'sub' && hasSub) {
    list = [];
    for (const s of sections) {
      const subLevel = (s.level || 0) + 1, parts = [{title: s.title, body: []}];
      for (const line of s.body) {
        const h = MD_HEAD.exec(line);
        if (h && h[1].length === subLevel) parts.push({title: `${s.title.replace(/\s*[—–-]\s.*$/, '')} · ${h[2].trim()}`, body: []});
        else parts.at(-1).body.push(line);
      }
      // 큰 제목 바로 아래가 연출 신호([SFX] 등)뿐이면 따로 단계로 두지 않고 첫 작은 제목 단계 앞에 붙인다.
      // (단계 이름은 큰 제목 그대로 — 글자 카드에 사건 이름이 나오게. 작은 제목은 대본 안에 ■ 줄로 남긴다.)
      if (parts.length > 1 && !parts[0].body.some((l) => !isBlank(l) && !CUE_LINE.test(l))) {
        const sub = parts[1].title.slice(parts[1].title.lastIndexOf(' · ') + 3);
        parts[1].body.unshift(...parts[0].body, `### ${sub}`); parts[1].title = s.title; parts.shift();
      }
      const kept = parts.filter((p, i) => i > 0 || p.body.some((l) => !isBlank(l)));
      // 목표 시간은 대본 길이에 맞춰 나눈다(모두 더하면 그 구간 시간).
      const mins = spread(s.minutes, kept.map((p) => p.body.join('').length));
      kept.forEach((p, i) => list.push({title: p.title, minutes: mins[i], body: p.body}));
    }
  }
  const steps = list.map((s) => sectionStep(s));
  return {name, mode, steps, before, after, hasSub, total: steps.reduce((n, s) => n + s.script.length, 0)};
}

// total 분을 weights 비율로 나눈다(정수, 모두 더하면 total). 나눌 몫이 단계 수보다 많으면 단계마다 1분 이상.
export function spread(total, weights) {
  const n = weights.length;
  if (!n || !total) return weights.map(() => 0);
  const sum = weights.reduce((a, b) => a + Math.max(0, b), 0) || n;
  const raw = weights.map((w) => total * (sum === n && !weights.some((x) => x > 0) ? 1 : Math.max(0, w)) / sum);
  const min = total >= n ? 1 : 0;
  const out = raw.map((r) => Math.max(min, Math.floor(r)));
  let left = total - out.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0]).map(([, i]) => i);
  for (let k = 0; left > 0; k = (k + 1) % n) { out[order[k]]++; left--; }
  for (let k = 0; left < 0 && k < n * total; k++) { const i = out.indexOf(Math.max(...out)); if (out[i] > min) { out[i]--; left++; } else break; }
  return out;
}

function sectionStep(section) {
  const body = section.body.map((line) => { const h = MD_HEAD.exec(line); return h ? `■ ${h[2].trim()}` : line.replace(/\s+$/, ''); });
  while (body.length && isBlank(body[0])) body.shift();
  while (body.length && isBlank(body.at(-1))) body.pop();
  const text = body.join('\n').replace(/\n{3,}/g, '\n\n');
  let chat = '', poll = null;
  const cues = {bgm: 0, sfx: 0, photo: 0, pause: 0};
  for (const line of body) {
    const m = CUE_LINE.exec(line);
    if (m) {
      const kind = cueKind(m[1]);
      if (kind === 'bgm' || kind === 'sfx' || kind === 'photo') cues[kind]++;
      if (kind === 'chat' && !chat && m[2].trim()) chat = cut(m[2].trim(), SCRIPT_LIMITS.chat);
      if (kind === 'poll' && !poll) poll = parsePollLine(m[2]);
    }
    cues.pause += (line.match(PAUSE) ?? []).length;
  }
  const long = [...text].length > SCRIPT_LIMITS.script;
  return {title: cut(section.title, SCRIPT_LIMITS.title), minutes: section.minutes || 0, script: long ? cut(text, SCRIPT_LIMITS.script) : text, cut: long, chat, poll, cues};
}

// 진행하기에서 대본 그리기: 줄마다 {type: 'head'|'cue'|'line', …}. 빈 줄은 {type: 'gap'}.
export function scriptBlocks(script) {
  const out = [];
  for (const line of String(script ?? '').split('\n')) {
    if (isBlank(line)) { if (out.length && out.at(-1).type !== 'gap') out.push({type: 'gap'}); continue; }
    const head = /^\s*(?:■|#{1,6})\s*(.+)$/.exec(line);
    if (head) { out.push({type: 'head', text: head[1].trim()}); continue; }
    const cue = CUE_LINE.exec(line);
    if (cue) { out.push({type: 'cue', kind: cueKind(cue[1]), label: cue[1].trim(), text: cue[2].trim()}); continue; }
    const parts = [];
    let last = 0;
    for (const m of line.matchAll(PAUSE)) { if (m.index > last) parts.push({t: 'text', v: line.slice(last, m.index)}); parts.push({t: 'pause', v: m[0]}); last = m.index + m[0].length; }
    if (last < line.length) parts.push({t: 'text', v: line.slice(last)});
    out.push({type: 'line', parts});
  }
  while (out.at(-1)?.type === 'gap') out.pop();
  return out;
}
// 대본 요약(준비하기 접힌 줄): 글자 수·연출 신호 수
export function scriptSummary(script) {
  const s = String(script ?? ''), cues = {bgm: 0, sfx: 0, photo: 0};
  for (const line of s.split('\n')) { const m = CUE_LINE.exec(line); if (m) { const k = cueKind(m[1]); if (k in cues) cues[k]++; } }
  return {chars: [...s].length, ...cues};
}

// 단계 제목 → 글자 카드 세 줄. "사건 1. 메리 셀레스트호 — 아무도 없는 배" → 사건 1 / 메리 셀레스트호 / 아무도 없는 배
export function splitTitle(title) {
  let t = String(title ?? '').trim(), eyebrow = '', subtitle = '';
  const lead = /^((?:[^\d\s.—–-]{1,6}\s*)?\d{1,3}\s*(?:부|화|장|편|번째)?)\s*(?:[.:)]\s+|\s+[—–-]\s+)(.+)$/.exec(t);
  if (lead) { eyebrow = lead[1].trim(); t = lead[2].trim(); }
  const dash = /\s+[—–-]\s+|\s*[—–]\s*/.exec(t);
  if (dash && dash.index > 0) { subtitle = t.slice(dash.index + dash[0].length).trim(); t = t.slice(0, dash.index).trim(); }
  return {eyebrow, title: t || String(title ?? '').trim(), subtitle};
}

// 진행 시간. steps[i].minutes(분), showSec: 이 콘텐츠를 처음 낸 뒤 흐른 초, stepSec: 이 단계를 낸 뒤 흐른 초,
// fromIndex: 처음 낸 단계(1번이 아닌 단계부터 시작했으면 그 단계를 0:00 으로 본다).
// → {total(계획 모두, 분), step: {planned, over, tone}, diff(초, +면 늦음 · 처음 낸 단계부터 지금 단계까지 시간이 모두 있을 때만, 아니면 null)}
export function schedule(steps, index, {showSec = 0, stepSec = 0, fromIndex = 0} = {}) {
  const mins = (steps ?? []).map((s) => Math.max(0, Number(s?.minutes) || 0));
  const total = mins.reduce((a, b) => a + b, 0);
  const planned = (mins[index] ?? 0) * 60;
  const ratio = planned ? stepSec / planned : 0;
  const tone = !planned ? 'none' : ratio > 1 ? 'over' : ratio >= 0.85 ? 'warn' : 'ok';
  let diff = null;
  const from = Math.max(0, Math.min(index, Number(fromIndex) || 0));
  if (index >= 0 && mins.slice(from, index + 1).every((m) => m > 0)) {
    const expected = mins.slice(from, index).reduce((a, b) => a + b, 0) * 60 + Math.min(stepSec, planned);
    diff = Math.round(showSec - expected);
  }
  return {total, step: {planned, over: Math.max(0, stepSec - planned), tone}, diff};
}
export function diffText(diff) {
  if (diff === null || diff === undefined) return '';
  const m = Math.round(Math.abs(diff) / 60);
  if (m < 1) return '계획대로예요';
  return diff > 0 ? `계획보다 ${m}분 늦어요` : `계획보다 ${m}분 빨라요`;
}

// 붙여 넣은 HTML(문서 프로그램에서 복사) → 대본 글. 제목(h1~h6)은 # 로 남겨 단계 나누기에 쓴다. parse: (html) → Document
export function htmlToScript(html, parse = (s) => new DOMParser().parseFromString(s, 'text/html')) {
  const doc = parse(String(html ?? '')), out = [];
  const flat = (el) => { const c = el.cloneNode(true); for (const br of c.querySelectorAll('br')) br.replaceWith('\n'); return String(c.textContent ?? '').replace(/ /g, ' ').trim(); };
  const walk = (node) => {
    for (const el of node.children ?? []) {
      const tag = String(el.tagName).toUpperCase(), h = /^H([1-6])$/.exec(tag);
      if (h) { out.push('#'.repeat(Number(h[1])) + ' ' + flat(el), ''); continue; }
      if (tag === 'TABLE') { for (const tr of el.querySelectorAll('tr')) out.push('| ' + [...tr.children].map(flat).join(' | ') + ' |'); out.push(''); continue; }
      if (tag === 'UL' || tag === 'OL') { for (const li of el.children) out.push('- ' + flat(li)); out.push(''); continue; }
      if (tag === 'SCRIPT' || tag === 'STYLE') continue;
      if (el.querySelector?.('h1,h2,h3,h4,h5,h6,p,div,table,ul,ol,blockquote,pre,section,article')) { walk(el); continue; }
      const t = flat(el); if (t) out.push(t, '');
    }
  };
  walk(doc.body ?? doc);
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

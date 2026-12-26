// 다른 봇 기록 옮겨 오기(2026-12-23 지원 님 결정: 휴대폰에서 다른 봇 기록 파일 올리기).
//  PC 봇의 같은 창(munchkin/other-bots.js)과 차례 · 이름이 같아요: 봇 고르기 → 가져올 내용 확인 → 옮겨 오기.
//  다른 점: PC에서 찾는 대신 파일을 고르고, 엔진 길은 기록 창과 같은 /api/live-records(vendor → import)를 써요. 옮기기 직전 기록을 받아 두고 [되돌리기]를 줘요(keep-file.js).

import {sentences} from '../web/gate-flow.js';
import {csvPeople, CSV_COLUMNS} from './people-csv.js';
import {takeBackup, saveFile, putBack, NOT_KEPT} from './keep-file.js';

export const BOTS = {guni: '구니', edibot: '에디봇', edinyang: '에디냥', zizi: 'ZIZI', csv: '청취자 CSV'};
export const OTHER_NAME = '다른 봇 기록 옮겨 오기';
export const OTHER_WORDS = /구니|에디봇|에디냥|지지|zizi|다른봇|옮기|옮겨|이사|가져/i;
export const SECTIONS = {activity: '청취자 활동과 애청지수', roulette: '룰렛과 룰렛권·보관함', shield: '실드', settings: '인사·명령어·펀딩 등 설정'};
// 엔진이 받는 파일 이름(고르는 창에서 여러 개를 한 번에 골라요)
export const FILES = {
  edibot: ['act_data.json', 'config.json', 'roulette_history.json', 'data.json', 'won-config.json'],
  zizi: ['storage.db', 'storage.json', 'storage.db-wal']
};
// 이 길만 서버가 8MB까지 받아요(server/webbot/api.mjs VENDOR_MAX). 조금 남겨 둬요.
export const SEND_MAX = 8 * 1000 * 1000;
export const TOO_BIG = '파일이 커서 휴대폰에서는 옮길 수 없어요. PC 먼치킨에서 옮긴 뒤 [다른 기기 기록 가져오기]로 가져와 주세요.';
const KEPT = '내 명령어에 이미 있어요.';
const num = (n) => Number(n || 0).toLocaleString('ko-KR');

/** JSON 글에서 글자 밖의 빈칸만 빼요. 숫자를 다시 쓰지 않아서 긴 번호도 그대로예요 */
export const tightJson = (text) => String(text).replace(/^\uFEFF/, '').replace(/("(?:[^"\\]|\\.)*")|\s+/g, (_m, s) => s || '');
export function toBase64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
/** 고른 파일 → 보낼 몸. 이름이 다른 파일은 어떤 것을 골라야 하는지 알려요 */
export async function readFiles(kind, list) {
  const files = [...(list || [])];
  if (!files.length) throw Error('가져올 파일을 골라 주세요.');
  if (kind === 'csv') return {kind: 'edibot', files: [{name: 'act_data.json', bytes: toBase64(new TextEncoder().encode(JSON.stringify(csvPeople(await files[0].text()))))}]};
  if (kind === 'edinyang') return {kind, text: tightJson(await files[0].text())};
  const names = FILES[kind], picked = files.filter((f) => names.includes(f.name.toLowerCase()));
  if (!picked.length) throw Error(`${BOTS[kind]} 기록 파일이 아니에요. ${names[0]} 파일을 골라 주세요.`);
  return {kind, files: await Promise.all(picked.map(async (f) => {
    const name = f.name.toLowerCase();
    const bytes = name.endsWith('.json') ? new TextEncoder().encode(tightJson(await f.text())) : new Uint8Array(await f.arrayBuffer());
    return {name, bytes: toBase64(bytes)};
  }))};
}
/** 구니 명령어: 새로 넣을 것과 그대로 둘 것 */
export function guniPlan(text, old, catalog, reviewHotkeys) {
  const rows = reviewHotkeys(text, old, catalog);
  if (!rows.length) throw Error('명령어와 답장을 붙여 넣어 주세요.');
  const bad = rows.find((r) => r.reason && r.reason !== KEPT);
  if (bad) throw Error(`${bad.line}번째 줄을 확인해 주세요. ${bad.reason}`);
  return {fresh: rows.filter((r) => !r.reason && !r.conflict), kept: rows.filter((r) => r.reason || r.conflict)};
}

export function openOtherBot({api, account, reviewHotkeys, changed = () => {}, doc = document}) {
  doc.querySelector('dialog.mOther')?.remove();
  const box = doc.createElement('dialog');
  box.className = 'web-import-dialog mOther';
  box.setAttribute('aria-labelledby', 'm-other-h');
  box.innerHTML = `<div class="web-import-head"><h2 id="m-other-h">${OTHER_NAME}</h2><button type="button" class="web-import-close" data-o="close" aria-label="닫기">닫기 ×</button></div>
    <div class="web-import"><div class="web-import-text" tabindex="-1"></div><div class="web-import-foot"></div></div>`;
  doc.body.append(box);
  const body = box.querySelector('.web-import-text'), foot = box.querySelector('.web-import-foot');
  let kind = 'guni', job = null, before = null, busy = false, typed = '';
  // 글은 문장마다 줄을 바꾸고, 파일에서 온 글은 textContent 로만 넣어요
  const p = (text, c = '') => { const e = doc.createElement('p'); e.className = c; sentences(text).forEach((s, i) => { if (i) e.append(doc.createElement('br')); e.append(s); }); return e; };
  const btn = (op, text, c = '') => `<button type="button" class="web-import-btn ${c}" data-o="${op}">${text}</button>`;
  const say = (text, bad = false) => { foot.querySelector('[role]')?.remove(); if (!text) return; const e = p(text, 'web-import-note' + (bad ? ' bad' : '')); e.setAttribute('role', bad ? 'alert' : 'status'); foot.prepend(e); };
  function draw() {
    job = null;
    const file = kind !== 'guni', names = FILES[kind], one = ['edinyang', 'csv'].includes(kind);
    body.innerHTML = `<div class="mOtherTabs" role="group" aria-label="봇 고르기">${Object.entries(BOTS).map(([k, n]) => `<button type="button" data-o="bot:${k}" aria-pressed="${k === kind}">${n}</button>`).join('')}</div>` + (!file
      ? '<label>명령어와 답장을 한 줄에 하나씩 붙여 넣어 주세요.<textarea rows="6" placeholder="!인사 안녕하세요" aria-label="명령어와 답장"></textarea></label>'
      : `<p>${kind === 'csv' ? `청취자 기록을 담은 CSV 파일을 골라 주세요.<br>첫 줄에 tag와 exp가 있어야 해요.</p><p class="web-import-small">${CSV_COLUMNS.map((n) => `<code>${n}</code>`).join(' ')}` : kind === 'edinyang' ? '에디냥에서 내보낸 설정 파일을 골라 주세요.' : `PC의 ${BOTS[kind]} 폴더에서 이 파일을 휴대폰으로 옮긴 뒤 골라 주세요.<br>한 번에 여러 개를 골라도 돼요.</p><p class="web-import-small">${names.map((n) => `<code>${n}</code>`).join(' ')}`}</p>
        <label class="mOtherFile"><span>파일 고르기</span><input type="file" ${kind === 'csv' ? 'accept=".csv,text/csv"' : one ? 'accept=".json,application/json"' : 'multiple'} aria-label="${BOTS[kind]} 기록 파일"><small>고른 파일이 없어요</small></label>
        ${kind === 'csv' ? '' : `<fieldset><legend>옮길 항목</legend>${Object.entries(SECTIONS).map(([k, n]) => `<label><input type="checkbox" data-section="${k}" checked><span>${n}</span></label>`).join('')}</fieldset>`}`);
    if (!file) body.querySelector('textarea').value = typed;
    foot.innerHTML = btn('check', '가져올 내용 확인', 'primary');
  }
  function confirm(nodes, blocked = false) {
    body.replaceChildren(...nodes, p('지금 있는 기록에 더해져요. 원래 봇의 기록은 바뀌지 않아요.', 'web-import-small'));
    foot.innerHTML = btn('bring', '옮겨 오기', 'primary') + btn('back', '다시 고르기');
    foot.querySelector('.primary').disabled = blocked;
    body.focus();
  }
  async function guni() {
    typed = body.querySelector('textarea').value;
    const id = await account();
    const [now, catalog] = await Promise.all([api('/api/bot/settings?dj=' + id), api('/api/bot/command-help?dj=' + id)]);
    const old = now.settings.hotkeys || [], {fresh, kept} = guniPlan(typed, old, catalog.rows, reviewHotkeys);
    job = async () => {
      await api('/api/bot/settings', {accountId: id, changes: {hotkeys: old.concat(fresh.map(({trigger, response}) => ({trigger, response})))}, groupRevisions: now.groupRevisions});
      typed = '';
      return `명령어 ${num(fresh.length)}개`;
    };
    const list = doc.createElement('ul');
    list.className = 'mOtherList';
    for (const r of fresh) { const li = doc.createElement('li'), b = doc.createElement('b'); b.textContent = r.trigger; li.append(b, ' ' + r.response); list.append(li); }
    confirm([p(`새 명령어 ${num(fresh.length)}개`, 'web-import-title'), list,
      ...(kept.length ? [p(`이미 있거나 봇 기능과 이름이 같은 ${num(kept.length)}개는 지금 것을 그대로 둬요. ${kept.slice(0, 5).map((r) => r.trigger).join(' · ')}${kept.length > 5 ? ' …' : ''}`)] : [])], !fresh.length);
  }
  async function vendor() {
    const sections = kind === 'csv' ? ['activity'] : [...body.querySelectorAll('[data-section]')].filter((e) => e.checked).map((e) => e.dataset.section);
    if (!sections.length) throw Error('옮길 항목을 하나 이상 골라 주세요.');
    const data = {...await readFiles(kind, body.querySelector('input[type=file]').files), sections};
    if (new Blob([JSON.stringify(data)]).size > SEND_MAX) throw Error(TOO_BIG);
    const at = '/api/live-records?account=' + await account() + '&action=';
    const r = await api(at + 'vendor', data), t = r.totals || {};
    job = async () => { await api(at + 'import', {ticket: r.ticket}); return `${BOTS[kind]} · 청취자 ${num(t.people)}명`; };
    confirm([p(`${BOTS[kind]}에서 가져올 내용`, 'web-import-title'),
      p(`청취자 ${num(t.people)}명 · 룰렛 기록 ${num(t.users)}명 · 룰렛권 ${num(t.tickets)}장`),
      ...(r.warnings || []).map((w) => p(w, 'mOtherWarn')), p('옮긴 뒤에도 [되돌리기]로 지금 기록으로 돌아갈 수 있어요.', 'web-import-small')]);
  }
  async function run(work, text) {
    busy = true; box.setAttribute('aria-busy', 'true');
    const held = [...box.querySelectorAll('button,input,textarea')].filter((e) => !e.disabled);
    held.forEach((e) => { e.disabled = true; }); say(text);
    let bad = '';
    try { await work(); } catch (e) { bad = e.message || '처리하지 못했어요. 다시 해 주세요.'; }
    busy = false; box.removeAttribute('aria-busy');
    held.forEach((e) => { e.disabled = false; }); // 새로 그린 단추는 그 화면이 정한 대로 둬요
    say(bad, true);
  }
  box.addEventListener('change', (e) => {
    if (e.target.type !== 'file') return;
    const n = [...e.target.files];
    e.target.parentElement.querySelector('small').textContent = n.length ? n.map((f) => f.name).join(', ') : '고른 파일이 없어요';
    say('');
  });
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-o]');
    if (!b || busy) return;
    const [op, k] = b.dataset.o.split(':');
    if (op === 'close') return box.close();
    if (op === 'bot') { if (kind === 'guni') typed = body.querySelector('textarea')?.value ?? typed; kind = k; draw(); return body.querySelector(`[data-o="bot:${k}"]`).focus(); }
    if (op === 'back') return draw();
    if (op === 'check') return void run(kind === 'guni' ? guni : vendor, '가져올 내용을 읽고 있어요.');
    if (op === 'bring' && job) return void run(async () => {
      try { before = await takeBackup(await account()); } catch { throw Error(NOT_KEPT); }
      const text = await job();
      job = null; changed();
      body.replaceChildren(p('옮겨 왔어요.', 'web-import-title'), p(text));
      foot.innerHTML = btn('close', '확인', 'primary') + (before ? btn('undo', '되돌리기') + btn('keep', '옮기기 전 기록 파일로 받기') : '');
    }, '지금 기록을 받아 두고 옮겨 오고 있어요.');
    if (op === 'keep' && before) return saveFile(before);
    if (op === 'undo' && before) {
      body.replaceChildren(p('옮겨 오기 전으로 되돌릴까요?', 'web-import-title'), p('봇 기록과 설정이 모두 옮기기 전으로 돌아가요. 그 뒤에 쌓인 기록은 사라져요.'));
      foot.innerHTML = btn('undoYes', '되돌리기', 'primary') + btn('keep', '옮기기 전 기록 파일로 받기') + btn('close', '그대로 두기');
      return;
    }
    if (op === 'undoYes' && before) return void run(async () => {
      const bad = await putBack(before);
      if (bad) throw Error(bad);
      before = null; changed();
      body.replaceChildren(p('옮겨 오기 전으로 되돌렸어요.', 'web-import-title'));
      foot.innerHTML = btn('reload', '화면 새로 보기', 'primary');
    }, '되돌리고 있어요. 이 화면을 닫지 말아 주세요.');
    if (op === 'reload') return doc.defaultView.location.reload();
  });
  box.addEventListener('cancel', (e) => { if (busy) e.preventDefault(); });
  box.addEventListener('close', () => box.remove());
  draw();
  box.showModal();
  return box;
}

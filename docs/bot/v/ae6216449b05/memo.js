// 방송 중 메모장(2026-12-12 대격변 묶음 6) — memo.html 의 화면. 글·그은 줄·글자 크기는 이 PC 에만(localStorage) 둔다(서버로 보내지 않는다).
//  보기: 줄마다 한 항목 — 누르면 줄긋기(이야기를 마침) · [고치기]로 글 칸 · 글은 적는 대로 저장.
//  송출 창과 같은 주소라 같은 저장소를 쓴다(ui-preferences 백업·이사에 jun-studio-memo 로 같이 들어간다).
export const MEMO_KEY = 'jun-studio-memo';
export const MEMO_MAX = 5000;
const SIZES = [14, 16, 18, 21, 24];
// 저장 모양 {v:1, text, done:[줄 글…], size:0~4}. 그은 줄은 글로 기억한다(줄을 옮겨도 따라가게 — 같은 글 줄은 함께).
export function readMemo(storage) {
  try { const v = JSON.parse(storage?.getItem(MEMO_KEY) || 'null'); if (v && typeof v === 'object') return {...(/^\d{4}-\d{2}-\d{2}$/.test(v.date)?{date:v.date}:{}),text: String(v.text || '').slice(0, MEMO_MAX), done: Array.isArray(v.done) ? v.done.map(String).slice(0, 300) : [], size: Number.isInteger(v.size) && v.size >= 0 && v.size < SIZES.length ? v.size : 1}; } catch {}
  return {text: '', done: [], size: 1};
}
export function writeMemo(storage, memo) {
  const lines = new Set(memoLines(memo.text));
  const clean = {v: 1, text: String(memo.text || '').slice(0, MEMO_MAX), done: [...new Set(memo.done)].filter((d) => lines.has(d)), size: memo.size};
  if(/^\d{4}-\d{2}-\d{2}$/.test(memo.date))clean.date=memo.date;
  try { if (!clean.date && !clean.text && !clean.done.length && clean.size === 1) storage?.removeItem(MEMO_KEY); else storage?.setItem(MEMO_KEY, JSON.stringify(clean)); } catch { return false; }
  return true;
}
export const memoLines = (text) => String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

function start(doc, win) {
  const $ = (id) => doc.getElementById(id), storage = win.localStorage;
  const ui = {list: $('memoList'), empty: $('memoEmpty'), editBox: $('memoEditBox'), text: $('memoText'), edit: $('memoEdit'), reset: $('memoReset'), saved: $('memoSaved'), smaller: $('memoSmaller'), bigger: $('memoBigger')};
  let memo = readMemo(storage), editing = false, timer = 0;
  const save = () => { writeMemo(storage, memo); };
  function paint() {
    doc.documentElement.style.setProperty('--memo-size', SIZES[memo.size] + 'px');
    const lines = memoLines(memo.text), done = new Set(memo.done);
    $('memoDate').value=memo.date||'';
    const complete=lines.filter(l=>done.has(l)).length;
    $('memoProgress').textContent=lines.length?(complete===lines.length?'모두 완료':complete?'진행 중':'준비')+'  '+complete+' / '+lines.length:'준비';
    ui.editBox.hidden = !editing; ui.list.hidden = editing || !lines.length; ui.empty.hidden = editing || lines.length > 0;
    ui.edit.textContent = editing ? '다 고쳤어요' : '고치기';
    ui.reset.hidden = editing || !lines.some((l) => done.has(l));
    if (!editing) ui.list.replaceChildren(...lines.map((line) => {
      const li = doc.createElement('li'), b = doc.createElement('button');
      b.type = 'button'; b.className = 'memo-item'; b.textContent = line; b.setAttribute('aria-pressed', String(done.has(line)));
      b.addEventListener('click', () => { if (done.has(line)) memo.done = memo.done.filter((d) => d !== line); else memo.done = [...memo.done, line]; save(); paint(); });
      li.append(b); return li;
    }));
    ui.smaller.disabled = memo.size <= 0; ui.bigger.disabled = memo.size >= SIZES.length - 1;
  }
  $('memoDate').onchange=e=>{memo.date=e.target.value;save();paint();};
  ui.edit.addEventListener('click', () => { editing = !editing; if (editing) { ui.text.value = memo.text; paint(); ui.text.focus(); } else { memo.text = ui.text.value; save(); paint(); ui.edit.focus(); } });
  ui.text.addEventListener('input', () => { memo.text = ui.text.value.slice(0, MEMO_MAX); win.clearTimeout(timer); timer = win.setTimeout(() => { save(); ui.saved.textContent = '저장했어요'; win.setTimeout(() => { ui.saved.textContent = ''; }, 1500); }, 400); });
  ui.reset.addEventListener('click', () => { memo.done = []; save(); paint(); });
  ui.smaller.addEventListener('click', () => { memo.size = Math.max(0, memo.size - 1); save(); paint(); });
  ui.bigger.addEventListener('click', () => { memo.size = Math.min(SIZES.length - 1, memo.size + 1); save(); paint(); });
  // 다른 창(송출 창 백업 되돌리기 등)이 바꾸면 따라간다 — 적는 중이면 그대로
  win.addEventListener('storage', (e) => { if (e.key === MEMO_KEY && !editing) { memo = readMemo(storage); paint(); } });
  doc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && editing) { e.preventDefault(); ui.edit.click(); } });
  paint();
  return {state: () => ({memo, editing})};
}
if (typeof document !== 'undefined' && document.getElementById('memoList')) window.junMemo = start(document, window);

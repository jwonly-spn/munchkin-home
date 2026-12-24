// [전체] ‘홈’ 묶음의 세 줄(2026-12-23): 되돌리기 · 방송 메모 · 저장한 방송 설정.
//  봇에서는 방송 준비 화면과 방송 중 화면에 있는 것인데, 휴대폰은 그 자리에 우리 홈이 있어서 여기서 열어요. 홈 시안은 그대로예요.
//  되돌리기와 저장한 방송 설정은 봇 부품(munchkin/home/keep.js)의 창 그대로, 메모는 봇 방송 중 화면(home/live.js memo)과 같은 창 · 같은 엔진 길이에요.
export const KEEP_ROWS = [
  {id: 'easeHistory', name: '되돌리기', words: /되돌|이력|복원|취소|변경내역/},
  {id: 'memo', name: '방송 메모', words: /메모|기억|적어/},
  {id: 'pack', name: '저장한 방송 설정', words: /저장|설정|묶음|프리셋|불러/}
];
const tight = (s) => String(s || '').replace(/\s/g, '');
/** 보일 줄: 찾는 말이 있으면 맞는 줄, 없으면 ‘홈’ 묶음을 볼 때 셋 다 */
export function keepRows(group, term) {
  const t = tight(term);
  if (!t) return group === 'studio' ? KEEP_ROWS : [];
  return KEEP_ROWS.filter((r) => r.words.test(t) || tight(r.name).includes(t));
}
/** icon 이 있으면(찾는 말로 나온 줄) 봇의 찾기 줄처럼 그림과 화면 이름을 붙여요 */
export const keepHtml = (rows, icon = '') => rows.map((r) => `<div class="findRow" data-m-keep="${r.id}"><button class="plain">${icon}<span class="grow">${r.name} </span>${icon ? '<small>홈</small>' : ''}</button></div>`).join('');

/** 저장한 방송 설정은 방송 전 화면용이라 방송 번호를 0으로 보내요. 휴대폰은 방송 중에도 열려서 지금 방송 번호로 바꿔 보내요 */
export const roomFetch = (real, room) => (src, init) => real(typeof src === 'string' && src.startsWith('/api/bot/contents?') ? src.replace(/([?&]room=)0(?=&|$)/, '$1' + (room() || 0)) : src, init);

/** 봇의 두 창: 봇 홈의 단추 자리(#pack · #easeHistory)만 빌려 주고 눌러요 */
export function openKeep(id, {doc = document, account, changed, mountKeep}) {
  const root = doc.createElement('div');
  root.innerHTML = '<button id="pack"></button><button id="easeHistory"></button>';
  mountKeep({root, id: account, changed});
  root.querySelector('#' + id).click();
}

/** 방송 메모: 적는 동안 잠깐 모아서 저장하고, 닫으면 남은 글을 바로 저장해요. 저장은 하나씩이라 차례가 안 바뀌어요 */
export async function openMemo({account, api, dialog, notify, wait = 500}) {
  let now;
  try { now = await api('/api/live-bot/memo'); } catch (e) { return notify(e.message); }
  const box = dialog('방송 메모', '<textarea class="mkMemo" rows="9" maxlength="5000" aria-label="방송 메모" placeholder="방송하면서 기억할 것을 적어요"></textarea><small role="status"></small>', 'mkDialog');
  const t = box.querySelector('textarea'), said = box.querySelector('small[role]');
  t.value = now?.text || '';
  let kept = t.value, timer = 0, job = Promise.resolve();
  const save = () => {
    clearTimeout(timer);
    return (job = job.then(async () => {
      const text = t.value;
      if (text === kept) return;
      try { await api('/api/live-bot/memo', {accountId: account, text}); kept = text; if (t.value === text) said.textContent = '저장했어요'; }
      catch (e) { said.textContent = '저장하지 못했어요. 글을 복사해 두세요.'; if (!box.open) notify(e.message); }
    }));
  };
  t.oninput = () => { said.textContent = ''; clearTimeout(timer); timer = setTimeout(save, wait); };
  box.addEventListener('close', save, {once: true});
  return {box, save};
}

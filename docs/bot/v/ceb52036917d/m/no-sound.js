// 휴대폰은 소리를 내지 않아요(기능표: 효과음 · 목소리로 읽기 ‘뺌’). 봇 화면에 남는 소리 자리 두 곳을 감춰요(2026-12-23).
//  ① 자동화 동작 고르기의 ‘효과음’ · ‘목소리로 읽기’ ② 기능 관리의 ‘효과음’ 줄. PC에서 이미 고른 동작은 그대로 보이고 지워지지 않아요.
const SOUND = /^(?:효과음|목소리로 읽기|후원 글 읽기)$/;
// 휴대폰에 없는 말(PC 사양 · 단축키)이 든 짧은 설명 셋
const WORDS = {'PC에 저장': '봇에 저장', '기능 찾기 단축키는 Ctrl K예요.': '하고 싶은 일을 써서 찾아요.', 'PC 사양 · 움직임 · 금지어': '움직임 · 금지어', '매일 이 시각에 (PC 기준)': '매일 이 시각에 (한국 시각)'};
export const phoneWord = (text) => WORDS[String(text).trim()] || '';
export const soundOption = (option) => SOUND.test(option.textContent.trim()) && !option.selected;
// 먼치킨 가게의 효과음 묶음(종류 단추 · 목록 줄 · 올릴 종류 · 올릴 소리)은 휴대폰에 안 보여요(12/12 “효과음 묶음만 빼요”)
export const shopSound = (key, text) => key === 'kind-sounds' || /^item-\d+$/.test(key || '') && / · 효과음$/.test(String(text).trim());
function hideShop(scope) {
  scope.querySelectorAll?.('.pEditor [data-key]').forEach((b) => { if (shopSound(b.dataset.key, b.textContent)) b.hidden = true; });
  scope.querySelectorAll?.('.pEditor select[name=kind] option[value=sounds]').forEach((o) => o.remove());
  scope.querySelectorAll?.('.pEditor input[name^=sounds]').forEach((i) => { const l = i.closest('label'); if (/^sounds\d+$/.test(i.name) && l) l.hidden = true; });
  scope.querySelectorAll?.('.pEditor h3').forEach((h) => { if (h.textContent.trim() === '효과음') h.hidden = true; });
}
export function hideSounds(scope) {
  hideShop(scope);
  scope.querySelectorAll?.('#bot select[aria-label="동작"] option, #bot label select option').forEach((o) => { if (soundOption(o)) o.remove(); });
  // 자동화 만들기의 동작 고르기는 이름표가 없어서 ‘상황판 알림’이 같이 있는 고르기 칸으로 찾아요
  const picks = [...(scope.querySelectorAll?.('select') || []), ...(scope.closest?.('select') ? [scope.closest('select')] : [])];
  picks.filter((s) => [...s.options].some((o) => o.textContent.trim() === '상황판 알림')).forEach((s) => [...s.options].forEach((o) => { if (soundOption(o)) o.remove(); else { const w = phoneWord(o.textContent); if (w) o.textContent = w; } }));
  scope.querySelectorAll?.('label span, label').forEach((e) => { const w = !e.childElementCount && phoneWord(e.textContent); if (w) e.textContent = w; });
  scope.querySelectorAll?.('#bot option, #sSettings small, #sSettings p').forEach((e) => { const w = !e.childElementCount && phoneWord(e.textContent); if (w) e.textContent = w; });
  scope.closest?.('dialog.botBox')?.querySelectorAll('.botStack > button.soft').forEach(hideRow);
  scope.querySelectorAll?.('.botStack > button.soft').forEach((b) => { if (b.closest('dialog.botBox')) hideRow(b); });
}
function hideRow(b) { if (SOUND.test(b.querySelector('.grow')?.firstChild?.textContent?.trim() || '')) b.hidden = true; }
//  ③ 놀이 화면의 접힌 칸 이름에 남은 ‘· 소리’ 글자. 놀이 화면의 소리 칸은 frame.css 가 숨겨요.
const FOLD_SOUND = /\s*·\s*소리(?=\s*(·|$))/;
export const quiet = (text) => String(text).replace(FOLD_SOUND, '');
export function hush(root) {
  for (const s of root.querySelectorAll('summary')) for (const n of s.childNodes)
    if (n.nodeType === 3 && FOLD_SOUND.test(n.data)) n.data = quiet(n.data);
}

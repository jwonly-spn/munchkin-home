// 방송 해시태그(2026-11-14 사용자 "먼치킨 송출에 해시태그 적는기능도 만들어야돼. 해시태그는 원래 스푼에 있는 기능이고 방송전에 설정하면 이런식으로 나와").
// 스푼 방송 만들기와 같은 규칙: 5개까지 · 하나에 15자까지 · 띄어 쓰기 없이 · '#' 없이 보낸다(스푼이 '#'을 붙여 보여 준다).
// 글자·숫자·_·이모지만(스푼 웹 방송 만들기 화면이 받는 글자). 화면(app.js)과 엔진(protocol.mjs)이 같은 규칙을 쓴다.
export const LIVE_TAG_MAX = 5;
export const LIVE_TAG_LENGTH = 15;
const TAG_RE = /^[\p{L}\p{N}\p{M}_\p{Extended_Pictographic}‍️]+$/u;
const glyphs = (s) => [...s].length;

// value: "#소통 #신입" 같은 글, 또는 ["소통","신입"] 목록. 띄어 쓰기·쉼표·'#'로 나눈다. 같은 태그는 한 번만.
export function normalizeLiveTags(value = []) {
  let parts;
  if (Array.isArray(value)) parts = value;
  else if (typeof value === "string") parts = value.split(/[\s,，#＃]+/);
  else if (value == null) parts = [];
  else throw new Error("해시태그를 글자로 입력해 주세요.");
  const out = [], seen = new Set();
  for (const raw of parts) {
    if (typeof raw !== "string") throw new Error("해시태그를 글자로 입력해 주세요.");
    for (const piece of raw.split(/[\s,，#＃]+/)) {
      const tag = piece.normalize("NFC").trim();
      if (!tag) continue;
      if (glyphs(tag) > LIVE_TAG_LENGTH) throw new Error(`해시태그는 하나에 ${LIVE_TAG_LENGTH}자까지예요: #${tag}`);
      if (!TAG_RE.test(tag)) throw new Error(`해시태그에는 글자·숫자·_·이모지만 쓸 수 있어요: #${tag}`);
      const key = tag.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key); out.push(tag);
    }
  }
  if (out.length > LIVE_TAG_MAX) throw new Error(`해시태그는 ${LIVE_TAG_MAX}개까지 넣을 수 있어요.`);
  return out;
}

// 화면에 보여 줄 글: ["소통","신입"] → "#소통 #신입"
export function formatLiveTags(tags = []) {
  return (Array.isArray(tags) ? tags : []).filter((t) => typeof t === "string" && t).map((t) => "#" + t).join(" ");
}

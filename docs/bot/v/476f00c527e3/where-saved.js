// 기록·설정이 어디에 있는지 말하는 글을 한 곳에서(2026-12-12 사용성 점검 28번 — 휴대폰에 "이 PC에만 있어요"가 그대로 나왔음).
// PC(먼치킨 BOT)는 글 그대로. 휴대폰(먼치킨 모바일 — web-shim.js 가 모듈보다 먼저 html[data-web] 를 붙인다)이면 맞는 말로 바꾼다:
//  · 'record' = 봇 기록(청취자·리포트·신청곡·팀 점수 등) — 휴대폰에서는 먼치킨 서버의 일꾼이 그 DJ 의 먼치킨 계정 기록으로 쓴다 → "내 먼치킨 계정에만"
//  · 'device' = 이 화면에만 두는 설정(localStorage — 움직임·소리·채팅 색칠·지정 채팅 등) → "이 기기에만"
// 화면 파일은 PC 글을 그대로 적고 savedText(글, 종류)로 감싼다. 끌기 안내는 dragText(PC 글, 휴대폰 글).

export function onPhone(doc = globalThis.document) {
  try { return doc?.documentElement?.hasAttribute?.('data-web') === true; } catch { return false; }
}

// PC 글은 이어 쓰기가 꺼졌을 때도 켜졌을 때도 사실이어야 한다(2026-12-23): "이 PC에 저장돼요. 먼치킨 모바일을 쓰면 … 이어 줘요." 휴대폰에서는 뒤 문장을 뺀다
const RECORD = [
  [/(?:\n|<br>| )?(?:이어 가기를 켜고 )?먼치킨 모바일을 쓰면 [^\n<]*?줘요\./g, ''],
  [/이 PC ?에 저장/g, '내 먼치킨 계정에 저장'],
  [/DJ의 PC에만/g, '내 먼치킨 계정에만'],
  [/이 PC ?에만/g, '내 먼치킨 계정에만'],
  [/이 PC ?의 /g, '내 먼치킨 계정의 '],
  [/이 PC ?밖/g, '먼치킨 서버 밖'],
  [/서버로 보내지 않아요/g, '다른 곳으로 보내지 않아요'],
];
const DEVICE = [
  [/봇 프로그램과 따로 이 PC ?에/g, '이 기기에'],
  [/이 PC ?의 먼치킨 창·따로 띄운 창·미니 바에 함께 써요/g, '이 기기의 먼치킨 화면에 써요'],
  [/이 PC ?에만/g, '이 기기에만'],
  [/이 PC ?에/g, '이 기기에'],
  [/이 PC ?의 /g, '이 기기의 '],
];

// kind: 'record'(봇 기록) · 'device'(이 화면 설정)
export function savedText(text, kind = 'record', phone = onPhone()) {
  let s = String(text ?? '');
  if (!phone) return s;
  for (const [from, to] of kind === 'device' ? DEVICE : RECORD) s = s.replace(from, to);
  return s;
}

// 끌기 안내: 휴대폰은 손가락으로 끌기 어렵다 — "눌러서 고르기" 글만
export function dragText(pcText, phoneText, phone = onPhone()) {
  return phone ? String(phoneText ?? '') : String(pcText ?? '');
}

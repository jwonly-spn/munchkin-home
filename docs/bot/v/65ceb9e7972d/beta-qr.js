// 먼치킨.com/beta 로 가는 QR(2026-11-26 베타 신청 쉽게 — 안 A, 작업 폴더 기획\베타테스터-20261125\쉽게\약속-v2.md).
//  봇·송출 베타 모집 큰 창(beta-poster.js)이 "휴대폰으로 신청해요" 칸에 보여 준다.
//  칸 표는 본체 app/desktop/qr-code.cjs 의 encodeQR(BETA_QR_URL) 로 미리 만들어 둔 것 — 화면은 바깥 서비스·인터넷 없이 이 표로 SVG 를 그린다.
//  주소를 바꾸면 칸 표도 다시 만든다: node -e "console.log(require('./app/desktop/qr-code.cjs').encodeQR('<주소>').rows)"
//  시험 tests/split/beta-poster.test.mjs 가 주소(= 먼치킨.com/beta)와 칸 표가 encodeQR 와 칸 하나까지 같은지 본다.
//  주소는 열지 않는다(여는 것은 [이 PC에서 신청] — 본체 account web go 'beta'). QR Code 는 (주)덴소웨이브의 등록 상표다.
export const BETA_QR_URL = 'https://xn--s22bu18a0ub.com/beta';
// 버전 3 · 오류 정정 M · 무늬 0 · 29×29 칸(1 = 검은 칸)
export const BETA_QR = Object.freeze({size: 29, rows: Object.freeze([
  '11111110011011001011001111111',
  '10000010100100111001101000001',
  '10111010001101101010001011101',
  '10111010001111110001101011101',
  '10111010110000100111001011101',
  '10000010000101000011001000001',
  '11111110101010101010101111111',
  '00000000001101101101000000000',
  '10101010010110110100000010010',
  '11110000010110110100001001001',
  '01110111110101000110001110111',
  '00100001011110010111001010010',
  '00100111000010001100101001011',
  '10011001101101011000101101001',
  '10010011001010111100101111011',
  '00001001101001101111011011010',
  '11100111010110111101001001011',
  '00000100111010110000001101101',
  '10001011001001000000001000011',
  '01110101001000010111011011010',
  '10100110110010001110111110000',
  '00000000111001001000100010111',
  '11111110010000101101101011011',
  '10000010001101111111100011010',
  '10111010101000100100111110001',
  '10111010010000101100000110111',
  '10111010111101000111100111001',
  '10000010000111011100110100010',
  '11111110100111001101100001011'
])});

const SVG_NS = 'http://www.w3.org/2000/svg';
const gridOk = (qr) => Boolean(qr) && Number.isInteger(qr.size) && Array.isArray(qr.rows) && qr.rows.length === qr.size
  && qr.rows.every((r) => typeof r === 'string' && r.length === qr.size && /^[01]+$/.test(r));
// 칸 표 → <svg>(둘레 4칸 흰 여백 — 규격의 조용한 칸, phone-remote-ui.js qrSvg 와 같은 그림). 속성만 쓴다(HTML 글을 넣지 않는다).
//  칸 표가 0·1 이 아니거나 문서가 SVG 를 못 만들면 null.
export function qrSvgElement(doc, qr = BETA_QR, label = 'QR 코드') {
  if (typeof doc?.createElementNS !== 'function' || !gridOk(qr)) return null;
  const n = qr.size + 8;
  let d = '';
  qr.rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      if (row[x] !== '1') { x++; continue; }
      let w = 1; while (row[x + w] === '1') w++;
      d += `M${x + 4} ${y + 4}h${w}v1h-${w}z`; x += w;
    }
  });
  const svg = doc.createElementNS(SVG_NS, 'svg');
  for (const [k, v] of [['viewBox', `0 0 ${n} ${n}`],['shape-rendering', 'crispEdges'], ['role', 'img'], ['aria-label', label], ['focusable', 'false']]) svg.setAttribute(k, v);
  const bg = doc.createElementNS(SVG_NS, 'rect');
  bg.setAttribute('width', String(n)); bg.setAttribute('height', String(n)); bg.setAttribute('fill', '#fff');
  const dots = doc.createElementNS(SVG_NS, 'path');
  dots.setAttribute('d', d); dots.setAttribute('fill', '#000');
  svg.append(bg, dots);
  return svg;
}

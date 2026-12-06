// 키우기 화면의 시즌 2 안내 칸(2026-11-15 사용자 "시즌2 홍보 포스터 말고도, 디제이들이 먼치킨 내에서 키우기를 눌렀을 때 시즌2의 정보를 어느정도 볼 수 있게").
//  시즌 사이(엔진 state.paused — 시즌 1 은 11/15 0시에 끝났다)에 키우기 화면 맨 위 "다음 시즌을 준비하고 있어요" 한 줄 자리를 이 칸으로 바꾼다.
//  글은 키우기.com 예고 사이트(팬페이지 docs/views/teaser.js)와 같은 말(영지전·보스전·몬스터·속성·일정·1등 보상·냥 초기화). 예시 이름 없음.
//  시즌 2 가 시작됐는데(12/1 0시) 이 먼치킨이 아직 시즌 2 를 모르면(업데이트 전) "업데이트하면 바로" 한 줄. 시즌 2 끝(12/31) 뒤에는 그리지 않는다(null).
//  다른 파일은 시즌 2 날짜·보상 글(s2-poster.js)만 불러온다. 글은 모두 이 파일에 적힌 것뿐이라 그대로 HTML 로 넣는다(받은 값 없음).
import {S2_START, S2_END, PRIZE_LINE, whenLine} from './s2-poster.js';

export const S2_FEATURES = Object.freeze([
  ['⚔️', '영지전', 'DJ와 DJ가 냥을 걸고 정면으로 붙어요. 이긴 쪽이 진 DJ 땅을 떼어 가요. 판마다 가위바위보·하나빼기, 가끔은 몬스터 대전. 판돈이 클수록 더 많은 땅이 걸려요.'],
  ['👹', '보스전', '방송을 켜고 30분 뒤부터 30분마다 보스가 나타나요. 청취자들의 몬스터가 함께 싸우고, 쓰러뜨리면 DJ 땅이 넓어져요. 사람이 적으면 버프를 받아요. 보스 체력이 절반 아래로 떨어지면 모두를 때리는 광역기를 써요.'],
  ['🐾', '몬스터 키우기', '청취자가 !산책 을 치면 야생 몬스터를 만나 데려가요. 경험치를 모으면 모습이 세 번 바뀌어요. 냥으로도 경험치를 살 수 있어요.'],
  ['🔥', '여섯 속성', '불·물·풀·땅·바람·전기가 서로 물고 물려요. 상대 약점을 찌르면 피해가 1.5배예요. 보스전도 영지전도 속성을 알면 이겨요.']
]);
export const S2_TIMELINE = Object.freeze([
  ['12.01 00:00', '시즌 2 시작 · 모든 DJ가 기지 1%에서'],
  ['12월 한 달', '보스전·영지전으로 땅 넓히기'],
  ['12.31 23:59', '시즌 끝 · 땅 1등 DJ 보상']
]);
// 꼭 알아 두세요(2026-11-21 검수 S4 글-보고 M6 — 지금에 맞게): 시즌 사이에도 끝난 시즌 1 냥을 냥스피·방 대항전에 쓸 수 있는 것은 그대로 맞다(kiugi.mjs nyangWallet walletSeason).
//  시즌 2 는 이미 이 먼치킨에 들어 있다(예전 "업데이트로 들어와요"는 지난 이야기).
//  2026-11-28 사용자 "시즌2부터는 냥스피도 빠지고 사탕 젤리 대결도 효과음 상점도 뽑기판에서도 안 써": 시즌 2 부터 냥 쓰는 곳 한 줄(features/kiugi.mjs · rules.mjs nyangKiugiOnly)
export const S2_NOTE = '시즌 1 냥은 12월 1일 0시에 모두 0이 돼요. 그 전까지는 냥스피·방 대항전에 그대로 쓸 수 있어요. 키우기.com 아이디는 그대로 이어져요. 시즌 2는 이 먼치킨에 이미 들어 있어서 12월 1일 0시에 저절로 시작해요. 시즌 2부터 냥은 키우기(몬스터 훈련·영지전)에만 써요 — 사탕·젤리 대결은 없어지고, 냥스피는 쉬고(기록은 모두 초기화), 효과음 상점·뽑기판은 포인트·스푼으로만 받아요.';
export const S2_LATE = '시즌 2가 시작됐어요! 이 먼치킨은 아직 예전 판이에요. 먼치킨을 껐다 켜면 새 판으로 바뀌고 바로 시즌 2를 할 수 있어요.';
export const S2_SITE_LABEL = '키우기.com 에서 자세히 보기';

// now 에 그릴 칸(HTML) — 시즌 2 가 끝났으면 null. site: 키우기.com 단추를 그릴까(본체 다리가 있을 때만)
// 2026-11-17 UI 검토 B12(키우기를 열면 이 안내가 화면 1.3장을 차지해 캐릭터·청취자·상점 탭이 959px 아래에 있었다):
//  한 줄 띠(제목 · 시작 날짜 · D-n · [자세히 보기])로 접어 두고, 누르면 지금 내용이 펼쳐진다. 시즌 2 가 시작됐는데 이 먼치킨이 예전 판이면 펼친 채로(껐다 켜라는 안내가 중요해서).
export function s2InfoHtml({now = Date.now(), site = false} = {}) {
  if (!(now <= S2_END)) return null;
  const when = whenLine(now), started = now >= S2_START;
  const line = started ? '시즌 2가 시작됐어요 · 먼치킨을 껐다 켜면 바로 해요' : `${when.strong} · ${when.tag}`;
  return `<details class="s2i-fold"${started ? ' open' : ''}><summary class="s2i-line"><span class="s2i-line-t"><b>키우기 시즌 2</b> 몬스터 영토전</span><span class="s2i-line-when">${line}</span><span class="s2i-line-more" aria-hidden="true"><span class="s2i-line-open">자세히 보기</span><span class="s2i-line-close">접기</span></span></summary>`
    + `<section class="s2i" aria-labelledby="s2i-title" data-started="${started ? 'yes' : 'no'}">`
    + '<div class="s2i-art" aria-hidden="true"><span class="s2i-flag a">🏰</span><span class="s2i-flag b">🏰</span><span class="s2i-flag c">🏰</span></div>'
    + '<div class="s2i-body">'
    + '<p class="s2i-eyebrow">KIUGI · SEASON 2</p>'
    + '<h2 id="s2i-title"><span>키우기 시즌 2</span><strong>몬스터 영토전</strong></h2>'
    + `<p class="s2i-when"><b>${when.strong}</b><span>${when.tag}</span></p>`
    + (started ? `<p class="s2i-late">${S2_LATE}</p>` : '')
    + `<p class="s2i-prize">🏆 땅 1등 DJ 보상 · ${PRIZE_LINE.replace('상금 ', '')}</p>`
    + '<p class="s2i-lead">몬스터를 만나고, 보스를 쓰러뜨리고, 우리 DJ의 이름으로 대륙을 칠해요. 12월 한 달 동안 가장 넓은 땅을 가진 DJ가 1등이에요.</p>'
    + `<div class="s2i-grid">${S2_FEATURES.map(([icon, name, text]) => `<article><h3><span aria-hidden="true">${icon}</span> ${name}</h3><p>${text}</p></article>`).join('')}</div>`
    + `<ol class="s2i-time" aria-label="시즌 2 일정">${S2_TIMELINE.map(([at, text]) => `<li><b>${at}</b><span>${text}</span></li>`).join('')}</ol>`
    + `<div class="s2i-note"><strong>꼭 알아 두세요</strong><p>${S2_NOTE}</p></div>`
    + (site ? `<div class="s2i-acts"><button type="button" class="s2i-go" data-act="s2-site">${S2_SITE_LABEL}</button></div>` : '')
    + '</div></section></details>';
}

let css = false;
export function injectS2InfoCss(doc = globalThis.document) {
  if (css && doc.getElementById('s2i-css')) return; css = true;
  const s = doc.createElement('style'); s.id = 's2i-css';
  s.textContent = `
.s2i-fold{margin:0 0 16px}
/* 선택자에 details.s2i-fold 를 붙인다 — 방송 관리 창의 접는 칸 공통 규칙(control-desk.css body.desk-manager details>summary)이 여백·글자색을 덮지 않게 */
details.s2i-fold>summary.s2i-line{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;min-height:44px;padding:8px 16px;border-radius:14px;background:#07080f;color:#efe5cd;border:1px solid rgba(255,214,140,.4);cursor:pointer;list-style:none;font-size:14px}
details.s2i-fold>summary.s2i-line::-webkit-details-marker{display:none}
details.s2i-fold>summary.s2i-line:focus-visible{outline:2px solid #ffe2a3;outline-offset:2px}
.s2i-line-t{font-weight:700;color:#e7dcc2}.s2i-line-t b{color:#ffe2a3;font-weight:900;margin-right:4px}
.s2i-line-when{padding:2px 10px;border-radius:8px;border:1px solid rgba(255,214,140,.45);color:#ffe2a3;font-size:13px;font-weight:800}
.s2i-line-more{margin-left:auto;font-weight:800;color:#ffe2a3;text-decoration:underline;text-underline-offset:3px}
.s2i-fold:not([open]) .s2i-line-close,.s2i-fold[open] .s2i-line-open{display:none}
details.s2i-fold[open]>summary.s2i-line{border-radius:14px 14px 0 0;border-bottom-color:transparent}
.s2i-fold[open]>.s2i{margin:0;border-radius:0 0 20px 20px;border-top:0}`
    + `
.s2i{position:relative;margin:0 0 16px;border-radius:20px;overflow:hidden;color:#ece6d6;background:#07080f;border:1px solid rgba(255,214,140,.4);box-shadow:none}
.s2i-art{position:relative;height:clamp(120px,22vh,190px);background:#c9e3f2 url('/bot/kiugi/s2/continent.webp') center 40%/cover no-repeat}
.s2i-art::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(7,8,15,0) 25%,rgba(7,8,15,.7) 75%,#07080f)}
.s2i-flag{position:absolute;z-index:1;display:grid;place-items:center;width:28px;height:28px;border-radius:50%;font-size:14px;box-shadow:0 0 0 3px rgba(255,255,255,.75)}
.s2i-flag.a{left:20%;top:30%;background:#e34948}.s2i-flag.b{left:52%;top:22%;background:#1f8a2e}.s2i-flag.c{left:74%;top:48%;background:#eda100}
.s2i-body{position:relative;margin-top:-56px;padding:0 clamp(16px,3vw,30px) 22px;display:grid;justify-items:center;text-align:center}
.s2i-eyebrow{margin:0;font-size:12px;font-weight:800;letter-spacing:.32em;color:#f2c46a}
.s2i h2{margin:10px 0 0;display:grid;gap:2px}
.s2i h2 span{font-size:clamp(16px,2.2vw,20px);font-weight:800;color:#e7dcc2}
.s2i h2 strong{font-size:clamp(38px,6vw,60px);line-height:1;font-weight:900;letter-spacing:-.06em;background:linear-gradient(180deg,#fff6dd,#ffd98a 40%,#e09a35 75%,#8a4d14);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;padding:0 .05em .05em}
.s2i-when{margin:10px 0 0;display:flex;align-items:center;gap:8px;font-size:15px;color:#efe5cd}
.s2i-when b{font-weight:900}.s2i-when span{padding:3px 9px;border-radius:8px;border:1px solid rgba(255,214,140,.45);color:#ffe2a3;font-size:13px;font-weight:900}
.s2i-late{margin:12px 0 0;padding:10px 14px;border-radius:12px;background:#e5484d;color:#fff;font-size:14px;font-weight:800;line-height:1.5}
.s2i-prize{margin:12px 0 0;padding:8px 16px;border-radius:999px;font-size:15px;font-weight:900;color:#1b1206;background:linear-gradient(180deg,#ffe7ad,#f2c46a 55%,#d69a3c)}
.s2i-lead{margin:12px 0 0;max-width:620px;font-size:15px;line-height:1.6;color:#e7dcc2}
.s2i-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;width:100%;margin-top:16px;text-align:left}
.s2i-grid article{padding:14px 16px;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09)}
.s2i-grid h3{margin:0;font-size:16px;font-weight:900;color:#fff}
.s2i-grid p{margin:6px 0 0;font-size:14px;line-height:1.6;color:#d8cfb9}
.s2i-time{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;width:100%;margin:14px 0 0;padding:0;list-style:none;text-align:left}
.s2i-time li{display:grid;gap:2px;padding:10px 14px;border-radius:12px;border:1px solid rgba(255,214,140,.25);background:rgba(255,214,140,.06)}
.s2i-time b{font-size:14px;font-weight:900;color:#ffe2a3}.s2i-time span{font-size:13.5px;color:#e7dcc2}
.s2i-note{width:100%;margin-top:14px;padding:12px 16px;border-radius:12px;background:rgba(229,72,77,.14);border:1px solid rgba(229,72,77,.45);text-align:left}
.s2i-note strong{font-size:14px;font-weight:900;color:#ffb4b6}.s2i-note p{margin:4px 0 0;font-size:14px;line-height:1.6;color:#f3e6e6}
.s2i-acts{margin-top:16px}
.s2i-go{min-height:46px;padding:0 24px;border:0;border-radius:12px;font:inherit;font-size:15px;font-weight:900;color:#1b1206;background:linear-gradient(180deg,#ffe7ad,#f2c46a 55%,#d69a3c);cursor:pointer}
.s2i-go:focus-visible{outline:2px solid #ffe2a3;outline-offset:3px}`;
  doc.head.append(s);
}

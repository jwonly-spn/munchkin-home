// 추억앨범 화면(방송 관리 창 'album', 2026-11-05 사용자 "먼치킨 계정 = 추억앨범 계정 · 프로그램에서도 추억앨범을 신청할 수 있게").
// 봇 프로그램에서만 보인다(통합판·심사용은 manager.js hiddenPages 가 메뉴를 지운다). 엔진 기능 화면이 아니다:
//  계정·이용권은 본체 다리(window.studioWindow.account — desktop/account.cjs: status · billing · web · login · logout · password · open · link)에,
//  "최초 박제판 저절로 올리기"는 엔진(GET f/firstboard/state 의 album · POST f/firstboard/album-recheck)에 묻는다.
// 보이는 모양(albumKind): nobridge(다리 없음 — 브라우저 미리 보기·통합판) · error(계정 확인 실패) · guest(로그인 안 함 — "나중에 하기")
//  · apply(로그인함·앨범 없음) · pending(확인 기다리는 신청) · owner(앨범 있음).
// 신청·연장·내 정보 고치기는 모두 브라우저의 먼치킨.com/album 에서 한다(account('web',{go})). 이 화면은 안내와 지금 상태만 보여 준다.
// ⋯ 메뉴의 "내 계정" 창(installAccountMenu · openAccountDialog)도 여기 있다. 이 창이 봇의 이용권 화면이다(이용 기간 줄) —
//  2026-11-23 부터 1월 1일 전(배포용 봇)이면 맨 위에 유료화 안내 + [이용권 신청](pass-ui.js passTopNotice — 본체에 account('pass') 로 묻는다).
// 안내 그림(app/public/album/*.jpg)은 지어낸 앨범("별빛 추억앨범" · 별빛.먼치킨.com)으로 만들었다 — 실제 DJ 이름을 쓰지 않는다.
// 베타테스터 칸(2026-11-27 사용자 "그냥 여기에 베타 신청하기를 넣어놔" · "사이트에도 봇에도 그 어디에도 신청하는 방법이 없잖아"):
//  본체에 모집 상태를 묻고(account 'beta' — 켤 때 큰 창과 같은 bakje-beta status, 배포용 봇만) 앨범이 없는 DJ 에게 화면 맨 위에 늘 보여 준다.
//  모집 중 = [베타 신청하기](먼치킨.com 베타 화면 — account web go 'beta') + 휴대폰 QR(먼치킨.com/beta) · 신청함 = [내 신청 보기] · 뽑힘+주소 아직 = [주소 정하기].
//  2026-11-27 밤 사용자 "베타테스터 다 모을 때까지만 신청하기 옆에 베타테스터 신청하기 버튼" · "봇도 쓰고 있다는 거니까 뽑기판이랑 연동되는 것까지 사진과 함께 메리트":
//   모집 중(betaState 'recruit')일 때만 큰 칸의 [신청하기] 옆에 [베타테스터 신청하기] · "먼치킨을 쓰고 있다면 더 좋아요" 칸 = 뽑기판(album/pick.jpg)·최초 박제판(album/auto.jpg) 그림 둘(큰 칸 바로 아래).
import {punyLabel} from './kiugi-ui.js';
import {BETA_QR} from './beta-qr.js';
import {wireCalm} from './calm-ui.js';
import {passTopNotice,passTempLine,passDay,PASS_TEXT,PASS_APPLY} from './pass-ui.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DAY=86400000;
export const BRIDGE_MISSING='추억앨범 칸은 먼치킨(봇 프로그램)에서만 쓸 수 있어요.';
export const WAIT_NOTE='운영자가 입금을 확인하면 앨범과 주소가 바로 만들어져요(최대 24시간).';
// 2026-12-08 요금제 이름(사용자 "그대로"): 요금 코드는 그대로, 보이는 이름만 — PLUS = 봇만·추억앨범만 · PRO = 봇 + 추억앨범 + 휴대폰 먼치킨(서버 bakje-billing PLANS·먼치킨.com album.js 와 같은 글)
export const PLAN_NAME=Object.freeze({munchkin:'먼치킨 PLUS',album:'추억앨범',bundle:'먼치킨 PRO','add-album':'PRO로 올리기 (추억앨범 더하기)','add-munchkin':'PRO로 올리기 (먼치킨 BOT 더하기)'});
const ALBUM_PLANS=new Set(['album','bundle','add-album']);
// 앨범이 생겼는데 이 먼치킨이 아직 이어지지 않았을 때 저절로 잇기(본체 device-link → 엔진 album-recheck)는 이만큼에 한 번만(창을 오가도 서버를 아끼게)
export const LINK_AUTO_MS=10*60000;
// 창으로 돌아왔을 때 다시 묻는 가장 짧은 간격 · 확인 기다리는 신청이 있으면 1분마다 한 번
const FOCUS_GAP_MS=4000,PENDING_POLL_MS=60000;
// 베타 모집 상태는 이만큼에 한 번만 다시 묻는다(창을 오갈 때마다 서버에 묻지 않게). [베타 신청하기]를 누른 뒤 돌아오면 바로 다시 묻는다.
export const BETA_GAP_MS=60000;
// 베타 무료 끝 날(beta-poster.js BETA_END 와 같은 날) — 이 뒤로는 칸을 보이지 않는다
export const BETA_FREE_END=Date.parse('2026-12-31T23:59:59+09:00');

const won=n=>Number(n||0).toLocaleString('ko-KR')+'원';
// 이용권·앨범 끝날 글(2026-12-06 — 1월 1일 미리 해 보기 ③ 6번): 서버의 끝은 "그 순간부터 못 씀"이라 마지막으로 쓸 수 있는 날(끝 − 1ms, 한국 날짜)로 —
//  봇·송출의 이용권 날짜 글 하나(pass-ui.js passDay)를 함께 쓴다. 1개월(1/1 0시 ~ 1/31 0시)이면 '2027. 1. 30.'
export const dayText=ms=>passDay(ms,{dots:true});
// 주소를 글자로(xn--bm3b42a.xn--s22bu18a0ub.com → 별빛.먼치킨.com). 링크는 퓨니코드 그대로 쓴다.
export const hostText=host=>String(host||'').split('.').map(punyLabel).join('.');
export const siteHost=site=>{try{return new URL(String(site)).hostname;}catch{return'';}};
export const planPeriod=o=>o?.months?(o.months===12?'1년':o.months+'개월'):o?.until_to?`${dayText(o.until_to)}까지`:'';
// 본체 다리에서 온 오류 글: IPC 머리글("Error invoking remote method …")을 떼고 사람에게 보일 글만
export const cleanError=e=>String(e?.message??e??'').replace(/^Error invoking remote method '[^']*':\s*/,'').replace(/^(?:Error:\s*)+/,'').trim()||'잠시 뒤 다시 해 주세요.';
const accountBridge=()=>typeof window!=='undefined'&&typeof window.studioWindow?.account==='function'?window.studioWindow.account:null;
// account(action,payload) 를 감싼다: {ok:false,error} 답·던진 오류 모두 Error(사람 글)로. 다리가 없으면 null.
export function bridgeCall(fn){
 if(typeof fn!=='function')return null;
 return async(action,payload)=>{
  let r;try{r=await fn(action,payload);}catch(e){throw Error(cleanError(e));}
  if(r&&typeof r==='object'&&r.ok===false)throw Error(cleanError(r.error||'요청을 처리하지 못했어요.'));
  return r;
 };
}

// ── 지금 상태(문서 없이 — tests/split/album-ui.test.mjs) ──
export const ownedAlbums=billing=>(Array.isArray(billing?.albums)?billing.albums:[]).filter(a=>a&&typeof a.id==='string'&&a.id);
// 확인 기다리는 추억앨범 신청(새 앨범·연장·추억앨범 추가)
export const pendingAlbumOrders=billing=>(Array.isArray(billing?.orders)?billing.orders:[]).filter(o=>o&&o.state==='pending'&&(ALBUM_PLANS.has(o.plan)||Boolean(o.newAlbum)));
// 베타(2026-11-05 사용자 "추억앨범은 아직 다른 디제이들은 이용할 수 없어 — 베타테스트 중이라 추후 공개 예정 · 미리보기 버튼 → 한이준.com"):
//  서버(bakje-billing info albumOpen)가 새 앨범 신청을 받을 때만 'apply'. 아니면 'beta'(안내 + 미리 보기). 시범 앨범이 있는 DJ 는 그대로 'owner'.
//  2026-11-23(변경-1123 Ruling 1 "모두에게 연다"): 서버 규칙과 같게 albumOpen === false(운영자가 끔)일 때만 'beta', 그 밖(값 없음 포함)은 'apply'.
export const PREVIEW_URL='https://xn--hu5bi2af5y.com/';
//  2026-12-06(1.0.0 준비 — 추억앨범은 11/23 부터 모두에게 열려 "베타 테스트 중·추후 공개"는 틀린 말): 로그인 전엔 "로그인하면 바로 신청" ·
//   운영자가 새 신청을 끈 때('beta' — albumOpen false)만 "지금은 새 신청을 받지 않아요".
export const CLOSED_TEXT='지금은 새 신청을 받지 않아요.';
export function albumKind({bridge,status,statusError='',billing}={}){
 if(!bridge)return'nobridge';
 if(!status)return statusError?'error':'guest';
 if(!status.loggedIn)return'guest';
 if(ownedAlbums(billing).length)return'owner';
 if(pendingAlbumOrders(billing).length)return'pending';
 return billing?.albumOpen===false?'beta':'apply';
}
// 남은 기간: 시범(끝나는 날 없음) · D-n · 끝남(보기만) · 보기만(운영자가 막음)
export function albumPeriod(a,now=Date.now()){
 if(a?.state&&a.state!=='active')return{key:'readonly',text:'지금은 보기만 돼요',bad:true,hint:'글쓰기·저절로 올리기가 멈춰 있어요. 운영자에게 문의해 주세요.'};
 const until=Number(a?.paidUntil)||0;
 if(!until)return{key:'trial',text:'시범 이용 중',bad:false,hint:'시범 기간에는 끝나는 날이 없어요.'};
 if(until<=now)return{key:'over',text:'기간이 끝났어요',bad:true,hint:'지금은 보기만 돼요. 연장하면 바로 다시 써요.'};
 const days=Math.ceil((until-now)/DAY);
 return{key:'left',text:'D-'+days,bad:false,soon:days<=7,hint:dayText(until)+'까지 · '+days+'일 남았어요'};
}
// 신청을 마친 정도(만드는 방법 ①②③ 에 ✓): 로그인 1 · 신청 2 · 앨범 3
export const stepsDone=kind=>({apply:1,pending:2,owner:3})[kind]||0;
// 저절로 올리기 한 줄(엔진 firstboard 의 album 값). fb = {state:'ok'|'none'|'checking'|'error', album}
export function linkLine(fb){
 const a=fb?.album;
 if(fb?.state==='ok'&&a)return a.on?{key:'on',pill:'켜짐',text:`최초 박제판에 이름이 적히면 "${a.name||'추억앨범'}" 박제판 탭에 저절로 올라가요.`}
  :{key:'off',pill:'꺼짐',text:'지금은 올리지 않아요. 최초 박제판 › 설정에서 켤 수 있어요.'};
 if(fb?.state==='checking')return{key:'checking',pill:'확인 중',text:'이 먼치킨을 앨범에 잇고 있어요…'};
 if(fb?.state==='error')return{key:'error',pill:'확인 못 함',text:'지금은 확인하지 못했어요. 잠시 뒤 다시 확인해 주세요.'};
 return{key:'none',pill:'아직 안 이어짐',text:'이 먼치킨이 아직 앨범에 이어지지 않았어요. 잠시 뒤 다시 확인해 주세요.',hint:'계속 안 되면 먼치킨 챗봇에 알려 주세요(앨범이 둘 이상이면 운영자가 이어 드려요).'};
}

// 베타 칸 모양(서버 bakje-beta status 답 그대로 — 본체 account 'beta'). 앨범이 있는 DJ·끝난 뒤·모르는 답은 null(칸 없음).
//  recruit = 모집 중·남은 자리 있음·아직 신청 안 함 · wait = 신청하고 기다림 · address = 뽑혔는데 주소를 아직 안 정함
export function betaState(beta,kind,now=Date.now()){
 if(beta?.ok!==true||!(now<=BETA_FREE_END)||!['guest','apply','beta','pending'].includes(kind))return null;
 const mine=beta.mine&&typeof beta.mine==='object'?beta.mine:null;
 if(mine?.hasAlbum===true)return null;
 if(mine?.state==='picked')return mine.needAddress===true?'address':null;
 if(mine?.state==='wait')return'wait';
 if(beta.open!==true||!(Number(beta.left)>0))return null;
 return mine&&mine.state!=='none'?null:'recruit';
}

// ── 화면 글 ──
const STYLE_ID='album-ui-style';
const CSS=`
.alb{display:grid;gap:18px;max-width:1160px}
.alb>*{margin:0}
.alb h2{margin:0;font-size:19px;letter-spacing:-.4px}
.alb p{margin:0}
.alb .alb-eyebrow{font-size:12px;font-weight:750;color:var(--accent);letter-spacing:0;margin:0 0 6px}
.alb .alb-sub{font-size:13px;color:var(--muted);line-height:1.6}
.alb-card,.alb-hero,.alb-sec{background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:22px}
.alb-hero{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:22px;align-items:center;overflow:hidden;padding:26px 26px 26px 30px;background:linear-gradient(135deg,color-mix(in srgb,var(--accent) 7%,var(--surface)),var(--surface) 60%)}
.alb-hero h2{font-size:30px;line-height:1.25;letter-spacing:-1px;margin:0 0 14px}
.alb-lines{list-style:none;margin:0 0 20px;padding:0;display:grid;gap:7px}
.alb-lines li{position:relative;padding-left:18px;font-size:15px;line-height:1.55;color:var(--ink)}
.alb-lines li::before{content:'';position:absolute;left:3px;top:.62em;width:7px;height:7px;border-radius:50%;background:var(--accent);opacity:.75}
.alb-cta-row{display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px}
.alb button.alb-cta{min-height:48px!important;padding:0 26px;font-size:16px!important;font-weight:750;border-radius:12px!important}
.alb-cta-note{font-size:13px;color:var(--muted);line-height:1.55}
.alb .alb-link-btn{display:inline;min-height:0;padding:0;border:0;background:none;color:var(--accent);font:inherit;font-weight:700;text-decoration:underline;text-underline-offset:2px;cursor:pointer}
.alb-hero-art{margin:0;display:flex;justify-content:center}
.alb-hero-art img,.alb-perks-art img{display:block;width:100%;height:auto;border-radius:14px}
.alb-hero-art img{max-width:440px}
.alb-steps{list-style:none;margin:14px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.alb-steps li{display:flex;gap:12px;align-items:flex-start;padding:16px;border:1px solid var(--line);border-radius:14px;background:var(--canvas,var(--soft))}
.alb-steps li[data-now=true]{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent) inset}
.alb-steps b{display:block;font-size:15px;margin:2px 0 5px}
.alb-steps p{font-size:13px;line-height:1.6;color:var(--muted)}
.alb-step-n{flex:none;display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--soft);color:var(--muted);font-weight:800;font-size:13px}
.alb-steps li[data-now=true] .alb-step-n{background:var(--accent);color:var(--design-on-accent,#fff)}
.alb-steps li[data-done=true] .alb-step-n{background:color-mix(in srgb,var(--bot-good,#1f8a52) 18%,var(--surface));color:var(--bot-good,#1f8a52)}
.alb-perks{display:block}
.alb-perks-sub{margin-top:4px!important;font-size:14px;line-height:1.6;color:var(--muted)}
.alb-perk-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin-top:16px}
.alb-perk-card{margin:0;display:grid;grid-template-rows:auto 1fr;border:1px solid var(--line);border-radius:16px;overflow:hidden;background:var(--surface)}
.alb-perk-card img{display:block;width:100%;height:auto;aspect-ratio:8/5;object-fit:cover}
.alb-perk-card figcaption{display:grid;align-content:start;gap:4px;padding:13px 16px 16px}
.alb-perk-card b{font-size:15.5px;line-height:1.4;letter-spacing:-.2px}
.alb-perk-card span{font-size:13px;line-height:1.6;color:var(--muted)}
.alb-perk-card small{margin-top:2px;font-size:12px;line-height:1.5;color:var(--muted);opacity:.85}
.alb-perks .alb-perk-list{grid-template-columns:repeat(2,minmax(0,1fr));margin-top:16px}
.alb button.alb-cta-beta{background:linear-gradient(120deg,#ff5d7e,#e0446a)!important;border-color:transparent!important;color:#fff!important}
.alb button.alb-cta-beta small{margin-left:6px;padding:2px 8px;border-radius:999px;background:rgba(255,255,255,.22);font-size:12px;font-weight:800}
.alb-cta-row.has-beta .alb-cta-note{flex-basis:100%}
.alb-perk-list{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:12px}
.alb-perk-list li{display:grid;grid-template-columns:34px minmax(0,1fr);gap:2px 12px;align-items:start}
.alb-perk-list i{grid-row:span 2;display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:var(--blue-soft);color:var(--accent);font-style:normal;font-size:17px}
.alb-perk-list b{font-size:15px;line-height:1.4}
.alb-perk-list span{font-size:13px;line-height:1.6;color:var(--muted)}
.alb-perks-art{margin:0}
.alb-card-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin-bottom:14px}
.alb-pill{display:inline-flex;align-items:center;min-height:26px;padding:2px 11px;border-radius:999px;font-size:13px;font-weight:750;background:var(--soft);color:var(--muted);white-space:nowrap}
.alb-pill.ok,.alb-pill.on{background:color-mix(in srgb,var(--bot-good,#1f8a52) 16%,var(--surface));color:var(--bot-good,#1f8a52)}
.alb-pill.trial{background:var(--blue-soft);color:var(--accent)}
.alb-pill.soon,.alb-pill.wait,.alb-pill.none,.alb-pill.checking{background:var(--bot-warn,#fff3d6);color:var(--bot-warn-ink,#7a4b00)}
.alb-pill.bad,.alb-pill.error{background:var(--bot-bad,#ffe4e4);color:var(--bot-bad-ink,#a11d1d)}
.alb-kv{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:9px 18px;margin:0;font-size:14px}
.alb-kv dt{color:var(--muted);font-weight:600}
.alb-kv dd{margin:0;display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;min-width:0;overflow-wrap:anywhere}
.alb-kv .mono{font-family:Consolas,'Malgun Gothic',monospace;font-weight:750;letter-spacing:.3px}
.alb .alb-copy{min-height:28px!important;padding:2px 10px;font-size:12px!important}
.alb-note{margin-top:14px!important;padding:11px 14px;border-radius:10px;background:var(--blue-soft);color:var(--ink);font-size:14px;line-height:1.6}
.alb-note.warn{background:var(--bot-warn,#fff3d6);color:var(--bot-warn-ink,#7a4b00)}
.alb-notice{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:13px 16px;border-radius:12px;background:var(--soft);font-size:14px;line-height:1.6}
.alb-notice.bad{background:var(--bot-bad,#ffe4e4);color:var(--bot-bad-ink,#a11d1d)}
.alb-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.alb-acts button{min-height:40px;padding:0 16px;font-size:14px}
.alb-mine{display:grid;gap:4px;padding:24px;background:linear-gradient(135deg,color-mix(in srgb,var(--accent) 8%,var(--surface)),var(--surface) 65%)}
.alb-mine-head{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.alb-mine-head>div{flex:1 1 220px;min-width:0}
.alb-ring{flex:none;display:grid;place-items:center;width:58px;height:58px;border-radius:50%;padding:3px;background:linear-gradient(45deg,#f9ce34,#ee2a7b 50%,#6228d7)}
.alb-ring span{display:grid;place-items:center;width:100%;height:100%;border-radius:50%;background:var(--surface);font-size:24px}
.alb-mine h2{font-size:22px}
.alb-host{font-size:15px;font-weight:650;color:var(--accent);margin-top:3px!important;overflow-wrap:anywhere}
.alb-period{font-size:14px;color:var(--muted);margin-top:10px!important}
.alb-period.bad{color:var(--bot-bad-ink,#a11d1d);font-weight:650}
.alb-link{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px 18px;align-items:center}
.alb-link h2{font-size:16px;display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.alb-link p{font-size:14px;line-height:1.6;color:var(--ink);margin-top:6px!important}
.alb-link .alb-sub{margin-top:4px!important}
.alb-link .alb-acts{margin-top:0;justify-content:flex-end}
.alb .calm-fold.alb-more{margin:0}
.alb-more .alb-sec{border:0;padding:6px 0 0;background:none}
.alb-soon{margin:0;display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;padding:12px 16px;border:1px solid var(--line);border-radius:14px;background:var(--surface);font-size:14px;line-height:1.6;color:var(--muted)}
.alb-soon b{color:var(--ink);font-size:14px}
.alb-soon ol{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:4px 14px}
.alb-soon li{white-space:nowrap}
.alb-beta{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:18px 26px;align-items:center;padding:22px 24px 22px 28px;border:1px solid color-mix(in srgb,#e0446a 30%,var(--line));border-radius:18px;background:linear-gradient(120deg,color-mix(in srgb,#ff6b8b 11%,var(--surface)),color-mix(in srgb,#7c6cff 7%,var(--surface)) 70%)}
.alb-beta-tag{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:0 0 8px!important;font-size:13px;font-weight:750;color:var(--muted)}
.alb-beta-tag span{display:inline-flex;align-items:center;min-height:24px;padding:2px 10px;border-radius:999px;background:#1d1d1f;color:#fff;font-size:12px;font-weight:800}
.alb-beta-tag b{color:#c4305a}
.alb .alb-beta h2{font-size:23px;line-height:1.3;letter-spacing:-.6px}
.alb-beta-sub{margin-top:6px!important;font-size:14.5px;line-height:1.6;color:var(--ink)}
.alb-beta-sub b{font-weight:750}
.alb-beta .alb-cta-row{margin-top:16px}
.alb-beta-qr{margin:0;display:grid;justify-items:center;gap:7px;padding:12px 14px;border-radius:14px;background:var(--surface);border:1px solid var(--line);text-align:center}
.alb-beta-qr svg{display:block;width:112px;height:112px;border-radius:6px;background:#fff}
.alb-beta-qr figcaption{font-size:12px;line-height:1.45;color:var(--muted)}
.alb-beta-qr figcaption b{display:block;font-size:14px;color:var(--ink);font-weight:800}
body[data-theme=on] .alb-beta-tag b{color:#ff8fa8}
body[data-theme=on] .alb-beta-tag span{background:#f5f5f7;color:#1d1d1f}
@container desk-workspace (max-width:620px){.alb-beta{grid-template-columns:minmax(0,1fr)}.alb-beta-qr{justify-self:start}}
@container desk-workspace (max-width:900px){.alb-perk-cards,.alb-perks .alb-perk-list{grid-template-columns:minmax(0,1fr)}.alb-hero,.alb-perks{grid-template-columns:minmax(0,1fr)}.alb-hero-art img{max-width:380px}.alb-steps{grid-template-columns:minmax(0,1fr)}.alb-hero h2{font-size:26px}}
@container desk-workspace (max-width:620px){.alb-link{grid-template-columns:minmax(0,1fr)}.alb-link .alb-acts{justify-content:flex-start}.alb-kv{grid-template-columns:minmax(0,1fr)}.alb-kv dt{margin-top:4px}}
.alb-acct{width:min(480px,94vw)}
.alb-acct .alb-kv{margin:14px 0 4px}
.alb-acct .alb-amb{display:inline-block;padding:3px 10px;border-radius:999px;background:#fff6dc;border:1px solid #f1cf74;color:#6b4300;font-weight:800}
body[data-theme=on] .alb-acct .alb-amb{background:#3a2c0e;border-color:#7a5c1c;color:#ffdf96}
.alb-acct .alb-pass-top{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:12px 0 14px;padding:12px 12px 12px 16px;border-radius:12px;background:var(--blue-soft,#eef2ff);color:var(--ink)}
.alb-acct .alb-pass-top p{flex:1 1 240px;min-width:0;margin:0;font-size:13.5px;font-weight:650;line-height:1.55;color:var(--ink)}
.alb-acct .alb-pass-top button{min-height:36px;padding:0 14px;font-size:13px}
.alb-acct .alb-acts{margin-top:14px}
.alb-acct .alb-acts button{min-height:38px}
.alb-acct .alb-note{margin-top:12px!important}
.alb-acct .alb-sub{font-size:13px;color:var(--muted);line-height:1.6}
.alb-acct p.alb-sub{margin-top:10px}
.alb-acct form{display:grid;gap:9px;margin-top:14px;padding:14px;border:1px solid var(--line);border-radius:12px;background:var(--soft)}
.alb-acct label{display:grid;gap:4px;font-size:13px;font-weight:650;color:var(--ink);margin:0}
.alb-acct label small{font-weight:500;color:var(--muted);margin-left:4px}
.alb-acct form input{min-height:36px;padding:6px 10px;width:100%}
.alb-acct form .alb-acts{margin-top:2px}
.alb-acct .alb-status{font-size:13px;color:var(--bot-bad-ink,#a11d1d)}
.alb-acct .alb-status:empty{display:none}
.alb-acct .alb-confirm{margin-top:14px;padding:14px;border-radius:12px;background:var(--bot-warn,#fff3d6);color:var(--bot-warn-ink,#7a4b00)}
.alb-acct .alb-confirm p{color:inherit}
`;
function injectStyle(){if(typeof document==='undefined'||document.getElementById(STYLE_ID))return;const s=document.createElement('style');s.id=STYLE_ID;s.textContent=CSS;document.head.append(s);}

// 먼치킨.com/beta 로 가는 QR(beta-qr.js 칸 표 → SVG 글 — 0·1 만이라 사람 글이 들어가지 않는다)
export function betaQrSvg(qr=BETA_QR){
 const n=qr.size+8;let d='';
 qr.rows.forEach((row,y)=>{for(let x=0;x<row.length;){if(row[x]!=='1'){x++;continue;}let w=1;while(row[x+w]==='1')w++;d+=`M${x+4} ${y+4}h${w}v1h-${w}z`;x+=w;}});
 return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="먼치킨.com/beta 로 가는 QR 코드" focusable="false"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
// 베타 칸(betaState 가 null 이 아닐 때). 무료 끝 날은 늘 12월 31일(beta-poster.js 와 같음 — 서버 until 은 모집 기한이라 쓰지 않는다)
export function betaHtml(beta,kind,now=Date.now()){
 const st=betaState(beta,kind,now);if(!st)return'';
 const seats=Number.isSafeInteger(beta.seats)&&beta.seats>0?beta.seats:10,left=Number.isSafeInteger(beta.left)&&beta.left>=0?beta.left:null;
 const btn=(label)=>`<button type="button" class="primary alb-cta" data-alb="beta">${esc(label)} ↗</button>`;
 if(st==='address')return `<section class="alb-beta" data-beta="address"><div><p class="alb-beta-tag"><span>베타테스터 선정</span></p><h2>🎉 추억앨범 베타테스터로 뽑혔어요</h2><p class="alb-beta-sub"><b>주소를 정하면 내 앨범이 바로 만들어져요.</b></p><div class="alb-cta-row">${btn('주소 정하기')}<p class="alb-cta-note">브라우저에서 먼치킨.com 이 열려요.<br>먼치킨 계정으로 로그인된 채로 열려요.</p></div></div></section>`;
 if(st==='wait')return `<section class="alb-beta" data-beta="wait"><div><p class="alb-beta-tag"><span>베타 신청함</span></p><h2>베타 신청을 보냈어요</h2><p class="alb-beta-sub">운영자가 보고 뽑아요. 뽑히면 먼치킨을 켤 때 알려 드려요.</p><div class="alb-cta-row">${btn('내 신청 보기')}</div></div></section>`;
 return `<section class="alb-beta" data-beta="recruit"><div><p class="alb-beta-tag"><span>모집 중</span>${left!==null?`<b>남은 자리 ${left}</b>`:''}</p><h2>추억앨범 베타테스터 ${seats}명 추가 모집</h2><p class="alb-beta-sub">신청은 3단계: <b>카카오로 시작 → 박제 사진 3장 → 스푼 닉네임</b>. 운영자가 보고 뽑아요.</p><div class="alb-cta-row">${btn('베타 신청하기')}<p class="alb-cta-note">브라우저에서 신청 화면이 열려요.<br>박제 사진이 휴대폰에 있으면 오른쪽 QR 로 해요.</p></div></div>
<figure class="alb-beta-qr">${betaQrSvg()}<figcaption>휴대폰으로 신청<b>먼치킨.com/beta</b></figcaption></figure></section>`;
}
const HERO_ALT='지어낸 예시 앨범 "별빛 추억앨범"(별빛.먼치킨.com)을 휴대폰으로 본 모습 — 프로필과 최초 박제판 칸들';
const AUTO_ALT='지어낸 예시: 먼치킨의 최초 박제판에 이름이 적히면 추억앨범 박제판 탭에 저절로 올라가고, 청취자가 하트·댓글을 남기는 모습';
const PICK_ALT='지어낸 예시: 먼치킨 BOT에서 진행 중인 64칸 "11월 감사 뽑기판"(달무리님이 27번 칸에서 커피 쿠폰 당첨)이 별빛 추억앨범(별빛.먼치킨.com)에도 같은 12칸이 열린 채 실시간으로 보이는 모습';
// betaOpen: 베타 모집 중이면 {left}(남은 자리) — [신청하기] 옆에 [베타테스터 신청하기](모집이 끝나면 null 이라 안 보임)
export function heroHtml(kind,betaOpen=null){
 const preview='<button type="button" class="primary alb-cta" data-alb="preview">미리 보기 · 한이준 추억앨범 ↗</button>';
 const left=Number(betaOpen?.left);
 const betaBtn=betaOpen?`<button type="button" class="primary alb-cta alb-cta-beta" data-alb="beta">🎁 베타테스터 신청하기${Number.isSafeInteger(left)&&left>0?`<small>남은 자리 ${left}</small>`:''}</button>`:'';
 const cta={
  // 로그인 전: [로그인]하면 바로 신청 + 미리 보기. 앨범이 있는 DJ 는 로그인하면 내 앨범이 보인다
  guest:`${preview}${betaBtn}<p class="alb-cta-note"><button type="button" class="alb-link-btn" data-alb="login">로그인</button>하면 바로 신청할 수 있어요.<br>앨범이 있다면 내 앨범도 보여요.</p>`,
  beta:`${preview}${betaBtn}<p class="alb-cta-note">${esc(CLOSED_TEXT)}<br>어떤 모습인지 한이준 추억앨범에서 미리 볼 수 있어요.</p>`,
  apply:`<button type="button" class="primary alb-cta" data-alb="apply">신청하기</button>${betaBtn}<p class="alb-cta-note">브라우저에서 신청 화면이 열려요.<br>먼치킨 계정으로 로그인된 채로 열려요.</p>`
 }[kind]||'';
 return `<section class="alb-hero"><div class="alb-hero-text"><p class="alb-eyebrow">먼치킨 추억앨범</p><h2>방송의 추억을<br>나만의 사이트에</h2>
<ul class="alb-lines"><li>박제판·최초 박제판·추억 사진을 모아 둬요</li><li>주소는 내 이름으로 — 예: <b>별빛.먼치킨.com</b></li><li>청취자는 댓글·하트로 함께해요</li></ul>${cta?`<div class="alb-cta-row${betaBtn?' has-beta':''}">${cta}</div>`:''}</div>
<figure class="alb-hero-art"><img src="/bot/album/hero.jpg" width="960" height="720" alt="${esc(HERO_ALT)}"></figure></section>`;
}
export function stepsHtml(done=0,beta=false){
 // 로그인 전·신청을 끈 때: 안내는 위 큰 칸에 이미 있어 여기서는 만드는 순서만 한 줄로(되풀이하지 않게 — 2026-11-07 화면 정리)
 if(beta)return '<section class="alb-soon"><b>만드는 방법</b><ol><li>① 먼치킨 계정으로 로그인</li><li>② 신청하고 입금</li><li>③ 운영자 확인 뒤 바로 열려요</li></ol></section>';
 const steps=[['먼치킨 계정으로 로그인','먼치킨을 켤 때 쓰는 계정 그대로예요.\n카카오로도 돼요.'],['신청하기','주소 이름·앨범 이름·기간을 고르고 입금해요.\n처음 한 번 본인인증을 해요.'],['운영자 확인 뒤 바로 열려요','입금을 확인하면 앨범과 주소가 저절로 만들어져요.\n최대 24시간이에요.']];
 return `<section class="alb-sec"><h2>만드는 방법</h2><ol class="alb-steps">${steps.map(([t,d],i)=>`<li data-done="${i<done}" data-now="${i===done}"><span class="alb-step-n" aria-hidden="true">${i<done?'✓':i+1}</span><div><b>${i+1}. ${esc(t)}</b><p>${esc(d).replace(/\n/g,'<br>')}</p></div></li>`).join('')}</ol></section>`;
}
export function perksHtml(){
 const cards=[['/bot/album/pick.jpg',PICK_ALT,'🎁 뽑기판이 앨범에도 실시간으로','방송에서 연 뽑기판이 추억앨범에도 그대로 보여요.\n누가 어떤 칸을 열어 무엇이 나왔는지 청취자도 앨범에서 봐요.','칸 수는 최소 9칸부터 최대 100칸까지 직접 정할 수 있어요.'],
  ['/bot/album/auto.jpg',AUTO_ALT,'📸 최초 박제판이 저절로 올라가요','박제판에 이름이 적히면 앨범 박제판 탭에 바로 올라가요.\n따로 사진을 찍어 올리지 않아도 돼요.']];
 const rows=[['🔑','계정 하나로 둘 다','먼치킨 계정이 곧 추억앨범 계정이에요.'],['💬','청취자와 함께','청취자는 앨범에서 댓글·하트로 함께해요.']];
 return `<section class="alb-sec alb-perks"><h2>먼치킨을 쓰고 있다면 더 좋아요</h2><p class="alb-perks-sub">방송에서 한 일이 추억앨범에 저절로 이어져요.</p>
<div class="alb-perk-cards">${cards.map(([src,alt,t,d,note])=>`<figure class="alb-perk-card"><img src="${src}" width="960" height="600" alt="${esc(alt)}" loading="lazy"><figcaption><b>${esc(t)}</b><span>${esc(d).replace(/\n/g,'<br>')}</span>${note?`<small>${esc(note)}</small>`:''}</figcaption></figure>`).join('')}</div>
<ul class="alb-perk-list">${rows.map(([i,b,t])=>`<li><i aria-hidden="true">${i}</i><b>${esc(b)}</b><span>${esc(t)}</span></li>`).join('')}</ul></section>`;
}
const copyBtn=(text,label)=>`<button type="button" class="alb-copy" data-alb="copy" data-copy="${esc(text)}" data-label="${esc(label)}">복사</button>`;
export function pendingHtml(orders){
 return orders.map(o=>{
  const na=o.newAlbum&&typeof o.newAlbum==='object'?o.newAlbum:null;
  const host=na?(na.host?hostText(na.host):na.label?`${na.label}.먼치킨.com`:''):'';
  const rows=[['신청',`${PLAN_NAME[o.plan]||o.plan||'이용권'}${planPeriod(o)?' · '+planPeriod(o):''}`],
   ...(host?[['새 앨범 주소',`<b>${esc(host)}</b>`]]:[]),...(na?.name?[['앨범 이름',esc(na.name)]]:[]),
   ['금액',`<b>${esc(won(o.amount))}</b>`],
   ...(o.payer?[['입금자명',`<span class="mono">${esc(o.payer)}</span>${copyBtn(o.payer,'입금자명')}`]]:[])];
  const note=o.sent?`<p class="alb-note">입금했다고 알렸어요.<br>${esc(WAIT_NOTE)}</p>`
   :'<p class="alb-note warn">아직 "입금했어요"를 누르지 않았어요.<br>신청 화면에서 계좌를 보고 이체한 뒤 눌러 주세요.</p>';
  return `<section class="alb-card alb-wait" data-order="${esc(o.id)}"><div class="alb-card-head"><span class="alb-pill wait">확인 기다리는 중</span><h2>입금 확인을 기다리고 있어요</h2></div>
<dl class="alb-kv">${rows.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${k==='신청'?esc(v):v}</dd>`).join('')}</dl>${note}<div class="alb-acts"><button type="button"${o.sent?'':' class="primary"'} data-alb="apply">신청 화면 열기 ↗</button></div></section>`;
 }).join('');
}
export function ownerHtml(albums,now=Date.now()){
 return albums.map(a=>{
  const p=albumPeriod(a,now),host=hostText(a.host||siteHost(a.site)),cls=p.bad?'bad':p.key==='trial'?'trial':p.soon?'soon':'ok';
  const site=/^https:\/\//.test(String(a.site||''))?a.site:host?'https://'+(a.host||siteHost(a.site))+'/':'';
  return `<section class="alb-card alb-mine" data-album="${esc(a.id)}"><div class="alb-mine-head"><span class="alb-ring" aria-hidden="true"><span>📚</span></span><div><p class="alb-eyebrow">내 추억앨범</p><h2>${esc(a.name||'추억앨범')}</h2>${host?`<p class="alb-host">${esc(host)}</p>`:''}</div><span class="alb-pill ${cls}">${esc(p.text)}</span></div>
<p class="alb-period${p.bad?' bad':''}">${esc(p.hint)}</p><div class="alb-acts">${site?`<button type="button" class="primary" data-alb="open" data-url="${esc(site)}">내 앨범 열기 ↗</button>`:''}<button type="button" data-alb="apply">연장하기 ↗</button></div></section>`;
 }).join('');
}
export function linkHtml(fb){
 const l=linkLine(fb);
 return `<section class="alb-card alb-link" data-link="${l.key}"><div><h2>최초 박제판 저절로 올리기 <span class="alb-pill ${l.key}">${esc(l.pill)}</span></h2><p>${esc(l.text)}</p>${l.hint?`<p class="alb-sub">${esc(l.hint)}</p>`:''}</div>
<div class="alb-acts">${l.key==='none'||l.key==='error'?'<button type="button" data-alb="relink">다시 확인</button>':''}<button type="button" data-alb="firstboard">최초 박제판 화면 열기</button></div></section>`;
}
// 화면 전체(다리·계정·이용권·박제판 값으로). 시험에서도 쓴다.
export function albumPageHtml({kind,status=null,statusError='',billing=null,billingError='',fb=null,beta=null,now=Date.now()}){
 const parts=[];
 const b=betaHtml(beta,kind,now);
 if(kind==='nobridge')parts.push(`<p class="alb-notice">${esc(globalThis.window?.junApp?.program==='studio'?'먼치킨 계정 연결을 확인해 주세요.':BRIDGE_MISSING)}</p>`);
 if(kind==='error')parts.push(`<p class="alb-notice bad">계정 정보를 확인하지 못했어요: ${esc(statusError)} <button type="button" data-alb="reload">다시 확인</button></p>`);
 if(status?.offline)parts.push('<p class="alb-notice">인터넷에 닿지 않아 마지막으로 확인한 계정 정보로 보여 줘요.</p>');
 if(billingError)parts.push(`<p class="alb-notice bad">이용 정보를 불러오지 못했어요: ${esc(billingError)} <button type="button" data-alb="reload">다시 확인</button></p>`);
 const pending=pendingAlbumOrders(billing);
 if(kind==='owner'){
  parts.push(ownerHtml(ownedAlbums(billing),now),linkHtml(fb));
  if(pending.length)parts.push(pendingHtml(pending));
  parts.push(`<details class="calm-fold alb-more" data-calm-key="album-more"><summary>추억앨범 안내 다시 보기</summary><div class="calm-fold-body">${perksHtml()}</div></details>`);
 }else if(kind==='pending'){
  parts.push(b,pendingHtml(pending),stepsHtml(stepsDone(kind)),perksHtml());
 }else{
  const bs=betaState(beta,kind,now);
  parts.push(b,heroHtml(kind,bs==='recruit'?{left:beta?.left}:null),perksHtml(),stepsHtml(stepsDone(kind),kind!=='apply'));
 }
 return parts.join('');
}

// ── 화면(manager.js navigate 'album') — 다른 화면으로 가면 돌려준 함수를 부른다(창 돌아옴·1분 확인 멈춤) ──
let linkTriedAt=0;
export async function renderAlbum({root,api,head,toast=()=>{},isCurrent=()=>true,navigate,bridge,now=()=>Date.now()}={}){
 injectStyle();
 const raw=bridge===undefined?accountBridge():bridge,call=bridgeCall(raw);
 root.innerHTML=(head?head('추억앨범','내 방송의 박제판과 추억을 모아 두는 나만의 사이트예요.'):'<h1>추억앨범</h1>')+'<div class="alb" data-alb-root aria-busy="true"><p class="alb-sub">확인하고 있어요…</p></div>';
 const box=root.querySelector('[data-alb-root]');
 let stopped=false,loading=null,lastLoad=0,state={kind:call?'guest':'nobridge'},fb=null,poll=0,beta=null,betaAt=-Infinity,betaJob=null,shown=false;
 const live=()=>!stopped&&isCurrent()&&box.isConnected;
 const paint=()=>{if(!live())return;shown=true;box.innerHTML=albumPageHtml({...state,fb,beta,now:now()});box.removeAttribute('aria-busy');if(typeof box.querySelectorAll==='function')wireCalm(box);};
 const paintLink=()=>{const el=box.querySelector('.alb-link');if(!el||!live())return;el.outerHTML=linkHtml(fb);};
 async function readBoard(){try{const st=await api('f/firstboard/state');return{state:st?.album?'ok':'none',album:st?.album||null};}catch(e){return{state:'error',error:e.message};}}
 // 앨범이 있는데 이 먼치킨이 아직 안 이어졌으면: 본체가 이 기기를 계정에 잇고(device-link) → 엔진이 지금 다시 묻는다(album-recheck)
 async function relink(force=false){
  if(!call||(!force&&now()-linkTriedAt<LINK_AUTO_MS))return;
  linkTriedAt=now();fb={state:'checking'};paintLink();
  try{await call('link');}catch{}// 잇지 못해도 엔진 확인은 한다(이미 이어져 있을 수 있다)
  try{const v=await api('f/firstboard/album-recheck',{});fb={state:v?.album?'ok':'none',album:v?.album||null};}catch(e){fb={state:'error',error:e.message};}
  paintLink();
 }
 // 베타 모집 상태(본체 account 'beta' — 배포용 봇만 답한다). 못 물으면 칸 없이. 답이 오면 화면을 한 번 더 그린다(화면은 기다리지 않는다).
 function loadBeta(force=false){
  if(!raw||betaJob||(!force&&now()-betaAt<BETA_GAP_MS))return betaJob;
  betaAt=now();
  betaJob=Promise.resolve().then(()=>raw('beta')).then(r=>r&&r.ok===true?r:null,()=>null)
   .then(r=>{const was=JSON.stringify(beta);beta=r;if(r&&typeof document!=='undefined'&&document.body)document.body.dataset.betaRecruit=betaState(r,'apply')==='recruit'?'on':'off';if(JSON.stringify(r)!==was&&shown)paint();}).finally(()=>{betaJob=null;});
  return betaJob;
 }
 async function load(){
  if(loading)return loading;
  lastLoad=now();
  loading=(async()=>{
   const next={kind:'nobridge',status:null,statusError:'',billing:null,billingError:''};
   if(call){
    void loadBeta();
    try{next.status=await call('status');}catch(e){next.statusError=e.message;}
    if(next.status?.loggedIn){try{next.billing=await call('billing');}catch(e){next.billingError=e.message;}}
   }
   next.kind=albumKind({bridge:Boolean(call),...next});
   if(next.kind==='owner')fb=await readBoard();
   state=next;paint();
   if(next.kind==='owner'&&fb?.state==='none')void relink(false);
  })().finally(()=>{loading=null;});
  return loading;
 }
 const actions={
  login:async()=>{await call('login');toast('로그인 창을 열었어요. 로그인한 뒤 이 화면으로 돌아와 주세요.');},
  apply:async()=>{await call('web',{go:'apply'});toast('브라우저에서 신청 화면을 열었어요.');},
  beta:async()=>{await call('web',{go:'beta'});betaAt=-Infinity;toast('브라우저에서 베타 신청 화면을 열었어요.');},
  preview:async()=>{await call('open',{url:PREVIEW_URL});toast('브라우저에서 한이준 추억앨범을 열었어요.');},
  open:async b=>{await call('open',{url:b.dataset.url});toast('브라우저에서 내 앨범을 열었어요.');},
  firstboard:async()=>{await navigate?.('firstboard');},
  relink:async()=>{await relink(true);},
  reload:async()=>{await load();},
  copy:async b=>{const text=b.dataset.copy||'',label=b.dataset.label||'글';try{await navigator.clipboard.writeText(text);toast(`${label}을 복사했어요.`);}catch{toast(`복사하지 못했어요. 직접 적어 주세요: ${text}`);}}
 };
 box.addEventListener('click',async e=>{
  const b=e.target.closest?.('[data-alb]');if(!b||b.disabled)return;
  const run=actions[b.dataset.alb];if(!run)return;
  if(!call&&!['firstboard','copy'].includes(b.dataset.alb)){toast(BRIDGE_MISSING);return;}
  b.disabled=true;
  try{await run(b);}catch(err){toast(cleanError(err));}finally{if(b.isConnected)b.disabled=false;}
 });
 // 브라우저에서 신청·로그인을 하고 돌아오면 다시 본다. 확인 기다리는 신청이 있으면 1분마다 한 번(창이 보일 때만).
 const back=()=>{if(live()&&document.visibilityState!=='hidden'&&now()-lastLoad>FOCUS_GAP_MS)void load();};
 const onAccount=()=>{if(live())void load();};
 addEventListener('focus',back);document.addEventListener('visibilitychange',back);addEventListener('jun-account',onAccount);
 poll=setInterval(()=>{if(live()&&state.kind==='pending'&&document.visibilityState!=='hidden')void load();},PENDING_POLL_MS);poll?.unref?.();
 await load();
 return()=>{stopped=true;clearInterval(poll);removeEventListener('focus',back);document.removeEventListener('visibilitychange',back);removeEventListener('jun-account',onAccount);};
}

// ── 내 계정(⋯ 메뉴) ──
const graceDay=g=>{const v=g?.until,ms=typeof v==='number'?v:Date.parse(String(v||''));if(!Number.isFinite(ms)||!ms)return'';const d=new Date(ms);return `${d.getMonth()+1}월 ${d.getDate()}일`;};
const loginWay=m=>{const ways=[];if(m?.loginId)ways.push(`아이디 <span class="mono">${esc(m.loginId)}</span>`);if(m?.kakao)ways.push('카카오');return ways.join(' · ')||'—';};
const untilText=(ms,now)=>Number(ms)>now?`<b>${esc(dayText(ms))}까지</b>`:'<span class="alb-sub">없음</span>';
// 지금 가진 이용권 이름(2026-12-08 요금제 이름 — 요금 코드는 그대로): 먼치킨·추억앨범이 둘 다 살아 있으면 PRO(따로 산 PLUS 둘도 PRO — 휴대폰 먼치킨 서버 판단과 같음), 하나면 PLUS, 없으면 ''
export const passPlanName=(ents,now=Date.now())=>{const m=Number(ents?.munchkin)>now,a=Number(ents?.album)>now;return m&&a?'먼치킨 PRO':m?PLAN_NAME.munchkin:a?PLAN_NAME.album:'';};
const planRow=(ents,now)=>{const n=passPlanName(ents,now);return n?`<b>${esc(n)} 이용 중</b>${n==='먼치킨 PRO'?' <span class="alb-sub">봇 + 추억앨범 + 먼치킨 모바일</span>':''}`:'<span class="alb-sub">무료</span>';};
// 내 계정 창의 엠베서더 줄(2026-11-28 — 이용권 칸 자리에)
export const AMB_ROW='🎖️ 먼치킨 엠베서더';
// 맨 위 유료화 안내(pass = 본체 munchkin-pass view — 1월 1일 전 배포용 봇만). 로그인 전에는 [로그인]이 먼저라 이 단추는 덜 눈에 띄게
const passTopHtml=(pass,primary)=>{if(globalThis.junLiveBusy?.())return '';const t=passTopNotice(pass);return t?`<div class="alb-pass-top" role="note"><p>${esc(t.text)}</p><button type="button"${primary?' class="primary"':''} data-acct="apply">${esc(t.action.label)} ↗</button></div>`:'';};
export function accountHtml({status,statusError='',billing=null,billingError='',pass=null,now=Date.now()}={}){
 if(!status&&statusError)return `<p class="alb-notice bad">계정 정보를 확인하지 못했어요: ${esc(statusError)}</p><div class="ask-actions"><button type="button" data-acct="reload">다시 확인</button><button type="button" data-acct="close">닫기</button></div>`;
 if(!status?.loggedIn){
  const day=status?.grace?.canSkip!==false?graceDay(status?.grace):'';
  return `${passTopHtml(pass,false)}<p>아직 먼치킨 계정으로 로그인하지 않았어요.</p><p class="alb-sub">먼치킨 계정 하나로 먼치킨 프로그램과 추억앨범을 함께 써요.${day?`<br>${esc(day)}까지는 로그인 없이 쓸 수 있어요. 그 뒤로는 로그인해야 켜져요.`:''}</p><div class="ask-actions"><button type="button" class="primary" data-acct="login">로그인</button><button type="button" data-acct="close">닫기</button></div>`;
 }
 const m=status.member||{},ents=billing?.ents||{};
 // 먼치킨 엠베서더(2026-11-28): 본체 이용권 상태(pass.ambassador — 지금 로그인한 회원의 마지막 이용권 답)가 엠베서더면 이용권 두 줄 자리에 한 줄
 const amb=pass?.ambassador===true;
 const rows=[['닉네임',esc(m.nickname||'(아직 없음)')],['로그인 방식',loginWay(m)],['본인인증',m.verified?'했어요':'<span class="alb-sub">아직 안 했어요 · 신청할 때 해요</span>'],
  ...(amb?[['이용권',`<b class="alb-amb">${esc(AMB_ROW)}</b>`]]:billing?[['이용권',planRow(ents,now)],...(passPlanName(ents,now)?[['먼치킨 BOT',untilText(ents.munchkin,now)],['추억앨범',untilText(ents.album,now)]]:[])]:[])];
 // 입금 확인 전 먼저 쓰는 중(2026-12-06 — 본체 pass.temp): 이용권 줄 아래 한 줄(pass-ui.js passTempLine 과 같은 글)
 const temp=amb?'':passTempLine(pass);
 return `${amb?'':passTopHtml(pass,true)}<dl class="alb-kv">${rows.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>
${temp?`<p class="alb-note">${esc(temp)}</p>`:''}${billingError?`<p class="alb-note warn">이용 기간을 불러오지 못했어요: ${esc(billingError)}</p>`:''}${status.offline?'<p class="alb-note warn">인터넷에 닿지 않아 마지막으로 확인한 정보예요.</p>':''}
<p class="alb-sub">먼치킨 계정 하나로 먼치킨 프로그램과 추억앨범을 함께 써요.</p>
${amb?'':`<p class="alb-sub">${esc(PASS_TEXT.free)}<br>${esc(PASS_TEXT.plans)}<br>${esc(PASS_TEXT.storage)}</p>`}
<div class="alb-acts"><button type="button" data-acct="plans">이용권 보기 ↗</button><button type="button" data-acct="check-plan">다시 확인</button>${m.loginId?'<button type="button" data-acct="password">비밀번호 바꾸기</button>':''}<button type="button" data-acct="web">내 정보 관리(웹) ↗</button><button type="button" class="danger" data-acct="logout">로그아웃</button></div>
<div data-acct-extra></div><div class="ask-actions"><button type="button" data-acct="close">닫기</button></div>`;
}
const PW_FORM='<form data-acct-pw><label><span>지금 비밀번호</span><input type="password" name="old" autocomplete="current-password" maxlength="64"></label><label><span>새 비밀번호<small>8~64자</small></span><input type="password" name="pw" autocomplete="new-password" maxlength="64"></label><label><span>새 비밀번호 확인</span><input type="password" name="pw2" autocomplete="new-password" maxlength="64"></label><p class="alb-status" role="status"></p><div class="alb-acts"><button type="submit" class="primary">바꾸기</button><button type="button" data-acct="cancel">그만두기</button></div></form>';
const LOGOUT_ASK='<div class="alb-confirm"><p><b>로그아웃할까요?</b><br>다음에 먼치킨을 켤 때 로그인 화면이 떠요.<br>이 PC의 방송 기록은 그대로예요.</p><div class="alb-acts"><button type="button" class="danger" data-acct="logout-go">로그아웃</button><button type="button" data-acct="cancel">그만두기</button></div></div>';
// 새 비밀번호 검사(추억앨범 사이트와 같은 규칙). 맞으면 '' , 아니면 사람 글
export function passwordProblem(old,pw,pw2){
 if(!old)return'지금 비밀번호를 넣어 주세요.';
 const n=[...String(pw||'')].length;if(n<8||n>64)return'새 비밀번호는 8~64자로 정해 주세요.';
 if(pw!==pw2)return'새 비밀번호 두 칸이 서로 달라요.';
 return'';
}
export async function openAccountDialog({toast=()=>{},bridge}={}){
 injectStyle();
 const raw=bridge===undefined?accountBridge():bridge,call=bridgeCall(raw);
 document.querySelectorAll('dialog.alb-acct').forEach(d=>d.close());
 const d=document.createElement('dialog');d.className='ask-dialog alb-acct';d.setAttribute('aria-labelledby','alb-acct-title');
 d.innerHTML='<h2 id="alb-acct-title">내 계정</h2><div data-acct-body><p class="alb-sub">확인하고 있어요…</p></div>';
 document.body.append(d);d.addEventListener('close',()=>d.remove());d.showModal();
 const body=d.querySelector('[data-acct-body]');
 if(!call){body.innerHTML=`<p>${esc(BRIDGE_MISSING.replace('추억앨범 칸은','먼치킨 계정은'))}</p><div class="ask-actions"><button type="button" data-acct="close">닫기</button></div>`;}
 const load=async()=>{
  const s={status:null,statusError:'',billing:null,billingError:'',pass:null,now:Date.now()};
  try{s.status=await call('status');}catch(e){s.statusError=e.message;}
  // 이용권 상태(본체가 아는 것 — 서버에 묻지 않는다). 이용권이 없다는 답도 ok:false 라 bridgeCall 을 쓰지 않는다
  try{const v=await raw('pass');if(v&&typeof v==='object'&&'applies' in v)s.pass=v;}catch{}
  if(s.status?.loggedIn){try{s.billing=await call('billing');}catch(e){s.billingError=e.message;}}
  if(d.open)body.innerHTML=accountHtml(s);
 };
 const extra=()=>body.querySelector('[data-acct-extra]');
 const changedAccount=()=>{try{dispatchEvent(new Event('jun-account'));}catch{}};
 body.addEventListener('submit',async e=>{
  const f=e.target.closest?.('[data-acct-pw]');if(!f)return;e.preventDefault();
  const old=f.elements.old.value,pw=f.elements.pw.value,pw2=f.elements.pw2.value,st=f.querySelector('.alb-status'),go=f.querySelector('[type=submit]');
  const bad=passwordProblem(old,pw,pw2);if(bad){st.textContent=bad;return;}
  go.disabled=true;st.textContent='';
  try{await call('password',{old,password:pw});toast('비밀번호를 바꿨어요.');const x=extra();if(x)x.innerHTML='';}
  catch(err){st.textContent=cleanError(err);}finally{if(go.isConnected)go.disabled=false;}
 });
 body.addEventListener('click',async e=>{
  const b=e.target.closest?.('[data-acct]');if(!b||b.disabled)return;
  const act=b.dataset.acct;
  if(act==='close')return d.close();
  if(act==='cancel'){const x=extra();if(x)x.innerHTML='';return;}
  if(act==='password'){const x=extra();if(x){x.innerHTML=PW_FORM;x.querySelector('input')?.focus();}return;}
  if(act==='logout'){const x=extra();if(x)x.innerHTML=LOGOUT_ASK;return;}
  b.disabled=true;
  try{
   if(act==='reload')await load();
   else if(act==='login'){await call('login');d.close();toast('로그인 창을 열었어요.');}
   else if(act==='web'){await call('web',{go:'me'});toast('브라우저에서 내 정보 화면을 열었어요.');}
   else if(act==='plans')await call('open',{url:'https://먼치킨.com/#pay'});
   else if(act==='check-plan'){await raw('pass',{refresh:true});await load();}
   else if(act==='apply'){await call('web',{...PASS_APPLY});toast(PASS_TEXT.applyOpened);}
   else if(act==='logout-go'){const result=await call('logout');if(result?.pending)return;d.close();changedAccount();toast('로그아웃했어요. 다음에 켤 때 로그인 화면이 떠요.');}
  }catch(err){toast(cleanError(err));}
  finally{if(b.isConnected)b.disabled=false;}
 });
 if(call)await load();
 return d;
}
// ⋯ 메뉴 맨 위에 "내 계정"(봇 프로그램 — manager.js 가 판을 안 뒤 부른다). 한 번만 붙인다.
export function installAccountMenu({toast}={}){
 const menu=typeof document!=='undefined'?document.getElementById('more-menu'):null;
 if(!menu||menu.querySelector('[data-account-open]'))return null;
 const b=document.createElement('button');b.type='button';b.dataset.accountOpen='';b.textContent='내 계정';b.title='먼치킨 계정(추억앨범 공통) — 로그인 · 비밀번호 · 이용 기간 · 이용권 신청';
 b.onclick=()=>void openAccountDialog({toast});
 const hr=document.createElement('hr');
 menu.prepend(b,hr);
 return b;
}

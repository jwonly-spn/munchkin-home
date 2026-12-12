// 유용한 도구 화면(방송 관리 창 'toolbox', 2026-11-28 — 먼치킨.com/tools 와 같은 것을 봇 안에서).
// 봇 프로그램에서만 보인다(manager.js BOT_ONLY_PAGES). 엔진 기능 화면이 아니다(추억앨범 album-ui.js 처럼 manager.js 가 renderToolbox 를 부른다).
// 보이는 것: 맨 위 제목 + 한 줄 · 카드 두 장(먼치킨 송출 · SoundDeck — 이름 · 한 줄 설명 · [받기]) · 무료 덤 한 줄 + [자세히 보기 → 먼치킨.com/tools].
// 여는 길은 추억앨범과 같은 본체 계정 다리 하나(window.studioWindow.account('open',{url}) — desktop/account.cjs allowedUrl: 먼치킨.com·그 하위만).
//  다리가 없으면(브라우저 미리 보기) 보통 링크(새 창). 새로 받기 길을 만들지 않는다: 송출은 먼치킨.com/tools 의 송출 칸으로 잇기만 한다.
// 주소(2026-11-28 사이트 세션이 올린 것 — 먼치킨홈 main 9ffb4bf · 기획\유용한도구-20261128\사이트-주소.md):
//  송출은 따로 받는 파일이 없다(배포용 먼치킨 설치본 안에 들어 있음) → /tools/#studio 칸(그 칸의 [먼치킨 받기]가 첫 화면 받기 칸으로 간다).
//  이 먼치킨 안에 송출이 있으면(본체 openStudio) 위쪽 [송출(PC 방송)] 자리를 한 줄로 알려 준다.
// 소리 없음. 글은 모두 이 파일의 고정 글(사람이 넣는 글이 없다).
export const TOOLS_PAGE_URL='https://xn--s22bu18a0ub.com/tools/';
export const STUDIO_GET_URL='https://xn--s22bu18a0ub.com/tools/#studio';
//  SoundDeck 은 판 번호 없는 주소(2026-11-28 밤 — 사이트가 늘 새 판을 이 이름으로 둔다 · SoundDeck 이 스스로 업데이트하므로 화면에 판 번호 글을 쓰지 않는다).
export const SOUNDDECK_URL='https://xn--s22bu18a0ub.com/tools/SoundDeck.zip';

// 무료 덤 줄은 먼치킨.com/tools "유용한 도구 이용 안내"와 같은 말(약관 3·4·10번)
export const TOOLBOX_TEXT=Object.freeze({
 title:'유용한 도구',
 lead:'방송할 때 필요한 도구, 먼치킨이 함께 드려요.',
 bonus:'유용한 도구는 먼치킨 이용요금과 별개로 드리는 무료 덤(1+1)이에요.',
 dates:'2026년 12월 31일까지는 누구나 무료로 써요. 2027년 1월 1일부터는 먼치킨 이용권이 있는 분께 드려요.',
 inside:'이 먼치킨 안에 들어 있어요. 위쪽 [송출(PC 방송)]을 누르면 바로 열려요.',
 opened:'브라우저에서 먼치킨.com 을 열었어요.',
 failed:'브라우저를 열지 못했어요. 잠시 뒤 다시 눌러 주세요.'
});

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const svg=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
const ICON={
 studio:'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7',
 sounddeck:'M4 4h7v7H4ZM13 4h7v7h-7ZM4 13h7v7H4ZM13 13h7v7h-7Z'
};
// 여는 단추(다리가 있으면 본체로 여는 단추, 없으면 새 창 링크)
const go=(bridge,url,label,cls)=>bridge
 ?`<button type="button" class="${cls}" data-tbx="open" data-url="${esc(url)}">${esc(label)} ↗</button>`
 :`<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener">${esc(label)} ↗</a>`;

const CARDS=Object.freeze([
 {key:'studio',eyebrow:'PC 방송',name:'먼치킨 LIVE',desc:'앱플레이어 없이 PC에서 바로 스푼 방송을 켜요.',label:'먼치킨 받기',url:STUDIO_GET_URL,sub:['먼치킨 BOT과 먼치킨 LIVE가 같이 깔려요.','Windows 10·11 PC']},
 {key:'sounddeck',eyebrow:'효과음판',name:'SoundDeck',desc:'단축키 한 번으로 효과음과 배경 음악을 틀어요.',label:'SoundDeck 받기',url:SOUNDDECK_URL,
  sub:['zip 을 풀고 SoundDeck.exe 를 켜요. 설치는 없어요.','처음 켤 때 파란 경고 창이 나오면 [추가 정보] → [실행]을 눌러요.']}
]);

// 화면 글(시험에서도 쓴다). bridge: 본체 계정 다리가 있는지 · inside: 이 먼치킨 안에 송출이 있는지(위쪽 [송출(PC 방송)] 단추)
//  (inside 면 송출 [받기]는 보조 단추 — 이미 들어 있어 위쪽 단추가 먼저다. 2026-11-28 ui-review: 두 길이 같은 무게로 겨루지 않게)
export function toolboxHtml({bridge=false,inside=false}={}){
 const cards=CARDS.map(c=>`<section class="tbx-card" data-tool="${c.key}"><div class="tbx-card-head"><span class="tbx-icon">${svg(ICON[c.key])}</span><div><p class="tbx-eyebrow">${esc(c.eyebrow)}</p><h2>${esc(c.name)}</h2></div></div>
<p class="tbx-desc">${esc(c.desc)}</p>${c.sub.map(s=>`<p class="tbx-sub">${esc(s)}</p>`).join('')}${c.key==='studio'&&inside?`<p class="tbx-note">${esc(TOOLBOX_TEXT.inside)}</p>`:''}
<div class="tbx-acts">${go(bridge,c.url,c.label,c.key==='studio'&&inside?'tbx-btn':'primary tbx-btn')}</div></section>`).join('');
 const bonus=`<section class="tbx-bonus"><span class="tbx-gift" aria-hidden="true">🎁</span><div><p><b>${esc(TOOLBOX_TEXT.bonus)}</b></p><p class="tbx-sub">${esc(TOOLBOX_TEXT.dates)}</p></div>${go(bridge,TOOLS_PAGE_URL,'자세히 보기','tbx-btn tbx-more')}</section>`;
 return `<div class="tbx-cards">${cards}</div>${bonus}`;
}

const STYLE_ID='toolbox-ui-style';
const CSS=`
.tbx{display:grid;gap:18px;max-width:1160px}
.tbx>*{margin:0}
.tbx p{margin:0}
.tbx h2{margin:0;font-size:21px;line-height:1.3;letter-spacing:-.4px}
.tbx-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
.tbx-card{display:flex;flex-direction:column;gap:12px;min-width:0;padding:24px;border:1px solid var(--line);border-radius:18px;background:var(--surface)}
.tbx-card-head{display:flex;align-items:center;gap:14px;min-width:0}
.tbx-icon{flex:none;display:grid;place-items:center;width:52px;height:52px;border-radius:14px;background:var(--blue-soft,var(--soft));color:var(--accent)}
.tbx-icon svg{width:26px;height:26px}
.tbx .tbx-eyebrow{margin:0 0 3px;font-size:12px;font-weight:750;color:var(--accent)}
.tbx-desc{font-size:15px;line-height:1.6;color:var(--ink)}
.tbx-note{padding:10px 13px;border-radius:10px;background:var(--soft);font-size:13.5px;line-height:1.55;color:var(--ink)}
.tbx-acts{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin-top:auto;padding-top:6px}
.tbx-card .tbx-sub+.tbx-sub{margin-top:-8px}
.tbx .tbx-btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px!important;padding:0 20px;font-size:15px!important;font-weight:700;border-radius:12px!important;text-decoration:none;white-space:nowrap}
.tbx a.tbx-btn{border:1px solid var(--line);background:var(--surface);color:var(--ink)}
.tbx a.tbx-btn.primary{border-color:transparent;background:var(--accent);color:var(--design-on-accent,#fff)}
.tbx .tbx-sub{font-size:13px;line-height:1.6;color:var(--muted)}
.tbx-bonus{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px 18px;align-items:center;padding:18px 22px;border:1px solid var(--line);border-radius:18px;background:linear-gradient(135deg,color-mix(in srgb,var(--accent) 6%,var(--surface)),var(--surface) 65%)}
.tbx-bonus b{font-size:15px;font-weight:750;line-height:1.5;color:var(--ink)}
.tbx-bonus .tbx-sub{margin-top:2px}
.tbx-gift{font-size:26px;line-height:1}
@container desk-workspace (max-width:760px){.tbx-cards{grid-template-columns:minmax(0,1fr)}}
@container desk-workspace (max-width:560px){.tbx-bonus{grid-template-columns:minmax(0,1fr)}.tbx-gift{display:none}.tbx-bonus .tbx-btn{justify-self:start}}
`;
function injectStyle(){if(typeof document==='undefined'||document.getElementById(STYLE_ID))return;const s=document.createElement('style');s.id=STYLE_ID;s.textContent=CSS;document.head.append(s);}
const accountBridge=()=>typeof window!=='undefined'&&typeof window.studioWindow?.account==='function'?window.studioWindow.account:null;
// 본체 다리에서 온 오류 글: IPC 머리글을 떼고 사람에게 보일 글만
const cleanError=e=>String(e?.message??e??'').replace(/^Error invoking remote method '[^']*':\s*/,'').replace(/^(?:Error:\s*)+/,'').trim()||TOOLBOX_TEXT.failed;

// 화면(manager.js navigate 'toolbox'). el = 화면 칸(#content). head = manager.js 의 머리 글(없으면 제목만).
export function renderToolbox(el,{head,toast=()=>{},bridge,inside}={}){
 if(!el)return;
 injectStyle();
 const open=bridge===undefined?accountBridge():bridge;
 const studioInside=inside===undefined?typeof window!=='undefined'&&typeof window.studioWindow?.openStudio==='function':Boolean(inside);
 el.innerHTML=(typeof head==='function'?head(TOOLBOX_TEXT.title,TOOLBOX_TEXT.lead):`<h1>${TOOLBOX_TEXT.title}</h1>`)+`<div class="tbx" data-tbx-root>${toolboxHtml({bridge:Boolean(open),inside:studioInside})}</div>`;
 if(!open)return;
 el.querySelector('[data-tbx-root]')?.addEventListener('click',async e=>{
  const b=e.target.closest?.('[data-tbx="open"]');if(!b||b.disabled)return;
  const url=b.dataset.url;if(!url)return;
  b.disabled=true;
  try{const r=await open('open',{url});if(r&&typeof r==='object'&&r.ok===false)throw Error(r.error||TOOLBOX_TEXT.failed);toast(TOOLBOX_TEXT.opened);}
  catch(err){toast(cleanError(err));}
  finally{if(b.isConnected)b.disabled=false;}
 });
}

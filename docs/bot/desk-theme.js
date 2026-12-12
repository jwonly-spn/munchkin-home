// 테마 만들기(2026-12-12 대격변 묶음 2 — 기획서 "테마 만들기: 강조색·글자 크기·둥글기를 고르고, 봄·여름·가을·겨울 계절 테마도 있어요").
// 저장: 이 PC 의 localStorage 'jun-desk-theme'(먼치킨 창·따로 띄운 창·미니 바가 같은 주소라 함께 읽는다 — storage 알림으로 바로 바뀐다).
// 바꾸는 것은 tokens.css 기준값(var(--accent)·--radius*·--text-*)뿐. 글자 대비는 늘 지킨다: 강조색을 글자로 쓸 때 칸 위 4.5:1 이 안 되면
// 밝게에서는 어둡게, 어둡게에서는 밝게 자동으로 맞추고, 채움 위 글자색(흰색/먹)도 대비가 큰 쪽으로 고른다.
export const THEME_KEY='jun-desk-theme';
export const DEFAULT_ACCENT='#6B46E5';
// 강조색 고르기 칸(빨강은 방송 중 점에만 쓰므로 넣지 않는다 — 디자인 피드백 "빨강 줄임")
export const ACCENTS=Object.freeze([
 ['#6B46E5','먼치킨 보라'],['#2563EB','바다'],['#0F8A6A','숲'],['#C2387A','벚꽃'],['#B45309','호박'],['#334155','먹'],
]);
export const SEASONS=Object.freeze([
 {id:'spring',name:'봄',accent:'#C2387A',note:'벚꽃 분홍'},
 {id:'summer',name:'여름',accent:'#0B7FAB',note:'바다 파랑'},
 {id:'autumn',name:'가을',accent:'#B45309',note:'단풍 주황'},
 {id:'winter',name:'겨울',accent:'#3B5BA9',note:'눈 오는 밤'},
]);
export const TEXT_SIZES=Object.freeze([['s','작게',0.93],['m','보통',1],['l','크게',1.08],['xl','더 크게',1.16]]);
export const ROUNDS=Object.freeze([['sharp','각지게',0.5],['soft','보통',1],['round','둥글게',1.5]]);
const HEX=/^#[0-9a-fA-F]{6}$/;

export function cleanTheme(t){
 const o=t&&typeof t==='object'?t:{};
 const season=SEASONS.some(s=>s.id===o.season)?o.season:null;
 return{accent:HEX.test(String(o.accent||''))?String(o.accent).toUpperCase():season?SEASONS.find(s=>s.id===season).accent:DEFAULT_ACCENT,
  text:TEXT_SIZES.some(x=>x[0]===o.text)?o.text:'m',round:ROUNDS.some(x=>x[0]===o.round)?o.round:'soft',season};
}
export const isDefaultTheme=t=>{const c=cleanTheme(t);return c.accent===DEFAULT_ACCENT&&c.text==='m'&&c.round==='soft'&&!c.season;};

// 색 계산(WCAG 상대 휘도)
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const hex=a=>'#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('').toUpperCase();
const lin=v=>{v/=255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4;};
export const luminance=h=>{const[r,g,b]=rgb(h).map(lin);return 0.2126*r+0.7152*g+0.0722*b;};
export const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return(Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);};
const mix=(a,b,t)=>hex(rgb(a).map((v,i)=>v+(rgb(b)[i]-v)*t));
// 바탕 위에서 4.5:1 이 될 때까지 먹/흰색 쪽으로 섞는다
export function readableOn(color,bg,{min=4.5}={}){
 if(contrast(color,bg)>=min)return color;
 const toward=luminance(bg)>0.4?'#000000':'#FFFFFF';
 for(let t=0.05;t<=1;t+=0.05){const c=mix(color,toward,t);if(contrast(c,bg)>=min)return c;}
 return toward;
}
// 채움 위 글자: 흰색이 4.5:1 이상이면 흰색, 아니면 먹
export const inkOnFill=fill=>contrast('#FFFFFF',fill)>=4.5?'#FFFFFF':'#15171C';

// tokens.css 위에 덧씌울 CSS(밝게·어둡게 따로 — 무게 (0,3,1) 로 tokens 의 (0,1,1)·(0,2,1) 을 이긴다)
const SEL=':is(.manager-app,.studio-app,.card-window,.cue-window,.mini-bar)';
const BASE_TEXT={'--text-xs':12,'--text-sm':13,'--text-md':14,'--text-lg':16,'--text-xl':20,'--text-2xl':24,'--text-3xl':30,'--text-cap':12,'--text-ui':13,'--text-chat':14,'--text-head':15,'--text-lcd':22};
const BASE_RADIUS={'--radius-sm':6,'--radius':12,'--radius-md':12,'--radius-lg':18,'--radius-xl':20,'--radius-ctl':6};
export function themeCss(t){
 const c=cleanTheme(t);
 if(isDefaultTheme(c))return'';
 const scale=TEXT_SIZES.find(x=>x[0]===c.text)[2],rs=ROUNDS.find(x=>x[0]===c.round)[2];
 // 작게라도 읽는 글 12px 아래로는 내리지 않는다(tokens.css 기준)
 const size=Object.entries(BASE_TEXT).map(([k,v])=>`${k}:${Math.max(12,Math.round(v*scale))}px`).join(';');
 const round=Object.entries(BASE_RADIUS).map(([k,v])=>`${k}:${Math.round(v*rs)}px`).join(';');
 const fill=readableOn(c.accent,'#FFFFFF',{min:3}),onFill=inkOnFill(fill);
 const lightInk=readableOn(c.accent,'#FFFFFF'),darkInk=readableOn(mix(c.accent,'#FFFFFF',0.45),'#1A1D23');
 const light=`--accent:${lightInk};--blue:${lightInk};--design-focus:${lightInk};--switch-on:${fill};--go:${fill};--on-go:${onFill};--accent-fill:${fill};--on-accent-fill:${onFill};--design-on-accent:${onFill};--acc-ink:${lightInk};--sel-ink:${lightInk};--sel-line:${lightInk};--go-ink:${lightInk};--jb-q-ink:${lightInk};--accent-wash:${c.accent}14;--blue-soft:${mix(c.accent,'#FFFFFF',0.9)};--acc-soft:${mix(c.accent,'#FFFFFF',0.9)};--go-soft:${mix(c.accent,'#FFFFFF',0.9)};--jb-q:${mix(c.accent,'#FFFFFF',0.9)}`;
 const dark=`--accent:${darkInk};--blue:${darkInk};--design-focus:${darkInk};--switch-on:${fill};--go:${fill};--on-go:${onFill};--accent-fill:${fill};--on-accent-fill:${onFill};--design-on-accent:${onFill};--acc-ink:${darkInk};--sel-ink:${darkInk};--sel-line:${darkInk};--go-ink:${darkInk};--jb-q-ink:${darkInk};--accent-wash:${c.accent}24;--blue-soft:${mix(c.accent,'#1A1D23',0.75)};--acc-soft:${mix(c.accent,'#1A1D23',0.75)};--go-soft:${mix(c.accent,'#1A1D23',0.75)};--jb-q:${mix(c.accent,'#1A1D23',0.75)}`;
 return`body.mk-custom${SEL}{${size};${round}}\nbody.mk-custom:not([data-theme=on])${SEL}{${light}}\nbody.mk-custom[data-theme=on]${SEL}{${dark}}`;
}

export function readTheme(store=globalThis.localStorage){try{return cleanTheme(JSON.parse(store?.getItem(THEME_KEY)||'null'));}catch{return cleanTheme(null);}}
export function saveTheme(t,store=globalThis.localStorage){const c=cleanTheme(t);try{if(isDefaultTheme(c))store?.removeItem(THEME_KEY);else store?.setItem(THEME_KEY,JSON.stringify(c));}catch{}applyTheme(c);return c;}
export function applyTheme(t=readTheme(),doc=globalThis.document){
 if(!doc?.head)return;
 const css=themeCss(t);
 let el=doc.getElementById('mk-desk-theme');
 if(!css){el?.remove();doc.body?.classList.remove('mk-custom');return;}
 if(!el){el=doc.createElement('style');el.id='mk-desk-theme';doc.head.append(el);}
 el.textContent=css;doc.body?.classList.add('mk-custom');
}
// 화면을 열 때 한 번 + 다른 창에서 바꾸면 바로
export function watchTheme(win=globalThis.window){
 applyTheme();
 win?.addEventListener?.('storage',e=>{if(e.key===THEME_KEY||e.key===null)applyTheme();});
}

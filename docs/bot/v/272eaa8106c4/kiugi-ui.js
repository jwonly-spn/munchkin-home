// 키우기 화면(방송 관리 창 › 키우기 — 2026-10-07, 2026-11-05 부터 자기 메뉴 묶음·왼쪽 줄 단추).
// 2027-01-01 시즌 2 "몬스터 영토전"을 모두 걷어냈다(보스·지도 · 보스전 보기 · 청취자 몬스터 · 도감 · 사탕·젤리 대결 · 명령어 상자).
//  남은 것: 키우기 켜고 끄기 · 키우기 이름 · 키우기.com(올리기 상태 · 아이디 금지어). 시즌이 없으면 "다음 시즌을 준비하고 있어요." 한 줄.
// 엔진: /api/bot/f/kiugi/state. 설정 저장은 다른 기능 화면과 같은 길(api('settings', {group:'kiugiSettings'})).
import {switchHtml as headSwitchHtml,dockSwitch} from './board-kit.js';
import {tipHtml,wireCalm} from './calm-ui.js';
import {kiugiNameText} from './manager-note.js';

const STYLE_ID='kiugi-ui-style';
const CSS=`
.kg-page{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;max-width:1080px;font-size:15px;color:var(--ink);word-break:keep-all;overflow-wrap:break-word}
/* 화면은 한 칸으로 위에서 아래로 쌓는다(방송 관리 창의 예전 nav 규칙이 탭 줄을 둘째 칸으로 밀지 않게 — 2026-10-08) */
.kg-page>*{grid-column:1/-1;grid-row:auto;align-self:start;min-width:0}
.kg-page>[data-kg=onoff]:empty{display:none}
.kg-page>[data-kg=body]{display:grid;grid-template-columns:minmax(0,1fr);gap:14px}
.kg-page [hidden]{display:none!important}
.kg-card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:18px 20px;min-width:0}
.kg-card h2{margin:0 0 6px;font-size:18px;font-weight:800}
.kg-sub{margin:0;color:var(--muted);font-size:14px;line-height:1.55}
.kg-banner{padding:12px 14px;border-radius:12px;background:var(--blue-soft);color:var(--ink);font-size:15px;line-height:1.5;margin:0}
.kg-pills{display:flex;flex-wrap:wrap;gap:6px}
.kg-pill{display:inline-flex;align-items:center;min-height:28px;padding:3px 10px;border-radius:99px;background:var(--soft);color:var(--muted);font-size:13px;font-weight:700}
.kg-pill.on{background:var(--accent-soft,var(--blue-soft));color:var(--accent)}
.kg-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px}
.kg-page .kg-btn{min-height:38px;padding:7px 14px;border:1px solid var(--btn-line,var(--line));border-radius:10px;background:var(--btn-bg,var(--surface));color:var(--btn-ink,var(--ink));font-weight:700;cursor:pointer}
.kg-page .kg-btn.primary{background:var(--accent);border-color:var(--accent);color:var(--on-accent,#fff)}
.kg-page .kg-btn.small{min-height:30px;padding:4px 10px;font-size:13px}
.kg-page .kg-btn:disabled{opacity:.5;cursor:default}
.kg-field{display:grid;gap:6px;align-content:start}
.kg-field label{font-weight:700}
.kg-field input,.kg-field textarea{min-height:38px;padding:7px 10px;border:1px solid var(--field-line,var(--line));border-radius:10px;background:var(--surface);color:var(--ink);font:inherit}
`;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n||0).toLocaleString('ko-KR');
const day=ms=>Number.isFinite(Number(ms))&&ms?new Date(Number(ms)).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric'}):'';
function injectStyle(){if(typeof document==='undefined'||document.getElementById(STYLE_ID))return;const s=document.createElement('style');s.id=STYLE_ID;s.textContent=CSS;document.head.append(s);}
// 방송 공지에 적을 키우기 사이트 이름(2026-10-10 — 한글 주소)
export const KIUGI_SITE_TEXT='키우기.com';
// 키우기 사이트 올리기 다리(봇 프로그램 본체). 통합판·브라우저에는 없다.
// 무무 놀이 안(manager.html 끼워 넣기 — 2026-12-18)은 바깥 무무 창의 다리를 쓴다(같은 주소라 parent 를 읽을 수 있다)
const outerWindow=()=>{try{return window.parent!==window?window.parent:null;}catch{return null;}};
const fanpageBridge=()=>{if(typeof window==='undefined')return null;for(const w of [window,outerWindow()]){try{const f=w?.studioWindow?.kiugiFanpage;if(typeof f==='function')return f;}catch{}}return null;};
// 키우기 사이트 주소: https, 또는 인증서가 나오기 전 임시로 http 키우기.com(desktop/kiugi-fanpage.cjs siteBase 와 같은 규칙)
const SLUG_URL=/^(?:https:\/\/[^\s"'<>]+|http:\/\/(?:www\.)?xn--ok0bp87bn6g\.com)\/k\/[a-hjkmnp-z2-9]{8}$/;
// 퓨니코드 한 칸(xn--…)을 글자로(RFC 3492 풀기 — 화면이 브라우저라 node:url 을 쓸 수 없다). 모양이 틀리면 받은 그대로. (추억앨범 화면도 쓴다)
export function punyLabel(label){
 const raw=String(label??'');if(!/^xn--/i.test(raw))return raw;
 const input=raw.slice(4).toLowerCase(),BASE=36,TMIN=1,TMAX=26,out=[];
 const d=input.lastIndexOf('-');if(d>0)for(const ch of input.slice(0,d)){if(ch.charCodeAt(0)>=0x80)return raw;out.push(ch.charCodeAt(0));}
 const adapt=(delta,count,first)=>{delta=first?Math.floor(delta/700):delta>>1;delta+=Math.floor(delta/count);let k=0;while(delta>((BASE-TMIN)*TMAX)>>1){delta=Math.floor(delta/(BASE-TMIN));k+=BASE;}return k+Math.floor((BASE-TMIN+1)*delta/(delta+38));};
 const digit=c=>c>=48&&c<58?c-22:c>=97&&c<123?c-97:BASE;
 let n=128,i=0,bias=72;
 for(let p=d>0?d+1:0;p<input.length;){
  const old=i;let w=1;
  for(let k=BASE;;k+=BASE){if(p>=input.length)return raw;const v=digit(input.charCodeAt(p++));if(v>=BASE)return raw;i+=v*w;const t=k<=bias?TMIN:k>=bias+TMAX?TMAX:k-bias;if(v<t)break;w*=BASE-t;}
  bias=adapt(i-old,out.length+1,old===0);n+=Math.floor(i/(out.length+1));i%=out.length+1;out.splice(i++,0,n);
 }
 try{return String.fromCodePoint(...out);}catch{return raw;}
}
// 화면에 보여 줄 주소: 주소의 이름 칸(호스트)만 글자로. 실제 주소(링크)는 그대로 퓨니코드.
export function displayUrl(url){
 const m=/^(https?:\/\/)([^/?#]+)(.*)$/i.exec(String(url??''));if(!m)return String(url??'');
 return m[1]+m[2].split('.').map(punyLabel).join('.')+m[3];
}
// 본체의 올리기 상태({available,state,message,url,lastAt}) → 화면 한 줄과 주소
export function fanpageStatusView(s){
 if(!s)return{text:'키우기 사이트 올리기는 먼치킨(봇 프로그램)에서 해요.',url:null};
 if(s.available===false)return{text:String(s.message||'키우기 사이트 올리기를 준비하고 있어요.'),url:null};
 const at=Number(s.lastAt),when=Number.isFinite(at)&&at>0?new Date(at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric',hour:'numeric',minute:'2-digit'}):'';
 const url=typeof s.url==='string'&&SLUG_URL.test(s.url)?s.url:null;
 const head=s.state==='error'?'마지막 오류: ':'';
 return{text:head+String(s.message||'')+(when?` · 마지막으로 올린 때 ${when}`:'')+(url&&s.state==='off'?' · 지금은 키우기 사이트에서 내려 있어요':''),url,...(url?{display:displayUrl(url)}:{}),error:s.state==='error'};
}
// 시즌 끝 띠(다음 시즌 파일이 있을 때만 — 엔진 state.seasonEnd)
export function seasonEndPill(state){const se=state?.seasonEnd;if(!se||!Number.isInteger(se.daysLeft))return'';return `<span class="kg-pill${se.daysLeft<=7?' on':''}" data-kg="season-end">시즌 끝 ${se.daysLeft?`D-${fmt(se.daysLeft)}`:'D-DAY'}</span>`;}

export async function render({root,api,head,toast,isCurrent=()=>true,changed,saved}){
 injectStyle();
 let state=await api('f/kiugi/state');
 root.innerHTML=(head?head('키우기','키우기를 켜고 끄고, 키우기 이름과 키우기.com 설정을 바꿔요.'):'<h1>키우기</h1>')+'<div class="kg-page"><div data-kg="onoff"></div><div data-kg="siteband"></div><div data-kg="banner"></div><div data-kg="body"></div></div>';
 const page=root.querySelector('.kg-page'),body=page.querySelector('[data-kg=body]');
 let dirty=false,stopped=false,busy=false,onoffKey='',timer=null;
 const mark=()=>{if(!dirty){dirty=true;changed?.();}};
 const clean=()=>{if(dirty){dirty=false;saved?.();}};
 const reload=async()=>{state=await api('f/kiugi/state');};
 const save=async patch=>{const value={...state.settings,...patch};await api('settings',{group:'kiugiSettings',value,groupRevisions:{kiugiSettings:state.version}});await reload();clean();paintHead();};
 const run=async(fn,done)=>{if(busy)return;busy=true;try{await fn();if(done)toast(typeof done==='function'?done():done);}catch(e){toast(e.message);}finally{busy=false;}};
 const syncSite=async()=>{const bridge=fanpageBridge();if(!bridge)return null;try{return await bridge('sync');}catch(e){return{state:'error',message:e.message};}};
 function paintHead(){
  const on=state.enabled,key=String(on);
  if(key!==onoffKey){onoffKey=key;const box=page.querySelector('[data-kg=onoff]');box.innerHTML=headSwitchHtml('키우기 쓰기',on,{attrs:'data-act="onoff"',hint:'끄면 냥을 주지 않고 채팅 명령어에도 답하지 않아요. 기록은 그대로예요. 누르면 바로 저장돼요.'});
   const sw=box.querySelector('.jf-switch');dockSwitch(root,sw);sw.querySelector('[data-act=onoff]').onclick=()=>run(()=>save({enabled:!on}),on?'키우기를 껐어요. 냥을 주지 않아요.':'키우기를 켰어요.');}
  // 시즌이 없으면 한 줄만. 시즌 중이면 시즌 이름 · 끝나는 날 띠
  const s=state.season,banner=page.querySelector('[data-kg=banner]');
  banner.innerHTML=!s?'<p class="kg-banner">다음 시즌을 준비하고 있어요.</p>'
   :`<div class="kg-pills"><span class="kg-pill on">${esc(s.emoji||'')} 시즌 ${esc(s.name)}</span>${s.extended?'<span class="kg-pill">연장 중 · 다음 시즌 업데이트 전까지</span>':`<span class="kg-pill">${esc(day(s.endsAt))}까지</span>`}${seasonEndPill(state)}${state.enabled?'':'<span class="kg-pill">꺼짐</span>'}</div>`;
 }
 // 키우기 이름 겹침 띠(2026-11-07): 키우기 사이트 올리기가 409(같은 이름을 다른 DJ 가 먼저 씀)로 막혀 있으면 맨 위에. [이름 바꾸기] = 아래 이름 칸으로.
 let siteBandKey='';
 async function paintSiteBand(){
  const bridge=fanpageBridge(),box=page.querySelector('[data-kg=siteband]');if(!box)return;
  let s=null;if(bridge){try{s=await bridge('status');}catch{s=null;}}
  if(stopped)return;
  const on=s?.state==='error'&&s?.conflict===true,key=on?String(s.name||''):'';
  if(key===siteBandKey&&(on?box.firstElementChild:!box.firstElementChild))return;
  siteBandKey=key;
  box.innerHTML=on?`<p class="kg-banner kg-site-conflict" role="alert">${esc(kiugiNameText(s.name||state.name||''))} <button type="button" class="kg-btn small" data-act="rename">이름 바꾸기</button></p>`:'';
  const b=box.querySelector('[data-act=rename]');
  if(b)b.onclick=()=>{const el=body.querySelector('#kg-name');el?.scrollIntoView?.({block:'center'});el?.focus();};
 }
 // ── 설정(키우기 이름 · 키우기.com) ──
 //  키우기.com 올리기는 늘 켜져 있다(2026-11-19 사용자 — 스위치 없음): 올리기 상태 한 줄과 아이디 금지어만
 async function paintSettings(){
  const st=state.settings||{},fp=st.fanpage||{};
  body.innerHTML=`<section class="kg-card"><h2>키우기 이름 ${tipHtml(`청취자 아이디 뒤에 붙는 이름이에요(예: 밤톨#${state.name}). 띄어쓰기 없이 한글·영문·숫자 8자까지.`)}</h2>
   <div class="kg-field" style="max-width:360px"><label for="kg-name">이름</label><input id="kg-name" maxlength="8" value="${esc(state.name)}" autocomplete="off"></div>
   <div class="kg-actions"><button type="button" class="kg-btn primary" data-act="save-name">이름 저장</button><span class="kg-sub" data-kg="status"></span></div></section>
   <section class="kg-card"><h2>키우기.com ${tipHtml('청취자가 만든 아이디가 저절로 올라가요. 스푼 닉네임은 올리지 않아요.')}</h2>
   <p class="kg-sub" data-kg="site-status"></p>
   <div class="kg-field" style="margin-top:12px"><label for="kg-banned">아이디 금지어 ${tipHtml(`기본 금지어 ${fmt(state.bannedDefaultCount)}개는 늘 막아요. 더 막을 낱말을 띄어쓰기나 쉼표로 적어 주세요.`)}</label><textarea id="kg-banned" rows="2">${esc((fp.bannedWords||[]).join(' '))}</textarea></div>
   <div class="kg-actions"><button type="button" class="kg-btn" data-act="save-banned">금지어 저장</button></div></section>`;
  wireCalm(body);
  const name=body.querySelector('#kg-name'),status=body.querySelector('[data-kg=status]');
  name.oninput=()=>{mark();status.textContent='저장하지 않은 변경이 있어요';};
  body.querySelector('[data-act=save-name]').onclick=()=>run(async()=>{await save({character:{name:name.value.trim()||'DJ'}});await paintSettings();
   const s=await syncSite();if(s?.state==='error')throw Error('이름은 저장했어요. 키우기 사이트에는 올리지 못했어요: '+String(s.message||''));},'키우기 이름을 저장했어요.');
  body.querySelector('[data-act=save-banned]').onclick=()=>run(async()=>{const words=body.querySelector('#kg-banned').value.split(/[\s,，、]+/).filter(Boolean);await save({fanpage:{...fp,bannedWords:words}});await paintSettings();},'아이디 금지어를 저장했어요.');
  const bridge=fanpageBridge(),box=body.querySelector('[data-kg=site-status]');
  let s=null;if(bridge){try{s=await bridge('status');}catch{s=null;}}
  if(stopped||!box.isConnected)return;
  const v=fanpageStatusView(bridge?s:null);box.innerHTML=esc(v.text)+(v.url?` · <a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.display||v.url)}</a>`:'');
 }
 paintHead();void paintSettings().catch(e=>toast(e.message));void paintSiteBand();
 // 시즌 띠·이름 겹침 띠는 30초마다 다시
 timer=setInterval(async()=>{if(stopped||!isCurrent()){clearInterval(timer);stopped=true;return;}if(busy||dirty)return;try{await reload();paintHead();void paintSiteBand();}catch{}},30000);
 return()=>{stopped=true;if(timer)clearInterval(timer);};
}

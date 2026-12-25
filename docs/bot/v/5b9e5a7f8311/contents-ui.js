// 방송 종류별 설정(예전 이름 콘텐츠별 설정) page: one set of bot settings per broadcast kind, switched in one click.
// 2026-11-07 화면 정리: 설명은 제목 옆 ⓘ, 줄마다 단추 글자를 짧게(바꾸기 · 이름 · 지우기는 떨어뜨려), "어떻게 쓰나요?"는 접는 칸.
import {tip,enterKey} from './calm-ui.js';
import {onPhone} from './where-saved.js';
// DJ 키우기 이벤트(엔진 content-profiles KIUGI_EVENTS 와 같은 이름) — 콘텐츠마다 켜고 끈다(2026-10-16 · 2026-11-15 시즌 2: 트릭 오어 트릿·펫 잡기는 시즌 1 과 함께 없앰)
export const KIUGI_EVENT_LABELS=Object.freeze([['bet','사탕·젤리 대결']]);
// 시즌 1 에만 있던 이벤트. 저장값은 두고 화면에는 그리지 않는다(2026-12-21 지원 님 "사탕젤리는 시즌1이고 시즌2부턴 없잖아")
const SEASON1=new Set(['bet']);
const eul=w=>{const c=String(w).charCodeAt(String(w).length-1);return c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28?'을':'를';};
export async function renderContents({root,api,escape,head,toast,isCurrent}){
 // 봇 프로그램에는 산책이 없다(월간랭크는 2026-10-08 모든 판에서 뺐다).
 const bot=globalThis.junApp?.program==='bot'||(typeof document!=='undefined'&&document.body?.dataset?.program==='bot');
 if(typeof document!=='undefined'&&document.head&&!document.querySelector('link[data-st-css]')){const link=document.createElement('link');link.rel='stylesheet';link.href='/bot/v/5b9e5a7f8311/settings.css';link.dataset.stCss='1';document.head.append(link);}
 let howOpen=null,armed={id:null,at:0};
 const paint=async()=>{
  let data;try{data=await api('contents');}catch(e){root.innerHTML=head('방송 종류별 설정')+`<section class="panel error">${escape(e.message)}</section>`;return;}
  if(!isCurrent())return;
  const rows=Array.isArray(data?.profiles)?data.profiles:[];
  howOpen??=rows.length===0;
  const fold=root.querySelector('#content-how');if(fold)howOpen=fold.open;
  // 키우기 이벤트 칸(2026-10-16 사용자 "키우기 이벤트 켜고 끄기를 방송 종류별 설정에서도"): 이 판에 DJ 키우기가 있을 때만(엔진이 kiugi 를 보낼 때)
  const kiugi=KIUGI_EVENT_LABELS.some(([key])=>!SEASON1.has(key))&&rows.some(p=>p.kiugi&&typeof p.kiugi==='object');
  // 시즌마다 바뀌는 이벤트 이름(엔진 kiugiLabels — 트릭 오어 트릿 → 시즌 2 산타의 선물 자루 등, 2026-10-20)
  const named=Object.fromEntries(Object.entries(data?.kiugiLabels&&typeof data.kiugiLabels==='object'?data.kiugiLabels:{}).filter(([k,v])=>typeof v==='string'&&v.trim()&&KIUGI_EVENT_LABELS.some(([key])=>key===k)).map(([k,v])=>[k,v.trim().slice(0,20)]));
  const labels=KIUGI_EVENT_LABELS.filter(([key])=>!SEASON1.has(key)).map(([key,label])=>[key,named[key]||label]);
  // 방송판 장면(2026-10-25 — 엔진이 scenes 를 보낼 때만): 이 방송 종류로 바꾸면 방송 상황판 장면도 이것으로
  //  휴대폰(먼치킨 모바일)엔 방송 상황판·송출 봇 칸이 없다 — 장면 칸·안내 줄을 그리지 않는다(2026-12-12)
  const phone=onPhone(),scenes=!phone&&Array.isArray(data?.scenes)?data.scenes.filter(s=>s&&typeof s.id==='string'):null;
  const sceneCell=p=>`<td><select data-scene="${escape(p.id)}" aria-label="${escape(p.name)} 방송판 장면"><option value="">바꾸지 않기</option>${scenes.map(s=>`<option value="${escape(s.id)}"${p.scene===s.id?' selected':''}>${escape(s.name)}</option>`).join('')}</select></td>`;
  root.innerHTML=head('방송 종류별 설정')+
   `<section class="panel cg-page cg-contents"><div class="panel-head"><h2>내 방송 종류</h2><span class="muted">${rows.length} / 12개</span></div>
   ${rows.length?`<div class="table-wrap"><table><thead><tr><th>방송 종류</th><th>애청지수</th>${kiugi?'<th>키우기 이벤트</th>':''}${scenes?'<th title="이 방송 종류로 바꾸면 방송 상황판 장면도 함께 바뀌어요">방송판 장면</th>':''}<th>관리</th></tr></thead><tbody>${rows.map(p=>`<tr>
    <td><b>${escape(p.name)}</b> ${p.active?'<span class="pill">지금 쓰는 중</span>':''}</td>
    <td><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-act="${escape(p.id)}" ${p.actEnabled?'checked':''}> ${p.actEnabled?'켜짐':'꺼짐'}</label></td>
    ${kiugi?`<td>${labels.map(([key,label])=>`<label style="display:flex;gap:6px;align-items:center;white-space:nowrap"><input type="checkbox" data-kiugi="${escape(p.id)}" data-event="${key}" ${p.kiugi?.[key]!==false?'checked':''}> ${escape(label)}</label>`).join('')}</td>`:''}
    ${scenes?sceneCell(p):''}
    <td><div class="cg-row-acts">${p.active?'<span class="calm-tag ok">쓰는 중</span>':`<button class="cg-go" data-switch="${escape(p.id)}" title="이 방송 종류로 바꾸기">바꾸기</button>`}<button class="cg-quiet" data-rename="${escape(p.id)}">이름 바꾸기</button>${p.active?'':`<span class="calm-spacer"></span><button class="cg-quiet cg-danger" data-delete="${escape(p.id)}">${armed.id===p.id&&Date.now()-armed.at<5000?'한 번 더 누르면 지워요':'지우기'}</button>`}</div></td></tr>`).join('')}</tbody></table></div>`:'<p class="muted">아직 방송 종류가 없어요. 아래에서 첫 방송 종류를 만들면 지금 설정이 "기본"으로 저장돼요.</p>'}
   <div class="toolbar"><input id="content-name" maxlength="20" placeholder="새 방송 종류 이름 (예: 노래 방송)" aria-label="새 방송 종류 이름"><button id="content-create" class="primary">새 방송 종류 만들기</button></div></section>
   <details class="calm-fold plain" id="content-how"${howOpen?' open':''}><summary>어떻게 쓰나요?</summary><div class="calm-fold-body"><ol class="muted" style="line-height:1.8;margin:0;padding-left:20px">
    <li>지금 설정이 첫 방송 종류(기본)가 돼요. 새 방송 종류를 만들면 지금 설정을 복사해서 시작해요.</li>
    <li>방송 종류를 고른 뒤 입장·감사 인사, 단축 명령어, ${phone?'':'효과음·TTS, '}${bot?'룰렛·운세':'룰렛·산책·운세'} 설정을 그 방송 종류에 맞게 바꿔 주세요.</li>
    <li>방송 중에도 다른 방송 종류를 누르면 봇 설정이 한 번에 바뀌어요. 바꾸기 직전 설정은 원래 방송 종류에 저절로 저장돼요.</li>
    ${scenes?'<li>방송판 장면을 고르면 그 방송 종류로 바꿀 때 방송 상황판(과 송출 봇 칸) 장면도 함께 바뀌어요. 장면은 방송 상황판의 [칸 고르기]에서 만들어요.</li>':''}
   </ol><p class="muted">청취자 기록(애청지수 레벨·경험치, 통장 잔액, 룰렛권)은 방송 종류와 상관없이 하나로 이어져요. 애청지수는 방송 종류마다 켜고 끌 수만 있어요.${kiugi?` DJ 키우기는 이벤트(${escape(labels.map(([,label])=>label).join('·'))}) 켜고 끄기만 방송 종류마다 따로예요. 키우기 켜기·키우기 이름·키우기 사이트·보스 중계와 청취자 냥·몬스터는 하나로 이어져요.`:''}</p></div></details>`;
  {const h=root.querySelector('.page-head h1');if(h&&!h.querySelector('.calm-tip'))h.append(tip('노래·수다·게임처럼 방송 종류마다 봇 설정을 따로 두고, 누르면 바로 바뀌어요.','이 화면 설명'));}
  const act=async(body,done)=>{try{await api('contents',body);if(done)toast(done);await paint();window.dispatchEvent(new Event('jun-settings-saved'));}catch(e){toast(e.message);}};
  root.querySelector('#content-create').onclick=()=>{const name=root.querySelector('#content-name').value;void act({action:'create',name},'지금 설정을 복사해 새 방송 종류를 만들었어요.');};
  root.querySelector('#content-name').onkeydown=e=>{if(enterKey(e)){e.preventDefault();root.querySelector('#content-create').click();}};
  root.querySelectorAll('[data-switch]').forEach(b=>b.onclick=()=>{b.disabled=true;void act({action:'switch',id:b.dataset.switch},'방송 종류를 바꿨어요. 봇 설정이 바로 바뀌어요.');});
  // 지우기는 되돌릴 수 없어서 두 번 눌러 확인한다(5초 안에 한 번 더).
  root.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>{const id=b.dataset.delete;if(armed.id!==id||Date.now()-armed.at>=5000){armed={id,at:Date.now()};b.textContent='한 번 더 누르면 지워요';setTimeout(()=>{if(b.isConnected&&!(armed.id===id&&Date.now()-armed.at<5000))b.textContent='지우기';},5100);toast('이 방송 종류의 봇 설정만 지워져요. 청취자 기록은 그대로예요.');return;}armed={id:null,at:0};void act({action:'delete',id},'방송 종류를 지웠어요.');});
  root.querySelectorAll('[data-rename]').forEach(b=>b.onclick=()=>{
   const cell=b.closest('tr').querySelector('td');const old=rows.find(p=>p.id===b.dataset.rename)?.name||'';
   cell.innerHTML=`<input maxlength="20" aria-label="방송 종류 이름" value="${escape(old)}"> <button>저장</button>`;
   const input=cell.querySelector('input'),save=cell.querySelector('button');input.focus();input.select();save.onclick=()=>void act({action:'rename',id:b.dataset.rename,name:input.value},'이름을 바꿨어요.');input.onkeydown=e=>{if(enterKey(e)){e.preventDefault();save.click();}};
  });
  root.querySelectorAll('[data-act]').forEach(c=>c.onchange=()=>void act({action:'activity',id:c.dataset.act,enabled:c.checked},c.checked?'이 방송 종류에서 애청지수를 켰어요.':'이 방송 종류에서 애청지수를 껐어요. 기록은 그대로 남아 있어요.'));
  root.querySelectorAll('[data-kiugi]').forEach(c=>c.onchange=()=>{const label=labels.find(([k])=>k===c.dataset.event)?.[1]||'키우기 이벤트';void act({action:'kiugiEvent',id:c.dataset.kiugi,event:c.dataset.event,enabled:c.checked},`이 방송 종류에서 ${label}${eul(label)} ${c.checked?'켰어요':'껐어요'}.`);});
  root.querySelectorAll('select[data-scene]').forEach(c=>c.onchange=()=>{const s=scenes?.find(x=>x.id===c.value),p=rows.find(x=>x.id===c.dataset.scene);void act({action:'scene',id:c.dataset.scene,scene:c.value||null},s?(p?.active?`방송판 장면을 '${s.name}' 장면으로 바꿨어요. 이 방송 종류로 바꿀 때마다 이 장면이 돼요.`:`이 방송 종류로 바꾸면 방송판이 '${s.name}' 장면이 돼요.`):'이 방송 종류로 바꿔도 방송판 장면은 그대로예요.');});
 };
 await paint();
}

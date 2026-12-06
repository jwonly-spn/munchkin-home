// 통장 · 통장 설정 탭 맨 위 "청취자가 통장으로 바로 쓰기"(2026-11-11 사용자 "통장 메뉴 관리칸에서 청취자가 바로 실드, 펀딩, 룰렛 쓸 수 있게하기를 켜고 끌 수 있게
//  · 펀딩 마이너스 끄는 기능 · 모바일 UI 막 좌우로 왔다갔다 하면서 켜고 끄는 디자인으로 · 기본적으론 전부 켜놔줘").
// 휴대폰처럼 동그라미가 좌우로 미끄러지는 큰 스위치 넷(calm-settings.css .bank-direct):
//  · 룰렛 바로 쓰기   → 룰렛 설정 bankSpinEnabled(룰렛 화면 "통장으로 돌리기"와 같은 칸 — data-roulette-field, 저장할 때 룰렛 설정에 쓴다: manager.js renderBankSettings)
//  · 실드 바로 쓰기   → 통장 설정 directShield     ┐ data-field — 다른 통장 설정 칸과 함께 [저장]으로 저장된다
//  · 펀딩 바로 쓰기   → 통장 설정 directFunding    │
//  · 펀딩 마이너스 허용 → 통장 설정 fundingMinus   ┘ (펀딩 바로 쓰기를 끄면 잠긴다)
// 다른 통장 설정처럼 [저장]을 눌러야 적용된다(바꾸면 저장 줄이 밝아진다). 처음 값은 모두 켜짐(값이 없어도 켜짐).
// view: 엔진 GET bank/direct(저장된 상태로 계산 — 맡는 룰렛·펀딩 수·뽑기판·켜 둔 메뉴 수). 없으면(예전 엔진) 칸만 그리고 미리 보기 줄은 뺀다.
// 이 파일은 화면 조각만 만든다(import 없음 — 시험이 그대로 읽는다).
const on=v=>v!==false&&v!==0&&v!=='0'&&v!=='false';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// 후원 안내 한 줄(통장 모듈 directLine 과 같은 모양)
export const DIRECT_TAIL=' 명령어로 바로 사용하실 수 있어요.';
export const directLineText=cmds=>cmds.length?`👉 ${cmds.join(', ')}${DIRECT_TAIL}`:'';
// 지금 칸 상태(state: roulette·shield·funding·fundingMinus 켜짐)로 안내할 명령(통장 모듈 directCommands 와 같은 차례·조건)
export function previewCommands(state,view){
 const v=view||{},out=[],add=c=>{if(typeof c==='string'&&c.startsWith('!')&&!out.includes(c))out.push(c);};
 if(state.roulette&&v.roulette?.enabled!==false&&v.roulette?.target?.cmd)add(v.roulette.target.cmd);
 if(state.shield)add('!실드');
 if(state.funding&&(Number(v.funding?.plus)>0||state.fundingMinus&&Number(v.funding?.minus)>0))add(v.funding?.cmd||'!펀딩');
 add(v.use?.pick);
 if(Number(v.menus)>0)add('!메뉴판');
 return out;
}
function row({id,attr,checked,icon,title,desc,note='',warn=false,onText,offText,sub=false}){
 return `<label class="bd-row${sub?' bd-sub':''}" for="${id}"><span class="bd-icon" aria-hidden="true">${icon}</span><span class="bd-text"><span class="bd-title">${esc(title)}</span><span class="bd-desc">${esc(desc)}</span>${note?`<span class="bd-note${warn?' warn':''}">${esc(note)}</span>`:''}</span><span class="bd-state" data-on="${esc(onText)}" data-off="${esc(offText)}" aria-hidden="true">${esc(checked?onText:offText)}</span><input id="${id}" class="bd-switch" type="checkbox" role="switch" ${attr}${checked?' checked':''}></label>`;
}
// config: 통장 설정(loaded.config) · roulette: 룰렛 설정 문서({config,revision} — 못 읽었으면 null: 룰렛 칸을 그리지 않는다) · view: GET bank/direct
export function directPanelHtml({config={},roulette=null,view=null}={}){
 const r=roulette?.config||null,price=Math.max(1,Math.floor(Number(r?.bankSpinPrice)||Number(view?.roulette?.price)||30));
 const target=view?.roulette?.target||null,fCmd=view?.funding?.cmd||'!펀딩',rows=[];
 if(r){
  const note=view&&view.roulette?.enabled===false?['지금은 룰렛이 꺼져 있어서 쉬어요',true]:view&&!target?['지금은 !룰렛 명령어를 쓰는(룰렛권이 있어야 돌리는) 룰렛이 없어서 쉬어요',true]:['룰렛 화면의 "통장으로 돌리기"와 같은 설정이에요',false];
  rows.push(row({id:'bd-roulette',attr:'data-roulette-field="bankSpinEnabled"',checked:r.bankSpinEnabled!==false,icon:'🎡',title:'룰렛 바로 쓰기',desc:`룰렛권이 모자라면 통장에서 1회 ${price.toLocaleString('ko-KR')}스푼씩 빼고 ${target?.cmd||'!룰렛'} 을 돌려요`,note:note[0],warn:note[1],onText:'켜짐 · 바로 돌려요',offText:'꺼짐 · 룰렛권으로만'}));
  // 룰렛 1회 값(2026-11-14 사용자 "룰렛에 1룰렛이 얼마인지 설정하는게 사라졌더라"): 룰렛 화면 "통장으로 돌리기 · 1회에 빼는 통장 스푼"(bankSpinPrice)과 같은 칸 — 저장할 때 룰렛 설정에 쓴다
  rows.push(`<div class="bd-price"><label for="bd-roulette-price">룰렛 1회에 빼는 통장 스푼</label><input id="bd-roulette-price" type="number" min="1" max="1000000" step="1" inputmode="numeric" value="${price}" data-roulette-price=""><span class="muted">스푼</span></div>`);
 }
 rows.push(row({id:'bd-shield',attr:'data-field="directShield"',checked:on(config.directShield),icon:'🛡',title:'실드 바로 쓰기',desc:'!실드 +100 / -100 → 통장에서 100스푼',onText:'켜짐 · 바로 써요',offText:'꺼짐 · DJ만'}));
 const noFunding=view&&!(Number(view.funding?.plus)>0||Number(view.funding?.minus)>0);
 rows.push(row({id:'bd-funding',attr:'data-field="directFunding"',checked:on(config.directFunding),icon:'🎯',title:'펀딩 바로 쓰기',desc:`${fCmd} +100 → 통장에서 100스푼`,note:noFunding?'지금은 진행 중인 펀딩이 없어서 채팅에 안내하지 않아요':'',onText:'켜짐 · 바로 써요',offText:'꺼짐 · DJ만'}));
 rows.push(row({id:'bd-minus',attr:'data-field="fundingMinus"',checked:on(config.fundingMinus),sub:true,icon:'➖',title:'펀딩 마이너스 허용',desc:`끄면 청취자는 ${fCmd} +수량 만 써요 (DJ 는 그대로)`,note:'메뉴판의 "펀딩 감소" 메뉴는 따로예요',onText:'켜짐 · + 와 −',offText:'꺼짐 · + 만'}));
 const preview=view?`<div class="bd-preview"><span class="bd-preview-label">후원이 들어오면 채팅에 이렇게 알려요</span><output id="bd-line" class="bd-line" aria-live="polite"></output></div>`:'';
 return `<section class="panel bank-direct" id="bank-direct"><div class="bd-head"><h2>청취자가 통장으로 바로 쓰기</h2><p class="muted">후원해 둔 통장 스푼으로 메뉴 없이 채팅에서 바로 써요. 끄면 그 명령은 DJ만 쓰고 청취자 통장에서는 빠지지 않아요. 바꾼 뒤 [저장]을 눌러 주세요.</p></div><div class="bd-list" role="group" aria-label="청취자가 통장으로 바로 쓰기">${rows.join('')}</div>${preview}</section>`;
}
// 칸을 움직이면: 상태 글자 · 마이너스 칸 잠금 · 미리 보기 줄. root 안의 #bank-direct 에 붙인다.
export function wireDirectPanel(root,view){
 const box=root?.querySelector?.('#bank-direct');if(!box)return;
 const get=id=>box.querySelector('#'+id);
 const paint=()=>{
  for(const input of box.querySelectorAll('.bd-switch')){const s=input.closest('.bd-row')?.querySelector('.bd-state');if(s)s.textContent=input.checked?s.dataset.on:s.dataset.off;}
  // 룰렛 1회 값을 바꾸면 설명 줄의 "1회 n스푼"도 바로 바뀐다
  const price=get('bd-roulette-price'),desc=get('bd-roulette')?.closest('.bd-row')?.querySelector('.bd-desc'),n=Math.floor(Number(price?.value));
  if(price&&desc&&n>=1)desc.textContent=desc.textContent.replace(/1회 [\d,]+스푼/,`1회 ${n.toLocaleString('ko-KR')}스푼`);
  const f=get('bd-funding'),m=get('bd-minus');if(f&&m){m.disabled=!f.checked;m.closest('.bd-row')?.classList.toggle('bd-locked',!f.checked);}
  const line=get('bd-line');if(!line)return;
  const r=get('bd-roulette'),state={roulette:r?r.checked:view?.switches?.roulette!==false,shield:Boolean(get('bd-shield')?.checked),funding:Boolean(f?.checked),fundingMinus:Boolean(m?.checked)};
  line.textContent=directLineText(previewCommands(state,view))||'안내할 명령이 없어요 (채팅에 이 줄은 나오지 않아요)';
 };
 box.addEventListener('change',paint);box.addEventListener('input',paint);paint();
}
// 통장 화면 머리말 한 줄: 청취자가 그 스푼으로 바로 쓰는 명령(저장된 스위치 기준). e: 글자 지키기
export function directHeadHtml(view,e=esc){
 const s=view?.switches||{},list=[];
 if(s.roulette!==false&&view?.roulette?.enabled!==false&&view?.roulette?.target?.cmd)list.push(`<code>${e(view.roulette.target.cmd)}</code>`);
 if(s.shield!==false)list.push('<code>!실드 +100</code>');
 if(s.funding!==false)list.push(`<code>${e(view?.funding?.cmd||'!펀딩')} +100</code>`);
 list.push('<code>!메뉴판</code>(<code>!메뉴 번호 [개수]</code>)');
 const off=[s.roulette===false?'룰렛':'',s.shield===false?'실드':'',s.funding===false?'펀딩':''].filter(Boolean);
 return `청취자는 그 스푼으로 바로 ${list.join(' · ')} 을 쓸 수 있어요.${off.length?` 바로 쓰기를 꺼 둔 것: ${off.join('·')} (통장 설정 탭).`:''}`;
}

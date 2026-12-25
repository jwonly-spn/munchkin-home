import {lidHtml,recordTagOf} from './listener-id.js';
// 2026-11-07 화면 정리: 설명은 제목 옆 ⓘ, "룰렛 · 확률" 탭은 보상·확률 표를 먼저 보이고 이 룰렛의 이름·명령어 등은 "⚙ 이 룰렛 설정" 접는 칸(처음엔 닫힘, 이 PC 에 기억), 긴 안내는 한 줄(누르면 다 보임).
//  시험이 import 없이 이 파일을 읽으므로 calm-ui.js(ⓘ)는 화면에서만 늦게 불러 붙인다.
// 켜진 항목의 확률 합계를 한 줄로(2026-12-18 지원 님 "DJ눈에는 총 합 확률이 10%로 보여도 알아서 프로그램은 알아서 그걸 100%로 생각하고 돌려야지"):
//  "100%" · "10% · 비율대로 나눠서 돌려요" — 합이 100이 아니어도 틀린 것이 아니다(각 항목은 자기 확률 ÷ 합계로 뽑힌다). 0%만 뽑을 것이 없다고 알린다.
export function probabilityText(total){const t=Number(Number(total||0).toFixed(4));return t<=0?'0% · 모두 같은 확률로 뽑아요':Math.abs(t-100)<=.001?'100%':`${t}% · 비율대로 나눠서 돌려요`;}
// 지운 룰렛을 가리키는 칸(고르기 칸에 남겨 보여 준다)
export const DELETED_ROULETTE_LABEL='지운 룰렛 · 다시 골라 주세요';
// 룰렛 하나를 지울 때 바뀌는 것(2026-10-09 사용자 "룰렛 삭제가 안 되는데 기본 룰렛 같은 거 삭제되게"):
//  다른 룰렛·깜짝찬스에서 이 룰렛권을 주던 칸 → '보상 없음', 누적 보너스가 이 룰렛권이면 남은 첫 룰렛(대박 말고)으로, 후원 대상이면 비움.
//  rows·surprise·config 를 그 자리에서 고치고, 되돌리기(undo)와 확인 창에 쓸 목록을 돌려준다. 청취자가 가진 룰렛권·기록은 건드리지 않는다.
export function deleteRoulette({rows,surprise,config,index,isJackpot=()=>false}){
 const r=rows[index];if(!r)return null;
 const changed=[],undo=[];
 rows.splice(index,1);
 for(const other of rows)for(const item of other.items||[])if(item?.reward?.type==='ticket'&&item.reward.targetRouletteId===r.id){changed.push(`${other.name} › ${item.name}`);undo.push([item,item.reward]);item.reward={type:'none',amount:0,targetRouletteId:''};}
 for(const item of surprise||[])if(['ticket','refund'].includes(item?.reward?.type)&&item.reward.targetRouletteId===r.id){changed.push(`깜짝찬스 › ${item.name}`);undo.push([item,item.reward]);item.reward={type:'none',amount:0,targetRouletteId:''};}
 const before={bonusRewardRouletteId:config.bonusRewardRouletteId,donationTargetRouletteId:config.donationTargetRouletteId};let bonusTo=null;
 if(config.bonusRewardRouletteId===r.id){const next=rows.find(x=>!isJackpot(x.id))||null;config.bonusRewardRouletteId=next?.id||'';bonusTo=next;}
 if(config.donationTargetRouletteId===r.id)config.donationTargetRouletteId='';
 const restore=()=>{if(rows.includes(r))return false;rows.splice(Math.min(index,rows.length),0,r);for(const [item,reward]of undo)item.reward=reward;Object.assign(config,before);return true;};
 return{roulette:r,changed,bonusChanged:before.bonusRewardRouletteId===r.id,bonusTo,restore};
}
export async function renderRoulette({root,api,escape:e,num,head,saveBar,changed,toast,isCurrent,onSaved,ask=null}){
 const [loaded,options]=await Promise.all([api('modules/roulette'),api('roulette/options')]);if(!isCurrent())return;
 if(typeof document!=='undefined'&&document.head&&!document.querySelector?.('link[data-st-css]')){const link=document.createElement('link');link.rel='stylesheet';link.href='/bot/v/966b41f715cb/settings.css';link.dataset.stCss='1';document.head.append(link);}
 const config=structuredClone(loaded.config);
 const definitions=value=>{
  if(!root.closest?.('body.bot-new'))return JSON.parse(value);
  try{const list=JSON.parse(value);if(Array.isArray(list))return list;}catch{}
  throw Error('룰렛 설정을 읽지 못했어요. 기존 설정을 확인한 뒤 다시 열어 주세요.');
 };
 const rows=definitions(config?.rouletteDefinitions),surprise=definitions(config.surpriseDefinitions||JSON.stringify(options.surprise));
 let revision=loaded.revision,tab='items',selected=0,edited=false,saving=false,page=1,q='',serial=0,detailRequest=0,onlyOn=false,flash=null,seq=0;
 const get=k=>config[k]??options.defaults[k],touch=()=>{edited=true;changed();};
 // 줄마다 붙는 이름표(옮기거나 지워도 그 줄을 다시 찾는다) · 펼쳐 둔 칸
 const ids=new WeakMap(),openFolds=new Set(),uid=row=>{if(!row||typeof row!=='object')return'';if(!ids.has(row))ids.set(row,'i'+(++seq));return ids.get(row);};
 const fold=name=>`data-fold="${e(name)}"${openFolds.has(name)?' open':''}`;
 const input=(attr,label,value,type='text',extra='')=>`<input ${attr} aria-label="${e(label)}" type="${type}" ${type==='checkbox'?(value?'checked':''):`value="${e(value??'')}"`} ${extra}>`;
 const select=(attr,label,value,items,preserveMissing=false)=>{if(preserveMissing&&value&&!items.some(([id])=>id===value))items=[[value,DELETED_ROULETTE_LABEL],...items];return `<select ${attr} aria-label="${e(label)}">${items.map(([v,l])=>`<option value="${e(v)}" ${v===value?'selected':''}>${e(l)}</option>`).join('')}</select>`;};
 const field=(label,body)=>`<label class="field"><span>${e(label)}</span>${body}</label>`,cfg=(key,label,type='checkbox',extra='')=>field(label,input(`data-config="${key}"`,label,get(key),type,extra));
 const table=(headers,body)=>`<div class="table-wrap roulette-table"><table><thead><tr>${headers.map(h=>`<th>${e(h)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
 const rouletteOptions=()=>rows.map(r=>[r.id,r.name]),kindOptions=[['none','일반·리액션'],['lotto','복권'],['ticket','룰렛권'],['defense','방어권'],['jackpot','보물 조각'],['shield','실드 게이지']];
 // 실드 게이지(2026-10-13): 수량에 +/- 를 적는다(늘리기 10, 줄이기 -10). 다른 보상은 0~1000.
 const amountRange=type=>type==='shield'?'min="-1000" max="1000" step="1"':'min="0" max="1000" step="1"';
 // 보상 목록: 넓은 창에서는 표, 좁은 창에서는 줄마다 두 줄 카드(settings.css). 안쪽 스크롤 칸은 두지 않는다.
 function itemTable(items,mode){const special=mode==='surprise',cell=(role,label,html)=>`<td class="ct-${role}" data-label="${e(label)}">${html}</td>`;return `<div class="st-list${onlyOn?' st-only-on':''}">`+table(['#','보상 이름','확률 (%)','보상 종류','수량','상세 설정','보관','사용','관리'],items.map((r,i)=>{
  // 보관 스위치는 줄에 바로(2026-11-14 — 예전에는 "보관 · 더 보기" 안에 숨어 있어 "윗몸·팔굽혀펴기가 킵이 안 돼요" 제보, 사용자 "3,4,5,7 당장 해" 5번).
  //  켜 두면 그 항목이 나왔을 때 청취자 보관함에 들어간다(보관 수량·추억·즐겨찾기는 "더 보기" 안). 깜짝찬스(special)는 보관할 이름을 "더 보기"에서 정한다.
  const attr=k=>`data-item="${k}" data-index="${i}" data-mode="${mode}"`,label=k=>`${special?'깜짝찬스':'룰렛'} ${k} ${i+1}`,reward=r.reward||{type:'none',amount:0};
  return `<tr data-row="${uid(r)}" class="${r===flash?'st-new':''}${r.enabled===false?' st-off':''}"><td class="ct-num">${i+1}</td>${cell('main','보상 이름',input(attr('name'),label('이름'),r.name,'text','maxlength="80" placeholder="보상 이름"')+`<small data-inferred="${i}" class="muted"></small>`)}${cell('side','확률 (%)',input(attr('probability'),label('확률'),r.probability,'number','min="0" max="100" step="0.01"'))}${cell('chip','보상 종류',select(attr('reward.type'),label('보상'),reward.type,special?[['ticket','룰렛권'],['lotto','복권'],['keep','보관 보상'],['duplicate','보관 보상 복제'],['refund','룰렛권 반환'],['none','보상 없음']]:kindOptions))}${cell('chip','수량',input(attr('reward.amount'),label('수량'),reward.amount??0,'number',special?'min="0" max="1000" step="1"':amountRange(reward.type)))}${cell('chip','상세',`<div class="reward-target" ${reward.type==='ticket'?'':'hidden'}>${field('줄 룰렛권',select(attr('reward.targetRouletteId'),label('대상'),reward.targetRouletteId||'',[['','룰렛 고르기'],...rouletteOptions().filter(([id])=>!special||!isJackpot(id))],true))}</div><div class="reward-pieces" ${!special&&reward.type==='jackpot'?'':'hidden'}>${field('완성에 필요한 조각 수',input(attr('reward.required'),label('필요 조각'),reward.required??3,'number','min="1" max="999" step="1"'))}</div><details ${fold('detail:'+uid(r))}><summary>더 보기</summary><div class="reward-detail">${special?field('보관할 이름',input(attr('reward.keepName'),label('보관 이름'),reward.keepName||'')):field('보관 수량',input(attr('keepAmount'),label('보관 수량'),r.keepAmount??1,'number','min="1" max="999" step="1"'))+field('쓸 때 추억으로 남기기',input(attr('memoryOnUse'),label('추억 기록'),r.memoryOnUse??(r.keep&&reward.type==='none'),'checkbox'))+field('즐겨찾기 허용',input(attr('favoriteAllowed'),label('즐겨찾기'),r.favoriteAllowed??r.keep,'checkbox'))+field('당첨 안내 글',input(attr('resultMessage'),label('안내'),r.resultMessage||'','text','maxlength="180"'))}</div></details>`)}${special?cell('use','보관','<span class="muted">더 보기</span>'):cell('use','보관',input(attr('keep'),label('보관'),!!r.keep,'checkbox','title="켜 두면 이 보상이 나왔을 때 청취자 보관함에 넣어요(!킵으로 확인)"'))}${cell('use','사용',input(attr('enabled'),label('사용'),r.enabled!==false,'checkbox'))}<td class="row-actions"><button type="button" data-up="${i}" data-mode="${mode}" ${i===0?'disabled':''} aria-label="${label('위로')}" title="위로">↑</button><button type="button" data-down="${i}" data-mode="${mode}" ${i===items.length-1?'disabled':''} aria-label="${label('아래로')}" title="아래로">↓</button><button type="button" data-remove-item="${i}" data-mode="${mode}" aria-label="${label('지우기')}">지우기</button></td></tr>`;
 }).join(''))+'</div>';}
 const itemTools=add=>`<div class="toolbar st-roulette-tools"><b id="probability-sum" class="st-sum"></b><span id="jackpot-chance" class="pill"></span><label><input type="checkbox" id="only-on" ${onlyOn?'checked':''}> 켜진 항목만 보기</label><button type="button" id="add-item" style="margin-left:auto">+ ${add}</button></div>`;
 function body(){
  if(tab==='records')return '<div id="roulette-stats" class="stats"></div><section class="panel rb-panel"><div class="panel-head"><h2>청취자가 가진 룰렛권·보관함</h2><button id="reload-roulette">새로고침</button></div><p class="calm-note">줄을 누르면 그 청취자의 룰렛권·보관 보상·보물 조각 수를 고치거나 지울 수 있어요. 왼쪽 칸을 골라 여러 명의 보관함을 한꺼번에 지울 수도 있어요.</p><div class="toolbar"><input id="roulette-search" aria-label="룰렛 청취자 검색" type="search" value="'+e(q)+'" placeholder="닉네임 또는 jl 번호 검색"></div><div id="roulette-records"></div></section>';
  if(tab==='settings')return `<section class="panel"><h2>공통 동작</h2><div class="form-grid">${cfg('enabled','룰렛 쓰기')}${cfg('autoLottoRewards','복권 보상은 바로 주기')}${cfg('delayedPresentation','결과를 뜸 들여 알리기')}${cfg('shortDelayMs','짧게 뜸 들이는 시간 (1000 = 1초)','number','min="0" max="5000"')}${cfg('longDelayMs','길게 뜸 들이는 시간 (1000 = 1초)','number','min="0" max="10000"')}</div><p class="calm-note">후원은 통장에 들어가고, 메뉴판에서 룰렛권을 사서 써요. 후원만으로는 룰렛권을 따로 주지 않아요.</p></section><section class="panel"><h2>통장으로 돌리기 (기본 룰렛 !룰렛)</h2><div class="form-grid">${cfg('bankSpinEnabled','룰렛권이 모자라면 통장 잔액으로 돌리기')}${cfg('bankSpinPrice','1회에 빼는 통장 스푼','number','min="1" max="1000000"')}${cfg('bankSpinMax','한 번에 돌릴 수 있는 횟수 (최대 100)','number','min="1" max="100"')}</div><p class="calm-note">청취자가 <b>!룰렛 10</b>처럼 치면 가진 룰렛권부터 쓰고, 모자란 만큼만 통장에서 1회당 ${Number(get('bankSpinPrice')||30).toLocaleString('ko-KR')}스푼씩 빼요(!룰렛 100 = ${(Number(get('bankSpinPrice')||30)*100).toLocaleString('ko-KR')}스푼). 통장이 모자라면 돌리지 않고 얼마가 필요한지 알려 줘요. 다른 룰렛은 예전처럼 룰렛권만 써요.</p>${bankSpinNote()}</section><section class="panel"><h2>실드 게이지 보상</h2><div class="form-grid">${field('룰렛으로 실드를 뺄 때 0개 아래로 내려가지 않게',input('data-config="shieldFloorZero"','실드 0개 아래 막기',get('shieldFloorZero')!==false,'checkbox'))}</div><p class="calm-note">룰렛 항목의 보상 종류를 <b>실드 게이지</b>로 고르면, 그 항목이 나올 때 방송 실드(!실드)가 수량만큼 저절로 바뀌어요. 늘리려면 <b>10</b>, 줄이려면 <b>-10</b>처럼 적어요.</p></section><section class="panel"><h2>보관함·방어권 명령어</h2><div class="form-grid">${[['keepCommand','보관함 보기'],['keepUseCommand','보관 보상 쓰기'],['jackpotKeepCommand','보물 보기'],['jackpotUseCommand','보물 쓰기'],['favoriteRegisterCommand','즐겨찾기 등록'],['favoriteCommand','즐겨찾기 보기'],['favoriteDeleteCommand','즐겨찾기 지우기'],['defenseCommand','방어권 보기']].map(([k,l])=>cfg(k,l,'text')).join('')}</div></section>`;
  if(tab==='bonus')return `<section class="panel"><h2>누적 보너스</h2><div class="form-grid">${cfg('bonusEnabled','누적 보너스 쓰기')}${cfg('bonusRequiredUses','몇 번 돌리면 줄지','number','min="1" max="100000"')}${field('보너스 종류',select('data-config="bonusRewardType"','보너스 종류',get('bonusRewardType'),[['ticket','룰렛권'],['lotto','복권'],['keep','보관 보상']]))}${field('보너스로 줄 룰렛권',select('data-config="bonusRewardRouletteId"','보너스 룰렛권 대상',get('bonusRewardRouletteId'),rouletteOptions().filter(([id])=>!isJackpot(id)),true))}${cfg('bonusRewardAmount','보너스 수량','number','min="1" max="9999"')}${cfg('bonusKeepName','보너스 보관 이름','text')}${cfg('bonusAnnounceProgress','얼마나 남았는지 알리기')}</div></section><section class="panel"><h2>깜짝찬스</h2><div class="form-grid">${cfg('surpriseEnabled','깜짝찬스 쓰기')}${cfg('surpriseRequiredUses','몇 번 돌리면 열릴지','number','min="1" max="100000"')}${field('횟수를 세는 방법',select('data-config="surpriseScope"','횟수 누적 기준',get('surpriseScope'),[['global','방송 전체를 합쳐서'],['personal','청취자마다 따로']]))}${cfg('surpriseAnnounceProgress','얼마나 남았는지 알리기')}</div><p class="st-hint">누적 보너스와 깜짝찬스로는 대박룰렛권을 주지 않아요.${rows.length?'':' 지금은 룰렛이 없어 누적 보너스·깜짝찬스가 열리지 않아요.'}</p>${itemTools('깜짝찬스 보상 추가')}${itemTable(surprise,'surprise')}</section>`;
  // 룰렛 0개(2026-10-09: 마지막 룰렛도 지울 수 있고, 배포용 새 기록은 룰렛 없이 시작한다)
  if(!rows.length)return '<div class="tabs"><button id="add-roulette">+ 룰렛 추가</button></div><section class="panel"><p class="empty">아직 룰렛이 없어요. <b>+ 룰렛 추가</b>로 만들어 보세요.</p><p class="st-hint">룰렛이 없으면 !룰렛 같은 룰렛 명령어에 답하지 않아요. 미니게임·메뉴판의 룰렛권 보상도 줄 수 없어요.</p></section>';
  const r=rows[selected];return `<div class="tabs">${rows.map((r,i)=>`<button data-roulette="${i}" class="${i===selected?'active':''}">${e(r.name)}${r.active===false?' (꺼짐)':''}</button>`).join('')}<button id="add-roulette" ${rows.length>=10?'disabled':''}>+ 룰렛 추가</button></div><details class="calm-fold rl-fold" ${fold('rl-roulette-settings')}><summary><span><i class="ui-gear" aria-hidden="true"></i>이 룰렛 설정</span><span class="calm-sub">${e((r.aliases||[]).join(', ')||'명령어 없음')} · ${r.active===false?'꺼 둠':'쓰는 중'}</span></summary><div class="calm-fold-body"><div class="form-grid">${field('룰렛 이름',input('data-roulette-field="name"','룰렛 이름',r.name,'text','maxlength="80"'))}${field('부르는 명령어 · 쉼표로 여러 개',input('data-roulette-field="aliases"','룰렛 명령어',(r.aliases||[]).join(', ')))}${field('룰렛권 이름',input('data-roulette-field="ticketName"','룰렛권 이름',r.ticketName||''))}${field('이 룰렛 쓰기',input('data-roulette-field="active"','선택 룰렛 사용',r.active!==false,'checkbox'))}${field('룰렛권이 있어야 돌리기',input('data-roulette-field="requireTicket"','룰렛권 필요',!!r.requireTicket,'checkbox'))}${field('결과를 알리는 방법',select('data-roulette-field="presentation"','룰렛 연출',r.presentation||'instant',[['instant','바로 알리기'],['short','짧게 뜸 들이기'],['long','길게 뜸 들이기']]))}</div><div class="toolbar rl-danger-row"><button type="button" id="remove-roulette" class="danger" title="이 룰렛을 목록에서 지워요(저장해야 적용돼요)">이 룰렛 지우기</button></div></div></details><section class="panel"><div class="panel-head"><div><h2>${e(r.name)} · 보상과 확률</h2><p class="st-hint" style="margin:4px 0 0">꺼 둔 항목은 뽑히지 않아요. 확률 합이 100이 아니어도 각 항목의 비율대로 나눠서 돌려요.</p></div></div>${itemTools('항목 추가')}${itemTable(r.items,'normal')}<p class="calm-note">이름에 ‘복권 N장’이라고 적으면 복권 N장을 주는 보상으로 알아봐요. 보상 종류를 ‘실드 게이지’로 고르면 그 항목이 나올 때 방송 실드가 수량만큼 바뀌어요(늘리기 10 · 줄이기 -10). 청취자가 이미 가진 룰렛권·보관함·보물 조각은 저장해도 바뀌지 않아요.</p></section>`;
 }
 function isJackpot(id){const r=rows.find(r=>r.id===id);return r&&(r.id==='jackpot'||r.name==='대박 룰렛'||r.aliases?.includes('!대박')||r.items.some(i=>i.reward?.type==='jackpot'));}
 function infer(item){if(item.reward?.type==='ticket')return 0;const s=item.name?.normalize('NFKC').trim()||'',m=s.match(/복권\s*([0-9]{1,4})\s*장/);return m&&!/(모으|모아|모을|모으면|쓰면|사용|소모|교환|필요|수집|모으기)/.test(s.slice(m.index+m[0].length))?Math.min(1000,Number(m[1])):0;}
 const itemsNow=()=>tab==='bonus'?surprise:rows[selected]?.items||[];
 // 통장으로 돌리기를 맡는 룰렛(룰렛권이 있어야 돌리고, 번호표가 basic 이거나 !룰렛 명령어를 쓰는 룰렛 — 룰렛 모듈 bankSpinOf 와 같은 기준)
 function bankSpinNote(){const r=rows.find(x=>x.requireTicket&&(x.id==='basic'||(x.aliases||[]).includes('!룰렛')));return r?`<p class="st-hint">지금은 <b>${e(r.name)}</b>이 통장으로 돌리기를 맡아요.</p>`:'<p class="st-hint warn">지금은 !룰렛 명령어를 쓰는(룰렛권이 있어야 돌리는) 룰렛이 없어서 통장으로 돌리기가 쓰이지 않아요. 룰렛 하나의 명령어를 !룰렛으로 정하면 그 룰렛이 맡아요.</p>';}
 // 확률 합계: 목록 위와 저장 줄 두 곳에 바로 보여 준다.
 function totals(){const items=itemsNow(),total=items.filter(i=>i.enabled!==false).reduce((n,i)=>n+Number(i.probability||0),0),ok=total>0,text='확률 합계 '+probabilityText(total),sum=root.querySelector('#probability-sum');if(sum){sum.textContent=text;sum.classList.toggle('error',!ok);if(sum.dataset)sum.dataset.ok=String(ok);}const inBar=root.querySelector('#probability-bar');if(inBar){inBar.textContent=text;if(inBar.dataset)inBar.dataset.ok=String(ok);}const chance=root.querySelector('#jackpot-chance');if(chance){const jackpot=items.filter(i=>i.enabled!==false&&i.reward?.type==='ticket'&&isJackpot(i.reward.targetRouletteId)).reduce((n,i)=>n+Number(i.probability||0),0);chance.textContent='대박룰렛 도전권 '+Number((total>0?jackpot*100/total:0).toFixed(4))+'%';}if(tab==='items')root.querySelectorAll('[data-inferred]').forEach(el=>{const item=items[+el.dataset.inferred],amount=infer(item);el.textContent=shieldHint(item)||(amount?'복권 '+amount+'장으로 줘요':'');});}
 // 이름 아래 작은 글: 실드 게이지면 "나오면 실드 +10" · 이름이 ‘실드 +10’인데 다른 종류면 실드 게이지로 고르라고 알려 준다(저절로 바꾸지 않는다)
 function shieldHint(item){if(!item)return'';const n=Math.trunc(Number(item.reward?.amount)||0);if(item.reward?.type==='shield')return n?`나오면 방송 실드 ${n>0?'+':''}${n}`:'실드 수량을 적어 주세요 (예: 10 · -10)';const m=String(item.name||'').normalize('NFKC').match(/(?:실드|쉴드)\s*([+\-−])\s*([0-9]{1,4})/);return m?`보상 종류를 ‘실드 게이지’로 고르면 실드가 저절로 ${m[1]==='+'?'+':'-'}${m[2]} 돼요`:'';}
 // 청취자 보관함(2026-10-28 사용자 "지우기 단추 넣어서 · 이 화면도 너무 별론데 보기 좋게 · DJ가 갯수 같은거 수정하거나 직접 보관목록 지울 수 있도록 · 지울 때도 하나씩 말고 전부 체크해서 지울 수 있게"):
 //  목록 = 고르는 칸 · 청취자(닉네임·jl 번호) · 룰렛권·보관 보상·보물 조각 수. 줄을 누르면 청취자 창. 위 줄에서 고른 청취자·모두 지우기("지우기"를 적어야 지운다, 고른 것은 쪽을 넘겨도 기억한다).
 //  청취자 창 = 룰렛마다 룰렛권 · 보관 보상 · 보물 조각을 줄마다 숫자 칸으로 고쳐 [저장] · 고른 줄 [고른 것 지우기] · [이 청취자 보관함 지우기].
 //  모두 바로 기록에 쓴다(저장 줄 없음). 엔진이 바꾸기 직전 룰렛 기록을 룰렛 백업 폴더에 남기고, 화면이 본 수가 그 사이 바뀌었으면 고치지 않는다.
 const picked=new Set(),CLEAR_WORD='지우기',QTY_MAX=99999,askNow=o=>(ask||askHere)(o);
 function paintPicked(target){const n=picked.size,label=target.querySelector('#rb-picked'),b=target.querySelector('#rb-remove-picked');if(label)label.textContent=n?`${num(n)}명 골랐어요`:'지울 청취자를 골라 주세요';if(b)b.disabled=!n;}
 function askRemove(target,all,total){
  const box=target.querySelector('#rb-confirm');if(!box)return;const n=all?total:picked.size;if(!n)return;
  const close=()=>{box.hidden=true;box.innerHTML='';};box.hidden=false;
  box.innerHTML=`<b>${all?`전체 ${num(n)}명`:`고른 ${num(n)}명`}의 룰렛 보관함을 지워요.</b><p class="muted">룰렛권·보관 보상·보물 조각·추억이 함께 지워지고, 다음에 룰렛을 돌리면 0에서 다시 쌓여요. 통장 잔액·애청지수·DJ 키우기 같은 다른 기록과 룰렛 설정은 그대로예요.</p><p class="muted">지우기 직전 룰렛 기록을 룰렛 백업에 저절로 남겨 둬요. 방송 중이어도 지울 수 있어요.</p><label class="field"><span>확인하려면 <b>"${CLEAR_WORD}"</b>를 적어 주세요</span><input id="rb-remove-word" aria-label="지우기 확인 글" autocomplete="off" maxlength="10"></label><p id="rb-remove-error" role="alert" class="error"></p><div class="toolbar"><button type="button" class="danger" id="rb-remove-go" disabled>${num(n)}명 지우기</button><button type="button" id="rb-remove-cancel">그만두기</button></div>`;
  const word=box.querySelector('#rb-remove-word'),go=box.querySelector('#rb-remove-go'),error=box.querySelector('#rb-remove-error');word.focus?.();
  word.oninput=()=>{go.disabled=word.value.trim()!==CLEAR_WORD;};box.querySelector('#rb-remove-cancel').onclick=close;
  go.onclick=async()=>{
   if(word.value.trim()!==CLEAR_WORD)return;go.disabled=true;word.disabled=true;error.textContent='';
   try{const r=await api('roulette/remove',all?{all:true,confirm:CLEAR_WORD}:{ids:[...picked],confirm:CLEAR_WORD});picked.clear();if(box.isConnected)close();toast(r.removed?`청취자 ${num(r.removed)}명의 룰렛 보관함을 지웠어요.`:'지울 보관함이 없었어요.');page=1;await records();}
   catch(err){if(!box.isConnected)return;error.textContent=err.message;word.disabled=false;go.disabled=word.value.trim()!==CLEAR_WORD;}
  };
 }
 async function detail(id){const selectedRequest=++detailRequest;try{const data=await api('roulette/user?'+new URLSearchParams({id}));if(selectedRequest!==detailRequest||!isCurrent()||tab!=='records')return;const dialog=document.createElement('dialog');dialog.className='rb-dialog';root.append(dialog);dialog.onclose=()=>dialog.remove();paintDetail(dialog,data);dialog.showModal();}catch(err){if(selectedRequest===detailRequest&&isCurrent()&&tab==='records')toast(err.message);}}
 // 청취자 창 그리기(고친 뒤에는 새로 받은 기록으로 다시 그린다). 룰렛권은 지금 룰렛 모두(0장도 — 새로 줄 수 있게) + 지운 룰렛의 남은 표.
 function paintDetail(dialog,data){
  const owned=new Map((data.ticketRows||[]).map(t=>[String(t.id),Math.max(0,Number(t.qty)||0)]));
  const tickets=[...rows.map(r=>({key:r.id,name:r.ticketName||`${r.name} 룰렛권`,sub:`${r.name}${r.active===false?' · 꺼 둔 룰렛':''}`,qty:owned.get(r.id)||0})),...[...owned].filter(([k,n])=>n>0&&!rows.some(r=>r.id===k)).map(([key,qty])=>({key,name:'지운 룰렛의 룰렛권',sub:'더는 쓸 수 없어요 · 0으로 지울 수 있어요',qty,gone:true}))];
  const keeps=(data.keepRows||[]).filter(k=>Number(k.qty)>0).map(k=>({key:k.key,name:k.name||k.key,sub:k.rouletteName||'',qty:Math.max(0,Number(k.qty)||0)}));
  const pieces=(data.jackpotRows||[]).filter(k=>Number(k.qty)>0).map(k=>({key:k.key,name:k.name||k.key,sub:Number(k.required)>0?`${num(k.required)}조각을 모으면 완성`:'',qty:Math.max(0,Number(k.qty)||0)}));
  const line=(map,r,unit,pick)=>`<li class="rb-line${r.gone?' rb-gone':''}">${pick?`<input type="checkbox" class="rb-pick" data-rb-item="${map}" data-key="${e(r.key)}" aria-label="${e(r.name)} 고르기">`:'<span class="rb-pick"></span>'}<div class="rb-label"><b>${e(r.name)}</b>${r.sub?`<small>${e(r.sub)}</small>`:''}</div><label class="rb-qty"><input type="number" min="0" max="${QTY_MAX}" step="1" inputmode="numeric" data-rb-qty="${map}" data-key="${e(r.key)}" data-was="${r.qty}" value="${r.qty}" aria-label="${e(r.name)} 수"><span>${unit}</span></label></li>`;
  const section=(map,title,list,unit,empty,pick)=>`<section class="rb-sec"><div class="rb-sec-head"><h3>${title}</h3>${pick&&list.length?`<label class="rb-all"><input type="checkbox" data-rb-all="${map}">모두 고르기</label><button type="button" class="rb-mini danger" data-rb-del="${map}" disabled>고른 것 지우기</button>`:''}</div>${list.length?`<ul class="rb-lines">${list.map(r=>line(map,r,unit,pick)).join('')}</ul>`:`<p class="rb-empty">${empty}</p>`}</section>`;
  dialog.innerHTML=`<div class="rb-head"><div class="rb-title"><h2>${e(data.nickname)}님의 룰렛</h2><div class="rb-meta">${lidHtml(data.id,{escape:e})}<span>룰렛 ${num(data.draws)}번 돌렸어요</span></div></div><button type="button" data-close>닫기</button></div><div class="rb-chips"><span>룰렛권 <b>${num(data.tickets)}</b>장</span><span>보관 보상 <b>${num(data.keeps)}</b>개</span><span>보물 조각 <b>${num(data.pieces)}</b>조각</span></div>${section('tickets','룰렛권',tickets,'장','룰렛이 아직 없어요.',false)}${section('keep','보관 보상',keeps,'개','보관한 보상이 없어요.',true)}${section('jackpot','보물 조각',pieces,'조각','모은 보물 조각이 없어요.',true)}<p class="rb-note">숫자를 고친 뒤 [저장]을 눌러요. 0으로 저장하면 그 줄이 없어져요. 방송 중이어도 돼요 — 그 사이 방송에서 수가 바뀌면 다시 확인하라고 알려 드려요.</p><p class="error" role="alert" data-rb-error></p><div class="rb-foot"><button type="button" class="danger" data-rb-wipe>이 청취자 보관함 지우기</button><span class="rb-gap"></span><button type="button" data-close>닫기</button><button type="button" class="primary" data-rb-save disabled>저장</button></div>`;
  const $$=s=>[...dialog.querySelectorAll(s)],error=dialog.querySelector('[data-rb-error]'),save=dialog.querySelector('[data-rb-save]');
  const valueOf=input=>input.value===''?NaN:Number(input.value),dirty=()=>$$('[data-rb-qty]').filter(i=>valueOf(i)!==Number(i.dataset.was));
  const paint=()=>{const d=dirty();for(const i of $$('[data-rb-qty]'))i.closest?.('.rb-line')?.classList.toggle('rb-dirty',valueOf(i)!==Number(i.dataset.was));save.disabled=!d.length;save.textContent=d.length?`저장 (${num(d.length)}곳)`:'저장';for(const b of $$('[data-rb-del]'))b.disabled=!$$(`[data-rb-item="${b.dataset.rbDel}"]:checked`).length;for(const a of $$('[data-rb-all]')){const boxes=$$(`[data-rb-item="${a.dataset.rbAll}"]`);a.checked=boxes.length>0&&boxes.every(c=>c.checked);}};
  const busy=on=>{for(const el of $$('button,input'))el.disabled=on;if(!on){for(const b of $$('[data-close]'))b.disabled=false;paint();}};
  // 고치기 보내기 → 새 기록으로 다시 그림(목록도 새로). 실패하면 그 자리에 까닭(그 사이 바뀜 등).
  const send=async edit=>{error.textContent='';busy(true);try{const r=await api('roulette/user',{id:data.id,edit});const fresh=await api('roulette/user?'+new URLSearchParams({id:data.id}));if(!dialog.isConnected)return null;paintDetail(dialog,fresh);void records();return r;}catch(err){if(dialog.isConnected){busy(false);error.textContent=err.message;}return null;}};
  save.onclick=async()=>{
   const d=dirty();if(!d.length)return;const edit={base:{}};
   for(const i of d){const n=valueOf(i);if(!Number.isSafeInteger(n)||n<0||n>QTY_MAX){error.textContent=`수는 0부터 ${num(QTY_MAX)}까지 정수로 적어 주세요.`;i.focus();return;}const m=i.dataset.rbQty;(edit[m]??={})[i.dataset.key]=n;(edit.base[m]??={})[i.dataset.key]=Number(i.dataset.was);}
   const r=await send(edit);if(r)toast(r.changed?`${data.nickname}님의 보관함을 고쳤어요 (${num(r.changed)}곳).`:'바뀐 것이 없어요.');
  };
  for(const b of $$('[data-rb-del]'))b.onclick=async()=>{
   const map=b.dataset.rbDel,boxes=$$(`[data-rb-item="${map}"]:checked`);if(!boxes.length)return;
   if(dirty().length){error.textContent='고친 숫자를 먼저 저장하거나 되돌린 뒤에 지워 주세요.';return;}
   const names=boxes.map(c=>c.closest?.('.rb-line')?.querySelector('.rb-label b')?.textContent||'');
   const go=await askNow({title:`${num(boxes.length)}개를 지울까요?`,text:[`${data.nickname}님의 ${map==='keep'?'보관 보상':'보물 조각'}에서 지워요.`,'',...names.slice(0,10).map(n=>'· '+n),...(names.length>10?[`· 그 밖 ${names.length-10}개`]:[])].join('\n'),buttons:[{key:'cancel',label:'그만두기'},{key:'delete',label:'지우기',primary:true}]})==='delete';
   if(!go||!dialog.isConnected)return;
   const edit={[map]:{},base:{[map]:{}}};for(const c of boxes){const input=c.closest?.('.rb-line')?.querySelector('[data-rb-qty]');edit[map][c.dataset.key]=0;edit.base[map][c.dataset.key]=Number(input?.dataset.was||0);}
   const r=await send(edit);if(r)toast(`${num(boxes.length)}개를 지웠어요.`);
  };
  dialog.querySelector('[data-rb-wipe]').onclick=async()=>{
   const go=await askNow({title:`${data.nickname}님의 룰렛 보관함을 지울까요?`,text:'룰렛권·보관 보상·보물 조각·추억이 모두 지워지고, 다음에 룰렛을 돌리면 0에서 다시 쌓여요.\n통장 잔액·애청지수 같은 다른 기록은 그대로예요. 지우기 직전 룰렛 기록은 룰렛 백업에 남겨 둬요.',buttons:[{key:'cancel',label:'그만두기'},{key:'delete',label:'지우기',primary:true}]})==='delete';
   if(!go||!dialog.isConnected)return;busy(true);
   try{await api('roulette/remove',{ids:[data.id],confirm:CLEAR_WORD});picked.delete(data.id);dialog.close();toast(`${data.nickname}님의 룰렛 보관함을 지웠어요.`);await records();}catch(err){if(dialog.isConnected){busy(false);error.textContent=err.message;}}
  };
  for(const i of $$('[data-rb-qty]'))i.oninput=paint;
  for(const c of $$('[data-rb-item]'))c.onchange=paint;
  for(const a of $$('[data-rb-all]'))a.onchange=()=>{for(const c of $$(`[data-rb-item="${a.dataset.rbAll}"]`))c.checked=a.checked;paint();};
  for(const b of $$('[data-close]'))b.onclick=()=>dialog.close();
  paint();
 }
 async function records(){const target=root.querySelector('#roulette-records'),request=++serial;if(!target)return;try{
  const r=await api('roulette?'+new URLSearchParams({q:recordTagOf(q),page}));if(!target.isConnected||request!==serial)return;page=r.page;
  if(r.merged)toast(`같은 사람이 두 줄로 나뉘어 있던 ${num(r.merged)}명을 한 줄로 합쳤어요.`);
  root.querySelector('#roulette-stats').innerHTML=[['청취자',r.totalUsers],['가진 룰렛권',r.totalTickets],['보관 보상',r.totalKeeps],['보물 조각',r.totalPieces]].map(([l,n])=>`<div class="stat"><span>${l}</span><strong>${num(n)}</strong></div>`).join('');
  const tools=r.totalUsers?'<div class="act-remove rb-tools toolbar"><span id="rb-picked" class="muted"></span><button type="button" id="rb-remove-picked" class="danger" disabled>선택한 청취자 보관함 지우기</button><button type="button" id="rb-remove-all">보관함 모두 지우기</button></div><div id="rb-confirm" class="act-remove-confirm" hidden></div>':'';
  const cell=(n,unit)=>`<td class="rb-n${n?'':' rb-zero'}">${n?`${num(n)}<small>${unit}</small>`:'—'}</td>`;
  const line=u=>`<tr class="rb-row" data-open="${e(u.id)}" tabindex="0"><td class="pick"><input type="checkbox" data-rb-pick="${e(u.id)}" aria-label="${e(u.nickname)} 고르기"${picked.has(u.id)?' checked':''}></td><td class="rb-who"><b title="${e(u.nickname)}">${e(u.nickname)}</b>${lidHtml(u.id,{escape:e})}</td>${cell(u.tickets,'장')}${cell(u.keeps,'개')}${cell(u.pieces,'조각')}<td class="rb-go"><button type="button" data-user="${e(u.id)}">열기</button></td></tr>`;
  target.innerHTML=tools+`<div class="table-wrap rb-table"><table><thead><tr><th class="pick">${r.rows.length?`<input type="checkbox" id="rb-all" aria-label="이 쪽 청취자 모두 고르기"${r.rows.every(u=>picked.has(u.id))?' checked':''}>`:''}</th><th>청취자</th><th class="rb-n">룰렛권</th><th class="rb-n">보관 보상</th><th class="rb-n">보물 조각</th><th class="rb-go"></th></tr></thead><tbody>${r.rows.map(line).join('')}</tbody></table></div>`+(!r.rows.length?'<p class="empty">'+(q?'찾는 청취자가 없어요.':'아직 룰렛 기록이 없어요.')+'</p>':'')+`<div class="pager"><span>${r.page} / ${r.pages} 페이지 · ${num(r.total)}명</span><div><button id="roulette-prev" ${page===1?'disabled':''}>이전</button><button id="roulette-next" ${page===r.pages?'disabled':''}>다음</button></div></div>`;
  target.querySelector('#roulette-prev').onclick=()=>{page--;void records();};target.querySelector('#roulette-next').onclick=()=>{page++;void records();};
  target.querySelectorAll('[data-user]').forEach(b=>b.onclick=()=>void detail(b.dataset.user));
  // 줄 아무 데나 눌러도 열린다(고르는 칸·jl 번호 칩·단추는 빼고) · 줄에서 Enter·Space
  target.querySelectorAll('tr[data-open]').forEach(tr=>{tr.onclick=event=>{if(event.target?.closest?.('input,button,label,[data-lid]'))return;void detail(tr.dataset.open);};tr.onkeydown=event=>{if(event.target!==tr||(event.key!=='Enter'&&event.key!==' '))return;event.preventDefault();void detail(tr.dataset.open);};});
  if(r.totalUsers){
   target.querySelectorAll('[data-rb-pick]').forEach(c=>c.onchange=()=>{if(c.checked)picked.add(c.dataset.rbPick);else picked.delete(c.dataset.rbPick);const all=target.querySelector('#rb-all');if(all)all.checked=r.rows.length>0&&r.rows.every(u=>picked.has(u.id));paintPicked(target);});
   const all=target.querySelector('#rb-all');if(all)all.onchange=()=>{for(const u of r.rows){if(all.checked)picked.add(u.id);else picked.delete(u.id);}target.querySelectorAll('[data-rb-pick]').forEach(c=>c.checked=all.checked);paintPicked(target);};
   target.querySelector('#rb-remove-picked').onclick=()=>askRemove(target,false,0);target.querySelector('#rb-remove-all').onclick=()=>askRemove(target,true,r.totalUsers);paintPicked(target);
  }
 }catch(err){if(request===serial&&target.isConnected)target.textContent=err.message;}}
 // 룰렛 지우기(2026-10-09): 무엇이 바뀌는지 프로그램 안 확인 창으로 묻고 → 그 자리에서 지운 뒤 이웃 룰렛을 보여 주고, 알림의 "되돌리기"로 룰렛과 바뀐 칸을 함께 되살린다.
 //  저장을 눌러야 적용된다(항목 지우기와 같다). 청취자가 가진 그 룰렛권·기록은 지우지 않는다(쓸 수만 없다).
 let removing=false;
 // 묻는 창을 넘겨받지 못했을 때(다른 화면에서 이 편집기를 열 때)만 쓰는 같은 모양의 창(window.confirm 은 쓰지 않는다 — 봇 판에는 dialogs.js 도 없다)
 const askHere=({title,text,buttons})=>new Promise(resolve=>{const d=document.createElement('dialog');d.className='ask-dialog';d.innerHTML=`<h2>${e(title)}</h2><p>${e(text).replace(/\n/g,'<br>')}</p><div class="ask-actions">${buttons.map(b=>`<button type="button" data-ask="${e(b.key)}" class="${b.primary?'primary':''}">${e(b.label)}</button>`).join('')}</div>`;document.body.append(d);let answer=null;d.addEventListener('close',()=>{d.remove();resolve(answer);});d.querySelectorAll('[data-ask]').forEach(b=>b.onclick=()=>{answer=b.dataset.ask;d.close();});d.showModal();});
 async function removeRoulette(){
  const r=rows[selected];if(!r||removing)return;removing=true;
  try{
   const index=selected,others=[];
   for(const x of rows)if(x!==r)for(const item of x.items||[])if(item?.reward?.type==='ticket'&&item.reward.targetRouletteId===r.id)others.push(`${x.name} › ${item.name}`);
   for(const item of surprise)if(['ticket','refund'].includes(item?.reward?.type)&&item.reward.targetRouletteId===r.id)others.push(`깜짝찬스 › ${item.name}`);
   let features=[];try{features=((await api('roulette/references')).rows||[]).filter(x=>x.rouletteId===r.id);}catch{}
   if(!isCurrent()||rows[selected]!==r)return;
   const bank=r.requireTicket&&(r.id==='basic'||(r.aliases||[]).includes('!룰렛')),bonus=get('bonusRewardRouletteId')===r.id&&(get('bonusRewardType')||'ticket')==='ticket',last=rows.length===1;
   const text=[`‘${r.name}’ 룰렛을 목록에서 지워요. 저장을 눌러야 적용돼요.`,'',
    `· 청취자가 가진 ‘${r.ticketName||'룰렛권'}’은 기록에 그대로 남지만 더는 쓸 수 없어요(기록은 지우지 않아요).`,
    `· 이 룰렛의 명령어(${(r.aliases||[]).join(', ')||'없음'})는 더 이상 답하지 않아요.`,
    ...(bank?['· 통장으로 돌리기(!룰렛)도 쉬어요. 다른 룰렛의 명령어를 !룰렛으로 정하면 그 룰렛이 맡아요.']:[]),
    ...(bonus?[last?'· 누적 보너스로 줄 룰렛권도 없어져요(룰렛을 새로 만들면 보너스 탭에서 다시 골라 주세요).':'· 누적 보너스로 주던 이 룰렛권은 남은 다른 룰렛의 룰렛권으로 바뀌어요.']:[]),
    ...(last?['· 마지막 룰렛이에요. 지우면 룰렛이 하나도 없어요.']:[]),
    ...(others.length?['',`이 룰렛권을 주던 칸 ${others.length}개는 ‘보상 없음’으로 바뀌어요:`,...others.slice(0,12).map(x=>' - '+x),...(others.length>12?[` - 그 밖 ${others.length-12}개`]:[])]:[]),
    ...(features.length?['',`다른 기능에서 이 룰렛권을 주거나 팔고 있어요(지운 뒤에는 주지 못하고, 메뉴판에서는 청취자에게 보이지 않아요. 그 화면에서 다른 보상으로 바꿔 주세요):`,...features.slice(0,12).map(x=>` - ${x.feature} › ${x.name}${x.enabled===false?' (꺼 둠)':''}`),...(features.length>12?[` - 그 밖 ${features.length-12}개`]:[])]:[])].join('\n');
   const go=await (ask||askHere)({title:`‘${r.name}’ 룰렛을 지울까요?`,text,buttons:[{key:'cancel',label:'그만두기'},{key:'delete',label:'지우기',primary:true}]})==='delete';
   if(!go||!isCurrent()||rows[selected]!==r)return;
   const done=deleteRoulette({rows,surprise,config,index,isJackpot});if(!done)return;
   selected=Math.max(0,Math.min(index,rows.length-1));touch();render();
   toast(`‘${r.name}’ 룰렛을 지웠어요${done.changed.length?` · 바뀐 칸 ${done.changed.length}개`:''}. 저장해야 적용돼요.`,{label:'되돌리기',run:()=>{if(!isCurrent()||!done.restore())return;selected=rows.indexOf(r);touch();render();}});
  }finally{removing=false;}
 }
 // 접는 칸(⚙ 이 룰렛 설정)의 열림은 이 PC 에 기억한다(처음엔 닫힘). 시험에는 localStorage 가 없어 그냥 넘어간다.
 const CALM_FOLDS=['rl-roulette-settings'];
 try{for(const k of CALM_FOLDS)if(localStorage.getItem('calm:fold:roulette-'+k)==='1')openFolds.add(k);}catch{}
 function calmDecorate(){
  for(const d of root.querySelectorAll('details[data-fold]'))if(CALM_FOLDS.includes(d.dataset.fold)&&!d.calmBound){d.calmBound=true;d.addEventListener('toggle',()=>{try{localStorage.setItem('calm:fold:roulette-'+d.dataset.fold,d.open?'1':'0');}catch{}});}
  if(typeof document==='undefined'||typeof document.createElement!=='function'||typeof document.querySelector!=='function')return;
  try{import('./calm-ui.js').then(m=>{if(!isCurrent())return;const h=root.querySelector('.page-head h1');if(h&&!h.querySelector('.calm-tip'))h.append(m.tip('청취자가 스푼을 후원하면 통장에 바로 들어가서, 룰렛권이 없어도 !룰렛 으로 바로 돌릴 수 있어요(공통 · 명령어 탭의 "통장으로 돌리기" — 1회 가격·한 번에 몇 번까지). !메뉴판 · !실드 +100 도 같은 통장 스푼으로 써요(통장 · 메뉴판 → 통장 설정의 "청취자가 통장으로 바로 쓰기"에서 함께 켜고 꺼요).','이 화면 설명'));}).catch(()=>{});}catch{}
 }
 // 저장 줄의 글(C4)
 function bar(message,dirty=edited){const status=root.querySelector('#save-status');if(status)status.textContent=message;const box=root.querySelector('.save-bar');if(box?.dataset)box.dataset.dirty=String(Boolean(dirty));}
 // 다시 그려도 보던 자리·펼쳐 둔 칸이 그대로 있게 한다. focus: {row, pick} 그 줄의 칸에 커서를 둔다(reveal 이면 보이게 스크롤).
 function render(focus=null){
  for(const d of root.querySelectorAll('details[data-fold]'))d.open?openFolds.add(d.dataset.fold):openFolds.delete(d.dataset.fold);
  const scroll=[];for(let el=root;el;el=el.parentElement)if(el.scrollTop>0)scroll.push([el,el.scrollTop]);
  // 창 틀이 제목 줄에 붙여 둔 단추(저장된 확률 모의 확인)는 다시 그려도 남긴다.
  const kept=[...(root.querySelector('.page-head')?.children||[])].filter(x=>x.tagName==='BUTTON');
  // 청취자 보관함은 고치는 즉시 기록에 쓰는 탭이라 저장 줄이 없다(다른 탭에서 고친 것이 남아 있을 때만 보인다).
  ++serial;++detailRequest;root.innerHTML=head('룰렛')+`<div class="tabs">${Object.entries({items:'룰렛 · 확률',records:'청취자 보관함',settings:'공통 · 명령어',bonus:'보너스 · 깜짝찬스'}).map(([k,v])=>`<button data-tab="${k}" class="${tab===k?'active':''}">${v}</button>`).join('')}</div>`+body()+(tab==='records'&&!edited?'':saveBar());flash=null;if(edited)bar('저장하지 않은 변경이 있어요',true);
  if(kept.length)root.querySelector('.page-head')?.append(...kept);
  // 룰렛·퀴즈 꾸미기(2026-12-12 대격변 묶음 5): 머리줄 [꾸미기] → decor-ui.js 창(화면에서만 늦게 불러온다 — 시험이 import 없이 이 파일을 읽는다)
  {const ph=root.querySelector('.page-head');if(ph&&!ph.querySelector('.mk-decor-open')&&typeof document!=='undefined'&&typeof document.createElement==='function'){const b=document.createElement('button');b.type='button';b.className='mk-decor-open';b.textContent='꾸미기';b.title='룰렛 판·퀴즈판의 색·소리·움직임';b.onclick=()=>{import('./decor-ui.js').then(m=>m.openDecor({api,toast})).catch(()=>toast('꾸미기 창을 열지 못했어요.'));};ph.append(b);}}
  // 제목 옆 ⓘ · 접는 칸 열림을 이 PC 에 기억(calm-ui 와 같은 열쇠) — 화면에서만
  calmDecorate();
  for(const [el,top]of scroll)el.scrollTop=top;
  // 룰렛이 하나도 없으면 룰렛 탭 저장 줄에 확률 합계를 두지 않는다(맞출 확률이 없다 — 2026-10-09)
  if(tab==='items'&&rows.length||tab==='bonus'){const box=root.querySelector('.save-bar'),save=root.querySelector('#save');if(box&&save?.before&&typeof document!=='undefined'){const sum=document.createElement('span');sum.id='probability-bar';sum.className='st-sum';save.before(sum);}}
  if(focus?.row){const row=[...root.querySelectorAll('tr[data-row]')].find(x=>x.dataset.row===uid(focus.row)),target=row?.querySelector?.(focus.pick||'input');if(focus.reveal)row?.scrollIntoView?.({block:'nearest'});target?.focus?.({preventScroll:true});if(focus.reveal)target?.select?.();}
  if(!focus?.reveal&&scroll.length)Promise.resolve().then(()=>{for(const [el,top]of scroll)el.scrollTop=top;});
  root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render();});root.querySelectorAll('[data-roulette]').forEach(b=>b.onclick=()=>{selected=+b.dataset.roulette;render();});
  root.oninput=event=>{const el=event.target;if(el.id==='only-on'||el.id==='roulette-search')return;const value=el.type==='checkbox'?el.checked:el.type==='number'?(el.value===''?null:Number(el.value)):el.value;if(el.dataset.config){config[el.dataset.config]=value;touch();}if(el.dataset.rouletteField&&rows[selected]){const key=el.dataset.rouletteField;rows[selected][key]=key==='aliases'?value.split(',').map(x=>x.trim()).filter(Boolean):value;touch();}if(el.dataset.item){const item=(el.dataset.mode==='surprise'?surprise:rows[selected]?.items||[])[+el.dataset.index];if(!item)return;const parts=el.dataset.item.split('.');if(parts.length===2){item.reward??={type:'none',amount:0};item.reward[parts[1]]=value;}else item[parts[0]]=value;const tr=el.closest('tr');if(el.dataset.item==='reward.type'){tr.querySelector('.reward-target').hidden=value!=='ticket';tr.querySelector('.reward-pieces').hidden=el.dataset.mode==='surprise'||value!=='jackpot';const amountBox=tr.querySelector('[data-item="reward.amount"]');if(el.dataset.mode!=='surprise'){amountBox.min=value==='shield'?'-1000':'0';}if(value==='shield'){const m=String(item.name||'').normalize('NFKC').match(/(?:실드|쉴드)\s*([+\-−])\s*([0-9]{1,4})/);if(m&&!item.reward.amount){item.reward.amount=(m[1]==='+'?1:-1)*Math.min(1000,Number(m[2]));amountBox.value=item.reward.amount;}else if(!item.reward.amount){item.reward.amount=1;amountBox.value=1;}}else if(value!=='none'&&!(item.reward.amount>0)){item.reward.amount=1;amountBox.value=1;}}if(el.dataset.item==='enabled')tr?.classList.toggle('st-off',!value);touch();totals();}};
  const only=root.querySelector('#only-on');if(only)only.onchange=()=>{onlyOn=only.checked;root.querySelectorAll('.st-list').forEach(x=>x.classList.toggle('st-only-on',onlyOn));};
  // 새 룰렛 명령어: !룰렛을 쓰는 룰렛이 없으면 !룰렛(통장으로 돌리기도 맡는다), 있으면 아직 안 쓴 !새룰렛N(지운 뒤 다시 만들어도 겹치지 않게 — 2026-10-09)
  root.querySelector('#add-roulette')?.addEventListener('click',()=>{const id='roulette_'+crypto.randomUUID(),used=new Set(rows.flatMap(r=>r.aliases||[]));let alias='!룰렛';for(let n=rows.length+1;used.has(alias);n++)alias='!새룰렛'+n;rows.push({id,name:'새 룰렛',aliases:[alias],ticketName:'새 룰렛권',requireTicket:true,presentation:'instant',allowSingle:true,allowTen:true,maxDrawCount:10,active:false,items:[{id:'miss',name:'꽝',probability:100,enabled:true,keep:false,reward:{type:'none',amount:0}}]});selected=rows.length-1;touch();render();root.querySelector('[data-roulette-field="name"]')?.focus?.();root.querySelector('[data-roulette-field="name"]')?.select?.();toast('새 룰렛을 만들었어요. 지금은 꺼져 있어요. 이름과 보상을 정한 뒤 “이 룰렛 쓰기”를 켜 주세요.');});
  root.querySelector('#remove-roulette')?.addEventListener('click',()=>void removeRoulette());
  // 새 항목: 켜 둔 채로 맨 아래에 넣고, 그 줄이 보이게 한 뒤 이름 칸에 커서를 둔다(확률 0%라 다른 항목의 합계는 그대로다).
  root.querySelector('#add-item')?.addEventListener('click',()=>{const items=itemsNow(),item={id:'item_'+crypto.randomUUID(),name:'새 보상',probability:0,enabled:true,keep:false,keepAmount:1,reward:{type:tab==='bonus'?'lotto':'none',amount:tab==='bonus'?1:0}};items.push(item);touch();flash=item;render({row:item,pick:'[data-item="name"]',reveal:true});});
  const move=(b,step)=>{const items=b.dataset.mode==='surprise'?surprise:rows[selected].items,i=+(step<0?b.dataset.up:b.dataset.down),j=i+step;if(j<0||j>=items.length)return;[items[j],items[i]]=[items[i],items[j]];touch();render({row:items[j],pick:step<0?(j===0?'[data-down]':'[data-up]'):(j===items.length-1?'[data-up]':'[data-down]')});};
  root.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>move(b,-1));root.querySelectorAll('[data-down]').forEach(b=>b.onclick=()=>move(b,1));
  // 지우기는 바로 지우고, 알림의 "되돌리기"로 되살린다(저장하기 전까지는 적용되지 않는다. 청취자가 이미 가진 보상은 그대로다).
  root.querySelectorAll('[data-remove-item]').forEach(b=>b.onclick=()=>{const items=b.dataset.mode==='surprise'?surprise:rows[selected].items,i=+b.dataset.removeItem,[item]=items.splice(i,1);touch();render({row:items[i]||items[i-1],pick:'[data-remove-item]'});toast(`“${item.name}” 항목을 지웠어요.`,{label:'되돌리기',run:()=>{if(!isCurrent()||items.includes(item))return;items.splice(Math.min(i,items.length),0,item);touch();flash=item;render({row:item,pick:'[data-item="name"]',reveal:true});}});});
  if(tab==='items'||tab==='bonus')totals();if(tab==='records'){void records();root.querySelector('#roulette-search').oninput=event=>{q=event.target.value;page=1;void records();};root.querySelector('#reload-roulette').onclick=()=>records();}
  const save=root.querySelector('#save');if(save)save.onclick=async()=>{if(saving)return;saving=true;const controls=[...root.querySelectorAll('button,input,select')],prior=controls.map(c=>c.disabled);controls.forEach(c=>c.disabled=true);try{const saved={...config,rouletteDefinitions:JSON.stringify(rows),surpriseDefinitions:JSON.stringify(surprise)},r=await api('modules/roulette',{config:saved,revision});revision=r.revision;Object.assign(config,saved);if(isCurrent()){edited=false;onSaved();bar('저장했어요',false);toast('룰렛 설정을 저장했어요.');}}catch(err){if(isCurrent())bar('저장하지 못했어요: '+err.message,true);toast(err.message);}finally{controls.forEach((c,i)=>c.disabled=prior[i]);saving=false;}};
 }
 render();
}

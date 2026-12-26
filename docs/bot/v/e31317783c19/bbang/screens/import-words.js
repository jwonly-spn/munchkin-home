// 기록 옮기기 화면의 이름표와 글 조각 — import.js 에서 나눴다(2026-12-25, 화면 파일 5만 바이트 아래로). 하는 일은 그대로예요.
import {look} from '../look-name.js';
import {esc} from '../ui/common.js';

const my=look.name;
export const names={guni:'구니',edibot:'에디봇',edinyang:'에디냥',zizi:'ZIZI'};
export const labels={commands:'명령어',hotkeys:'단축 명령어',autoSettings:'자동 반응',joinMsgs:'입장 인사',leaveMsgs:'퇴장 인사',
 greetingRules:'조건별 인사',thankSettings:'감사 인사',actSettings:'애청지수 설정',shieldCount:'실드',fundings:'펀딩',fundingOptions:'펀딩 설정',
 bankBalanceSpoons:'통장 잔액',pointBalance:'포인트',wheel:'룰렛',activity:'애청지수',kiugi:'키우기',title:'칭호',stock:'주식',life:'인생게임',lifeLink:'인생게임 연결',entry:'입장 효과음',manager:'매니저',
 rouletteDefinitions:'룰렛 설정',songSettings:'신청곡',rpsSettings:'가위바위보',miscSettings:'기타 설정'};
export const problems={missing:'이 PC에서 먼치킨 봇 기록을 찾지 못했어요.',different:'다른 DJ의 기록은 가져올 수 없어요.',
 unknown:'기록의 주인을 확인할 수 없어요.',busy:'먼치킨 봇이 켜져 있어요. 먼치킨 봇을 닫고 다시 눌러 주세요.',
 unreadable:'봇 기록을 읽을 수 없어요. 전체 백업을 골라 주세요.'};
export const number=n=>Number(n).toLocaleString('ko-KR');
export const button=(id,name,kind='soft')=>`<button data-do="${id}" class="${kind}">${name}</button>`;
export const row=(label,value,note='')=>`<div class="moveRow"><div><h3>${esc(label)}</h3>${note?`<small>${esc(note)}</small>`:''}</div>${value}</div>`;
export function totals(t){
 const extra=Object.entries({shield:'실드',fundings:'펀딩',fundingOptions:'펀딩 설정',activitySettings:'애청지수 설정',roulettes:'룰렛 설정',keeps:'룰렛 보관함'})
  .filter(([key])=>t[key]!=null).map(([key,label])=>row(label,number(t[key])+'개')).join('');
 return `<div class="moveStats">${row('통장',number(t.users)+'명')+row('룰렛권',number(t.tickets)+'장')+
  row('반응 문구',number(t.reactions)+'개')+row('명령어',number(t.commands)+'개')+row('청취자 기록',number(t.people)+'명')+
  row('잔액 합계',number(t.balance)+'스푼')+row('포인트 합계',number(t.points||0)+'점')+extra}</div>`;
}
export const select=(key,label,items)=>`<label class="moveRow">${esc(label)}<select data-key="${esc(key)}" required>${items.map(([v,t])=>
 `<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></label>`;
export const sides=[['live','현재 기록 유지'],['bot','가져올 기록 사용']];
export const labelFor=k=>labels[k.split('.').at(-1)]||k;
export const person=p=>`#${p.number} ${p.nickname||''}${p.tag?' @'+p.tag:''}`;
export const rights=r=>[r.balance!=null&&number(r.balance)+'스푼',r.points!=null&&number(r.points)+'포인트',
 r.lotto!=null&&'복권 '+number(r.lotto)+'장',r.level!=null&&'애청지수 레벨 '+number(r.level),r.tickets!=null&&'룰렛권 '+number(r.tickets)+'장',
 r.keeps>0&&'룰렛 킵 '+number(r.keeps)+'개',r.manager&&'매니저 권한'].filter(Boolean).join(' · ');
export function managerChoice(e){
 return [[e.managerCandidates,'managers','추가'],[e.managerRemoved,'remove-managers','해제']].map(([people,key,label])=>!people?.length?'':
  '<div class="managerChoice"><label><input type="checkbox" data-'+key+'>매니저 권한 '+label+' · '+number(people.length)+'명</label>'+
  '<div tabindex="0">'+people.map(p=>esc(person(p))).join(' · ')+'</div></div>').join('');
}
export function changes(e){
 return e.changes?.length?'<div class="botChanges" tabindex="0">'+e.changes.map(esc).join('<br>')+'</div>':'';
}
export const stillPending=n=>number(n)+'명은 아직 안 합쳐졌어요.';
export function bankNote({waitingBank:w}){
 return w?.count?'연결 대기 통장 '+number(w.count)+'개'+(w.balance==null?'':' · '+number(w.balance)+'스푼'):'';
}
export const botTag=r=>'@'+esc(r.tag)+(r.botNumber&&r.botNumber!==r.tag?' · '+esc(r.botNumber):'');
export function pendingNote(rows){
 const waiting=rows.filter(r=>r.reasons?.person==='unlinked'&&!r.sides),rest=rows.length-waiting.length;
 const sum=key=>number(waiting.reduce((n,r)=>n+(r[key]||0),0));
 return [waiting.length?'연결 대기 '+number(waiting.length)+'명 · '+sum('points')+'점 · '+sum('balance')+'스푼 · 룰렛권 '+sum('tickets')+'장':'',
  rest?'따로 확인할 기록 '+number(rest)+'건':''].filter(Boolean).join(' / ');
}
export function botChoices(report){
 const fields=report.expected.settingsConflicts.map(k=>select(k,labelFor(k),[['bot','먼치킨 봇 설정 (추천)'],['live',`${my} 설정 유지`]]));
 return '<div class="botChoices"><p></p>'+managerChoice(report.expected)+changes(report.expected)+(fields.length?
  '<details><summary>설정 자세히 고르기</summary><div>'+fields.join('')+'</div></details>':'')+'</div>';
}

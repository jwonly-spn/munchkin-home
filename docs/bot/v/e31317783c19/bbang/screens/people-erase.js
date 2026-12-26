// 청취자 기록 삭제 요청 목록과 기록 지우기 창(12/21 — 봇 people-ui.js 의 요청 목록·지우기와 같은 일). people.js 가 부른다.
//  요청 자료는 봇 엔진 features/guard.mjs(f/guard/status · dismiss), 지우기는 무무 엔진 live-bot.mjs erasePerson(기록 창구 action=erase).
import {ask,dialog,esc,notify} from '../ui/common.js';

const fmt=n=>Number(n||0).toLocaleString('ko-KR');
const when=at=>at?new Date(at).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'})+' '+new Date(at).toLocaleTimeString('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit'}):'';
// 청취자 도구 길(live-bot.mjs personTool)에 연 두 길
export const GUARD_ROUTES=Object.freeze({status:'/api/bot/f/guard/status',dismiss:'/api/bot/f/guard/dismiss'});

export function asksHtml(asks,btn){
 if(!asks.length)return '';
 return `<section class="pane pAsks" aria-label="기록 삭제 요청"><h2>기록 삭제 요청　<small>${fmt(asks.length)}건</small></h2>
  <small>청취자가 채팅(!기록삭제요청)으로 자기 기록을 지워 달라고 했어요.<br>청취자를 열어 확인해 주세요.</small>
  ${asks.map(r=>`<div class="between pAsk"><div class="grow"><b>${esc(r.nickname||r.tag)}</b><small>@${esc(r.tag)} · ${when(r.at)} 요청</small></div>
   <div class="row">${btn('askSee:'+r.tag,'청취자 보기')}${btn('askErase:'+r.tag,'기록 지우기')}${btn('askDrop:'+r.tag,'요청 지우기','plain')}</div></div>`).join('')}</section>`;
}

// 봇 청취자 카드와 같은 안전장치: '지우기'를 직접 적어야 단추가 켜지고, 엔진도 같은 글을 다시 확인한다.
export function eraseDialog(p,{live,title,request,run,active,done}){
 if(live)return notify('방송이 끝난 뒤 기록을 지울 수 있어요.');
 const box=dialog('기록 지우기',`<p><b>${title(p)}</b>${p.tag?' @'+esc(p.tag):''}</p>
  <small>이 청취자의 통장·포인트·애청지수·룰렛권·방문 기록과 청취자 번호를 지워요.<br>지운 기록은 되돌릴 수 없어요.<br>다시 오면 처음 온 사람으로 보여요.<br>방송별 합계와 후원 영수증 숫자는 그대로 남아요.</small>
  <label class="pField">확인하려면 지우기 를 적어 주세요<input name="word" autocomplete="off" aria-label="확인 글"></label><p role="alert"></p>
  <div class="buttons row"><button type="button" class="soft" data-cancel>취소</button><button type="button" class="danger" data-go disabled>지우기</button></div>`,'pDialog');
 const word=box.querySelector('[name=word]'),go=box.querySelector('[data-go]');
 const ready=()=>word.value.trim()==='지우기';
 box.querySelector('[data-cancel]').onclick=()=>box.close();
 word.oninput=()=>{go.disabled=!ready();};
 go.onclick=()=>run(async()=>{
  go.disabled=true;
  const r=await request('erase',{number:p.number,tag:p.tag??null,confirm:word.value.trim()});
  if(!active())return;
  if(r.ok===false)throw Error('대부분 지웠지만 지우지 못한 곳이 있어요('+((r.failedLabels||[]).join(', ')||'일부 기록')+').\n잠시 뒤 다시 지워 주세요.');
  box.close();
  await done();
  const left=r.left||{};
  notify(title(p).replace(/<small>.*<\/small>/,'').replace(/<[^>]*>/g,'').trim()+'님의 기록을 지웠어요.'+(Number(left.settings)>0?' 설정 '+fmt(left.settings)+'곳에 이 청취자 고유닉이 남아 있어요.':''));
 },box).finally(()=>{if(box.open)go.disabled=!ready();});
 word.focus();
}
export const findAsked=(rows,tag)=>rows.find(x=>x.tag===tag||(x.accounts||[]).some(a=>a.tag===tag));
// 요청만 지운다(청취자 기록은 그대로) → 지웠으면 true
export async function dropAsk(r,guard,active){
 if(!r||!await ask('요청 지우기',(r.nickname||r.tag)+'님의 기록 삭제 요청만 지워요.\n청취자 기록은 그대로예요.','지우기')||!active())return false;
 await guard('dismiss',{tag:r.tag});
 if(active())notify('요청을 지웠어요. 청취자 기록은 그대로예요.');
 return active();
}

// 내 명령어 미리 보기(2026-12-12 대격변 묶음 5 "명령어 만들기" — 기획서 "내 !명령어(답 채팅, 효과음)를 만들고 바로 미리 봐요").
// 인사·소리 › 단축 명령어 화면 아래 칸: 청취자A 가 명령어를 치면 봇이 무엇을 답하고 어떤 소리가 나는지 채팅 모양으로 보여 준다.
//  화면에만 보이는 글 — 채팅으로 보내지도, 소리를 저절로 틀지도 않는다(▶ 듣기는 DJ 가 누를 때만, 같은 화면의 미리 듣기 단추와 같은 길).
//  예시 이름은 지어낸 것(청취자A · DJ 먼치). 문서 없이 도는 함수 — 시험에서 그대로 부른다.
import {exampleText,EXAMPLE_VALUES} from './phrase-example.js';

export const PREVIEW_VALUES=Object.freeze({...EXAMPLE_VALUES,nickname:'청취자A',user:'청취자A',유저:'청취자A',host_nickname:'먼치'});
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PERM={all:'',manager:'DJ·매니저만 쓸 수 있어요',dj:'DJ만 쓸 수 있어요'};
const trig=t=>{const s=String(t??'').trim();return s?(s.startsWith('!')?s:'!'+s):'';};

// 미리 볼 줄 고르기 칸 + 채팅 모양. rows = draft.hotkeys, pick = 고른 줄 번호(없으면 첫 줄)
export function hotkeyPreviewHtml(rows,pick=0){
 const list=(Array.isArray(rows)?rows:[]).map((r,i)=>({r,i})).filter(({r})=>trig(r?.trigger));
 if(!list.length)return '<p class="hk-empty">명령어를 하나 만들면 여기서 어떻게 답하는지 바로 볼 수 있어요.</p>';
 const cur=list.find(x=>x.i===pick)||list[0],r=cur.r,name=trig(r.trigger);
 const options=list.map(({r:x,i})=>`<option value="${i}"${i===cur.i?' selected':''}>${esc(trig(x.trigger))}</option>`).join('');
 const reply=String(r.response??'').trim(),extras=(Array.isArray(r.extraMsgs)?r.extraMsgs:[]).filter(x=>x&&x.enabled!==false&&String(x.text??'').trim());
 const lines=[];
 lines.push(`<div class="hk-line hk-them"><b>청취자A</b><span>${esc(name)}</span></div>`);
 if(reply)lines.push(`<div class="hk-line hk-bot"><b>봇</b><span>${esc(exampleText(reply,{values:PREVIEW_VALUES}))}</span></div>`);
 for(const x of extras){const d=Math.max(0,Number(x.delay)||0);lines.push(`<div class="hk-line hk-bot"><b>봇</b><span>${esc(exampleText(x.text,{values:PREVIEW_VALUES}))}</span><i>${d?d+'초 뒤':'바로 이어서'}</i></div>`);}
 if(r.audioData)lines.push(`<div class="hk-line hk-sound"><span>♪ ${esc(String(r.fileName||'소리').replace(/\.[A-Za-z0-9]{2,5}$/,''))} 소리가 나요</span><button type="button" data-hk-listen="hotkeys.${cur.i}">▶ 듣기</button></div>`);
 if(!reply&&!extras.length&&!r.audioData)lines.push('<div class="hk-line hk-note">답할 말이나 소리를 넣으면 여기 보여요.</div>');
 const notes=[r.enabled===false?'지금은 꺼져 있어요.':'',PERM[r.perm||'all']||'',Number(r.cooldown)>0?`한 사람이 ${Number(r.cooldown)}초에 한 번 쓸 수 있어요.`:''].filter(Boolean);
 return `<label class="hk-pick"><span>미리 볼 명령어</span><select data-hk-pick aria-label="미리 볼 명령어">${options}</select></label><div class="hk-chat" role="group" aria-label="${esc(name)} 미리 보기">${lines.join('')}</div>${notes.length?`<p class="hk-notes">${notes.map(esc).join('<br>')}</p>`:''}`;
}

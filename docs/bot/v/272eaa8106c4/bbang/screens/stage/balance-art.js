// 밸런스 게임 그림. 그림을 바꿀 때는 이 파일만 고치면 돼요(색은 balance.css).
import {esc,num} from './kit.js';
import {cmd,crown} from './quiz-kit.js';

export const share=v=>{const all=v[0]+v[1];return all?Math.round(v[0]/all*100):50;};
export const arena=({a,b,q,votes,win,center,edit})=>{
 const left=votes?share(votes):50,wide=Math.min(70,Math.max(30,left));
 const side=(n,text,pct)=>`<div class="side s${n}${win&&win!==n?' lose':''}${win===n?' win':''}">${win===n?crown:''}${cmd('!'+n)}${edit?`<textarea rows="2" data-field="@${n===1?'a':'b'}" maxlength="24" placeholder="${esc(text)}" aria-label="${n}번 선택">${esc(edit[n-1]||'')}</textarea>`:`<b class="${[...text].length>9?'long':''}">${esc(text)}</b>`}${votes?`<strong>${pct}<small>%</small></strong><span>${num(votes[n-1])}표</span>`:''}</div>`;
 return `<div class="arena" style="--l:${wide}%">${side(1,a,left)}${side(2,b,votes&&votes[0]+votes[1]?100-left:50)}<i class="vs">${center||'VS'}</i></div>`;
};

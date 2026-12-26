// 초성 퀴즈 그림. 그림을 바꿀 때는 이 파일만 고치면 돼요(색은 chosung.css).
import {esc} from './kit.js';

// shown 칸은 초성이 아니라 글자로 열려 있어요.
export const blocks=(text,open=()=>false)=>`<div class="blocks" data-n="${Math.min(12,[...text].length)}">${[...text].map((ch,i)=>ch===' '?'<i class="gap"></i>':`<b class="${open(ch,i)?'open':''}">${esc(ch)}</b>`).join('')}</div>`;

// OX 퀴즈 그림. 그림을 바꿀 때는 이 파일만 고치면 돼요(색은 ox.css).
import {esc,num} from './kit.js';
import {cmd} from './quiz-kit.js';

export const skins=['#ff8a5c','#ffd24a','#6fcf7c','#b993ff','#ff8fc0','#5fd0d6'];
export const tone=name=>skins[[...name].reduce((n,ch)=>(n*31+ch.codePointAt(0))>>>0,7)%skins.length];
// 사람 하나: 동그란 머리 + 몸 + 이름표
export const guy=(name,out)=>`<li class="${out?'out':''}" style="--c:${tone(name)}"><i></i><b>${esc(name)}</b></li>`;
export const mark=k=>k==='O'?'<svg class="big" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" stroke-width="14"/></svg>':'<svg class="big" viewBox="0 0 100 100" aria-hidden="true"><path d="M16 16 84 84M84 16 16 84" fill="none" stroke="currentColor" stroke-width="15"/></svg>';
// 누가 섰는지: 이름표 몇 개와 나머지 수
const tags=(names,count)=>{const show=names.slice(0,count>4?3:4);return `<ul class="tags">${show.map(n=>`<li>${esc(n)}</li>`).join('')}${show.length&&count>show.length?`<li class="more">+${num(count-show.length)}</li>`:''}</ul>`;};
export const floor=(sides,answer)=>`<div class="floor">${['O','X'].map(k=>{const x=sides[k],state=answer?(k===answer?'right':'wrong'):'';return `<div class="half ${k} ${state}">${answer?'':cmd('!'+k)}${mark(k)}<strong>${x.count==null?'':num(x.count)+'명'}</strong>${tags(x.names||[],x.count||0)}</div>`;}).join('')}</div>`;

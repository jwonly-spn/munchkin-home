// 복권 종이와 번호 공 그림. 그림만 바꾸고 싶으면 이 파일만 고치면 돼요.
import {esc} from './kit.js';
export const balls=(text,hit='')=>`<span class="balls">${[...String(text)].map(n=>`<i class="${hit.includes(n)?'hit':''}">${esc(n)}</i>`).join('')}</span>`;
export const ticket='<svg viewBox="0 0 48 32" aria-hidden="true"><path d="M3 2h42v9a5 5 0 0 0 0 10v9H3v-9a5 5 0 0 0 0-10Z" fill="#f6c343"/><path d="M15 5v22" stroke="#8a5a00" stroke-width="2" stroke-dasharray="3 3"/><path d="m30 8 2.4 5 5.4.7-4 3.8 1 5.5-4.8-2.7-4.8 2.7 1-5.5-4-3.8 5.4-.7Z" fill="#8a5a00"/></svg>';

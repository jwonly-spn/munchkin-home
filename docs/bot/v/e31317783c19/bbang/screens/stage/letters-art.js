import {esc} from './kit.js';
// 종이와 봉투의 접힌 면을 분리해 편지가 안쪽에서 나와요.
export const mailbox=(letter,name,paper)=>`<div class="post ${paper}${letter?' opened':''}" aria-hidden="true">
 <div class="pocket"><i class="lid"></i>
 ${letter?`<div class="note"><b>${esc(name)}</b><span>${esc((letter.text||'사진만 보냈어요').slice(0,100))}</span></div>`:''}
 <i class="folds"></i><i class="front"></i><i class="cover"></i><i class="seal"></i></div>
 </div>`;
// 편지 봉투(200×124). fresh: 아직 안 연 편지
export const envelopeArt=fresh=>`<svg viewBox="0 0 200 124" preserveAspectRatio="none" aria-hidden="true">${fresh?'<path class="flap" d="M0 0h200L108 66q-8 6-16 0Z"/>':'<path class="inside" d="M0 34 92 0q8-3 16 0l92 34v20H0Z"/><path class="sheet" d="M16 14h168v80H16z"/>'}<path class="body" d="${fresh?'M0 124V4l80 58M200 124V4l-80 58':'M0 34l92 50q8 5 16 0l92-50v90H0Z'}"/></svg>`;
export const emptyEnvelope='<svg viewBox="0 0 200 124"><rect x="1.5" y="1.5" width="197" height="121" rx="8"/><path d="m4 6 86 58q10 7 20 0l86-58"/></svg>';

// 처음 안내의 그림(2026-12-29). 고양이 그림 조각(munchkin-guide/art)과 도형만 써요. 크기는 guide.css 의 --w 가 정해요.
//  스푼 화면은 확인된 낱말(허용 · 청취자 목록 · 매니저)만 적고 나머지는 회색 줄로 비워요. 진짜 스푼 화면을 흉내 내지 않아요.
import {esc} from './say.js';

const ART=new URL('/bot/munchkin/guide/munchkin-guide/art/',import.meta.url).href;
const PART={earL:[28,150,270,370],earR:[307,40,305,246],plume:[559,250,448,664],sit:[133,486,655,462],face:[31,111,670,570],wave:[514,390,240,306],open:[202,368,220,197],
  perkL:[25,302,251,318],perkR:[277,133,296,230],curl:[569,204,438,480],pawL:[178,657,264,160],pawR:[405,657,234,160],rest:[123,412,850,413],look:[27,207,657,550]};
const POSE={sit:['plume','sit','earL','earR','face','open','wave'],face:['plume','sit','earL','earR','face','open'],lie:['curl','rest','perkL','perkR','look','pawL','pawR'],paw:['wave']};
const part=k=>{const [x,y,w,h]=PART[k];return `<img alt="" draggable="false" src="${ART+k}.webp" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">`;};
/** 고양이. pose: sit 앉아서 손 흔들기 · face 얼굴 · lie 엎드리기 · paw 앞발 */
export const cat=pose=>`<span class="mgCat" data-pose="${pose}"><span>${POSE[pose].map(part).join('')}</span></span>`;
const icon=(d,w=2)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const CHECK=icon('<path d="m5 12.5 4.5 4.5L19 7.5"/>',3),NEXT=icon('<path d="m9 18 6-6-6-6"/>'),BACK=icon('<path d="m15 18-6-6 6-6"/>');
const SHIELD='<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3Q26 8 35 9V21Q34 31 20 38Q6 31 5 21V9Q14 8 20 3" fill="currentColor"/><path class="mgTick" d="M13 20l5 5 9-10" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const me=`<span class="mgMe">${cat('face')}</span>`;

export const allowPic=()=>`<div class="mgWeb"><div class="mgWebTop"><i></i><i></i><i></i></div><div class="mgWebIn"><i style="--n:96"></i><i style="--n:150"></i><i style="--n:124"></i><b>허용${cat('paw')}</b></div></div>`;
/** 검은 휴대폰 미리보기. 이름과 답은 set 으로 넣어요 */
export const phonePic=()=>`<span class="mgPv">미리보기예요</span><div class="mgPhone"><i class="mgCam"></i><p class="mgAir">${me}<b data-pv="name"></b></p><p class="mgEv">하늬님이 들어왔어요</p><div class="mgAns">${me}<div><small data-pv="bot"></small><p data-pv="text"></p></div></div></div>`;
const shot=(title,inside)=>`<div class="mgShot"><small>${title}</small>${inside}</div>`;
const josa=word=>{const c=String(word).normalize('NFC').trim().slice(-1).charCodeAt(0);return c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28?'을':'를';};
export function managerPic(name){
  const n=esc(name),short=String(name).trim().length>6?'봇 계정':n;
  return `<div class="mgTwo"><figure>${shot('청취자 목록',`<div class="mgRow">${me}<b>${n}</b>${cat('paw')}</div>`)}<figcaption><b>1</b>${short}${josa(short)} 눌러요</figcaption></figure>${NEXT}<figure>${shot(n,`<div class="mgWho">${me}</div><div class="mgRow mgFill">${SHIELD}<b>매니저</b>${cat('paw')}</div>`)}<figcaption><b>2</b>매니저로 지정해요</figcaption></figure></div>`;
}

// 가위바위보 · 방 대항전이 같이 쓰는 입체 손. 0 가위 · 1 바위 · 2 보 (엔진 games.mjs 와 같은 번호)
// 왼쪽(파랑)은 오른쪽을, 오른쪽(gold, 살구색)은 왼쪽을 봐요. 그림은 작은 창과 같은 손(ui/play-scenes/player.js)이에요.
import {HAND_NAME} from './match-parts.js';
import {playArt} from '../../ui/play-scenes.js';
import {timed} from './once.js';
const drawn={};let asked=false;
// 손 여섯을 한 번만 그려 주소로 들고 있어요. 먼저 나온 자리는 그림을 읽은 뒤 채워요.
function load(){
 asked=true;
 playArt().then(art=>{
  for(const [side,color] of [['blue','blue'],['gold','apricot']])for(const kind of [0,1,2]){
   const svg=art.hand(kind,color),face=side==='blue'?svg:svg.replace(/^(<svg[^>]*>)([\s\S]*)<\/svg>$/,'$1<g transform="scale(-1 1)">$2</g></svg>');
   drawn[side+kind]=URL.createObjectURL(new Blob([face],{type:'image/svg+xml'}));
  }
  for(const el of document.querySelectorAll('img[data-hand]'))if(!el.src)el.src=drawn[el.dataset.hand];
 }).catch(()=>{asked=false;});
}
const img=(side,kind,cls,alt)=>{
 if(!asked)load();
 const src=drawn[side+kind];
 return `<img class="${cls}" data-hand="${side+kind}"${src?` src="${src}"`:''} width="300" height="228" alt="${alt}" draggable="false">`;
};
export const hand3=(kind,side='blue',cls='')=>img(side,kind,'h3'+(cls?' '+cls:''),HAND_NAME[kind]);
// 큰 손: 주먹을 겹쳐 두었다가 한 번 흔든 뒤 낸 손으로 바꿔요. kind 가 없으면 아직 안 낸 주먹이에요.
export const bigHand=(kind,side)=>`<span class="h3Big ${side}">${img(side,kind??1,'h3',kind==null?'준비':HAND_NAME[kind])}${kind==null?'':img(side,1,'h3 fist','')}</span>`;
export function throwHands(root,done){
 const shake=['none','translateY(-26px)','translateY(8px)','translateY(-26px)','translateY(8px)','translateY(-30px)','none'];
 let end;
 for(const el of root.querySelectorAll('.h3Big')){
  const [real,fist]=el.querySelectorAll('img');
  if(!fist)continue;
  timed(el,{transform:shake},620);
  end=timed(fist,{opacity:['1','1','0'],offset:[0,.999,1]},600);
  timed(real,{opacity:['0','0','1','1'],transform:['none','none','scale(1.12)','none'],offset:[0,.74,.75,1]},810);
 }
 if(end&&done)done(600);
}
export const shakeHands=root=>{for(const el of root.querySelectorAll('.h3Big'))timed(el,{transform:['none','translateY(-22px)','translateY(7px)','translateY(-14px)','none']},460);};

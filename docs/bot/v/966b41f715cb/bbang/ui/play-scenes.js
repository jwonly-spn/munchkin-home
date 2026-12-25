// 놀이 그림(ui/play-scenes/)을 쓸 때 한 번만 읽어요. 그림 파일은 받은 것에서 player.js·player.css·ox.js·typing.js 를 고쳐 써요.
// 그림 파일은 옛 방식 글이라 이름표를 직접 읽지 못해요. 봇 이름(bot)과 구석의 고양이(cat)는 여기서 넘겨요.
import {look} from '../look-name.js';
const GAMES=['russian','idle','rps','dice','lotto','fish','fortune','ox','typing','battle','draw','pick','roulette','reaction'];
const add=name=>new Promise((done,fail)=>{
 const s=document.createElement('script');
 s.async=false;s.src=new URL(`./play-scenes/${name}.js`,import.meta.url).href;s.onload=done;s.onerror=()=>{s.remove();fail(Error('놀이 그림을 읽지 못했어요.'));};
 document.head.append(s);
});
let art=null,all=null;
// 큰 화면의 손처럼 그림 조각만 쓸 때. 못 읽으면 다음에 다시 읽어 봐요.
export const playArt=()=>art??=add('player').then(()=>Object.assign(globalThis.PlayScenes.art,{bot:look.mascot,cat:look.art.mini?`<img class="mumu-scene" src="${look.art.mini}" alt="">`:null})).catch(e=>{art=null;throw e;});
export const playScenes=()=>all??=playArt().then(()=>Promise.all(GAMES.map(add))).then(()=>globalThis.PlayScenes).catch(e=>{all=null;throw e;});
// 앱 색 테마와 같은 이름이에요(ui/appearance.js).
export const sceneTheme=()=>{const {appearance,palette}=document.documentElement.dataset;return appearance==='dark'?'space':palette==='mono'?'milk':'iris';};

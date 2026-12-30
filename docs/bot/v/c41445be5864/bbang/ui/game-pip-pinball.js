// 놀이 작은 창의 핀볼 판. 큰 화면(screens/stage/pinball.js)과 같은 판을 같은 때에 맞춰 그려요.
//  창이 비켰다 돌아오거나 접었다 펴도 처음부터가 아니라 지금 장면부터예요(지난 시간을 엔진이 알려 줘요).
import {mount as board} from '../../pinball.js';

const PEOPLE=60;
export function pinScene(box){
 const canvas=document.createElement('canvas');canvas.className='gpPin';box.append(canvas);
 const game=board(canvas);
 let round='',ready='';
 return {
  // at: 이 답을 받은 때(performance.now)
  update({round:r,people=[],kind,last,places},at){
   if(r?.names){
    if(r.id===round)return;
    round=r.id;ready='';
    game.reset(r.names,r.seed,r.kind,r.last,r.places);game.play(r.ago+(performance.now()-at)/1000);
    return;
   }
   round='';
   // 기다리는 동안에는 지금 뽑힐 사람들이 출발선에 서 있어요
   const list=people.slice(0,PEOPLE),key=JSON.stringify([list,kind,last,places]);
   if(key===ready)return;
   ready=key;game.reset(list,7,kind,last,places);
  },
  redraw:game.redraw,
  dispose(){game.destroy();canvas.remove();}
 };
}

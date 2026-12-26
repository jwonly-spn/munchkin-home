// 신기능 팝업을 언제 한 번 띄울지 정하는 부품(2026-12-23). 봇은 bot.js, 모바일은 자기 연결 파일이 필요한 것을 넘겨요.
//
// newsOnce({news, live, guiding, busy, seen, mark, open?, prepare?, doc?}) → tick() → 'wait' | 'open' | 'done'
//  news          넣을 목록({id, items}). list.js 와 같은 모양
//  live()        방송 중인가          guiding()   처음 안내 중인가
//  busy()        글을 쓰는 중이거나 다른 큰 창이 떠 있나
//  seen(id)      이미 봤나(기다려도 돼요). 읽지 못하면 오류를 내요. 그때는 띄우지 않고 나중에 다시 물어요
//  mark(id)      봤다고 적기(기다려도 돼요). 못 적으면 오류를 내요. 적힐 때까지 다시 적어요
// tick 은 화면을 다시 그릴 때마다 불러요. 'done' 이 나오면 더 부르지 않아도 돼요. 'open' 은 이번에 띄웠다는 뜻이에요.
import {openNews,prepareNews,shownItems} from './popup.js';

export const RETRY_MS=5000,MARK_TRIES=20;

export function newsOnce({news,live,guiding,busy,seen,mark,open=openNews,prepare=prepareNews,doc=globalThis.document,now=Date.now,later=(fn,ms)=>setTimeout(fn,ms)}){
  let state=shownItems(news).length?'ask':'done',retryAt=0,css;
  async function look(){
    state='asking';
    try{
      if(await seen(news.id)){state='done';return;}
      css=await prepare(doc);state='ready';
    }catch(e){console.error(e);retryAt=now()+RETRY_MS;state='ask';}
  }
  // 띄우자마자 적어요. 닫을 때 적으면 창을 둔 채 PC 가 꺼졌을 때 또 떠요
  async function note(tries=MARK_TRIES){
    try{await mark(news.id);}
    catch(e){if(tries>1)later(()=>void note(tries-1),RETRY_MS);else console.error(e);}
  }
  return function tick(){
    if(state==='done')return 'done';
    if(state==='ask'&&now()>=retryAt)void look();
    if(state!=='ready'||live()||guiding()||busy())return 'wait';
    // 그리다 오류가 나도 본 것으로 적어요. 그러지 않으면 화면을 그릴 때마다 또 떠서 아무것도 못 눌러요
    let box=true;try{box=open({news,css,doc});}catch(e){console.error(e);}
    if(!box)return 'wait';
    state='done';void note();
    return 'open';
  };
}

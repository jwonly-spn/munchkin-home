// 신기능 팝업을 먼치킨 봇 PC 화면에 잇는 부품(2026-12-23). bbang/ui/after-update.js 가 봇일 때만 불러요.
//  봤다는 표시는 이 PC 의 화면 설정 파일(ui-preferences.json)에 적어요. 엔진이 디스크까지 쓴 뒤에 답해서 갑자기 꺼져도 남아요.
import {newsOnce} from './launch.js';
import {BOT_NEWS} from './list.js';

export const SEEN_KEY='jun-care-munchkin-news';
const PREFS='/api/ui-preferences';

async function answer(res){
  if(!res.ok)throw Error('신기능 팝업을 본 기록을 읽거나 적지 못했어요.');
  return res.json();
}
// 화면 설정 파일에 봤다고 적기 · 읽기
export function seenFile(ask=(...a)=>fetch(...a)){
  const read=async()=>answer(await ask(PREFS,{cache:'no-store'}));
  return {
    seen:async id=>(await read())?.values?.[SEEN_KEY]===id,
    async mark(id){
      const {restoreStamp=null}=await read();
      await answer(await ask(PREFS,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({values:{[SEEN_KEY]:id},restoreStamp})}));
    }
  };
}

// 글 쓰는 중 · 큰 창 · 업데이트 예약은 부르는 쪽(after-update.js calmNow)이 먼저 봐요
export function botNews({live,busy=()=>false,news=BOT_NEWS,win=globalThis.window,...rest}){
  return newsOnce({news,live,busy,guiding:()=>win?.junApp?.guide==='wait'||Boolean(win?.document?.querySelector?.('.mgGuide')),...seenFile(),...rest});
}

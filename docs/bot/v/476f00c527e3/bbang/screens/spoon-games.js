// 스푼 공식 럭키박스·퀴즈와 내 아이템 보관함 (2026-12-21 무무 최종 점검).
// 럭키박스·퀴즈의 알림과 창은 ui/live-games.js 하나가 맡고, 여기에는 엔진과 주고받는 부분과 단추·보관함만 둬요.
// 예전 송출 화면(live-games.js · live-dashboard-ui.js)이 쓰던 엔진 길을 그대로 써요:
//   GET /api/live-games · POST /api/live-games/action · GET /api/live-dashboard?kind=inventory · POST /api/live-action(useItem)
// 결과를 모르는 요청은 자동으로 다시 보내지 않아요(엔진도 같은 약속).
import {api} from '../api.js';
import {ico} from '../icons.js';
import {$,ask,dialog,esc,notify} from '../ui/common.js';

export const GAME_NAMES={luckyBox:'럭키박스',quiz:'퀴즈'};
const OPTION_NAMES={luckyBox:'럭키박스 받기',quiz:'퀴즈 받기'};
const fmt=n=>Number.isFinite(n)?n.toLocaleString('ko-KR'):'미확인';

// 방송 만들 때 받기를 켜지 않았으면 창 맨 위에 알려요(받은 것이 있으면 목록은 그대로 보여요).
export function gameHint(options,kind){
  if(options?.[kind]===true)return '';
  return `방송 만들 때 ‘${OPTION_NAMES[kind]}’를 켜야 해요.\n지금 방송은 ${GAME_NAMES[kind]}를 받지 않게 만들어졌어요.\n다음 방송을 만들 때 켜 주세요.`;
}
export const needsAction=item=>item?.phase==='received'||item?.phase==='accepted';
export const pendingCount=(snapshot,kind)=>(snapshot?.items||[]).filter(i=>i.kind===kind&&needsAction(i)).length;
export function gameRequest(snapshot,item,action,selectedNumber){
  return {token:snapshot.token,liveId:snapshot.liveId,donationId:item.id,action,...(action==='select'?{selectedNumber}:{})};
}
// 엔진(src/live-dashboard.mjs itemLimit)과 같은 셈: 한도가 비면 1개, 남은 개수를 모르면 1개, 0 이면 못 써요.
export const itemLimit=item=>{const left=item?.remaining??1;return left<1?0:Math.min(left,item?.maxUse||1,1000);};
export function itemUseBody(page,item,combo,requestId){
  return {action:'useItem',itemId:item.id,combo,token:page.token,liveId:page.liveId,requestId};
}

// 화면 없이도 시험할 수 있게 엔진과 주고받는 부분만 따로 둬요.
export function gamesController(call=api){
  let snapshot=null,busy=false,reading=false,turn=0;
  return {
    get snapshot(){return snapshot;},
    get busy(){return busy;},
    async poll(){
      if(reading||busy)return snapshot;
      reading=true;
      const asked=turn;
      // 묻는 사이에 열기·고르기를 보냈으면 늦게 온 옛 답으로 덮지 않아요.
      try{const next=await call('/api/live-games');if(asked===turn)snapshot=next;}
      catch{if(snapshot)snapshot={...snapshot,ready:false};}
      finally{reading=false;}
      return snapshot;
    },
    async act(item,action,selectedNumber){
      if(busy||!snapshot?.ready)throw Error('방송 연결을 확인해 주세요.');
      busy=true;turn++;
      try{snapshot=await call('/api/live-games/action',gameRequest(snapshot,item,action,selectedNumber));return snapshot;}
      finally{busy=false;turn++;}
    }
  };
}
// 럭키박스·퀴즈 단추 처리. 이미 처리 중이면 알림 없이 조용히 돌아가요(빨리 두 번 눌러도 '방송 연결을 확인' 같은 엉뚱한 알림이 뜨지 않게). → 보냈으면 true
export async function runGameAction(games,item,action,n,{tell=notify,after=async()=>{}}={}){
  if(games.busy)return false;
  try{await games.act(item,action,n);}
  catch(error){tell(`${GAME_NAMES[item.kind]} 처리를 확인하지 못했어요.\n${error.message}\n같은 일을 막으려고 다시 보내지 않아요.`);}
  finally{await after();}
  return true;
}
export async function useInventoryItem(page,item,combo,call=api){
  const limit=itemLimit(item);
  if(!limit)throw Error('남은 아이템이 없어요.');
  if(!Number.isInteger(combo)||combo<1||combo>limit)throw Error(`1~${fmt(limit)}개 사이로 적어 주세요.`);
  return call('/api/live-action',itemUseBody(page,item,combo,crypto.randomUUID()));
}

export function statusText(item){
  if(item.phase==='received')return '아직 열지 않았어요.';
  if(item.phase==='accepted')return item.choices?.length?'하나를 골라 주세요.':'보기를 확인하지 못했어요.\n스푼 화면을 확인해 주세요.';
  if(item.phase==='opening'||item.phase==='selecting'||item.phase==='waiting')return '스푼에서 결과를 기다리고 있어요.';
  if(item.phase==='result')return `결과: ${item.isSuccess===true?'성공':item.isSuccess===false?'아쉬워요':'확인 필요'}\n받은 스푼 ${fmt(item.executionAmount)}`;
  return item.error||'처리 결과를 확인하지 못했어요.\n스푼 화면을 확인해 주세요.';
}

export async function openInventory(ctx,{liveId,canAct}){
  const box=dialog('아이템 보관함','<p class="sgState" role="status">불러오는 중…</p><div class="sgList"></div>','spoonGames');
  const list=$('.sgList',box),state=$('.sgState',box);
  let page=null,busy=false;
  const usable=()=>canAct()&&ctx.current().state.broadcast.liveId===liveId;
  async function load(){
    try{page=await api('/api/live-dashboard?kind=inventory');page={...page,items:Array.isArray(page?.items)?page.items:[]};}
    catch(error){if(box.open)state.textContent='보관함을 불러오지 못했어요.\n'+error.message;return;}
    if(!box.open)return;
    state.textContent=usable()?'가진 DJ 아이템이에요.\n고른 개수만큼 지금 방송에서 써요.':'아이템은 방송 중에 쓸 수 있어요.';
    list.innerHTML=page.items.length?page.items.map((item,i)=>{
      const limit=itemLimit(item);
      return `<section class="sgItem"><div class="between"><b>${esc(item.title)}</b><small>남은 개수 ${fmt(item.remaining)}</small></div>
        <div class="row sgUse"><label class="field row"><span>개수</span><input type="number" min="1" max="${Math.max(1,limit)}" value="1" aria-label="${esc(item.title)} 쓸 개수" ${limit?'':'disabled'}></label>
        <button class="primary" data-item="${i}" ${limit&&usable()&&!busy?'':'disabled'}>쓰기</button></div>
        <small>${limit?`한 번에 ${fmt(limit)}개까지 쓸 수 있어요.`:'남은 아이템이 없어요.'}</small></section>`;
    }).join(''):'<p class="sgEmpty">가진 DJ 아이템이 없어요.</p>';
  }
  list.onclick=async e=>{
    const b=e.target.closest('[data-item]');if(!b||b.disabled||busy||!page)return;
    const item=page.items[b.dataset.item],combo=Number($('input',b.parentElement).value);
    if(!await ask('아이템 쓰기',`${item.title} ${combo}개를 지금 방송에서 쓸까요?\n가진 개수에서 빠져요.`,'쓰기'))return;
    if(!usable())return notify('방송 연결을 확인해 주세요.');
    busy=true;b.disabled=true;
    try{await useInventoryItem(page,item,combo);notify('아이템을 썼어요.\n남은 개수를 다시 불러올게요.');}
    catch(error){notify(`아이템 사용 결과를 확인하지 못했어요.\n${error.message}\n두 번 쓰지 않게 남은 개수를 먼저 확인해 주세요.`);}
    finally{busy=false;if(box.open)await load();}
  };
  await load();
  return box;
}

export const gameButtons=(lead='')=>`<div class="spoonOfficial" role="group" aria-labelledby="spoonTitle">${lead}
  <button id="luckyBox" class="soft" data-official="luckyBox">${ico('Gift')}럭키박스<b></b></button>
  <button id="quizBox" class="soft" data-official="quiz">${ico('Star')}퀴즈<b></b></button>
  <button id="myItems" class="soft" data-official="items">${ico('Folder')}아이템</button></div>`;

// 스푼 후원 순위(2026-12-21 무무 최종 점검): 예전 송출 화면 live-dashboard-ui.js 의 ‘이번 방송 후원 · 내 방송 누적 후원’을
// 무무 청취자 화면의 한 탭으로 둬요. 봇 자체 점수 순위(‘순위’ 탭)와는 따로예요.
import {api} from '../api.js';
import {esc} from '../ui/common.js';
import {has} from '../look-name.js';

export const RANK_KINDS={sponsors:'이번 방송 후원',cumulative:'내 방송 누적 후원'};
export const rankPath=(kind,cursor)=>`/api/live-dashboard?kind=${kind}${cursor?'&cursor='+encodeURIComponent(cursor):''}`;
export function rankBlock(broadcast){
  if(broadcast?.state!=='streaming')return '방송을 시작하면 스푼 후원 순위가 보여요.';
  if(has.spoon&&broadcast.type!==0)return '스푼 후원 순위는 전체 공개 방송에서만 볼 수 있어요.';
  return '';
}
export function mergeRows(rows,incoming){return [...new Map([...rows,...incoming].map(row=>[row.id,row])).values()];}

const fmt=n=>Number.isFinite(n)?n.toLocaleString('ko-KR'):'미확인';
const photo=p=>/^https:\/\//i.test(p.profileUrl||'')?`<img loading="lazy" referrerpolicy="no-referrer" src="${esc(p.profileUrl)}" alt="">`:'';

export function mountSpoonRanks(box,{active,current,call=api}){
  let kind='sponsors',rows=[],next=null,busy=false,revision=0,timer=0,note='',expanded=false;
  const shown=()=>active()&&box.isConnected;
  function paint(){
    if(!shown())return;
    const block=rankBlock(current().state.broadcast);
    box.innerHTML=`<div class="between"><h2>스푼 후원 순위</h2><button type="button" class="plain" data-sr="reload">새로고침</button></div>
      <div class="row pFilters">${Object.entries(RANK_KINDS).map(([k,v])=>`<button type="button" data-sr="kind:${k}" aria-pressed="${kind===k}">${v}</button>`).join('')}</div>
      <p class="pSpoonHint">${block?esc(block):kind==='cumulative'?has.spoon?'내 방송에 지금까지 보낸 스푼 순서예요.<br>스푼에서 불러온 값이에요.':'내 방송에 지금까지 보낸 스푼 순서예요.<br>통장에 적힌 후원을 모두 더한 값이에요.':'이번 방송에 보낸 스푼 순서예요.<br>5초마다 새로 불러와요.'}</p>
      ${note?`<p class="pSpoonHint" role="alert">${esc(note)}</p>`:''}
      <div class="pList">${block?'':rows.length?rows.map((p,i)=>`<div class="row pPerson pSpoonRow"><small>${i+1}</small>
        <span class="avatar tone${i%5}" aria-hidden="true">${esc(Array.from(p.nickname||p.tag||'?')[0])}${photo(p)}</span>
        <div class="grow"><b>${esc(p.nickname||'청취자')}</b>${p.tag?`<small>@${esc(p.tag)}</small>`:''}</div><small>${fmt(p.spoons)} 스푼</small></div>`).join('')
        :`<p class="pEmpty">${busy?'불러오는 중…':'아직 후원한 청취자가 없어요.'}</p>`}
      ${next&&!block?'<button type="button" class="soft" data-sr="more">더 보기</button>':''}</div>`;
  }
  async function load(more=false){
    if(busy||!shown()||rankBlock(current().state.broadcast))return paint();
    const ticket=revision;busy=true;if(!more)paint();
    try{
      const page=await call(rankPath(kind,more?next:null));
      if(ticket!==revision||!shown())return;
      const incoming=page.rows??[];
      rows=more?mergeRows(rows,incoming):incoming;expanded=more;next=page.next||null;note=page.cumulativeError||'';
    }catch(error){if(ticket===revision)note=`순위를 불러오지 못했어요.\n${error.message}${rows.length?'\n보이는 목록은 마지막으로 불러온 값이에요.':''}`;}
    finally{busy=false;if(ticket!==revision&&shown())void load();else paint();}
  }
  box.onclick=e=>{
    const b=e.target.closest('[data-sr]');if(!b)return;
    const [op,value]=b.dataset.sr.split(':');
    if(op==='kind'&&value!==kind){kind=value;revision++;rows=[];next=null;note='';void load();}
    else if(op==='reload')void load();
    else if(op==='more')void load(true);
  };
  void load();
  timer=setInterval(()=>{if(!shown())return clearInterval(timer);if(kind==='sponsors'&&!expanded&&!document.hidden)void load();},5000);
  return {dispose(){revision++;clearInterval(timer);}};
}

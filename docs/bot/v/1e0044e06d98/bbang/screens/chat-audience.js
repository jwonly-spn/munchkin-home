// 채팅 칸의 [청취자] 탭(2026-12-22 지원 님 "모든 채팅 보관한 채팅 저쪽에 리액션 빼고 청취자 목록 넣어 ·
//  청취자 목록, 그 이번 방송 스푼후원 순위 좋아요 순위 누적 스푼 순위 이렇게 넣어").
//  채팅 자리에 열리고 안에서 네 칸을 바꿔 봐요. 순위는 1~3등을 진하게, 1등과 견준 막대를 같이 그려요.
//  길: GET /api/live-dashboard?kind=listeners|sponsors|likes|cumulative → {rows,next}
//   (likes 는 {rows:[{id,nickname,tag,profileUrl,likes}],next:null} — 엔진에 아직 없으면 "아직 불러올 수 없어요")
import {api} from '../api.js';
import {ico} from '../icons.js';
import {esc} from '../ui/common.js';
import {rankBlock,mergeRows,rankPath} from './spoon-ranks.js';
import {photoHtml} from './chat-person.js';

export const AUDIENCE_KINDS=[['','청취자 목록'],['sponsors','이번 방송 스푼'],['likes','좋아요 순위'],['cumulative','누적 스푼']];
const fmt=n=>Number.isFinite(n)?n.toLocaleString('ko-KR'):'—';
const valueOf=(kind,p)=>kind==='likes'?p.likes:p.spoons;

export function chatAudience(host,{active,current,liveId,open,call=api}){
  let kind='',rows=[],next=null,busy=false,note='',failed=false,timer=0,revision=0,shown=false,expanded=false,totals={};
  host.innerHTML=`<div class="ptabs" role="tablist" aria-label="청취자 보기">${AUDIENCE_KINDS.map(([k,n])=>
    `<button type="button" role="tab" data-rank="${k}" aria-selected="${k===kind}">${n}</button>`).join('')}</div>
    <div class="row phead"><b></b><span></span></div><div class="plist"></div>`;
  const list=host.querySelector('.plist'),title=host.querySelector('.phead b'),side=host.querySelector('.phead span');
  const visible=()=>shown&&active()&&host.isConnected;
  function heading(){
    const n=Number.isSafeInteger(totals.listeners)?totals.listeners:rows.length;
    if(kind==='')return ['지금 듣는 청취자 '+n.toLocaleString()+'명','누르면 답하기 · 포인트 · 매니저'];
    if(kind==='sponsors')return ['이번 방송 스푼 후원 순위',Number.isSafeInteger(totals.spoons)?'모두 '+fmt(totals.spoons):''];
    if(kind==='likes')return ['이번 방송 좋아요 순위',Number.isSafeInteger(totals.likes)?'모두 '+fmt(totals.likes):''];
    return ['내 방송 누적 스푼 순위','지금까지'];
  }
  const avatar=p=>`<span class="avatar">${photoHtml(/^https:\/\//i.test(p.profileUrl||'')?p.profileUrl:null,p.nickname||p.tag||'?')}</span>`;
  function paint(){
    if(!host.isConnected)return;
    for(const b of host.querySelectorAll('[data-rank]'))b.setAttribute('aria-selected',String(b.dataset.rank===kind));
    const [t,s]=heading();title.textContent=t;side.textContent=s;
    const block=kind==='sponsors'||kind==='cumulative'?rankBlock(current().state.broadcast):'';
    if(block||failed||note&&!rows.length){list.innerHTML=`<p class="chatPaneEmpty" role="status">${esc(block||note)}</p>`;return;}
    if(!rows.length){list.innerHTML=`<p class="chatPaneEmpty">${busy?'불러오는 중…':kind===''?'아직 들어온 청취자가 없어요.':kind==='likes'?'아직 좋아요를 누른 청취자가 없어요.':'아직 후원한 청취자가 없어요.'}</p>`;return;}
    const top=Math.max(1,...rows.map(p=>valueOf(kind,p)).filter(Number.isFinite));
    const unit=kind==='likes'?'하트':'스푼';
    list.innerHTML=(note?`<p class="pnote" role="alert">${esc(note)}</p>`:'')+rows.map((p,i)=>kind===''
      ?`<button type="button" class="row prow" data-person="${i}">${avatar(p)}<span class="who"><b class="cut">${esc(p.nickname||'청취자')}</b>${p.isManager?'<span class="tg">매니저</span>':''}
        <small class="cut">${p.tag?'@'+esc(p.tag):''}${Number.isFinite(p.cumulativeSpoons)&&p.cumulativeSpoons>0?' · 누적 '+fmt(p.cumulativeSpoons)+'스푼':''}</small></span><span class="go" aria-hidden="true">${ico('ChevronRight')}</span></button>`
      :`<div class="row prow"><span class="rk${i<3?' top':''}">${i+1}</span>${avatar(p)}<span class="who"><b class="cut">${esc(p.nickname||'청취자')}</b>
        <span class="bar"><i style="width:${Math.max(2,Math.round((valueOf(kind,p)||0)/top*100))}%"></i></span></span><span class="val"><small>${unit}</small>${fmt(valueOf(kind,p))}</span></div>`).join('')+
      (next?'<button type="button" class="soft pmore" data-more>더 보기</button>':'');
  }
  async function load(more=false){
    if(busy||!visible())return paint();
    const block=kind==='sponsors'||kind==='cumulative'?rankBlock(current().state.broadcast):'';
    if(block)return paint();
    const ticket=++revision,asked=kind;busy=true;if(!more&&!rows.length)paint();
    try{
      const page=await call(rankPath(asked===''?'listeners':asked,more?next:null));
      if(ticket!==revision||asked!==kind)return;
      if(page.liveId!=null&&page.liveId!==liveId)throw Error('방송이 바뀌었어요.');
      if(!Array.isArray(page.rows))throw Error('목록 모양이 달라요.');
      rows=more?mergeRows(rows,page.rows):page.rows;next=page.next||null;expanded=more;failed=false;
      note=page.cumulativeError&&asked===''?'':page.cumulativeError||'';
    }catch(error){
      if(ticket!==revision||asked!==kind)return;
      if(asked==='likes'){failed=true;rows=[];note='좋아요 순위를 아직 불러올 수 없어요.';}
      else note='목록을 불러오지 못했어요. '+error.message+(rows.length?' 보이는 목록은 마지막으로 불러온 값이에요.':'');
    }finally{if(ticket===revision){busy=false;paint();}}
  }
  host.onclick=e=>{
    const tab=e.target.closest('[data-rank]');
    if(tab){
      if(tab.dataset.rank!==kind){kind=tab.dataset.rank;revision++;busy=false;rows=[];next=null;note='';failed=false;expanded=false;paint();void load();}
      return;
    }
    if(e.target.closest('[data-more]'))return void load(true);
    const person=e.target.closest('[data-person]');
    if(person&&kind===''){const p=rows[Number(person.dataset.person)];if(p)open(p);}
  };
  return {
    open(){
      shown=true;paint();void load();
      clearInterval(timer);
      timer=setInterval(()=>{if(visible()&&!document.hidden&&kind!=='cumulative'&&!expanded)void load();},5000);
    },
    close(){shown=false;clearInterval(timer);},
    totals(t){totals=t||{};if(shown)paint();},
  };
}

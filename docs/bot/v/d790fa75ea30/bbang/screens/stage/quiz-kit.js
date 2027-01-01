// 초성 퀴즈 · 업다운 · OX · 밸런스가 같이 쓰는 조각(보상 고르기 · 묶음 고르기 · 남은 시간 · 시작 단추 · 알림).
import {look} from '../../look-name.js';
import {sheet} from './index.js';
import {currentGift} from './match-parts.js';
import {rewardChoices} from '../../../season-kind.js';
import {esc,ico,button,pane,stepper,field,num,paint as draw} from './kit.js';

await sheet('quiz-kit');

// 다시 그려도 펼쳐 둔 칸과 아직 더하지 않은 글은 그대로 둬요. force 는 방금 더했을 때라 글은 비워요.
export function paint(box,html,force=false){
 const open=[...box.querySelectorAll('details')].map(d=>d.open),texts=()=>[...box.querySelectorAll('form [name],.qBulk')];
 const was=force?[]:texts().map(n=>[n.name,n.type==='radio'?n.value:'',n.type==='radio'?n.checked:n.value]);
 if(!draw(box,html,force))return false;
 box.querySelectorAll('details').forEach((d,i)=>{if(open[i])d.open=true;});
 for(const n of texts()){const w=was.find(([name,v])=>name===n.name&&v===(n.type==='radio'?n.value:''));if(w)n[n.type==='radio'?'checked':'value']=w[2];}
 return true;
}

export const clock=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
export const face=name=>`<span class="qFace">${esc([...String(name||'?')][0])}</span>`;
// 채팅 말풍선: 청취자가 실제로 치는 글이 곧 놀이 방법이에요.
export const bubble=(name,text,mark='')=>`<div class="qBubble">${face(name)}<p><small>${esc(name)}</small><b>${esc(text)}</b></p>${mark}</div>`;
// 청취자가 치는 명령어. 누르면 복사돼요.
export const cmd=text=>`<button type="button" class="qCmd" data-copy="${esc(text)}" title="누르면 복사해요">${esc(text)}</button>`;
export const tick=`<i class="qTick">${ico('Check')}</i>`;
export const crown='<svg class="qCrown" viewBox="0 0 48 36" aria-hidden="true"><path d="M5 32 2 9l12 9L24 3l10 15 12-9-3 23Z" fill="#ffc62b" stroke="#b77a00" stroke-width="2.4" stroke-linejoin="round"/></svg>';
// 남은 시간: 줄어드는 막대 + 큰 숫자. 10초 아래면 색이 바뀌어요.
export const timer=(left,limit)=>left==null?'':`<div class="qTime${left<=10?' hurry':''}" role="timer" aria-label="남은 시간 ${left}초"><span><i style="width:${Math.min(100,Math.max(0,left/(limit||left||1)*100)).toFixed(1)}%"></i></span><b>${clock(left)}</b></div>`;
// 몇 번째 문제인지: 점(20개까지) 또는 글자
export const steps=(now,total,unit)=>`<div class="qSteps"><b>${now}<small> / ${total}${unit}</small></b>${total>1&&total<=12?`<span aria-hidden="true">${Array.from({length:total},(_,i)=>`<i class="${i+1<now?'past':i+1===now?'now':''}"></i>`).join('')}</span>`:''}</div>`;

// 방송 전에 혼자 한 문제 풀어 보기(방송에는 아무것도 안 나가요)
export const tryButton='<button type="button" class="bare" data-do="tryit">혼자 해 보기</button>';
export async function tryIt(kit){
 const q=await kit.call('play-preview',{game:kit.item.id});if(!kit.alive())return;
 const d=kit.dialog('혼자 해 보기',`<p class="qTry">${esc(q.question)}</p><button type="button" class="primary">정답 보기</button>`,'qTryBox'),b=d.querySelector('.primary');
 b.onclick=()=>{b.remove();d.querySelector('.qTry').textContent=[q.answer,q.result].filter(Boolean).join('\n');};
}
// 시작 단추. 꺼져 있던 퀴즈는 시작할 때 엔진이 켜요. 못 누를 때는 왜인지 바로 옆에 한 줄만 써요.
export function starter(kit,text){
 const s=kit.state,why=!kit.live?'방송을 켜면 시작할 수 있어요':s.busy?'지금 하는 놀이가 끝나면 시작할 수 있어요':s.paying?'지난 판 보상을 주고 있어요':'';
 return `<button type="button" class="qStart" data-act="start"${why?' disabled':''}>${ico('Play')}${esc(text)}</button>${kit.live||!['chosung','updown'].includes(kit.item.id)?'':tryButton}${why?`<small class="qWhy">${esc(why)}</small>`:''}`;
}
export async function finish(kit){
 // 되묻는 사이 자동 미니게임이 다음 판을 열었으면 그 판은 끝내지 않아요.
 const id=kit.state.active?.id;
 if(!await kit.ask('지금 끝낼까요?',kit.item.name,'끝내기')||!kit.alive())return;
 await kit.refresh();
 if(kit.state.active?.id!==id)return kit.notify('그 판은 이미 끝났어요.');
 return kit.run('stop');
}

const kinds=[['none','없음','🙅'],['lotto','복권','🎫'],['points','포인트','🪙'],['roulette','룰렛권','🎡'],['nyang','냥','🐱'],['custom','직접 주기','🎁']];
export function reward(kit,path,title){
 const r=currentGift(path.split('.').reduce((v,k)=>v?.[k],kit.config))||{kind:'none'},wheels=[{id:'basic',name:'기본 룰렛'},...(kit.options.roulettes||[]).filter(x=>x.id!=='basic')];
 const unit={lotto:'장',points:'P',roulette:'장',nyang:'냥'}[r.kind];
 return pane(title,`<div class="qTiles six" role="group" aria-label="${esc(title)}">${rewardChoices(kinds).map(([id,name,pic])=>`<button type="button" class="qTile" data-do="gift:${id}" aria-pressed="${id===(r.kind||'none')}"><i>${pic}</i>${name}</button>`).join('')}</div>`
  +(unit?stepper(path+'.amount','한 사람에게',r.amount||1,{min:1,max:r.kind==='points'||r.kind==='nyang'?1000000:1000,step:r.kind==='points'||r.kind==='nyang'?10:1,unit}):'')
  +(r.kind==='roulette'&&wheels.length>1?`<label class="stgField"><b>어떤 룰렛</b><select data-field="${path}.rouletteId">${wheels.map(w=>`<option value="${esc(w.id)}"${w.id===(r.rouletteId||'basic')?' selected':''}>${esc(w.name)}</option>`).join('')}</select></label>`:'')
  +(r.kind==='custom'?field(path+'.text','무엇을 줄까요',r.text||'',{placeholder:'신청곡 1순위',max:60}):''));
}
// 직접 주기는 빈 글이면 엔진이 받지 않아서 봇에서는 처음 글을 채워 둬요(match-parts.js newGift 와 같아요).
export const giftTo=(kit,path,update)=>kind=>{kit.change(path,{kind,amount:1,text:kind==='custom'&&look.id==='munchkin'?'노래 한 곡':''});update();};
export const giftName=(text)=>text&&text!=='없음'?`<span class="qGift">🎁 ${esc(text)}</span>`:'';

const pics={animal:'🐶',food:'🍜',country:'🗺️',fruit:'💪',job:'👩‍🚒',thing:'📦',place:'🏫',nature:'🌈',sport:'⚽',clothes:'👕',plant:'🌷',common:'💡',science:'🔬',body:'💪',korea:'🏯',world:'🌍',word:'📖',sports:'⚽',life:'🏠',daily:'🛋️',love:'💌',power:'⚡',travel:'🧳',work:'🏢',play:'🎮',taste:'🍦'};

export const packs=(rows,chosen,extra='',cls='')=>`<div class="qTiles ${cls}" role="group" aria-label="묶음">${rows.map(p=>{const id=p.key||p.id;return `<button type="button" class="qTile" data-do="pack:${id}" aria-pressed="${chosen.includes(id)}" title="${num(p.count)}개"><i>${pics[id]||'✨'}</i>${esc(p.name||p.label)}</button>`;}).join('')}${extra}</div>`;
export const flip=(list,id)=>list.includes(id)?list.filter(x=>x!==id):[...list,id];

// 꼭 알아야 할 때만 나오는 줄: 못 준 보상 · 이름이 겹친 명령어
export const alerts=s=>[
 ...(s.shadowed||[]).map(n=>`<p><b>${esc(n)}</b>는 단축 명령어에도 있어서 놀이가 답하지 않아요. 단축 명령어 이름을 바꿔 주세요.</p>`),
 ...(s.rewardErrors||[]).map(e=>`<p><b>${esc(e.nickname)}</b> 님에게 보상을 못 줬어요: ${esc(e.reward)}. 직접 챙겨 주세요.</p>`)
].join('');
// 정답 · 시작 소리 고르기(예전 '꾸미기 · 소리' 창 그대로)
export const sounds=()=>`<div class="stgStep"><b>방송에 나가는 소리</b>${button('소리 고르기',{act:'tool:decor',icon:'ListMusic'})}</div>`;
// 시상대: 많이 맞힌 세 사람
export const podium=(rows,unit)=>`<ol class="qPodium">${[1,0,2].map(i=>rows[i]?`<li class="p${i+1}">${i?'':crown}${face(rows[i].nickname)}<b>${esc(rows[i].nickname)}</b><span><strong>${i+1}</strong><small>${rows[i].count}${unit}</small></span></li>`:'').join('')}</ol>`;

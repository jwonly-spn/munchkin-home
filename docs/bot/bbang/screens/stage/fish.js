// 낚시와 어항: 청취자가 낚은 물고기가 그대로 헤엄치는 어항이에요. 물고기 크기는 진짜 cm 를 따라가요.
// 이름을 누르면(물고기 · 방금 낚은 줄 · 순위) 그 사람 어항으로 바뀌어요.
import {pane,empty,word,button,paint,wire,num,esc,ico} from './kit.js';
import {motion} from '../../ui/motion.js';
import {aquarium,rod,water} from './fish-art.js';

// 엔진과 같은 네 종류(playroom.mjs !낚시): 90cm 넘으면 황금 잉어 · 60 농어 · 30 송어 · 그 아래 빙어
const KINDS=[['빙어','30cm까지'],['송어','31cm부터'],['농어','61cm부터'],['황금 잉어','91cm부터']];
const kindOf=cm=>cm>90?'황금 잉어':cm>60?'농어':cm>30?'송어':'빙어';

// 엔진이 tank 를 주기 전에는 지금 있는 글 줄(progress.fish)에서 이름·마릿수·최고 기록만 읽어요.
function read(state){
 if(state.tank)return {people:state.tank.people||[],catches:state.tank.catches||[],top:state.tank.top,kinds:state.tank.kinds,full:true};
 return {full:false,catches:[],people:(state.progress?.fish||[]).map(t=>/^(.*) {2}(\d+)마리 {2}최고 (\d+)cm$/.exec(t)).filter(Boolean).map(([,name,caught,best])=>({tag:name,name,caught:+caught,best:+best}))};
}

export function mount(box,kit){
 const {fish,defs}=aquarium();
 let who=null,lastSchool='';
 box.innerHTML=defs+'<div class="stgTop"><div class="sea"></div><div class="now"></div></div><div class="stgGrid"><div class="best"></div><div class="book"></div><div class="tips"></div></div>';
 const [sea,now,best,book,tips]=['sea','now','best','book','tips'].map(k=>box.querySelector('.'+k));
 const swim=list=>{
  // 모든 물고기에 같은 축척을 써요. 큰 물고기부터 빈 줄에 나눠 놓아요.
  const rows=Array.from({length:Math.min(3,list.length)},()=>[]);
  list.forEach((f,i)=>rows[i%rows.length].push(f));
  const scale=Math.max(110,...list.map(f=>f.cm));
  if(rows[0]?.length>=3)[rows[0][0],rows[0][1]]=[rows[0][1],rows[0][0]];
  return rows.map((row,j)=>`<div class="swath" style="--columns:${row.length};--rows:${rows.length};--widest:${rows[0].length}">${(j%2?row:row.reverse()).map(f=>{
   const body=`${fish(f.kind)}${f.name?`<b>${esc(f.name)}</b>`:''}`,style='--length:'+Number(f.cm)/scale;
   return f.tag!=null&&f.name?`<button type="button" class="swim" data-do="who:${esc(f.tag)}" aria-label="${esc(f.name)} ${esc(f.kind)} ${f.cm}cm" style="${style}">${body}</button>`:`<span class="swim" style="${style}">${body}</span>`;
  }).join('')}</div>`).join('');
 };
 function update(){
  const on=kit.config.on?.fish===true,{people,catches,top:champ,kinds:sums,full}=read(kit.state),sorted=[...people].sort((a,b)=>b.best-a.best),me=people.find(p=>p.tag===who);
  const hello=(small,title,line='')=>`<div class="hello"><b>${esc(small)}</b><h2>${esc(title)}</h2>${line?`<p>${line}</p>`:''}</div>`;
  let top,inside,foot=`<div class="says">${word('!낚시')}${word('!어항')}</div>`;
  if(me){
   const kinds=me.fish||[],mine=catches.filter(f=>f.tag===me.tag&&f.cm>0).map(({kind,cm})=>({kind,cm}));
   if(me.best>0&&!mine.some(f=>f.cm===me.best))mine.push({kind:kindOf(me.best),cm:me.best});
   inside=swim(mine.sort((a,b)=>b.cm-a.cm).slice(0,12));
   top=hello(`최고 ${me.best}cm`,`${me.name}의 어항`,me.rod?`<span class="rods" role="img" aria-label="낚싯대 ${me.rod}단계">${[1,2,3].map(n=>rod(n<=me.rod)).join('')}</span><span>미끼 ${num(me.bait)}개</span>`:'');
   foot=`<div class="bag">${kinds.map(([k,n])=>`<span>${fish(k)}<b>${num(n)}</b></span>`).join('')}</div>${button('모두의 어항',{run:'who:',kind:'primary',icon:'Users'})}`;
  }else{
   const list=catches.length?catches.slice(0,10):sorted.slice(0,10).map(p=>({tag:p.tag,name:p.name,cm:p.best,kind:kindOf(p.best)}));
   const big=champ||[...catches].sort((a,b)=>b.cm-a.cm)[0];
   inside=swim([...list].filter(f=>f.cm>0).sort((a,b)=>b.cm-a.cm));
   top=!on?hello('꺼짐','오른쪽 위 스위치를 켜 주세요'):big?hello('이번 방송에서 가장 큰 물고기',`${big.name} ${big.cm}cm`):list.length?hello('지금까지 가장 큰 물고기',`${sorted[0].name} ${sorted[0].best}cm`):hello(kit.live?'어항이 비었어요':'방송 전','첫 물고기를 기다려요','청취자가 !낚시를 치면 여기서 헤엄쳐요');
  }
  paint(sea,`<section class="stgHero dark">${water}${top}<div class="stgArt"><div class="school">${inside}</div></div><div class="foot">${foot}</div></section>`);
  if(inside!==lastSchool){
   lastSchool=inside;
   sea.querySelectorAll('.swim').forEach((el,i)=>motion(el,{translate:[(i%2?10:-10)+'px 4px','0 0'],opacity:[0,1]},550,i*36));
  }
  paint(now,pane('방금 낚았어요',catches.length?`<ol class="catches">${catches.slice(0,20).map(c=>`<li><button type="button" class="plain" data-do="who:${esc(c.tag)}"><span class="ic">${fish(c.kind)}</span><span class="grow"><b>${esc(c.name)}</b><small>${esc(c.kind)}${c.bait?' · 미끼':''}</small></span><strong>${c.cm}cm</strong></button></li>`).join('')}</ol>`:empty('이번 방송에서 낚은 물고기가 나와요.')));
  paint(best,pane('최고 기록',sorted.length?`<ol class="catches rank">${sorted.slice(0,50).map((p,i)=>`<li><button type="button" class="plain" data-do="who:${esc(p.tag)}" aria-pressed="${p.tag===who}"><i>${i?i+1:ico('Crown')}</i><span class="grow"><b>${esc(p.name)}</b><small>${num(p.caught)}마리</small></span><strong>${p.best}cm</strong></button></li>`).join('')}</ol>`:empty('아직 기록이 없어요.')));
  const total=k=>sums?sums.find(x=>x[0]===k)?.[1]||0:people.reduce((n,p)=>n+(p.fish?.find(x=>x[0]===k)?.[1]||0),0);
  paint(book,pane('물고기 네 가지',`<div class="kinds">${KINDS.map(([k,size])=>`<div class="${full&&people.length&&!total(k)?'none':''}">${fish(k)}<b>${k}${full&&people.length?` <em>${num(total(k))}마리</em>`:''}</b><small>${size}</small></div>`).join('')}</div>`));
  paint(tips,pane('더 크게 낚으려면',`<ul class="tipList"><li><span class="ic bait">${ico('Heart')}</span><p><b>좋아요나 후원 = 미끼 1개</b><small>미끼를 쓰면 20cm 더 커요</small></p></li><li><span class="ic">${rod(true)}</span><p><b>3마리마다 낚싯대가 자라요</b><small>3단계까지. 단계만큼 던져 가장 큰 것을 잡아요</small></p></li></ul>`));
 }
 wire(box,kit,{who(tag){who=tag||null;update();box.closest('.pBody')?.scrollTo({top:0});}});
 return {update};
}

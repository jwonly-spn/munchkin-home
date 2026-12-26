// 옛 기록 한 번에 잇기(2026-12-24): 옛 봇 화면의 ‘빠르게 잇기’가 하던 일이에요. 청취자 도구에서 열어요(people-more.js).
//  모양과 말은 무무의 ‘청취자 기록 확인’ 창(bbang/screens/import.js showList · reviewPairs)과 같고, 모양 글도 그 창의 것(screens/import.css .moveDialog)을 써요.
//  잇기와 풀기는 엔진의 기록 잇기만 불러요(bot-face-people.mjs join-many · split-many). 미리 골라 두는 사람은 없어요.
import {$,dialog,esc,shortNote} from '/bot/v/e31317783c19/bbang/ui/common.js';
import {sendJoins,sendSplits} from './join-many-send.js';

const MAX=50,SHOW=100; // 한 번에 이을 수 있는 수(엔진 한도) · 한 번에 그리는 줄
const num=n=>Number(n||0).toLocaleString('ko-KR');
const button=(id,name,kind='soft')=>`<button type="button" data-do="${id}" class="${kind}">${name}</button>`;
const person=p=>`#${p.number} ${p.nickname||''}`,old=p=>`${p.nickname||'이름 없음'} @${p.tag}`;
const tickets=p=>typeof p.tickets==='object'?Object.values(p.tickets||{}).reduce((n,x)=>n+(Number(x)||0),0):p.tickets||0;
const rights=p=>[num(p.balance)+'스푼',num(p.points)+'포인트','복권 '+num(p.lotto)+'장','애청지수 레벨 '+num(p.level),'룰렛권 '+num(tickets(p))+'장'].join(' · ');
const requestNote='<small>청취자가 직접 신청했어요.<br>아직 본인 확인을 마치지 않았어요.<br>같은 사람인지 확인한 뒤 연결해 주세요.</small>';
const undoNote='되돌리면 옛 기록은 합치기 전 통장으로 돌아가요.<br>나머지는 새 청취자에게 가요.<br>키우기 같은 놀이 기록은 옛 기록에 남아요.';
const mergeNote='<small>통장과 포인트도 합쳐요.<br>'+undoNote+'</small>';

/** 청취자 도구에 넣는 단추. 이을 상대가 한쪽이라도 없으면 한 줄로만 알려요. */
export const joinTool=(rows=[])=>['old','new'].every(side=>rows.some(p=>p.join?.side===side))?button('joinMany','옛 기록 한 번에 잇기'):'<small>이을 기록이 없어요.</small>';

export function joinMany({request,active,done}){
  const box=dialog('옛 기록 한 번에 잇기','<section tabindex="-1"></section><p role="status"></p>','moveDialog mkJoin');
  const body=$('section',box),notice=$('[role=status]',box),valid=()=>active()&&box.open,chosen=new Map();
  let busy=false,changed=false,data,waiting=[],news=[],candidates=new Map(),mode,text='',finding,made=[];
  box.addEventListener('close',()=>{if(changed&&active())void done();},{once:true});

  function paint(html){body.innerHTML=html;box.scrollTop=0;body.focus({preventScroll:true});}
  async function load(){
    const [all,pending]=await Promise.all([request('directory'),request('pending')]);
    if(!valid())return;
    data=all;candidates=new Map(pending.rows.map(r=>[r.tag,r]));chosen.clear();
    news=all.rows.filter(p=>p.join?.side==='new');
    const sorted=p=>[candidates.get(p.tag)?.requested?0:candidates.has(p.tag)?1:2,-(p.balance||0)];
    waiting=all.rows.filter(p=>p.join?.side==='old').sort((a,b)=>{const x=sorted(a),y=sorted(b);return x[0]-y[0]||x[1]-y[1];});
    mode=waiting.some(p=>candidates.has(p.tag))?'recent':'allRows';
    if(waiting.length&&news.length)showList();else paint('<p>이을 기록이 없어요.</p>'+button('done','확인','primary'));
  }
  const byNumber=n=>data.rows.find(p=>p.number===n);
  const takenBy=n=>[...chosen].find(([,to])=>to===n)?.[0];
  function choose(from,to){
    if(chosen.get(from)===to)chosen.delete(from);
    else if(takenBy(to)==null&&(chosen.has(from)||chosen.size<MAX))chosen.set(from,to);
    else if(chosen.size>=MAX)notice.textContent='한 번에 '+MAX+'명까지 이을 수 있어요.';
  }

  function showList(){
    finding=null;
    const recent=waiting.filter(p=>candidates.has(p.tag)),asks=recent.filter(p=>candidates.get(p.tag).requested),funded=waiting.filter(p=>p.balance>0);
    const sum=f=>num(waiting.reduce((n,p)=>n+(f(p)||0),0));
    paint(`<div class="reunion">
      <div class="between"><h3>다시 만난 후보 ${num(recent.length)}명</h3><small>직접 신청 ${num(asks.length)}명</small></div>
      <p>연결 대기 ${num(waiting.length)}명 · ${sum(p=>p.points)}점 · ${sum(p=>p.balance)}스푼 · 룰렛권 ${sum(tickets)}장</p>
      ${asks.length?requestNote:'<small>닉네임만 같으면 다른 사람일 수 있어요.<br>같은 사람인지 확인한 짝만 골라 주세요.</small>'}
      <div class="moveTabs"><button type="button" data-do="recent">최근 방송</button><button type="button" data-do="allRows">대기 전체 ${num(waiting.length)}</button><button type="button" data-do="funded">잔액 있음 ${num(funded.length)}</button></div>
      <input type="search" aria-label="옛 기록 검색" placeholder="닉네임, 고유닉, 번호 또는 잔액 검색">
      <label class="pickAll"><input type="checkbox" data-pickall> <span></span></label>
      <div class="pairList"></div>
      <small>방송 중 봇이 켜져 있으면 청취자가 ‘!기록연결 내고유닉’으로 신청할 수 있어요.</small>
      ${button('batch','선택한 사람 연결','primary')}
    </div>`);
    const list=$('.pairList',body),search=$('input[type=search]',body),save=$('[data-do=batch]',body),all=$('[data-pickall]',body);
    search.value=text;
    let visible=[];
    // 한꺼번에 고르는 것은 닉네임이 똑같거나 직접 신청했고, 서로 한 명뿐인 짝만이에요. 비슷한 닉네임은 한 명씩 골라요.
    const single=()=>visible.filter(p=>{const c=candidates.get(p.tag);return c?.selectable&&(c.requested||c.same.includes(c.matches[0].number));});
    function render(){
      text=search.value;
      const query=text.trim().toLowerCase(),amount=query.replace(/[,\s]/g,'').replace(/스푼$/,'');
      visible=waiting.filter(p=>(mode!=='recent'||candidates.has(p.tag))&&(mode!=='funded'||p.balance>0)&&(!query||String(p.balance)===amount||
        [p.nickname,'@'+p.tag,...(candidates.get(p.tag)?.matches||[]).flatMap(m=>[m.nickname,'#'+m.number])].some(v=>String(v||'').toLowerCase().includes(query))));
      if(mode==='funded')visible.sort((a,b)=>b.balance-a.balance);
      for(const b of body.querySelectorAll('.moveTabs button'))b.setAttribute('aria-pressed',String(b.dataset.do===mode));
      list.innerHTML=visible.slice(0,SHOW).map(p=>{
        const c=candidates.get(p.tag),to=chosen.get(p.number),one=c?.selectable?c.matches[0]:null,hand=to!=null&&!c?.matches.some(m=>m.number===to);
        const hint=!c?'':c.requested?'직접 신청 · 본인 미확인':c.matches.some(m=>c.same.includes(m.number))?'닉네임 같음':'닉네임 비슷함';
        const chips=c&&!one&&!hand?'<span class="pickChips">'+c.matches.slice(0,4).map(m=>{
          const other=takenBy(m.number);
          return `<button type="button" class="soft" data-choose="${p.number}" data-to="${m.number}" aria-pressed="${to===m.number}"${other!=null&&other!==p.number?' disabled':''}>${esc(person(m))}</button>`;
        }).join('')+'</span>':'';
        const dest=hand?person(byNumber(to)):one?person(one):c?'':'직접 찾아 주세요';
        return `<div class="pairLine"><label>${one||hand?`<input type="checkbox" data-pick="${p.number}" data-to="${hand?to:one.number}" ${to!=null?'checked':''}>`:''}
          <span><b>${esc(old(p))}</b> ${hint?'<em>'+hint+'</em>':''}<small>${esc(rights(p))}</small>→ ${esc(dest)||'같은 사람을 눌러 주세요'}
          ${one&&!hand?'<small>새 번호 · '+esc(rights(one))+'</small>':''}</span></label>
          ${chips}<button type="button" class="soft" data-do="find" data-from="${p.number}">직접 찾기</button></div>`;
      }).join('')+(visible.length>SHOW?`<p>${num(visible.length-SHOW)}명이 더 있어요.<br>검색해서 찾아 주세요.</p>`:'')||
        '<p>'+(query?'검색 결과가 없어요.':'이 목록에는 없어요.<br>대기 전체에서도 확인해 주세요.')+'</p>';
      const ones=single();
      save.disabled=!chosen.size;save.textContent=chosen.size?num(chosen.size)+'명 연결하기':'선택한 사람 연결';
      all.closest('label').hidden=!ones.length;
      all.checked=ones.length>0&&ones.every(p=>chosen.has(p.number));
      $('span',all.closest('label')).textContent='닉네임이 같고 후보가 한 명인 '+num(ones.length)+'명 모두 선택';
    }
    list.onchange=e=>{const {pick,to}=e.target.dataset;if(pick){notice.textContent='';choose(Number(pick),Number(to));render();}};
    list.addEventListener('click',e=>{
      const chip=e.target.closest('[data-choose]');
      if(!chip)return;
      e.preventDefault();notice.textContent='';choose(Number(chip.dataset.choose),Number(chip.dataset.to));render();
    });
    all.onchange=()=>{
      notice.textContent='';
      for(const p of single()){const to=candidates.get(p.tag).matches[0].number;if(chosen.has(p.number)!==all.checked)choose(p.number,to);}
      render();
    };
    search.oninput=render;render();
  }

  // 후보에 없는 사람은 새 번호 가운데서 직접 찾아요.
  function showFind(from){
    finding=byNumber(from);
    paint(`<div class="reunion"><h3>${esc(old(finding))}</h3><p>${esc(rights(finding))}</p>
      <input type="search" aria-label="새로 온 청취자 검색" placeholder="새로 온 청취자 닉네임 또는 번호 검색"><div class="pairList"></div>${button('backList','목록으로')}</div>`);
    const search=$('input[type=search]',body),list=$('.pairList',body),only=finding.join.only;
    search.oninput=()=>{
      const q=search.value.trim().toLowerCase(),free=news.filter(p=>(!only||only.includes(p.number))&&[null,from].includes(takenBy(p.number)??null)&&(!q||person(p).toLowerCase().includes(q)));
      list.innerHTML=free.slice(0,SHOW).map(p=>`<div class="pairLine"><label><span><b>${esc(person(p))}</b><small>${esc(rights(p))}</small></span></label>${button('take:'+p.number,'고르기')}</div>`).join('')+
        (free.length>SHOW?`<p>${num(free.length-SHOW)}명이 더 있어요.<br>검색해서 찾아 주세요.</p>`:'')||'<p>찾는 사람이 없어요.</p>';
    };
    search.oninput();search.focus();
  }
  const pairs=()=>[...chosen].map(([from,to])=>({from:byNumber(from),to:byNumber(to)}));
  function review(){
    if(!chosen.size)return;
    const requested=pairs().some(({from,to})=>candidates.get(from.tag)?.matches.some(m=>m.number===to.number&&m.requested));
    paint('<h3>선택한 '+num(chosen.size)+'명을 연결할까요?</h3>'+(requested?requestNote:'')+'<div class="pairList">'+
      pairs().map(({from,to})=>`<p>${esc(old(from))} → ${esc(person(to))}<small>${esc(rights(from))}</small></p>`).join('')+'</div>'+mergeNote+
      button('backList','다시 선택')+button('commit','확인하고 연결하기','primary'));
  }
  // 안 된 사람은 까닭과 함께 남겨요
  const failures=rows=>rows.length?'<div class="pairList">'+rows.map(r=>`<p>${esc(r.name)}<small>${esc(r.error)}</small></p>`).join('')+'</div>':'';
  // 열 명이 넘으면 어디까지 했는지 보여 줘요
  const step=text=>(at,all)=>{if(at&&valid())notice.textContent=text+' '+num(at)+' / '+num(all);};
  async function commit(){
    const names=new Map(pairs().map(({from,to})=>[to.number,old(from)+' → '+person(to)]));
    changed=true;
    const results=await sendJoins(request,data.generation,pairs().map(({from,to})=>({tag:from.tag,from:from.number,to:to.number})),step('기록을 잇고 있어요.'));
    if(!valid())return;
    const rows=results.map(r=>({...r,name:names.get(r.to)})),good=rows.filter(r=>r.ok),bad=rows.filter(r=>!r.ok),later=good.filter(r=>r.waiting).length;
    made=good.map(r=>({number:r.to,tag:r.tag,name:r.name}));chosen.clear();
    paint(`<h3>${good.length?num(good.length)+'명을 연결했어요.':'연결하지 못했어요.'}</h3>`+(bad.length&&good.length?`<p>${num(bad.length)}명은 연결하지 못했어요.</p>`:'')+failures(bad)+
      (later?`<p>${num(later)}명의 통장은 방송에서 봇을 켜면 합쳐져요.<br>지금도 더한 값으로 보여요.</p>`:'')+
      (good.length?'<small>'+undoNote+'</small>':'')+
      '<div class="row">'+(good.length?button('undo','한 번에 되돌리기'):'')+button('again','남은 기록 확인')+'</div>'+button('done','확인','primary'));
  }
  async function undo(){
    const names=new Map(made.map(p=>[p.number,p.name])),results=await sendSplits(request,made.map(({number,tag})=>({number,tag})),step('연결을 되돌리고 있어요.'));
    if(!valid())return;
    const rows=results.map(r=>({...r,name:names.get(r.number)})),bad=rows.filter(r=>!r.ok);
    const used=rows.filter(r=>r.short).map(r=>({name:r.name,error:shortNote(r.short,num)}));
    made=made.filter(p=>bad.some(r=>r.number===p.number));
    paint(`<h3>${bad.length?num(rows.length-bad.length)+'명을 되돌렸어요.':'연결을 한 번에 되돌렸어요.'}</h3>`+(bad.length?`<p>${num(bad.length)}명은 되돌리지 못했어요.</p>`:'')+failures(bad)+failures(used)+
      '<div class="row">'+(bad.length?button('undo','다시 되돌리기'):'')+button('again','목록으로')+'</div>'+button('done','확인','primary'));
  }
  async function run(work,text){
    if(busy||!valid())return;
    busy=true;body.inert=true;notice.textContent=text;
    try{await work();if(valid())notice.textContent='';}
    catch(e){if(valid()){notice.textContent=e.message||'기록을 확인하지 못했어요. 다시 해 주세요.';notice.scrollIntoView({block:'nearest'});}}
    finally{busy=false;body.inert=false;if(valid()&&!body.contains(document.activeElement))body.focus({preventScroll:true});}
  }
  body.onclick=e=>{
    const b=e.target.closest('[data-do]'),op=b?.dataset.do;
    if(!op||busy)return;
    if(op==='done')return box.close();
    if(op==='commit')return void run(commit,'기록을 잇고 있어요.');
    if(op==='undo')return void run(undo,'연결을 되돌리고 있어요.');
    if(op==='again')return void run(load,'기록을 확인하고 있어요.');
    notice.textContent='';
    if(op==='find')return showFind(Number(b.dataset.from));
    if(op==='batch')return review();
    if(op.startsWith('take:')){chosen.delete(finding.number);choose(finding.number,Number(op.slice(5)));}
    else if(op!=='backList')mode=op;
    showList();
  };
  void run(load,'기록을 확인하고 있어요.');
}

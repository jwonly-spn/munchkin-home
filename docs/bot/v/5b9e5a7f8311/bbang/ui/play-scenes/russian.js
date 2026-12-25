(() => {
'use strict';
const n6 = fn => Array.from({length:6},(_,i)=>fn(i)).join('');
const art = (header,clock) => `<svg viewBox="0 0 316 190" xmlns="http://www.w3.org/2000/svg" role="img">
<defs>
 <g id="chamber">
   <circle cy="-28.5" r="11.6" fill="#101720" stroke="url(#rim)" stroke-width="1.1"/>
   <circle cy="-28.5" r="9.3" fill="url(#hole)" stroke="#405165" stroke-width=".85"/>
 </g>
</defs>
${header}
<g transform="translate(158 86)">
 <circle cy="3" r="47.5" fill="#0b111b" opacity=".72"/>
 <circle r="47.5" stroke="#121924" fill="url(#rim)"/>
 <circle r="44" stroke="#c2cdda" stroke-width=".65" fill="url(#steel)"/>
 <g class="rotor">${n6(i=>`<g transform="rotate(${i*60})"><g class="bore"><use href="#chamber"/></g></g>`)}</g>
 <circle r="13.7" fill="#14202c" stroke="#202733"/>
 <circle r="12.7" fill="url(#rim)"/>
 <circle r="7.8" fill="url(#steel)" stroke="#162537"/>
 <path d="M-3 0H3" stroke="#192839" stroke-width="2.4" stroke-linecap="round"/>
 <path class="pointer" d="M-7-51H7L0-39Z" stroke="#5f4827" stroke-linejoin="round" fill="url(#coin)"/>
 <g class="impact">
   <rect x="-39" y="-16" width="78" height="35" rx="13" fill="#0a1423" opacity=".75"/>
   <rect x="-39" y="-18" width="78" height="35" rx="13" class="badge"/>
   <path d="M-25-15H25" stroke="white" stroke-opacity=".65" stroke-linecap="round"/>
   <text class="result" font-size="21" y="1" fill="#14202a"/>
 </g>
 <g class="award">
   <circle r="42" fill="#17202c" stroke="url(#coin)" stroke-width="2"/>
   <circle r="36" stroke="#ac8c55" fill="none" stroke-dasharray="1 4"/>
   <use href="#crown" y="2"/>
 </g>
 ${n6(i=>`<g transform="rotate(${i*60+30})"><g class="burst" fill="var(--tone)"><use href="#spark" y="-42"/><circle cx="7" cy="-38" r="1.2"/></g></g>`)}
</g>
<g class="seats"></g>
<g class="fired" transform="translate(12 145)">
 ${n6(i=>`<rect x="${i*9}" width="6" height="3.5" rx="1.75"/>`)}
 <text x="0" y="11.5" text-anchor="start" font-size="10.5"/>
</g>
${clock}
<text class="caption" x="158" y="150"/>
</svg>`;

const valid = v => Number.isFinite(v) && v>=0;
const steps=['join','turn','shot','done'];
const svgNS='http://www.w3.org/2000/svg';
const show=(node,on)=>node.style.display=on?'':'none';
PlayScenes.register('russian',({frame,play,fit,doc,header,clock})=>{
  play.innerHTML=art(header,clock);
  const $=sel=>play.querySelector(sel);
  const svg=$('svg'), table=$('.seats');
  const fields=Object.fromEntries(['who','pot','fund','count','people','before','result','caption','clock','fired'].map(k=>[k,$('.'+k)]));
  const marks=Array.from(fields.fired.querySelectorAll('rect'));
  const firedText=fields.fired.querySelector('text');
  let state={}, seats=[], measured=[], lastKey, oldCount;
  function settle(){
    frame.removeAttribute('data-fx');
    for(const seat of seats) seat.classList.remove('arrive');
  }
  function measure(){
    for(const args of measured) { args[0]._fit=null; fit(...args); }
  }
  function label(...args){ measured.push(args); fit(...args); }
  function place(n,people,actor,animate,prevLength,spinning){
    // 각 자리는 탈락 뒤에도 같은 칸을 써요.
    while(seats.length>n) seats.pop().remove();
    while(seats.length<n){
      const seat=doc.createElementNS(svgNS,'g');
      seat.innerHTML=PlayScenes.art.chip;
      table.append(seat); seats.push(seat);
    }
    const cols=n>10?2:1, rows=Math.ceil(n/(cols*2));
    const gap=Math.min(46,105/rows), h=Math.min(28,gap-3), w=cols===2?46:86;
    seats.forEach((seat,i)=>{
      const p=people?.[i], row=Math.floor(i/(2*cols)), col=Math.floor(i/2)%cols;
      const leftX=cols===2?29+col*49:53+(rows<4?Math.abs(row-(rows-1)/2)*5:0);
      const x=i%2?316-leftX:leftX, y=86+(row-(rows-1)/2)*gap;
      const out=p?.out===true, focused=i===actor;
      const change=state.step==='shot' && state.hit===true && focused;
      const kind=!p?'empty':out?'out':focused?'focus':'in';
      seat.setAttribute('transform','translate('+x+' '+y+')');
      seat.dataset.kind=kind;
      seat.toggleAttribute('data-hit',change);
      if(animate && i>=prevLength && p) seat.classList.add('arrive');
      const box=seat.querySelector('rect'), mark=seat.querySelector('path'), text=seat.querySelector('text');
      if(!change || !spinning) seat.querySelector('.prior')?.remove();
      for(const [k,v] of Object.entries({x:-w/2,y:-h/2,width:w,height:h,rx:h/2})) box.setAttribute(k,v);
      mark.setAttribute('transform','translate('+(-w/2+(cols===2?6:12))+' 0)');
      mark.setAttribute('d',out?'M-2-2L2 2M-2 2L2-2':focused?'M-1.5-3L2 0L-1.5 3Z':'M0-.65V.65');
      text.setAttribute('x',cols===2?4:5);text.setAttribute('y',.9);
      label(text,p?.name??'',cols===2?33:62,cols===2?10:h<20?11.5:14);
      if(change && spinning && !seat.querySelector('.prior')){
        const prior=seat.firstChild.cloneNode(true);
        prior.setAttribute('class','prior');
        prior.querySelector('path').setAttribute('d','M-1.5-3L2 0L-1.5 3Z');
        seat.append(prior);
      }
      seat.setAttribute('aria-label',p?(p.name??'')+(out?' 탈락':focused?' 차례':''):'빈자리');
    });
  }
  function render(input,{fresh,animate}){
    if(!steps.includes(input.step)) return;
    const prev=fresh?{}:state;
    const {step}=input, join=step==='join', turn=step==='turn', shot=step==='shot', done=step==='done';
    const reset=join && prev.step && prev.step!=='join';
    const saved=reset?{}:prev;
    const get=k=>input[k]===undefined?saved[k]:input[k];
    const people=(Array.isArray(get('players'))?get('players').filter(Boolean):undefined)?.map(p=>({name:p.name,out:p.out===true,turn:p.turn===true,id:p.id}));
    const name=input.name ?? (shot && ['turn','shot'].includes(saved.step)?saved.name:undefined);
    let actor=-1;
    if(!join && people){
      if(input.playerId!=null) actor=people.findIndex(p=>p.id===input.playerId);
      else if(name!=null){
        const matches=people.map((p,i)=>p.name===name?i:-1).filter(i=>i>=0);
        actor=matches.length===1?matches[0]:(matches.find(i=>people[i].turn)??-1);
      }else if(!done && (input.players || shot)) actor=people.findIndex(p=>p.turn);
      if(done) actor=people.findIndex(p=>p.name===input.winner && !p.out);
    }
    const active=done?input.winner:name??people?.[actor]?.name;
    const hit=shot && typeof input.hit==='boolean'?input.hit:undefined;
    if(shot && hit && actor>=0) people[actor].out=true;
    const left=input.left, pot=done?input.pot:get('pot'), limit=get('limit');
    const total=people?.length, remaining=people?.filter(p=>!p.out).length;
    const key=JSON.stringify([step, input.eventId??null,hit]);
    const changed=fresh || key!==lastKey;
    const fx=animate && changed;
    if(changed || input.fast || input.snapshot) settle();
    state={step,players:people,name:active,limit,pot,hit,remaining};
    lastKey=key;
    measured=[];
    frame.dataset.step=step;
    frame.dataset.outcome=done?'win':hit===true?'out':hit===false?'safe':'';
    frame.toggleAttribute('data-reveal',shot && hit!==undefined);
    if(changed){
      oldCount=prev.remaining;
      frame.toggleAttribute('data-load',turn && prev.hit===true && input.shots===0);
    }
    const count=join?total:remaining;
    const countLabel=join?(valid(limit)?count+'/'+limit+'명':count+'명'):count+'명 남음';
    show(fields.count,valid(count));
    label(fields.people,valid(count)?countLabel:'',66,12);
    label(fields.before,valid(oldCount)?oldCount+'명 남음':'',66,12);
    show(fields.fund,!done && valid(pot));
    label(fields.pot,valid(pot)?pot.toLocaleString('ko-KR'):'',69,13);
    const title=join?'참가 모집':(active?active+' ':'')+(turn?'차례':done?'우승':shot && !active?'방아쇠':'');
    label(fields.who,title.trim(),106,21,11,active?(turn?' 차례':done?' 우승':''):'');
    fields.result.textContent=hit===true?'탈락':hit===false?'통과':'';
    const slots=join && valid(limit)?Math.min(20,Math.floor(limit)):0;
    place(Math.min(20,Math.max(total??0,slots)),people,actor,join && animate && saved.step==='join',saved.players?.length??0,
      shot && (fx || frame.dataset.fx==='shot'));
    const shots=input.shots, hasShots=(turn || shot) && Number.isInteger(shots) && valid(shots) && shots<=6;
    show(fields.fired,hasShots);
    if(hasShots){
      marks.forEach((t,i)=>t.classList.toggle('used',i<shots));
      firedText.textContent='발사 '+shots+' / 6';
    } else firedText.textContent='';
    const clock=!done && valid(left);
    show(fields.clock,clock);
    fields.caption.setAttribute('x',clock?167:158);
    const caption=clock?left+'초':done?(valid(pot)?pot.toLocaleString('ko-KR')+' 포인트':''):
      join?'참가 기다리는 중':hit===true && remaining>1?'다시 장전':shot && hit===undefined?'방아쇠':'';
    label(fields.caption,caption,clock?49:done?238:146,clock?18:done?17:13);
    frame.toggleAttribute('data-clock',clock);
    svg.setAttribute('aria-label',[title,valid(count)?countLabel:'',fields.result.textContent,caption,
      !done && valid(pot)?pot+' 포인트':'',firedText.textContent].filter(Boolean).join(' · '));
    if(fx){
      // 단계 변화에만 한 번 실행해요. 숫자 갱신은 돌아가던 모션의 시계를 그대로 둬요.
      void frame.offsetWidth;
      const late=shot && prev.step==='shot' && prev.hit===undefined && prev.name===active;
      frame.dataset.fx=late?'reveal':shot && hit===undefined?'pull':step;
    }
  }
  return {render,settle,measure};
});
})();

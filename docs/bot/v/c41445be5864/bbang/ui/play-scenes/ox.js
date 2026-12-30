(() => {
'use strict';
const {array,valid,num,join,times,txt,group,fx,rect,circle,use,gold,plate,lines,clockFace,footer,namesGrid,define}=PlayScenes.art;
define('ox','ask',s=>{
 const done=s.step==='done',wait=s.step==='wait',ask=s.step==='ask';
 const answer=!ask&&['O','X'].includes(s.answer)?s.answer:'';
 const crowd=num(s.survivors??s.players??s.answered,'명');
 const title=done?'최종 결과':wait?'다음 문제':'OX 퀴즈';
 const round=valid(s.round)?num(s.round)+(valid(s.total)?' / '+num(s.total):'번째'):'';
 const top=txt(263,18,round,78,13,'accent');
 if(done||wait)return {title,crowd,body:top+fx(group(158,55,use('crown'),.88))+namesGrid(s.names??s.split?.[answer]?.names,104,3),
 foot:wait?(valid(s.nextIn)?clockFace(s.nextIn):footer('다음 문제를 기다려요')):footer(s.survivors===0?'모두 탈락했어요':valid(s.survivors)?num(s.survivors,'명 남았어요'):'' ,'gold')};
 const panels=['O','X'].map((k,i)=>{
  const side=s.split?.[k],names=array(side?.names),n=side?.count??(Array.isArray(side?.names)?names.length:undefined);
  const x=i?230:86,wrong=answer&&answer!==k;
  const icon=i?'<path d="M-11-11L11 11M11-11L-11 11" stroke="#fff" stroke-width="6" stroke-linecap="round"/>':circle(0,0,14,'none','#fff',5);
  const voters=times(valid(n)?Math.min(8,n):0,j=>group(22+(j-(Math.min(8,n)-1)/2)*7,6,
   circle(0,-2,1.9,'#fff5db')+'<path d="M-3 2Q0-2 3 2V3H-3Z" fill="#fff5db"/>'));
  const box=plate(-68,-32,136,64,13,i?'url(#rose)':'url(#azure)')+rect(-65,-29,130,58,11,'#06162d53')+
  group(-32,-6,icon)+txt(22,-10,num(n,'명'),64,16,'white')+voters+
  txt(0,19,names.slice(0,4).join(' · '),118,11,'white');
  return group(x,102,wrong?fx(box,'down',.46,0,'opacity:.25'):fx(box,'pop',.4));
 }).join('');
 return {title,crowd,body:top+lines(158,48,s.question,292,14,2,'',35,3)+panels,
 foot:ask?clockFace(s.secondsLeft??s.left):footer(join(answer?'정답 '+answer:'',num(s.nextIn,'초 뒤 다음 문제')),'gold')};
});
})();

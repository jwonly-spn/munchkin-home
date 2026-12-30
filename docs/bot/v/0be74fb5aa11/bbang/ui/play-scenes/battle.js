(() => {
'use strict';
const {array,valid,num,name,join,times,group,fx,use,rim,gold,cream,ball,clockFace,footer,handAt,duel,define}=PlayScenes.art;
const labels={finding:'상대 찾기',challenging:'답을 기다려요',incoming:'도전장이 왔어요',betting:'응원해 주세요',call:'더 걸까요?',wait:'상대를 기다려요',locked:'곧 겨뤄요',hand:'손을 골라요',two:'두 손을 골라요',drop:'한 손을 빼요',mon:'몬스터 대전',reveal:'동시에 공개해요',done:'최종 결과'};
function shield(i,x){
 return group(x,84,'<path d="M0-25L24-17V1Q23 17 0 28Q-23 17-24 1V-17Z" fill="url(#rim)" stroke="#37475a"/><path d="M0-21L20-14V0Q19 14 0 23Q-19 14-20 0V-14Z" fill="url(#'+(i?'rose':'azure')+')"/>'+group(0,0,use('spark'),2));
}
define('battle','finding',s=>{
 const k=s.step,show=k==='reveal'||k==='done',bet=['betting','call','wait','locked'].includes(k);
 const left=s.left??(k==='betting'?s.betLeft:k==='call'?s.callLeft:k==='mon'?s.mon?.left:s.handLeft);
 const result={win:'이겼어요',lose:'졌어요',draw:'비겼어요',cancel:'취소됐어요'}[s.result];
 const two=k==='two'||k==='drop',mon=s.mon?.sent;
 function picture(i,x){
  if(bet){
   const v=i?s.themPot:s.pot;
   return fx(times(valid(v)&&v>0?Math.min(7,Math.ceil(Math.log2(v+1))):0,j=>group(x,101-j*5,
    '<ellipse rx="24" ry="7" fill="#a86121" stroke="#754925"/><ellipse cy="-3" rx="24" ry="7" fill="url(#coin)" stroke="#ffedbc"/><ellipse cy="-3" rx="17" ry="4" fill="none" stroke="#c58336"/>')),'up');
  }
  if(two)return [-1,1].map((d,j)=>fx(handAt(x+26*d,86,k==='drop'?array(i?s.theirTwo:s.two)[j]:1,i?-1:1,.15),'hop',.44,j*.08)).join('');
  if(k==='mon')return group(x,84,'<path d="M-19-9L-24-28L-5-16H5L24-28L19-9" fill="url(#cream)"/>'+ball(0,1,23,i?'rose':'azure')+
    '<path d="M-14-4L-4 1M14-4L4 1" stroke="white" stroke-width="4" stroke-linecap="round"/><path d="M-7 9H7L4 15L0 11L-4 15Z" fill="white"/>');
  return fx(shield(i,x));
 }
 const hands=show&&s.hands&&s.result!=='cancel';
 const sub=bet?[num(s.pot,s.unit||'냥'),valid(s.themPot)?num(s.themPot,s.unit||'냥'):'?']:k==='mon'?[join(mon?.name,valid(mon?.lv)?'Lv.'+mon.lv:''),'']:['',''];
 const rooms=duel(s.name?s.name+' 방':'우리 방',(s.them??s.from)?(s.them??s.from)+' 방':'상대 방',s.hands?.me,s.hands?.them,!!hands,
 hands?undefined:sub[0],hands?undefined:sub[1],hands||k==='hand'?null:picture);
 return {title:labels[k],crowd:num(s.people,'명'),body:rooms,mood:show&&s.result==='win'?'win':'',
 foot:show?fx(footer(result,'gold',16)):valid(left)?clockFace(left):footer(k==='mon'?s.mon?.rep:'')};
});
})();

(() => {
'use strict';
const {name,join,group,fx,rect,use,rim,gold,cream,plate,ball,lines,footer,define}=PlayScenes.art;
function envelope(x,y,scale,tone){
 return group(x,y,rect(-42,-23,84,50,6,'#172032')+rect(-42,-25,84,50,6,tone,rim,1.2)+
 '<path d="M-40-22L0 9L40-22M-40 22L-10 1M40 22L10 1" stroke="#754e4a" stroke-opacity=".6" fill="none" stroke-width="1.5"/>'+
 '<path d="M-40-23H40L0 5Z" fill="#fff" opacity=".34"/>'+ball(0,5,8,'rose')+use('spark',0,5),scale);
}
define('reaction','pick',s=>{
 const pick=s.step==='pick',done=s.step==='done';
 const deck=[-3,3,-2,2,-1,1,0].map(i=>fx(envelope(158+i*37,81+i*i*3,i?.67:1.19,i?'url(#'+['azure','violet','rose'][Math.abs(i)-1]+')':cream),'up',.41,.07*(3-Math.abs(i)))).join('');
 const letter=envelope(158,113,.95,cream)+fx(plate(37,38,242,84,10,cream)+rect(45,46,226,68,6,'none','#d5ac70')+
 lines(158,80,s.text,214,15,3,'ink'),'up',.47);
 return {title:pick?'리액션 뽑기':done?'미션 완료':'오늘의 미션',body:pick?deck:letter,
 foot:footer(pick?'봉투를 골라요':done?'다 했어요':s.name,done?'gold':'muted')};
});
})();

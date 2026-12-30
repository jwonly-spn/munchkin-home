(() => {
'use strict';
const {array,name,join,times,rect,circle,use,rim,steel,gold,hole,pill,footer,define}=PlayScenes.art;
define('idle','idle',s=>{
 const cmds=array(s.commands).filter(x=>typeof x==='string').slice(0,4);
 const last=join(s.last?.name,s.last?.text);
 const bars=times(31,i=>{
  const h=4+Math.pow(Math.sin(i*2.12),2)*15+Math.sin(i*.65)*3;
  return rect(52+i*7,78-h/2,3.4,h,2,'var(--blue)');
 });
 const disc=circle(158,77,42,hole,rim,2)+times(7,i=>circle(158,77,20+i*3,'none',i%3?'#36465c':'#51637e',.7))+
 '<path d="M158 77L128 50Q137 41 148 39ZM158 77L188 104Q179 113 168 115Z" fill="#bacfff" opacity=".15"/>'+
 circle(158,77,18,'url(#violet)',rim,1.2)+circle(158,77,5,hole,rim)+
 '<path d="M207 51V81L187 96" fill="none" stroke="url(#rim)" stroke-width="4" stroke-linecap="round"/>'+circle(207,51,7,steel,rim,2)+rect(180,92,12,7,3,gold);
 const w=Math.min(84,284/cmds.length);
 return {title:PlayScenes.art.bot+'의 음악방',body:'<g opacity=".56">'+bars+'</g>'+disc+use('spark',108,58)+use('spark',215,102)+
 cmds.map((v,i)=>pill(158+(i-(cmds.length-1)/2)*w,131,w-5,v,false,18,12)).join(''),foot:footer(last,'muted',11.5)};
});
})();

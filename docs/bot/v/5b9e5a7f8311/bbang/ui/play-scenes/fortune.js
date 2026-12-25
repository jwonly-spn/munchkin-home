(() => {
'use strict';
const {array,name,join,txt,fx,rect,use,rim,gold,cream,plate,ball,lines,footer,define,command}=PlayScenes.art;
define('fortune','open',s=>{
 const open=s.step==='result',words=array(s.replies).filter(x=>typeof x==='string').slice(0,2);
 const scroll=plate(41,42,234,85,10,cream)+[40,276].map(x=>rect(x-6,37,12,95,5,gold,'#926033')+rect(x-4,41,8,87,4,cream)).join('')+
 rect(54,51,208,66,6,'none','#bd935d',.8)+use('spark',158,51)+use('spark',158,117);
 const bundle=rect(66,72,184,26,13,cream,rim,2)+rect(145,71,26,28,4,'url(#rose)')+ball(158,85,15,'rose')+use('spark',158,85);
 return {title:'오늘의 운세',body:open?fx(scroll+(words.length>1?words.map((t,i)=>txt(158,74+i*21,t,196,15,'ink')).join(''):lines(158,84,words[0]??s.text,196,16,2,'ink')),'open',.45):
 fx(bundle,'hop',.72)+use('spark',94,57)+use('spark',229,110),foot:footer(name(s))};
},command(1030,3850,s=>array(s.replies).length||s.text!=null));
})();

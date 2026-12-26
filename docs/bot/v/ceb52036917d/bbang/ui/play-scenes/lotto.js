(() => {
'use strict';
const {valid,num,name,join,times,txt,group,fx,circle,use,rim,cream,plate,ball,footer,define,command}=PlayScenes.art;
define('lotto','scratch',s=>{
 const result=s.step==='result';
 const paper=plate(46,37,224,94,12,cream)+
 '<path d="M56 83H260" stroke="#ab8051" stroke-dasharray="4 3"/>'+
 [46,270].map(x=>circle(x,83,6,'var(--paper)')).join('')+
 txt(100,61,'긁은 복권',80,14,'warm')+txt(100,105,'경험치',80,14,'warm')+
 txt(204,61,num(s.count,'장'),94,20,'ink')+
 (result?fx(txt(204,105,valid(s.totalExp)?'+'+num(s.totalExp):'',98,21,'ink'),'pop'):
 times(3,i=>group(172+i*32,105,ball(0,0,13,'amber')+use('spark',0,0,'#a46628')+
 fx(circle(0,0,13,rim),'peel',.69,.25+i*.35,'transform-origin:top;opacity:0'))));
 return {title:'복권',body:paper+use('spark',34,64)+use('spark',284,110),foot:footer(join(name(s),result?'':'긁고 있어요'))};
},command(1730,3300,s=>valid(s.totalExp)));
})();

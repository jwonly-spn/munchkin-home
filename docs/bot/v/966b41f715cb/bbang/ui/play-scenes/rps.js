(() => {
'use strict';
const {name,join,fx,gold,footer,duel,define,command}=PlayScenes.art;
define('rps','throw',s=>{
 const result=s.step==='result',v=({0:'draw',1:'win',2:'lose'})[s.outcome]??s.outcome;
 const label={draw:'비겼어요',win:'이겼어요',lose:'졌어요'}[v];
 return {title:'가위바위보',mood:result&&v==='win'?'win':'',
 body:duel(name(s),PlayScenes.art.bot,s.pick,s.bot,result),
 foot:result?fx(footer(join(label,s.gift),'gold',15),'pop',.32,.2):footer('가위, 바위, 보!')};
},command(830,2320,s=>s.outcome!=null||s.pick!=null&&s.bot!=null));
})();

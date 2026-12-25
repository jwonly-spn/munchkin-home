(() => {
'use strict';
const {valid,num,name,join,times,group,fx,rect,circle,use,gold,cream,hole,plate,footer,define,command}=PlayScenes.art;
function catchArt(){
 return '<path d="M-34 0L-62-24L-53 0L-62 24ZM-28-9L-11-31L16-16Z" fill="url(#amber)" stroke="#ffce80"/>'+
 '<ellipse rx="42" ry="20" fill="url(#amber)" stroke="#ffe9b8"/>'+
 times(6,i=>'<path d="M'+(-27+i*7)+' -13q6 8 0 16" stroke="#994923" fill="none" opacity=".55" stroke-width="1.5"/>')+
 '<path d="M8 1L-11 4L-19 18Z" fill="#c66e31"/>'+circle(28,-3,4,hole,'white',1.5)+circle(29,-4,1,'white');
}
define('fish','cast',s=>{
 const result=s.step==='result',record=result&&s.record===true;
 const water=plate(29,35,258,99,16,'url(#ocean)')+
 '<path d="M36 55Q62 42 91 54T149 54T207 54T279 55" fill="none" stroke="#aee5e9" opacity=".7"/>'+
 times(18,i=>circle(43+i*13.3,62+i*47%61,1+i%4,'none','#c6f3ff70',.8));
 const lure='<path d="M158 38V81q0 16 10 6l1-5" fill="none" stroke="#fff3cf" stroke-width="1.4"/>'+rect(153,56,10,19,5,cream)+rect(153,56,10,10,5,'url(#rose)');
 return {title:record?'새 기록이에요!':'낚시',mood:record?'win':'',body:water+
 (result?fx(group(163,83,catchArt()),'up',.52):fx(lure,'hop',.85))+
 (record?use('spark',108,65)+use('spark',218,104):''),foot:footer(join(name(s),result?s.kind:'찌를 던져요',result?num(s.cm,'cm'):''),result?'gold':'muted',15)};
},command(1560,3300,s=>s.kind!=null||valid(s.cm)));
})();

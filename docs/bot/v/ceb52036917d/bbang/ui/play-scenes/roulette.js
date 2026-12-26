(() => {
'use strict';
const {array,valid,num,name,join,times,txt,group,fx,rect,circle,use,gold,cream,hole,plate,pill,footer,define}=PlayScenes.art;
function slot(rows,result,spin,stop){
 const lamps=[38,130].map(y=>times(10,i=>circle(35+i*18,y,1.8,i%3?'#fff0bc':'#e5933e'))).join('');
 const index=spin?-1:rows.findIndex(row=>row.name===result);
 const strip=times(13,i=>{
  const j=i-2;
  // spin은 후보 이름만 읽어요. stop을 받으면 마지막 한 칸으로 결과가 내려와요.
  const offset=spin?0:index>=0&&j<3?index:4;
  const candidate=rows.length?rows[(rows.length*16+offset-j)%rows.length].name:'';
  const v=j===0&&!spin?result:candidate;
  return group(89,40+j*27,rect(-88,-12.5,176,25,4,cream)+use('spark',-76,0,'#bf813e')+use('spark',76,0,'#bf813e')+txt(0,0,v,132,15,'ink heavy'));
 });
 return plate(18,32,196,104,13,'#85582f')+rect(24,42,184,84,7,hole,gold)+lamps+
 '<svg x="27" y="44" width="178" height="80" overflow="hidden">'+(spin||stop?fx(strip,spin?'reel':'stop',spin?2:1.04,0,spin?'--ease:linear;':'--ease:ease-out;'):strip)+
 rect(0,0,178,80,0,'url(#shade)')+'</svg>'+
 rect(25,70,182,28,5,'none',gold,2)+
 '<path d="M14 76L32 84L14 92ZM218 76L200 84L218 92Z" fill="url(#coin)" stroke="#83562f"/>';
}
define('roulette','spin',s=>{
 const spin=s.step==='spin',stop=s.step==='stop',results=array(s.results),round=s.round;
 const n=Number.isInteger(round)&&round>0?round:undefined;
 const result=spin?'':results[n?n-1:results.length-1];
 const past=spin?results.slice(0,n?n-1:0):results.slice(0,n);
 const pile=past.slice(-4).map((v,i,a)=>{
  const latest=i===a.length-1,line=pill(264,54+21*i,79,v,latest,18,11);
  return stop&&latest?fx(line,'pop',.28,1.02):line;
 }).join('');
 const label=valid(s.count)&&n?n+' / '+num(s.count):num(s.count,'번');
 const rows=array(s.segments).filter(r=>r&&typeof r.name==='string');
 return {title:s.roulette??'룰렛',body:txt(264,18,label,76,13,'accent')+slot(rows,result,spin,stop)+
 pile,
 foot:footer(name(s))};
},s=>s.step==='done'?{duration:1450}:null);
})();

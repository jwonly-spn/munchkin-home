(() => {
'use strict';
const {array,valid,num,join,txt,group,fx,rect,circle,use,rim,steel,gold,hole,plate,pill,lines,clockFace,footer,define}=PlayScenes.art;
function keyboard(){
 return plate(24,72,176,63,10,hole)+['ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ','ㅁㄴㅇㄹㅎㅗㅓㅏㅣ','ㅋㅌㅊㅍㅠㅜㅡ'].map((row,j)=>Array.from(row,(v,i)=>{
  const x=112+(i-(row.length-1)/2)*16.4,y=85+j*18;
  return rect(x-7.4,y-7,14.8,16,3,'#788aa3')+rect(x-7.4,y-7,14.8,13.8,3,'url(#key)')+txt(x,y,v,13,10,'ink');
 }).join('')).join('');
}
define('typing','ask',(s,prev)=>{
 const winners=array(s.winners).filter(Boolean),w=winners[0],done=s.step==='done',ask=s.step==='ask';
 const top=txt(264,18,s.one?'한 문장':valid(s.round)?num(s.round)+(valid(s.rounds)?' / '+num(s.rounds):''):'',80,13,'accent');
 const rank=winners.slice(0,3).map((r,i)=>{
  const before=array(prev?.winners).slice(0,3).findIndex(old=>old?.nickname===r.nickname);
  const line=pill(253,82+i*22,92,join((i+1)+'등 '+(r.nickname??''),num(r.count)),i===0,19,11);
  return fx(line,'rank',.38,.03*i,'--shift:'+(before<0?8:(before-i)*22)+'px;');
 }).join('');
 const mid=done?group(110,95,circle(0,0,35,steel,rim,2)+circle(0,0,30,hole,gold)+use('crown')):keyboard();
 const rw=s.roundWinner;
 const line=done?join(w?.nickname,num(w?.count,'문장')):rw?join(rw.nickname,valid(rw.ms)?(rw.ms/1000).toFixed(2)+'초':''):rw===null?'아무도 못 쳤어요':'';
 return {title:done?'최종 순위':'타자 대결',body:top+lines(158,48,done&&w?.nickname?'1등 '+w.nickname:s.sentence,290,14,2,'',35,3)+mid+rank,
 foot:ask?clockFace(s.secondsLeft??s.left):fx(footer(line,'gold',15))};
});
})();

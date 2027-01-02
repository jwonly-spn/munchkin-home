(() => {
'use strict';
const {array,valid,num,name,join,times,txt,group,fx,rect,use,gold,cream,plate,lines,define}=PlayScenes.art;
function grid(s,no){
 const n=Number.isInteger(s.cells)&&s.cells>=9&&s.cells<=100?s.cells:0;
 if(!n)return '';
 const cols=Math.ceil(Math.sqrt(n)),rows=Math.ceil(n/cols),w=Math.min(43,205/cols),h=Math.min(31,108/rows);
 return plate(9,31,214,117,10,'#62392e')+times(n,i=>{
  const k=i+1,x=116+(i%cols-(cols-1)/2)*w,y=89+(Math.floor(i/cols)-(rows-1)/2)*h;
  const o=s.opened?.[k],selected=no===k;
  const paper=rect(-w/2+1,-h/2+.7,w-2,h-1.4,1.8,selected?'url(#key)':cream)+txt(0,0,k,w-3,Math.min(14,h*.72),'ink',7);
  const revealed=rect(-w/2+1,-h/2+.7,w-2,h-1.4,2,o?.prize!=null?gold:'#442421')+
   (o?.prize!=null?group(0,0,use('spark',0,0,'#91491d'),Math.min(.7,h/16)):
   '<path d="M-2-2L2 2M-2 2L2-2" stroke="#e4b89b" stroke-width="1.2"/>');
  const cover=selected&&o?fx(paper+'<path d="M'+(w/2-2)+' 0v'+(h/2-1)+'h-'+(h/2-1)+'Z" fill="#ad7955"/>','peel',1.02,0,'opacity:0;transform-origin:top;'):o?'':paper;
  return group(x,y,(o?(selected?fx(revealed,'in',.16,.94):revealed):'')+cover);
 });
}
define('pick','live',s=>{
 const opening=s.step==='open',done=s.step==='done',opened=s.opened??{};
 const no=opening?(s.no??Object.keys(opened).sort((a,b)=>opened[b]?.at-opened[a]?.at)[0]):null;
 const item=opened[no],result=item?.prize??(item?.prize===null?s.blank:'');
 const count=s.openedCount??(s.opened?Object.keys(opened).length:undefined);
 const status=valid(count)&&valid(s.cells)?num(count)+' / '+num(s.cells):'';
 const stock=txt(267,70,num(s.prizeLeft,'개'),73,17,'gold');
 const info=txt(265,18,status,78,13,'accent')+txt(267,50,'남은 선물',73,12,'muted')+(opening?fx(stock,'in',.15,1.02):stock);
 const side=opening?txt(267,93,item?.name??s.name,75,13)+txt(267,110,no==null?'':num(Number(no),'번'),72,14,'accent')+
 fx(lines(267,135,result,75,12,2,'gold'),'pop',.35,1.01):
 array(s.prizes).filter(p=>valid(p?.left)&&p.left).slice(0,3).map((p,i)=>txt(267,92+i*18,join(p.name,num(p.left)),75,11)).join('');
 return {title:done?'뽑기 끝':s.title??'추억의 뽑기판',body:grid(s,Number(no))+info+side};
},s=>s.step==='open'?{duration:2370}:null);
})();

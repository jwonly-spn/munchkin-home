(() => {
'use strict';
const {array,valid,num,join,times,txt,group,fx,rect,circle,use,rim,steel,gold,ball,footer,namesGrid,define}=PlayScenes.art;
const colors=['amber','azure','mint','rose','violet'];
function drum(n,total){
 const max=100;
 const r=total<=15?8:total<=26?6.5:total<=40?5:total<=65?4:3.1;
 const coords=[];
 for(let j=0;j<14;j++){
  const y=38-r-j*r*1.91;
  if(y<r-40)break;
  const count=Math.floor(Math.sqrt(Math.max(0,(40-r)**2-y*y))/r)+1;
  for(let i=0;i<count;i++)coords.push([(i-(count-1)/2)*r*1.94,y]);
 }
 const [x,y]=coords[Math.min(n,max-1,coords.length-1)]??[0,0];
 const origin='--from-x:'+(x-117)+'px;--from-y:'+(y+6)+'px;--from-size:'+r/28+';';
 const balls=times(Math.min(n,max,coords.length),i=>ball(...coords[i],r,colors[i%5]));
 const body=group(85,82,rect(-35,40,70,10,4,steel,rim)+circle(0,0,46,'url(#glass)',rim,3)+circle(0,0,42,'none','#bfe9ff',.8)+balls+
 '<path d="M-39-14A42 42 0 0 1 12-40" stroke="#ddffff" opacity=".76" stroke-width="2.5" fill="none" stroke-linecap="round"/>');
 return {body,origin};
}
define('draw','ready',s=>{
 const done=s.step==='done',ready=s.step==='ready',hold=s.step==='hold',last=s.mode==='last',winners=array(s.winners);
 const remain=s.remain??(ready?s.pool:undefined),who=last?array(s.lastShown?.names).join(' · '):winners.at(-1);
 const title=done?'추첨 결과':last?'마지막 한 명':'추첨';
 if(done)return {title,crowd:num(s.pool,'명'),body:fx(group(158,53,use('crown'),.87))+namesGrid(winners,103,3),
 foot:footer(num(s.winnerTotal??(Array.isArray(s.winners)?winners.length:undefined),'명 당첨'),'gold')};
 const picked=!ready&&who;
 const move=hold?html=>html:fx;
 const {body,origin}=drum(valid(remain)?remain:0,s.pool??remain);
 const reveal=picked?move(last?'<g class="out-ball">'+ball(202,76,28,'out-ball')+'<path d="M193 67L211 85M211 67L193 85" stroke="#80332f" stroke-width="5" stroke-linecap="round"/></g>':
 ball(202,76,28,'amber')+group(202,76,use('spark',0,0,'#994c24'),2.3),'ball',.76,0,origin)+
 move(txt(213,117,join(who,last?'탈락':'당첨'),152,16,last?'out-label':'gold'),'pop',.34,.62):
 group(208,76,circle(0,0,29,steel,rim,2)+use('crown'))+txt(208,119,num(s.target,'명 뽑아요'),132,15);
 const detail=hold?'다음 추첨을 기다려요':num(s.nextIn,'초 뒤 다음 추첨');
 return {title,crowd:num(remain,ready?'명':'명 남음'),body:body+reveal+txt(266,18,ready?'':num(s.target,'명 추첨'),77,12,'accent'),
 foot:move(footer(join(detail,!ready?winners.join(' · '):''),'muted',12),'in',.14,picked?.62:0)};
});
})();

(() => {
'use strict';
const {valid,num,name,join,fx,rect,circle,use,hole,plate,footer,define,command}=PlayScenes.art;
// 앞, 위, 오른쪽 순서예요. 1·2·3이 만나는 기준 주사위를 돌려서 골라요.
const poses=[[1,2,3],[2,3,1],[3,1,2],[4,1,5],[5,3,6],[6,2,4]];
const planes=['translate(114 60)','matrix(1 0 -.390625 .3125 139 40)','matrix(.390625 -.3125 0 1 178 60)'];
function face(v,index){
 const points=v%2?[[0,0]]:[];
 if(v>=2)points.push([-1,1],[1,-1]);
 if(v>=4)points.push([-1,-1],[1,1]);
 if(v===6)points.push([-1,0],[1,0]);
 return `<g data-face="${v}" transform="${planes[index]}">`+
 points.map(([a,b])=>{
  const x=32+17*a,y=32+17*b,r=v===1?7:4.7;
  return circle(x,y+.85,r+.55,'#fffdf2')+
   `<circle class="pip" cx="${x}" cy="${y}" r="${r}" fill="${v===1?'url(#die-red)':hole}"/>`+
   `<path d="M${x-r*.68} ${y+r*.4}q${r*.55} ${r*.63} ${r*1.25} 0" fill="none" stroke="white" stroke-opacity=".18" stroke-width=".9"/>`;
 }).join('')+'</g>';
}
const shell=`<defs>
 <linearGradient id="die-front" x2=".24" y2="1"><stop stop-color="#fffef9"/><stop offset=".78" stop-color="#f4ebe0"/><stop offset="1" stop-color="#d7c5ad"/></linearGradient>
 <linearGradient id="die-top" x2=".92" y2=".4"><stop stop-color="#fff"/><stop offset="1" stop-color="#f6f0e3"/></linearGradient>
 <linearGradient id="die-side" x2=".8" y2="1"><stop stop-color="#ded1be"/><stop offset="1" stop-color="#a49485"/></linearGradient>
 <linearGradient id="die-red" x2="0" y2="1"><stop stop-color="#8c2f2d"/><stop offset="1" stop-color="#de5545"/></linearGradient>
</defs>
<path d="M114 69Q114 62 120 57L136 44Q141 40 148 40H193Q203 40 203 50V96Q203 102 198 106L181 120Q177 124 169 124H124Q114 124 114 114Z" fill="url(#die-side)" stroke="#8b8178" stroke-width=".7"/>
<path d="M115 64Q116 60 121 56L136 44Q141 40 148 40H193Q198 40 200 43L176 63L165 66Z" fill="url(#die-top)"/>
<path d="M119 59L137 44Q141 41 148 41H190" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>
<path d="M174 63L199 43" stroke="#fffaf0" stroke-opacity=".55" stroke-width="1.4"/>
<rect x="114" y="60" width="64" height="64" rx="10" fill="url(#die-front)" stroke="#fff9ec" stroke-width="1.2"/>
<path d="M116 87V71Q116 62 125 62H154" stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none"/>`;
define('dice','roll',s=>{
 const result=s.step==='result',v=result&&Number.isInteger(s.value)&&s.value>=1&&s.value<=6?s.value:null;
 // 굴리는 중에는 결과와 무관하게 똑같은 세 자세만 스쳐 가요.
 const marks=v?poses[v-1].map(face).join(''):result?'':poses.slice(0,3).map((p,i)=>
  fx(p.map(face).join(''),'tumble'+i,.75,0,'opacity:'+(i===0?.65:0)+';--ease:steps(1,end);')).join('');
 return {title:'주사위',body:plate(43,34,230,100,19,'url(#ocean)')+rect(51,42,214,84,14,'none','#ccac6e',.9)+
 '<ellipse cx="158" cy="121" rx="54" ry="7" fill="#091f2e" opacity=".62"/>'+fx(shell+marks,result?'pop':'roll',result?.28:.78)+
 (v?use('spark',94,74)+use('spark',225,95):''),foot:footer(join(name(s),v?num(v,[2,4,5].includes(v)?'가 나왔어요':'이 나왔어요'):result?'':'굴리는 중이에요'),v?'gold':'muted',16)};
},command(820,2240,s=>valid(s.value)));
})();
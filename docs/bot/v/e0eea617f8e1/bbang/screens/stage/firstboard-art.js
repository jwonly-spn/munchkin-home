// 박제판 기본 배경: 정사각형(1080) 그림을 코드로 그려요. 가운데는 칸이 놓이니 꾸밈은 위·옆·아래 가장자리에 둬요.
export const SIDE=1080;
const S=SIDE,TAU=Math.PI*2;
const dice=seed=>()=>{seed=seed*16807%2147483647;return seed/2147483647;};
const fade=(g,...stops)=>{const c=g.createLinearGradient(0,0,0,S);stops.forEach((s,i)=>c.addColorStop(i/(stops.length-1),s));g.fillStyle=c;g.fillRect(0,0,S,S);};
const at=(g,x,y,k,turn,fn)=>{g.save();g.translate(x,y);g.rotate(turn);g.scale(k,k);fn();g.restore();};
const dot=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();};
const glow=(g,x,y,r,c)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,c.slice(0,7)+'00');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);};
const shape=(g,d,fill,line,w=2)=>{const p=new Path2D(d);if(fill){g.fillStyle=fill;g.fill(p);}if(line){g.strokeStyle=line;g.lineWidth=w;g.lineJoin='round';g.lineCap='round';g.stroke(p);}};
export const spark=(g,x,y,r,c)=>at(g,x,y,r,0,()=>shape(g,'M0-1Q.12-.12 1 0Q.12.12 0 1Q-.12.12-1 0Q-.12-.12 0-1Z',c));
const heart='M0 .9C-1.5-.2-.9-1.1-.35-1C-.1-.95 0-.7 0-.6C0-.7.1-.95.35-1C.9-1.1 1.5-.2 0 .9Z';

function snowflake(g,x,y,r,c){at(g,x,y,r,.2,()=>{g.strokeStyle=c;g.lineWidth=.12;g.lineCap='round';for(let i=0;i<6;i++){g.rotate(TAU/6);g.beginPath();g.moveTo(0,0);g.lineTo(0,-1);g.moveTo(0,-.6);g.lineTo(.26,-.84);g.moveTo(0,-.6);g.lineTo(-.26,-.84);g.stroke();}});}
function fir(g,x,y,h,c,snow,lights){at(g,x,y,h/100,0,()=>{
 shape(g,'M-5 0h10v-12h-10Z','#5b3a26');
 for(const [w,b,t]of [[36,-10,-46],[29,-34,-68],[21,-58,-92]]){shape(g,`M0 ${t}Q${w*.35} ${b-10} ${w} ${b}Q${w*.5} ${b+5} 0 ${b+3}Q${-w*.5} ${b+5} ${-w} ${b}Q${-w*.35} ${b-10} 0 ${t}Z`,c);if(snow)shape(g,`M0 ${t}Q${w*.2} ${b-22} ${w*.5} ${b-14}Q${w*.2} ${b-18} 0 ${b-12}Q${-w*.2} ${b-18} ${-w*.5} ${b-14}Q${-w*.2} ${b-22} 0 ${t}Z`,snow);}
 if(lights)[['#ffd25e',-9,-28],['#ff6b6b',10,-22],['#8fe0ff',2,-44],['#ff6b6b',-8,-60],['#ffd25e',7,-66],['#8fe0ff',-20,-16],['#ffd25e',20,-13]].forEach(([k,a,b])=>dot(g,a,b,2.6,k));
 if(lights)spark(g,0,-95,9,'#ffe08a');
});}
function house(g,x,y,k,wall,roof){at(g,x,y,k,0,()=>{shape(g,'M-40 0V-46H40V0Z',wall);shape(g,'M-52-44L0-88L52-44Z',roof);shape(g,'M-52-44L0-88L52-44Q38-50 26-42Q12-52 0-43Q-14-52-26-42Q-38-50-52-44Z','#ffffff');for(const a of [-24,8]){shape(g,`M${a}-32h16v16h-16Z`,'#ffd98a');}});}
function bulbs(g,y0,sag,n,colors){for(let k=0;k<4;k++){const a=k*S/4,b=a+S/4;g.strokeStyle='#ffffff55';g.lineWidth=3;g.beginPath();g.moveTo(a,y0);g.quadraticCurveTo((a+b)/2,y0+sag*2,b,y0);g.stroke();for(let i=1;i<n;i++){const t=i/n,x=a+(b-a)*t,y=y0+sag*4*t*(1-t),c=colors[(i+k)%colors.length];glow(g,x,y+9,30,c+'99');at(g,x,y+3,1,0,()=>shape(g,'M-4 0h8v5h-8Z','#3b3b46'));g.fillStyle=c;g.beginPath();g.ellipse(x,y+16,7,10,0,0,TAU);g.fill();dot(g,x-2,y+12,2,'#ffffffcc');}}}
function bat(g,x,y,k,c,turn=0){at(g,x,y,k,turn,()=>shape(g,'M0-6L-4-13L-6-7Q-22-26-46-16Q-34-12-34 0Q-24-6-18 4Q-9-2 0 12Q9-2 18 4Q24-6 34 0Q34-12 46-16Q22-26 6-7L4-13Z',c));}
function candle(g,x,y,h,w=22){glow(g,x,y-h-16,90,'#ffb14d88');shape(g,`M${x-w/2} ${y}V${y-h}Q${x} ${y-h-8} ${x+w/2} ${y-h}V${y}Z`,'#f3e3cf');shape(g,`M${x-w/2} ${y-h}q3 22 7 6q4 26 8 4q3 12 ${w-15}-10Z`,'#fff7ea');shape(g,`M${x} ${y-h-34}Q${x+11} ${y-h-14} ${x} ${y-h-4}Q${x-11} ${y-h-14} ${x} ${y-h-34}Z`,'#ffb02e');shape(g,`M${x} ${y-h-22}Q${x+5} ${y-h-11} ${x} ${y-h-5}Q${x-5} ${y-h-11} ${x} ${y-h-22}Z`,'#fff3c4');}
function rose(g,x,y,r,dark,mid,light){for(const [a,b]of [[-.95,.35],[.95,.3],[0,1]])at(g,x+a*r,y+b*r*.8,r/20,a,()=>shape(g,'M0-12Q16 0 0 14Q-16 0 0-12Z','#2d5a3a'));dot(g,x,y,r,dark);for(let i=0;i<5;i++){const t=i*TAU/5+.4;dot(g,x+Math.cos(t)*r*.42,y+Math.sin(t)*r*.42,r*.6,i%2?mid:dark);}dot(g,x,y,r*.62,mid);g.strokeStyle=light;g.lineCap='round';g.lineWidth=r*.13;for(const [q,a,b]of [[.52,.3,3],[.34,2.6,5.6],[.17,.6,4]]){g.beginPath();g.arc(x,y,r*q,a,b);g.stroke();}}
function blossom(g,x,y,r,c='#ffd3e2',turn=0){at(g,x,y,r,turn,()=>{for(let i=0;i<5;i++){g.rotate(TAU/5);shape(g,'M0 0C-.62-.35-.5-1-.12-1L0-.86L.12-1C.5-1 .62-.35 0 0Z',c,'#f59bbb',.04);}for(let i=0;i<5;i++){g.rotate(TAU/5);dot(g,0,-.34,.06,'#e0567f');}dot(g,0,0,.13,'#ffe08a');});}
const LEAF='M0-1L.2-.62L.46-.74L.4-.3L.86-.42L.72-.1L1 .08L.46.34L.52.56L.06.46L.06 1L-.06 1L-.06.46L-.52.56L-.46.34L-1 .08L-.72-.1L-.86-.42L-.4-.3L-.46-.74L-.2-.62Z';
const leaf=(g,x,y,r,c,turn)=>at(g,x,y,r,turn,()=>{shape(g,LEAF,c);shape(g,'M0-.7V.9M0 .1L.55-.2M0 .1L-.55-.2','','#7a2a0a66',.05);});
function burst(g,x,y,r,c,n=22){glow(g,x,y,r*1.1,c+'55');g.lineCap='round';for(let i=0;i<n;i++){const t=i*TAU/n,q=i%2?1:.72;for(const [a,b,w,o]of [[.18,.55,3,.55],[.62,q,4.5,1]]){g.globalAlpha=o;g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x+Math.cos(t)*r*a,y+Math.sin(t)*r*a);g.lineTo(x+Math.cos(t)*r*b,y+Math.sin(t)*r*b);g.stroke();}g.globalAlpha=1;dot(g,x+Math.cos(t)*r*q*1.09,y+Math.sin(t)*r*q*1.09,i%2?4.5:3,'#fff6d8');}dot(g,x,y,6,'#fff');}
function cloud(g,x,y,k,c){g.fillStyle=c;for(const [a,b,r]of [[-60,0,34],[-22,-20,46],[26,-14,40],[62,2,30],[0,8,40]]){g.beginPath();g.arc(x+a*k,y+b*k,r*k,0,TAU);g.fill();}}
function bow(g,x,y,k,c,d){at(g,x,y,k,0,()=>{shape(g,'M-6 8L-34 62L-18 56L-12 70L4 12Z',d);shape(g,'M6 8L34 62L18 56L12 70L-4 12Z',d);shape(g,'M0 0C-20-44-66-38-62-4C-60 30-20 28 0 0Z',c);shape(g,'M0 0C20-44 66-38 62-4C60 30 20 28 0 0Z',c);shape(g,'M-8 0C-26-20-46-18-46-2M8 0C26-20 46-18 46-2','','#ffffff88',4);g.fillStyle=d;g.beginPath();g.roundRect(-12,-13,24,27,9);g.fill();});}
function curtain(g,c,d){for(const f of [1,-1]){g.save();if(f<0){g.translate(S,0);g.scale(-1,1);}shape(g,'M0 0H190Q170 70 96 128Q48 170 30 300Q24 340 0 360Z',c);shape(g,'M60 0Q62 90 22 210M112 0Q104 74 44 158M160 0Q146 56 80 116','',d,9);shape(g,'M8 318Q40 306 34 280','','#e2b34c',8);g.restore();}}
function castle(g,x,y,k,c,w){at(g,x,y,k,0,()=>{shape(g,'M-120 0V-70H-96V-128L-82-176L-68-128V-92H-34V-168L-14-236L6-168V-104H40V-140L56-190L72-140V-62H112V0Z',c);for(const [a,b]of [[-84,-112],[-16,-150],[-16,-118],[54,-122],[-50,-56],[18,-62],[88,-34]])shape(g,`M${a-4} ${b+9}v-10q4-7 8 0v10Z`,w);});}
function wave(g,y,h,c,shift){g.fillStyle=c;g.beginPath();g.moveTo(0,S);g.lineTo(0,y);for(let x=0;x<=S;x+=90)g.quadraticCurveTo(x+22+shift,y-h,x+45,y),g.quadraticCurveTo(x+68+shift,y+h,x+90,y);g.lineTo(S,S);g.fill();}
function shell(g,x,y,k,c,turn=0){at(g,x,y,k,turn,()=>{shape(g,'M0 20Q-40 10-36-14Q-30-26-20-24Q-14-36 0-34Q14-36 20-24Q30-26 36-14Q40 10 0 20Z',c,'#ffffffaa',2);shape(g,'M0 18L-26-16M0 18L-10-30M0 18L10-30M0 18L26-16','','#ffffff99',2.5);});}
const starfish=(g,x,y,k,c,turn)=>at(g,x,y,k,turn,()=>{shape(g,'M0-1Q.16-.34.95-.31Q.36.06.59.81Q0 .42-.59.81Q-.36.06-.95-.31Q-.16-.34 0-1Z',c,'#ffffff88',.07);dot(g,0,-.4,.06,'#ffffffaa');dot(g,.3,.1,.06,'#ffffffaa');dot(g,-.3,.1,.06,'#ffffffaa');});

// 이름 · 제목 위아래 색 · 제목 테두리 · 칸 틀 · 이름 띠 · 칸 바탕 · 이름 글자색 · 그리기
export const LOOKS={
 party:{name:'불꽃놀이',title:['#fff6d6','#ffc94d'],halo:'#2a1656',line:'#f3c969',strip:'#efe3ff',cell:'#120a35cc',ink:'#6a35b8',paint(g){
  const r=dice(11);fade(g,'#150b3f','#33166b','#6a2a86','#1a0d3f');for(let i=0;i<150;i++){g.globalAlpha=.3+r()*.7;dot(g,r()*S,r()*S,.8+r()*2,'#fff');}g.globalAlpha=1;
  burst(g,120,120,120,'#ffcf5a');burst(g,968,108,128,'#ff7eb3');burst(g,300,54,62,'#7fd8ff',16);burst(g,792,48,58,'#b79bff',16);burst(g,22,420,90,'#ff8f6b');burst(g,1064,470,96,'#7fd8ff');burst(g,8,770,70,'#b79bff',16);burst(g,1076,800,72,'#ffcf5a',16);
  g.fillStyle='#0d0628';let x=-10;while(x<S){const w=34+r()*46,h=36+r()*74;g.fillRect(x,S-h,w,h);for(let a=x+7;a<x+w-9;a+=13)for(let b=S-h+9;b<S-8;b+=16)if(r()>.45){g.fillStyle=r()>.5?'#ffd98a':'#ffb86b';g.fillRect(a,b,6,8);g.fillStyle='#0d0628';}x+=w+2;}
 }},
 xmas:{name:'크리스마스',title:['#ffffff','#ffe3a3'],halo:'#7a1420',line:'#f2cf7a',strip:'#fff4ea',cell:'#0c2b2acc',ink:'#b3202f',paint(g){
  const r=dice(7);fade(g,'#0e2f45','#164a56','#1c5a5b','#123c44');glow(g,540,90,420,'#ffe9a844');for(let i=0;i<170;i++){g.globalAlpha=.25+r()*.6;dot(g,r()*S,r()*S,1.2+r()*3.4,'#fff');}g.globalAlpha=1;
  for(const [x,y,q]of [[84,300,30],[1002,350,34],[40,560,24],[1046,640,26],[150,196,20],[930,204,22]])snowflake(g,x,y,q,'#ffffffaa');
  g.fillStyle='#dff0f6';g.beginPath();g.ellipse(250,1100,520,112,0,0,TAU);g.ellipse(880,1106,520,120,0,0,TAU);g.fill();
  fir(g,60,1046,190,'#1f6b4b','#ffffffdd',true);fir(g,1016,1052,206,'#1f6b4b','#ffffffdd',true);fir(g,150,1064,118,'#2b7d58','#ffffffdd');fir(g,930,1066,124,'#2b7d58','#ffffffdd');house(g,250,1072,.72,'#a8443c','#6d2a28');house(g,826,1074,.72,'#c98a4b','#6d3d28');
  g.fillStyle='#ffffff';g.beginPath();g.ellipse(540,1120,700,66,0,0,TAU);g.fill();
  bulbs(g,8,22,7,['#ffcf5a','#ff6b6b','#8fe0a0','#8fd4ff']);
  for(const f of [1,-1]){g.save();if(f<0){g.translate(S,0);g.scale(-1,1);}for(const [x,y,t]of [[96,116,-.6],[136,132,.1],[70,150,-1.2],[164,112,.8]])at(g,x,y,1.5,t,()=>shape(g,'M0-22L6-12L15-14L11-4L19 4L9 6L8 17L0 11L-8 17L-9 6L-19 4L-11-4L-15-14L-6-12Z','#2f8a5c','#bfe8c9',1));for(const [x,y]of [[112,122],[128,142],[104,146]]){dot(g,x,y,12,'#d63a45');dot(g,x-4,y-4,3.4,'#ffffffcc');}g.restore();}
 }},
 castle:{name:'할로윈',title:['#ffffff','#e6b8ff'],halo:'#3b1160',line:'#b58be8',strip:'#e4d3ff',cell:'#0b0716dd',ink:'#6b2fb3',paint(g){
  const r=dice(5);fade(g,'#2a1450','#41206e','#2b1450','#150a2a');dot(g,226,112,86,'#f1e4ff');glow(g,226,112,230,'#e8d2ff77');for(const [a,b,q]of [[196,86,13],[250,128,17],[236,72,8]])dot(g,a,b,q,'#d9c4f0');
  for(let i=0;i<90;i++){g.globalAlpha=.3+r()*.6;spark(g,r()*S,r()*S,2+r()*6,'#dcc2ff');}g.globalAlpha=1;
  castle(g,224,226,.92,'#1a0b33','#ffc861');castle(g,880,232,.72,'#1a0b33','#ffc861');bat(g,344,64,.8,'#12071f',-.2);bat(g,730,52,.62,'#12071f',.25);bat(g,404,130,.42,'#12071f',.1);bat(g,24,520,.9,'#0f0620',.4);bat(g,1052,430,.9,'#0f0620',-.4);
  curtain(g,'#5b1238','#35081f');
  g.strokeStyle='#cdb4ea66';g.lineWidth=2;for(const f of [1,-1]){g.save();if(f<0){g.translate(S,0);g.scale(-1,1);}g.translate(0,S);for(let i=0;i<5;i++){g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(i*Math.PI/8)*150,-Math.sin(i*Math.PI/8)*150);g.stroke();}for(const q of [44,84,124]){g.beginPath();for(let i=0;i<=4;i++){const t=i*Math.PI/8,x=Math.cos(t)*q,y=-Math.sin(t)*q;i?g.quadraticCurveTo(Math.cos(t-Math.PI/16)*q*.82,-Math.sin(t-Math.PI/16)*q*.82,x,y):g.moveTo(x,y);}g.stroke();}g.restore();}
  for(const [x,h]of [[36,96],[74,64],[1008,66],[1046,100]])candle(g,x,1072,h);for(const [x,h]of [[60,60],[1022,62]])candle(g,x,226,h,18);
  for(const [x,y,q]of [[122,1050,30],[172,1064,24],[958,1050,30],[908,1064,24],[118,214,20],[964,216,20],[10,1066,22],[1072,1066,22]])rose(g,x,y,q,'#6d0f24','#a81836','#ff8a9c');
 }},
 cherry:{name:'벚꽃',title:['#ffffff','#ffe3ee'],halo:'#c23a72',line:'#ffffff',strip:'#ffffff',cell:'#ffffff8c',ink:'#c22f6b',paint(g){
  const r=dice(9);fade(g,'#ffdce9','#ffc7dc','#ffe6ef','#ffc2d8');for(let i=0;i<26;i++)glow(g,r()*S,r()*S,40+r()*90,'#ffffff66');
  for(const f of [1,-1]){g.save();if(f<0){g.translate(S,S);g.scale(-1,-1);}shape(g,'M-10 40Q130 60 210 24T430 34M90 52Q130 120 118 210M210 26Q250 84 330 92M20 44Q42 200 22 360','','#8a5a52',11);shape(g,'M118 150Q160 170 176 214M26 250Q58 280 60 330','','#8a5a52',6);
   for(let i=0;i<46;i++){const [x,y]=[[r()*430,20+r()*44],[84+r()*50,60+r()*170],[210+r()*140,30+r()*80],[r()*50,60+r()*330]][i%4];blossom(g,x,y,15+r()*17,i%3?'#ffd9e6':'#fff3f7',r()*6);}g.restore();}
  for(let i=0;i<44;i++)at(g,r()*S,r()*S,7+r()*8,r()*6,()=>shape(g,'M0-1C.8-.6.7.6 0 1C-.7.6-.8-.6 0-1Z','#ff9dbf99'));
 }},
 heart:{name:'하트',title:['#ffffff','#ffe0ec'],halo:'#b01e55',line:'#ffd9e6',strip:'#fff0f5',cell:'#7a123ea6',ink:'#c4205d',paint(g){
  const r=dice(13);fade(g,'#ff8fb4','#f5608f','#d93a72','#b3215a');for(let y=0;y<S;y+=72)for(let x=0;x<S;x+=72){g.globalAlpha=.14;at(g,x+(y/72%2)*36+18,y+24,12,0,()=>shape(g,heart,'#fff'));}g.globalAlpha=1;
  for(let i=0;i<34;i++){const e=i%2,x=e?r()*120:S-r()*120,y=r()*S,q=14+r()*28;g.globalAlpha=.55+r()*.45;at(g,x,y,q,r()-.5,()=>{shape(g,heart,['#ff5d8f','#ffc2d6','#ffffff'][i%3]);shape(g,'M-.62-.5Q-.5-.8-.3-.78','','#ffffffcc',.12);});}g.globalAlpha=1;
  for(let i=0;i<12;i++){const x=45+i*90;g.fillStyle=i%2?'#ffffff':'#ffd3e1';g.beginPath();g.arc(x,1086,58,Math.PI,TAU);g.fill();dot(g,x,1052,5,'#f0588a');}
  bow(g,140,96,1.25,'#ffffff','#ffc2d6');bow(g,940,96,1.25,'#ffffff','#ffc2d6');for(const [x,y,q]of [[70,1040,30],[1010,1040,30],[124,1062,22],[956,1062,22]])rose(g,x,y,q,'#b01846','#e03a6e','#ffd0de');for(let i=0;i<30;i++)spark(g,r()*S,r()*S,4+r()*9,'#ffffffcc');
 }},
 sea:{name:'바다',title:['#ffffff','#d6f6ff'],halo:'#0b5a86',line:'#ffffff',strip:'#f0fcff',cell:'#0a5c86a6',ink:'#0c6a9c',paint(g){
  const r=dice(17);fade(g,'#7fdcf5','#3fb4e0','#1f86c4','#12609c');for(let i=0;i<7;i++){g.globalAlpha=.12;g.fillStyle='#fff';g.beginPath();g.moveTo(120+i*130,0);g.lineTo(180+i*130,0);g.lineTo(40+i*170,S);g.lineTo(-70+i*170,S);g.fill();}g.globalAlpha=1;
  dot(g,958,86,58,'#fff3c4');glow(g,958,86,170,'#fff0b0aa');cloud(g,150,96,1.05,'#ffffffee');cloud(g,800,140,.66,'#ffffffcc');cloud(g,330,58,.5,'#ffffffcc');
  for(let i=0;i<46;i++){const x=i%2?r()*110:S-r()*110,q=5+r()*16,y=240+r()*760;g.strokeStyle='#ffffffaa';g.lineWidth=2.5;g.beginPath();g.arc(x,y,q,0,TAU);g.stroke();dot(g,x-q*.35,y-q*.35,q*.2,'#ffffffcc');}
  wave(g,1000,14,'#ffffff55',4);g.fillStyle='#f6dca6';g.beginPath();g.ellipse(300,1112,560,96,0,0,TAU);g.ellipse(860,1112,520,100,0,0,TAU);g.fill();
  for(const [x,c]of [[30,'#ff8aa0'],[1046,'#ffb36b']])for(const [a,h]of [[-14,86],[4,120],[20,74]])shape(g,`M${x+a} 1070Q${x+a-14} ${1070-h/2} ${x+a+6} ${1070-h}`,'',c,13);
  shell(g,130,1046,.95,'#ff9fb5',-.2);shell(g,946,1050,.9,'#ffd08a',.25);starfish(g,208,1056,24,'#ff8f5e',.3);starfish(g,868,1058,22,'#ff7d8f',-.4);shell(g,512,1066,.5,'#c9b3ff',.1);
 }},
 maple:{name:'단풍',title:['#fff8e6','#ffd27a'],halo:'#6d2408',line:'#ffdb94',strip:'#fff3dd',cell:'#4a1c0acc',ink:'#a83c0f',paint(g){
  const r=dice(19);fade(g,'#f7a94a','#d9672a','#a43c1c','#5e1f12');glow(g,540,60,520,'#ffe9a888');const c=['#e2432a','#f07a24','#f8b62d','#b8321f','#ffd45e'];
  shape(g,'M0 1080Q180 960 380 1040T760 1030T1080 980V1080Z','#4c180ecc');for(let i=0;i<150;i++){const m=i%4,x=m===0?r()*S:m===1?r()*100:m===2?S-r()*100:r()*S,y=m===0?r()*90:m===3?S-r()*66:r()*S;leaf(g,x,y,18+r()*26,c[i%5],r()*6);}
  for(let i=0;i<26;i++){g.globalAlpha=.5;leaf(g,150+r()*780,120+r()*820,10+r()*10,c[i%5],r()*6);}g.globalAlpha=1;
 }},
 star:{name:'별밤',title:['#ffffff','#cfe0ff'],halo:'#1b2a6b',line:'#c9d6ff',strip:'#eef2ff',cell:'#0a1238cc',ink:'#3b4fb8',paint(g){
  const r=dice(23);fade(g,'#0c1440','#24307c','#5a4fa8','#c58bbd');g.save();g.translate(540,300);g.rotate(-.5);for(let i=0;i<260;i++){g.globalAlpha=.1+r()*.35;dot(g,(r()-.5)*1700,(r()+r()+r()-1.5)*220,1+r()*4,'#e8dcff');}g.restore();g.globalAlpha=1;
  for(let i=0;i<120;i++){g.globalAlpha=.4+r()*.6;dot(g,r()*S,r()*S,.8+r()*2.2,'#fff');}g.globalAlpha=1;for(let i=0;i<24;i++)spark(g,r()*S,r()*S,6+r()*14,'#fff6d0');
  glow(g,138,118,190,'#fff2b8aa');g.save();shape(g,'M176 58A72 72 0 1 0 204 150A58 58 0 1 1 176 58Z','#ffefad');g.restore();
  for(const [x,y,q]of [[812,30,150],[930,130,110]]){const k=g.createLinearGradient(x,y,x-q,y+q*.6);k.addColorStop(0,'#fff');k.addColorStop(1,'#ffffff00');g.strokeStyle=k;g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(x+90,y);g.lineTo(x+90-q,y+q*.6);g.stroke();spark(g,x+90,y,15,'#fff');}
  for(const [x,y,k,c]of [[40,1056,1.5,'#ffffff55'],[1040,1050,1.6,'#ffffff55'],[180,1086,1.5,'#ffffffcc'],[430,1100,1.5,'#ffffffcc'],[700,1096,1.6,'#ffffffcc'],[930,1086,1.5,'#ffffffcc'],[0,1080,1.2,'#fff'],[1080,1078,1.2,'#fff']])cloud(g,x,y,k,c);
 }}
};
// 카테고리 이름이나 달에 어울리는 배경
export function seasonLook(title='',m=new Date().getMonth()+1){
 const t=[[/크리스|성탄|xmas/i,'xmas'],[/할로윈|핼러윈/,'castle'],[/연말|새해|신년|설날|기념|명예/,'party'],[/벚|봄/,'cherry'],[/발렌|화이트|사랑|하트|로즈/,'heart'],[/여름|바다|썸머/,'sea'],[/가을|추석|단풍/,'maple']].find(([k])=>k.test(title));
 return t?t[1]:m===12?'xmas':m<3?'star':m<6?'cherry':m<9?'sea':m<11?'maple':'party';
}
// 작은 견본(고르기 단추)
const thumbs=new Map();
export function lookThumb(key){
 if(!thumbs.has(key)){const a=document.createElement('canvas');a.width=a.height=S;LOOKS[key].paint(a.getContext('2d'));const b=document.createElement('canvas');b.width=b.height=220;const g=b.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(a,0,0,220,220);thumbs.set(key,b.toDataURL('image/jpeg',.86));}
 return thumbs.get(key);
}

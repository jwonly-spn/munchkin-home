(async()=>{
const q=s=>document.querySelector(s),root=q('.night'),cv=q('.night canvas'),ctx=cv.getContext('2d',{alpha:false}),focus=q('.focus');
let seed=7254;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const {sin,cos,PI,pow,exp,sqrt,min,max,abs}=Math,tau=PI*2,mix=(a,b,u)=>a+(b-a)*u,clamp=v=>min(1,max(0,v)),ease=v=>(v=clamp(v),v*v*(3-2*v));
const slots=document.querySelectorAll('#shape-mumu,#shape-bot');
await Promise.all([...slots].map(x=>x.decode()));
const outlines=[];
function cloud(img,isBot){
 const buf=document.createElement('canvas');buf.width=buf.height=400;const c=buf.getContext('2d');c.drawImage(img,0,0,400,400);
 const a=c.getImageData(0,0,400,400).data;
 function lit(p){return isBot ? a[p+3]>128&&a[p]<140 : a[p+3]>128&&a[p]>140}
 const edges=[],body=[],lines=new Map();
 function line(u,v){ lines.set(u,v) }
 for(let i=2;i<398;i++)for(let j=2;j<398;j++){
 const h=i*400+j,p=h*4;if(!lit(p))continue;
 if(!lit(p-1600))line(h,h+1);
 if(!lit(p+4))line(h+1,h+401);
 if(!lit(p+1600))line(h+401,h+400);
 if(!lit(p-4))line(h+400,h);
 }
 const rings=[];
 while(lines.size){
 let pos=lines.keys().next().value;const first=pos,ring=[];
 while(lines.has(pos)){
 const x=(pos%400-200)/368,y=(Math.floor(pos/400)-200)/368;
 ring.push([x,y,sqrt(max(0,.26-x*x-y*y))*.41-.09]);
 const next=lines.get(pos);lines.delete(pos);pos=next;
 if(pos===first)break;
 }
 if(ring.length>9)rings.push(ring)
 }
 outlines.push(rings);
 for(let i=4;i<396;i++)for(let j=4;j<396;j++){
 const p=(i*400+j)*4;if(!lit(p))continue;
 const edge=[-3200,3200,8,-8].some(d=>!lit(p+d));
 (edge?edges:body).push([(j-200)/368,(i-200)/368])}
 if(!edges.length||!body.length)throw Error('empty shape');
 return Array.from({length:6600},(_,n)=>{
 const list=rnd()<(isBot?.37:.32)?edges:body;
 const [x,y]=list[Math.floor(rnd()*list.length)], k=list===edges?.002:.004;
 const z=sqrt(max(0,.26-x*x-y*y))*(.39+.04*rnd());
 return [x+k*(rnd()-.5),y+k*(rnd()-.5),z-.09+(rnd()-.5)*.023,list===edges?1:.72]})
}
const left=cloud(slots[0],false),right=cloud(slots[1],true);
const pts=left.map((p,i)=>({a:p,b:right[i],u:rnd(),v:rnd(),w:rnd(),t:rnd()*tau,k:rnd()}));
const fog=Array.from({length:600},()=>[rnd(),rnd(),rnd(),rnd()*tau]);
const palette=['#a29aff','#e6f0ff','#83ddff','#b7baff','#fff7e9','#e1b4ff'];
function glow(col){const b=document.createElement('canvas');b.width=b.height=48;const c=b.getContext('2d'),g=c.createRadialGradient(24,24,0,24,24,24);g.addColorStop(0,'white');g.addColorStop(.13,col);g.addColorStop(.37,col+'65');g.addColorStop(1,col+'00');c.fillStyle=g;c.fillRect(0,0,48,48);return b}
const gems=palette.map(glow);
let W,H,X,Y,S,count,dpr,dark,phone,clock=0,theta=0,base=0,target=0,start=-3,manual=false,visible=true,raf=0,prev=0,done=false;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let stopped=reduce.matches,flat=stopped,mx=-1e3,my=-1e3,ax=0,ay=0;
function layout(){
 const b=root.getBoundingClientRect(),f=focus.getBoundingClientRect();
 W=b.width;H=b.height;X=f.x+f.width/2-b.x;Y=f.y+f.height/2-b.y;
 phone=W<=900;S=min(f.width*(phone?.88:.91),f.height*(phone?1.05:1.23),550);
 dpr=min(devicePixelRatio||1,phone?2:1.6);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
 count=phone?3300:5900;
 dark=ctx.createRadialGradient(X,Y,0,X,Y,S*.94);dark.addColorStop(0,'#23264c');dark.addColorStop(.48,'#10172f');dark.addColorStop(1,'#080b15');
 draw()
}
function label(n){
 if(n===target&&done)return;
 target=n;done=true;q('#botLight').setAttribute('aria-pressed',n===1);q('#studioLight').setAttribute('aria-pressed',n===0)
}
function star(x,y,l){
 ctx.fillStyle='#eaf7ff';ctx.beginPath();ctx.moveTo(x,y-l);ctx.quadraticCurveTo(x+l*.07,y-l*.09,x+l*.7,y);ctx.quadraticCurveTo(x+l*.07,y+l*.09,x,y+l);ctx.quadraticCurveTo(x-l*.07,y+l*.09,x-l*.7,y);ctx.quadraticCurveTo(x-l*.07,y-l*.09,x,y-l);ctx.fill()
}
function draw(){
 const t=clock;
 if(!manual&&!flat){const u=(t-3.9)%10;const n=t<3.9?0:u<5?1:0;if(n!==target){base=theta;start=t;label(n)}}
 const m=flat?1:ease((t-start)/1.16);theta=mix(base,target,m);
 const intro=flat?1:ease(t/1.34),burst=flat?0:sin(m*PI)*abs(target-base);
 const moving=mx>-900;
 ax+=((moving?clamp((mx-X)/S+.5)-.5:0)-ax)*.1;ay+=((moving?clamp((my-Y)/S+.5)-.5:0)-ay)*.1;
 const ry=sin(t*1.02)*.27+ax*.75+burst*.67,rx=.11*sin(t*1.22)+ay*.58,cy=cos(ry),sy=sin(ry),cx=cos(rx),sx=sin(rx);
 const center=Y+sin(t*1.65)*S*.015,scale=S*(.99+.014*cos(t*2.35));
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle=dark;ctx.fillRect(0,0,W,H);
 ctx.globalCompositeOperation='lighter';
 for(const [u,v,r,f] of fog){
 const x=(u*W+t*1.6*r)%W,y=v*H+sin(t*.6+f)*7;
 ctx.globalAlpha=(.16+.15*sin(t+f))*(phone?ease((y-Y)/S+.8):ease((x-X)/S+1.1));ctx.fillStyle='#b1bafa';ctx.fillRect(x,y,r*1.65,r*1.65)}
 // Each sample travels along a continuously changing audio wave.
 const begin=phone?0:X-S*1.12;
 for(let j=0;j<10;j++){
 ctx.fillStyle=palette[[0,2,3,5][j%4]];
 for(let x=begin;x<W;x+=phone?3.2:2.6){
 const u=(x-X)/S,z=j/9;
 const gate=ease(abs(u)*3.2-.66),fade=phone?1:ease((x-begin)/S*1.75);
 const amp=.032+.11*pow(sin(u*3.9+t*.82),2);
 const y=center+S*(.08+amp*sin(9*u-1.3*t+1.4*z)+.034*cos(14*u+t*1.4+z*2)+.038*(z-.5));
 ctx.globalAlpha=fade*(.015+.61*gate)*(.52+.41*cos(z*4+u*7-t));ctx.fillRect(x,y,1.35,1.35)
 }}
 const paint=(which,strength)=>{
 if(strength<.01)return;
 ctx.beginPath();
 for(const ring of outlines[which]){
 for(let r=0;r<ring.length;r+=2){
 const [xx,yy,zz]=ring[r],px=xx*cy+zz*sy,pz=zz*cy-xx*sy,py=yy*cx-pz*sx,z=pz*cx+yy*sx;
 const factor=scale/(1-z*.48);
 let x=X+px*factor,y=center+py*factor;
 if(moving){const dx=x-mx,dy=y-my,r=dx*dx+dy*dy,reach=(phone?44:77);if(r<reach*reach){const strength=pow(1-sqrt(r)/reach,2)*2.2;x+=dx*strength;y+=dy*strength}}
 if(r===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)
 }
 ctx.closePath()
 }
 ctx.fillStyle='#697bef';ctx.globalAlpha=strength*.45;ctx.fill('evenodd');
 ctx.strokeStyle='#adc5ff';ctx.lineWidth=phone?.76:1.05;ctx.globalAlpha=strength*.58;ctx.stroke()
 };
 const sharp=ease((intro-.65)/.35);
 paint(0,sharp*ease(1-theta*4));paint(1,sharp*ease(theta*4-3));
 for(let i=0;i<count;i++){
 const {a,b,u,v,w,t:f,k}=pts[i],p=flat?1:ease((t-u*.42)/.94),q=theta;
 const phase=f+t*(.24+w*.39),cloud=(k>.934?(k-.934)*3.4:0)+.003;
 const ripple=cloud+.0028*sin(t*2.2+f)+burst*.135;
 const xx=mix(a[0],b[0],q)+cos(phase)*ripple,yy=mix(a[1],b[1],q)+sin(phase)*ripple,zz=mix(a[2],b[2],q)+cos(phase+1.2)*ripple;
 const px=xx*cy+zz*sy,pz=zz*cy-xx*sy,py=yy*cx-pz*sx,z=pz*cx+yy*sx;
 const perspective=1/(1-z*.48);
 let x=X+px*scale*perspective,y=center+py*scale*perspective;
 if(p<1){const h=(v-.5)*2.25;x=mix(X+h*S,x,p);y=mix(center+S*(.093*sin(h*10-t*2)+.045*cos(h*24-t*2.8+u*1.7)+.075*(w-.5)),y,p)+sin(p*PI)*S*(w-.5)*.67}
 if(moving){const dx=x-mx,dy=y-my,r=dx*dx+dy*dy,reach=(phone?44:77);if(r<reach*reach){const strength=pow(1-sqrt(r)/reach,2)*2.2;x+=dx*strength;y+=dy*strength}}
 const brightness=(.73+.27*sin(2.6*t+f+yy*4))*mix(a[3],b[3],q);
 const size=(.52+1.26*pow(w,2.5))*perspective*(phone?.84:1.13);
 const color=(u<.24?1:u<.42?2:u<.69?3:u<.84?0:u<.93?5:4);
 ctx.globalAlpha=clamp((cloud>.04?.48:1)*brightness*(.93+z)*(1-.42*burst)*(.4+.6*intro));ctx.fillStyle=palette[color];ctx.fillRect(x,y,size,size);
 if(w>.938){const sz=size*4.6;ctx.globalAlpha*=.46;ctx.drawImage(gems[color],x-sz*.5,y-sz*.5,sz,sz)}
 if(i%311===0&&p===1){const strength=pow(max(0,cos(f+2.3*t)),7);if(strength>.08){ctx.globalAlpha=strength;star(x,y,size*6+3)}}
 }
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
}
function loop(t){raf=0;if(stopped||!visible||document.hidden)return;
 if(!prev)prev=t-30;
 if(t-prev>=1000/(phone?29:45)){clock+=min(.075,(t-prev)/1000);prev=t;draw()}
 raf=requestAnimationFrame(loop)}
function sync(){
 cancelAnimationFrame(raf);prev=0;
 const el=q('#freeze');el.toggleAttribute('data-off',stopped);
 el.title=stopped?'움직임 재생':'움직임 멈추기';el.setAttribute('aria-label',el.title);
 if(!stopped&&visible&&!document.hidden)raf=requestAnimationFrame(loop)
}
function select(n){
 manual=true;base=theta;start=clock;label(n);
 if(stopped){flat=true;theta=n;draw()}
}
q('#botLight').onclick=()=>select(1);q('#studioLight').onclick=()=>select(0);
q('#freeze').onclick=()=>{stopped=!stopped;if(!stopped&&flat){flat=false;clock=max(clock,1.5);start=-3}sync()};
q('#replay').onclick=()=>{manual=false;stopped=false;flat=false;start=-3;base=theta=clock=0;label(0);sync()};
function clearPointer(){mx=my=-1e3}
focus.onpointermove=e=>{if(stopped)return;const r=root.getBoundingClientRect();mx=e.clientX-r.x;my=e.clientY-r.y};focus.onpointerleave=clearPointer;focus.onpointercancel=clearPointer;
reduce.onchange=e=>{flat=stopped=e.matches;clearPointer();draw();sync()};
new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(root);
document.addEventListener('visibilitychange',sync);new ResizeObserver(layout).observe(root);
layout();sync();root.dataset.ready='true';
} )().catch(()=>{document.querySelector('.night').classList.add('still')});
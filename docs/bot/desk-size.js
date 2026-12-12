// 크기별 모양(2026-12-12 대격변 묶음 2 — 기획서 "크기별 모양: 조각이 작으면 숫자만, 크면 그래프까지 보여요").
// 칸 창·칸 나누기 판 안의 상황판 칸(card.html): 폭으로 세 단계 — 좁음(숫자만, 설명 줄 숨김) · 보통(지금 그대로) · 넓음(숫자 아래 30분 흐름 그래프).
// 그래프 자료는 이 창이 화면에 그린 숫자를 10초에 한 번 적어 둔 것뿐(메모리 · 30분 · 서버로 보내지 않음 · 창을 닫으면 사라짐).
// 모양은 desk.css 의 @container piece 규칙이 정한다(창 크기를 바꾸면 바로). 이 파일은 그래프 선만 그린다 — 넓은 단계가 아니면 그리지 않는다.
export const SPARK_MS=10000,SPARK_POINTS=180;
export function sparkPath(values,{w=120,h=28}={}){
 const v=values.filter(Number.isFinite);if(v.length<2)return'';
 const min=Math.min(...v),max=Math.max(...v),span=max-min||1;
 return v.map((y,i)=>`${i?'L':'M'}${(i/(v.length-1)*w).toFixed(1)},${(h-2-(y-min)/span*(h-4)).toFixed(1)}`).join('');
}
const readNum=t=>{const m=String(t||'').replace(/,/g,'').match(/-?\d+/);return m?Number(m[0]):NaN;};
export function watchSparks(root=document.getElementById('cw-root')){
 if(!root)return()=>{};
 root.classList.add('ds-piece');
 const series=new Map();let timer=0;
 const wide=()=>root.clientWidth>=420;
 function sample(){
  for(const b of root.querySelectorAll('.jb-num b[data-n]')){
   const k=b.dataset.n,n=readNum(b.textContent);if(!Number.isFinite(n))continue;
   const s=series.get(k)||[];s.push(n);if(s.length>SPARK_POINTS)s.shift();series.set(k,s);
  }
  if(wide())paint();
 }
 function paint(){
  for(const card of root.querySelectorAll('.jb-num')){
   const k=card.querySelector('b[data-n]')?.dataset.n;if(!k)continue;
   let svg=card.querySelector('.ds-spark');
   // 값이 그대로면(바닥에 납작한 선) 그리지 않는다 — 바뀐 것이 있을 때만 선
   const vals=series.get(k)||[],flat=vals.length<2||Math.min(...vals)===Math.max(...vals);
   const d=flat?'':sparkPath(vals);
   if(!svg){svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','ds-spark');svg.setAttribute('viewBox','0 0 120 28');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');svg.innerHTML='<path d=""/>';card.append(svg);}
   svg.firstChild.setAttribute('d',d);svg.dataset.empty=d?'0':'1';
  }
 }
 const tick=()=>{clearTimeout(timer);if(document.hidden)return;sample();timer=setTimeout(tick,SPARK_MS);};
 const onVis=()=>{if(!document.hidden)tick();else clearTimeout(timer);};
 document.addEventListener('visibilitychange',onVis);
 const ro=new ResizeObserver(()=>{if(wide())paint();});ro.observe(root);
 setTimeout(tick,1500);
 return()=>{clearTimeout(timer);ro.disconnect();document.removeEventListener('visibilitychange',onVis);};
}

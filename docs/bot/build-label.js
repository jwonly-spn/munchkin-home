// 왼쪽 아래 판 이름: "먼치킨 <버전>" 한 줄(패치 번호·판은 마우스를 올리면 보인다).
try{const r=await fetch('/api/build-info');if(r.ok){const build=await r.json(),label=document.createElement('small'),program=build.features?.program||'combined';label.className='muted build-label';label.textContent=`${build.flavor==='review'?'먼치킨 심사용':program==='studio'?'먼치킨 송출':'먼치킨'} ${build.version}`;label.title=`패치 ${build.patch}${program==='bot'?' · 봇 프로그램':''} · ${build.label}`;label.style.cssText='display:block;padding:8px 16px;overflow-wrap:anywhere';(document.querySelector('.sidebar-bottom')||document.querySelector('main')||document.body).append(label);if(build.fanpage===false){document.querySelectorAll('[data-page="sync"]').forEach(b=>{b.disabled=true;b.title=`${build.label}에서는 개인 팬페이지 연결을 사용하지 않습니다.`;});}
// 송출 프로그램(봇은 따로 켜는 먼치킨이 맡는다): 창 제목과 송출 창 머리글에 송출이라고 적는다. 통합판·봇 프로그램은 그대로.
// (머리글의 이름은 studio-program.js 가 "먼치킨 송출"로 적으므로, 그 아래 줄에는 이름을 다시 적지 않는다.)
if(program==='studio'){document.title=document.title.replace(/^(?:먼치킨|JUN LIVE)(?! 송출)/,'먼치킨 송출');const p=document.querySelector('header h1 + p');if(p)p.textContent=`${build.version} · 송출 프로그램`;}
// 심사용(스푼 심사 제출용): 창 제목과 송출 창 머리글에 심사용이라고 적는다. 다른 판은 그대로.
if(build.flavor==='review'){document.title=document.title.replace(/^(?:먼치킨|JUN LIVE)(?! 심사용)/,'먼치킨 심사용');const p=document.querySelector('header h1 + p');if(p)p.textContent=`${build.version} · 먼치킨 심사용`;}}}catch{}

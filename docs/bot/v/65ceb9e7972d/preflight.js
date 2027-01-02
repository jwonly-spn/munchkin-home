// 송출 창의 "봇 준비 상태"(통합판만). 송출 프로그램은 봇이 따로(봇 프로그램) 있어 만들지 않는다.
const build=()=>{
 const host=document.querySelector('#checklistSection');
 if(host){const box=document.createElement('section');box.className='bot-preflight';box.innerHTML='<h3>봇 준비 상태</h3><div data-bot-check>확인 중…</div><button data-bot-refresh type="button">다시 확인</button><a href="/bot/manager.html">방송 관리 열기 →</a>';host.append(box);
 const refresh=async()=>{const target=box.querySelector('[data-bot-check]');try{const responses=await Promise.all(['/api/status','/api/bot/status','/api/bot/operations'].map(p=>fetch(p)));if(responses.some(r=>!r.ok))throw Error();const [app,bot,ops]=await Promise.all(responses.map(r=>r.json()));const account=app.bridge?.account?.id;const rows=[['방송 관리 기록',bot.imported?'준비됨':'가져오기 또는 새 기록 필요'],['DJ 계정',!account?'로그인 필요':bot.ownerId&&bot.ownerId!==account?'기록의 DJ와 로그인 계정이 다릅니다':'일치'],['명령어 이름',ops.conflicts.length?ops.conflicts.length+'개 겹침'+(bot.hotkeyFirst?.length?' · 단축 명령어가 먼저 답해요: '+bot.hotkeyFirst.map(r=>r.name+'('+r.source+')').join(', ')+' · 이름을 하나 바꿔 주세요':''):'충돌 없음'],['봇 실행',bot.running?'실행 중':app.features?.openOnly===true?'스푼 API 봇이 방송에 들어와 일해요 · 방송 관리 → 설정 → 스푼 API 봇':'내 방송 연결 후 자동 시작']];target.replaceChildren(...rows.map(([name,status])=>{const p=document.createElement('p');p.textContent=name+' · '+status;return p;}));}catch{target.textContent='봇 준비 상태를 확인하지 못했어요. 봇 프로그램에서 연결을 확인해 주세요.';}};
 box.querySelector('[data-bot-refresh]').onclick=refresh;void refresh();}
};
if(!new URLSearchParams(location.search).has('chatOnly')){
 // 판(program)을 모르면(예전 엔진) 통합판으로 본다.
 fetch('/api/build-info',{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null).then(info=>{const program=info?.program??info?.features?.program??'combined';if(program==='combined')build();});
}

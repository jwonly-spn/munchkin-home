// 밝은·어두운 화면(jun-theme)·촘촘하게(jun-density): 이 PC 에 저장한 값 '1' = 켬, '0' = 끔.
// A5(2026-11-17): 송출 창(body.studio-app — 송출 본 창·콘텐츠 미리설정 창·봇 칸 창·알림 창)은 저장한 선택이 없으면 어두운 화면으로 시작한다.
// 화이트 갤러리(2026-11-20): 송출 프로그램(지난번 program 을 적어 둔 jun-program 이 'studio' — studio-program.js 가 적는다)이면 첫 그림 전에 표시(body[data-program=studio])를 붙이고,
//   저장한 선택이 없으면 밝게 시작한다(어둡게를 고른 사람 jun-theme='1' 은 그대로). 통합판은 예전 그대로(표시 없음 · 저장 없으면 어둡게).
//   studio-program.js 가 상태를 받아 표시를 붙이거나 지우면 jun-theme-refresh 로 알린다 → 다시 맞춘다(업데이트 뒤 첫 실행 한 번).
// 사용자가 고른 값이 있으면 그것을 따르고, 처음 값은 저장하지 않는다(고른 것만 저장). 봇 창은 예전 그대로(저장 없으면 밝게).
{
 const read=key=>{try{return localStorage.getItem('jun-'+key);}catch{return null;}};
 const apply=()=>{const body=document.body,studioWindow=body.classList.contains('studio-app');if(studioWindow&&read('program')==='studio')body.dataset.program='studio';const darkFirst=studioWindow&&body.dataset.program!=='studio';
  for(const key of['theme','density']){const saved=read(key);const on=saved===null?key==='theme'&&darkFirst:saved==='1';body.dataset[key]=on?'on':'off';}};
 apply();window.addEventListener('storage',apply);window.addEventListener('jun-theme-refresh',apply);
}

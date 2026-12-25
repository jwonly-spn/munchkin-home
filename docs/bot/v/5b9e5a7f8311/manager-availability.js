// Authentication state and the remembered account name are separate. Never
// enable a write just because an old account object remains in the session.
export function managerAvailability(state,{versionMismatch=false,busy=false,attempted=false,error='',count=0}={}){
 const connected=Boolean(!versionMismatch&&state?.bridge?.paired&&state?.bridge?.transportReady);
 const active=Boolean(state?.startInProgress||state?.stopping||state?.broadcast?.state!=='idle');
 let reason='';
 if(versionMismatch)reason='프로그램과 화면 버전이 다릅니다. 방송 종료 후 업데이트된 프로그램을 다시 열어 주세요.';
 else if(!connected)reason=state?.bridge?.account?'송출 계정 연결이 끊겨 고정 매니저를 바꿀 수 없어요. 아래 ‘스푼 연결 확인’을 눌러 로그인 상태를 확인해 주세요.':'송출 계정으로 로그인하면 고정 매니저를 찾아 더할 수 있어요.';
 else if(active)reason='고정 매니저는 방송을 마친 뒤 바꿀 수 있어요. 지금 방송의 매니저는 청취자 목록에서 정해 주세요.';
 else if(state?.updateReserved)reason='업데이트를 준비하고 있어요. 끝난 뒤 다시 해 주세요.';
 else if(busy)reason='스푼에서 매니저 정보를 확인하고 있어요…';
 const disabled=Boolean(reason),message=reason||error||(attempted?`Spoon 서버에서 확인된 고정 매니저 ${count}명`:'팔로워를 검색해 고정매니저로 추가하세요.');
 return{connected,disabled,message,reason,reconnectVisible:!connected&&!versionMismatch,reconnectDisabled:active};
}

// 영토 지도 [참가하기]를 누른 뒤의 알림. 서버가 참가됐다고 답했을 때만 "참가했어요"라고 말해요(로그인하지 않으면 참가되지 않아요).
export function mapJoinText(map){
 if(map?.joined)return '영토 지도에 참가했어요.';
 if(map?.closed)return '이번 시즌 영토 지도는 끝났어요.';
 if(map?.error)return '아직 참가하지 못했어요. '+map.error;
 if(map&&!map.server)return '지도 서버를 준비하고 있어요. 열리면 저절로 참가해요.';
 return '참가 신청을 보냈어요. 참가되면 지도 칸에 보여요.';
}

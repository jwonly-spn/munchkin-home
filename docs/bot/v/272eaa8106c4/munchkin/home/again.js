// 스푼 연결 창의 [채팅만 다시 연결]. PC 봇은 방 연결을 바로 다시 맺어요.
//  모바일은 그 길이 없어서(서버가 방송에 붙이고 떼요) 봇 상태의 '지금 다시'로 이어요. 탈이 난 연결만 다시 맺고 멀쩡하면 그대로 둬요.
const GO='다시 연결하고 있어요. 몇 초 걸려요.',NONE='지금은 다시 연결할 방송이 없어요.';
export async function chatAgain(api,mobile){
  if(!mobile)return(await api('/api/open-room/reconnect',{})).ok?GO:NONE;
  const {accountId,liveId}=await api('/api/live-bot');
  if(!liveId)return NONE;
  return(await api('/api/live-bot',{accountId,recheck:true})).connected?'채팅에 잘 이어져 있어요.':GO;
}

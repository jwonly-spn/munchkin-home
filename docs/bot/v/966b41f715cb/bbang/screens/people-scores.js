// 청취자 › 통장 설정의 ‘애청지수 · 포인트 · 출석’ 칸(0.1.9 — people.js 가 50KB를 넘지 않게 따로 뺌, 시험 bbang-shell).
import {esc,label,toggle} from '../ui/common.js';
export const num=(key,text,value,min)=>`<label><small>${text}</small><input name="${key}" value="${esc(value)}" type="number" min="${min}" required></label>`;
export const area=(key,text,value='')=>`<label class="pArea"><small>${text}</small><textarea name="${key}" rows="3" placeholder="비워 두면 처음 글을 써요">${esc(value)}</textarea></label>`;
export const field=(key,text,value='',number=false)=>`<label><small>${text}</small><input name="${key}" value="${esc(value)}" ${number?'type="number" min="0" required':'type="text"'}></label>`;
export function scoresForm(a,sw,tx,{grantTags,botOff}){
  return `   <form class="pane" id="scores"><div><h2>애청지수 · 포인트 · 출석</h2><small>이용권 없이도 바꿀 수 있어요.${botOff?'<br>지금은 켜 둔 봇 답장이 없어서 방송에서 !내정보·!출석에 답하지 않아요.<br>아래 스위치를 새로 켜면 봇이 채팅에 답하고, 출석과 복권 알림도 채팅에 보내요.':''}</small></div><h3>경험치</h3><div class="pFields">${field('scoreAttend','출석',a.scoreAttend,true)}${field('scoreHeart','하트',a.scoreHeart,true)}${field('scoreChat','채팅',a.scoreChat,true)}${field('scorePaidHeart','하트지원',a.scorePaidHeart,true)}${num('lvBase','레벨 올리기 난이도',a.lvBase,1)}</div>
   <small>다음 레벨에 필요한 경험치 = 지금 레벨 × 난이도(클수록 천천히 올라요).</small>
   <h3>복권 게이지</h3><div class="pFields">${field('lpLikeAmount','하트',a.lpLikeAmount,true)}${field('lpSpoonAmount','후원',a.lpSpoonAmount,true)}${field('lpChatAmount','채팅',a.lpChatAmount,true)}${field('lpChatCooldownSec','간격(초)',a.lpChatCooldownSec,true)}${field('lpPaidHeartAmount','하트지원',a.lpPaidHeartAmount,true)}</div>
   <small>복권 게이지 100점이 차면 복권 1장으로 바뀌어요.</small>
   <h3>포인트</h3><div class="row pWrap">${toggle('ptChatOn','채팅 포인트 쓰기',sw.ptChatOn)}${toggle('ptLikeOn','좋아요 포인트 쓰기',sw.ptLikeOn)}</div>
   <div class="pFields">${field('ptAttendAmount','출석',a.ptAttendAmount,true)}${field('ptLikeAmount','하트',a.ptLikeAmount,true)}${field('ptChatAmount','채팅',a.ptChatAmount,true)}${field('ptChatGapSec','간격(초)',a.ptChatGapSec,true)}</div>
   <h3>출석</h3><div class="row pWrap">${toggle('ptAttendOn','출석 포인트 주기',sw.ptAttendOn)}${toggle('ptAttendNotice','출석하면 채팅에 알리기',sw.ptAttendNotice)}${toggle('autoAttendEnabled','자동 출석',sw.autoAttendEnabled)}${toggle('ptStreakOn','연속 출석 덤 쓰기',sw.ptStreakOn)}${toggle('autoRegisterChat','채팅한 청취자를 저절로 등록',sw.autoRegisterChat)}</div>
   <div class="pFields">${num('autoAttendIntervalMin','자동 출석 확인 간격(분)',a.autoAttendIntervalMin,1)}${num('ptStreakAmount','연속 하루마다 더 주는 포인트',a.ptStreakAmount,1)}${num('ptStreakDays','몇 번 연속까지 늘릴지',a.ptStreakDays,2)}</div>
   <small>채팅에 출석 알림이 뜨지 않게 하려면 "출석하면 채팅에 알리기"를 꺼요. 자동 출석은 등록된 청취자에게만 해 줘요.</small>
   <details class="pMore"><summary>레벨 보상 · 복권 등수 경험치</summary><div class="row pWrap">${toggle('lvUpLottoEnabled','레벨이 오르면 복권 지급',sw.lvUpLottoEnabled)}</div>
    <div class="pFields">${num('lvUpLottoInterval','몇 레벨마다 줄지',a.lvUpLottoInterval,1)}${field('lvUpLottoAmount','한 번에 주는 복권(장)',a.lvUpLottoAmount,true)}${field('scoreLottoPoint','복권 게이지 1점 경험치',a.scoreLottoPoint,true)}${field('lotto1st','복권 1등 경험치',a.lotto1st,true)}${field('lotto2nd','복권 2등 경험치',a.lotto2nd,true)}${field('lotto3rd','복권 3등 경험치',a.lotto3rd,true)}${field('lottoFail','복권 꽝 경험치',a.lottoFail,true)}</div>
    ${area('msgLvUpLotto','레벨 보상 알림 글',tx.msgLvUpLotto)}</details>
   <details class="pMore"><summary>명령어 · 복권을 줄 수 있는 사람</summary><div class="pFields">${field('cmdMyInfo','내 정보 보기',tx.cmdMyInfo)}${field('cmdCreate','내 정보 만들기',tx.cmdCreate)}${field('cmdDelete','내 정보 지우기',tx.cmdDelete)}${field('cmdAttend','출석',tx.cmdAttend)}${field('cmdRank','순위',tx.cmdRank)}${field('cmdAt','청취자 정보 보기(DJ)',tx.cmdAt)}${field('cmdLottoGive','복권 지급',tx.cmdLottoGive)}</div>
    ${area('grantTags','DJ 말고 복권을 줄 수 있는 사람 (#번호나 닉네임을 한 줄에 하나)',grantTags||'')}<small>매니저도 복권을 주려면 위 목록에 있어야 해요. 띄어쓰기가 들어간 명령어도 쓸 수 있어요.</small></details>
   <details class="pMore"><summary>채팅에 나가는 글 고치기</summary>${[['msgNoInfo','내 정보가 없을 때'],['msgMyInfo','내 정보'],['msgCreate','내 정보를 만들었을 때'],['msgDeleteOk','내 정보를 지웠을 때'],['msgRankHeader','순위 제목'],['msgRankLine','순위 한 줄'],['msgLottoHeader','복권: 장수를 정해 썼을 때 제목'],['msgLottoAutoHeader','복권: 장수 없이 썼을 때 제목'],['msgLottoTotal','복권: 받은 경험치 합계 안내'],['msgLottoFull','복권 게이지가 차서 복권이 생길 때 안내']].map(([k,t])=>area(k,t,tx[k])).join('')}
    <small>{nickname} 닉네임 · {tag} jl 번호 · {rank} 순위 · {level} 레벨 · {exp} 지금 경험치 · {nextExp} 다음 레벨에 필요한 경험치 · {lotto} 가진 복권 · {lp} 복권 게이지 · {count} 쓴 장수 · {totalExp} 받은 경험치 합계</small></details>`;
}

// 방송 중 경고 줄(live-storage.js)이 쓰는 단추: 엔진이 알려 준 까닭(trouble.fix)마다 하나
import {api} from '/bot/v/e31317783c19/bbang/api.js';
import {notify} from '/bot/v/e31317783c19/bbang/ui/common.js';
import {managerDialog,spoonDialog} from './parts.js';
export const fixes={
  link:['스푼 다시 연결',ctx=>spoonDialog({name:ctx.name})],
  manager:['매니저 지정 방법',()=>{void api('/api/open-room').then(r=>managerDialog(r,false)).catch(e=>notify(e.message));}]
};
// 다른 프로그램이 봇을 맡고 있을 때
export const blocked='무무스튜디오에서 봇을 끄면 먼치킨이 저절로 이어받아요. 방송은 그대로예요.';

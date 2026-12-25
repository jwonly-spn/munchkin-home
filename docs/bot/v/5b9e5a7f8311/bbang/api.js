import {pollJson} from '../poll-json.js';
// 같은 로컬 엔진과 세션을 쓴다. 로그인·인증 정보는 본체가 관리한다.
export function api(path, data) {
  return patient(() => request(path, data === undefined ? {} : {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)
  }));
}
// 채팅 게임 중에 누른 옮겨오기는 다시 누르게 하지 않는다. 한 번 알리고, 게임이 끝나면 저절로 이어서 한다.
// 누른 창과 화면이 그대로 있는 동안만 기다린다. 닫거나 다른 화면으로 간 뒤에 되돌리기·복원이 저절로 실행되면 안 된다.
const openBox = (doc = globalThis.document) => {
  const box = [...doc?.querySelectorAll('dialog[open]:not(.muHelp)') || []].at(-1), main = doc?.querySelector('#app>main');
  return {get open() { return (!box || box.open) && (!main || main.isConnected); }};
};
const tell = async text => (await import('./ui/common.js')).notify(text);
export async function patient(run, {every = 2000, say = tell, box = openBox()} = {}) {
  for (let said = false;;) {
    try { return await run(); } catch (error) {
      if (error.code !== 'GAME_WAIT') throw error;
      if (!said) { said = true; await say(error.message); }
      for (const end = Date.now() + every; Date.now() < end;) {
        await new Promise(resolve => setTimeout(resolve, Math.min(200, every)));
        if (!box.open) {
          const stopped = '닫은 뒤라 하지 않았어요. 필요하면 다시 눌러 주세요.';
          await say(stopped); throw Object.assign(Error(stopped), {code:'STOPPED'});
        }
      }
    }
  }
}

// 무엇을 저장하면 알린다(지난 답을 버리게 — last-answers.js). 보내기 전과 답이 온 뒤 두 번: 그 사이에 읽은 답은 저장 전 값일 수 있다.
const writers=new Set();
export const onWrite=fn=>{writers.add(fn);return()=>writers.delete(fn);};
// POST 로 묻지만 읽기만 하는 부탁
const READS=/^\/api\/(live-records\?(?:.*&)?action=(?:directory|people|status|pending|entryNotes|find|personLogs)(?:&|$)|live-bot\/preview$|live-history$|managers$|bot\/f\/care\/seen$|bot\/f\/firstboard\/album-claim(?:\?|$))/;
const writing=(path,options)=>(options?.method??'GET')!=='GET'&&!READS.test(path);
export async function request(path, options, binary=false) {
  if(!writing(path,options))return send(path,options,binary);
  for(const fn of writers)fn();
  try{return await send(path,options,binary);}finally{for(const fn of writers)fn();}
}
async function send(path, options, binary) {
  let response,result;
  try {
    response=await pollJson(path,options);
    result=binary && response.ok ? await response.blob() : await response.json();
  } catch (cause) {
    throw new TypeError('연결이 끊겨 하지 못했어요. 잠깐 뒤 다시 눌러 주세요.',{cause});
  }
  if (!response.ok) {
    const message = typeof result?.error==='string' && /[가-힣]/.test(result.error) ? result.error : '요청을 처리하지 못했어요. 다시 시도해 주세요.';
    throw Object.assign(Error(message), {code:result?.code,problem:result});
  }
  return result;
}

export function connected({bridge}, bot) {
  return !!(bridge.paired && bridge.transportReady && bridge.account?.id && bridge.account.id === bot.accountId);
}

// 엔진이 답하지 않으면 기다림을 끊고 다음 확인에서 다시 연결한다.
export const READ_TIMEOUT=10000;
export async function readState(previous) {
  const known = previous?.backgroundsVersion;
  const state = await request('/api/status' + (known == null ? '' : '?bg=' + encodeURIComponent(known)), {signal:AbortSignal.timeout(READ_TIMEOUT)});
  if (!state.backgrounds && previous) {
    state.backgrounds = previous.backgrounds;
    state.backgroundFolders = previous.backgroundFolders;
  }
  return state;
}

export async function addBackground(file) {
  let response,result;
  try {
    response = await fetch('/api/backgrounds/add?file=' + encodeURIComponent(file.name), {
      method:'POST', headers:{'Content-Type':file.type}, body:file
    });
    result = await response.json();
  } catch {
    throw Error('사진을 등록하지 못했어요. 연결을 확인하고 다시 시도해 주세요.');
  }
  if (!response.ok) throw Error(/[가-힣]/.test(result?.error) ? result.error : '사진을 등록하지 못했어요. 다시 시도해 주세요.');
  return result;
}

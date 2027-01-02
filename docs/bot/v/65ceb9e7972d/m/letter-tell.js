// 추억앨범 편지함 [채팅에 알리기](12/23 모바일 팀장): 봇은 방송 화면 제목 옆 단추(munchkin/letters/notice.js)로 알리는데,
//  휴대폰 길은 그 방송 화면을 쓰지 않아요. 그래서 봇 편지함 화면(.albumPage) 머리줄에 같은 일을 하는 단추를 하나 둬요.
//  같은 차례: 연결된 앨범 주소 → 편지함 열기(live · list · 꺼져 있으면 켜기 · box 확인) → 인사 글과 주소를 두 채팅으로.
//  방송 중일 때만 눌려요. 보낸 채팅은 기억해서 다시 눌러도 이미 나간 줄은 또 보내지 않아요(같은 clientId).
//  채팅 !편지 는 화면이 켜질 때 알려 준 앨범으로 봇이 답해요(album-link.js).
import {api} from '../bbang/api.js';
import {activeAlbum} from '../bbang/ui/album-live.js';
import {punyHost} from '../album-letters-ui.js';

export const TELL_NAME = '채팅에 알리기';
export const GREETING = '추억앨범 편지함이 열렸어요!\n사진이랑 글로 소식을 전해주세요!';   // 봇 notice.js 와 같은 글

export async function letterAddress(bridge) {
  const bill = await bridge?.account?.('billing');
  if (bill?.loggedOut) throw Error('먼치킨 계정으로 로그인하면 편지함이 열려요.');
  const album = activeAlbum(bill);
  const row = album && bill.albums.find((a) => a.id === album && a.state === 'active');
  if (!row || !bridge?.letters) throw Error('추억앨범을 만들면 편지를 받을 수 있어요.');
  try {
    const u = new URL(row.host ? 'https://' + row.host : row.site);
    if (u.protocol !== 'https:' || u.username || u.password || u.port || !u.hostname.includes('.') || u.pathname !== '/' || u.search || u.hash) throw Error();
    return {album, url: 'https://' + punyHost(u.hostname) + '/?letter'};
  } catch { throw Error('편지함 주소를 확인하지 못했어요. 추억앨범 연결을 확인해 주세요.'); }
}

/** live(): 방송 중인가 · toast(글): 알림 */
export function mountLetterTell({doc = document, live, toast}) {
  let busy = false, parts = [], sentFor = null;
  const bridge = () => window.studioWindow;
  function sync() {
    const head = doc.querySelector('.albumPage > header');
    if (!head) return;
    let b = head.querySelector('[data-m-tell]');
    if (!b) {
      b = doc.createElement('button');
      b.className = 'soft'; b.dataset.mTell = ''; b.type = 'button'; b.textContent = TELL_NAME;
      b.title = '편지 쓰기 링크를 채팅으로 알려요. 방송 중에만 눌려요.';
      b.onclick = () => void tell(b);
      head.append(b);
    }
    const off = busy || !live();
    if (b.disabled !== off) b.disabled = off;
  }
  async function tell(b) {
    if (busy || !live()) return;
    busy = true; sync();
    let opened = false;
    try {
      const br = bridge();
      const {album, url} = await letterAddress(br);
      const call = async (action, data = {}) => {
        const r = await br.letters(action, {album, ...data});
        if (r?.loggedOut) throw Error('먼치킨 계정으로 로그인하면 편지함이 열려요.');
        if (!r?.ok) throw Error(r?.error || '편지함을 확인하지 못했어요.');
        return r;
      };
      await call('live');
      const info = await call('list');
      if (info.full) throw Error('편지함이 가득 찼어요. 받은 편지를 먼저 정리해 주세요.');
      if (info.settings?.on === false) await call('settings', {on: true, mode: info.settings?.mode === 'anyone' ? 'anyone' : 'member'});
      if (!(await call('box')).open) throw Error('편지함이 닫혀 있어요. 추억앨범 이용 기간을 확인해 주세요.');
      opened = true;
      const {epoch, liveId} = await api('/api/chat');
      if (!live() || !liveId) throw Error('방송 연결을 확인해 주세요.');
      if (sentFor !== liveId) { parts = []; sentFor = liveId; }
      parts = [GREETING, url].map((message) => parts.find((p) => p.message === message) || {message});
      for (const p of parts) {
        if (p.done) continue;
        if (p.epoch !== epoch) Object.assign(p, {epoch, clientId: crypto.randomUUID()});
        try { await api('/api/chat/send', {epoch, liveId, message: p.message, clientId: p.clientId}); p.done = true; }
        catch (error) { if (error.code !== 'CHAT_UNCERTAIN' && !(error instanceof TypeError)) p.epoch = null; throw error; }
      }
      toast('편지함 링크를 채팅에 알렸어요.');
    } catch (error) {
      toast((opened ? '편지함은 열렸어요. ' : '') + (error?.message || '알리지 못했어요. 잠깐 뒤 다시 눌러 주세요.'));
    } finally { busy = false; sync(); }
  }
  return {sync};
}

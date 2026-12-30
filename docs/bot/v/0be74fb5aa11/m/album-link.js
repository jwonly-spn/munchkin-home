// 이 회원의 추억앨범을 서버의 봇에게 한 번 알려요(12/23). 그래야 청취자가 채팅에 !편지 를 쳤을 때 휴대폰 봇도 편지함 주소를 답해요.
//  화면은 로그인한 회원의 앨범을 알고(letter-tell.js letterAddress), 서버의 봇은 몰라요. 앨범 이름과 주소만 보내요.
//  화면이 켜질 때 한 번이에요. 앨범이 없다고 확인되면 비워 달라고 알리고, 로그인이나 앨범을 확인하지 못했으면 아무것도 안 보내요.
import {letterAddress} from './letter-tell.js';

export const ALBUM_LINK = '/web/album';
export async function tellAlbum({bridge = window.studioWindow, web = window.MUNCHKIN_WEB} = {}) {
  if (!web?.call || !bridge?.account) return false;
  try {
    const bill = await bridge.account('billing');
    if (!Array.isArray(bill?.albums) || bill.loggedOut) return false;
    let body = {album: null};
    if (bill.albums.some((a) => a?.state === 'active')) {
      const {album, url} = await letterAddress(bridge);
      body = {album, site: new URL(url).origin};
    }
    return (await web.call(ALBUM_LINK, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)})).ok === true;
  } catch { return false; }
}

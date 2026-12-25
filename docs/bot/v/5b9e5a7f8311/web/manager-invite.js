// 매니저 함께 보기(대격변 묶음 6 · 더하기 5-③) — 먼치킨 모바일 쪽 "매니저 초대" 칸. 그리기는 PC 와 같은 ../manager-invite-ui.js, 여기는 VM 길만.
//  web-mode.js 가 매니저 명령 화면(#mgr-appoint 바로 아래 — 본문 흐름 안)에 <div data-manager-invite> 를 두고 mountPhoneInvite(그 칸).
//  하는 일: GET /web/managers(살아 있는 링크) · [초대 링크 만들기](방송 중에만 — POST create, 비밀 글은 이 답에 한 번만) · [끊기](두 번 눌러 — POST revoke).
//   서버 스위치가 꺼져 있으면(길 없음 404) "준비 중" 한 줄(오류처럼 보이지 않게). PC 먼치킨으로 방송 중이면 서버가 PC 방송에 묶어 만든다(PC 중계).
//  링크 모양: <이 화면 폴더>/together.html#i=<비밀> — # 뒤는 서버·로그로 가지 않는다. 비밀 글은 저장하지 않는다.
// 서버 길은 '/' + 'web/…' 로 나눠 적는다(만들기 도구가 /bot/ 아래로 바꾸지 않게).
import {mountManagerInvite} from '../manager-invite-ui.js';

const API = 'https://api.xn--s22bu18a0ub.com';
const PATH = '/' + 'web/managers';
const TOKEN_RE = /^[-_A-Za-z0-9]{43}$/;
export const PHONE_INVITE_TEXT = Object.freeze({
  login: '먼치킨 로그인이 필요해요.',
  net: '서버에 잠깐 닿지 않아요. 잠시 뒤 다시 해 주세요.'
});

function session() { try { const t = localStorage.getItem('mk_session'); return TOKEN_RE.test(t || '') ? t : ''; } catch { return ''; } }
// VM 부르기 → 화면 view. 길이 없으면(404 — 서버 스위치 꺼짐) 'soon'
export async function phoneCall(method, body, {fetchFn = globalThis.fetch, token = session()} = {}) {
  if (!token) return {state: 'off', text: PHONE_INVITE_TEXT.login, invites: [], max: 0};
  const headers = {'x-bj-session': token};
  if (body) headers['content-type'] = 'application/json';
  let r;
  try { r = await fetchFn(API + PATH, {method, headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store', credentials: 'omit'}); }
  catch { throw new Error(PHONE_INVITE_TEXT.net); }
  const d = await r.json().catch(() => ({}));
  if (r.status === 404 && (d.code === 'not-found' || !d.code)) return {state: 'soon', invites: [], max: 0};
  if (!r.ok) throw new Error(d.error || PHONE_INVITE_TEXT.net);
  return {state: 'ok', max: d.max || 3, invites: d.invites || [], ...(TOKEN_RE.test(d.secret || '') ? {secret: d.secret} : {})};
}
// 링크 = 이 화면과 같은 폴더의 together.html(먼치킨.com/bot/together.html)
export const phoneLink = (secret) => new URL('together.html', location.href).href.split('#')[0] + '#i=' + secret;

export function mountPhoneInvite(root) {
  return mountManagerInvite(root, {
    transport: {load: () => phoneCall('GET'), create: () => phoneCall('POST', {action: 'create'}), revoke: (id) => phoneCall('POST', {action: 'revoke', id})},
    linkOf: phoneLink
  });
}

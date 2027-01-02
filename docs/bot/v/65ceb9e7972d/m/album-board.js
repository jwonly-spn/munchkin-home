// 최초 박제판을 추억앨범에 올려요(휴대폰만). 앨범 사이트에서 DJ 계정으로 글을 올릴 때와 같은 길이라 기기를 이을 필요가 없어요.
//  같은 판을 다시 올리면 새 글을 만들지 않고 지난 글의 그림만 바꿔요. DJ가 앨범에서 고친 글 · 고정 · 후원자는 그대로 둬요.
export const MAX_BYTES = 1e6, KEEP = 'mk.board.album';
const ID = /^[a-z0-9]{6,20}$/;
const active = async (bill) => (await import('../bbang/ui/album-live.js')).activeAlbum(bill);
const say = (r, fallback) => Error(r?.error || fallback);

/** 긴 쪽을 줄이며 1MB 안에 들 때까지 JPEG 로 담아요. make(canvas, 긴 쪽, 품질) → {blob, w, h} */
export async function fit(canvas, {side, quality, max = MAX_BYTES, make = shrink} = {}) {
  for (let s = side, q = quality; ; s = Math.round(s * .85), q = Math.max(.72, q - .04)) {
    const out = await make(canvas, s, q);
    if (out.blob.size <= max) return out;
    if (s < 700) throw Error('그림이 너무 커서 올리지 못했어요.');
  }
}
async function shrink(from, side, quality) {
  const k = Math.min(1, side / Math.max(from.width, from.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(from.width * k)); c.height = Math.max(1, Math.round(from.height * k));
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(from, 0, 0, c.width, c.height);
  const blob = await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(Error('그림을 만들지 못했어요.'))), 'image/jpeg', quality));
  return {blob, w: c.width, h: c.height};
}

export function makeAlbumBoard({bridge = () => window.studioWindow, store = globalThis.localStorage, pack = fit, pick = active} = {}) {
  let busy = false;
  const memo = () => { try { return JSON.parse(store.getItem(KEEP) || '{}') || {}; } catch { return {}; } };
  const keep = (key, id) => { try { store.setItem(KEEP, JSON.stringify({...memo(), [key]: id})); } catch { /* 다음에는 새 글로 올라가요 */ } };
  return async function put({canvas, board}) {
    if (busy) throw Error('지금 올리고 있어요. 잠깐만 기다려 주세요.');
    busy = true;
    try {
      const br = bridge(), api = br?.albumBoard, bill = await br?.account?.('billing');
      if (!api || bill?.loggedOut) throw Error('먼치킨 계정으로 로그인하면 추억앨범에 올릴 수 있어요.');
      if (!Array.isArray(bill?.albums)) throw Error('추억앨범을 확인하지 못했어요. 잠깐 뒤 다시 눌러 주세요.');
      const album = await pick(bill);
      if (!album) throw Error('추억앨범을 만들면 올릴 수 있어요.');
      const key = album + ':' + board.id, had = memo()[key];
      let old = null;
      if (ID.test(had || '')) {
        const feed = await api.feed(album);
        // 지난 글을 확인하지 못했는데 고치면 DJ가 앨범에서 쓴 글을 지울 수 있어요.
        if (!Array.isArray(feed?.snap?.posts)) throw say(feed, '추억앨범을 확인하지 못했어요. 잠깐 뒤 다시 눌러 주세요.');
        old = feed.snap.posts.find((p) => p.id === had) || null;
      }
      const full = await pack(canvas, {side: 2560, quality: .9}), thumb = await pack(canvas, {side: 720, quality: .82});
      const up = await api.owner(album, 'upload', {...(old ? {post: old.id} : {}), count: 1}), file = up?.files?.[0];
      if (!up?.ok || !file) throw say(up, '추억앨범에 올리지 못했어요. 잠깐 뒤 다시 눌러 주세요.');
      if (!await api.put(file.full, full.blob) || !await api.put(file.thumb, thumb.blob)) throw Error('사진을 올리지 못했어요. 인터넷 연결을 확인해 주세요.');
      const title = String(board.title || '').trim().slice(0, 20), photo = {f: file.full.path, w: full.w, h: full.h};
      const body = old
        ? {id: old.id, kind: old.kind, caption: old.caption || '', donor: old.donor || '', theme: old.theme || '', ends: old.kind === 'first' ? board.ends || old.ends || '' : '', letter: old.letter || null, pinned: old.pinned === true,
          photos: [photo, ...(old.photos || []).slice(1).map(({f, w, h}) => ({f, w, h}))]}
        : {id: up.post, kind: 'first', caption: title ? `🏆 ${title} 최초 박제판` : '🏆 최초 박제판', donor: '', theme: '', ends: board.ends || '', letter: null, pinned: false, photos: [photo]};
      const done = await api.owner(album, old ? 'edit' : 'post', body);
      if (!done?.ok) throw say(done, '추억앨범에 올리지 못했어요. 잠깐 뒤 다시 눌러 주세요.');
      keep(key, body.id);
      return old ? '추억앨범의 박제판을 새 그림으로 바꿨어요.' : '추억앨범에 올렸어요.';
    } finally { busy = false; }
  };
}
if (globalThis.document) globalThis.__munchkinBoardAlbum = makeAlbumBoard();

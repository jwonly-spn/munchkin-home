// 설정 › 휴대폰 리모컨(2026-11-14 사용자 "PC를 켜 두고 휴대폰으로 방송할 때, 같은 와이파이에서 휴대폰으로 게임 시작·룰렛 등을 눌러요").
// 본체(desktop/phone-remote.cjs)가 이 PC 의 같은 와이파이 주소로 작은 리모컨 페이지를 연다. 이 화면은 켜고 끄기 · QR 코드 · 주소 복사 · 모든 휴대폰 연결 끊기(열쇠 새로 만들기).
// QR 은 본체가 만든 칸 표(0·1 줄)로 그린다(바깥 서비스 없음). 12/18부터 QR 은 짝 맺기 한 번용 — 연결된 휴대폰 목록과 [끊기](무무). 봇 프로그램 개인용·배포용에만 있다(manager.js BOT_ONLY_PAGES).
export const PHONE_REMOTE_TITLE = '휴대폰 리모컨';
// 두 앱이 같이 쓰는 화면이라 앱 이름을 박지 않는다(12/18 묶음 리모컨): 무무 창이면 '무무', 아니면 '먼치킨 봇'(같은 program 확인을 이 파일 아래 host 에서도 쓴다).
export const phoneRemoteAppName = () => (globalThis.window?.junApp?.program === 'studio' ? '무무' : '먼치킨 봇');
// 받침 있으면 a(을·이), 없으면 b(를·가)
const josa = (word, a, b) => { const c = String(word).charCodeAt(String(word).length - 1) - 0xac00; return c >= 0 && c <= 11171 && c % 28 ? a : b; };
export const phoneRemoteDesc = (name = phoneRemoteAppName()) => `PC에 ${name}${josa(name, '을', '를')} 켜 둔 채 휴대폰으로 방송할 때, 같은 와이파이의 휴대폰에서 게임 시작·다음 곡 같은 단추를 눌러요.`;
const LOCKED_TEXT = 'PLUS 이용권이 있으면 쓸 수 있어요. 설정 → 이용권에서 볼 수 있어요.';
const ROTATE_ARM_MS = 5000;
// 짝 맺기를 놓치지 않게 QR 이 보이는 동안은 1초마다 본체 상태를 다시 본다(짝을 맺으면 QR 이 바로 바뀐다 — 옛 QR 을 5초 동안 보여 주지 않게)
const QUICK_MS = 1000, SLOW_MS = 5000;

// QR 칸 표({size, rows:['0101…']}) → SVG(둘레 4칸 흰 여백). 칸 표가 0·1 이 아니면 그리지 않는다.
export function qrSvg(qr) {
  if (!qr || !Number.isInteger(qr.size) || !Array.isArray(qr.rows) || qr.rows.length !== qr.size || !qr.rows.every((r) => typeof r === 'string' && r.length === qr.size && /^[01]+$/.test(r))) return '';
  const n = qr.size + 8; let d = '';
  qr.rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      if (row[x] !== '1') { x++; continue; }
      let w = 1; while (row[x + w] === '1') w++;
      d += `M${x + 4} ${y + 4}h${w}v1h-${w}z`; x += w;
    }
  });
  return `<svg class="pr-qr" viewBox="0 0 ${n} ${n}" width="240" height="240" role="img" aria-label="휴대폰 리모컨 주소 QR 코드" shape-rendering="crispEdges" style="display:block;width:240px;height:240px;max-width:100%;background:#fff;border-radius:12px"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

export async function renderPhoneRemote({root, escape, head, toast, isCurrent}) {
  const host = window.junApp?.program==='studio' ? window.top.studioWindow : window.studioWindow;
  const bridge = (action) => host?.phoneRemote ? host.phoneRemote(action) : Promise.resolve({available: false});
  let timer = null, pick = 0, rotateArmed = 0, last = '', working = false, every = SLOW_MS;
  const name = phoneRemoteAppName(), desc0 = phoneRemoteDesc(name);
  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); toast('주소를 복사했어요. 이 주소를 처음 연 휴대폰 한 대만 연결돼요.'); }
    catch { toast('복사하지 못했어요. QR 코드를 휴대폰 카메라로 찍어 주세요.'); }
  };
  const paint = async (force = false) => {
    clearTimeout(timer);
    if (!isCurrent()) return;
    let s;
    try { s = await bridge('status'); }
    catch { root.innerHTML = head(PHONE_REMOTE_TITLE, desc0) + `<section class="panel error">휴대폰 리모컨 상태를 불러오지 못했어요. 이 화면을 닫았다가 다시 열어 주세요.</section>`; return; }
    if (!isCurrent()) return;
    const key = JSON.stringify([s, pick, rotateArmed > Date.now()]);
    if (!force && key === last) { timer = setTimeout(paint, every); return; }
    last = key;
    const urls = Array.isArray(s.urls) ? s.urls : [];
    if (pick >= urls.length) pick = 0;
    const u = urls[pick] || null;
    const title = s.locked ? 'PLUS 이용권이 필요해요' : s.available === false ? '쓸 수 없어요' : !s.enabled ? '꺼져 있어요' : s.running ? '켜져 있어요' : s.error ? '열지 못했어요' : '켜는 중이에요';
    const desc = s.locked ? LOCKED_TEXT : s.available === false ? `PC의 ${name}에서만 쓸 수 있어요.`
      : !s.enabled ? '켜면 이 PC의 같은 와이파이 주소로 리모컨 페이지가 열리고, 아래에 휴대폰으로 찍을 QR 코드가 나와요.'
      : s.running ? (u ? '휴대폰 카메라로 아래 QR 코드를 찍으면 휴대폰 브라우저에서 리모컨이 열려요.' : (s.note || '이 PC의 네트워크 주소를 찾지 못했어요.'))
      : (s.error || '잠시만 기다려 주세요.');
    const armed = rotateArmed > Date.now();
    const addressRows = urls.length > 1 ? `<p class="muted" style="margin:10px 0 4px">다른 주소(휴대폰에서 안 열리면 바꿔 보세요)</p><div class="toolbar" style="flex-wrap:wrap">${urls.map((x, i) => `<button type="button" data-pr-pick="${i}" class="${i === pick ? 'primary' : ''}">${escape(x.address)}${x.name ? ' · ' + escape(x.name) : ''}</button>`).join('')}</div>` : '';
    // 짝 맺은 휴대폰(12/18 짝 맺기): 이름·처음 연결한 때·마지막으로 쓴 때 · [끊기](본체가 지원할 때만 — canForget)
    const when = (ms) => { if (!Number.isFinite(ms)) return '-'; const d = new Date(ms); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
    const paired = Array.isArray(s.paired) ? s.paired : [];
    // 꺼져 있거나 이용권이 끝나도 연결된 휴대폰이 있으면 목록과 [끊기]를 보여 준다(잃어버린 휴대폰을 켜지 않고 끊게)
    const pairedRows = s.enabled || paired.length ? `<section class="panel"><h2>연결된 휴대폰 ${paired.length}대</h2>${paired.length
      ? `<ul style="list-style:none;padding:0;margin:8px 0 0">${paired.map((d) => `<li style="display:flex;align-items:center;gap:12px;padding:8px 0;border-top:1px solid var(--line, rgba(0,0,0,.08))"><div style="flex:1;min-width:0"><b>${escape(d.name)}</b>${d.now ? ' <span class="pill" style="display:inline-block;margin-left:6px;font-size:12px;font-weight:600;padding:2px 8px;border-radius:999px;background:var(--soft, rgba(109,74,255,.1));white-space:nowrap">지금 쓰는 휴대폰</span>' : ''}<div class="muted">처음 연결 ${escape(when(d.at))} · 마지막 사용 ${escape(when(d.last))}</div></div>${s.canForget ? `<button type="button" data-pr-forget="${escape(d.id)}">끊기</button>` : ''}</li>`).join('')}</ul>`
      : '<p class="muted">아직 연결한 휴대폰이 없어요. QR 코드를 찍으면 그 휴대폰이 여기에 나와요.</p>'}</section>` : '';
    const connected = s.running ? `<div class="stats" style="margin-top:12px"><div class="stat"><span>지금 쓰는 휴대폰</span><strong style="font-size:15px">${paired.length ? paired.filter((d) => d.now).length : Number(s.devices) || 0}대</strong></div></div>` : '';
    every = s.running && u ? QUICK_MS : SLOW_MS;
    root.innerHTML = head(PHONE_REMOTE_TITLE, desc0) + `
      <section class="panel"><div class="panel-head"><div><h2>${escape(title)}</h2><p class="muted">${escape(desc)}</p></div>
        <button id="pr-toggle" type="button" class="${s.enabled || s.locked ? '' : 'primary'}"${s.available === false ? ' disabled' : ''}>${s.enabled ? '끄기' : '켜기'}</button></div>
        ${u ? `<div style="display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start;margin-top:12px">
          <div>${qrSvg(u.qr) || '<p class="muted">QR 코드를 만들지 못했어요. 주소를 복사해 휴대폰으로 열어 주세요.</p>'}</div>
          <div style="flex:1;min-width:240px">
            <ol class="muted" style="line-height:1.9;padding-left:20px;margin:0">
              <li>휴대폰을 이 PC와 <b>같은 와이파이</b>에 연결해요. (데이터·LTE 말고)</li>
              <li>휴대폰 <b>카메라</b>로 왼쪽 QR 코드를 찍어요. 찍은 휴대폰만 쓸 수 있게 연결되고, QR 코드는 바로 새것으로 바뀌어요.</li>
              <li>열린 페이지를 <b>홈 화면에 추가</b>해 두면 다음 방송에도 바로 열려요.</li></ol>
            <p style="margin:12px 0 4px"><code id="pr-url" style="word-break:break-all;user-select:all">${escape(u.url)}</code></p>
            <div class="toolbar"><button id="pr-copy" type="button">주소 복사</button><button id="pr-rotate" type="button"${armed ? ' class="danger"' : ''}>${armed ? '한 번 더 누르면 모든 휴대폰이 끊겨요' : '모든 휴대폰 연결 끊기'}</button></div>
            ${addressRows}${connected}
          </div></div>` : connected}
      </section>
      ${pairedRows}
      <section class="panel"><h2>알아 두세요</h2><ul class="muted" style="line-height:1.9;padding-left:20px;margin:6px 0 0">
        <li>리모컨에서는 방송판 칸의 단추(게임 시작·끝, 럭키 드로우, 냥스피 시세판, 뽑기판, 다음 곡 등)와 빠른 단추, 봇 이름으로 채팅 한 줄, 봇 다시 연결만 할 수 있어요.</li>
        <li>청취자 목록·채팅·기록은 리모컨에 보이지 않아요.</li>
        <li>우리 서버를 거치지 않아요. 이 PC와 휴대폰이 집 안 네트워크(공유기)로만 이야기해요.</li>
        <li>처음 켤 때 Windows 방화벽 창이 뜨면 <b>개인 네트워크</b>에 체크하고 <b>허용</b>을 눌러 주세요. 휴대폰에서 안 열리면 같은 와이파이인지, 게스트 와이파이(기기끼리 막힌 와이파이)가 아닌지 봐 주세요.</li>
        <li>QR 코드는 휴대폰 한 대를 연결할 때 한 번만 쓰여요. 다른 휴대폰도 쓰려면 바뀐 QR 코드를 그 휴대폰으로 다시 찍어요.</li><li>모르는 휴대폰이 목록에 있으면 [끊기]를 눌러요. [모든 휴대폰 연결 끊기]를 누르면 연결된 휴대폰이 모두 끊겨요.</li>
        <li>PC에서 ${escape(name)}${josa(name, '이', '가')} 켜져 있을 때만 돼요. [끄기]를 누르면 리모컨 페이지도 바로 닫혀요.</li></ul></section>`;
    const toggle = root.querySelector('#pr-toggle');
    toggle.onclick = async () => {
      if (working) return; working = true; toggle.disabled = true;
      // 이용권이 끝났으면 본체가 {locked:true}(봇) 또는 이용권 오류(무무)를 돌려준다 — "켰어요" 대신 이용권 안내
      try { const r = await bridge(s.enabled ? 'off' : 'on'); toast(r?.locked ? LOCKED_TEXT : s.enabled ? '휴대폰 리모컨을 껐어요.' : '휴대폰 리모컨을 켰어요. QR 코드를 휴대폰 카메라로 찍어 주세요.'); }
      catch (err) { toast(/이용권/.test(String(err?.message)) ? LOCKED_TEXT : '저장하지 못했어요. 한 번 더 해 주세요.'); }
      working = false; await paint(true);
    };
    root.querySelector('#pr-copy')?.addEventListener('click', () => { if (u) void copy(u.url); });
    const rotate = root.querySelector('#pr-rotate');
    if (rotate) rotate.onclick = async () => {
      if (rotateArmed <= Date.now()) { rotateArmed = Date.now() + ROTATE_ARM_MS; await paint(true); setTimeout(() => { if (rotateArmed && rotateArmed <= Date.now()) { rotateArmed = 0; void paint(true); } }, ROTATE_ARM_MS + 100); return; }
      rotateArmed = 0;
      try { const r = await bridge('rotate'); toast(r?.locked ? LOCKED_TEXT : '모든 휴대폰 연결을 끊었어요. 다시 쓰려면 휴대폰으로 새 QR 코드를 찍어 주세요.'); }
      catch (err) { toast(/이용권/.test(String(err?.message)) ? LOCKED_TEXT : '연결을 끊지 못했어요. [모든 휴대폰 연결 끊기]를 한 번 더 눌러 주세요.'); }
      await paint(true);
    };
    root.querySelectorAll('[data-pr-forget]').forEach((b) => { b.onclick = async () => {
      if (working) return; working = true; b.disabled = true;
      try { await bridge('forget:' + b.dataset.prForget); toast('그 휴대폰 연결을 끊었어요.'); } catch { toast('끊지 못했어요. [끊기]를 한 번 더 눌러 주세요.'); }
      working = false; await paint(true);
    }; });
    root.querySelectorAll('[data-pr-pick]').forEach((b) => { b.onclick = () => { pick = Number(b.dataset.prPick) || 0; void paint(true); }; });
    timer = setTimeout(paint, every);
  };
  await paint(true);
  return () => clearTimeout(timer);
}

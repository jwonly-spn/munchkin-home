// 설정 › 휴대폰 리모컨(2026-11-14 사용자 "PC를 켜 두고 휴대폰으로 방송할 때, 같은 와이파이에서 휴대폰으로 게임 시작·룰렛 등을 눌러요").
// 본체(desktop/phone-remote.cjs)가 이 PC 의 같은 와이파이 주소로 작은 리모컨 페이지를 연다. 이 화면은 켜고 끄기 · QR 코드 · 주소 복사 · 열쇠 새로 만들기.
// QR 은 본체가 만든 칸 표(0·1 줄)로 그린다(바깥 서비스 없음). 봇 프로그램 개인용·배포용에만 있다(manager.js BOT_ONLY_PAGES).
export const PHONE_REMOTE_TITLE = '휴대폰 리모컨';
export const PHONE_REMOTE_DESC = 'PC에 먼치킨을 켜 둔 채 휴대폰으로 방송할 때, 같은 와이파이의 휴대폰에서 게임 시작·다음 곡 같은 단추를 눌러요.';
const ROTATE_ARM_MS = 5000;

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
  const bridge = (action) => window.studioWindow?.phoneRemote ? window.studioWindow.phoneRemote(action) : Promise.resolve({available: false});
  let timer = null, pick = 0, rotateArmed = 0, last = '', working = false;
  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); toast('주소를 복사했어요. 휴대폰으로 보낼 때는 나에게만 보내 주세요.'); }
    catch { toast('복사하지 못했어요. QR 코드를 휴대폰 카메라로 찍어 주세요.'); }
  };
  const paint = async (force = false) => {
    clearTimeout(timer);
    if (!isCurrent()) return;
    let s;
    try { s = await bridge('status'); }
    catch (e) { root.innerHTML = head(PHONE_REMOTE_TITLE, PHONE_REMOTE_DESC) + `<section class="panel error">${escape(e.message)}</section>`; return; }
    if (!isCurrent()) return;
    const key = JSON.stringify([s, pick, rotateArmed > Date.now()]);
    if (!force && key === last) { timer = setTimeout(paint, 5000); return; }
    last = key;
    const urls = Array.isArray(s.urls) ? s.urls : [];
    if (pick >= urls.length) pick = 0;
    const u = urls[pick] || null;
    const title = s.available === false ? '쓸 수 없어요' : !s.enabled ? '꺼져 있어요' : s.running ? '켜져 있어요' : s.error ? '열지 못했어요' : '켜는 중이에요';
    const desc = s.available === false ? '먼치킨 프로그램에서만 쓸 수 있어요.'
      : !s.enabled ? '켜면 이 PC의 같은 와이파이 주소로 리모컨 페이지가 열리고, 아래에 휴대폰으로 찍을 QR 코드가 나와요.'
      : s.running ? (u ? '휴대폰 카메라로 아래 QR 코드를 찍으면 휴대폰 브라우저에서 리모컨이 열려요.' : (s.note || '이 PC의 네트워크 주소를 찾지 못했어요.'))
      : (s.error || '잠시만 기다려 주세요.');
    const armed = rotateArmed > Date.now();
    const addressRows = urls.length > 1 ? `<p class="muted" style="margin:10px 0 4px">다른 주소(휴대폰에서 안 열리면 바꿔 보세요)</p><div class="toolbar" style="flex-wrap:wrap">${urls.map((x, i) => `<button type="button" data-pr-pick="${i}" class="${i === pick ? 'primary' : ''}">${escape(x.address)}${x.name ? ' · ' + escape(x.name) : ''}</button>`).join('')}</div>` : '';
    const connected = s.running ? `<div class="stats" style="margin-top:12px"><div class="stat"><span>최근 2분 안에 연 기기</span><strong style="font-size:15px">${Number(s.devices) || 0}대</strong></div><div class="stat"><span>자리(포트)</span><strong style="font-size:15px">${escape(s.port)}</strong></div></div>` : '';
    root.innerHTML = head(PHONE_REMOTE_TITLE, PHONE_REMOTE_DESC) + `
      <section class="panel"><div class="panel-head"><div><h2>${escape(title)}</h2><p class="muted">${escape(desc)}</p></div>
        <button id="pr-toggle" type="button" class="${s.enabled ? '' : 'primary'}"${s.available === false ? ' disabled' : ''}>${s.enabled ? '끄기' : '켜기'}</button></div>
        ${u ? `<div style="display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start;margin-top:12px">
          <div>${qrSvg(u.qr) || '<p class="muted">QR 코드를 만들지 못했어요. 주소를 복사해 휴대폰으로 열어 주세요.</p>'}</div>
          <div style="flex:1;min-width:240px">
            <ol class="muted" style="line-height:1.9;padding-left:20px;margin:0">
              <li>휴대폰을 이 PC와 <b>같은 와이파이</b>에 연결해요. (데이터·LTE 말고)</li>
              <li>휴대폰 <b>카메라</b>로 왼쪽 QR 코드를 찍어요.</li>
              <li>열린 페이지를 <b>홈 화면에 추가</b>해 두면 다음 방송에도 바로 열려요.</li></ol>
            <p style="margin:12px 0 4px"><code id="pr-url" style="word-break:break-all;user-select:all">${escape(u.url)}</code></p>
            <div class="toolbar"><button id="pr-copy" type="button">주소 복사</button><button id="pr-rotate" type="button"${armed ? ' class="danger"' : ''}>${armed ? '한 번 더 누르면 새 열쇠로 바꿔요' : '열쇠 새로 만들기'}</button></div>
            ${addressRows}${connected}
          </div></div>` : connected}
      </section>
      <section class="panel"><h2>알아 두세요</h2><ul class="muted" style="line-height:1.9;padding-left:20px;margin:6px 0 0">
        <li>리모컨에서는 방송판 칸의 단추(게임 시작·끝, 럭키 드로우, 냥스피 시세판, 뽑기판, 다음 곡 등)와 빠른 단추, 봇 이름으로 채팅 한 줄, 봇 다시 연결만 할 수 있어요.</li>
        <li>청취자 목록·채팅·기록은 리모컨에 보이지 않아요.</li>
        <li>우리 서버를 거치지 않아요. 이 PC와 휴대폰이 집 안 네트워크(공유기)로만 이야기해요.</li>
        <li>처음 켤 때 Windows 방화벽 창이 뜨면 <b>개인 네트워크</b>에 체크하고 <b>허용</b>을 눌러 주세요. 휴대폰에서 안 열리면 같은 와이파이인지, 게스트 와이파이(기기끼리 막힌 와이파이)가 아닌지 봐 주세요.</li>
        <li>QR 코드와 주소는 열쇠예요. 다른 사람에게 보내지 마세요. 새어 나간 것 같으면 [열쇠 새로 만들기]를 눌러요(열려 있던 리모컨은 모두 끊겨요).</li>
        <li>먼치킨 BOT이 켜져 있을 때만 돼요. 끄기를 누르면 리모컨 페이지도 바로 닫혀요.</li></ul></section>`;
    const toggle = root.querySelector('#pr-toggle');
    toggle.onclick = async () => {
      if (working) return; working = true; toggle.disabled = true;
      try { await bridge(s.enabled ? 'off' : 'on'); toast(s.enabled ? '휴대폰 리모컨을 껐어요.' : '휴대폰 리모컨을 켰어요. QR 코드를 휴대폰 카메라로 찍어 주세요.'); }
      catch (err) { toast(err.message); }
      working = false; await paint(true);
    };
    root.querySelector('#pr-copy')?.addEventListener('click', () => { if (u) void copy(u.url); });
    const rotate = root.querySelector('#pr-rotate');
    if (rotate) rotate.onclick = async () => {
      if (rotateArmed <= Date.now()) { rotateArmed = Date.now() + ROTATE_ARM_MS; await paint(true); setTimeout(() => { if (rotateArmed && rotateArmed <= Date.now()) { rotateArmed = 0; void paint(true); } }, ROTATE_ARM_MS + 100); return; }
      rotateArmed = 0;
      try { await bridge('rotate'); toast('새 열쇠로 바꿨어요. 휴대폰에서 새 QR 코드를 다시 찍어 주세요.'); } catch (err) { toast(err.message); }
      await paint(true);
    };
    root.querySelectorAll('[data-pr-pick]').forEach((b) => { b.onclick = () => { pick = Number(b.dataset.prPick) || 0; void paint(true); }; });
    timer = setTimeout(paint, 5000);
  };
  await paint(true);
  return () => clearTimeout(timer);
}

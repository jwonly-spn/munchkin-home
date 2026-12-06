export function quotaCopy(q) {
  const r = q.current, n = v => Number(v).toLocaleString('ko-KR');
  return {
    title: `오늘 호출 한도를 ${Math.floor(r.percent)}% 사용했어요`,
    usage: `${r.label} 응답 기준 · ${n(r.used)} / ${n(r.limit)}회 사용 · ${n(r.remaining)}회 남음`,
    explanation: '방송 정보·청취자 목록·팬 랭킹·후원 내역을 조회하거나 봇이 채팅을 보내면 스푼 호출 횟수를 사용해요. 채팅·입장·좋아요·후원 알림을 실시간으로 받는 것은 호출 횟수를 쓰지 않아요.',
    risk: '오늘 호출이 더 쌓여 스푼 한도에 도달하면 해당 조회나 봇 채팅 보내기가 제한될 수 있어요. 한도는 한국 시간 자정에 다시 시작해요.',
    action: '호출 줄이기를 선택하면 퇴장 인사를 잠시 쉬고, 청취자 목록은 최소 15초 간격으로 확인해요. 입장 인사를 모아서 보내고 자동 안내·인사는 시간당 최대 120개로 줄여요. 목록으로 확인하는 입장과 청취자 현황은 늦게 반영될 수 있어요.',
    note: '명령어 답장·후원 감사는 계속 보내요. 그대로 사용을 선택하면 이 절약 조치를 적용하지 않아요. 다만 스푼 자체 제한은 해제할 수 없어요. 선택은 오늘만 유지되며 아래 안내에서 바꿀 수 있어요.',
    source: '스푼이 응답으로 알려 준 한도예요. 개발자 센터의 DJ별 합계와는 범위가 다를 수 있어요.'
  };
}

export function mountQuotaChoice({host, save, refresh, toast = () => {}}) {
  let current = null, dialog = null, shown = null, stopped = false;
  const strip = document.createElement('div'); strip.className = 'bot-alert-strip'; strip.dataset.tone = 'warn'; strip.hidden = true;
  const label = document.createElement('span'), button = document.createElement('button'); button.type = 'button'; button.textContent = '호출량과 선택 보기';
  strip.append(label, button); host.append(strip);
  function close() { const el = dialog; dialog = null; if (el) { el.close(); el.remove(); } }
  function open() {
    if (!current?.warning || dialog || stopped) return;
    const q = current, copy = quotaCopy(q), previous = document.activeElement;
    dialog = document.createElement('dialog'); const el = dialog; el.className = 'studio-dialog quota-choice-dialog'; el.setAttribute('aria-label', copy.title);
    const title = document.createElement('h2'); title.textContent = copy.title; el.append(title);
    for (const key of ['usage','explanation','risk','action','note','source']) { const p = document.createElement('p'); p.textContent = copy[key]; if (key === 'source') p.className = 'quota-source'; el.append(p); }
    const error = document.createElement('p'); error.setAttribute('role','alert'); el.append(error);
    const actions = document.createElement('div'); actions.className = 'quota-choice-actions';
    const choices = [['reduce','호출 줄이기'],['continue','그대로 사용']];
    for (const [choice, text] of choices) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = text; if (choice === 'reduce') b.className = 'primary';
      b.onclick = async () => {
        actions.querySelectorAll('button').forEach(x => x.disabled = true);
        try { await save({key:q.key, choice}); close(); toast(choice === 'reduce' ? '오늘은 호출을 줄여서 사용할게요.' : '오늘은 기존 방식으로 계속 사용할게요.'); await refresh(); }
        catch (e) { error.textContent = e.message || '저장하지 못했어요. 다시 선택해 주세요.'; actions.querySelectorAll('button').forEach(x => x.disabled = false); }
      }; actions.append(b);
    }
    el.append(actions); document.body.append(el);
    el.addEventListener('close', () => { if (dialog === el) dialog = null; el.remove(); if (previous?.isConnected) previous.focus(); }, {once:true});
    el.showModal(); actions.querySelector('button').focus();
  }
  button.onclick = open;
  return {
    update(q) {
      if (stopped) return;
      if (!q?.warning || current?.key !== q.key || current?.choice !== q.choice) close();
      current = q; strip.hidden = !q?.warning;
      if (!q?.warning) return;
      label.textContent = q.choice === 'reduce' ? '호출 줄이기 적용 중 · 퇴장 인사는 쉬고 있어요.' : q.choice === 'continue' ? '오늘 호출 한도 80% 이상 사용 · 기존 방식으로 사용 중이에요.' : '오늘 호출 한도 80% 이상 사용 · 호출을 줄일지 선택해 주세요.';
      if (!q.choice && shown !== q.key && !document.querySelector('dialog[open]')) { shown = q.key; open(); }
    },
    stop() { stopped = true; close(); strip.remove(); }
  };
}

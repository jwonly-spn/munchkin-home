// 자동으로 만든 파일이에요 — 손으로 고치지 않아요. 원본은 app/desktop/voice-change.js, 만드는 도구는 tools/sync-voice-echo.mjs(대격변 묶음 7).
// 송출 화면의 목소리 [미리 듣기]가 녹음한 5초를 이 함수로 바꿔 이어폰으로 들려줘요(저장하지 않아요).
// <voice-change>
  function voiceChangeKit() {
    // ── 목소리 표(이 한 곳만 고치면 일반·라콜·미리 듣기에 함께 바뀐다) ──
    //  semi: 음 높이(반음 — +높게 / −낮게, 0 이면 음 높이 부품을 만들지 않는다) · grainMs: 음 높이 알갱이 길이
    //  band: [저음 깎기 Hz, 고음 깎기 Hz] · steep: 깎기를 두 번(전화기·무전기처럼 좁은 소리) · low/high: 낮은 소리(250Hz 아래)·높은 소리(3kHz 위) 키우기 dB
    //  drive: 거칠게(찌그러뜨림 세기, 0 없음) · ring: 금속 떨림(이 Hz 로 소리를 곱함)·ringMix · crush: 소리 깎기(크기 단계 수 — 적을수록 거칠다)
    //  comb: 금속 울림(짧은 되먹임 지연 ms·되먹임) · cave: 동굴 울림(지연 ms 둘·되먹임·젖은 비율·고음 깎기)
    //  gain: 끝 음량 — 바꾼 목소리가 원래 목소리와 비슷한 크기(RMS)로 나가게 잰 값(시험 voice-change-dsp 가 다시 잰다)
    const PRESETS = {
      // 로봇(12/12 지원 님 "잡음이 너무 심하네 너무 불쾌하게"): 소리 깎기(crush) 빼고 떨림을 약하게 · 살짝 높여 귀여운 기계음 · 거친 고음 깎기
      robot: {semi: 2, grainMs: 40, ring: 40, ringMix: 0.2, comb: {ms: 4, fb: 0.5}, high: -2, band: [180, 5500], gain: 1.14},
      criminal: {semi: -7, grainMs: 80, drive: 3, low: 3, band: [90, 3600], gain: 0.34},
      male: {semi: -5, grainMs: 60, low: 3, high: -3, band: [60, 9000], gain: 1.0},
      // 여자(12/12 지원 님 "더 높여야 될 거 같고"): +5 → +7(헬륨 +10 과는 3반음 떨어짐)
      female: {semi: 7, grainMs: 40, low: -5, high: 1, band: [170, 11000], gain: 1.19},
      helium: {semi: 10, grainMs: 40, band: [200, 12000], gain: 1.07},
      phone: {semi: 0, band: [400, 3200], steep: true, drive: 2, gain: 0.46},
      radio: {semi: 0, band: [600, 2600], steep: true, drive: 8, gain: 0.23},
      cave: {semi: 0, cave: {ms: [137, 229], fb: 0.45, wet: 0.55, low: 2200}, gain: 0.74},
      monster: {semi: -10, grainMs: 90, drive: 4, low: 6, high: -6, band: [40, 8000], gain: 0.22}
    };
    const LEVELS = ['off'].concat(Object.keys(PRESETS));
    // 켜고 끄거나 바꿀 때 이 시간에 걸쳐 옮긴다(뚝 끊으면 딸깍 소리가 난다)
    const FADE = {ms: 40};
    // 음 높이 알갱이: 지연 줄의 바닥 지연(초) — 0 이면 읽는 자리가 쓰는 자리를 앞지를 수 있어 조금 둔다
    const BASE_DELAY = 0.002;
    const glide = (ctx, param, value, ms) => {
      try { const t = ctx.currentTime; param.cancelScheduledValues(t); param.setValueAtTime(param.value, t); param.linearRampToValueAtTime(value, t + ms / 1000); }
      catch { try { param.value = value; } catch {} }
    };
    const preset = name => (name && typeof name === 'object') ? name : (typeof name === 'string' && Object.prototype.hasOwnProperty.call(PRESETS, name) ? PRESETS[name] : null);
    // 음 높이 알갱이 값: ratio(읽는 빠르기) · sweep(알갱이 하나에 지연이 바뀌는 양, 초) · latencyMs(평균 늦어짐)
    const grainOf = p => {
      const semi = Number(p.semi) || 0, T = (Number(p.grainMs) || 60) / 1000, ratio = Math.pow(2, semi / 12), sweep = Math.abs(1 - ratio) * T;
      return {semi, T, ratio, sweep, latencyMs: semi ? Math.round((BASE_DELAY + sweep / 2) * 1000) : 0};
    };
    // 이 목소리가 늦추는 시간(ms — 음 높이 알갱이의 평균 지연. 다른 부품은 늦추지 않는다)
    const latencyMs = name => { const p = preset(name); return p ? grainOf(p).latencyMs : 0; };
    // 곡선 둘: 거칠게(tanh — 세기 k) · 소리 깎기(크기를 n 단계로)
    const driveCurve = k => { const n = 2049, c = new Float32Array(n), norm = Math.tanh(k) || 1; for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(k * x) / norm; } return c; };
    const crushCurve = steps => { const n = 4097, c = new Float32Array(n), q = Math.max(2, steps) / 2; for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.round(x * q) / q; } return c; };

    // ── 노드 묶음: input 에 마른 목소리를 넣으면 output 으로 바꾼 목소리만 나온다(마른 소리는 섞지 않는다 — 동굴만 마른 소리 + 울림) ──
    //   input(모노) → [음 높이 알갱이] → [금속 떨림·소리 깎기] → [거칠게] → [색: 낮은·높은 소리] → [깎기] → [금속 울림] → [동굴] → 끝 음량 → output(처음 0 — fadeIn)
    //                                                                                                                                └→ monitor(내 목소리 듣기 갈래)
    //  opts.light: 가볍게(PC 가 바쁠 때 — 찌그러뜨림을 겹쳐 계산하지 않고 동굴 울림은 한 줄만). 목소리는 그대로 바뀐다.
    //  끄기·모르는 이름이면 null. 만들다 던지면 그때까지 만든 노드를 떼고 다시 던진다(부른 쪽이 잡아 원래 목소리로 둔다).
    function build(ctx, name, opts) {
      const p = preset(name);
      if (!p) return null;
      const light = !!(opts && opts.light), made = [], sources = [];
      const keep = n => { made.push(n); return n; };
      try {
        const input = keep(ctx.createGain()); input.channelCount = 1; input.channelCountMode = 'explicit';
        let tail = input;
        const pipe = node => { tail.connect(node); tail = node; return node; };
        const g = grainOf(p);
        if (g.semi) {
          // 알갱이 두 줄(A·B): 지연 = 바닥 + 톱니(0→sweep 또는 sweep→0) · 크기 = sin² 창. B 는 반 알갱이 어긋난다.
          const sr = ctx.sampleRate, n = Math.max(16, Math.round(g.T * sr)), down = g.ratio < 1;
          const wave = fn => { const b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = fn(i / n); return b; };
          const ramp = ph => (down ? ph : 1 - ph) * g.sweep;
          const sum = keep(ctx.createGain());
          for (const shift of [0, 0.5]) {
            const delay = keep(ctx.createDelay(Math.max(0.05, BASE_DELAY + g.sweep + 0.01))); delay.delayTime.value = BASE_DELAY;
            const amp = keep(ctx.createGain()); amp.gain.value = 0;
            const rampSrc = keep(ctx.createBufferSource()); rampSrc.buffer = wave(ph => ramp((ph + shift) % 1)); rampSrc.loop = true;
            const winSrc = keep(ctx.createBufferSource()); winSrc.buffer = wave(ph => { const s = Math.sin(Math.PI * ((ph + shift) % 1)); return s * s; }); winSrc.loop = true;
            rampSrc.connect(delay.delayTime); winSrc.connect(amp.gain);
            tail.connect(delay); delay.connect(amp); amp.connect(sum);
            sources.push(rampSrc, winSrc);
          }
          tail = sum;
        }
        if (p.ring) {
          // 금속 떨림: 소리 × (ring Hz 사인) 을 ringMix 만큼, 나머지는 그대로
          const mix = Math.min(1, Math.max(0, Number(p.ringMix) || 0)), out = keep(ctx.createGain());
          const dry = keep(ctx.createGain()); dry.gain.value = 1 - mix;
          const ring = keep(ctx.createGain()); ring.gain.value = 0;
          const depth = keep(ctx.createGain()); depth.gain.value = mix;
          const osc = keep(ctx.createOscillator()); osc.type = 'sine'; osc.frequency.value = p.ring; osc.connect(depth); depth.connect(ring.gain);
          sources.push(osc);
          tail.connect(dry); tail.connect(ring); dry.connect(out); ring.connect(out); tail = out;
        }
        if (p.crush) { const s = pipe(keep(ctx.createWaveShaper())); s.curve = crushCurve(p.crush); }
        if (p.drive) { const s = pipe(keep(ctx.createWaveShaper())); s.curve = driveCurve(p.drive); s.oversample = light ? 'none' : '2x'; }
        if (p.low) { const f = pipe(keep(ctx.createBiquadFilter())); f.type = 'lowshelf'; f.frequency.value = 250; f.gain.value = p.low; }
        if (p.high) { const f = pipe(keep(ctx.createBiquadFilter())); f.type = 'highshelf'; f.frequency.value = 3000; f.gain.value = p.high; }
        if (p.band) {
          for (let i = 0; i < (p.steep ? 2 : 1); i++) {
            const hp = pipe(keep(ctx.createBiquadFilter())); hp.type = 'highpass'; hp.frequency.value = p.band[0]; hp.Q.value = 0.707;
            const lp = pipe(keep(ctx.createBiquadFilter())); lp.type = 'lowpass'; lp.frequency.value = p.band[1]; lp.Q.value = 0.707;
          }
        }
        if (p.comb) {
          // 금속 울림: 짧은 지연을 되먹여 금속 통 안 같은 울림(되먹임 길에 지연이 있어 돈다)
          const loop = keep(ctx.createGain()), d = keep(ctx.createDelay(0.05)), fb = keep(ctx.createGain());
          d.delayTime.value = p.comb.ms / 1000; fb.gain.value = Math.min(0.9, Math.max(0, p.comb.fb));
          tail.connect(loop); loop.connect(d); d.connect(fb); fb.connect(loop); tail = loop;
        }
        if (p.cave) {
          // 동굴: 마른 목소리 + 긴 되먹임 지연 두 줄(고음을 깎으며 돈다). 가볍게면 한 줄만.
          const c = p.cave, out = keep(ctx.createGain()), wet = keep(ctx.createGain()); wet.gain.value = c.wet;
          tail.connect(out);
          for (const ms of light ? c.ms.slice(0, 1) : c.ms) {
            const d = keep(ctx.createDelay(1)), lp = keep(ctx.createBiquadFilter()), fb = keep(ctx.createGain());
            d.delayTime.value = ms / 1000; lp.type = 'lowpass'; lp.frequency.value = c.low; fb.gain.value = Math.min(0.85, Math.max(0, c.fb));
            tail.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet);
          }
          wet.connect(out); tail = out;
        }
        const post = pipe(keep(ctx.createGain())); post.gain.value = Number(p.gain) || 1;
        const output = keep(ctx.createGain()); output.gain.value = 0; post.connect(output);
        const monitor = keep(ctx.createGain()); post.connect(monitor);
        const at = ctx.currentTime;
        for (const s of sources) s.start(at);
        let gone = false;
        return {input, output, monitor, name: typeof name === 'string' ? name : 'custom', latencyMs: g.latencyMs, nodes: made,
          // fadeIn(): 바꾼 목소리를 FADE.ms 에 걸쳐 올린다(부른 쪽은 그동안 원래 목소리를 내린다)
          fadeIn() { if (!gone) glide(ctx, output.gain, 1, FADE.ms); },
          // fadeOut(): FADE.ms 에 걸쳐 0 으로 줄이고 기다릴 시간(ms)을 돌려준다 — 부른 쪽이 그 뒤에 dispose() 한다
          fadeOut() { if (!gone) { glide(ctx, output.gain, 0, FADE.ms); glide(ctx, monitor.gain, 0, FADE.ms); } return FADE.ms; },
          dispose() { if (gone) return; gone = true; for (const s of sources) { try { s.stop(); } catch {} } for (const node of made) { try { node.disconnect(); } catch {} } }};
      } catch (e) {
        for (const s of sources) { try { s.stop(); } catch {} }
        for (const node of made) { try { node.disconnect(); } catch {} }
        throw e;
      }
    }

    // 미리 듣기·소리 시안: 녹음한 소리(Float32Array 한 줄)를 OfflineAudioContext 로 바꿔 돌려준다(스피커로 내지 않는다).
    //  Offline 은 그 자리에서 만든다(부른 쪽 화면에 있는 것을 쓴다). 끝에 늦어짐 + 동굴 꼬리만큼 더 늘린다. → Promise<Float32Array>
    function render(Offline, samples, sampleRate, name, opts) {
      const p = preset(name), sr = Number(sampleRate) || 48000;
      const extra = p && p.cave ? 2 : 0.2, len = Math.max(1, samples.length + Math.round(extra * sr));
      const ctx = new Offline(1, len, sr), buf = ctx.createBuffer(1, samples.length || 1, sr);
      buf.getChannelData(0).set(samples.length ? samples : new Float32Array(1));
      const src = ctx.createBufferSource(); src.buffer = buf;
      if (!p) { src.connect(ctx.destination); }
      else { const v = build(ctx, name, opts); src.connect(v.input); v.output.connect(ctx.destination); v.output.gain.value = 1; }
      src.start(0);
      return ctx.startRendering().then(out => out.getChannelData(0));
    }

    return {PRESETS, LEVELS, FADE, BASE_DELAY, glide, preset, grainOf, latencyMs, driveCurve, crushCurve, build, render};
  }
// </voice-change>
export default voiceChangeKit;

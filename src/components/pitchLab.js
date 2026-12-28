import { CHAO_TONES } from '../data/curriculum.js';
import { getToneContourPoints } from '../audio.js';
import { icon } from '../icons.js';
import { triggerSpeakWithFeedback } from '../ui.js';

// Визуализация шкалы Чжао [1..5] + детектор основного тона голоса (F0 автокорреляция)
export function createPitchLab(container, { onTonePracticed, showToast = null } = {}) {
  let selectedTone = 1;
  let userPoints = []; // [{ t: 0..1, level: 1..5 }]
  let isRecording = false;
  let stream = null;
  let rafId = null;
  let recCtx = null;

  const toneSyllableMap = {
    1: { key: 'ma1', label: 'mā (мама)' },
    2: { key: 'ma2', label: 'má (конопля)' },
    3: { key: 'ma3', label: 'mǎ (лошадь)' },
    4: { key: 'ma4', label: 'mà (ругать)' },
    0: { key: 'ma5', label: 'ma (вопрос)' }
  };

  container.innerHTML = `
    <div class="stack">
      <div class="row wrap" id="pitch-tone-tabs">
        ${CHAO_TONES.map((t) => `
          <button type="button" class="chip ${t.tone === selectedTone ? 'active' : ''}" data-tone="${t.tone}">
            ${t.tone === 0 ? 'Нейтр.' : `${t.tone}-й (${t.chao})`}
          </button>
        `).join('')}
      </div>

      <div class="pitch-canvas-wrap">
        <canvas id="pitch-canvas" width="420" height="165"></canvas>
      </div>

      <div id="pitch-tone-info" class="card-soft stack-sm"></div>

      <div class="grid-2">
        <button type="button" class="btn btn-outline" id="btn-play-contour">${icon('volume', 16)} Слушать: mā</button>
        <button type="button" class="btn btn-primary" id="btn-mic-record">${icon('mic', 16)} Записать голос</button>
      </div>
      <div id="mic-feedback" class="small muted">Нажмите «Записать голос», произнесите слог «ма» и сравните свою линию с эталоном.</div>
    </div>
  `;

  const canvas = container.querySelector('#pitch-canvas');
  const ctx = canvas.getContext('2d');
  const infoBox = container.querySelector('#pitch-tone-info');
  const playBtn = container.querySelector('#btn-play-contour');
  const micBtn = container.querySelector('#btn-mic-record');
  const feedbackEl = container.querySelector('#mic-feedback');

  function renderInfo() {
    const t = CHAO_TONES.find((x) => x.tone === selectedTone) || CHAO_TONES[0];
    const ex = toneSyllableMap[selectedTone] || toneSyllableMap[1];
    playBtn.innerHTML = `${icon('volume', 16)} Голос: ${ex.label.split(' ')[0]}`;
    infoBox.innerHTML = `
      <div class="row-between">
        <strong style="color:${t.color}">${t.name} · шкала [${t.chao}]</strong>
        <span class="tag">${ex.label}</span>
      </div>
      <p class="small">${t.desc}</p>
      <p class="small muted"><strong>Подсказка:</strong> ${t.russianCue}</p>
    `;
  }

  function drawChart() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(260, Math.round(rect.width || 420));
    const cssH = 172;
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const w = cssW;
    const h = cssH;
    const padL = 32;
    const padR = 16;
    const padT = 30;
    const padB = 16;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    ctx.clearRect(0, 0, w, h);

    const levelToY = (lvl) => padT + ((5 - lvl) / 4) * plotH;

    // Сетка 5 уровней Чжао
    ctx.font = '600 11px Inter, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let lvl = 1; lvl <= 5; lvl++) {
      const y = levelToY(lvl);
      ctx.strokeStyle = lvl === 3 ? '#D6CFC2' : '#EBE6DC';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();

      ctx.fillStyle = '#6F6A62';
      ctx.fillText(String(lvl), padL - 10, y);
    }

    // Эталонная кривая тона
    const toneMeta = CHAO_TONES.find((x) => x.tone === selectedTone) || CHAO_TONES[0];
    const pts = getToneContourPoints(selectedTone);
    ctx.strokeStyle = toneMeta.color;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (pts.length === 2) {
      ctx.moveTo(padL + 10, levelToY(pts[0]));
      ctx.lineTo(w - padR - 10, levelToY(pts[1]));
    } else {
      ctx.moveTo(padL + 10, levelToY(pts[0]));
      ctx.quadraticCurveTo(padL + plotW * 0.5, levelToY(pts[1] - 0.3), w - padR - 10, levelToY(pts[2]));
    }
    ctx.stroke();

    // Подпись эталона строго выше линии уровня 5 (без наложения)
    ctx.fillStyle = toneMeta.color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '700 12px Inter, -apple-system, sans-serif';
    ctx.fillText(`Эталон [${toneMeta.chao}]`, padL + 8, 6);

    // Кривая пользователя (если есть)
    if (userPoints.length > 1) {
      ctx.strokeStyle = '#181716';
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      userPoints.forEach((pt, i) => {
        const x = padL + 10 + pt.t * (plotW - 20);
        const y = levelToY(pt.level);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Автокорреляция для оценки F0 (Гц)
  function detectPitch(buf, sampleRate) {
    let rms = 0;
    for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / buf.length);
    if (rms < 0.015) return -1;

    const minPeriod = Math.floor(sampleRate / 450);
    const maxPeriod = Math.floor(sampleRate / 75);
    let bestOffset = -1;
    let bestCorr = 0;

    for (let offset = minPeriod; offset <= maxPeriod; offset++) {
      let corr = 0;
      let normA = 0;
      let normB = 0;
      for (let i = 0; i < buf.length - offset; i++) {
        corr += buf[i] * buf[i + offset];
        normA += buf[i] * buf[i];
        normB += buf[i + offset] * buf[i + offset];
      }
      const denom = Math.sqrt(normA * normB);
      const val = denom > 0 ? corr / denom : 0;
      if (val > bestCorr) {
        bestCorr = val;
        bestOffset = offset;
      }
    }
    if (bestCorr > 0.82 && bestOffset > 0) {
      return sampleRate / bestOffset;
    }
    return -1;
  }

  function evaluateAttempt(rawFreqs) {
    if (rawFreqs.length < 4) {
      feedbackEl.innerHTML = '<span style="color:var(--amber)">Голос не распознан — поднесите микрофон ближе и скажите слог протяжнее (~0.5 сек).</span>';
      return;
    }
    const sorted = [...rawFreqs].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    const low = median * 0.72;
    const high = median * 1.38;

    userPoints = rawFreqs.map((f, idx) => {
      const ratio = (Math.log2(f) - Math.log2(low)) / (Math.log2(high) - Math.log2(low));
      const level = Math.max(1, Math.min(5, 1 + ratio * 4));
      return { t: idx / (rawFreqs.length - 1), level };
    });

    drawChart();

    const first = userPoints[0].level;
    const last = userPoints[userPoints.length - 1].level;
    const minLvl = Math.min(...userPoints.map((p) => p.level));
    const delta = last - first;

    let msg = '';
    let good = false;
    if (selectedTone === 1) {
      good = Math.abs(delta) < 1.1;
      msg = good ? 'Отлично! Ровная линия — 1-й тон удержан.' : 'Попробуйте удержать голос ровно на одной ноте без спада.';
    } else if (selectedTone === 2) {
      good = delta > 0.65;
      msg = good ? 'Верно! Виден чёткий подъём вверх [3→5].' : 'Не хватило подъёма вверх — представьте вопросительное «А?!».';
    } else if (selectedTone === 3) {
      good = minLvl < first - 0.35 || minLvl < 2.4;
      msg = good ? 'Хорошо! Голос опустился в нижнюю точку [214].' : 'Опустите голос глубже в самый низ диапазона.';
    } else if (selectedTone === 4) {
      good = delta < -0.65;
      msg = good ? 'Точно! Резкое падение сверху вниз [5→1].' : 'Нужен более резкий спад вниз, как короткая команда «Нет!».';
    } else {
      good = true;
      msg = 'Запись снята! Нейтральный тон должен звучать коротко и легко.';
    }

    feedbackEl.innerHTML = `<strong style="color:${good ? 'var(--jade)' : 'var(--amber)'}">${msg}</strong> (Пунктир — ваш голос)`;
    if (good && onTonePracticed) onTonePracticed(selectedTone);
  }

  function stopMic() {
    isRecording = false;
    micBtn.innerHTML = `${icon('mic', 16)} Записать голос`;
    micBtn.classList.remove('btn-danger');
    micBtn.classList.add('btn-primary');
    if (rafId) cancelAnimationFrame(rafId);
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
    if (recCtx) {
      recCtx.close().catch(() => {});
      recCtx = null;
    }
  }

  async function startMic() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      feedbackEl.innerHTML = '<span style="color:var(--danger)">Микрофон недоступен в текущем контексте (нужен HTTPS или localhost).</span>';
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const Ctx = window.AudioContext || window.webkitAudioContext;
      recCtx = new Ctx();
      const source = recCtx.createMediaStreamSource(stream);
      const analyser = recCtx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);

      const buf = new Float32Array(analyser.fftSize);
      const captured = [];
      const startedAt = performance.now();
      isRecording = true;
      micBtn.innerHTML = `${icon('stop', 16)} Слушаю... (1.8с)`;
      micBtn.classList.remove('btn-primary');
      micBtn.classList.add('btn-danger');
      feedbackEl.textContent = 'Произнесите слог сейчас...';

      const tick = () => {
        if (!isRecording) return;
        analyser.getFloatTimeDomainData(buf);
        const f0 = detectPitch(buf, recCtx.sampleRate);
        if (f0 > 70 && f0 < 450) {
          captured.push(f0);
        }
        if (performance.now() - startedAt >= 1800) {
          stopMic();
          evaluateAttempt(captured);
          return;
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    } catch (err) {
      stopMic();
      feedbackEl.innerHTML = `<span style="color:var(--amber)">Доступ к микрофону отклонён или устройство не найдено. Вы можете тренироваться с помощью эталонной озвучки.</span>`;
    }
  }

  container.querySelector('#pitch-tone-tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tone]');
    if (!btn) return;
    selectedTone = Number(btn.dataset.tone);
    userPoints = [];
    container.querySelectorAll('#pitch-tone-tabs .chip').forEach((c) => c.classList.remove('active'));
    btn.classList.add('active');
    renderInfo();
    drawChart();
    const ex = toneSyllableMap[selectedTone] || toneSyllableMap[1];
    triggerSpeakWithFeedback(btn, ex.key, { speed: 1.0, isSyllable: true, showToast });
  });

  playBtn.addEventListener('click', () => {
    const ex = toneSyllableMap[selectedTone] || toneSyllableMap[1];
    triggerSpeakWithFeedback(playBtn, ex.key, { speed: 1.0, isSyllable: true, showToast });
  });

  micBtn.addEventListener('click', () => {
    if (isRecording) {
      stopMic();
    } else {
      startMic();
    }
  });

  renderInfo();
  drawChart();
  requestAnimationFrame(drawChart);
  const onResize = () => drawChart();
  window.addEventListener('resize', onResize);

  return () => {
    stopMic();
    window.removeEventListener('resize', onResize);
  };
}

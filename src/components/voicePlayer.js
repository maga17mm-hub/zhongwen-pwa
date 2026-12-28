import { icon } from '../icons.js';
import { stopAllAudio } from '../audio.js';

const WAVE_HEIGHTS = [
  32, 54, 78, 46, 88, 62, 40, 74, 92, 58, 42, 82, 68, 44,
  76, 95, 56, 38, 70, 84, 52, 45, 78, 60, 48, 72, 42, 30
];

const persistentAudioMap = new Map();
const blobUrlPromiseMap = new Map();
let activeController = null;

function ensureSeekableBlobUrl(audio, audioSrc) {
  if (!audioSrc) return Promise.resolve(null);
  if (blobUrlPromiseMap.has(audioSrc)) return blobUrlPromiseMap.get(audioSrc);

  const p = fetch(audioSrc)
    .then((res) => (res.ok ? res.blob() : null))
    .then((blob) => {
      if (!blob) return null;
      const objUrl = URL.createObjectURL(blob);
      const wasPlaying = !audio.paused && !audio.ended;
      const savedTime = audio.currentTime || 0;
      const savedRate = audio.playbackRate || 1.0;
      audio.src = objUrl;
      audio.playbackRate = savedRate;
      if (savedTime > 0) {
        audio.addEventListener('loadedmetadata', () => {
          try { audio.currentTime = savedTime; } catch (_) {}
        }, { once: true });
      }
      if (wasPlaying) {
        audio.play().catch(() => {});
      }
      return objUrl;
    })
    .catch(() => null);

  blobUrlPromiseMap.set(audioSrc, p);
  return p;
}

function formatSec(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export function stopActiveVoiceNote() {
  if (activeController) {
    activeController.pause();
  }
}

function speakRussianChunks(text, speed = 1.0, onEnd) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  const ruVoice = voices.find((v) => /^ru/i.test(v.lang)) || null;
  if (!ruVoice) return null;

  window.speechSynthesis.cancel();
  const sentences = String(text)
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  let idx = 0;
  let cancelled = false;

  const speakNext = () => {
    if (cancelled || idx >= sentences.length) {
      if (!cancelled && onEnd) onEnd();
      return;
    }
    const u = new SpeechSynthesisUtterance(sentences[idx++]);
    u.voice = ruVoice;
    u.lang = ruVoice.lang || 'ru-RU';
    u.rate = speed;
    u.onend = () => speakNext();
    u.onerror = () => {
      if (!cancelled && onEnd) onEnd();
    };
    window.speechSynthesis.speak(u);
  };

  speakNext();
  return () => {
    cancelled = true;
    try { window.speechSynthesis.cancel(); } catch (_) {}
  };
}

// Голосовой плеер в стиле голосового сообщения (продолжает играть в фоне и при переходах)
export function mountVoiceNotePlayer(container, { audioSrc, title, subtitle = 'Голосовой конспект', fallbackText = '' }) {
  if (!container) return () => {};

  let audio = null;
  if (audioSrc) {
    if (!persistentAudioMap.has(audioSrc)) {
      const a = new Audio(audioSrc);
      a.preload = 'metadata';
      persistentAudioMap.set(audioSrc, a);
    }
    audio = persistentAudioMap.get(audioSrc);
  }

  let speed = audio ? (audio.playbackRate || 1.0) : 1.0;
  let cancelSpeech = null;
  let speechPlaying = false;
  let destroyed = false;

  container.innerHTML = `
    <div class="voice-note-box">
      <div class="voice-note-row">
        <button type="button" class="voice-play-btn" aria-label="Слушать голосовой конспект">
          ${icon('play', 16)}
        </button>
        <div class="voice-wave" role="slider" aria-label="Перемотка голосового сообщения" tabindex="0">
          ${WAVE_HEIGHTS.map((h) => `<span class="voice-bar" style="height:${h}%"></span>`).join('')}
        </div>
        <button type="button" class="voice-speed-btn" title="Скорость воспроизведения">${speed}×</button>
      </div>
      <div class="voice-meta">
        <span class="row" style="gap:5px">${icon('headphones', 13)} <span>${subtitle}</span></span>
        <span class="voice-time">0:00</span>
      </div>
    </div>
  `;

  const playBtn = container.querySelector('.voice-play-btn');
  const waveEl = container.querySelector('.voice-wave');
  const bars = [...container.querySelectorAll('.voice-bar')];
  const speedBtn = container.querySelector('.voice-speed-btn');
  const timeEl = container.querySelector('.voice-time');

  function isCurrentlyPlaying() {
    if (speechPlaying) return true;
    return Boolean(audio && !audio.paused && !audio.ended);
  }

  function updateBars(progress) {
    const filledCount = Math.round(progress * bars.length);
    bars.forEach((b, idx) => {
      b.classList.toggle('filled', idx < filledCount);
    });
  }

  function syncUI() {
    if (destroyed) return;
    playBtn.innerHTML = isCurrentlyPlaying() ? icon('pause', 16) : icon('play', 16);
    if (audio) {
      const cur = audio.currentTime || 0;
      const dur = audio.duration || 0;
      timeEl.textContent = dur > 0 ? `${formatSec(cur)} / ${formatSec(dur)}` : formatSec(cur);
      updateBars(dur > 0 ? cur / dur : 0);
    }
  }

  function setupMediaSession() {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: title || 'Голосовой конспект',
        artist: '汉路 · Китайский с нуля',
        album: subtitle
      });
      navigator.mediaSession.setActionHandler('play', () => play());
      navigator.mediaSession.setActionHandler('pause', () => pause());
      navigator.mediaSession.setActionHandler('seekbackward', () => {
        if (audio) audio.currentTime = Math.max(0, audio.currentTime - 10);
      });
      navigator.mediaSession.setActionHandler('seekforward', () => {
        if (audio && audio.duration) audio.currentTime = Math.min(audio.duration, audio.currentTime + 10);
      });
    } catch (_) {}
  }

  function pause() {
    speechPlaying = false;
    if (audio && !audio.paused) audio.pause();
    if (cancelSpeech) {
      cancelSpeech();
      cancelSpeech = null;
    }
    if ('mediaSession' in navigator) {
      try { navigator.mediaSession.playbackState = 'paused'; } catch (_) {}
    }
    syncUI();
  }

  async function play() {
    if (activeController && activeController !== api) {
      activeController.pause();
    }
    stopAllAudio();
    activeController = api;

    if (audio) {
      try {
        await ensureSeekableBlobUrl(audio, audioSrc);
        audio.playbackRate = speed;
        await audio.play();
        setupMediaSession();
        if ('mediaSession' in navigator) {
          try { navigator.mediaSession.playbackState = 'playing'; } catch (_) {}
        }
        syncUI();
        return;
      } catch (_) {
        // Резерв на системный русский TTS
      }
    }

    if (fallbackText) {
      const stopFn = speakRussianChunks(fallbackText, speed, () => {
        speechPlaying = false;
        syncUI();
      });
      if (stopFn) {
        cancelSpeech = stopFn;
        speechPlaying = true;
        timeEl.textContent = 'Системный голос';
        syncUI();
        return;
      }
    }

    timeEl.textContent = 'Аудио недоступно';
    pause();
  }

  const api = { pause, play };

  const onMeta = () => syncUI();
  const onTime = () => syncUI();
  const onPlayEv = () => syncUI();
  const onPauseEv = () => syncUI();
  const onEnded = () => {
    if (audio) audio.currentTime = 0;
    pause();
  };

  if (audio) {
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('play', onPlayEv);
    audio.addEventListener('pause', onPauseEv);
    audio.addEventListener('ended', onEnded);
  }

  playBtn.addEventListener('click', () => {
    if (isCurrentlyPlaying()) pause();
    else play();
  });

  speedBtn.addEventListener('click', () => {
    speed = speed === 1.0 ? 1.25 : speed === 1.25 ? 1.5 : 1.0;
    speedBtn.textContent = `${speed}×`;
    if (audio) audio.playbackRate = speed;
  });

  waveEl.addEventListener('click', (e) => {
    if (!audio || !audio.duration) return;
    const rect = waveEl.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    audio.currentTime = ratio * audio.duration;
    syncUI();
  });

  syncUI();

  return () => {
    destroyed = true;
    if (audio) {
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('play', onPlayEv);
      audio.removeEventListener('pause', onPauseEv);
      audio.removeEventListener('ended', onEnded);
    }
    if (cancelSpeech) {
      cancelSpeech();
      cancelSpeech = null;
    }
  };
}

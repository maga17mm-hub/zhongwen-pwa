const STORAGE_KEY = 'zhongwen_pwa_state_v4';
const LEGACY_KEY = 'zhongwen_pwa_state_v2';

function createInitialState(speed = 1.0) {
  return {
    speed,
    lastBlockId: 'block-0',
    lastTopicId: 'b0-t1',
    block0Completed: false
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      let legacySpeed = 1.0;
      const legacyRaw = localStorage.getItem(LEGACY_KEY);
      if (legacyRaw) {
        const legacyParsed = JSON.parse(legacyRaw);
        if (typeof legacyParsed?.speed === 'number') legacySpeed = legacyParsed.speed;
      }
      const fresh = createInitialState(legacySpeed);
      saveState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw);
    const merged = {
      speed: typeof parsed.speed === 'number' ? parsed.speed : 1.0,
      lastBlockId: parsed.lastBlockId || 'block-0',
      lastTopicId: parsed.lastTopicId || 'b0-t1',
      block0Completed: Boolean(parsed.block0Completed)
    };
    saveState(merged);
    return merged;
  } catch (_) {
    return createInitialState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      speed: state.speed ?? 1.0,
      lastBlockId: state.lastBlockId || 'block-0',
      lastTopicId: state.lastTopicId || 'b0-t1',
      block0Completed: Boolean(state.block0Completed)
    }));
  } catch (_) {}
}

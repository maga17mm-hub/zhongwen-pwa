const STORAGE_KEY = 'zhongwen_pwa_state_v2';

function createInitialState() {
  return {
    speed: 1.0,
    lastBlockId: 'block-1',
    lastTopicId: 'b1-t1'
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('zhongwen_pwa_state_v1');
    if (!raw) {
      const fresh = createInitialState();
      saveState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw);
    const merged = {
      speed: typeof parsed.speed === 'number' ? parsed.speed : 1.0,
      lastBlockId: parsed.lastBlockId || 'block-1',
      lastTopicId: parsed.lastTopicId || 'b1-t1'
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
      lastBlockId: state.lastBlockId || 'block-1',
      lastTopicId: state.lastTopicId || 'b1-t1'
    }));
  } catch (_) {}
}

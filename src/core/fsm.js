// Explicit game state machine. Simulation runs only in PLAYING.
export const S = {
  TITLE: 'title', PLAYING: 'playing', PAUSE: 'pause', LEVELUP: 'levelup',
  SPIN: 'spin', SETTINGS: 'settings', GAMEOVER: 'gameover', HISTORY: 'history',
};
const ALLOWED = {
  title: ['playing', 'settings', 'history'],
  playing: ['pause', 'levelup', 'spin', 'gameover', 'title'],   // title: co-op, the host is gone
  pause: ['playing', 'settings', 'title', 'gameover'],
  levelup: ['playing', 'levelup', 'spin', 'gameover', 'title'],   // co-op: the world goes on behind the cards
  spin: ['playing', 'levelup', 'spin', 'gameover', 'title'],
  settings: ['pause', 'title', 'gameover'],
  gameover: ['playing', 'title', 'history'],
  history: ['title', 'gameover'],
};
export function makeFsm(events, initial = S.TITLE) {
  let state = initial;
  return {
    get state() { return state; },
    get simulating() { return state === S.PLAYING; },
    go(next) {
      if (!ALLOWED[state]?.includes(next)) { console.warn(`FSM: ${state} -> ${next} blocked`); return false; }
      const prev = state; state = next; events.emit('state', { prev, next }); return true;
    },
  };
}

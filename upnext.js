/* 插播佇列：任選一首歌成為下一首，原本的下一首順延到插播之後。
   狀態放在 sessionStorage，換曲整頁跳轉（pv.js 的 changeSong）後仍保留；
   插播的歌開始播放就從佇列移除，播完最後一首插播歌後回到插播前的下一首。 */
(() => {
  const KEY = 'neweb:upnext';
  const isSong = (v) => Number.isInteger(v) && v >= 0;
  let queue = [];
  let resume = null;   // 插播結束後要接回的那一首（插播當下的原本下一首）
  let origin = null;   // 建立這段插播時正在播的歌；同一首重新載入時不清掉插播
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (saved && Array.isArray(saved.queue)) {
      queue = [...new Set(saved.queue.filter(isSong))];
      resume = isSong(saved.resume) ? saved.resume : null;
      origin = isSong(saved.origin) ? saved.origin : null;
    }
  } catch {}
  const listeners = new Set();
  const save = () => {
    try {
      if (queue.length || resume !== null) sessionStorage.setItem(KEY, JSON.stringify({ queue, resume, origin }));
      else sessionStorage.removeItem(KEY);
    } catch {}
  };
  const emit = () => {
    save();
    for (const fn of [...listeners]) fn();
  };
  window.PlayerUpNext = {
    // 現在按「下一首」或播完要接的那一首：有插播就是佇列最前面，沒有插播時是插播前的原本下一首。
    upcoming() {
      return queue.length ? queue[0] : resume;
    },
    queue() {
      return queue.slice();
    },
    resume() {
      return resume;
    },
    has(song) {
      return queue.includes(song);
    },
    // 把 song 插到最前面。current 是目前播放的歌，normalNext 是目前的下一首，
    // nextOf(song) 是清單上 song 的下一首：若插播的正是「原本下一首」，要把它再往後順延。
    insert(song, current, normalNext, nextOf) {
      if (!isSong(song) || song === current) return;
      const next = typeof nextOf === 'function' ? nextOf(song) : null;
      if (!queue.length) {
        resume = isSong(normalNext) && normalNext !== song ? normalNext : isSong(next) ? next : null;
        origin = isSong(current) ? current : origin;
      } else if (resume === song) {
        resume = isSong(next) ? next : null;
      }
      queue = [song, ...queue.filter((i) => i !== song)];
      emit();
    },
    remove(song) {
      if (!queue.includes(song)) return;
      queue = queue.filter((i) => i !== song);
      emit();
    },
    // 取消所有還沒輪到的插播；resume 保留，播完正在播的插播歌後仍回到原本的下一首。
    clear() {
      if (!queue.length) return;
      queue = [];
      emit();
    },
    // 一首歌開始播放時呼叫：輪到的插播歌從佇列移除；使用者自己改播別的歌則取消整段插播。
    consume(song) {
      let changed = false;
      if (queue.includes(song)) {
        queue = queue.filter((i) => i !== song);
        changed = true;
        if (resume === song) resume = null;
      } else if (resume === song) {
        resume = null;
        changed = true;
      } else if ((queue.length || resume !== null) && song !== origin) {
        queue = [];
        resume = null;
        changed = true;
      }
      if (!queue.length && resume !== null) origin = song;
      else if (!queue.length && resume === null) origin = null;
      if (changed) emit();
    },
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
})();

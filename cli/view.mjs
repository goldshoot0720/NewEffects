export function time(seconds) {
  const n = Math.floor(seconds);
  return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
}

export function currentCue(cues, t) {
  const i = cues.findIndex(c => c.start > t);
  const last = cues[(i < 0 ? cues.length : i) - 1];
  if (last && last.end > t) return last;
  if (i >= 0 && cues[i].start - t <= 0.25) return cues[i];
  return last && t < last.end + 0.35 ? last : null;
}

export function plainView(song, cues) {
  console.log([song.number, song.title, song.artist, song.language].filter(Boolean).join('  '));
  const previous = [];
  return ({at}) => {
    [cues, song.backing].forEach((track, i) => {
      const cue = track && currentCue(track, at);
      if (cue && cue !== previous[i]) {
        console.log('[' + time(cue.start) + '] ' + (cue.speaker ? cue.speaker + '　' : '') + cue.text);
        if (cue.translation) console.log('       ' + cue.translation);
      }
      previous[i] = cue;
    });
  };
}

// Start with only the first sung character in colour during the PV pre-roll.
export function sungText(cue, at) {
  if (!cue.starts.length) return cue.text;
  let count = Math.max(1, cue.starts.filter(t => t <= Math.round(at * 1000)).length);
  let prefix = '';
  for (const char of cue.text) {
    if (!/[\s\p{P}\p{S}]/u.test(char) && count-- === 0) break;
    prefix += char;
  }
  return prefix;
}

export const color = (code, text) => process.env.NO_COLOR !== undefined ? text : '\x1b[' + code + 'm' + text + '\x1b[0m';
export const accent = text => color('1;96', text);
export const muted = text => color('90', text);
export const width = char => /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe10-\ufe6f\uff01-\uff60\p{Extended_Pictographic}]/u.test(char) ? 2 : 1;

function wrap(text, columns) {
  const lines = [''];
  let col = 0;
  for (const char of text) {
    const size = width(char);
    if (col + size > columns) { lines.push(''); col = 0; }
    lines[lines.length - 1] += char;
    col += size;
  }
  return lines;
}

export function screenView(song, cues) {
  let lastFrame = '';
  return ({at, paused, volume, auto}) => {
    const w = Math.max(12, (process.stdout.columns || 80) - 5);
    const active = [currentCue(cues, at), song.backing && currentCue(song.backing, at)].filter(Boolean);
    const size = Math.max(5, Math.min(52, w - 17));
    const filled = Math.min(size, Math.floor(size * at / song.duration));
    const mode = song.mode ? (auto ? '自動播放下一頁' : '只播放單頁')
      : (auto ? '自動下一首' : '單曲播放');
    const lines = [
      accent('NewEffects') + '   ' + muted((song.id ? song.category : '歌詞 PV') + ' #' + song.number),
      '',
      ...wrap(song.title, w).map(line => color('1', line)),
      ...wrap(song.artist || '', w).map(muted),
      ...(song.language ? [accent(song.language) + '   L 切換語言'] : []),
      '',
      time(at) + '  ' + accent('━'.repeat(filled)) + muted('─'.repeat(size - filled)) + '  ' + time(Math.round(song.duration)),
      ...wrap((paused ? '暫停' : '播放中') + '   音量 ' + volume + '%   ' + mode, w),
      ''
    ];
    for (const cue of active) {
      if (cue.speaker) lines.push(muted(cue.speaker));
      let n = sungText(cue, at).length;
      for (const line of wrap(cue.text, w)) {
        lines.push(accent(line.slice(0, n)) + line.slice(n));
        n = Math.max(0, n - line.length);
      }
      if (cue.translation) lines.push(...wrap(cue.translation, w).map(line => color('93', line)));
    }
    if (!active.length) {
      lines.push(muted(!cues.length ? '播放中' : at < cues[0].start ? '前奏' : at >= cues.at(-1).end ? '尾奏' : '間奏'));
    }
    lines.push('', ...wrap('空白鍵 暫停／繼續   ← → 5 秒   ↑ ↓ 音量', w).map(muted),
      ...wrap((song.mode ? 'P 上一' + (song.mode === 'novel' ? '章' : '頁') + '   N 下一' + (song.mode === 'novel' ? '章' : '頁') :
        'P 上一首   N 下一首') + '   A 連播   Esc 返回   Q 離開', w).map(muted));
    const frame = lines.slice(0, process.stdout.rows || 24).map(line => '  ' + line + '\x1b[K').join('\r\n');
    if (lastFrame !== frame) process.stdout.write('\x1b[H' + frame + '\x1b[J');
    lastFrame = frame;
  };
}

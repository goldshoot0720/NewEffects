import {spawn} from 'node:child_process';

// FFplay prints the audio master clock every few frames, delimited by CR.
// Never use time elapsed since spawning the process (buffering, seeking, slow devices).
export function playAudio(file, {from, until, volume, signal, tick}) {
  const args = ['-hide_banner', '-nodisp', '-autoexit', '-vn', '-sn', '-stats',
    '-volume', String(volume), '-ss', String(from)];
  if (until != null) args.push('-t', String(until - from));
  args.push('-i', file);

  return new Promise((resolve, reject) => {
    const child = spawn('ffplay', args, {
      windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'],
      env: {...process.env, AV_LOG_FORCE_NOCOLOR: '1', LC_NUMERIC: 'C'}
    });
    const stop = () => child.kill();
    signal.addEventListener('abort', stop, {once: true});
    let heard = false, tail = '', diagnostic = '';
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', chunk => {
      const lines = (tail + chunk).split(/[\r\n]/);
      tail = lines.pop();
      for (const line of lines) {
        if (signal.aborted) return;
        const clean = line.replace(/\x1b\[[0-9;]*[a-zA-Z]/g, '').trim();
        const clock = clean.match(/^(-?\d+[.,]\d+)\s+M-A:/);
        if (clock) {
          heard = true;
          const seconds = Number(clock[1].replace(',', '.'));
          tick(Math.max(from, seconds));
        } else if (clean && !clean.includes('aq=')) {
          diagnostic = clean.slice(-200);
        }
      }
    });
    child.once('error', error => {
      if (error.code === 'ENOENT') {
        reject(new Error('找不到 ffplay。請安裝包含 ffplay 的 FFmpeg，重新開啟終端機後執行 ffplay -version。'));
      } else reject(error);
    });
    child.once('close', code => {
      signal.removeEventListener('abort', stop);
      if (!signal.aborted && (code !== 0 || !heard)) {
        reject(new Error('FFplay 無法播放或未回報音訊時間，請檢查音訊裝置及 FFmpeg 版本。' + diagnostic));
      } else resolve();
    });
  });
}

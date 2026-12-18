#!/usr/bin/env node
// 「さらば」（キンモクセイ／長瀬有花カバー）の逐語時間戳を whisper-cli で取り出す。
//
// 曲ごとに語句|time|を一つずつ開いて、その一句を提示詞にして DTW の token 時間を取り直す。
// whole-file の書き起こしは「また逢いましょう」の反復で取りこぼすので、
// 句ごとに窓を開けて取り直す方が確実。
//
// 入力：
//   assets/ref/atashinchi/lyrics-ja.txt   21 行の日本語歌詞
//   assets/ref/atashinchi/windows.json    各句の窓（秒）
// 出力：
//   assets/ref/atashinchi/asr-cues.json    句ごとの token 時間戳
//
// 用法：node tools/probe-saraba.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(root, 'assets/ref/atashinchi');
const AUDIO = path.join(root, 'audio/saraba.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const lyrics = fs.readFileSync(path.join(REF, 'lyrics-ja.txt'), 'utf8').split(/\r?\n/).filter(l => l.trim());
const windows = JSON.parse(fs.readFileSync(path.join(REF, 'windows.json'), 'utf8'));
if (windows.length !== lyrics.length) throw Error(`windows.json の行数（${windows.length}）が歌詞（${lyrics.length}）と違います`);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-saraba-'));
const lines = [];
lyrics.forEach((jp, i) => {
  const [a, b] = windows[i];
  const wav = path.join(tmp, `w${i}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(a), '-t', String(b - a),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${i}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw', 'large.v3.turbo',
                      '--prompt', jp, '-of', out], {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
  const tokens = [];
  for (const seg of j.transcription || []) {
    for (const t of seg.tokens || []) {
      const w = (t.text || '').trim();
      if (!w) continue;
      const o = t.offsets || {};
      tokens.push({w, s: +(a + (o.from || 0) / 1000).toFixed(3), e: +(a + (o.to || 0) / 1000).toFixed(3)});
    }
  }
  lines.push({i: i + 1, jp, window: [a, b], tokens});
  const text = (j.transcription || []).map(s => s.text.trim()).join(' / ');
  console.log(`${String(i + 1).padStart(2)} ${a}-${b}  ${tokens.length} tok  ${text.slice(0, 46)}`);
});
fs.rmSync(tmp, {recursive: true, force: true});

fs.writeFileSync(path.join(REF, 'asr-cues.json'), JSON.stringify({
  note: 'whisper-cli large.v3.turbo（DTW token）：逐句開窗、以該句歌詞為提示詞取回逐字時間戳',
  lines,
}, null, 1) + '\n');
console.log(`→ assets/ref/atashinchi/asr-cues.json（${lines.length} 句）`);

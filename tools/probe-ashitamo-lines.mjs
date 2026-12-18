#!/usr/bin/env node
// 「明日も」（小鞠知花 / SHISHAMO カバー）の逐字時間軸を refine するため、
// 無提示詞の ASR が怪しかった行だけ、一行ずつ狭い窓で聞き直す。
// 窗は現在の填色時間軸の行幅に前後 1.5 秒の余白を足し、提示詞にはその行の歌詞だけ入れる。
// 整首歌詞を提示詞にすると無関係な行まで混入し、DTW 反而錯位；
// 一行だけ入れれば「月火水木金 学校へ」這種連打也能逐字對上。
//
// 入力： .zwork/ashitamo/source.mp3
//       assets/ref/makeine/ashitamo.json（行幅の参考）
// 出力： .zwork/ashitamo/lines-multi.json   每行的 token
//
// 用法：node tools/probe-ashitamo-lines.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/ashitamo');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

// 無提示詞の ASR が聞き間違えた行（0 起點）
const TARGETS = [3, 5, 6, 7, 20, 24, 25, 26, 32, 33, 37, 39, 47, 48, 50, 53, 57];

const fill = JSON.parse(fs.readFileSync(path.join(root, 'assets/ref/makeine/ashitamo.json'), 'utf8'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-ashitamo-lines-'));

function run(from, to, prompt) {
  const wav = path.join(tmp, `w${from.toFixed(2)}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from.toFixed(2)}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw',
                      'large.v3.turbo', '-t', '8', '-of', out, '--prompt', prompt],
               {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
  const words = [];
  for (const seg of j.transcription || []) {
    for (const t of seg.tokens || []) {
      const w = (t.text || '').trim();
      if (!w || w.startsWith('_') || w.startsWith('[')) continue;
      const o = t.offsets || {};
      if (o.from == null || o.to == null) continue;
      words.push({w, s: +(from + o.from / 1000).toFixed(3), e: +(from + o.to / 1000).toFixed(3)});
    }
  }
  return words;
}

const windows = [];
for (const i of TARGETS) {
  const line = fill.lines[i];
  // 窓は直前の行の尾部も含む幅に取る：窓の頭がBios字の直後だと
  // whisper 会把提示词整句塞在窗头（hanshin），唱到的时间就偏了。
  const from = Math.max(0, line.start - 2.0);
  const to = line.end + 1.0;
  const prompt = line.jp;
  const words = run(from, to, prompt);
  console.log(`${String(i + 1).padStart(3)} ${from.toFixed(1)}-${to.toFixed(1)}s  ${line.jp}`);
  console.log(`      ${words.map(w => w.w).join('')}`);
  windows.push({i, from, to, words});
}
fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'lines-multi.json'), JSON.stringify(windows, null, 1));
console.log(`→ .zwork/ashitamo/lines-multi.json（${windows.length} 行）`);

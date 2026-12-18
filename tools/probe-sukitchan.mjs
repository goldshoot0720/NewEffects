#!/usr/bin/env node
// 「すきっちゃん！からチュッ」（フランシュシュ／佐賀県唐津市×ゾンビランドサガ スペシャルコラボソング）
// 的逐字時間戳。
//
// 做法：每 15 秒開一個 30 秒視窗跑 whisper-cli（large-v3-turbo，DTW token 時間），
// 相鄰視窗有 15 秒重疊，後續由 tools/build-sukitchan-fill.mjs 依時間順序去重對齊。
// 整首一次跑完時 whisper 會在間奏幻聽，所以改成視窗式。
// 跑兩輪：一輪純白、一輪帶副歌提示詞（這首歌反覆唱同一句，提示詞能讓它聽對字）。
//
// 輸入： audio/sukitchan-karatsu.mp3
// 輸出： .zwork/sukitchan/cli-<from>.json        whisper-cli 的原始輸出（純白）
//        .zwork/sukitchan/cli-prompt-<from>.json  whisper-cli 的原始輸出（帶提示詞）
//        .zwork/sukitchan/asr-multi.json          逐視窗 token
//
// 用法：node tools/probe-sukitchan.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/sukitchan');
const AUDIO = path.join(root, 'audio/sukitchan-karatsu.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const TOTAL = 219.753667;
// 副歌提示詞：這首歌整首都圍著這幾句轉，給了提示詞 whisper 才不會把字聽錯。
const PROMPT = 'すきっちゃん からチュッ どこでん がっぱ たのしか どっさい';

fs.mkdirSync(WORK, {recursive: true});
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-sukitchan-'));

function run(from, to, prompt) {
  const wav = path.join(tmp, `w${from}.png`.replace('.png', '.wav'));
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  const args = ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw',
                'large.v3.turbo', '-t', '8', '-of', out];
  if (prompt) args.push('--prompt', prompt);
  execFileSync(WCLI, args, {stdio: ['ignore', 'ignore', 'pipe']});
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
  return {words, raw: j};
}

const CHUNK = 30, STEP = 15;
const windows = [];
for (let start = 0; start < TOTAL; start += STEP) windows.push([start, Math.min(TOTAL, start + CHUNK)]);

const all = [];
for (const [from, to] of windows) {
  const {words, raw} = run(from, to, null);
  console.log(`  plain ${from}-${to.toFixed(1)}s → ${words.length} tokens`);
  fs.writeFileSync(path.join(WORK, `cli-${from}.json`), JSON.stringify(raw, null, 1));
  const p = run(from, to, PROMPT);
  console.log(`  prompt ${from}-${to.toFixed(1)}s → ${p.words.length} tokens`);
  fs.writeFileSync(path.join(WORK, `cli-prompt-${from}.json`), JSON.stringify(p.raw, null, 1));
  all.push({from, to, words, promptWords: p.words});
}
fs.rmSync(tmp, {recursive: true, force: true});

fs.writeFileSync(path.join(WORK, 'asr-multi.json'), JSON.stringify(all, null, 1));
console.log(`→ .zwork/sukitchan/asr-multi.json（${all.length} 個視窗）`);

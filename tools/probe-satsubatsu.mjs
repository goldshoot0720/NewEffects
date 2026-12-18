#!/usr/bin/env node
// 〈青春…サツバツ論！〉的 whisper-cli 逐字時間戳（兩輪）。
//
// 做法與 tools/probe-mezame.mjs 相同：每 15 秒開一個 30 秒視窗跑 whisper-cli
// （large.v3-turbo，DTW token 時間），相鄰視窗有 15 秒重疊，後續由
// tools/merge-satsubatsu-asr.mjs 依時間順序去重合併。
//
// 這首歌是三人五人的快板 rap，又夾雜大量英文（TARGET／ASSAULT／START／
// BURST／STYLE）與「殺っ殺っ」的喉音，所以跑兩輪：
//   1. 無提示詞（asr-multi.json）
//   2. 帶整首歌詞提示詞（asr-prompt-multi.json），英文與長音節會準得多
//
// 輸入： .zwork/ansatsu/source.mp3
//        .zwork/ansatsu/sing-ja.txt（去掉括號的歌詞，當提示詞）
// 輸出： .zwork/ansatsu/cli-<from>.json、prompt-<from>.json
//        .zwork/ansatsu/asr-multi.json、asr-prompt-multi.json
//
// 用法：node tools/probe-satsubatsu.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/ansatsu');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const TOTAL = 223.94;

fs.mkdirSync(WORK, {recursive: true});
const lyrics = fs.readFileSync(path.join(root, 'assets/ref/ansatsu/satsubatsu-ron-lyrics-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');
const PROMPT = lyrics.slice(0, 900);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-satsubatsu-'));

function run(from, to, prompt) {
  const wav = path.join(tmp, `w${from}.wav`);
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
for (let start = 0; start < TOTAL; start += STEP) {
  windows.push([start, Math.min(TOTAL, start + CHUNK)]);
}

for (const [tag, prompt] of [['', null], ['prompt-', PROMPT]]) {
  const all = [];
  for (const [from, to] of windows) {
    const {words, raw} = run(from, to, prompt);
    console.log(`  ${tag}${from}-${to.toFixed(1)}s → ${words.length} tokens`);
    fs.writeFileSync(path.join(WORK, `${tag}cli-${from}.json`), JSON.stringify(raw, null, 1));
    all.push({from, to, words});
  }
  fs.writeFileSync(path.join(WORK, tag ? 'asr-prompt-multi.json' : 'asr-multi.json'),
                   JSON.stringify(all, null, 1));
  console.log(`→ .zwork/ansatsu/${tag ? 'asr-prompt-multi' : 'asr-multi'}.json（${all.length} 個視窗）`);
}
fs.rmSync(tmp, {recursive: true, force: true});

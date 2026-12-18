#!/usr/bin/env node
// 尾聲局部重跑：分段探測到 246 秒時，末三句（憎み合いの果てに／わたしが先に忘れよう／
// あぁ今日からどう生きてこう）還沒唱完，whisper 就在 250 秒之後開始幻聽
// 「ん ん ん」與重複的「わたし」。改成用該處應有的歌詞當提示詞重跑 240–285 秒。
//
// 輸入： .zwork/kaerou/source.mp3
// 輸出： .zwork/kaerou/asr-tail.json   {words:[{w,s,e}]}
//
// 用法：node tools/probe-kaerou-tail.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/kaerou');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-kaerou-tail-'));

// [起, 訖, 提示詞]
const WINDOWS = [
  [236, 252, '憎み合いの果てに何が生まれるの わたし わたしが先に 忘れよう'],
  [248, 262, 'わたし わたしが先に 忘れよう あぁ今日からどう生きてこう'],
  [252, 272, 'あぁ今日からどう生きてこう'],
  [262, 285, ''],
];

const out = [];
for (const [from, to, prompt] of WINDOWS) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
    '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const of = path.join(tmp, `o${from}`);
  const args = ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw', 'large.v3.turbo',
                '-t', '8', '-of', of];
  if (prompt) args.push('--prompt', prompt);
  execFileSync(WCLI, args, {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(of + '.json', 'utf8'));
  const words = [];
  for (const seg of j.transcription || []) {
    for (const t of seg.tokens || []) {
      const w = (t.text || '').trim();
      if (!w || w.startsWith('[_')) continue;
      const o = t.offsets || {};
      if (o.from == null || o.to == null) continue;
      words.push({w, s: +(from + o.from / 1000).toFixed(3), e: +(from + o.to / 1000).toFixed(3)});
    }
  }
  out.push(...words);
  console.log(`  ${from}-${to}s → ${words.length} tokens: ${words.map(w => w.w).join(' ')}`);
}
fs.rmSync(tmp, {recursive: true, force: true});

fs.writeFileSync(path.join(WORK, 'asr-tail.json'), JSON.stringify({words: out}, null, 1));
console.log('→ .zwork/kaerou/asr-tail.json');

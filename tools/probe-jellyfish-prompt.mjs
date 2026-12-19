#!/usr/bin/env node
// 「ゼリーフィッシュ」帶歌詞提示詞的視窗。
//
// 不帶提示詞時，whisper 把唱成假名的詞認成別的字（きせつに → き つ に 之類），
// 逐字對齊就對不上；把 sing 版歌詞當成 initial prompt 丟給 whisper-cli，
// 它就會照著歌詞的字轉，時間戳也準得多。
//
// 輸入： .zwork/jellyfish/source.mp3
//        assets/ref/zls/lyrics-jellyfish-sing.txt
// 輸出： .zwork/jellyfish/cli-p-<from>.json  whisper-cli 的原始輸出
//        .zwork/jellyfish/asr-multi-prompt.json  逐視窗 token
//
// 用法：node tools/probe-jellyfish-prompt.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/jellyfish');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const TOTAL = 281.8;

const PROMPT = fs.readFileSync(path.join(root, 'assets/ref/zls/lyrics-jellyfish-sing.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-jellyfish-prompt-'));

function run(from, to) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw',
                      'large.v3.turbo', '-t', '8', '-of', out, '--prompt', PROMPT],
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
  return {words, raw: j};
}

const CHUNK = 30, STEP = 15;
const windows = [];
for (let start = 0; start < TOTAL; start += STEP) {
  windows.push([start, Math.min(TOTAL, start + CHUNK)]);
}

const all = [];
for (const [from, to] of windows) {
  const {words, raw} = run(from, to);
  console.log(`  ${from}-${to.toFixed(1)}s（提示詞） → ${words.length} tokens`);
  fs.writeFileSync(path.join(WORK, `cli-p-${from}.json`), JSON.stringify(raw, null, 1));
  all.push({from, to, words});
}
fs.rmSync(tmp, {recursive: true, force: true});

fs.writeFileSync(path.join(WORK, 'asr-multi-prompt.json'), JSON.stringify(all, null, 1));
console.log(`→ .zwork/jellyfish/asr-multi-prompt.json（${all.length} 個視窗）`);

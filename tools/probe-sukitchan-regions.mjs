#!/usr/bin/env node
// 「すきっちゃん！からチュッ」副歌區段的提示詞版 ASR。
//
// 這首歌的副歌「どこでん がっぱ たのしか どっさい」節奏快、又疊在熱鬧的伴奏上，
// 純白 ASR 完全聽不到（只會聽成「楽しく ドスプレイ」之類的垃圾），
// 帶上歌詞提示詞才聽得到，而且會把整句副歌攤開成乾淨的四句。
//
// 這裡跑三段：
//   0–16 秒   開頭的chant＋第一次副歌（提示詞先給「すきっちゃん からチュッ」，
//              這樣chant 與副歌的位置才不會被攤開）
//   70–86 秒  中段的副歌
//   188–206 秒 最後一次副歌（窗口不從副歌開始，才不會被 DTW 釘在窗口起點）
//   205–212 秒 最後的「チューーッ！」
//
// 輸入： audio/sukitchan-karatsu.mp3
// 輸出： .zwork/sukitchan/asr-regions.json  [{from, to, prompt, words}]
//
// 用法：node tools/probe-sukitchan-regions.mjs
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

const CHORUS = 'どこでん がっぱ たのしか どっさい';
const REGIONS = [
  {from: 0, to: 16, prompt: 'すきっちゃん からチュッ どこでん がっぱ たのしか どっさい'},
  {from: 70, to: 86, prompt: CHORUS},
  {from: 188, to: 206, prompt: CHORUS},
  {from: 205, to: 212, prompt: 'すきっちゃん からチュッ チューーッ'},
];

fs.mkdirSync(WORK, {recursive: true});
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-sukitchan-regions-'));

function run(from, to, prompt) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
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

const out = [];
for (const region of REGIONS) {
  const words = run(region.from, region.to, region.prompt);
  console.log(`  ${region.from}-${region.to}s → ${words.length} tokens`);
  out.push({...region, words});
}
fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'asr-regions.json'), JSON.stringify(out, null, 1));
console.log(`→ .zwork/sukitchan/asr-regions.json（${out.length} 段）`);

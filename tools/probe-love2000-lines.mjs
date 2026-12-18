#!/usr/bin/env node
// 「LOVE 2000」逐句重測：整首帶歌詞提示詞跑一次會在前奏幻聽出整段歌詞，
// 這裡改成幾個小視窗，每窗只給該段的歌詞當提示詞，專門補回壞掉的幾句。
//
// 輸入： .zwork/love2000/source.mp3
//       assets/ref/makeine/love2000-lyrics-ja.txt
// 輸出： .zwork/love2000/lines-multi.json   每個視窗的 token
//
// 用法：node tools/probe-love2000-lines.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/love2000');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

// [起, 訖, 提示詞]　提示詞只用該視窗裡真正唱到的句子。
const RANGES = [
  [18, 34, '愛はどこからやってくるんでしょう 自分の胸に問いかけた'],
  [44, 62, '悲しいNEWSとどうでもいい話 朝からもうそんなのうんざりで'],
  [132, 146, 'また見つければイイ いつも言ってたネ まァ、どうにかなるって だけど力まかせじゃ どうにもならない事もアル'],
  [164, 188, 'こんなハズじゃなかった とんだオトギ話 なぞなぞみたいな 愛す事の意味は'],
  [196, 214, '愛はどこからやってくるんでしょう 自分の胸に問いかけた 食べてみなくちゃわからない事 出会いの引力はどれほどか'],
  [246, 258, 'あなたをずっと探してた'],
];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-love2000-lines-'));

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

const windows = [];
for (const [from, to, prompt] of RANGES) {
  const words = run(from, to, prompt);
  windows.push({from, to, prompt, words});
  console.log(`  ${from}-${to}s → ${words.length} tokens`);
}
fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'lines-multi.json'), JSON.stringify(windows, null, 1));
console.log('→ .zwork/love2000/lines-multi.json');
for (const win of windows) {
  console.log(`\n[${win.from}-${win.to}] ` + win.words.map(w => `${w.s.toFixed(2)}:${w.w}`).join(' '));
}

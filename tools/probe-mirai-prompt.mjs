#!/usr/bin/env node
// 「未来少女たち」（流川ガールズ／TVアニメ「普通の女子校生が【ろこどる】やってみた。」
// エンディング・テーマ）幾段唱腔含糊的視窗，改帶歌詞提示詞重跑。
//
// 不帶提示詞時，whisper 在 162～180 秒的間奏整段幻聽（「ご視聴ありがとうございました」、
// 「進 め ア ーメ ン」），也聽不出第四段副歌開頭的「スゝメ！」；帶上歌詞提示詞後，
// 這幾段才轉得出原文。
//
// 輸入： .zwork/mirai/source.mp3
// 輸出： .zwork/mirai/prompt-multi.json   帶提示詞的視窗 token
//
// 用法：node tools/probe-mirai-prompt.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/mirai');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const PROMPT = fs.readFileSync(path.join(root, 'assets/ref/rokodol/mirai-shojo-tachi-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-mirai-prompt-'));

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
  return words;
}

// 含糊的段落：第一句的起唱、間奏後第四段副歌的起唱、最後一段的收尾。
const RANGES = [[0, 22], [158, 184], [214, 236]];
const file = path.join(WORK, 'prompt-multi.json');
const windows = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
for (const [from, to] of RANGES) {
  const words = run(from, to);
  windows.push({from, to, words});
  console.log(`  ${from}-${to}s（提示詞） → ${words.length} tokens`);
  console.log('    ' + words.map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));
}
fs.rmSync(tmp, {recursive: true, force: true});
windows.sort((a, b) => a.from - b.from);
fs.writeFileSync(file, JSON.stringify(windows, null, 1));
console.log(`→ ${path.relative(root, file)}（${windows.length} 個視窗）`);

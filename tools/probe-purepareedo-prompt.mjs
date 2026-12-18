#!/usr/bin/env node
// 「プレパラレード」（とractor! OP1／マケイン応援ソング）的帶歌詞提示詞視窗重跑。
//
// 不帶提示詞時，whisper 把副歌「プ・レ・プレパ ワレテバリバリ」整段幻聽成
// 「ご視聴ありがとうございました」（15–23 秒），「プラス プラス ダケドマイナス」也被切碎。
// 帶上歌詞提示詞後，讓 whisper 依歌詞轉出正確的字，DTW 才能對到正確的時間。
//
// 輸入： .zwork/purepareedo/source.mp3
//       assets/ref/makeine/purepareedo-lyrics-ja.txt（歌詞提示詞）
// 輸出： .zwork/purepareedo/prompt-multi.json   帶提示詞的視窗 token
//
// 用法：node tools/probe-purepareedo-prompt.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/purepareedo');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const FFPROBE = '/opt/homebrew/bin/ffprobe';

const PROMPT = fs.readFileSync(path.join(root, 'assets/ref/makeine/purepareedo-lyrics-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

const TOTAL = Number(execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration',
                                            '-of', 'csv=p=0', AUDIO]).toString().trim());
const CHUNK = 30, STEP = 15;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-purepareedo-prompt-'));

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
  return {words};
}

const windows = [];
for (let start = 0; start < TOTAL; start += STEP) {
  const to = Math.min(TOTAL, start + CHUNK);
  const {words} = run(start, to);
  console.log(`  ${start}-${to.toFixed(1)}s（提示詞） → ${words.length} tokens`);
  windows.push({from: start, to, words});
}
fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'prompt-multi.json'), JSON.stringify(windows, null, 1));
console.log(`→ .zwork/purepareedo/prompt-multi.json（${windows.length} 個視窗）`);

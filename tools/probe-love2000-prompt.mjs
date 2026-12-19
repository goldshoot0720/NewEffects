#!/usr/bin/env node
// 「LOVE 2000」（八奈見杏菜／CV：遠野ひかる，《負けヒロインが多すぎる！》ED）的
// 帶歌詞提示詞視窗探測。
//
// 整首跑 whisper 時，開場的間奏被聽成「作詞・作曲・編曲・初音ミク」，
// 44 秒與 255 秒附近還冒出「ご視聴ありがとうございました」，
// 「常に…」「こんなハズじゃなかった」那幾段也斷得莫名其妙。
// 這裡把歌詞當提示詞重跑整首，讓 whisper 照著歌詞的音去對時間。
//
// 輸入： .zwork/love2000/source.mp3
//       assets/ref/makeine/love2000-lyrics-ja.txt
// 輸出： .zwork/love2000/prompt-multi.json   帶提示詞的視窗 token
//
// 用法：node tools/probe-love2000-prompt.mjs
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
const FFPROBE = '/opt/homebrew/bin/ffprobe';

const TOTAL = Number(execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration',
                                            '-of', 'csv=p=0', AUDIO]).toString().trim());
const CHUNK = 30, STEP = 15;

// 提示詞：歌詞去掉標點與空白，讓 whisper 有個明確的字詞方向。
const PROMPT = fs.readFileSync(path.join(root, 'assets/ref/makeine/love2000-lyrics-ja.txt'), 'utf8')
  .replace(/[　-〿！-｠]/gu, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-love2000-prompt-'));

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

const windows = [];
for (let start = 0; start < TOTAL; start += STEP) {
  const to = Math.min(TOTAL, start + CHUNK);
  const words = run(start, to);
  console.log(`  ${start}-${to.toFixed(1)}s（提示詞） → ${words.length} tokens`);
  windows.push({from: start, to, words});
}
fs.rmSync(tmp, {recursive: true, force: true});
windows.sort((a, b) => a.from - b.from);
fs.writeFileSync(path.join(WORK, 'prompt-multi.json'), JSON.stringify(windows, null, 1));
console.log(`→ .zwork/love2000/prompt-multi.json（${windows.length} 個視窗）`);
for (const win of windows) {
  console.log(`\n[${win.from}-${win.to}] ` + win.words.map(w => `${w.s.toFixed(2)}:${w.w}`).join(' '));
}

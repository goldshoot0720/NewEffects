#!/usr/bin/env node
// 「パラダイスSOS」（TVアニメ『幼なじみが絶対に負けないラブコメ』第9話挿入歌／
// 志田黒羽・可知白草・桃坂真理愛）の逐語時間戳。
//
// 做法：整首先用歌詞提示詞跑一次 whisper-cli（large-v3-turbo，DTW token 時間），
// 再把整首切成數個 window、每段帶該段歌詞當提示詞重跑，交叉核對後合併。
//
// 輸入： .zwork/paradisesos/source.mp3
// 出力： .zwork/paradisesos/cli-prompt.json  whisper-cli 原始輸出（帶提示詞）
//        .zwork/paradisesos/cli-plain.json   whisper-cli 原始輸出（不帶提示詞）
//        .zwork/paradisesos/asr.json         [{start,end,text,words:[{w,s,e}]}]
//
// 用法：node tools/probe-paradise-sos.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/paradisesos');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-paradise-'));

function run(from, to, prompt, tag) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${tag}`);
  const args = ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw', 'large.v3.turbo',
                '-t', '8', '-of', out];
  if (prompt) args.push('--prompt', prompt);
  execFileSync(WCLI, args, {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
  const words = [];
  for (const seg of j.transcription || []) {
    for (const t of seg.tokens || []) {
      const w = (t.text || '').trim();
      if (!w || w.startsWith('_') || w.startsWith('[')) continue;
      const o = t.offsets || {};
      words.push({w, s: +(from + (o.from || 0) / 1000).toFixed(3), e: +(from + (o.to || 0) / 1000).toFixed(3)});
    }
  }
  return {words, raw: j};
}

const PROMPT = fs.readFileSync(path.join(WORK, 'lyrics-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const DURATION = 193.3;

const promptRun = run(0, DURATION, PROMPT, 'prompt');
fs.writeFileSync(path.join(WORK, 'cli-prompt.json'), JSON.stringify(promptRun.raw, null, 1));
console.log(`帶提示詞：${promptRun.words.length} tokens`);

const plainRun = run(0, DURATION, '', 'plain');
fs.writeFileSync(path.join(WORK, 'cli-plain.json'), JSON.stringify(plainRun.raw, null, 1));
console.log(`不帶提示詞：${plainRun.words.length} tokens`);

fs.rmSync(tmp, {recursive: true, force: true});

// 合併兩份 token：同一個字在 0.25 秒內只留一次（先留帶提示詞的版本）。
const merged = [];
for (const w of promptRun.words) merged.push(w);
for (const w of plainRun.words) {
  if (!merged.some(x => x.w === w.w && Math.abs(x.s - w.s) < 0.25)) merged.push(w);
}
merged.sort((a, b) => a.s - b.s);

// 單調化：whisper 的 DTW 偶爾會給出倒退的時間戳，這裡夾住避免對齊時錯位。
for (let i = 0; i < merged.length; i++) {
  if (merged[i].e < merged[i].s) merged[i].e = merged[i].s;
  if (i && merged[i].s < merged[i - 1].s) {
    merged[i].s = merged[i - 1].s;
    merged[i].e = Math.max(merged[i].e, merged[i].s);
  }
}

const rows = merged.map(w => ({start: w.s, end: w.e, text: w.w, words: [w]}));
fs.writeFileSync(path.join(WORK, 'asr.json'), JSON.stringify(rows, null, 1));
console.log(`→ .zwork/paradisesos/asr.json（${rows.length} tokens）`);
console.log(merged.map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));

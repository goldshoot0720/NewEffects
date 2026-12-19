#!/usr/bin/env node
// 「ラブレター」（YOASOBI）的逐字時間戳：whisper-cli large-v3-turbo（DTW token）。
//
// 使用者提供的是「カラオケ歌詞full」音檔（219 秒），整首帶歌詞提示詞跑一次、
// 不帶提示詞再跑一次，兩份 token 互相補洞（帶提示詞的版本比較不會幻聽，
// 不帶提示詞的版本在副歌重複處比較不會錯咬）。
//
// 輸入：.zwork/loveletter/source.mp3
// 輸出：.zwork/loveletter/asr-prompt.json、.zwork/loveletter/asr-plain.json
//
// 用法：node tools/probe-loveletter.mjs [prompt|plain]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/loveletter');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const mode = process.argv[2] || 'prompt';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-loveletter-'));

const PROMPT = fs.existsSync(path.join(WORK, 'prompt.txt'))
  ? fs.readFileSync(path.join(WORK, 'prompt.txt'), 'utf8').replace(/\s+/g, ' ').trim()
  : '';

function run(from, to, prompt) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  const args = ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw', 'large.v3.turbo', '-of', out];
  if (prompt) args.push('--prompt', prompt);
  execFileSync(WCLI, args, {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
  const words = [];
  for (const seg of j.transcription || []) {
    for (const t of seg.tokens || []) {
      const w = (t.text || '').trim();
      if (!w || w.startsWith('_')) continue;
      const o = t.offsets || {};
      words.push({w, s: +(from + (o.from || 0) / 1000).toFixed(3), e: +(from + (o.to || 0) / 1000).toFixed(3)});
    }
  }
  return words;
}

const from = Number(process.argv[3] || 0);
const to = Number(process.argv[4] || 219);
const words = run(from, to, mode === 'prompt' ? PROMPT : '');
fs.rmSync(tmp, {recursive: true, force: true});
const outFile = path.join(WORK, `asr-${mode}${from ? `-${from}` : ''}.json`);
fs.writeFileSync(outFile, JSON.stringify({note: `whisper-cli large-v3-turbo（DTW token）：${mode}`, words}, null, 1) + '\n');
console.log(`→ ${outFile}（${words.length} tokens）`);

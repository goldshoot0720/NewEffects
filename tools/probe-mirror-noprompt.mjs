#!/usr/bin/env node
// 「MIRROR」整首的不帶提示詞 ASR。
//
// 帶歌詞提示詞跑整首時，whisper 會在開頭把第一句重唱一次（幻聽）；
// 不帶提示詞的版本在開場比較準，但副歌與尾聲可能幻聽旁白。
// 兩份輸出一起看：主檔用這份，差異處再用提示詞版補。
//
// 輸入： .zwork/mirror/source.mp3
// 輸出： .zwork/mirror/asr-noprompt.json
//
// 用法：node tools/probe-mirror-noprompt.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/mirror');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-mirror-np-'));
const wav = path.join(tmp, 'w.wav');
execFileSync(FFMPEG, ['-v', 'error', '-y', '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
const out = path.join(tmp, 'o');
execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw', 'large.v3.turbo',
                    '-t', '8', '-of', out], {stdio: ['ignore', 'ignore', 'pipe']});
const j = JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
fs.rmSync(tmp, {recursive: true, force: true});

const words = [];
for (const seg of j.transcription || []) {
  for (const t of seg.tokens || []) {
    const w = (t.text || '').trim();
    if (!w || w.startsWith('_') || w.startsWith('[')) continue;
    const o = t.offsets || {};
    words.push({w, s: +(o.from / 1000).toFixed(3), e: +(o.to / 1000).toFixed(3)});
  }
}
fs.writeFileSync(path.join(WORK, 'asr-noprompt.json'), JSON.stringify(words.map(w => ({
  start: w.s, end: w.e, text: w.w, words: [w],
})), null, 1));
console.log(`→ .zwork/mirror/asr-noprompt.json（${words.length} tokens）`);
console.log(words.map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));

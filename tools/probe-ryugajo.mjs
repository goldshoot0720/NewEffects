#!/usr/bin/env node
// 「微かな密かな確かなミライ」（スフィア／TVアニメ「龍ヶ嬢七々々の埋蔵金」ED）
// 的逐語時間戳。
//
// 做法：整首（或分段視窗）跑 whisper-cli（large.v3-turbo，DTW token 時間）。
// 這首帶歌詞提示詞時 whisper 反而開始幻聽（「ご視聴ありがとうございました」「
// 次回予告」），不帶提示詞才逐句轉得準，所以這裡預設不帶提示詞。
//
// 輸入： .zwork/ryugajo/source.mp3
// 輸出： .zwork/ryugajo/cli.json   whisper-cli 的原始輸出
//        .zwork/ryugajo/asr.json   逐字（token）時間戳
//
// 用法：node tools/probe-ryugajo.mjs [--windows]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/ryugajo');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const TOTAL = 286.29;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-ryugajo-'));

function run(from, to) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw',
                      'large.v3.turbo', '-t', '8', '-of', out],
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

// 整首一次跑完時 whisper 會整段幻聽（「作詞・作曲・編曲」反覆出現），
// 所以改成每 15 秒開一個 30 秒視窗，逐窗各自轉寫，再由 tools/build-ryugajo-fill.mjs
// 取中位數合併（與 tools/consensus-ameagari-asr.py 同一套做法）。
const CHUNK = 30, STEP = 15;
const windows = [];
for (let start = 0; start < TOTAL; start += STEP) {
  windows.push([start, Math.min(TOTAL, start + CHUNK)]);
}

const all = [];
for (const [from, to] of windows) {
  const {words, raw} = run(from, to);
  console.log(`  ${from}-${to.toFixed(1)}s → ${words.length} tokens`);
  fs.writeFileSync(path.join(WORK, `cli-${from}.json`), JSON.stringify(raw, null, 1));
  all.push({from, to, words});
}
fs.rmSync(tmp, {recursive: true, force: true});

fs.writeFileSync(path.join(WORK, 'asr-multi.json'), JSON.stringify(all, null, 1));
console.log(`→ .zwork/ryugajo/asr-multi.json（${all.length} 個視窗）`);

#!/usr/bin/env node
// 「ぴてぃぱてぃサバイバード」（さばげぶっ！ED）の区間確認。
// 整首の ASR は速いラッパーで聞き違えるので、曖昧な区間だけ窓切って聞き直す。
// 歌詞プロンプトは付けない（付けるとプロンプトの文言を先に歌ったようになる）。
//
// 入力： .zwork/sabagebu/source.wav
// 出力： .zwork/sabagebu/probe.json
//
// 用法：node tools/probe-sabagebu.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/sabagebu');
const AUDIO = path.join(WORK, 'source.wav');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

// [窓の開始, 窓の終了, 見たいもの]
const WINDOWS = [
  [86, 100, 'Search and hit! の後と「ヘーいアイちょうだい？」まで'],
  [158, 192, '「総員準備せよ〜」與最後的高潮段'],
  [226, 245, '尾聲與最後一句'],
  [40, 70, '「喝！」與中段的間奏口'],
  [110, 135, '「ときめきなんて初めてだ」段'],
];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-sabagebu-'));
const out = [];

for (const [from, to, note] of WINDOWS) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const o = path.join(tmp, `o${from}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw',
                      'large.v3.turbo', '-t', '8', '-of', o], {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(o + '.json', 'utf8'));
  const segs = [];
  for (const seg of j.transcription || []) {
    const t = (seg.text || '').trim();
    if (!t) continue;
    segs.push({s: +(from + seg.offsets.from / 1000).toFixed(2),
               e: +(from + seg.offsets.to / 1000).toFixed(2), text: t});
  }
  console.log(`\n=== ${from}-${to}s  ${note}`);
  for (const s of segs) console.log(`  ${s.s.toFixed(2)}-${s.e.toFixed(2)}  ${s.text}`);
  out.push({from, to, note, segs});
}

fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'probe.json'), JSON.stringify(out, null, 1));
console.log('\n→ .zwork/sabagebu/probe.json');

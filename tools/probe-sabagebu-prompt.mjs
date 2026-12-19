#!/usr/bin/env node
// 「ぴてぃぱてぃサバイバード」の要所だけ、歌詞をプロンプトにして聞き直す。
// プロンプトを]hearingがあると先に歌ったようになるので、窓を絞って使う。
// 出力：无き模式和 no-prompt 版を突き合わせて判断する。
//
// 入力： .zwork/sabagebu/source.wav
// 出力： .zwork/sabagebu/probe-prompt.json
//
// 用法：node tools/probe-sabagebu-prompt.mjs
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

// [窓の開始, 窓の終了, プロンプト, 見たいもの]
const WINDOWS = [
  [0, 8, 'サバイバルしとけっ 地獄に仏の快感さ', '冒頭の二句'],
  [16, 24, 'じゃんじゃんじゃじゃん！ 前進 Touch and go!', '最初の Touch and go!'],
  [22, 30, 'おーい ナンなんだ？ 歓迎ですよじゃあバイバイ ナンなんだよ！ 森羅万象？', '第２段落の冒頭'],
  [142, 155, '全自分前進 どっち行こう？ Touch and go!', '中間の Touch and go!'],
  [228, 240, '全自分前進 どっち行こう？ Touch and go!', '終盤の Touch and go!'],
];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-sabagebu-p-'));
const out = [];

for (const [from, to, prompt, note] of WINDOWS) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const o = path.join(tmp, `o${from}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw',
                      'large.v3.turbo', '-t', '8', '-of', o, '--prompt', prompt],
               {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(o + '.json', 'utf8'));
  const segs = [];
  for (const seg of j.transcription || []) {
    const t = (seg.text || '').trim();
    if (!t) continue;
    segs.push({s: +(from + seg.offsets.from / 1000).toFixed(2),
               e: +(from + seg.offsets.to / 1000).toFixed(2), text: t});
  }
  console.log(`\n=== ${from}-${to}s  ${note}\n    prompt: ${prompt}`);
  for (const s of segs) console.log(`  ${s.s.toFixed(2)}-${s.e.toFixed(2)}  ${s.text}`);
  out.push({from, to, prompt, note, segs});
}

fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'probe-prompt.json'), JSON.stringify(out, null, 1));
console.log('\n→ .zwork/sabagebu/probe-prompt.json');

#!/usr/bin/env node
// 「MIRROR」的語音段落（silero VAD + whisper）檢查，用來獨立驗證人聲落在哪幾段。
//
// 帶歌詞提示詞跑整首時，whisper 會在開場把第一句重唱一次；不帶提示詞時，
// 又會在間奏處漂移。這裡改用 VAD 先切出人聲段落，再看每段的前後界線，
// 確認每句歌詞該落在哪個時間窗。
//
// 輸入： .zwork/mirror/source.mp3
// 輸出： .zwork/mirror/vad.json   每段的前訖與文字
//
// 用法：node tools/probe-mirror-vad.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/mirror');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const VADMODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-silero-v5.1.2.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-mirror-vad-'));
const wav = path.join(tmp, 'w.wav');
execFileSync(FFMPEG, ['-v', 'error', '-y', '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
const out = path.join(tmp, 'o');
execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np',
                    '--vad', '-vm', VADMODEL, '-vt', '0.35', '-vspd', '150', '-vsd', '120',
                    '-t', '8', '-of', out], {stdio: ['ignore', 'ignore', 'pipe']});
const j = JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
fs.rmSync(tmp, {recursive: true, force: true});

const segs = (j.transcription || []).map(s => ({
  start: +((s.offsets?.from ?? 0) / 1000).toFixed(2),
  end: +((s.offsets?.to ?? 0) / 1000).toFixed(2),
  text: (s.text || '').trim(),
}));
fs.writeFileSync(path.join(WORK, 'vad.json'), JSON.stringify(segs, null, 1));
console.log(`→ .zwork/mirror/vad.json（${segs.length} 段）`);
for (const s of segs) console.log(`${s.start.toFixed(2).padStart(7)} → ${s.end.toFixed(2).padStart(7)}  ${s.text}`);

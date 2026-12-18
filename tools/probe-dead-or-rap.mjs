#!/usr/bin/env node
// 「DEAD or RAP!!!」（フランシュシュ／TVアニメ『ゾンビランドサガ』劇中歌）的語音區段（silero VAD）。
//
// 用法：node tools/probe-dead-or-rap.mjs
// 輸出： .zwork/dead-or-rap/vad.json   每段的前訖與文字
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/dead-or-rap');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const VADMODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-silero-v5.1.2.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-dead-or-rap-vad-'));
const wav = path.join(tmp, 'w.wav');
execFileSync(FFMPEG, ['-v', 'error', '-y', '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
const out = path.join(tmp, 'o');
execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np',
                    '--vad', '-vm', VADMODEL, '-vt', '0.35', '-vspd', '150', '-vsd', '120',
                    '-t', '8', '-of', out], {stdio: ['ignore', 'ignore', 'pipe']});
const j = JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
const segs = (j.transcription || []).map(s => ({
  start: +(s.offsets?.from / 1000).toFixed(3),
  end: +(s.offsets?.to / 1000).toFixed(3),
  text: (s.text || '').trim(),
}));
fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'vad.json'), JSON.stringify(segs, null, 1));
console.log(`→ .zwork/dead-or-rap/vad.json（${segs.length} 段）`);
for (const s of segs) console.log(`${s.start.toFixed(2).padStart(7)} → ${s.end.toFixed(2).padStart(7)}  ${s.text}`);

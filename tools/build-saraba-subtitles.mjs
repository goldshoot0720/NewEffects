#!/usr/bin/env node
// 「さらば」（キンモクセイ／長瀬有花カバー）の中日雙語字幕。
// 時間軸直接取自逐字填色JSON（assets/ref/atashinchi/saraba.json），
// 歌詞日文與中文分別來自 lyrics-ja.txt / lyrics-zh.txt。
//
// 用法：node tools/build-saraba-subtitles.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(root, 'assets/ref/atashinchi');

const fill = JSON.parse(fs.readFileSync(path.join(REF, 'saraba.json'), 'utf8'));
const ja = fs.readFileSync(path.join(REF, 'lyrics-ja.txt'), 'utf8').split(/\r?\n/).filter(l => l.trim());
const zh = fs.readFileSync(path.join(REF, 'lyrics-zh.txt'), 'utf8').split(/\r?\n/).filter(l => l.trim());
if (ja.length !== zh.length) throw Error(`日文 ${ja.length} 行與中文 ${zh.length} 行不一致`);
if (fill.lines.length !== ja.length) throw Error(`填色 ${fill.lines.length} 句與歌詞 ${ja.length} 行不一致`);

const stamp = s => {
  const ms = Math.round(s * 1000);
  const h = String(Math.floor(ms / 3600000)).padStart(2, '0');
  const m = String(Math.floor(ms / 60000) % 60).padStart(2, '0');
  const sec = String(Math.floor(ms / 1000) % 60).padStart(2, '0');
  return `${h}:${m}:${sec},${String(ms % 1000).padStart(3, '0')}`;
};

const blocks = fill.lines.map((line, i) =>
  `${i + 1}\n${stamp(line.start)} --> ${stamp(line.end)}\n${ja[i]}\n${zh[i]}`);
fs.writeFileSync(path.join(root, 'subtitles', 'saraba.srt'), blocks.join('\n\n') + '\n');
console.log(`→ subtitles/saraba.srt（${blocks.length} 句）`);

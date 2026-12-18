#!/usr/bin/env node
// 「優しさの理由」（ChouCho／TVアニメ「氷菓」OP1）的逐字填色時間軸與日中雙語字幕。
//
// 時間軸來源：tools/probe-asr.mjs（whisper-cli 多視窗逐字）與
// tools/probe-yasashisa-prompt.mjs（帶歌詞提示詞的視窗，開場前奏那一句靠它），
// 兩者合併後由 tools/consensus-yasashisa-lines.py 逐字取中位數。
//
// 輸入： assets/ref/kotenbu/yasashisa-ja.txt   日文原文（官方影片字幕）
//        assets/ref/kotenbu/yasashisa-zh.txt   繁中翻譯
//        .zwork/yasashisa/lines-times.json    逐字共識時間
// 輸出： assets/ref/kotenbu/yasashisa.json     逐字填色時間軸
//        subtitles/yasashisa-no-riyuu.srt     日中雙語字幕
//
// 用法：node tools/build-yasashisa-fill.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(root, 'assets/ref/kotenbu');
const WORK = path.join(root, '.zwork/yasashisa');
const FILL = path.join(REF, 'yasashisa.json');
const SRT = path.join(root, 'subtitles/yasashisa-no-riyuu.srt');
const TITLE = '優しさの理由';

const LEAD = 0.20;   // 歌詞卡比人聲早 0.2 秒上卡
const TAIL = 0.45;   // 唱完後歌詞卡再多留 0.45 秒

// pv.js 的 SKIP_FILL：空白與標點不填色，也不占時間。
const SKIP = /[\s\p{P}\p{S}]/u;
const charsOf = s => [...s].filter(c => !SKIP.test(c));

const ja = fs.readFileSync(path.join(REF, 'yasashisa-ja.txt'), 'utf8').split('\n').filter(l => l.trim());
const zh = fs.readFileSync(path.join(REF, 'yasashisa-zh.txt'), 'utf8').split('\n').filter(l => l.trim());
if (ja.length !== zh.length) throw new Error(`翻譯 ${zh.length} 行，歌詞 ${ja.length} 行`);

// 共識時間是整首歌逐字排的，只有對上的字才有；用 'i' 找回每句的字。
const times = JSON.parse(fs.readFileSync(path.join(WORK, 'lines-times.json'), 'utf8'));
const consensus = times.chars || [];
const rough = times.rough || [];
const byIndex = new Map(consensus.map(row => [row.i, row]));
const byLine = [];
let cursor = 0;
for (const line of ja) {
  const n = charsOf(line).length;
  byLine.push(Array.from({length: n}, (_, k) => byIndex.get(cursor + k) || null));
  cursor += n;
}

const lines = [];
for (let i = 0; i < ja.length; i++) {
  const chars = charsOf(ja[i]);
  const cons = byLine[i] || [];
  const win = rough[i] ? [rough[i].start, rough[i].end] : null;

  // 共識時間缺的就用前後的字內插。
  const times = [];
  for (let k = 0; k < chars.length; k++) {
    times.push(cons[k] ? [cons[k].s, cons[k].e] : null);
  }
  for (let k = 0; k < times.length; k++) {
    if (times[k]) continue;
    let prev = null;
    for (let j = k - 1; j >= 0; j--) if (times[j]) { prev = times[j]; break; }
    let next = null;
    for (let j = k + 1; j < times.length; j++) if (times[j]) { next = times[j]; break; }
    const a = prev ? prev[1] : (win ? win[0] : 0);
    const b = next ? next[0] : (win ? win[1] : a + 0.4 * (times.length - k));
    times[k] = [a, Math.max(a + 0.02, b)];
  }

  // 時間不可倒退，尾端收成下一個字的開頭。
  for (let k = 1; k < times.length; k++) {
    if (times[k][0] < times[k - 1][0]) times[k][0] = times[k - 1][0];
    times[k - 1][1] = Math.min(times[k - 1][1], times[k][0]);
  }
  for (const t of times) if (t[1] <= t[0]) t[1] = t[0] + 0.02;

  const start = times[0][0];
  const end = times[times.length - 1][1];
  const span = Math.max(0.05, end - start);

  // 中文填色跟著主句的進度走。
  const zhChars = charsOf(zh[i]);
  const z = zhChars.map((_, k) => {
    const s = start + span * (k / zhChars.length);
    const e = start + span * ((k + 1) / zhChars.length);
    return [round(s), round(e)];
  });

  lines.push({i, jp: ja[i], start: round(start), end: round(end),
              t: times.map(([s, e]) => [round(s), round(e)]), z});
}

function round(v) { return Math.round(v * 1000) / 1000; }

fs.writeFileSync(FILL, JSON.stringify({
  song: TITLE,
  note: '依這份錄音對齊日文音素；中文填色隨主句進度，缺字處在句內插值。',
  lines,
}, null, 1) + '\n');

// 字幕：每段第一行日文、第二行繁中；字幕比人聲早 0.2 秒上卡，填色仍從第一個字起唱。
const ts = t => {
  const ms = Math.round(Math.max(0, t) * 1000);
  return `${String(Math.floor(ms / 3600000)).padStart(2, '0')}:${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
};
let prevEnd = 0;
const blocks = lines.map((line, i) => {
  const start = Math.max(prevEnd, line.start - LEAD);
  const next = lines[i + 1] ? lines[i + 1].start : line.end + 1.0;
  let end = Math.min(next - 0.05, line.end + TAIL);
  if (end <= start + 0.3) end = start + 0.9;
  prevEnd = end;
  return `${i + 1}\n${ts(start)} --> ${ts(end)}\n${line.jp}\n${zh[i]}`;
});
fs.writeFileSync(SRT, blocks.join('\n\n') + '\n');

for (const line of lines) {
  console.log(`${String(line.i + 1).padStart(3)} ${line.start.toFixed(2).padStart(7)} ${line.end.toFixed(2).padStart(7)} ${line.jp}`);
}
console.log(`\n→ ${path.relative(root, FILL)} / ${path.relative(root, SRT)}（${lines.length} 句）`);

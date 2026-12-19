#!/usr/bin/env node
// 把 tools/probe-atsuku.mjs 跑出來的多視窗 token 合併成一條時間有序的粗時間軸。
//
// 每 15 秒開一個 30 秒視窗，所以相鄰視窗有 15 秒重疊；重疊區的字會被後來的視窗
// 再講一次，這裡只留第一次出現的，時間順序才不會亂。
//
// 輸入： .zwork/atsuku/asr-multi.json
// 輸出： .zwork/atsuku/asr-merged.json   faster-whisper 格式
//
// 用法：node tools/merge-atsuku-asr.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/atsuku');

const windows = JSON.parse(fs.readFileSync(path.join(WORK, 'asr-multi.json'), 'utf8'));
const merged = [];
for (const win of windows) {
  for (const w of win.words || []) {
    const dup = merged.some(m => Math.abs(m.s - w.s) < 0.12);
    if (dup) continue;
    merged.push(w);
  }
}
merged.sort((a, b) => a.s - b.s);

// 0–30 秒是前奏，whisper 在那裡幻聽出「作詞・作曲・編曲」，把第一句蓋掉了；
// 25–34 秒另外開一個窄視窗重跑（cli-head.json），把這段換回真的歌詞。
const HEAD_FROM = 22, HEAD_LO = 24.5, HEAD_HI = 34.0;
const head = JSON.parse(fs.readFileSync(path.join(WORK, 'cli-head.json'), 'utf8'));
const headWords = [];
for (const seg of head.transcription || []) {
  for (const t of seg.tokens || []) {
    const w = (t.text || '').trim();
    const o = t.offsets || {};
    if (!w || w.startsWith('_') || w.startsWith('[')) continue;
    if (o.from == null || o.to == null) continue;
    const s = HEAD_FROM + o.from / 1000, e = HEAD_FROM + o.to / 1000;
    if (s < HEAD_LO || e > HEAD_HI) continue;   // 前奏那段的幻聽不要
    headWords.push({w, s: +s.toFixed(3), e: +e.toFixed(3)});
  }
}
if (headWords.length) {
  const kept = merged.filter(m => m.s > HEAD_HI);   // 前奏的幻聽整段丟掉
  merged.length = 0;
  merged.push(...kept, ...headWords);
  merged.sort((a, b) => a.s - b.s);
  console.log(`→ 換上頭部窄視窗 ${headWords.length} tokens（${HEAD_LO}–${HEAD_HI}s）`);
}

fs.writeFileSync(path.join(WORK, 'asr-merged.json'), JSON.stringify(merged.map(w => ({
  start: w.s, end: w.e, text: w.w, words: [w],
})), null, 1));
console.log(`→ .zwork/atsuku/asr-merged.json（${merged.length} tokens / ${windows.length} 視窗）`);
console.log(merged.map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));

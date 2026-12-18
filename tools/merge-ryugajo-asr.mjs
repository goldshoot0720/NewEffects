#!/usr/bin/env node
// 把 tools/probe-ryugajo.mjs 跑出來的多視窗 token 合併成一條時間有序的粗時間軸。
//
// 每 15 秒開一個 30 秒視窗，所以相鄰視窗有 15 秒重疊；重疊區的字會被後來的視窗
// 再講一次，這裡只留第一次出現的，時間順序才不會亂。
//
// 輸入： .zwork/ryugajo/asr-multi.json
// 輸出： .zwork/ryugajo/asr-merged.json   faster-whisper 格式
//
// 用法：node tools/merge-ryugajo-asr.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/ryugajo');

// 用法：node tools/merge-ryugajo-asr.mjs [asr-multi.json]
const src = process.argv[2] || 'asr-multi.json';
const windows = JSON.parse(fs.readFileSync(path.join(WORK, src), 'utf8'));
const merged = [];
for (const win of windows) {
  for (const w of win.words || []) {
    const dup = merged.some(m => Math.abs(m.s - w.s) < 0.12);
    if (dup) continue;
    merged.push(w);
  }
}
merged.sort((a, b) => a.s - b.s);

fs.writeFileSync(path.join(WORK, 'asr-merged.json'), JSON.stringify(merged.map(w => ({
  start: w.s, end: w.e, text: w.w, words: [w],
})), null, 1));
console.log(`→ .zwork/ryugajo/asr-merged.json（${merged.length} tokens / ${windows.length} 視窗，來源 ${src}）`);
console.log(merged.slice(0, 24).map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));

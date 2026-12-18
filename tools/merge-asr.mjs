#!/usr/bin/env node
// 把 tools/probe-asr.mjs 跑出來的多視窗 token 合併成一條時間有序的粗時間軸。
//
// 每 15 秒開一個 30 秒視窗，所以相鄰視窗有 15 秒重疊；重疊區的字會被後來的視窗
// 再講一次，這裡只留第一次出現的，時間順序才不會亂。
//
// 用法：node tools/merge-asr.mjs <slug>
// 輸入： .zwork/<slug>/asr-multi.json
// 輸出： .zwork/<slug>/asr-merged.json   faster-whisper 格式
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const slug = process.argv[2];
if (!slug) throw new Error('用法：node tools/merge-asr.mjs <slug>');
const WORK = path.join(root, '.zwork', slug);

const windows = JSON.parse(fs.readFileSync(path.join(WORK, 'asr-multi.json'), 'utf8'));

// 每個 token 記住它來自哪個視窗，以及它離視窗邊緣多遠（margin 越大代表越靠近視窗中央、
// 上下文越完整）。重疊區會被兩個視窗各講一次，靠 margin 挑比較可信的那個。
const instances = [];
windows.forEach((win, wi) => {
  for (const w of win.words || []) {
    const margin = Math.min(w.s - win.from, win.to - w.e);
    instances.push({...w, wi, margin});
  }
});
instances.sort((a, b) => a.s - b.s || b.margin - a.margin);

const merged = [];
for (const inst of instances) {
  const dup = merged.find(m => m.wi !== inst.wi && m.w === inst.w &&
                              Math.abs(m.s - inst.s) <= 0.75 && Math.abs(m.e - inst.e) <= 0.75);
  if (!dup) { merged.push(inst); continue; }
  if (inst.margin > dup.margin) {
    merged[merged.indexOf(dup)] = inst;   // 換成離視窗邊緣更遠的那份
  }
}
merged.sort((a, b) => a.s - b.s);
const dropped = instances.length - merged.length;

fs.writeFileSync(path.join(WORK, 'asr-merged.json'), JSON.stringify(merged.map(w => ({
  start: w.s, end: w.e, text: w.w, words: [w],
})), null, 1));
console.log(`→ .zwork/${slug}/asr-merged.json（${merged.length} tokens / ${windows.length} 視窗，去掉重疊重複 ${dropped}）`);
console.log(merged.map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));

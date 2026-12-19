#!/usr/bin/env node
// 把 tools/probe-satsubatsu.mjs 跑出來的多視窗 token 合併成一條時間有序的粗時間軸。
//
// 每 15 秒開一個 30 秒視窗，所以相鄰視窗有 15 秒重疊；重疊區的字會被後來的視窗
// 再講一次，這裡只留第一次出現的，時間順序才不會亂。
//
// 輸入： .zwork/ansatsu/asr-multi.json
//        .zwork/ansatsu/asr-prompt-multi.json
// 輸出： .zwork/ansatsu/asr-merged.json         無提示詞那輪
//        .zwork/ansatsu/asr-prompt-merged.json   帶提示詞那輪
//
// 用法：node tools/merge-satsubatsu-asr.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/ansatsu');

function merge(file, out) {
  const windows = JSON.parse(fs.readFileSync(path.join(WORK, file), 'utf8'));
  const merged = [];
  for (const win of windows) {
    for (const w of win.words || []) {
      const dup = merged.some(m => Math.abs(m.s - w.s) < 0.12);
      if (dup) continue;
      merged.push(w);
    }
  }
  merged.sort((a, b) => a.s - b.s);
  fs.writeFileSync(path.join(WORK, out),
    JSON.stringify(merged.map(w => ({start: w.s, end: w.e, text: w.w, words: [w]})), null, 1));
  console.log(`→ .zwork/ansatsu/${out}（${merged.length} tokens / ${windows.length} 視窗）`);
  return merged;
}

const plain = merge('asr-multi.json', 'asr-merged.json');
const prompted = merge('asr-prompt-multi.json', 'asr-prompt-merged.json');
console.log('\n無提示詞：' + plain.map(w => w.w).join(' '));
console.log('\n帶提示詞：' + prompted.map(w => w.w).join(' '));

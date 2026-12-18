#!/usr/bin/env node
// 把精準補測（fine-*.json）與切窗 ASR（asr-multi.json）的 token 合併成一條時間有序的時間軸。
//
// 補測的視窗比較小，換句處的 token 位置比較準，所以先放補測、同一時間點只留一次，
// 切窗的粗 token 再補上補測沒覆蓋到的段落。
//
// 輸入： .zwork/dead-or-rap/fine-*.json、.zwork/dead-or-rap/asr-multi.json
// 輸出： .zwork/dead-or-rap/asr-merged.json   [{s, e, w}]
//
// 用法：node tools/merge-dead-or-rap-asr.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/dead-or-rap');

const merged = [];
const push = w => {
  if (merged.some(m => Math.abs(m.s - w.s) < 0.12)) return;
  merged.push(w);
};

const fine = fs.readdirSync(WORK).filter(f => /^fine-\d+\.json$/.test(f)).sort((a, b) => +a.match(/\d+/)[0] - +b.match(/\d+/)[0]);
for (const file of fine) {
  for (const w of JSON.parse(fs.readFileSync(path.join(WORK, file), 'utf8')).words || []) push(w);
}

const windows = JSON.parse(fs.readFileSync(path.join(WORK, 'asr-multi.json'), 'utf8'));
for (const win of windows) for (const w of win.words || []) push(w);

merged.sort((a, b) => a.s - b.s);
fs.writeFileSync(path.join(WORK, 'asr-merged.json'), JSON.stringify(merged, null, 1));
console.log(`→ .zwork/dead-or-rap/asr-merged.json（${merged.length} tokens；補測 ${fine.length} 段）`);

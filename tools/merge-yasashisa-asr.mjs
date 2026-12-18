#!/usr/bin/env node
// 「優しさの理由」把兩份 ASR 合併成一份逐字時間軸。
//
// 來源：
//   .zwork/yasashisa/asr-merged.json    tools/probe-asr.mjs 的多視窗結果
//   .zwork/yasashisa/prompt-multi.json  tools/probe-yasashisa-prompt.mjs 帶歌詞提示詞的結果
//
// 不帶提示詞時，開場前奏被幻聽成「作詞・作曲・編曲 初音ミク」，第一句整句沒認出來；
// 帶提示詞的視窗補上第一句，但空白處又幻聽出「ご視聴ありがとうございました」。
// 兩邊都過濾掉這些幻聽字，再以時間重疊判定去重。
//
// 輸出： .zwork/yasashisa/asr-combined.json   faster-whisper 格式
//
// 用法：node tools/merge-yasashisa-asr.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/yasashisa');

// whisper 在沒有歌聲的地方常幻聽出這幾個字；歌詞裡不會出現，直接丟掉。
const JUNK = new Set(['ご', '視', '聴', 'ありがとうございました', '初音ミク',
                      '作', '詞', '編', '曲', '・', '。', '、',
                      '初', '次', '回', '告', '音', 'ミ', 'ク', 'バ', 'ス', 'me']);

// 歌詞裡出現過的字：不在其中的 token 都是幻聽。
const lyricChars = new Set(
  fs.readFileSync(path.join(root, 'assets/ref/kotenbu/yasashisa-ja.txt'), 'utf8')
    .replace(/[\s、。,.!?！？「」『』（）()]/g, ''));

const plain = JSON.parse(fs.readFileSync(path.join(WORK, 'asr-merged.json'), 'utf8'));
const prompt = JSON.parse(fs.readFileSync(path.join(WORK, 'prompt-multi.json'), 'utf8'));

const usable = (w) => !JUNK.has(w.w) && [...w.w].every(c => lyricChars.has(c));

// 帶提示詞的視窗裡，只有詞夠密的才採用：詞少的那些視窗整段都是幻聽。
const dense = prompt.filter(w => w.words.filter(usable).length >= 20);

const words = [];
for (const seg of plain) {
  for (const w of seg.words || []) {
    if (!usable(w)) continue;
    if (dense.some(win => w.s >= win.from - .5 && w.s <= win.to)) continue;
    words.push({...w, src: 'plain'});
  }
}
for (const win of dense) {
  for (const w of win.words || []) {
    if (usable(w)) words.push({...w, src: 'prompt'});
  }
}

// 同一個字在同一時間出現兩次時，留帶提示詞的那筆（它知道歌詞怎麼唱）。
const kept = [];
for (const w of words) {
  const dup = kept.find(k => k.w === w.w && Math.abs(k.s - w.s) <= 0.3 && Math.abs(k.e - w.e) <= 0.3);
  if (!dup) { kept.push(w); continue; }
  if (w.src === 'prompt') kept[kept.indexOf(dup)] = w;
}
kept.sort((a, b) => a.s - b.s);

const out = kept.map(w => ({
  start: w.s, end: w.e, text: w.w,
  words: [{w: w.w, s: w.s, e: w.e}],
}));
fs.writeFileSync(path.join(WORK, 'asr-combined.json'), JSON.stringify(out, null, 1));
console.log(`→ .zwork/yasashisa/asr-combined.json（${out.length} tokens）`);
console.log(out.map(w => `${w.start.toFixed(2)} ${w.text}`).join(' | '));

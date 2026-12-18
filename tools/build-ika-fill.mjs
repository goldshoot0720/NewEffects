#!/usr/bin/env node
// 「イカの魂無駄にはしない～小島食品工場株式会社社歌～」（小島食品工場スタッフ／
// TVアニメ「ゾンビランドサガ リベンジ」第1話挿入歌）的逐字填色時間軸與中日雙語字幕。
//
// 時間軸來源：tools/probe-ika.mjs（whisper-cli 多視窗逐字）→ tools/merge-ika-asr.mjs
// → tools/consensus-zls-asr.py（各視窗各自對到歌詞，逐字取中位數）
// → tools/build-fill.py（整首歌一次 Levenshtein 對齊）。
//
// 這首歌要自己收拾的地方（下面的 PATCH 逐字寫死，數字取自 .zwork/ika/asr-merged.json
// 的原始 token）：
//  1. 第二句「これでもかつてほど味が出る」唱的是「これでも噛むほど」，
//     whisper 聽成「噛 む」，對不上歌詞的「か っ て」，整句退成平均分配。
//  2. 「ホントにね」被聽成「本当にね」、「小島食品工場」被聽成「こ じ ま」、
//     「訳」改成「わけ」也對不上，這幾句都要手動排。
//  3. 「あぁ」的「ぁ」被聽成「あ」、「炙って」的「炙」被聽成「サヨ」。
//  4. 第一句「イカの魂」附近的相鄰視窗重疊，時間會往前跳半秒。
//  5. 最後一句「おお おお」是歌末的吆喝，沒有文字，whisper 只會幻聽，整句手寫。
//
// 輸入： assets/ref/zls/ika-ja.txt    官方日文歌詞（歌ネット／avex）
//        assets/ref/zls/ika-zh.txt    繁中翻譯，逐行對應
//        .zwork/ika/asr-consensus.json  共識時間軸
// 輸出： assets/ref/zls/ika-no-tamashii.json   逐字填色時間軸
//        subtitles/ika-no-tamashii.srt         日中雙語字幕
//
// 用法：node tools/build-ika-fill.mjs
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(root, 'assets/ref/zls');
const WORK = path.join(root, '.zwork/ika');
const FILL = path.join(REF, 'ika-no-tamashii.json');
const SRT = path.join(root, 'subtitles/ika-no-tamashii.srt');
const TITLE = 'イカの魂無駄にはしない～小島食品工場株式会社社歌～';

const LEAD = 0.20;   // 歌詞卡比人聲早 0.2 秒上卡
const TAIL = 0.45;   // 唱完後歌詞卡再多留 0.45 秒

const ja = fs.readFileSync(path.join(REF, 'ika-ja.txt'), 'utf8').split('\n').filter(l => l.trim());
const zh = fs.readFileSync(path.join(REF, 'ika-zh.txt'), 'utf8').split('\n').filter(l => l.trim());
if (ja.length !== zh.length) throw new Error(`翻譯 ${zh.length} 行，歌詞 ${ja.length} 行`);

const py = process.env.PYTHON || 'python3';
execFileSync(py, [
  path.join(root, 'tools/build-fill.py'),
  path.join(REF, 'ika-ja.txt'),
  path.join(REF, 'ika-zh.txt'),
  path.join(WORK, 'asr-consensus.json'),
  path.join(WORK, 'fill-base.json'),
  path.join(WORK, 'rough.srt'),
  TITLE,
], {stdio: 'inherit'});

// 逐字時間需要人工收拾的句子。每一格對應一句裡唱出來的一個字（依先後順序）。
const PATCH = {
  // 2 これでもかつてほど味が出る：唱的是「これでも噛むほど」，whisper 聽成「噛 む」。
  1: [[7.60, 7.68], [7.68, 7.76], [7.76, 7.98], [7.98, 8.20], [8.20, 8.45], [8.45, 8.70],
      [8.70, 8.95], [9.20, 9.45], [9.45, 9.70], [9.70, 9.95], [9.95, 10.20], [10.20, 10.45],
      [10.45, 10.74]],
  // 4 あぁ 憧れる：「ぁ」被聽成「あ」，而且「憧」拖得很長。
  3: [[14.18, 14.47], [14.47, 14.77], [14.77, 16.25], [16.25, 16.70], [16.70, 17.26]],
  // 7 イカの魂無駄にはしない：相鄰視窗重疊，整句往前跳了半秒；「魂」是拖長的音。
  6: [[31.22, 31.69], [31.69, 31.95], [31.95, 32.63], [32.63, 34.04], [34.04, 34.37],
      [34.37, 35.73], [35.73, 36.05], [36.05, 36.64], [36.64, 37.09], [37.09, 37.55],
      [37.55, 38.02]],
  // 8 だけどもね ホントにね：「ホント」被聽成「本当」。
  7: [[38.02, 38.30], [38.30, 38.56], [38.56, 38.90], [38.90, 39.81], [39.81, 40.19],
      [40.19, 40.60], [40.60, 41.00], [41.00, 41.32], [41.32, 41.82], [41.82, 42.38]],
  // 13 あぁ ないけれど：「ぁ」被聽成「あ」。
  12: [[56.18, 56.50], [56.50, 56.90], [57.18, 57.68], [57.68, 58.18], [58.18, 58.50],
       [58.50, 59.18], [59.18, 59.70]],
  // 17 I LOVE さきいか：「LOVE」是一個英文詞，被聽成「love you」。
  16: [[72.85, 73.28], [73.28, 73.85], [73.85, 74.30], [74.30, 74.70], [74.70, 75.24],
       [75.24, 75.60], [75.60, 76.00], [76.00, 76.50], [76.50, 77.18]],
  // 18 小島食品工場：「小島」被聽成「こ じ ま」。
  17: [[77.00, 77.40], [77.40, 78.60], [78.60, 79.47], [79.47, 80.34], [80.34, 81.21],
       [81.21, 82.18]],
  // 19 おお おお：歌末的吆喝，官方歌詞表沒有這行，聲音在 82.3～86.3 秒。
  18: [[82.30, 83.30], [83.30, 84.30], [84.30, 85.30], [85.30, 86.30]],
};

const doc = JSON.parse(fs.readFileSync(path.join(WORK, 'fill-base.json'), 'utf8'));
doc.song = TITLE;
doc.note = '依 avex 正式音源對齊日文音素；中文填色隨主句進度。';

doc.lines.forEach((line, i) => {
  const patch = PATCH[i];
  if (patch) {
    if (patch.length !== line.t.length) {
      throw new Error(`第 ${i + 1} 句：修訂 ${patch.length} 格，對齊結果 ${line.t.length} 格，字數不符`);
    }
    line.t = patch.map(([s, e]) => [s, e]);
  }
  for (let k = 1; k < line.t.length; k++) {
    if (line.t[k][0] < line.t[k - 1][0]) {
      throw new Error(`第 ${i + 1} 句：第 ${k + 1} 個字的時間往前跳了`);
    }
    // whisper 的相鄰 token 偶爾會重疊一點，收尾時間收成下一個字的開頭就好。
    line.t[k - 1][1] = Math.min(line.t[k - 1][1], line.t[k][0]);
  }
  for (const pair of line.t) {
    if (pair[1] <= pair[0]) pair[1] = pair[0] + 0.02;
  }
  line.start = line.t[0][0];
  line.end = line.t[line.t.length - 1][1];
  line.jp = ja[i];
});
fs.writeFileSync(FILL, JSON.stringify(doc, null, 1) + '\n');

// 字幕：每段第一行日文、第二行繁中；字幕比人聲早 0.2 秒上卡，填色仍從第一個字起唱。
const ts = t => {
  const ms = Math.round(Math.max(0, t) * 1000);
  return `${String(Math.floor(ms / 3600000)).padStart(2, '0')}:${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
};
let prevEnd = 0;
const blocks = doc.lines.map((line, i) => {
  const start = Math.max(prevEnd, line.start - LEAD);
  const next = doc.lines[i + 1] ? doc.lines[i + 1].start : line.end + 1.0;
  let end = Math.min(next - 0.05, line.end + TAIL);
  if (end <= start + 0.3) end = start + 0.9;
  prevEnd = end;
  return `${i + 1}\n${ts(start)} --> ${ts(end)}\n${ja[i]}\n${zh[i]}`;
});
fs.writeFileSync(SRT, blocks.join('\n\n') + '\n');

console.log(`→ ${path.relative(root, FILL)} / ${path.relative(root, SRT)}（${ja.length} 句）`);

#!/usr/bin/env node
// 「特攻DANCE ～DAWN OF THE BAD～」（フランシュシュ／TVアニメ「ゾンビランドサガ」挿入歌）
// 的逐字填色時間軸與日中雙語字幕。
//
// 時間軸來源：tools/probe-tokkou.mjs（whisper-cli 多視窗逐字）與
// tools/probe-tokkou-prompt.mjs（帶歌詞提示詞的視窗），兩者合併後由
// tools/consensus-tokkou-lines.py 逐字取中位數。
//
// 這首歌有幾處 whisper 一定會錯，時間都寫死在下面的 PATCH 裡：
//  1. 夜露死苦的「フッフー フッフー ヨロシク」和聲，whisper 只會聽成「よろしく」；
//  2. 兩次「特攻DANCE」的喊聲，第一次只聽成「どうせ」，第二次帶提示詞才聽出來；
//  3. 「エビバディ」其實是英文的 Everybody，只有 body 那一段對得上；
//  4. 最後的「そこんとこ 夜露死苦！」在整首歌的尾聲，前面都是和聲。
//
// 輸入： assets/ref/zls/tokkou-ja.txt   日文原文（使用者貼的版本）
//        assets/ref/zls/tokkou-zh.txt   繁中翻譯
//        .zwork/tokkou/lines-times.json 逐字共識時間
//        .zwork/tokkou/fill.json        句子的粗略時間窗
// 輸出： assets/ref/zls/tokkou-dance.json  逐字填色時間軸
//        subtitles/tokkou-dance.srt         日中雙語字幕
//
// 用法：node tools/build-tokkou-fill.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(root, 'assets/ref/zls');
const WORK = path.join(root, '.zwork/tokkou');
const FILL = path.join(REF, 'tokkou-dance.json');
const SRT = path.join(root, 'subtitles/tokkou-dance.srt');
const TITLE = '特攻DANCE ～DAWN OF THE BAD～';

const LEAD = 0.20;   // 歌詞卡比人聲早 0.2 秒上卡
const TAIL = 0.45;   // 唱完後歌詞卡再多留 0.45 秒

// 人工寫死的逐字時間（依句號 1 起算）。每一格對應一句裡的一個字，
// 與 pv.js 的斷詞一致：標點與空白不算字。
const PATCH = {
  // 1 九州制覇から全国制覇：開頭 0–4 秒是前奏，「九州制覇から」在 4 秒才進來；
  //    「から」在 3.76 秒，whisper 把整句併成一段，位置靠共識與各視窗交叉確認。
  1: [[0.30, 0.85], [0.85, 1.40], [2.60, 3.05], [3.05, 3.50], [3.76, 4.10],
      [4.10, 4.45], [5.09, 5.35], [5.35, 5.60], [5.60, 5.80], [5.80, 6.00]],
  // 2 笑うような奴はぶっ殺すぞ
  2: [[7.42, 7.62], [7.62, 7.82], [7.82, 7.95], [7.95, 8.23], [8.23, 8.43],
      [8.43, 9.04], [9.04, 9.30], [9.30, 9.58], [9.58, 9.86], [9.86, 10.14],
      [10.14, 10.45], [10.45, 10.72]],
  // 3 (フッフー フッフー 夜露死苦)：第一段和聲，11.0–12.2、13.4–14.8 是「フッフー」，
  //    15.8–17.4 是「ヨロシク」。
  3: [[11.00, 11.40], [11.40, 11.60], [11.60, 12.00], [12.00, 12.40],
      [13.41, 13.81], [13.81, 14.01], [14.01, 14.41], [14.41, 14.76],
      [15.82, 16.30], [16.30, 16.80], [16.80, 17.20], [17.20, 17.44]],
  // 4 (フッフー フッフー 夜露死苦)：第二段和聲，18.7–19.9 是「フッフー」、21.1–22.7 是「ヨロシク」。
  4: [[18.65, 18.95], [18.95, 19.15], [19.15, 19.55], [19.55, 19.85],
      [19.85, 20.25], [20.25, 20.45], [20.45, 20.75], [20.75, 21.06],
      [21.06, 21.60], [21.60, 22.10], [22.10, 22.40], [22.40, 22.68]],
  // 7 (フッフー フッフー 夜露死苦)：這一段是「ヨロシク」連唱到 38.4 秒。
  7: [[32.00, 32.35], [32.35, 32.55], [32.55, 32.90], [32.90, 33.30],
      [33.30, 33.65], [33.65, 33.85], [33.85, 34.20], [34.20, 34.60],
      [34.60, 35.60], [35.60, 36.60], [36.60, 37.40], [37.40, 38.40]],
  // 10 (夜露死苦!)：「そこんとこ」的夜露死苦在 45.0–46.0。
  10: [[45.00, 45.30], [45.30, 45.55], [45.55, 45.80], [45.80, 46.05]],
  // 12 エビバディ 飛べ飛べ!：Everybody 在 48.1–48.9，之後才是兩聲「飛べ」。
  12: [[48.06, 48.30], [48.30, 48.50], [48.50, 48.70], [48.70, 48.88], [48.88, 48.94],
       [48.94, 49.02], [49.02, 49.20], [49.26, 49.35], [49.35, 49.45]],
  // 14 気合入れんぞ
  14: [[51.22, 51.55], [51.55, 51.85], [51.85, 52.15], [52.15, 52.45],
       [52.45, 52.75], [52.75, 53.00]],
  // 16 エビバディ 飛べ飛べ!
  16: [[55.10, 55.35], [55.35, 55.55], [55.55, 55.75], [55.75, 55.92], [55.92, 55.98],
       [55.98, 56.10], [56.10, 56.25], [56.34, 56.40], [56.40, 56.50]],
  // 23 野良犬の底力上等：底力在 81.1–81.9，上等在 81.9–82.9。
  23: [[78.74, 79.60], [79.60, 80.30], [80.30, 80.90], [80.90, 81.10],
       [81.10, 81.50], [81.50, 81.90], [81.90, 82.30], [82.30, 82.90]],
  // 25 特攻DANCE：第一次的喊聲 whisper 只聽成「どうせ」，時間比照第二次的 223.0–227.85 往前推。
  25: [[88.30, 88.99], [88.99, 89.68], [89.68, 90.37], [90.37, 91.07],
       [91.07, 91.76], [91.76, 92.45], [92.45, 93.14]],
  // 26 (フッフー フッフー 夜露死苦)：98.0、100.0 是兩聲「フッフー」，102.0–104.0 是「ヨロシク」。
  26: [[97.80, 98.15], [98.15, 98.35], [98.35, 98.60], [98.60, 99.20],
       [100.00, 100.35], [100.35, 100.55], [100.55, 100.80], [100.80, 101.20],
       [101.90, 102.30], [102.30, 102.70], [102.70, 103.20], [103.20, 104.00]],
  // 32 (夜露死苦!)：whisper 聽成「Go! Go!」。
  32: [[116.81, 117.10], [117.10, 117.35], [117.35, 117.58], [117.58, 117.80]],
  // 34 エビバディ 飛べ飛べ!
  34: [[120.40, 120.55], [120.55, 120.65], [120.65, 120.75], [120.75, 120.90], [120.90, 121.00],
       [121.00, 121.35], [121.35, 121.60], [121.60, 121.95], [121.95, 122.10]],
  // 36 素手喧嘩 OK
  36: [[124.52, 124.70], [124.70, 124.90], [124.90, 125.10], [125.10, 125.30],
       [125.30, 125.45], [125.45, 125.60]],
  // 38 エビバディ 飛べ飛べ!
  38: [[127.60, 127.75], [127.75, 127.90], [127.90, 128.10], [128.10, 128.30], [128.30, 128.40],
       [128.40, 128.75], [128.75, 129.00], [129.00, 129.10], [129.10, 129.20]],
  // 63 野良犬の底力上等：「上等」在 216.2–217.0。
  63: [[212.98, 213.37], [213.37, 213.75], [213.75, 214.30], [214.30, 214.91],
       [215.30, 215.50], [215.50, 215.69], [216.24, 216.60], [216.60, 217.00]],
  // 67 そこんとこ 夜露死苦!：整首歌的尾聲，前面都是和聲。
  67: [[245.68, 245.85], [245.85, 246.00], [246.00, 246.15], [246.15, 246.30], [246.30, 246.45],
       [246.50, 246.70], [246.70, 246.90], [246.90, 247.10], [247.10, 247.30]],
};

// pv.js 的 SKIP_FILL：空白與標點不填色，也不占時間。
const SKIP = /[\s\p{P}\p{S}]/u;
const charsOf = s => [...s].filter(c => !SKIP.test(c));

const ja = fs.readFileSync(path.join(REF, 'tokkou-ja.txt'), 'utf8').split('\n').filter(l => l.trim());
const zh = fs.readFileSync(path.join(REF, 'tokkou-zh.txt'), 'utf8').split('\n').filter(l => l.trim());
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
  const patch = PATCH[i + 1];
  if (patch && patch.length !== chars.length) {
    throw new Error(`第 ${i + 1} 句：修訂 ${patch.length} 格，這句 ${chars.length} 字，不符`);
  }
  const cons = byLine[i] || [];

  // 先用共識時間，再用人工修訂，缺的就用前後的字內插。
  const times = [];
  for (let k = 0; k < chars.length; k++) {
    if (patch) times.push([...patch[k]]);
    else if (cons[k]) times.push([cons[k].s, cons[k].e]);
    else times.push(null);
  }
  const win = rough[i] ? [rough[i].start, rough[i].end] : null;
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
  note: '依這份錄音對齊日文音素；夜露死苦的和聲與「特攻DANCE」喊聲另外修訂過。',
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
  const gap = line.start - (prevEnd = 0, 0);
  console.log(`${String(line.i + 1).padStart(3)} ${line.start.toFixed(2).padStart(7)} ${line.end.toFixed(2).padStart(7)} ${line.jp}`);
}
console.log(`\n→ ${path.relative(root, FILL)} / ${path.relative(root, SRT)}（${lines.length} 句）`);

#!/usr/bin/env node
// 「バイバイ YESTERDAY」（3年E組うた担／TVアニメ「暗殺教室 第2期」新OP）的
// 逐字填色時間軸與日中雙語字幕。
//
// 時間軸來源：
//   tools/probe-bye-bye-yesterday.mjs        整首多視窗 whisper-cli（DTW 逐字）
//   tools/probe-bye-bye-yesterday-prompt.mjs 帶歌詞提示詞重跑，英文才轉得出來
//   tools/build-fill.py                       整首歌一次 Levenshtein 對齊
//
// 這首歌要自己收拾的地方：
//  1. 「バイバイYESTERDAY」的 YESTERDAY 是英文，whisper 聽成「エスタディ」；
//     帶提示詞時會轉成 YE／STE／R／DAY，字母正好對得上歌詞的九個字母。
//  2. 副歌的「バイバイバイ」唱的是英文 bye bye bye，Good／School／time 也都是英文，
//     whisper 在日文語言下會聽成「クー」「スクール」「タイム」，這裡手動指定區間。
//  3. 「楽しい時間(とき)も　修了(終わる)」裡的「終わる」帶著漢字，
//     pv.js 不會當成注音，整句十一格都要時間，這裡手動寫死。
//
// 輸入： assets/ref/ansatsu/bye-bye-yesterday-lyrics-ja.txt  日文原文
//        assets/ref/ansatsu/bye-bye-yesterday-lyrics-zh.txt  繁中翻譯
//        .zwork/byby/fill-base.json                           整首歌對齊結果
// 輸出： assets/ref/ansatsu/bye-bye-yesterday.json            逐字填色時間軸
//        subtitles/bye-bye-yesterday.srt                      日中雙語字幕
//
// 用法：node tools/build-bye-bye-yesterday-fill.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(root, 'assets/ref/ansatsu');
const WORK = path.join(root, '.zwork/byby');
const FILL = path.join(REF, 'bye-bye-yesterday.json');
const SRT = path.join(root, 'subtitles/bye-bye-yesterday.srt');
const TITLE = 'バイバイYESTERDAY';

const LEAD = 0.20;   // 歌詞卡比人聲早 0.2 秒上卡
const TAIL = 0.45;   // 唱完後歌詞卡再多留 0.45 秒

// pv.js 的 SKIP_FILL：空白與標點不填色，也不占時間。
const SKIP = /[\s\p{P}\p{S}]/u;

// 與 pv.js 的 tokenize 一致：注音只算漢字本身，英文逐字母，
// 標點與空白不占時間。這裡回傳每一個填色單位。
function unitsOf(line) {
  const out = [];
  const re = /([一-鿿々〆ヶ]+|[A-Za-z]+(?: +[A-Za-z]+)*)[(（]([ぁ-ゟ゠-ヿ]+)[)）]|[A-Za-z0-9'’!?！？\-_~]+|./gsu;
  for (const m of line.matchAll(re)) {
    const t = m[0];
    if (m[1]) { out.push({text: m[1], chars: [...m[1]].length, latin: false}); continue; }
    if (/^[A-Za-z0-9]/.test(t)) { out.push({text: t, chars: [...t].length, latin: true}); continue; }
    if (SKIP.test(t)) continue;
    out.push({text: t, chars: 1, latin: false});
  }
  return out;
}

// 同一行的字合成「詞組」：連續的日文合成一組，英文單字各一組。
function groupsOf(line) {
  const out = [];
  for (const u of unitsOf(line)) {
    const prev = out.at(-1);
    if (prev && !u.latin && !prev.latin) { prev.text += u.text; prev.chars += u.chars; continue; }
    out.push({text: u.text, chars: u.chars, latin: u.latin});
  }
  return out;
}

const slotsOf = line => unitsOf(line).reduce((a, u) => a + u.chars, 0);

// 手動指定區間：[{group, [[字母數, 起, 訖], ...]}, ...]
// 字母數是這一段分到幾個字，沒寫就用整組的字數平均分配。
const PATCH = {
  // 12 バイバイYESTERDAY（第一次）：バイバイ 53.00–54.17，YESTERDAY 54.17–55.93
  12: [['バイバイ', [[4, 53.00, 54.17]]],
       ['YESTERDAY', [[2, 54.17, 54.56], [3, 54.56, 55.15], [1, 55.15, 55.34], [3, 55.34, 55.93]]]],
  // 17 バイバイYESTERDAY（第二次）
  16: [['バイバイ', [[4, 64.36, 65.52]]],
       ['YESTERDAY', [[2, 65.52, 65.91], [3, 65.91, 66.49], [1, 66.49, 66.68], [3, 66.68, 67.26]]]],
  // 32 バイバイYESTERDAY（第三首副歌前）
  31: [['バイバイ', [[4, 128.02, 128.92]]],
       ['YESTERDAY', [[9, 128.92, 130.10]]]],
  // 36 バイバイYESTERDAY
  35: [['バイバイ', [[4, 139.02, 139.82]]],
       ['YESTERDAY', [[9, 139.82, 140.82]]]],
  // 40 バイバイバイ Good Good time（副歌第一次，slow 起）
  39: [['バイバイバイ', [[2, 149.76, 153.42], [2, 153.42, 157.10], [2, 157.10, 160.78]]],
       ['Good', [[4, 160.78, 164.46]]],
       ['Good', [[4, 164.46, 168.14]]],
       ['time', [[4, 168.14, 173.66]]]],
  // 42 バイバイバイ School School life
  41: [['バイバイバイ', [[2, 176.38, 176.89], [2, 176.89, 177.42], [2, 177.42, 177.96]]],
       ['School', [[6, 177.96, 178.29]]],
       ['School', [[6, 178.29, 178.66]]],
       ['life', [[4, 178.66, 179.00]]]],
  // 44 バイバイバイ Good Good time（副歌第二次）
  43: [['バイバイバイ', [[2, 181.64, 182.03], [2, 182.03, 182.44], [2, 182.44, 182.85]]],
       ['Good', [[4, 182.85, 183.25]]],
       ['Good', [[4, 183.25, 183.65]]],
       ['time', [[4, 183.65, 184.34]]]],
  // 46 忘れない School School life
  45: [['忘れない', [[4, 187.00, 187.68]]],
       ['School', [[6, 187.68, 188.37]]],
       ['School', [[6, 188.37, 189.06]]],
       ['life', [[4, 189.06, 189.68]]]],
  // 48 バイバイYESTERDAY（最後一段副歌）
  47: [['バイバイ', [[4, 192.36, 193.14]]],
       ['YESTERDAY', [[9, 193.14, 194.14]]]],
  // 52 バイバイYESTERDAY
  51: [['バイバイ', [[4, 203.01, 203.82]]],
       ['YESTERDAY', [[9, 203.82, 204.82]]]],
  // 56 バイバイYESTERDAY
  55: [['バイバイ', [[4, 213.01, 214.04]]],
       ['YESTERDAY', [[2, 214.04, 214.36], [3, 214.36, 214.84], [1, 214.84, 215.00], [3, 215.00, 215.48]]]],
  // 60 バイバイYESTERDAY
  59: [['バイバイ', [[4, 224.00, 225.17]]],
       ['YESTERDAY', [[2, 225.17, 225.56], [3, 225.56, 226.15], [1, 226.15, 226.34], [3, 226.34, 226.93]]]],
};

// 整句寫死逐字時間（索引 0 起算）。
const FULL = {
  // 12 楽しい時間(とき)も　修了(終わる)：最後的「終わる」唱成「おわる」，
  //    修與了沒有單獨的音，只好跟著第一個音走。
  11: [[49.07, 49.61], [49.61, 50.17], [50.17, 50.72], [50.72, 51.00], [51.00, 51.27],
       [51.27, 51.82], [51.82, 52.00], [52.00, 52.20], [52.20, 52.60], [52.60, 53.00],
       [53.00, 53.53]],
};

const ja = fs.readFileSync(path.join(REF, 'bye-bye-yesterday-lyrics-ja.txt'), 'utf8').split('\n').filter(l => l.trim());
const zh = fs.readFileSync(path.join(REF, 'bye-bye-yesterday-lyrics-zh.txt'), 'utf8').split('\n').filter(l => l.trim());
if (ja.length !== zh.length) throw new Error(`翻譯 ${zh.length} 行，歌詞 ${ja.length} 行`);

const doc = JSON.parse(fs.readFileSync(path.join(WORK, 'fill-base.json'), 'utf8'));
if (doc.lines.length !== ja.length) throw new Error(`對齊結果 ${doc.lines.length} 行，歌詞 ${ja.length} 行`);
doc.song = TITLE;
doc.note = '依這份錄音對齊日文音素；YESTERDAY 與副歌的英文另依帶提示詞的 ASR 指定區間。';

const round = v => Math.round(v * 1000) / 1000;

doc.lines.forEach((line, i) => {
  line.jp = ja[i];
  const chars = slotsOf(ja[i]);
  if (chars !== line.t.length) {
    throw new Error(`第 ${i + 1} 句：歌詞 ${chars} 字，對齊結果 ${line.t.length} 格，字數不符`);
  }

  if (FULL[i]) {
    if (FULL[i].length !== chars) {
      throw new Error(`第 ${i + 1} 句：修訂 ${FULL[i].length} 格，歌詞 ${chars} 格，字數不符`);
    }
    line.t = FULL[i].map(([s, e]) => [round(s), round(e)]);
  }

  if (PATCH[i]) {
    const groups = groupsOf(ja[i]);
    const spec = PATCH[i];
    if (groups.length !== spec.length) {
      throw new Error(`第 ${i + 1} 句：詞組 ${groups.length} 組，修訂表 ${spec.length} 組`);
    }
    const t = [];
    groups.forEach((g, gi) => {
      const [name, spans] = spec[gi];
      if (name !== g.text) {
        throw new Error(`第 ${i + 1} 句：詞組 ${gi + 1} 不符（歌詞 ${g.text}，修訂 ${name}）`);
      }
      const total = spans.reduce((a, s) => a + s[0], 0);
      if (total !== g.chars) {
        throw new Error(`第 ${i + 1} 句：詞組 ${name} 分了 ${total} 格，歌詞 ${g.chars} 格`);
      }
      for (const [n, s, e] of spans) {
        const step = (e - s) / n;
        for (let k = 0; k < n; k++) t.push([round(s + step * k), round(s + step * (k + 1))]);
      }
    });
    if (t.length !== line.t.length) throw new Error(`第 ${i + 1} 句：修訂格數不符`);
    line.t = t;
  }
});

// 逐字時間修成不倒退、每格都有時間。
doc.lines.forEach(line => {
  const t = line.t;
  for (let k = 1; k < t.length; k++) {
    if (t[k][0] < t[k - 1][0]) t[k][0] = t[k - 1][0];
    if (t[k - 1][1] > t[k][0]) t[k - 1][1] = t[k][0];
  }
  for (let k = 0; k < t.length; k++) {
    if (t[k][1] <= t[k][0]) t[k][1] = round(t[k][0] + 0.02);
    if (k > 0 && t[k][0] < t[k - 1][1]) t[k][0] = t[k - 1][1];
    if (t[k][1] <= t[k][0]) t[k][1] = round(t[k][0] + 0.02);
  }
  line.start = t[0][0];
  line.end = t[t.length - 1][1];
});

// 這一句的尾巴不能碰到下一句的開頭（字幕與填色都要留在自己的區間裡）。
doc.lines.forEach((line, i) => {
  const next = doc.lines[i + 1];
  if (!next) return;
  const limit = next.start - 0.06;
  if (line.end <= limit) return;
  const scale = (limit - line.start) / Math.max(0.01, line.end - line.start);
  line.t = line.t.map(([s, e]) => [round(line.start + (s - line.start) * scale), round(line.start + (e - line.start) * scale)]);
  for (let k = 1; k < line.t.length; k++) if (line.t[k][0] < line.t[k - 1][1]) line.t[k][0] = line.t[k - 1][1];
  for (const pair of line.t) if (pair[1] <= pair[0]) pair[1] = round(pair[0] + 0.02);
  line.start = line.t[0][0];
  line.end = line.t[line.t.length - 1][1];
});

// 中文填色跟著主句的進度走。
doc.lines.forEach((line, i) => {
  const zhCount = slotsOf(zh[i]);
  const start = line.start, span = Math.max(0.05, line.end - line.start);
  line.z = Array.from({length: zhCount}, (_, k) => [round(start + span * (k / zhCount)), round(start + span * ((k + 1) / zhCount))]);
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

for (const line of doc.lines) {
  console.log(`${String(line.i + 1).padStart(3)} ${line.start.toFixed(2).padStart(7)} ${line.end.toFixed(2).padStart(7)} ${line.jp}`);
}
console.log(`\n→ ${path.relative(root, FILL)} / ${path.relative(root, SRT)}（${doc.lines.length} 句）`);

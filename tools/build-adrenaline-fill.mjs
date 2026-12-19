#!/usr/bin/env node
// 「adrenaline!!!」（TrySail／TVアニメ「エロマンガ先生」ED，香鳴ハノン・���レプロ カバー）
// 的逐字填色時間軸與日中雙語字幕。
//
// 時間軸來源：
//   tools/probe-asr.mjs            整首多視窗 whisper-cli（DTW 逐字）
//   tools/probe-adrenaline-prompt.mjs 帶歌詞提示詞重跑（慢板與副歌）
//   tools/build-fill.py             整首歌一次 Levenshtein 對齊
//
// 這首歌要自己收拾的地方：
//  1. 慢板的「ゆっくり(ゆっくり) 焦んない(焦んない) 自分の(自分の)」與
//     「大丈夫(大丈夫) 心配ない(心配ない)」，括號裡的和聲這份錄音是疊在主唱上，
//     whisper 只分出一次主唱，括號裡的字對不到時間；這裡把主唱那一句的時間窗
//     平分成兩半，主唱先填、和聲接著填，畫面上看起來就是一次呼應。
//  2.「単純な言葉 重ねてゆく もっと心は素直で」的「心」與「毎日冒険なんだって」的
//     「冒険」被 whisper 聽成別的字，整句會退回平均分配；這裡逐字寫死時間。
//  3.「そうだ！ めぐる めぐる 波に乗っかって」的幾個短句在中段，whisper 把
//     「めぐる」併在一起；這裡按詞組給時間。
//
// 輸入： assets/ref/eromanga/adrenaline-lyrics-ja.txt  日文原文
//        assets/ref/eromanga/adrenaline-lyrics-zh.txt  繁中翻譯
//        .zwork/adrenaline/fill-base.json             整首歌對齊結果
// 輸出： assets/ref/eromanga/adrenaline.json          逐字填色時間軸
//        subtitles/adrenaline.srt                    日中雙語字幕
//
// 用法：node tools/build-adrenaline-fill.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(root, 'assets/ref/eromanga');
const WORK = path.join(root, '.zwork/adrenaline');
const FILL = path.join(REF, 'adrenaline.json');
const SRT = path.join(root, 'subtitles/adrenaline.srt');
const TITLE = 'adrenaline!!!';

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

const slotsOf = line => unitsOf(line).reduce((a, u) => a + u.chars, 0);

// 整句寫死逐字時間（索引 0 起算）。
const FULL = {
  // 1 単純な言葉 重ねてゆく もっと心は素直で：whisper 把「心」聽成「曲」、
  //    「で」聽成「初」，整句退回平均分配，這裡逐字寫死。
  0: [[17.00, 17.55], [17.55, 18.10], [18.10, 18.28], [18.28, 18.46], [18.46, 18.64],
      [18.64, 18.82], [18.82, 19.00], [19.00, 19.18], [19.18, 19.36], [19.36, 19.60],
      [20.00, 20.16], [20.16, 20.36], [20.36, 20.57], [20.57, 21.00], [21.00, 21.50],
      [21.50, 22.00], [22.00, 22.45], [22.45, 23.00]],
  // 13 毎日冒険なんだって 奇跡は無限大なんだって：「冒険なんだって」被聽成
  //    「向けなさって」，只有一個字對不上就整句平均分配，這裡逐字寫死。
  12: [[109.00, 109.60], [109.60, 109.95], [109.95, 110.20], [110.20, 110.50],
       [110.50, 110.80], [110.80, 111.05], [111.05, 111.30], [111.30, 111.45],
       [111.45, 111.95], [112.00, 112.30], [112.30, 113.15], [113.15, 113.50],
       [113.50, 113.80], [113.80, 114.10], [114.10, 114.40], [114.40, 114.70],
       [114.70, 115.00], [115.00, 115.30], [115.30, 115.45], [115.45, 115.95]],
};

// 按詞組給時間：[{text, start, end}, ...]，一組的字數平均分配到區間裡。
const PATCH = {
  // 15 そうだ！ めぐる めぐる 波に乗っかって 風まかせ 君と笑った
  14: [['そうだ', 127.00, 127.35], ['めぐる', 127.35, 128.20], ['めぐる', 128.20, 129.10],
       ['波に乗っかって', 129.10, 130.30], ['風まかせ', 130.30, 131.50], ['君と笑った', 131.50, 133.40]],
  // 21 ゆっくり(ゆっくり) 焦んない(焦んない) 自分の(自分の) 歩幅で行こう
  20: [['ゆっくり', 190.00, 190.95], ['ゆっくり', 190.95, 191.90], ['焦んない', 192.00, 192.85],
       ['焦んない', 192.85, 193.70], ['自分の', 193.70, 194.60], ['自分の', 194.60, 195.50],
       ['歩幅で行こう', 195.50, 197.00]],
  // 22 大丈夫(大丈夫) 心配ない(心配ない) 描いたもの 全部叶えるよ
  21: [['大丈夫', 197.00, 198.00], ['大丈夫', 198.00, 199.00], ['心配ない', 199.00, 200.00],
       ['心配ない', 200.00, 201.00], ['描いたもの', 201.00, 203.00], ['全部叶えるよ', 203.00, 207.00]],
};

const ja = fs.readFileSync(path.join(REF, 'adrenaline-lyrics-ja.txt'), 'utf8').split('\n').filter(l => l.trim());
const zh = fs.readFileSync(path.join(REF, 'adrenaline-lyrics-zh.txt'), 'utf8').split('\n').filter(l => l.trim());
if (ja.length !== zh.length) throw new Error(`翻譯 ${zh.length} 行，歌詞 ${ja.length} 行`);

const doc = JSON.parse(fs.readFileSync(path.join(WORK, 'fill-base.json'), 'utf8'));
if (doc.lines.length !== ja.length) throw new Error(`對齊結果 ${doc.lines.length} 行，歌詞 ${ja.length} 行`);
doc.song = TITLE;
doc.note = '依這份錄音對齊日文音素；慢板的括號和聲與幾處聽錯的字另依 whisper 逐字結果指定區間。';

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
    const units = unitsOf(ja[i]);
    const spec = PATCH[i];
    const total = spec.reduce((a, s) => a + unitsOf(s[0]).reduce((b, u) => b + u.chars, 0), 0);
    if (total !== chars) {
      throw new Error(`第 ${i + 1} 句：詞組共 ${total} 字，歌詞 ${chars} 字，字數不符`);
    }
    const t = [];
    let k = 0;
    for (const [name, s, e] of spec) {
      const n = unitsOf(name).reduce((b, u) => b + u.chars, 0);
      const step = (e - s) / n;
      for (let i2 = 0; i2 < n; i2++) t.push([round(s + step * i2), round(s + step * (i2 + 1))]);
      k += n;
    }
    if (k !== line.t.length) throw new Error(`第 ${i + 1} 句：修訂格數不符`);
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

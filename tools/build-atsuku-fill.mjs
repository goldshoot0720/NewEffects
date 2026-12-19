#!/usr/bin/env node
// 「アツクナレ」（フランシュシュ／TVアニメ「ゾンビランドサガ」挿入歌）的
// 逐字填色時間軸與日中雙語字幕。
//
// 時間軸來源：tools/probe-atsuku.mjs（whisper-cli 多視窗逐字）
//              → tools/merge-atsuku-asr.mjs（去重合併 + 頭部窄視窗修正）
// 對齊用 tools/build-fill.py（整首歌一次 Levenshtein 對齊）。
//
// 這首歌的 ASR 要自己收拾的地方：
//  1. 開頭 0–30 秒是前奏，whisper 幻聽出「作詞・作曲・編曲 初音ミク」，
//     把第一句蓋掉：另外開一個 22–34 秒的窄視窗重跑再換回去。
//  2. 英文詞（Dance／LIVE／BURN／Bang／Fun／wow／We can do it）被聽成片假名
//     或大小寫不同的英文，對不到字，整句會被平均分配。下面 EN 手動指定
//     這些詞的演唱區間，字母在區間內均分。
//  3. 「邪魔なプライドで(もつれて)心掻き乱れ(助けて)」整段都是誤聽，下面 FULL
//     把這句的逐字時間寫死。
//  4. 相鄰視窗有時會把同一句聽成兩次（時間差 1～3 秒），逐字時間會互相倒退；
//     收尾時統一修成不倒退、句與句之間不重疊。
//
// 輸入： assets/ref/zls/atsuku-nare-lyrics-ja.txt   帶注音的原文
//        assets/ref/zls/atsuku-nare-lyrics-zh.txt   繁中翻譯
//        .zwork/atsuku/asr-merged.json             whisper-cli 合併後的 token
// 輸出： assets/ref/zls/atsuku-nare.json            逐字填色時間軸
//        subtitles/atsuku-nare.srt                  日中雙語字幕
//
// 用法：node tools/build-atsuku-fill.mjs
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(root, 'assets/ref/zls');
const WORK = path.join(root, '.zwork/atsuku');
const FILL = path.join(REF, 'atsuku-nare.json');
const SRT = path.join(root, 'subtitles/atsuku-nare.srt');
const TITLE = 'アツクナレ';

const LEAD = 0.20;   // 歌詞卡比人聲早 0.2 秒上卡
const TAIL = 0.45;   // 唱完後歌詞卡再多留 0.45 秒

const ja = fs.readFileSync(path.join(REF, 'atsuku-nare-lyrics-ja.txt'), 'utf8').split('\n').filter(l => l.trim());
const zh = fs.readFileSync(path.join(REF, 'atsuku-nare-lyrics-zh.txt'), 'utf8').split('\n').filter(l => l.trim());
if (ja.length !== zh.length) throw new Error(`翻譯 ${zh.length} 行，歌詞 ${ja.length} 行`);

fs.mkdirSync(WORK, {recursive: true});
// 對齊用的文字：注音（漢字(かな)）去掉讀音，只留漢字，與 pv.js 斷詞一致。
const stripRuby = s => s.replace(/([一-鿿々〆ヶ]+)[(（][ぁ-ゟ゠-ヿ]+[)）]/gu, '$1');
const singJa = path.join(WORK, 'lyrics-ja.txt');
fs.writeFileSync(singJa, ja.map(stripRuby).join('\n') + '\n');

const py = process.env.PYTHON || 'python3';
execFileSync(py, [
  path.join(root, 'tools/build-fill.py'),
  singJa,
  path.join(REF, 'atsuku-nare-lyrics-zh.txt'),
  path.join(WORK, 'asr-merged.json'),
  path.join(WORK, 'fill-base.json'),
  path.join(WORK, 'rough.srt'),
  TITLE,
], {stdio: 'inherit'});

// 逐字時間需要人工收拾的句子：整句寫死（索引 0 起算，數字取自 asr-merged.json）。
const FULL = {
  // 2 馴れ合っても 向き合えないこと たくさんあって：後段被相鄰視窗聽成兩次。
  1: [[32.02, 32.66], [32.66, 32.88], [32.88, 33.10], [33.10, 33.32], [33.32, 33.54], [33.54, 34.16],
      [34.16, 34.48], [34.48, 34.80], [34.80, 35.12], [35.12, 35.44], [35.44, 35.76], [35.76, 36.09],
      [36.09, 36.42], [36.42, 36.84], [36.84, 37.20], [37.20, 37.45], [37.45, 37.62], [37.62, 37.80],
      [37.80, 37.95], [37.95, 38.15], [38.15, 38.45]],
  // 3 邪魔なプライドで(もつれて)心掻き乱れ(助けて)：「もつれて」「助けて」都被聽成別的字。
  2: [[38.45, 38.75], [38.75, 39.32], [39.32, 40.61], [40.61, 41.05], [41.05, 41.25], [41.25, 41.60],
      [41.60, 42.30], [42.30, 43.06], [43.06, 43.48], [43.48, 43.95], [43.95, 44.42], [44.42, 44.89],
      [44.89, 45.02], [45.02, 45.22], [45.22, 45.44], [45.44, 45.66], [45.66, 45.88], [45.88, 46.30],
      [46.30, 46.55], [46.55, 46.82]],
};

// 英文詞的演唱區間：詞的字母在區間內均分。索引 0 起算。
const EN = {
  4:  {span: [72.46, 74.40],  words: ['No', 'No', 'No']},
  6:  {span: [78.22, 79.60],  words: ['Dance', 'Dance', 'Dance']},
  8:  {span: [84.00, 84.51],  words: ['LIVE']},
  10: {span: [93.62, 94.32],  words: ['BURN']},
  12: {span: [103.20, 104.49], words: ['We', 'can', 'do', 'it']},
  13: {span: [109.67, 114.00], words: ['wow', 'wow', 'wow', 'wow', 'wow', 'wow']},
  17: {span: [133.71, 136.86], words: ['Bang', 'Bang', 'Bang']},
  19: {span: [139.84, 141.86], words: ['Fun', 'Fun', 'Fun']},
  21: {span: [146.50, 148.12], words: ['LIVE']},
  23: {span: [157.30, 157.80], words: ['BURN']},
  25: {span: [166.24, 167.02], words: ['I', 'can', 'do', 'it']},
  31: {span: [216.00, 216.75], words: ['LIVE']},
  33: {span: [226.24, 226.78], words: ['BURN']},
  35: {span: [235.91, 237.00], words: ['We', 'can', 'do', 'it']},
  36: {span: [242.00, 246.63], words: ['wow', 'wow', 'wow', 'wow', 'wow', 'wow']},
};

// 與 pv.js 的 LyricText.clean + tokenize 一致：注音（漢字(かな)）只算漢字本身，
// 標點與空白不算時間。回傳每一格的字，以及它屬於第幾個英文字詞。
function slotEntries(line) {
  const ruby = /([一-鿿々〆ヶ]+|[A-Za-z]+(?: +[A-Za-z]+)*)[(（][ぁ-ゟ゠-ヿ]+[)）]/gu;
  const segments = [];
  let last = 0;
  for (const m of line.matchAll(ruby)) {
    segments.push({plain: line.slice(last, m.index)});
    segments.push({plain: m[1]});
    last = m.index + m[0].length;
  }
  segments.push({plain: line.slice(last)});

  const chars = [], wordOf = [];
  let wordId = -1, prevLatin = false;
  for (const seg of segments) {
    for (const ch of seg.plain) {
      if (!/[^\s\p{P}\p{S}]/u.test(ch)) { prevLatin = false; continue; }
      const latin = /[A-Za-z0-9]/.test(ch);
      if (latin && !prevLatin) wordId++;
      chars.push(ch);
      wordOf.push(latin ? wordId : -1);
      prevLatin = latin;
    }
  }
  return {chars, wordOf, words: wordId + 1};
}

const round = v => Math.round(v * 1000) / 1000;

const doc = JSON.parse(fs.readFileSync(path.join(WORK, 'fill-base.json'), 'utf8'));
doc.song = TITLE;
doc.note = '依這份錄音對齊日文音素；英文詞依演唱區間均分，注音（栄光(ひかり)）只算漢字本身。';

doc.lines.forEach((line, i) => {
  const {chars, wordOf, words} = slotEntries(ja[i]);
  if (chars.length !== line.t.length) {
    throw new Error(`第 ${i + 1} 句：歌詞 ${chars.length} 字，對齊結果 ${line.t.length} 格，字數不符`);
  }
  line.jp = ja[i];

  if (FULL[i]) {
    if (FULL[i].length !== chars.length) {
      throw new Error(`第 ${i + 1} 句：修訂 ${FULL[i].length} 格，歌詞 ${chars.length} 格，字數不符`);
    }
    line.t = FULL[i].map(([s, e]) => [s, e]);
  }

  // 英文詞：把該行的英文字母依詞序填回演唱區間。
  if (EN[i]) {
    const spec = EN[i];
    if (words !== spec.words.length) {
      throw new Error(`第 ${i + 1} 句：英文詞 ${words} 組，修訂表 ${spec.words.length} 組`);
    }
    const groups = [];
    for (let k = 0; k < chars.length; k++) {
      if (wordOf[k] < 0) continue;
      const id = wordOf[k];
      if (!groups[id]) groups[id] = [];
      groups[id].push(k);
    }
    const [spanStart, spanEnd] = spec.span;
    const per = (spanEnd - spanStart) / groups.length;
    groups.forEach((idx, r) => {
      const word = spec.words[r];
      if (word.length !== idx.length) {
        throw new Error(`第 ${i + 1} 句：${word} 與歌詞的字母數不符`);
      }
      const base = spanStart + per * r;
      const step = per / word.length;
      idx.forEach((k, n) => {
        line.t[k] = [round(base + step * n), round(base + step * (n + 1))];
      });
    });
  }
});

// 逐字時間修成不倒退、每格都有時間；句與句之間不重疊。
doc.lines.forEach((line, i) => {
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

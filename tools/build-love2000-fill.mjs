#!/usr/bin/env node
// 「LOVE 2000」（八奈見杏菜／CV：遠野ひかる，《負けヒロインが多すぎる！》ED）的
// 逐字填色時間軸與日中雙語字幕。
//
// 時間軸來源：
//   assets/ref/makeine/love2000-lrc.txt   网易云「遠野ひかる／マケイン応援！カバーソングコレクション」
//                                          這張專輯的逐句 LRC（句子的起唱時間）
//   .zwork/love2000/asr-merged.json        whisper-cli（large-v3-turbo, DTW token 時間）
//
// 這首歌要自己收拾的地方：
//  1. 前奏 0–22 秒與兩處間奏，whisper 會幻聽成「作詞・作曲・編曲・初音ミク」或
//     「ご視聴ありがとうございました」，還會把間奏的旋律聽成前一首歌詞，
//     這些區段的 token 一律不採用。
//  2. LRC 是逐句的，字幕則用整首歌詞逐行切開；每句的起唱時間以 LRC 為準，
//     句內的字則照 whisper 的逐字時間分配，句首、句尾缺字時在中間補。
//  3. 「悲しいNEWSとどうでもいい話」這句，whisper 在間奏期間幻聽出整句，
//     句首的時間只能照 LRC 指定，句內逐字時間另依句尾 whisper 的結果指定。
//
// 輸入： assets/ref/makeine/love2000-lyrics-ja.txt   日文原文
//        assets/ref/makeine/love2000-lyrics-zh.txt   繁中翻譯
// 輸出： assets/ref/makeine/love2000.json            逐字填色時間軸
//        subtitles/LOVE 2000.srt                    日中雙語字幕
//
// 用法：node tools/build-love2000-fill.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(ROOT, 'assets/ref/makeine');
const WORK = path.join(ROOT, '.zwork/love2000');
const FILL = path.join(REF, 'love2000.json');
const SRT = path.join(ROOT, 'subtitles/LOVE 2000.srt');
const TITLE = 'LOVE 2000';

const LEAD = 0.20;   // 歌詞卡比人聲早 0.2 秒上卡
const TAIL = 0.45;   // 唱完後歌詞卡再多留 0.45 秒
const SKIP = /[\s\p{P}\p{S}]/u;   // 與 pv.js 的 SKIP_FILL 一致

// whisper 幻聽出來的區段，不採用這些 token。
const HALLUCINATION = [
  [0, 21.95, '前奏：作詞・作曲・編曲・初音ミク'],
  [44.05, 45.05, '句間：ご視聴ありがとうございました'],
  [134.25, 135.00, '句間：作詞・作曲・編曲・初音ミク'],
  [168.30, 180.30, '間奏：把旋律聽成「こんなハズじゃなかった」'],
  [254.60, 261.00, '尾聲：ご視聴ありがとうございました'],
];

// 逐字寫死的句子（索引 0 起算）：[[起, 訖], ...]
const FULL = {
  // 3 悲しいNEWSとどうでもいい話：句首的「悲しいニュース」在間奏裡被幻聽過，
  //    只有句尾的「どうでもいい話」有 whisper 的逐字時間。
  2: [
    [56.81, 57.21], [57.21, 57.58], [57.58, 57.95],   // 悲しい
    [57.95, 58.05], [58.05, 58.15], [58.15, 58.25], [58.25, 58.40],  // NEWS
    [58.40, 59.01],                                   // と
    [59.01, 59.43], [59.43, 59.85],                  // どう
    [59.85, 60.28], [60.28, 60.70],                  // でも
    [60.70, 61.13], [61.13, 61.55],                  // いい
    [61.55, 62.00],                                  // 話
  ],
};

const round = v => Math.round(v * 1000) / 1000;

// ---- 正規化與比對用的字 ------------------------------------------------------------
const normChar = c => {
  c = c.normalize('NFKC');
  if (c >= 'ァ' && c <= 'ヺ') c = String.fromCharCode(c.charCodeAt(0) - 0x60);
  return c;
};
// 比對鍵：去掉空白與標點，並把「の」視為「ん」（副歌的官方歌詞是「んでしょう」，
// LRC 有些版本寫成「のでしょう」）。
const key = text => [...text].map(normChar).filter(c => !SKIP.test(c)).join('').replace(/の/g, 'ん');

// ---- LRC ---------------------------------------------------------------------------
function parseLRC(text) {
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\[(\d+):(\d+(?:\.\d+)?)\](.*)$/);
    if (!m) continue;
    out.push({t: +m[1] * 60 + +m[2], text: m[3].trim()});
  }
  return out.sort((a, b) => a.t - b.t);
}

// ---- 歌詞行對到 LRC 行 -------------------------------------------------------------
function matchLines(ja, lrc) {
  // LRC 前三行是曲目資訊（作詞／作曲／編曲），不算歌詞。
  const entries = lrc.filter(e => !/作词|作曲|编曲/.test(e.text));
  const mapped = [];
  let cursor = 0;
  for (const line of ja) {
    const k = key(line);
    let best = null;
    for (let j = cursor; j < entries.length; j++) {
      const e = entries[j];
      if (!e.text) {                     // 間奏標記：只在句子之前出現
        if (!best) { best = {index: j, time: e.t, score: -1, break: true}; }
        continue;
      }
      const ek = key(e.text);
      if (!ek) continue;
      // 以整句比對：LRC 那句必須是這行開頭的近似寫法。
      const n = Math.min(ek.length, k.length);
      let hit = 0;
      for (let i = 0; i < n; i++) if (ek[i] === k[i]) hit++;
      const score = hit / Math.max(ek.length, 1);
      if (!best || score > best.score) best = {index: j, time: e.t, score};
      if (score >= 0.95) break;
    }
    if (!best) throw new Error(`找不到對應的 LRC 行：${line}`);
    mapped.push({index: best.index, time: best.time, score: best.score});
    cursor = best.index + 1;
  }
  return {entries, mapped};
}

// ---- ASR 字元與整首歌對齊 ----------------------------------------------------------
function asrChars(tokens) {
  const out = [];
  for (const seg of tokens) {
    for (const w of seg.words || []) {
      if (HALLUCINATION.some(([a, b]) => w.s >= a && w.s < b)) continue;
      const cs = [...String(w.w).normalize('NFKC')].map(normChar).filter(c => c && !SKIP.test(c));
      if (!cs.length) continue;
      const s = +w.s, e = +w.e;
      const span = Math.max(1e-3, e - s);
      cs.forEach((c, i) => out.push({c, s: s + span * i / cs.length, e: s + span * (i + 1) / cs.length}));
    }
  }
  return out;
}

function lyricChars(lines) {
  const out = [];
  lines.forEach((line, li) => {
    for (const c of line) {
      if (SKIP.test(c)) continue;
      out.push({c: normChar(c), li});
    }
  });
  return out;
}

// 整首歌一次 Levenshtein 對齊（與 tools/build-fill.py 相同），回傳完全相同的配對。
function align(a, l) {
  const n = a.length, m = l.length;
  const INF = 1 << 30;
  let prev = Array.from({length: m + 1}, (_, j) => j);
  const back = [];
  for (let i = 1; i <= n; i++) {
    const cur = new Array(m + 1).fill(INF);
    cur[0] = i;
    const row = new Uint8Array(m + 1);
    const ac = a[i - 1].c;
    for (let j = 1; j <= m; j++) {
      const cost = ac === l[j - 1].c ? 0 : 1;
      let best = prev[j - 1] + cost, mv = 0;
      if (prev[j] + 1 < best) { best = prev[j] + 1; mv = 1; }
      if (cur[j - 1] + 1 < best) { best = cur[j - 1] + 1; mv = 2; }
      cur[j] = best; row[j] = mv;
    }
    back.push(row); prev = cur;
  }
  const pairs = [];
  let i = n, j = m;
  while (i > 0 && j > 0) {
    const mv = back[i - 1][j];
    if (mv === 0) { pairs.push([i - 1, j - 1]); i--; j--; }
    else if (mv === 1) i--;
    else j--;
  }
  pairs.reverse();
  return pairs;
}

// ---- 主流程 -------------------------------------------------------------------------
const ja = fs.readFileSync(path.join(REF, 'love2000-lyrics-ja.txt'), 'utf8').split(/\r?\n/).filter(l => l.trim());
const zh = fs.readFileSync(path.join(REF, 'love2000-lyrics-zh.txt'), 'utf8').split(/\r?\n/).filter(l => l.trim());
if (ja.length !== zh.length) throw new Error(`歌詞 ${ja.length} 行、翻譯 ${zh.length} 行，行數不符`);

const lrc = parseLRC(fs.readFileSync(path.join(REF, 'love2000-lrc.txt'), 'utf8'));
const {entries, mapped} = matchLines(ja, lrc);
mapped.forEach((m, i) => {
  if (m.score < 0.6) console.warn(`  ! 第 ${i + 1} 句的 LRC 比對分數偏低（${m.score.toFixed(2)}）：${ja[i]}`);
});

const tokens = JSON.parse(fs.readFileSync(path.join(WORK, 'asr-merged.json'), 'utf8'));
const A = asrChars(tokens);
const L = lyricChars(ja);
const anchors = new Map();
for (const [ai, lj] of align(A, L)) anchors.set(lj, {s: A[ai].s, e: A[ai].e});

const lines = [];
for (let i = 0; i < ja.length; i++) {
  const start = mapped[i].time;
  // 這一句唱到哪裡：往後掃到下一個事件為止。
  // LRC 的空白行是間奏標記，標記前的歌聲到那裡就結束；
  // 沒有間奏標記時，這一句唱到下一句 LRC 的起唱為止。
  const limit = i + 1 < mapped.length ? mapped[i + 1].index : entries.length;
  let end = null;
  for (let j = mapped[i].index + 1; j < limit; j++) {
    if (!entries[j].text) { end = entries[j].t; break; }   // 間奏標記
  }
  if (end === null) {
    if (i + 1 < mapped.length) end = entries[limit].t;
    else {
      // 最後一句：以 whisper 認到的最後一個字為準（幻聽已排除）。
      const idxs = L.map((x, k) => x.li === i ? k : -1).filter(k => k >= 0);
      const last = idxs.filter(k => anchors.has(k)).pop();
      end = last ? anchors.get(last).e : start + 4;
    }
  }
  end = Math.max(start + 0.5, end - 0.05);

  const idxs = L.map((x, k) => x.li === i ? k : -1).filter(k => k >= 0);
  const t = [];
  if (FULL[i]) {
    if (FULL[i].length !== idxs.length) throw new Error(`第 ${i + 1} 句：寫死 ${FULL[i].length} 格，歌詞 ${idxs.length} 格，字數不符`);
    for (const [s, e] of FULL[i]) t.push([round(s), round(e)]);
  } else {
    // 有逐字時間的字用它，缺的中間補；最後再對齊 LRC 的起唱時間。
    const known = idxs.map(k => anchors.get(k) || null);
    const times = [];
    for (let c = 0; c < idxs.length; c++) {
      const hit = known[c];
      if (hit) { times.push([hit.s, hit.e]); continue; }
      // 往前找一個有時間的字，往後找一個有時間的字，中間平均分配。
      let prev = null;
      for (let p = c - 1; p >= 0; p--) if (known[p]) { prev = known[p]; break; }
      let next = null;
      for (let q = c + 1; q < idxs.length; q++) if (known[q]) { next = known[q]; break; }
      const a = prev ? prev.e : start;
      const b = next ? next.s : end;
      const step = Math.max(0.02, (b - a) / (c + 1));
      times.push([a, a + step]);
    }
    // 整句平移到 LRC 的起唱時間。
    const first = times[0][0];
    const shift = start - first;
    for (const p of times) { p[0] += shift; p[1] += shift; }
    // 收尾對齊到 LRC 的下一個事件：整句縮放成[start, end]。
    const last = times[times.length - 1];
    if (last[1] > times[0][0] + 0.01) {
      const scale = (end - times[0][0]) / (last[1] - times[0][0]);
      for (const p of times) {
        p[0] = times[0][0] + (p[0] - times[0][0]) * scale;
        p[1] = times[0][0] + (p[1] - times[0][0]) * scale;
      }
    }
    for (const p of times) t.push([round(p[0]), round(p[1])]);
  }

  // 逐字時間要單調遞增，也不能超出這一句的範圍。
  for (let k = 0; k < t.length; k++) {
    if (t[k][0] < start) t[k][0] = round(start);
    if (t[k][1] > end) t[k][1] = round(end);
    if (t[k][1] <= t[k][0]) t[k][1] = round(t[k][0] + 0.02);
    if (k > 0 && t[k][0] < t[k - 1][1]) t[k][0] = round(t[k - 1][1]);
    if (t[k][1] <= t[k][0]) t[k][1] = round(t[k][0] + 0.02);
  }
  lines.push({i, jp: ja[i], start: t[0][0], end: t[t.length - 1][1], t});
}

// 中文填色跟著主句的進度走。
lines.forEach(line => {
  const count = [...zh[line.i]].filter(c => !SKIP.test(c)).length;
  const span = Math.max(0.05, line.end - line.start);
  line.z = Array.from({length: count}, (_, k) => [round(line.start + span * k / count), round(line.start + span * (k + 1) / count)]);
});

fs.writeFileSync(FILL, JSON.stringify({
  song: TITLE,
  note: '起唱時間依网易云這張專輯的逐句 LRC，句內逐字時間依 whisper-cli（large-v3-turbo, DTW）；前奏與兩處間奏的幻聽不採用。',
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
  return `${i + 1}\n${ts(start)} --> ${ts(end)}\n${ja[i]}\n${zh[i]}`;
});
fs.writeFileSync(SRT, blocks.join('\n\n') + '\n');

for (const line of lines) {
  console.log(`${String(line.i + 1).padStart(3)} ${line.start.toFixed(2).padStart(7)} ${line.end.toFixed(2).padStart(7)} ${line.jp}`);
}
console.log(`\n→ ${path.relative(ROOT, FILL)} / ${path.relative(ROOT, SRT)}（${lines.length} 句）`);

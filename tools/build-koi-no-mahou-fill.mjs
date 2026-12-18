#!/usr/bin/env node
// 「恋の魔法」（Orange blossom：青柳柑奈（CV:MAKO）＆藁園文花（CV:石川綾乃））
// 的逐字填色時間軸。
//
// 輸入：
//   .zwork/koegoto/asr-merged.json   whisper-cli 的逐字 token 時間戳
//   .zwork/koegoto/lyrics-ja.txt     30 行日文歌詞
// 輸出：
//   assets/ref/koegoto/koi-no-mahou.json   每句 start/end 與逐字 [起,訖]
//
// 對齊方式：整首歌的歌詞字與 ASR 字做一次 Levenshtein 對齊，對上的字沿用 ASR 的時間；
// 對不上的字（ASR 幻聽、漏字）在前後兩個對上的字之間平均分配（句頭接句首、句尾接句尾）。
//
// 用法：node tools/build-koi-no-mahou-fill.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/koegoto');
const OUT = path.join(root, 'assets/ref/koegoto/koi-no-mahou.json');

// pv.js 的 SKIP_FILL：空白與標點不唱，也不佔填色時間。
const SKIP_FILL = /[\s\p{P}\p{S}]/u;
const norm = c => {
  c = c.normalize('NFKC');
  if (c >= '\uFF61' && c <= '\uFF9F') c = String.fromCharCode(c.charCodeAt(0) - 0x60);
  return c;
};
// 比對用的字：略去空白標點，並把片假名轉成平假名。
const key = c => {
  c = norm(c);
  if (/[\s\p{P}\p{S}]/u.test(c)) return '';
  if (c >= '\u30A1' && c <= '\u30F6') c = String.fromCharCode(c.charCodeAt(0) - 0x60);
  return c;
};

function align(a, b) {
  const n = a.length, m = b.length;
  let prev = Array.from({length: m + 1}, (_, j) => j);
  const back = [];
  for (let i = 1; i <= n; i++) {
    const cur = new Array(m + 1).fill(0);
    cur[0] = i;
    const row = new Uint8Array(m + 1);
    for (let j = 1; j <= m; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = prev[j - 1] + cost, step = 0;
      if (prev[j] + 1 < best) { best = prev[j] + 1; step = 1; }
      if (cur[j - 1] + 1 < best) { best = cur[j - 1] + 1; step = 2; }
      cur[j] = best;
      row[j] = step;
    }
    back.push(row);
    prev = cur;
  }
  let i = n, j = m;
  const pairs = [];
  while (i > 0 && j > 0) {
    const step = back[i - 1][j];
    if (step === 0) {
      if (a[i - 1] === b[j - 1]) pairs.push([i - 1, j - 1]);
      i--; j--;
    } else if (step === 1) i--;
    else j--;
  }
  return pairs.reverse();
}

const asr = JSON.parse(fs.readFileSync(path.join(WORK, 'asr-merged.json'), 'utf8'));
const lines = fs.readFileSync(path.join(WORK, 'lyrics-ja.txt'), 'utf8').split(/\r?\n/).filter(l => l.trim());

// 幾處 whisper 整段幻聽或漏字，用提示詞重跑該視窗後人工定出這一句的起音位置。
const OVERRIDES = {
  3:  {start: 34.9},   // 風呂(バス)：ASR 只聽到「バス」，風呂擠在「かも?!」結束前
  13: {start: 105.0},  // 手と手あわせて：ASR 幻聽成「デッドで合わせて」
  23: {start: 213.0},  // 巡る巡る：這段是間奏，whisper 只幻聽出「初音ミクめる」
};

// 歌詞字（含行號）。注音「風呂(バス)」在 pv.js 會當成主字＋注音兩塊，
// 填色只有主字吃時間，所以這裡同時記下每個填色字對應到整行第幾個字。
const RUBY = /([一-鿿々〆ヶ]+|[A-Za-z]+(?: +[A-Za-z]+)*)[(（]([ぁ-ゟ゠-ヿ]+)[)）]/gu;
const lChars = [], lLine = [], lFill = [];
let ai = 0;
lines.forEach((line, li) => {
  const fill = [];
  let last = 0;
  const push = (c, fillable) => {
    if (SKIP_FILL.test(c)) return;
    lChars.push(key(c));
    lLine.push(li);
    if (fillable) fill.push(ai);
    ai++;
  };
  for (const m of line.matchAll(RUBY)) {
    for (const c of line.slice(last, m.index)) push(c, true);
    for (const c of m[1]) push(c, true);          // 主字吃時間
    for (const c of m[2]) push(c, false);         // 注音不填色
    last = m.index + m[0].length;
  }
  for (const c of line.slice(last)) push(c, true);
  lFill.push(fill);
});

// ASR 字（token 內的字平分 token 的時間）
const aChars = [], aTime = [];
for (const seg of asr) {
  const w = (seg.text || '').trim();
  if (!w) continue;
  const chars = [...w].map(key).filter(Boolean);
  if (!chars.length) continue;
  const s = seg.start, e = seg.end, span = Math.max(1e-3, e - s);
  chars.forEach((c, i) => {
    aChars.push(c);
    aTime.push([s + span * i / chars.length, s + span * (i + 1) / chars.length]);
  });
}

console.error(`ASR ${aChars.length} 字 / 歌詞 ${lChars.length} 字`);
const pairs = align(aChars, lChars);
console.error(`對上 ${pairs.length} 字（${(pairs.length / lChars.length * 100).toFixed(1)}%）`);

const times = new Array(lChars.length).fill(null);
for (const [ai, li] of pairs) times[li] = aTime[ai];

// 每句的字區間
const range = lines.map(() => null);
for (let i = 0; i < lChars.length; i++) {
  const li = lLine[i];
  if (!range[li]) range[li] = [i, i];
  else range[li][1] = i;
}

// 沒對上的字：句頭、句尾各自在相鄰的對上字之間平均分配。
// 句頭若有人工指定的起音時間（OVERRIDES），就從那裡起算。
const nextAnchor = i => {
  let n = i + 1;
  while (n < times.length && !times[n]) n++;
  return n < times.length ? n : -1;
};
const prevAnchor = i => {
  let p = i - 1;
  while (p >= 0 && !times[p]) p--;
  return p >= 0 ? p : -1;
};
lines.forEach((_, li) => {
  const [a, b] = range[li];
  let first = a;
  while (first <= b && !times[first]) first++;
  let last = b;
  while (last >= a && !times[last]) last--;

  // 整句都沒對上（whisper 整段幻聽）：介於前後兩個對上的字之間平均分配
  if (first > b) {
    const n = b - a + 1;
    const p = prevAnchor(a - 1);
    const nx = nextAnchor(b + 1);
    let lo = p >= 0 ? times[p][1] : 0;
    if (OVERRIDES[li]?.start != null) lo = OVERRIDES[li].start;
    const hi = nx >= 0 ? times[nx][0] : lo + n * 0.2;
    for (let i = a; i <= b; i++) {
      const k = (i - a) / n;
      times[i] = [lo + (hi - lo) * k, lo + (hi - lo) * (k + 1 / n)];
    }
    return;
  }

  // 句頭：從起音時間（或前一句的最後一個字）分到第一個對上的字
  if (first > a) {
    const n = first - a;
    const p = prevAnchor(a - 1);
    let lo = p >= 0 ? times[p][1] : 0;
    if (OVERRIDES[li]?.start != null) lo = OVERRIDES[li].start;
    const hi = times[first][0];
    for (let i = a; i < first; i++) {
      const k = (i - a) / n;
      times[i] = [lo + (hi - lo) * k, lo + (hi - lo) * (k + 1 / n)];
    }
  }
  // 句尾：從最後一個對上的字分到下一個對上的字
  if (last < b) {
    const n = b - last;
    const nx = nextAnchor(b + 1);
    const lo = times[last][1];
    const hi = nx >= 0 ? times[nx][0] : lo + n * 0.2;
    for (let i = last + 1; i <= b; i++) {
      const k = (i - last - 1) / n;
      times[i] = [lo + (hi - lo) * k, lo + (hi - lo) * (k + 1 / n)];
    }
  }
});

// 句中漏掉的字：在前後兩個對上的字之間平均分配
for (let i = 0; i < times.length; i++) {
  if (times[i]) continue;
  const p = prevAnchor(i), n = nextAnchor(i);
  if (p >= 0 && n >= 0) {
    const lo = times[p][1], hi = times[n][0], steps = n - p;
    const k = (i - p) / steps;
    times[i] = [lo + (hi - lo) * k, lo + (hi - lo) * (k + 1 / steps)];
  } else if (n >= 0) times[i] = times[n];
  else if (p >= 0) times[i] = times[p];
  else times[i] = [0, 0];
}

// 逐行輸出（只取吃時間的填色字）
const out = [];
lines.forEach((_, li) => {
  const t = lFill[li].map(i => times[i]);
  if (!t.length) throw Error(`第 ${li + 1} 行沒有字`);
  if (t.some(x => !x)) throw Error(`第 ${li + 1} 行有字沒有時間：${lines[li]}`);
  const start = t[0][0], end = t[t.length - 1][1];
  out.push({
    i: li,
    jp: lines[li],
    start: +start.toFixed(2),
    end: +end.toFixed(2),
    t: t.map(([s, e]) => [+s.toFixed(3), +e.toFixed(3)]),
  });
});

fs.mkdirSync(path.dirname(OUT), {recursive: true});
fs.writeFileSync(OUT, JSON.stringify({
  song: '恋の魔法',
  note: '依這份錄音對齊日文音素。中文填色隨主句進度，低信心處在句內插值。',
  lines: out,
}, null, 1));

out.forEach(l => {
  const gaps = l.t.slice(1).map((t, k) => +(t[0] - l.t[k][1]).toFixed(2));
  const big = gaps.filter(g => g > 1.2).length;
  console.log(`${String(l.i + 1).padStart(2)} ${l.start.toFixed(2)}-${l.end.toFixed(2)} ${l.jp}${big ? `  ⚠ 停頓 ${big}` : ''}`);
});
console.log(`→ ${path.relative(root, OUT)}`);

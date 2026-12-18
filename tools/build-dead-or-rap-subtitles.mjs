#!/usr/bin/env node
// 「DEAD or RAP!!!」（フランシュシュ／TVアニメ『ゾンビランドサガ』劇中歌）的
// 日中雙語字幕與逐字填色時間軸。
//
// 這首是 rap，句子之間幾乎沒有停頓，所以時間軸用兩層方式取得：
//   - tools/probe-dead-or-rap-windows.mjs：每 10 秒開一個 20 秒視窗跑 whisper-cli
//     （large.v3-turbo，DTW token 時間），覆蓋整首。
//   - tools/probe-dead-or-rap-fine.mjs：換句點再切小視窗補測，修正切窗在句邊界的偏差。
//   - tools/probe-dead-or-rap-lines.mjs：逐句切視窗，並把該句歌詞當成 whisper 的初始提示，
//     讓模型在聽不清楚的饒舌處也用正確的漢字轉寫，token 時間才對得上歌詞。
//     這一層是填色時間軸的主要來源（line-<i>.json）。
//
// 每句的時間窗是照著音訊一句一句對過的（rap 的段落分界靠聽beat與人聲進出來定）：
//   - 0.40–34.30　第一段 rap
//   - 34.30–40.00　「ブンブスキカカ」節拍間奏，不掛字幕
//   - 40.00–52.05　第二段 rap
//   - 52.05–62.00　「ヨッハッハ」吆喝間奏，不掛字幕
//   - 62.00–95.15　第三段 rap
//   - 95.15–96.95　間奏，不掛字幕
//   - 96.95–133.60　第四段 rap
//   - 133.60–145.01　尾奏，不掛字幕
//
// 用法：node tools/build-dead-or-rap-subtitles.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(ROOT, 'assets/ref/zls');
const SRT = path.join(ROOT, 'subtitles/dead-or-rap.srt');
const FILL = path.join(REF, 'dead-or-rap.json');

const LEAD = 0.20;   // 歌詞卡比人聲早 0.2 秒上卡
const TAIL = 0.45;   // 唱完之後歌詞卡再多留 0.45 秒

// pv.js 的 SKIP_FILL：空白與標點不唱，也不佔填色時間。
const SKIP_FILL = /[\s\p{P}\p{S}]/u;
const norm = c => {
  c = c.normalize('NFKC');
  if (c >= '\uFF61' && c <= '\uFF9F') c = String.fromCharCode(c.charCodeAt(0) - 0x60);
  return c;
};
const charsOf = text => [...text].filter(c => !SKIP_FILL.test(c)).map(norm);

function align(lyric, asr) {
  const n = asr.length, m = lyric.length;
  let prev = Array.from({length: m + 1}, (_, j) => j);
  const back = [];
  for (let i = 1; i <= n; i++) {
    const cur = new Array(m + 1).fill(0);
    cur[0] = i;
    const row = new Uint8Array(m + 1);
    for (let j = 1; j <= m; j++) {
      const cost = asr[i - 1] === lyric[j - 1] ? 0 : 1;
      let best = prev[j - 1] + cost, step = 0;
      if (prev[j] + 1 < best) { best = prev[j] + 1; step = 1; }
      if (cur[j - 1] + 1 < best) { best = cur[j - 1] + 1; step = 2; }
      cur[j] = best;
      row[j] = step;
    }
    back.push(row);
    prev = cur;
  }
  const pairs = [];
  let i = n, j = m;
  while (i > 0 && j > 0) {
    const step = back[i - 1][j];
    if (step === 0) {
      if (asr[i - 1] === lyric[j - 1]) pairs.push([j - 1, i - 1]);
      i--; j--;
    } else if (step === 1) i--;
    else j--;
  }
  return pairs.reverse();
}

// 每句的時間窗（起唱、唱完）。逐句對過音訊，不是等分推算。
const WINDOWS = [
  [0.40, 5.25],   // 1  全然ゾンビ隠す気ないやん！　アイドル首とれんやろ？
  [5.45, 10.00],  // 2  どっから見ても人間だと？　何処に首取れる人間がおると？
  [10.15, 12.95], // 3  頭腐っとるんかバカゾンビィィィッ！
  [13.00, 18.20], // 4  てめ上等だコラ。いい度胸だ。マジで宝当神社までぶっとばす！
  [18.25, 23.15], // 5  ゾンビがバレたらわたしら終わり！　言ってる意味があんたおわかり？
  [23.15, 28.50], // 6  呑気な事ばっか言ってばっかりのゾンビは鈍器で頭パッカーンだ！
  [28.55, 34.30], // 7  同じことばっか何度言わせんだ！　警察にだって銃撃たれてんだ！
  [40.00, 43.00], // 8  そんなんではいそうですかってなるか馬鹿
  [43.00, 46.10], // 9  ハンドル握って死んだアタシがゾンビのアイドルだ？
  [46.05, 49.30], // 10 アホか！　お前みたいにいいなりがいいなら
  [49.30, 52.05], // 11 アタシはあのまま寝てた方がマシだ！
  [62.00, 66.95], // 12 私だってなんも思い出せない、けどライブで感じた懐かしい感覚。
  [67.00, 71.95], // 13 いい子ちゃんでもいいなりでもない、文句ばっかりより全然いいじゃない！
  [72.00, 75.95], // 14 思い出したら何か変わんのか？　仲間にゃ会えねえ
  [76.00, 77.95], // 15 たまごっちだってもう育てらんねえ！
  [78.00, 82.20], // 16 アタシら終わってんだよ！　もう何も変わりゃしねえよ！
  [82.25, 84.95], // 17 まだ終わっちゃいねえだろ！　むしろ始まったばっかだろ！
  [84.95, 87.50], // 18 前に進むしかねえ！　じゃなきゃ生きる屍！
  [87.50, 91.70], // 19 まだ動くギリギリ、考えれる限り、逃げずにやれよ！
  [91.75, 95.00], // 20 ぶっこんでこいよ特攻隊長！
  [96.95, 99.05], // 21 おいそこでつったってるてめえらもだYO！
  [99.05, 102.00],// 22 できっこないとか言ってんじゃねえよ！
  [102.00, 105.25],// 23 最高の才能持ってるくせして何もしねえで諦めちゃただの敗北。
  [105.25, 112.00],// 24 出来ない理由考えんじゃねえ！　出来る方法見つけようZE！
  [112.00, 117.00],// 25 ボロボロのゾンビが本気でやんなら、心はまだまだ腐りゃしねえ！
  [117.00, 120.85],// 26 じいちゃんばあちゃんてめぇらもだYO！
  [120.90, 124.80],// 27 ぼんやり老後なんて考えんな！　縁側？一服？落ち着いてんな！
  [124.80, 128.60],// 28 高齢化？そうですか。なら今こそシルバーの意地見せる番。
  [128.60, 132.20],// 29 老害なんて言わせねえYO！　生涯現役大往生！
  [132.20, 133.60],// 30 BANG！
];

const lyrics = fs.readFileSync(path.join(REF, 'dead-or-rap-ja.txt'), 'utf8').split(/\r?\n/).filter(l => l.trim());
const zh = fs.readFileSync(path.join(REF, 'dead-or-rap-zh.txt'), 'utf8').split(/\r?\n/).filter(l => l.trim());
if (lyrics.length !== zh.length) throw Error(`歌詞 ${lyrics.length} 行 / 翻譯 ${zh.length} 行`);
if (lyrics.length !== WINDOWS.length) throw Error(`歌詞 ${lyrics.length} 行 / 時間窗 ${WINDOWS.length} 個`);

// 吆喝聲（沒有詞，只有喊聲）：填色時間直接照喊聲的位置分配。
const SHOUTS = {29: [132.20, 132.90]};

const asr = JSON.parse(fs.readFileSync(path.join(ROOT, '.zwork/dead-or-rap/asr-merged.json'), 'utf8'));
const lines = [];
let weak = 0;
lyrics.forEach((jp, idx) => {
  const [winStart, winEnd] = WINDOWS[idx];
  const chars = charsOf(jp);
  // 優先用逐句提示轉寫（漢字正確、時間對得上），沒有就用切窗的粗時間軸。
  const lineFile = path.join(ROOT, `.zwork/dead-or-rap/line-${idx}.json`);
  let tokens = fs.existsSync(lineFile)
    ? JSON.parse(fs.readFileSync(lineFile, 'utf8')).words
    : asr.filter(t => t.e > winStart - 0.4 && t.s < winEnd + 0.4);
  tokens = tokens.filter(t => t.e > winStart - 0.4 && t.s < winEnd + 0.4);
  const asrChars = [], asrS = [], asrE = [];
  for (const t of tokens) {
    const cs = [...t.w].map(norm).filter(c => !SKIP_FILL.test(c));
    if (!cs.length) continue;
    const span = Math.max(0.05, t.e - t.s);
    cs.forEach((c, k) => {
      asrChars.push(c);
      asrS.push(t.s + span * k / cs.length);
      asrE.push(t.s + span * (k + 1) / cs.length);
    });
  }
  const s = new Array(chars.length).fill(null);
  const e = new Array(chars.length).fill(null);
  let hit = 0;
  for (const [lj, ai] of align(chars, asrChars)) {
    if (asrChars[ai] !== chars[lj] || s[lj] != null) continue;
    s[lj] = Math.min(winEnd, Math.max(winStart, asrS[ai]));
    e[lj] = Math.min(winEnd, Math.max(winStart, asrE[ai]));
    hit++;
  }
  // 對不上的字：在前後對上的字之間平均分配。
  let k = 0;
  while (k < chars.length) {
    if (s[k] != null) { k++; continue; }
    let j = k;
    while (j < chars.length && s[j] == null) j++;
    const a = k ? e[k - 1] : winStart;
    const b = j < chars.length ? s[j] : winEnd;
    const step = (b - a) / Math.max(1, j - k);
    for (let q = k; q < j; q++) { s[q] = a + step * (q - k); e[q] = a + step * (q - k + 1); }
    k = j;
  }
  // 單調、每字至少 60 毫秒，整句不超出時間窗。
  for (let q = 0; q < chars.length; q++) {
    if (q) s[q] = Math.max(s[q], e[q - 1]);
    e[q] = Math.max(e[q], s[q] + 0.06);
    s[q] = Math.min(s[q], winEnd - 0.06);
    e[q] = Math.min(e[q], winEnd);
  }
  // 「BANG！」是吆喝聲，whisper 把它聽成英文，沒有字對得上，就照吆喝的位置均勻分配。
  const shout = SHOUTS[idx];
  if (shout) {
    const [a, b] = shout;
    chars.forEach((_, q) => {
      s[q] = a + (b - a) * q / chars.length;
      e[q] = a + (b - a) * (q + 1) / chars.length;
    });
  }
  const start = winStart, end = winEnd;
  const ratio = hit / Math.max(1, chars.length);
  if (ratio < 0.6) weak++;
  lines.push({
    i: idx, jp,
    start: +start.toFixed(3), end: +end.toFixed(3),
    ...(ratio < 0.85 ? {note: `matched ${hit}/${chars.length}`} : {}),
    t: s.map((v, q) => [+v.toFixed(3), +e[q].toFixed(3)]),
  });
  console.log(`${String(idx + 1).padStart(2)} ${start.toFixed(2)}-${end.toFixed(2)} hit=${hit}/${chars.length}  ${jp.slice(0, 30)}`);
});

fs.writeFileSync(FILL, JSON.stringify({
  song: 'DEAD or RAP！！！',
  note: '逐字填色時間軸：whisper-cli 切窗＋換句點補測後逐字對齊，時間窗逐句對過音訊（tools/build-dead-or-rap-subtitles.mjs）。',
  lines,
}, null, 1) + '\n');

const ts = t => {
  const ms = Math.round(t * 1000);
  const p = (v, w = 2) => String(v).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
let prevEnd = 0;
const cues = lines.map((line, i) => {
  const next = lines[i + 1]?.start ?? line.end + 1.0;
  const start = Math.max(prevEnd, line.start - LEAD);
  let end = Math.min(next - 0.05, line.end + TAIL);
  if (end <= start + 0.3) end = start + 0.9;
  prevEnd = end;
  return {start, end, jp: line.jp, zh: zh[i]};
});
fs.mkdirSync(path.dirname(SRT), {recursive: true});
fs.writeFileSync(SRT, cues.map((c, i) => `${i + 1}\n${ts(c.start)} --> ${ts(c.end)}\n${c.jp}\n${c.zh}\n`).join('\n'));
console.log(`→ ${path.relative(ROOT, FILL)}（${lines.length} 句，${weak} 句對到的字少）`);
console.log(`→ ${path.relative(ROOT, SRT)}`);

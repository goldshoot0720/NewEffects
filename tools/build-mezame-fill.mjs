#!/usr/bin/env node
// 「目覚めRETURNER」（フランシュシュ／TVアニメ「ゾンビランドサガ」）的逐字填色時間軸
// 與日中雙語字幕。
//
// 時間軸來源：
//   - tools/probe-mezame.mjs（whisper-cli 多視窗逐字）與 tools/probe-mezame-prompt.mjs
//     （帶歌詞提示詞再跑一輪）→ tools/merge-mezame-asr.mjs、tools/consensus-mezame-asr.py。
//   - 句子的起訖另外用音訊理解模型逐段複核過（.zwork/mezame/cuts/），WINDOWS
//     是複核後的結果：這首歌英文詞很多（Succeed／Proceed／Dreaming／Changing／
//     Dancing／Cut IN），還有「アー」的語音與 166–191 秒的長間奏，whisper 在這些
//     地方會聽錯或幻聽，句界只能靠音訊模型修正。
//   - 句內每個字的時間用 whisper 的對齊結果等比縮放到複核後的句界，保留原來
//     字與字之間的疏密。
//
// 輸入： .zwork/mezame/lyrics-ja.txt   帶注音的原文
//        .zwork/mezame/lyrics-zh.txt   繁中翻譯
//        .zwork/mezame/fill-base.json  tools/build-fill.py 的初步對齊
// 輸出： assets/ref/zls/mezame-returner.json   逐字填色時間軸
//        subtitles/mezame-returner.srt         日中雙語字幕
//
// 用法：node tools/build-mezame-fill.mjs
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(root, 'assets/ref/zls');
const WORK = path.join(root, '.zwork/mezame');
const FILL = path.join(REF, 'mezame-returner.json');
const SRT = path.join(root, 'subtitles/mezame-returner.srt');
const TITLE = '目覚めRETURNER';

const LEAD = 0.20;   // 歌詞卡比人聲早 0.2 秒上卡
const TAIL = 0.45;   // 唱完後歌詞卡再多留 0.45 秒

// 漢字(かな) → 只留漢字；pv.js 的斷詞也是這樣算字數的。
const stripRuby = s => s.replace(/([一-鿿々〆ヶ]+)[(（][ぁ-ゟ゠-ヿ]+[)）]/gu, '$1');

const ja = fs.readFileSync(path.join(WORK, 'lyrics-ja.txt'), 'utf8').split('\n').filter(l => l.trim());
const zh = fs.readFileSync(path.join(WORK, 'lyrics-zh.txt'), 'utf8').split('\n').filter(l => l.trim());
if (ja.length !== zh.length) throw new Error(`翻譯 ${zh.length} 行，歌詞 ${ja.length} 行`);

fs.mkdirSync(WORK, {recursive: true});
const singJa = path.join(WORK, 'sing-ja.txt');
fs.writeFileSync(singJa, ja.map(stripRuby).join('\n') + '\n');

const py = process.env.PYTHON || 'python3';
execFileSync(py, [
  path.join(root, 'tools/build-fill.py'),
  singJa,
  path.join(WORK, 'lyrics-zh.txt'),
  path.join(WORK, 'asr-consensus.json'),
  path.join(WORK, 'fill-base.json'),
  path.join(WORK, 'rough.srt'),
  TITLE,
], {stdio: 'inherit'});

// 每句的起訖（音訊模型複核後）。單位：秒。
const WINDOWS = [
  [9.00, 11.95],    // 1  目覚め RETURNER 願えばいいんだ
  [12.41, 15.80],   // 2  奇跡 感じてみたいんだ
  [17.33, 19.90],   // 3  目覚め RETURNER 望めばいいんだ
  [20.35, 25.60],   // 4  刺激 ギリギリなほど頂戴 大、大！
  [39.60, 43.30],   // 5  憧れたのはいつの頃の夢？
  [43.30, 46.60],   // 6  胸の奥に隠したストーリー
  [46.60, 49.80],   // 7  色濃くした手ごわい現実(リアル)へと
  [50.02, 50.95],   // 8  消えちゃいそうで
  [51.02, 52.95],   // 9  I awake in the light！
  [53.02, 54.55],   // 10 バシッと決めたい この Succeed！
  [54.87, 56.30],   // 11 止まっちゃいけない この Proceed！
  [56.37, 57.95],   // 12 一心不乱でいく道中
  [58.02, 60.00],   // 13 柔らかい未来に邁進中
  [60.48, 67.10],   // 14 嗚呼 もうこれ以上、歩けない…
  [67.16, 70.20],   // 15 そんなことないでしょ？
  [70.23, 72.86],   // 16 ホラね 振り返ってみて
  [72.86, 75.45],   // 17 ぐるぐるぐるぐる…ぐるぐるぐる！
  [75.45, 75.70],   // 18 はい！
  [75.70, 76.80],   // 19 アイウィッシュ！
  [76.80, 77.55],   // 20 ああ一緒！
  [77.55, 79.16],   // 21 ともにフットスタンプ！
  [79.16, 81.20],   // 22 アンリミテッドな Dreaming！
  [81.20, 84.00],   // 23 アー、アー、アー、アー！
  [84.00, 86.30],   // 24 一人じゃない！
  [86.59, 89.90],   // 25 目覚め RETURNER 願えばいいんだ
  [90.01, 92.85],   // 26 気持ち 光り始めたんだ
  [92.91, 96.35],   // 27 目覚め RETURNER 想えばいいんだ
  [96.35, 100.80],  // 28 素敵 ワクワクなほど 超大 大、大！
  [100.89, 103.70], // 29 目指せ 目指せ 最上！最良！
  [103.75, 107.35], // 30 怖いものなどない！ナイ！ナイ！
  [107.36, 110.77], // 31 届け 届け 熱いキモチ
  [110.78, 114.60], // 32 奏でるソウルに Cut IN！
  [120.70, 124.15], // 33 わかったフリのいい子はヤメたよ
  [124.19, 127.45], // 34 想い描くちょっぴりのわがまま
  [127.50, 129.10], // 35 ビシッと変えたい この Changing！
  [129.15, 130.60], // 36 ステップやめない この Dancing！
  [130.60, 132.10], // 37 エナジー不足になる寸前
  [132.10, 133.70], // 38 描きたいフューチャーまだ点線
  [135.02, 141.80], // 39 嗚呼 でも少し、怖いの…
  [142.01, 144.30], // 40 そんなことないから
  [144.32, 146.80], // 41 ホラね 大丈夫だよ
  [146.80, 150.05], // 42 Fight！×8
  [150.16, 153.90], // 43 目覚め DREAMER 胸躍るんだ
  [154.18, 157.50], // 44 少し 無茶なくらいでもいいんだ
  [157.54, 160.90], // 45 目覚め DREAMER ときめきたいんだ
  [160.92, 166.00], // 46 やる気 ソワソワなほど 超大 大、大！
  [191.20, 193.80], // 47 アンリミテッドな Dreaming！
  [193.80, 197.10], // 48 アー、アー、アー、アー！
  [197.10, 198.85], // 49 あきらめない！
  [198.85, 202.22], // 50 目覚め RETURNER 目覚めていいんだ！
  [202.23, 205.08], // 51 無敵 夢見るキモチ
  [205.09, 208.40], // 52 超、超、超、超、大、大、大、DIE！
  [209.29, 212.00], // 53 目覚め RETURNER 願えばいいんだ
  [212.01, 215.20], // 54 奇跡 感じてみたいんだ
  [215.25, 218.60], // 55 目覚め RETURNER 望めばいいんだ
  [218.77, 223.90], // 56 素敵 ワクワクなほど 超大 大、大！
  [223.90, 225.90], // 57 願え！願え！最上！最良！
  [226.01, 229.00], // 58 叶わないものはない！ナイ！ナイ！
  [229.01, 232.95], // 59 届け 届け 熱いキモチ
  [233.00, 237.00], // 60 刹那のソウルに Cut IN！
];
if (WINDOWS.length !== ja.length) throw new Error(`時間窗 ${WINDOWS.length} 個，歌詞 ${ja.length} 行`);

const round = v => Math.round(v * 1000) / 1000;

const doc = JSON.parse(fs.readFileSync(path.join(WORK, 'fill-base.json'), 'utf8'));
doc.song = TITLE;
doc.note = '句界依音訊模型逐段複核，句內逐字時間為 whisper 對齊後等比縮放；注音（現実(リアル)）只算漢字本身，中文填色隨主句進度。';

doc.lines.forEach((line, i) => {
  const [ws, we] = WINDOWS[i];
  const base = line.t;
  const n = base.length;
  if (!n) throw new Error(`第 ${i + 1} 句沒有字`);
  // whisper 的句內邊界：b[k] 是第 k 個字的開頭，b[n] 是這句唱完的時間。
  const b = base.map(([s]) => s).concat(base[n - 1][1]);
  for (let k = 1; k < b.length; k++) {
    if (b[k] < b[k - 1]) b[k] = b[k - 1];      // 單調化
  }
  const bStart = b[0], bEnd = b[b.length - 1];
  const span = Math.max(1e-3, bEnd - bStart);
  const scale = v => ws + (v - bStart) / span * (we - ws);
  const s = b.map(scale);
  for (let k = 1; k < s.length; k++) {
    if (s[k] <= s[k - 1]) s[k] = s[k - 1] + 0.01;   // 每個字至少有一點時間
  }
  if (s[s.length - 1] > we) {                        // 擠不下就往回收
    s[s.length - 1] = we;
    for (let k = s.length - 2; k >= 0; k--) {
      if (s[k] > s[k + 1]) s[k] = s[k + 1];
    }
  }
  const t = [];
  for (let k = 0; k < n; k++) t.push([s[k], s[k + 1]]);
  line.t = t.map(([x, y]) => [round(x), round(y)]);
  line.start = line.t[0][0];
  line.end = line.t[line.t.length - 1][1];
  line.jp = ja[i];
  delete line.note;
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

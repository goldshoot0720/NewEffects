#!/usr/bin/env node
// 「ゼリーフィッシュ」（アイアンフリル／TVアニメ「ゾンビランドサガ」第7話挿入歌）
// 的逐字填色時間軸與日中雙語字幕。
//
// 這首歌的官方歌詞有兩種寫法：唱成假名的詞，官方把漢字寫在括號裡
// （「突然降りだした　(天気雨)」唱的是「あめあめ」）。所以：
//  1. 對齊時用 sing 版（把括號裡的漢字換回實際唱的假名），ASR 才認得出來；
//  2. 字幕與填色時間軸用官方版（保留括號裡的漢字寫法）。
//     括號裡的漢字比實際唱的假名少一個字時（天気雨 / あめあめ），
//     逐字時間要重新分配，讓漢字那幾個字剛好蓋住整段被唱的音節。
//
// KANA 表就是官方括號寫法對應的實際唱法；sing 版歌詞由這張表生出來，
// 括號組與 sing 字的對應關係因此不會對錯行。
//
// 時間軸來源：tools/probe-jellyfish.mjs（whisper-cli 多視窗逐字）→ tools/merge-jellyfish-asr.mjs。
// 對齊用 tools/build-fill.py（整首歌一次 Levenshtein 對齊）。
//
// 輸入： assets/ref/zls/lyrics-jellyfish-ja.txt    官方版歌詞（括號裡是漢字寫法）
//        assets/ref/zls/lyrics-jellyfish-sing.txt 實際唱的假名（由 KANA 表核對）
//        assets/ref/zls/lyrics-jellyfish-zh.txt    繁中翻譯
//        .zwork/jellyfish/asr-consensus.json        多視窗共識出來的逐字時間
// 輸出： assets/ref/zls/jellyfish.json   逐字填色時間軸
//        subtitles/jellyfish.srt         日中雙語字幕
//
// 用法：node tools/build-jellyfish-fill.mjs
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(root, 'assets/ref/zls');
const WORK = path.join(root, '.zwork/jellyfish');
const FILL = path.join(REF, 'jellyfish.json');
const SRT = path.join(root, 'subtitles/jellyfish.srt');
const TITLE = 'ゼリーフィッシュ';

// 官方括號裡的漢字 → 實際唱的假名
const KANA = {
  '天気雨': 'あめあめ',
  '季節に': 'きせつに',
  '色づく': 'いろづく',
  '波の向こう': 'なみのむこう',
  'ハレーション': 'ハレーション',
  '失くして': 'なくして',
  '見つけて': 'みつけて',
  '浴びて': 'あびて',
  '深く': 'ふかく',
  '抜けて': 'ぬけて',
  '揺れる': 'ゆれる',
  'もう少しだけ': 'もうすこしだけ',
  '君はまるで': 'きみはまるで',
  'エモーション': 'エモーション',
  'ヒカリも': 'ひかりも',
  '派手さも': 'はでさも',
  '走る': 'はしる',
  '遠く': 'とおく',
  'ふわる': 'ふわる',
  '子供のように': 'こどものように',
};

const readLines = file => fs.readFileSync(path.join(REF, file), 'utf8').split('\n').filter(l => l.trim());
const ja = readLines('lyrics-jellyfish-ja.txt');
const singRef = readLines('lyrics-jellyfish-sing.txt');
const zh = readLines('lyrics-jellyfish-zh.txt');
if (ja.length !== singRef.length || ja.length !== zh.length) {
  throw new Error(`歌詞 ${ja.length} 行 / sing ${singRef.length} 行 / 翻譯 ${zh.length} 行，對不起來`);
}

// 逐字時間只算唱出來的字：空白與標點（\p{P}\p{S}）不算，和 build-fill.py 一致。
const skippable = c => /[\s\p{P}\p{S}]/u.test(c);
const counted = text => [...text].filter(c => !skippable(c));
const round = v => Math.round(v * 1000) / 1000;

// ASR 在這幾處對不上或幻聽，手動修回正確的時間窗（行號 1-based）。
//   3  新たな…色づく：きせつに與色づく整段被丟掉，窗口只剩 0.7 秒
//   8  人を好きになるのって：開頭的「人」被算成上一句的「見つけて」
//   14 君と夏の太陽…：あびて被丟掉
//   18 君と夢の珊瑚礁…：珊瑚礁與抜けて被丟掉
//   25 恋するゼリーフィッシュ：後面有一段 ASR 幻聽出來的 jingle，窗口被撐開
//   26 真っ白なシャツ着た…：同一段幻聽把起點往後推
//   47 君と夏の太陽…：結尾段落的尾巴
//   51 君と夢の珊瑚礁…：同 18
const OVERRIDES = {
  3: [30.17, 35.60],
  6: [48.14, 53.60],
  7: [53.60, 59.20],
  8: [59.14, 64.39],
  14: [81.08, 83.70],
  18: [92.02, 95.30],
  21: [100.05, 102.92],
  25: [111.67, 113.60],
  26: [126.60, 133.90],
  35: [167.56, 170.20],
  47: [210.01, 219.60],
  51: [228.74, 231.72],
};

// 官方版 → sing 版，並記下每個括號組對應 sing 版幾個字。
function plan(display) {
  const segs = [];
  const re = /[(（][^()（）]*[)）]/g;
  let last = 0, m;
  while ((m = re.exec(display)) !== null) {
    for (const c of display.slice(last, m.index)) if (!skippable(c)) segs.push({plain: c});
    const kanji = m[0].slice(1, -1);
    const kana = KANA[kanji];
    if (!kana) throw new Error(`KANA 表沒有「${kanji}」`);
    segs.push({group: kanji, K: counted(kanji).length, N: counted(kana).length});
    last = m.index + m[0].length;
  }
  for (const c of display.slice(last)) if (!skippable(c)) segs.push({plain: c});
  return segs;
}

// sing 版由 KANA 表生出來（保留原本的空白），順便核對 lyrics-jellyfish-sing.txt 寫得對不對。
const sing = ja.map(line => line.replace(/[(（]([^()（）]*)[)）]/g, (_, kanji) => {
  const kana = KANA[kanji];
  if (!kana) throw new Error(`KANA 表沒有「${kanji}」`);
  return kana;
}));
sing.forEach((line, i) => {
  if (line !== singRef[i]) {
    throw new Error(`第 ${i + 1} 句 sing 版對不上\n  表生出來：${line}\n  檔案裡的：${singRef[i]}`);
  }
});

const py = process.env.PYTHON || 'python3';
const buildFill = (asr, fill, srt) => execFileSync(py, [
  path.join(root, 'tools/build-fill.py'),
  path.join(WORK, 'lyrics-ja.txt'),
  path.join(REF, 'lyrics-jellyfish-zh.txt'),
  asr,
  fill,
  srt,
  TITLE,
], {stdio: 'inherit'});

fs.mkdirSync(WORK, {recursive: true});
fs.writeFileSync(path.join(WORK, 'lyrics-ja.txt'), sing.join('\n') + '\n');

// 共識分兩次跑：不帶提示詞的視窗時間比較準，帶提示詞的視窗認字比較準。
// 先各跑一次，共識出來的逐字時間再合併：能用不帶提示詞的那份就用那份，
// 缺到的字才用帶提示詞的補上。
const runConsensus = (windowsFile, out) => {
  fs.copyFileSync(path.join(WORK, 'asr-multi.json'), path.join(WORK, 'asr-multi-keep.json'));
  fs.copyFileSync(path.join(WORK, windowsFile), path.join(WORK, 'asr-multi.json'));
  execFileSync(py, [path.join(root, 'tools/consensus-zls-asr.py')],
               {stdio: 'inherit', env: {...process.env, ASR_WORK: WORK}});
  fs.copyFileSync(path.join(WORK, 'asr-consensus.json'), path.join(WORK, out));
  fs.copyFileSync(path.join(WORK, 'asr-multi-keep.json'), path.join(WORK, 'asr-multi.json'));
  fs.rmSync(path.join(WORK, 'asr-multi-keep.json'));
};

runConsensus('asr-multi-noprompt.json', 'asr-consensus-base.json');
if (fs.existsSync(path.join(WORK, 'asr-multi-prompt.json'))) {
  runConsensus('asr-multi-prompt.json', 'asr-consensus-prompt.json');
}

const base = JSON.parse(fs.readFileSync(path.join(WORK, 'asr-consensus-base.json'), 'utf8'));
const promptFile = path.join(WORK, 'asr-consensus-prompt.json');
const prompt = fs.existsSync(promptFile)
  ? JSON.parse(fs.readFileSync(promptFile, 'utf8'))
  : [];
// 兩份共識結果都是「對到的字」，用字的序號 k 對回原位再合併。
const byIndex = new Map();
for (const row of prompt) if (row.k != null) byIndex.set(row.k, row);
const merged = [];
for (const row of base) {
  if (row.k != null) byIndex.delete(row.k);
  merged.push(row);
}
let added = 0;
for (const row of [...byIndex.values()].sort((a, b) => a.k - b.k)) {
  added += 1;
  merged.push(row);
}
merged.sort((a, b) => (a.k ?? 0) - (b.k ?? 0));
fs.writeFileSync(path.join(WORK, 'asr-consensus.json'), JSON.stringify(merged, null, 1));
console.log(`共識合併：不帶提示詞 ${base.length} 字 + 帶提示詞補上 ${added} 字 → ${merged.length} 字`);

// 1. 先用合併後的 token 對一次，得到每句的粗略時間窗。
buildFill(path.join(WORK, 'asr-merged.json'), path.join(WORK, 'fill.json'), path.join(WORK, 'rough.srt'));
// 2. 用共識出來的逐字時間重跑一次，產生 sing 版的時間軸與字幕。
buildFill(path.join(WORK, 'asr-consensus.json'), path.join(WORK, 'fill-sing.json'), path.join(WORK, 'srt-sing.srt'));

// 4. 把 sing 版的逐字時間映射回官方版：括號裡的漢字群蓋住同一段被唱的假名。
const singFill = JSON.parse(fs.readFileSync(path.join(WORK, 'fill-sing.json'), 'utf8'));
if (singFill.lines.length !== ja.length) throw new Error('時間軸行數與歌詞對不起來');

const lines = singFill.lines.map((line, li) => {
  const segs = plan(ja[li]);
  // 手動修過的句子：整句的逐字時間等比例拉到正確的窗口上。
  let times = line.t;
  let winStart = line.start;
  let winEnd = line.end;
  const fix = OVERRIDES[li + 1];
  if (fix) {
    const len = Math.max(1e-3, winEnd - winStart);
    const scale = (fix[1] - fix[0]) / len;
    times = line.t.map(([s, e]) => [round(fix[0] + (s - winStart) * scale), round(fix[0] + (e - winStart) * scale)]);
    winStart = fix[0];
    winEnd = fix[1];
  }
  const out = [];
  let si = 0;
  for (const seg of segs) {
    if (seg.plain !== undefined) {
      out.push(times[si]);
      si += 1;
      continue;
    }
    const span = times.slice(si, si + seg.N);
    if (span.length !== seg.N) throw new Error(`第 ${li + 1} 句「${seg.group}」的逐字時間不夠`);
    const start = span[0][0];
    const end = span[span.length - 1][1];
    if (seg.K >= seg.N) {
      const w = (end - start) / seg.K;
      for (let k = 0; k < seg.K; k++) out.push([round(start + w * k), round(start + w * (k + 1))]);
    } else {
      // 漢字比假名少：前面的字各自蓋住一個音節，最後一個字收尾到整段結束
      for (let k = 0; k < seg.K; k++) {
        const s0 = span[Math.min(k, seg.N - 1)][0];
        const e0 = k + 1 < seg.K ? span[Math.min(k + 1, seg.N - 1)][0] : end;
        out.push([round(s0), round(Math.max(e0, s0 + 0.02))]);
      }
    }
    si += seg.N;
  }
  if (out.length !== counted(ja[li]).length) {
    throw new Error(`第 ${li + 1} 句字數對不起來：${out.length} / ${counted(ja[li]).length}`);
  }
  // 填色要一路往前：ASR 的個別字時間有時會倒退（同一個字被認到別的音節上），
  // 這裡把起唱時間拉成單調，畫面才不會閃回去。
  for (let i = 1; i < out.length; i++) {
    if (out[i][0] < out[i - 1][0]) out[i][0] = out[i - 1][0];
    if (out[i][1] < out[i][0]) out[i][1] = out[i][0] + 0.02;
  }
  return {i: line.i, jp: ja[li], start: round(winStart), end: round(winEnd), t: out};
});

// 一句還沒唱完，下一句的歌詞卡就要上來了：相鄰兩句的時間窗不能重疊，
// 否則前一句的填色會被切掉。這裡把前一句的結尾拉到下一句的起點。
for (let i = 1; i < lines.length; i++) {
  const prev = lines[i - 1];
  if (prev.end <= lines[i].start) continue;
  const len = Math.max(1e-3, prev.end - prev.start);
  const scale = (lines[i].start - prev.start) / len;
  prev.t = prev.t.map(([s, e]) => [round(prev.start + (s - prev.start) * scale), round(prev.start + (e - prev.start) * scale)]);
  prev.end = round(lines[i].start);
}

fs.writeFileSync(FILL, JSON.stringify({song: TITLE, lines}, null, 1) + '\n');

// 5. 字幕：官方版日文 + 繁中翻譯。
//    時間用最終的填色時間軸：字幕比人聲早 0.2 秒上卡，讓「人聲即將進入時先把歌詞卡放上、
//    只開始填第一個字」；唱完再多留 0.45 秒。
const LEAD = 0.2;
const TAIL = 0.45;
const ts = t => {
  const ms = Math.round(t * 1000);
  return `${String(Math.floor(ms / 3600000)).padStart(2, '0')}:${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
};
let prevEnd = 0;
const srt = lines.map((line, i) => {
  const start = Math.max(prevEnd, line.start - LEAD);
  const next = i + 1 < lines.length ? lines[i + 1].start : line.end + 1;
  let end = Math.min(next - 0.05, line.end + TAIL);
  if (end <= start + 0.3) end = start + 0.9;
  prevEnd = end;
  return [i + 1, `${ts(start)} --> ${ts(end)}`, ja[i], zh[i]].join('\n');
});
fs.writeFileSync(SRT, srt.join('\n\n') + '\n');

console.log(`→ ${FILL}`);
console.log(`→ ${SRT}`);

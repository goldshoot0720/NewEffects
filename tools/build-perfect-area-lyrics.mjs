#!/usr/bin/env node
// 「Perfect-area complete!」（麻生夏子 ⧸⧸ 松永依織 cover）中日雙語字幕與逐字填色時間軸。
//
// 句子與時間軸：下面 LINES 的起訖是逐句聽過 ASR 段落與實錄後人工定的
// （整首不對齊提示跑一次 whisper-cli 取得段落，再對不準的地方另外開視窗複核）。
// 每句各自開一個小視窗、原時間前後各 PAD 秒，用 whisper-cli（large.v3.turbo，DTW token 時間）
// 帶該句歌詞當提示跑一次，取回 token 的文字與起訖，與該句歌詞做 Levenshtein 對齊，
// 再把對到的逐字時間縮放回這句的時間窗：句中停頓留在原地，不會被下一個字提前點亮。
//
// 輸出：
//   subtitles/perfect-area-complete.srt        中日雙語字幕
//   assets/ref/baka/perfect-area-complete.json  逐字填色時間軸（pv.js 的 attachFill 格式）
//
// 用法：node tools/build-perfect-area-lyrics.mjs [--pad 2.5]
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRT = path.join(root, 'subtitles', 'perfect-area-complete.srt');
const AUDIO = path.join(root, 'audio', 'perfect-area-complete.mp3');
const OUT = path.join(root, 'assets', 'ref', 'baka', 'perfect-area-complete.json');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const MODEL = path.join(os.homedir(), '.cache', 'whisper-models', 'ggml-large-v3-turbo-q8_0.bin');

const argv = process.argv.slice(2);
const arg = (name, dflt) => {
  const i = argv.indexOf('--' + name);
  return i >= 0 ? argv[i + 1] : dflt;
};
const PAD = Number(arg('pad', 2.5));

// [起, 訖, 日文, 中文]
const LINES = [
  [6.40, 11.70, '放っといて育つものなんだ なんだろう?', '放著不管也會長大的東西　是什麼呢？'],
  [11.70, 13.00, 'one more chance, one more chance', '再給一次機會，再給一次機會'],
  [13.00, 14.30, 'never never give up!', '絕對、絕對不要放棄！'],
  [14.30, 15.60, 'one more chance, one more chance', '再給一次機會，再給一次機會'],
  [15.60, 16.70, 'never give up!', '絕對不要放棄！'],
  [27.70, 30.30, '出会いましては簡単すぎるよ', '明明才剛開始相處　卻說太簡單了'],
  [30.30, 32.90, '最初に決めた答えはひとつ', '一開始就決定好的答案　只有一個'],
  [32.90, 35.50, 'ときめきました合格しますか?', '心跳得怦怦作響　我合格了嗎？'],
  [35.50, 37.60, '恋も勝負もあわてない', '不論是戀愛還是比賽　我都不慌不忙'],
  [37.60, 40.80, 'コツコツコツと徹夜に溜息', '一下、一下、又一下　徹夜嘆著氣'],
  [40.80, 43.40, '私のなかに天才dreamer', '我心裡住著一個天才夢想家'],
  [43.40, 46.00, '思うことみな叶えばいいな', '要是想的每件事都能實現就好了'],
  [46.00, 48.40, '他人の世界はきにしない', '別人的世界　我才不在乎'],
  [48.40, 51.10, 'Perfect-area complete!', 'Perfect-area complete!'],
  [51.10, 53.70, '絶対ここで待ってるんだ', '絕對會在這裡等你'],
  [53.70, 59.40, 'Perfect-area 望む声が聞こえるよ', 'Perfect-area　渴望的聲音我聽見了'],
  [59.40, 61.40, 'ah! EAR EAR!!', 'ah! EAR EAR!!'],
  [61.40, 64.40, 'Why? とまらないすれちがい', '為什麼？停不下來的擦肩而過'],
  [64.40, 66.40, '私が相談相手なら', '如果對方是我相談的對象'],
  [66.40, 69.40, '「友達かい?」「友達です。」', '「是朋友嗎？」「是朋友喔。」'],
  [69.40, 71.40, '悲しき0点だね', '悲慘的零分呢'],
  [71.40, 74.40, 'No! やりなおしかきなおし', '不！重來一次、重寫一次'],
  [74.40, 76.40, '本気で one more chance please', '拜託　認真地再給一次機會'],
  [76.40, 81.40, 'いまより素敵な未来があるのに', '明明現在有更棒的未來在等著'],
  [82.40, 87.40, 'いまより素敵に my life, my life, my life!!', '讓此刻變得更棒　my life, my life, my life!!'],
  [99.40, 102.40, '願いましたよ月にも星にも', '我曾對著月亮和星星許願'],
  [102.40, 104.40, '科学的にはどうにもならず', '但科學上卻無計可施'],
  [104.40, 107.40, 'かがやき増したあしたを夢みて', '夢著光芒更盛的明天'],
  [107.40, 109.40, '恋でガマンを学んだね', '學會了戀愛要耐得住性子呢'],
  [109.40, 112.40, 'ムクムクムクと広がる雨雲', '一大片一大片鋪開的雨雲'],
  [112.40, 115.40, '私をぬらす瞬間squall', '淋濕我的瞬間　squall'],
  [115.40, 117.40, '悩みごとほら流れたみたい', '煩惱你看　好像都流走了'],
  [117.40, 119.40, '泣き言なんて忘れよう', '別再想那些哭哭啼啼的話了'],
  [119.40, 122.40, 'Passive-nature conversation!', 'Passive-nature conversation!'],
  [122.40, 125.40, '感動したいもっとずっと', '想要被打動　再多一點、再久一點'],
  [125.40, 131.40, 'Passive-nature 自分次第変われるよ', 'Passive-nature　一切取決於自己　你可以改變'],
  [131.40, 133.40, 'hi! EAR EAR!!', 'hi! EAR EAR!!'],
  [133.40, 136.40, 'What? さりげなくきいてみた', '什麼？我故作不經意地問了'],
  [136.40, 138.40, '私は勉強不足で', '其實是我讀書太少'],
  [138.40, 141.40, '「可能性…」「ありますか?」', '「可能性…」「有嗎？」'],
  [141.40, 143.40, '試験は何点かな', '考試會是幾分呢'],
  [143.40, 146.40, 'Yes! だれだってきみだって', '對！不管是誰　就算是你'],
  [146.40, 149.40, '間に合う give up? It\'s wrong!', '也趕得上　give up? It\'s wrong!'],
  [149.40, 154.40, 'これから始まる季節にあいさつ', '向即將開始的季節問好'],
  [154.40, 160.30, 'これから始める my love, my love, my love!!', '從現在開始　my love, my love, my love!!'],
  [188.40, 193.20, '気がついたときには', '回過神來的時候'],
  [193.20, 198.40, 'うまれてた なぜだろう?', '才發現自己早就出生了　為什麼呢？'],
  [198.40, 208.40, 'さあね…意識はもう育ちつつあるよ', '你看…意識已經在逐漸長大了'],
  [208.40, 210.00, 'つよくつよくね', '變得更堅強、更堅強'],
  [212.16, 215.54, 'Why? とまらないこのきもち', '為什麼？這份心情停不下來'],
  [215.54, 217.16, '私の勉強不足で', '是因為我讀書太少'],
  [217.16, 220.70, '「可能性…」「ありますか?」', '「可能性…」「有嗎？」'],
  [220.70, 222.64, 'それとも0点かな', '還是說是零分呢'],
  [222.64, 225.96, 'No! やりなおしかきなおし', '不！重來一次、重寫一次'],
  [225.96, 228.14, '本気で one more chance please', '拜託　認真地再給一次機會'],
  [228.14, 232.24, 'いまより素敵な未来があるから', '因為現在有更棒的未來'],
  [232.30, 238.60, 'いまより素敵に my life, my life, my life!!', '讓此刻變得更棒　my life, my life, my life!!'],
];

// pv.js 的斷詞與填色規則（SKIP_FILL / PUNCT / tokenize），這裡要跟它完全一致。
const PUNCT = '、。・「」『』…,.';
const SKIP_FILL = /[\s\p{P}\p{S}]/u;
const TOKEN_RE = /([一-鿿々〆ヶ]+|[A-Za-z]+(?: +[A-Za-z]+)*)[(（]([ぁ-ゟ゠-ヿ]+)[)）]|[A-Za-z0-9'’!?！？\-_~]+|./gsu;

// 這句要填色的字（順序＝pv.js attachFill 走過的順序）：空白、標點、符號都不算。
function fillChars(text){
  const out = [];
  for(const m of text.matchAll(TOKEN_RE)){
    const c = m[0];
    if(m[1]){ for(const ch of m[1]) if(!SKIP_FILL.test(ch)) out.push(ch); continue; }
    if('［《[(（'.includes(c) || '］》])）'.includes(c)) continue;
    if(/^\s$/u.test(c)) continue;
    for(const ch of c) if(!SKIP_FILL.test(ch)) out.push(ch);
  }
  return out;
}

const norm = c => {
  c = c.normalize('NFKC');
  if(c >= 'ァ' && c <= 'ヺ') c = String.fromCharCode(c.charCodeAt(0) - 0x60);
  return c;
};

const fmt = t => {
  const ms = Math.round(t * 1000);
  const p = (v, n = 2) => String(v).padStart(n, '0');
  return `${p(Math.floor(ms/3600000))}:${p(Math.floor(ms/60000)%60)}:${p(Math.floor(ms/1000)%60)},${p(ms%1000, 3)}`;
};

// whisper-cli 跑一個視窗，回傳 token 的文字與起訖
function probe(cue){
  const a = Math.max(0, cue.start - PAD);
  const b = cue.end + PAD;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pac-'));
  try{
    const wav = path.join(dir, 'w.wav');
    execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(a), '-t', String(b - a), '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
    const en = !/[ぁ-ゟ゠-ヿ]/.test(cue.jp);
    const args = [WCLI, '-m', MODEL, '-f', wav, '-l', en ? 'en' : 'ja', '-ojf', '-np', '-dtw', 'large.v3.turbo', '-of', path.join(dir, 'o')];
    if(cue.jp.trim()) args.push('--prompt', cue.jp);
    execFileSync(args[0], args.slice(1), {stdio: ['ignore', 'ignore', 'pipe']});
    const j = JSON.parse(fs.readFileSync(path.join(dir, 'o.json'), 'utf8'));
    const toks = [];
    for(const s of j.transcription || []){
      for(const t of s.tokens || []){
        const txt = (t.text || '').trim();
        if(!txt || txt.startsWith('[')) continue;
        const o = t.offsets || {};
        toks.push({w: txt, s: a + (o.from || 0)/1000, e: a + (o.to || 0)/1000});
      }
    }
    return toks;
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
}

// Levenshtein 對齊，回傳 [歌詞索引, token 字索引] 的配對
function align(lyric, asr){
  const n = asr.length, m = lyric.length;
  let prev = Array.from({length: m + 1}, (_, j) => j);
  const back = [];
  for(let i = 1; i <= n; i++){
    const cur = new Array(m + 1).fill(0); cur[0] = i;
    const row = new Uint8Array(m + 1);
    for(let j = 1; j <= m; j++){
      const cost = asr[i - 1] === lyric[j - 1] ? 0 : 1;
      let best = prev[j - 1] + cost, step = 0;
      if(prev[j] + 1 < best){ best = prev[j] + 1; step = 1; }
      if(cur[j - 1] + 1 < best){ best = cur[j - 1] + 1; step = 2; }
      cur[j] = best; row[j] = step;
    }
    back.push(row); prev = cur;
  }
  let i = n, j = m;
  const pairs = [];
  while(i > 0 && j > 0){
    const step = back[i - 1][j];
    if(step === 0){
      if(asr[i - 1] === lyric[j - 1]) pairs.push([j - 1, i - 1]);
      i--; j--;
    } else if(step === 1) i--;
    else j--;
  }
  return pairs.reverse();
}

// 把一句的填色字對到 token 的字，回傳每字 [起,訖]（未縮放）
function matchLine(chars, toks){
  const asrChars = [], asrS = [], asrE = [];
  for(const t of toks){
    const cs = [...t.w].map(norm).filter(c => c && !SKIP_FILL.test(c));
    if(!cs.length) continue;
    const span = Math.max(1e-3, t.e - t.s);
    cs.forEach((c, k) => {
      asrChars.push(c);
      asrS.push(t.s + span*k/cs.length);
      asrE.push(t.s + span*(k + 1)/cs.length);
    });
  }
  const target = chars.map(norm);
  const s = new Array(chars.length).fill(null), e = new Array(chars.length).fill(null);
  let hit = 0;
  for(const [lj, ai] of align(target, asrChars)){
    if(asrChars[ai] !== target[lj] || s[lj] != null) continue;
    s[lj] = asrS[ai]; e[lj] = asrE[ai]; hit++;
  }
  const ratio = hit / Math.max(1, chars.length);
  if(ratio < 0.45) return null;
  // 沒對上的字：在前後兩個對上的字之間平均分配
  let k = 0;
  while(k < chars.length){
    if(s[k] != null){ k++; continue; }
    let j = k; while(j < chars.length && s[j] == null) j++;
    const a = k ? e[k - 1] : (j < chars.length ? s[j] - 0.5*(j - k) : 0);
    const b = j < chars.length ? s[j] : a + 0.5*(j - k);
    const step = (b - a) / Math.max(1, j - k);
    for(let q = k; q < j; q++){ s[q] = a + step*(q - k); e[q] = a + step*(q - k + 1); }
    k = j;
  }
  for(let q = 0; q < chars.length; q++){
    if(q) s[q] = Math.max(s[q], e[q - 1]);
    e[q] = Math.max(e[q], s[q] + 0.02);
  }
  return {s, e, ratio};
}

// 把逐字時間縮放回這句的時間窗（句首對到起唱、句尾對到收尾，中間的停頓保留相對位置）
// 每個字佔到下一個字的起唱為止：填色不會重疊，也不會讓下一個字提前點亮。
function fit(chars, start, end, line){
  const n = chars.length;
  const bounds = new Array(n + 1);
  if(line){
    const ls = line.s[0], le = line.e[line.e.length - 1];
    const span = Math.max(1e-3, le - ls);
    bounds[0] = 0;
    for(let k = 1; k < n; k++) bounds[k] = Math.min(1, Math.max(0, (line.e[k - 1] - ls) / span));
    bounds[n] = 1;
  } else {
    for(let k = 0; k <= n; k++) bounds[k] = k / n;
  }
  // 單調
  for(let k = 1; k <= n; k++) if(bounds[k] < bounds[k - 1]) bounds[k] = bounds[k - 1];
  const at = bounds.map(v => start + v * (end - start));
  at[0] = start; at[n] = end;
  // 每個字至少留 0.01 秒，句尾不超過時間窗
  for(let k = 1; k <= n; k++) if(at[k] < at[k - 1] + 0.01) at[k] = at[k - 1] + 0.01;
  if(at[n] > end){
    const f = (end - start) / (at[n] - start);
    for(let k = 0; k <= n; k++) at[k] = start + (at[k] - start) * f;
  }
  at[0] = start; at[n] = end;
  const out = [];
  for(let k = 0; k < n; k++) out.push([at[k], at[k + 1]]);
  return out;
}

const results = [];
for(let i = 0; i < LINES.length; i++){
  const [start, end, jp, zh] = LINES[i];
  const cue = {start, end, jp, zh};
  const chars = fillChars(jp);
  let line = null;
  try{
    line = matchLine(chars, probe(cue));
  } catch(error){
    console.error(`${i + 1} 失敗：${error.message}`);
  }
  const t = fit(chars, start, end, line);
  results.push({i, jp, start, end, t, matched: !!line, ratio: line ? line.ratio : 0});
  console.log(`${String(i + 1).padStart(2)} ${start.toFixed(2)}-${end.toFixed(2)} ` +
    `${line ? `對到 ${(line.ratio*100).toFixed(0)}%` : '平均分配'}  ${jp.slice(0, 24)}`);
}

// 寫字幕
fs.writeFileSync(SRT, results.map((r, i) => `${i + 1}\n${fmt(r.start)} --> ${fmt(r.end)}\n${r.jp}\n${LINES[i][3]}`).join('\n\n') + '\n');

// 寫填色時間軸
fs.mkdirSync(path.dirname(OUT), {recursive: true});
fs.writeFileSync(OUT, JSON.stringify({
  song: 'Perfect-area complete!',
  note: '逐字填色時間軸：每句開視窗跑 whisper-cli（large.v3.turbo，DTW token 時間）對到音訊，'
      + '再用 Levenshtein 對齊歌詞（tools/build-perfect-area-lyrics.mjs），縮放回人工核對過的句子時間窗。',
  lines: results.map(r => ({
    i: r.i, jp: r.jp, start: +r.start.toFixed(3), end: +r.end.toFixed(3),
    t: r.t.map(([a, b]) => [+a.toFixed(3), +b.toFixed(3)]),
  })),
}, null, 1) + '\n');
console.log(`寫入 ${path.relative(root, SRT)} 與 ${path.relative(root, OUT)}（${results.length} 句）`);

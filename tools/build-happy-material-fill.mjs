#!/usr/bin/env node
// ハッピー☆マテリアル：把歌詞逐字對到音訊，產生 PV 卡拉OK填色用的「逐個字」時間軸。
//
// 輸入：
//   assets/ref/riot/happy-material/lyrics-ja.txt   37 行日文歌詞
//   assets/ref/riot/happy-material/lyrics-zh.txt   37 行繁中翻譯
//   assets/ref/riot/happy-material/timings-ja.json  句框（人聲起訖 + 字幕出現時間）
//   assets/ref/riot/happy-material/asr-ja*.json     ASR 的詞級時間戳
// 輸出：
//   assets/ref/riot/happy-material.json             每個字「開始唱／唱完」
//   subtitles/happy-material.srt                   中日雙語字幕
//
// 這首 cover 版和原曲不一樣：官方歌詞裡「伝説のヒーロー…」與「心のなかいつだって…」
// 兩段在這個版本是純樂器，沒有任何人聲，所以歌詞只保留實際唱到的 37 行。
//
// 為什麼用「全歌一次對齊」而不是逐句開視窗：
//   逐句開視窗的前提是句框本身對。一旦某句的框偏了，在框內再怎麼對字都會把別句的
//   字配到這句。整首歌一次做單調對齊，ASR 的字只能往前配，句子順序就不會錯位。
//
// 為什麼不只認「完全相同的字」：
//   ASR 常常把片假名唱詞聽成別的字（例如「カラフル」聽成「空ふる」、
//   「HAPPY READY GO」聽成「ハッピーレディーゴー」）。若只認完全相同的字，
//   這些字就會全部退化成均勻分配，填色會失去重音。
//   所以這裡先用全歌對齊求出「ASR 的字 ↔ 歌詞的字」的位置關係（含取代），
//   完全相同的字用 ASR 的精確時間，其餘用同一個位置關係沿用 ASR 的時間。
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(root, 'assets/ref/riot/happy-material');
const OUT_FILL = path.join(root, 'assets/ref/riot/happy-material.json');
const OUT_SRT = path.join(root, 'subtitles/happy-material.srt');

const AUDIO_END = 226.71;  // happy-material.mp3 的長度
const MAX_SEG = 12.0;      // ASR 分段比這還長的不要（整句被攤平，段內時間不可信）

// 播放器用的斷詞規則要跟 pv.js 完全一致，否則字數對不上就會填錯位置。
const box = {window: {}};
vm.runInNewContext(fs.readFileSync(path.join(root, 'lyric-text.js'), 'utf8'), box);
const LyricText = box.window.LyricText;

const PUNCT = '、。・「」『』…,.';
function tokenize(text) {
  const out = []; let bk = false;
  const re = /([一-鿿々〆ヶ]+|[A-Za-z]+(?: +[A-Za-z]+)*)[(（]([ぁ-ゟ゠-ヿ]+)[)）]|[A-Za-z0-9'’!?！？\-_~]+|./gsu;
  for (const m of text.matchAll(re)) {
    const c = m[0];
    if (m[1]) { out.push({t: m[1], ruby: m[2], bk, w: m[1].length + .3}); continue; }
    if ('［《[(（'.includes(c)) { bk = true; continue; }
    if ('］》])）'.includes(c)) { bk = false; continue; }
    if (/^\s$/u.test(c)) out.push({t: ' ', sp: true, bk, w: .5});
    else if (/^[A-Za-z0-9]/.test(c)) out.push({t: c, latin: true, bk, w: Math.max(1, c.length * .45)});
    else if (PUNCT.includes(c) || /^[!?！？\-_~]+$/.test(c)) out.push({t: c, bk, w: .3, punct: true});
    else out.push({t: c, bk, w: 1});
  }
  return out;
}

// ASR 逐字比對用的正規化：去掉標點空白，全形英數轉半形，片假名轉平假名。
const SKIP = /[\s、。,.!?！？☆★…「」『』()（）\-—~〜♪＆&・“”"'’]/;
function normChar(c) {
  c = c.normalize('NFKC');
  if (c >= 'ァ' && c <= 'ヺ') c = String.fromCharCode(c.charCodeAt(0) - 0x60);
  return c;
}
function normChars(text) {
  const out = [];
  for (const c of text) { const n = normChar(c); if (SKIP.test(n)) continue; out.push(n); }
  return out;
}

// 斷詞後每句的字序列（與 pv.js 的 c.ju 一致）
function glyphsOf(line) {
  const glyphs = [];
  for (const u of tokenize(LyricText.clean(line))) {
    if (u.sp) continue;
    for (const ch of u.t) for (const c of normChars(ch)) glyphs.push(c);
  }
  return glyphs;
}

// 全歌一次做單調對齊：回傳 [asrIdx, lyrIdx, 完全相同?]
// 對角線＝取代或完全相同，兩者都保留位置關係。
//
// priorBias 是必要的：ASR 會把片尾的「ご視聴ありがとうございました」也轉出來，
// 那些字不在任何一句歌詞裡，若不擋住，單調對齊會為了省取代成本而把它們配到
// 最後一句的字母上，該句的填色就整個錯位。所以時間落在句框外的 ASR 字要加重罰。
const WINDOW_SLACK = 0.35;
function align(A, L, prior) {
  const n = A.length, m = L.length, INF = 1 << 30;
  const inAny = t => prior.some(p => t >= p.sing - WINDOW_SLACK && t <= p.singEnd + WINDOW_SLACK);
  let prev = Array.from({length: m + 1}, (_, j) => j);
  const back = new Uint8Array((n + 1) * (m + 1));
  for (let i = 1; i <= n; i++) {
    const cur = new Array(m + 1).fill(INF);
    cur[0] = i;
    const ac = A[i - 1].c;
    const at = (A[i - 1].s + A[i - 1].e) / 2;
    for (let j = 1; j <= m; j++) {
      const p = prior[L[j - 1].line];
      const off = (at >= p.sing - WINDOW_SLACK && at <= p.singEnd + WINDOW_SLACK) ? 0 : 3;
      const stray = inAny(at) ? 0 : 3;
      const cost = (ac === L[j - 1].c ? 0 : 1) + off + stray;
      const d = prev[j - 1] + cost, u = prev[j] + 1, l = cur[j - 1] + 1;
      let best = d, mv = 0;
      if (u < best) { best = u; mv = 1; }
      if (l < best) { best = l; mv = 2; }
      cur[j] = best; back[i * (m + 1) + j] = mv;
    }
    prev = cur;
  }
  const pairs = [];
  let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i === 0) { j--; continue; }
    if (j === 0) { i--; continue; }
    const mv = back[i * (m + 1) + j];
    if (mv === 0) { pairs.push([i - 1, j - 1, A[i - 1].c === L[j - 1].c]); i--; j--; }
    else if (mv === 1) i--;
    else j--;
  }
  pairs.reverse();
  return pairs;
}

const lines = fs.readFileSync(path.join(REF, 'lyrics-ja.txt'), 'utf8')
  .split('\n').map(l => l.replace(/\r$/, '')).filter(l => l.trim());
const zhLines = fs.readFileSync(path.join(REF, 'lyrics-zh.txt'), 'utf8')
  .split('\n').map(l => l.replace(/\r$/, '')).filter(l => l.trim());
const prior = JSON.parse(fs.readFileSync(path.join(REF, 'timings-ja.json'), 'utf8'));
if (lines.length !== prior.length) throw new Error('歌詞與 timings 行數不一致');

const lineGlyphs = lines.map(glyphsOf);
const zhGlyphs = zhLines.map(glyphsOf);

// 歌詞全部攤平成一個字序列，記住每個字屬於哪一句
const LYR = [];
lineGlyphs.forEach((g, li) => g.forEach(c => LYR.push({c, line: li})));
const offsets = [];
{ let acc = 0; for (const g of lineGlyphs) { offsets.push(acc); acc += g.length; } }

// 每份 ASR 攤平成字序列（詞內均分），再跟歌詞做一次全歌對齊
const asrPaths = fs.readdirSync(REF)
  .filter(f => /^asr-ja.*\.json$/.test(f)).sort()
  .map(f => path.join(REF, f));
if (!asrPaths.length) throw new Error('找不到 ASR 檔');

const runs = asrPaths.map(p => {
  const raw = JSON.parse(fs.readFileSync(p, 'utf8'));
  const asr = Array.isArray(raw) ? raw : raw.segments;
  const chars = [];
  for (const d of asr) {
    if (d.e - d.s > MAX_SEG) continue;   // 太長的分段代表整句被攤平，段內時間不可信
    for (const w of d.words || []) {
      const cs = normChars(w.w);
      if (!cs.length) continue;
      const span = Math.max(1e-6, w.e - w.s);
      cs.forEach((c, k) => chars.push({
        c, s: w.s + span * k / cs.length, e: w.s + span * (k + 1) / cs.length,
      }));
    }
  }
  const pairs = align(chars, LYR, prior);
  // 依歌詞行整理：diag＝對角線對應（含取代），hits＝完全相同
  const byLine = new Map();
  for (const [ai, gi, exact] of pairs) {
    const line = LYR[gi].line;
    if (!byLine.has(line)) byLine.set(line, {diag: [], hits: []});
    const g = byLine.get(line);
    g.diag.push({li: gi - offsets[line], ai});
    if (exact) g.hits.push({li: gi - offsets[line], ai});
  }
  return {path: p, chars, byLine};
});

// 每一句挑一個來源：命中最多的那份 ASR
const picks = [];
for (let li = 0; li < lines.length; li++) {
  const N = lineGlyphs[li].length;
  let best = null;
  for (const run of runs) {
    const g = run.byLine.get(li);
    if (!g || !g.diag.length) continue;
    const hitSet = new Set(g.hits.map(h => h.li));
    const cover = hitSet.size / N;
    // 指派給這一句的 ASR 字太多，代表對齊在這裡亂了
    if (g.diag.length > N * 2.5) continue;
    const score = cover - Math.min(0.30, g.diag.length / Math.max(N, 1) / 6);
    if (!best || score > best.score) best = {score, cover, g, run};
  }
  picks.push(best);
}

// 把對應關係轉成逐字時間
function buildTimes(li, pick, lo, hi) {
  const N = lineGlyphs[li].length;
  const times = new Array(N).fill(null);
  if (!pick) return {times, method: 'even', cover: 0};
  const {g, run} = pick;
  // 有對角線對應的字：沿用 ASR 的時間（命中的��精確時間，取代的是同一位置關係的時間）
  const diagByGlyph = new Map(g.diag.map(d => [d.li, d.ai]));
  for (const [glyph, ai] of diagByGlyph) times[glyph] = {s: run.chars[ai].s, e: run.chars[ai].e};
  for (const h of g.hits) times[h.li] = {s: run.chars[h.ai].s, e: run.chars[h.ai].e};

  // 沒有對應的字：成段地在前後已知字之間均分。
  // 句首缺字時（ASR 把整句聽成別的語言，例如「HAPPY READY GO」被聽成「ハッピーレディーゴー」），
  // 前面的空間是零，要跟第一個已知字借時間，不然那幾個字會疊在一起瞬間填完。
  let gi = 0;
  while (gi < N) {
    if (times[gi]) { gi++; continue; }
    let end = gi;
    while (end < N && !times[end]) end++;
    const run = end - gi;
    const before = gi > 0 ? gi - 1 : null;
    const after = end < N ? end : null;
    if (before == null && after != null) {
      // 句首：跟第一個已知字一起分掉它的時間
      const span = times[after].e - lo;
      const step = span / (run + 1);
      for (let k = 0; k < run; k++) times[gi + k] = {s: lo + step * k, e: lo + step * (k + 1)};
      times[after] = {s: lo + step * run, e: times[after].e};
    } else if (after == null && before != null) {
      // 句尾：跟最後一個已知字一起分掉剩下的時間
      const span = hi - times[before].s;
      const step = span / (run + 1);
      times[before] = {s: times[before].s, e: times[before].s + step};
      for (let k = 0; k < run; k++) times[gi + k] = {s: times[before].e + step * k, e: times[before].e + step * (k + 1)};
    } else if (before != null && after != null) {
      const b = times[before].e, a = times[after].s;
      const step = (a - b) / run;
      for (let k = 0; k < run; k++) times[gi + k] = {s: b + step * k, e: b + step * (k + 1)};
    } else {
      const step = (hi - lo) / N;
      for (let k = 0; k < N; k++) times[k] = {s: lo + step * k, e: lo + step * (k + 1)};
    }
    gi = end;
  }
  return {times, method: 'asr', cover: pick.cover};
}

const out = [];
const report = [];
for (let li = 0; li < lines.length; li++) {
  const N = lineGlyphs[li].length;
  const p = prior[li];
  const lo = p.sing, hi = p.singEnd;
  const pick = picks[li];
  let {times, method, cover} = buildTimes(li, pick, lo, hi);
  if (times.some(t => !t)) {   // 對不上就在人聲區間內均勻分配
    const span = Math.max(0.35, hi - lo);
    times = Array.from({length: N}, (_, k) => ({
      s: +(lo + span * k / N).toFixed(3), e: +(lo + span * (k + 1) / N).toFixed(3),
    }));
    method = 'even';
  }
  // 單調、不重疖、不超出人聲區間
  for (let i = 0; i < N; i++) {
    if (times[i].e < times[i].s) times[i].e = times[i].s;
    if (i > 0 && times[i].s < times[i - 1].e) times[i].s = times[i - 1].e;
    if (times[i].e < times[i].s) times[i].e = times[i].s;
  }
  for (let i = 0; i < N; i++) {
    if (times[i].s < lo) { times[i].e = Math.max(times[i].e, lo); times[i].s = lo; }
    if (times[i].e > hi) { times[i].s = Math.min(times[i].s, hi); times[i].e = hi; }
    if (times[i].e < times[i].s) times[i].e = times[i].s;
  }
  for (let i = 1; i < N; i++) if (times[i].s < times[i - 1].s) times[i].s = times[i - 1].s;
  // 首字就是起唱點，末字唱完就是這句的收尾
  times[0].s = lo;
  times[N - 1].e = hi;

  // 繁中逐字：中文句與日文句字數不同，按相對位置對應回日文的時間軸。
  const zhTimes = [];
  const M = zhGlyphs[li].length;
  for (let j = 0; j < M; j++) {
    const gi = Math.min(N - 1, Math.floor(j * N / Math.max(1, M)));
    const t = times[gi] || times[N - 1];
    zhTimes.push([t.s, t.e]);
  }

  out.push({
    i: li, jp: lines[li], start: p.start, end: p.end,
    t: times.map(x => [+x.s.toFixed(3), +x.e.toFixed(3)]), z: zhTimes,
  });
  report.push({i: li, jp: lines[li], method, cover: +(cover || 0).toFixed(3),
    sing: [lo, hi], cue: [p.start, p.end]});
}

for (const line of out) {
  if (!(line.start >= 0 && line.end > line.start && line.end <= AUDIO_END))
    throw new Error(`Line ${line.i + 1}: invalid cue bounds`);
  if (line.i && line.start < out[line.i - 1].end)
    throw new Error(`Line ${line.i + 1}: overlapping cues`);
  for (const [s, e] of [...line.t, ...line.z])
    if (!Number.isFinite(s) || !Number.isFinite(e) || s > e || s < line.start - 0.3 || e > line.end + 0.01)
      throw new Error(`Line ${line.i + 1}: invalid glyph bounds`);
}

fs.writeFileSync(OUT_FILL, JSON.stringify({
  song: 'ハッピー☆マテリアル',
  note: '逐字填色時間軸：[開始, 唱完]。全歌 ASR 對齊後逐字取時間，人聲區間見 assets/ref/riot/happy-material/timings-ja.json；字幕框與人聲區間共用同一份時間軸。',
  lines: out,
}, null, 1) + '\n');

execFileSync('python3', [path.join(root, 'tools/build-srt.py'),
  path.join(REF, 'timings-ja.json'), path.join(REF, 'lyrics-zh.txt'), OUT_SRT], {stdio: 'inherit'});

console.log(`${out.length}/${lines.length} 行 → ${path.relative(root, OUT_FILL)}`);
console.log('  行  方法      覆蓋   人聲區間        字幕框         歌詞');
for (const r of report) {
  console.log(`${String(r.i + 1).padStart(4)} ${r.method.padEnd(8)} ${String(Math.round(r.cover * 100)).padStart(4)}% ` +
    `${r.sing[0].toFixed(2).padStart(7)}-${r.sing[1].toFixed(2).padStart(7)} ` +
    `${r.cue[0].toFixed(2).padStart(7)}-${r.cue[1].toFixed(2).padStart(7)}  ${r.jp.slice(0, 26)}`);
}

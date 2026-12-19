#!/usr/bin/env node
// 檢查 soldier game 的逐字填色時間軸與雙語字幕是否一致。
//
// 驗收點：
//   1. 每句的逐字時間個數要等於 pv.js 斷詞後「唱出來的字」個數（少一個就會整句退回估算）。
//   2. 每句的時間要單調、不倒退，且落在句框內。
//   3. 字幕的句子順序與時間不能重疊。
//
// 用法：node tools/test-soldier-fill.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const box = {window: {}};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'lyric-text.js'), 'utf8'), box);
const LyricText = box.window.LyricText;

const PUNCT = '、。・「」『』…,.';
const SKIP_FILL = /[\s\p{P}\p{S}]/u;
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
const glyphCount = line => {
  let n = 0;
  for (const u of tokenize(LyricText.clean(line))) {
    if (u.sp) continue;
    for (const ch of [...u.t]) if (!SKIP_FILL.test(ch)) n++;
  }
  return n;
};

const fill = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/ref/rufome/soldier-game.json'), 'utf8'));
const srt = fs.readFileSync(path.join(ROOT, 'subtitles/soldier-game.srt'), 'utf8');
const blocks = srt.replace(/\r/g, '').split(/\n\s*\n/).filter(b => b.trim());
const cues = blocks.map(b => {
  const ls = b.split('\n').filter(x => x.trim());
  const stamp = s => {
    const m = s.match(/(\d+):(\d+):(\d+)[,.](\d+)/);
    return +m[1] * 3600 + +m[2] * 60 + +m[3] + +('0.' + m[4]);
  };
  const [start, end] = ls[1].split('-->').map(x => x.trim()).map(stamp);
  const body = ls.slice(2);
  let zh = '';
  if (body.length > 1 && !/[ぁ-ゖゝ-ゟァ-ヺヽ-ヿー]/.test(body.at(-1))) zh = body.pop();
  return {start, end, jp: body.join(' '), zh};
});

let errors = 0;
const fail = msg => { console.error(`✗ ${msg}`); errors++; };

if (cues.length !== fill.lines.length) fail(`字幕 ${cues.length} 句 / 填色 ${fill.lines.length} 句`);
for (let i = 0; i < Math.min(cues.length, fill.lines.length); i++) {
  const cue = cues[i], line = fill.lines[i];
  const n = glyphCount(cue.jp);
  if (line.t.length !== n) fail(`第 ${i + 1} 句：逐字時間 ${line.t.length} 個，應為 ${n} 個（${cue.jp}）`);
  if (line.z.length !== glyphCount(cue.zh)) fail(`第 ${i + 1} 句：繁中逐字時間數量不符`);
  if (Math.abs(line.start - cue.start) > 0.01 && !(cue.start <= line.start + 0.001 && cue.start >= line.start - 0.25))
    fail(`第 ${i + 1} 句：字幕起始 ${cue.start} 與填色起始 ${line.start} 不符`);
  // 字幕的結束會收到下一句開始之前（句與句相接時會比填色早 0.05 秒）。
  if (!(cue.end >= line.end - 0.1 && cue.end <= line.end + 0.5))
    fail(`第 ${i + 1} 句：字幕結束 ${cue.end} 與填色結束 ${line.end} 不符`);
  let prev = -Infinity;
  for (const [s, e] of line.t) {
    if (!(s >= line.start - 0.01 && e <= line.end + 0.01)) fail(`第 ${i + 1} 句：逐字時間超出句框`);
    if (s < prev - 0.001) fail(`第 ${i + 1} 句：逐字時間倒退`);
    if (e < s) fail(`第 ${i + 1} 句：逐字時間結束早於開始`);
    prev = s;
  }
  if (!cue.zh) fail(`第 ${i + 1} 句：沒有繁中翻譯`);
  if (i && cue.start < cues[i - 1].end - 0.001) fail(`第 ${i + 1} 句與上一句重疊`);
}
if (cues.length) {
  const last = cues.at(-1);
  if (last.end > 223.643) fail(`最後一句超過音檔長度：${last.end}`);
}
console.log(errors ? `✗ ${errors} 個問題` : `✓ ${cues.length} 句的逐字時間與雙語字幕一致`);
process.exit(errors ? 1 : 0);

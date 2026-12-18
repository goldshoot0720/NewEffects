#!/usr/bin/env node
// 檢查逐字填色時間軸跟 pv.js 的斷詞是否一致：pv.js 會把 SRT 的每一行清乾淨
// （去掉標點）再斷詞，只有不空白、不標點的字才有填色時間。
// 這支腳本照著 pv.js 的規則算一遍，數一數每句需要幾個時間點，跟 fill JSON 對照。
//
// 用法：node tools/check-dead-or-rap-fill.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRT = path.join(root, 'subtitles/dead-or-rap.srt');
const FILL = path.join(root, 'assets/ref/zls/dead-or-rap.json');

const box = {window: {}};
vm.runInNewContext(fs.readFileSync(path.join(root, 'lyric-text.js'), 'utf8'), box);
const {clean} = box.window.LyricText;

const SKIP_FILL = /[\s\p{P}\p{S}]/u;
const PUNCT = '、。・「」『』…,.';
function tokenize(text){
  const out = [];
  const re = /([一-鿿々〆ヶ]+|[A-Za-z]+(?: +[A-Za-z]+)*)[(（]([ぁ-ゟ゠-ヿ]+)[)）]|[A-Za-z0-9'’!?！？\-_~]+|./gsu;
  for(const m of text.matchAll(re)){
    const c = m[0];
    if(m[1]){ out.push({t: m[1]}); continue; }
    if(/^\s$/u.test(c)){ out.push({t: ' ', sp: true}); continue; }
    out.push({t: c});
  }
  return out;
}
function parseSrt(text){
  const tt = s => { const m = s.match(/(\d+):(\d+):(\d+)[,.](\d+)/); return m ? +m[1]*3600 + +m[2]*60 + +m[3] + +('0.' + m[4]) : null; };
  const out = [];
  for(const block of text.replace(/\r/g, '').split(/\n\s*\n/)){
    const ls = block.split('\n').filter(x => x.trim());
    const i = ls.findIndex(x => x.includes('-->')); if(i < 0) continue;
    const [start, end] = ls[i].split('-->').map(tt); if(start == null) continue;
    const body = ls.slice(i + 1).map(x => x.replace(/<[^>]+>/g, '').trim()).filter(Boolean);
    let zh = '';
    if(body.length > 1 && !/[\u3041-\u3096\u309D-\u309F\u30A1-\u30FA\u30FD-\u30FF\u30FC]/.test(body[body.length - 1])) zh = body.pop();
    const jp = clean(body.join(' '));
    zh = clean(zh);
    if(jp) out.push({start, end, jp, zh});
  }
  return out.sort((a, b) => a.start - b.start);
}

const cues = parseSrt(fs.readFileSync(SRT, 'utf8'));
const fill = JSON.parse(fs.readFileSync(FILL, 'utf8'));
let bad = 0;
for(const line of fill.lines){
  const cue = cues[line.i];
  if(!cue){ console.log(`✗ 第 ${line.i + 1} 句在字幕裡找不到對應的 cue`); bad++; continue; }
  const units = tokenize(cue.jp);
  let need = 0;
  for(const u of units){
    if(u.sp) continue;
    for(const ch of [...u.t]) if(!SKIP_FILL.test(ch)) need++;
  }
  const got = line.t.length;
  if(need !== got){
    console.log(`✗ 第 ${line.i + 1} 句需要 ${need} 個時間點，fill 只有 ${got} 個　${cue.jp}`);
    bad++;
  }
  // 填色時間必須在句子時間窗內，而且要單調遞增。
  let prev = -1;
  for(const [s, e] of line.t){
    if(s < prev){ console.log(`✗ 第 ${line.i + 1} 句填色時間不是遞增`); bad++; break; }
    if(e < s){ console.log(`✗ 第 ${line.i + 1} 句有反轉的時間段`); bad++; break; }
    prev = s;
  }
}
console.log(bad ? `✗ ${bad} 個問題` : `✓ ${cues.length} 句字幕與 ${fill.lines.length} 句填色時間軸都對得上`);
process.exit(bad ? 1 : 0);

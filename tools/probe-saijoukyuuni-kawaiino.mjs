#!/usr/bin/env node
// 「最上級にかわいいの！」的逐字時間戳探測。
//
// 這首是三位女主角合唱的翻唱，唱歌的 ASR 錯字不少（尤其「通知 off」「雑なサヨナラ」
// 這種詞），所以跑兩種視窗：
//   plain  每 15 秒開一個 30 秒視窗（視窗彼此重疊 15 秒），靠 margin 去重。
//          這輪不帶提示詞，看到的是「音訊裡真的有什麼」。
//   prompt 每 25 秒開一個不重疊視窗，並把歌詞當成 whisper 的提示詞，
//          讓它依歌詞轉出正確的字。
//
// 用法：node tools/probe-saijoukyuuni-kawaiino.mjs [plain|fine|prompt|spot|merge]
//   plain  30 秒視窗、15 秒步進（重疊），靠 margin 去重。
//   fine   12 秒不重疊視窗。重疊區兩個視窗會各聽一次、時間還會差幾秒，
//          而 DTW 在快要唱完的視窗尾端會把整句攤開（這首歌的「もう気づいてる…」
//          就被攤成 15.4→26.6 秒，實際上是 27 秒才開口），所以再跑一輪不重疊的。
//   prompt 25 秒不重疊視窗，並把歌詞當提示詞，讓 whisper 依歌詞轉字。
//          提示詞只幫忙認字，時間仍會被提示詞帶著走，不能當落點用。
//   spot   針對懷疑的段落重聽，視窗範圍寫在 SPOTS 裡（該段落前後都有內容，
//          DTW 不會把句子攤開）。
//   merge  只把已存在的視窗檔合併，不重跑 whisper。
// 輸入： .zwork/saijoukyuuni-kawaiino/source.mp3
// 輸出： .zwork/saijoukyuuni-kawaiino/{asr,fine,prompt}-merged.json
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MODE = process.argv[2] || 'plain';
const SLUG = 'saijoukyuuni-kawaiino';
const WORK = path.join(root, '.zwork', SLUG);
const AUDIO = path.join(WORK, 'source.mp3');
const LYRICS = path.join(root, 'assets/ref/makeine/saijoukyuuni-kawaiino-lyrics-ja.txt');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const FFPROBE = '/opt/homebrew/bin/ffprobe';

const TOTAL = Number(execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration',
                                            '-of', 'csv=p=0', AUDIO]).toString().trim());
const WINDOWS = {plain: [30, 15], fine: [12, 12], prompt: [25, 25]};
const [CHUNK, STEP] = WINDOWS[MODE] || WINDOWS.plain;
const TAG_MAP = {plain: 'asr', fine: 'fine', prompt: 'prompt'};
const TAG = TAG_MAP[MODE] || 'asr';

// 段落 26–33 秒（主歌第一句）與 84–96 秒（主歌第二段第一句）兩處，
// 一般視窗的 DTW 會把句子攤開或卡在視窗邊緣，這裡各補一個前後都有內容的視窗。
const SPOTS = [[20, 22], [80, 20]];

const PROMPT = MODE === 'prompt'
  ? fs.readFileSync(LYRICS, 'utf8').replace(/\n+/g, ' ').replace(/[()（）「」『』！？]/g, ' ')
  : null;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `probe-${SLUG}-${MODE}-`));

function run(from, to) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  const args = ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw',
                'large.v3.turbo', '-t', '8', '-of', out];
  if (PROMPT) args.push('--prompt', PROMPT);
  execFileSync(WCLI, args, {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
  const words = [];
  for (const seg of j.transcription || []) {
    for (const t of seg.tokens || []) {
      const w = (t.text || '').trim();
      if (!w || w.startsWith('_') || w.startsWith('[')) continue;
      const o = t.offsets || {};
      if (o.from == null || o.to == null) continue;
      words.push({w, s: +(from + o.from / 1000).toFixed(3), e: +(from + o.to / 1000).toFixed(3)});
    }
  }
  return {words, raw: j};
}

const windows = [];
if (MODE === 'spot') {
  for (const [from, len] of SPOTS) {
    const to = Math.min(TOTAL, from + len);
    const {words, raw} = run(from, to);
    console.log(`  spot ${from}-${to.toFixed(1)}s → ${words.length} tokens`);
    fs.writeFileSync(path.join(WORK, `spot-${from}-${to}.json`), JSON.stringify(raw, null, 1));
    windows.push({from, to, words});
  }
} else if (MODE === 'merge') {
  // 只合併已存在的視窗檔（不重跑 whisper）
  const tag = process.argv[3] || 'plain';
  const files = fs.readdirSync(WORK).filter(f => f.startsWith(`cli-${tag}-`) && f.endsWith('.json'))
    .sort((a, b) => parseInt(a.slice(`cli-${tag}-`.length)) - parseInt(b.slice(`cli-${tag}-`.length)));
  for (const file of files) {
    const from = parseInt(file.slice(`cli-${tag}-`.length));
    const j = JSON.parse(fs.readFileSync(path.join(WORK, file), 'utf8'));
    const words = [];
    for (const seg of j.transcription || []) {
      for (const t of seg.tokens || []) {
        const w = (t.text || '').trim();
        if (!w || w.startsWith('_') || w.startsWith('[')) continue;
        const o = t.offsets || {};
        if (o.from == null || o.to == null) continue;
        words.push({w, s: +(from + o.from / 1000).toFixed(3), e: +(from + o.to / 1000).toFixed(3)});
      }
    }
    windows.push({from, to: from + CHUNK, words});
  }
  console.log(`  合併 ${windows.length} 個既有視窗`);
} else {
  for (let start = 0; start < TOTAL; start += STEP) {
    const to = Math.min(TOTAL, start + CHUNK);
    const {words, raw} = run(start, to);
    console.log(`  ${start}-${to.toFixed(1)}s → ${words.length} tokens`);
    fs.writeFileSync(path.join(WORK, `cli-${MODE}-${start}.json`), JSON.stringify(raw, null, 1));
    windows.push({from: start, to, words});
  }
}
fs.rmSync(tmp, {recursive: true, force: true});

const tag = MODE === 'spot' ? 'spot'
  : MODE === 'merge' ? (TAG_MAP[process.argv[3] || 'plain'] || 'asr')
  : TAG;
fs.writeFileSync(path.join(WORK, `${tag}-multi.json`), JSON.stringify(windows, null, 1));

// 合併：重疊區的字會被兩個視窗各講一次，時間還會差幾秒。
// 靠 margin（離視窗邊緣多遠）挑比較可信的那一份，時間順序保持不亂。
const instances = [];
windows.forEach((win, wi) => {
  for (const w of win.words || []) {
    instances.push({...w, wi, margin: Math.min(w.s - win.from, win.to - w.e)});
  }
});
instances.sort((a, b) => a.s - b.s || b.margin - a.margin);
const merged = [];
for (const inst of instances) {
  const dup = merged.find(m => m.wi !== inst.wi && m.w === inst.w &&
                              Math.abs(m.s - inst.s) <= 0.75 && Math.abs(m.e - inst.e) <= 0.75);
  if (!dup) { merged.push(inst); continue; }
  if (inst.margin > dup.margin) merged[merged.indexOf(dup)] = inst;
}
merged.sort((a, b) => a.s - b.s);

fs.writeFileSync(path.join(WORK, `${tag}-merged.json`), JSON.stringify(merged.map(w => ({
  start: w.s, end: w.e, text: w.w, words: [w],
})), null, 1));
console.log(`→ .zwork/${SLUG}/${tag}-merged.json（${merged.length} tokens / ${windows.length} 視窗）`);
console.log(merged.map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));

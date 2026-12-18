#!/usr/bin/env node
// 浪漫飛行（米米CLUB 初音ミク カバー）：日中雙語字幕的時間表。
//
// 時間軸來源：
//   - whisper.cpp large-v3-turbo（--dtw base）兩份：純白與帶歌詞提示。
//     純白版前 60 秒最準（主歌一），帶提示版 80 秒以後最準（主歌二與尾聲）。
//   - 「Wow Wow Wow」和聲段與間奏由音訊模型複核：00:61.9–00:73.9 為第一段和聲，
//     73.9–82.4 為間奏；124.9–138.3 為第二段和聲；138.3–154.9 為間奏。
//   - 00:00–00:15.8 是純器樂前奏，不掛字幕。
//
// 用法：node tools/build-romantic-subtitles.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'subtitles', 'romantic-flight.srt');

const WOW8 = 'Wow Wow Wow Wow Wow Wow Wow Wow';
const WOW8_ZH = '哇 哇 哇 哇 哇 哇 哇 哇';

// [起, 訖, 日文, 繁中]
const CUES = [
  [15.84, 19.22, '逢いたい と思うことが', '想見面的這件事'],
  [19.22, 22.34, '何よりも 大切だよ', '比什麼都還重要'],
  [22.34, 26.88, '苦しさの 裏側にあることに', '辛苦背面的那一面'],
  [26.88, 27.94, '眼を 向けて', '把目光投向那裡'],
  [28.39, 33.52, '夢をみてよ どんな時でも', '什麼時候都要做夢啊'],
  [34.01, 36.96, '全ては そこから', '一切都會從那裡'],
  [36.96, 39.98, '始まるはずさ', '開始'],
  [39.98, 47.56, '君と出逢ってから いくつもの 夜を語り明かした', '自從與你相遇 聊了無數個夜晚'],
  [47.56, 51.16, 'はちきれるほど my dream', '心跳加速的 my dream'],
  [51.16, 56.88, 'トランク一つだけで 浪漫飛行へ in the sky', '只帶一個行李箱 就飛向浪漫飛行 in the sky'],
  [57.44, 60.46, '飛びまわれ この my heart', '飛吧 這個 my heart'],
  [61.87, 73.90, WOW8, WOW8_ZH],
  [79.70, 86.26, 'そこから 逃げだすことは 誰にでも 出きることさ', '從那裡逃開 誰都做得到的事'],
  [86.83, 92.26, 'あきらめという名の 傘じゃ 雨は しのげない', '叫作放棄的傘 擋不住雨'],
  [92.76, 98.26, '何もかもが 知らないうちに', '一切都還不知不覺'],
  [98.68, 104.26, '形を 変えてしまう前に', '在改變形狀之前'],
  [104.87, 111.26, 'いつか その胸の中までも くもらぬように right away', '總有一天 連那心裡深處 也要別陰霾 right away'],
  [111.26, 114.26, 'おいかけるのさ my friend', '我會追上來的 my friend'],
  [114.76, 121.26, 'トランク一つだけで 浪漫飛行へ in the sky', '只帶一個行李箱 就飛向浪漫飛行 in the sky'],
  [121.26, 124.26, '飛びまわれ この my heart', '飛吧 這個 my heart'],
  [124.87, 138.26, WOW8, WOW8_ZH],
  [161.90, 167.20, '忘れないで あのときめき', '別忘了 那一次心跳'],
  [167.20, 175.25, '一人じゃない もう一度 空へ', '不是一個人 再一次 飛向天空'],
  [175.75, 182.26, 'その胸の中までも くもらぬように right away', '連那心裡深處 也要別陰霾 right away'],
  [182.26, 185.26, 'おいかけるのさ my friend', '我會追上來的 my friend'],
  [185.26, 191.26, 'トランク一つだけで 浪漫飛行へ in the sky', '只帶一個行李箱 就飛向浪漫飛行 in the sky'],
  [191.26, 195.26, '飛びまわれ この my heart', '飛吧 這個 my heart'],
  [195.26, 200.26, '時が流れて 誰もが 行き過ぎても', '時光流逝 所有人都走過了'],
  [200.26, 203.26, 'You\'re just a friend この胸に', 'You\'re just a friend 留在這心裡'],
  [203.26, 210.26, 'トランク一つだけで 浪漫飛行へ in the sky', '只帶一個行李箱 就飛向浪漫飛行 in the sky'],
  [210.26, 215.26, '飛びまわれ この my heart', '飛吧 這個 my heart'],
  [216.60, 227.22, WOW8, WOW8_ZH],
];

const stamp = (t, sep) => {
  const ms = Math.round(t * 1000);
  const h = String(Math.floor(ms / 3600000)).padStart(2, '0');
  const m = String(Math.floor(ms / 60000) % 60).padStart(2, '0');
  const s = String(Math.floor(ms / 1000) % 60).padStart(2, '0');
  return `${h}:${m}:${s}${sep}${String(ms % 1000).padStart(3, '0')}`;
};

const blocks = CUES.map(([start, end, jp, zh], i) =>
  `${i + 1}\n${stamp(start, ',')} --> ${stamp(end, ',')}\n${jp}\n${zh}\n`);
fs.writeFileSync(OUT, blocks.join('\n'), 'utf8');
console.log(`寫入 ${path.relative(ROOT, OUT)}：${CUES.length} 段`);

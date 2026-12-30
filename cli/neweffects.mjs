#!/usr/bin/env node
import {parseArgs} from 'node:util';
import {openTerminal, matching, selectSong, selectLanguage, buildSections, statsLines, edition, playbackError, aboutDocuments, exportNotice} from './menu.mjs';
import {readFileSync, existsSync} from 'node:fs';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {playAudio} from './player.mjs';
import {plainView, screenView, time} from './view.mjs';

const local = name => fileURLToPath(new URL(name, import.meta.url));
const {version} = JSON.parse(readFileSync(local('package.json'), 'utf8'));
const bundled = existsSync(local('library.json'));
const library = bundled
  ? JSON.parse(readFileSync(local('library.json'), 'utf8'))
  : await import('./source.mjs');
const {songs, lyrics, music, story, books, about, stats} = library;
const {stdin, stdout} = process;
const interactive = stdin.isTTY && stdout.isTTY && process.env.TERM !== 'dumb';
const defaultVolume = '100';

function help() {
  console.log([
    'NewEffects ' + version + '   ' + songs.length + ' 首歌曲',
    '  neweffects                         互動選歌（主分類 → 次分類 → 歌曲）',
    '  neweffects list                    完整歌單',
    '  neweffects search 關鍵字           搜尋曲號、歌名、歌手或作品',
    '  neweffects play 305                播放並同步顯示歌詞',
    '  neweffects music                   列出鋒兄音樂劇場，加編號或代號播放',
    '  neweffects story                   列出鋒兄劇場，加編號或代號播放',
    '  neweffects music 1                 請叫我的名字',
    '  neweffects story engagement        退婚流',
    '  neweffects story exam --lang ja    選擇配音，播放時按 L 切換',
    '  neweffects novel exam --lang en    英語小說目錄',
    '  neweffects novel exam 1            小說第 1 章',
    '  neweffects comic engagement 2      漫畫第 2 頁',
    '  neweffects about                   宣傳片、預告片和程式碼行數',
    '  neweffects about pdf [檔名]        匯出 PDF 簡介',
    '  neweffects about ppt [檔名]        匯出 PowerPoint 簡報（.pptx）',
    '  neweffects about stats             依語言顯示程式碼行數',
    '  neweffects play 305 --from 1:53 --volume 60 --next',
    '',
    `--from 秒數或分:秒    --duration 播放秒數    --volume 0–100（預設 ${defaultVolume}%）`,
    '音量只控制播放器，100% 沿用目前的系統音量。',
    '選單用 ↑ ↓ 選取，Enter 確認，Esc 回上一層，Q 離開。',
    '--next 自動下一首或下一頁     --help 使用說明     --version 版本',
    '播放需要 ffplay。--online 取用正式站音軌，NEWEFFECTS_ROOT 可指定本機專案目錄。'
  ].join('\n'));
}

function parseTime(value) {
  if (!/^(?:\d+:[0-5]\d|\d+)(?:\.\d+)?$/.test(value)) throw new Error('請用秒數或 分:秒 指定時間');
  return value.split(':').reduce((a,b) => a * 60 + Number(b), 0);
}

function list(items, query = '') {
  const found = matching(items, query);
  for (const song of found) {
    console.log([String(song.number).padStart(3), time(Math.round(song.duration)), song.title, song.artist, song.id || song.category,
      song.editions?.map(e=>e.code).join('/')].filter(Boolean).join('  '));
  }
  if (!found.length) console.log('找不到符合的歌曲。');
}

function numberedItem(items, input) {
  const number = input?.normalize('NFKC');
  if (/^\d+$/.test(number)) return items[Number(number) - 1];
}

const sections = buildSections(library);

// A standalone install fetches one soundtrack and reuses it until the track changes.
async function withAudio(song, online, signal, play) {
  const asset = song.asset || 'audio/' + song.file;
  const root = process.env.NEWEFFECTS_ROOT || (!bundled && local('..'));
  if (!online && root) {
    const file = resolve(root, asset);
    if (existsSync(file)) return play(file);
    if (process.env.NEWEFFECTS_ROOT) throw new Error('找不到音檔：' + file + '，可改用 --online');
  }
  if (interactive) stdout.write('  正在載入 ' + song.title + '…   Esc 回歌單   Q 離開');
  const folder = await mkdtemp(join(tmpdir(), 'neweffects-'));
  try {
    const file = join(folder, 'track.' + asset.split('.').at(-1));
    const url = 'https://neweffects.vercel.app/' + asset.normalize('NFC').split('/').map(encodeURIComponent).join('/');
    const response = await fetch(url, {signal: AbortSignal.any([signal, AbortSignal.timeout(60000)])});
    if (!response.ok || response.headers.get('content-type')?.includes('text/html')) {
      throw new Error('無法取得音檔（HTTP ' + response.status + '）');
    }
    await writeFile(file, new Uint8Array(await response.arrayBuffer()), {signal});
    if (!signal.aborted) return await play(file);
  } finally {
    await rm(folder, {force: true, recursive: true, maxRetries: 3});
  }
}

async function playTrack(song, options, from, until, paused) {
  const cues = song.cues ?? lyrics(song);
  const render = interactive ? screenView(song, cues) : plainView(song, cues);
  const state = {at: from, paused, ...options};
  const lifetime = new AbortController();
  let current, wake, action, ready = false;

  function interrupt() {
    current?.abort();
    wake?.();
  }
  function finish(next) {
    action = next;
    lifetime.abort();
    interrupt();
  }
  const quit = () => finish('quit');
  function onKey(char, key) {
    if (action) return;
    if ((key.ctrl && key.name === 'c') || key.name === 'q') return quit();
    if (key.name === 'escape') return finish('menu');
    if (key.name === 'l' && song.editions) return finish('language');
    if (!ready) return;
    if (key.name === 'n' || key.name === 'p') return finish(key.name);
    if (key.name === 'a') {
      state.auto = options.auto = !state.auto;
      return render(state);
    }
    if (key.name === 'space') state.paused = !state.paused;
    else if (key.name === 'left' || key.name === 'right') {
      state.at = Math.max(0, state.at + (key.name === 'left' ? -5 : 5));
      if (state.at >= (until ?? song.duration)) return finish('end');
    } else if (key.name === 'up' || key.name === 'down') {
      const volume = Math.max(0, Math.min(100, state.volume + (key.name === 'up' ? 5 : -5)));
      if (state.volume === volume) return;
      state.volume = options.volume = volume;
    } else return;
    interrupt();
    render(state);
  }
  async function play(file) {
    ready = true;
    if (interactive) {
      stdout.write('\x1b[H\x1b[2J');
      render(state);
    }
    while (!action) {
      if (state.paused) {
        await new Promise(resolve => { wake = resolve; });
        wake = null;
        continue;
      }
      current = new AbortController();
      await playAudio(file, {
        from: state.at, until, volume: state.volume, signal: current.signal,
        tick: at => { state.at = at; render(state); }
      });
      if (!current.signal.aborted) action = 'end';
    }
  }
  process.once('SIGINT', quit);
  process.once('SIGTERM', quit);
  try {
    if (interactive) {
      stdout.write('\x1b[H\x1b[2J');
      stdin.on('keypress', onKey);
    }
    await withAudio(song, options.online, lifetime.signal, play);
  } catch (error) {
    if (!lifetime.signal.aborted) throw error;
  } finally {
    process.off('SIGINT', quit);
    process.off('SIGTERM', quit);
    if (interactive) stdin.off('keypress', onKey);
  }
  return {action, at:state.at, paused:state.paused};
}

async function playEdition(song, options, from) {
  const preference = song.mode ? 'reading' : 'language';
  let track = edition(song, options[preference]);
  let paused = false;
  let until = options.duration == null ? null : Math.min(track.duration, from + options.duration);
  if (from >= track.duration) throw new Error('起點超過歌曲長度 ' + time(track.duration));
  for (;;) {
    let result;
    try {
      result = await playTrack(track, options, from, until, paused);
    } catch (error) {
      if (!interactive) throw error;
      const message = error.name === 'TimeoutError' ? '載入音檔逾時，請檢查網路連線。'
        : error.message === 'fetch failed' ? '無法連線至正式站，請檢查網路連線。' : error.message;
      const action = await playbackError(track.title, message);
      if (action === 'retry') continue;
      return action;
    }
    if (result.action !== 'language') return result.action;
    const code = await selectLanguage(song, track.code, true);
    if (code == null) return 'quit';
    const next = edition(song, code === 'back' ? track.code : code);
    // Dubs share a film timeline. Readings vary in length, so keep the page progress.
    const scale = next.duration / track.duration;
    from = Math.min(result.at * scale, next.duration - 0.1);
    if (until != null) until = Math.min(next.duration, from + Math.max(0.01, until - result.at));
    paused = result.paused;
    options[preference] = next.code;
    track = next;
  }
}

async function exportDocument({document}, filename = document) {
  const destination = resolve(filename);
  const source = local((bundled ? '' : '../assets/promo/') + document);
  try {
    await writeFile(destination, await readFile(source), {flag:'wx'});
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error('檔案已存在，請指定其他檔名。' + destination);
    if (['EACCES','EPERM','EROFS'].includes(error.code)) throw new Error('沒有寫入權限，請改存至其他資料夾。');
    throw error;
  }
  return '已匯出至 ' + destination;
}

async function main() {
  const {values, positionals: [command, ...args]} = parseArgs({allowPositionals: true, options: {
    from: {type: 'string', default: '0'}, duration: {type: 'string'},
    volume: {type: 'string', default: defaultVolume}, next: {type: 'boolean', default: false},
    online: {type: 'boolean'}, lang: {type:'string'},
    help: {type: 'boolean', short: 'h'}, version: {type: 'boolean', short: 'v'}
  }});
  if (values.version) return console.log(version);
  if (values.help || (!command && !interactive)) return help();
  if (command === 'list' || command === 'search') return list(songs, args.join(' ').trim());
  const direct = new Map([['play', songs], ['music', music], ['story', story]]);
  let items = direct.get(command);
  let song;
  if (command === 'about') {
    if (!args.length) return console.log([...about.map(row => row.id + '  ' + row.title +
      (row.items ? '  [exam / engagement]' : '')), 'stats  程式碼行數',
      ...aboutDocuments.map(row => row.id + '  ' + row.title)].join('\n'));
    const document = aboutDocuments.find(row => row.id === (args[0] === 'pptx' ? 'ppt' : args[0]));
    if (document) {
      if (args.length > 2) throw new Error('請只指定一個輸出檔名，含空格的路徑請加上引號。');
      return console.log(await exportDocument(document, args[1]));
    }
    if (args[0] === 'stats') return console.log(statsLines(stats).join('\n'));
    const entry = about.find(row => row.id === args[0]);
    if (!entry || args.length > (entry.items ? 2 : 1)) throw new Error('請輸入 neweffects about 查看項目');
    items = entry.items ?? about.filter(row => row.asset);
    if (entry.items && !args[1]) return list(items.map(item => ({...item, id: item.id.split('-')[0]})));
    song = entry.items ? items.find(row => row.id === args[1] + '-' + entry.id) : entry;
    if (!song) throw new Error('請指定 exam 或 engagement');
  } else if (command === 'novel' || command === 'comic') {
    const works = books[command];
    if (!args.length) return console.log(works.map(w=>w.id + '  ' + w.title + '  ' + w.items.length + ' ' + w.unit).join('\n'));
    items = works.find(w=>w.id === args[0])?.items;
    if (!items) throw new Error('請指定 exam 或 engagement');
    if (args.length > 1) {
      song = numberedItem(items, args[1]);
      if (!song || args.length > 2) throw new Error('請輸入 1–' + items.length + ' 的章節或頁碼');
    }
  } else if (command) {
    if (!items) throw new Error('請輸入 neweffects --help 查看指令');
    if (!args.length && command !== 'play') return list(items, '');
    song = numberedItem(items, args[0]) ?? items.find(item => item.id === args[0]);
    if (!song || args.length !== 1) throw new Error('請輸入 1–' + items.length + ' 的編號' + (items === songs ? '' : '或作品代號'));
  }
  let from = parseTime(values.from);
  const duration = values.duration == null ? null : parseTime(values.duration);
  if (duration != null && (!Number.isFinite(duration) || duration <= 0)) throw new Error('播放長度必須大於零');
  if (!/^\d+$/.test(values.volume) || Number(values.volume) > 100) throw new Error('音量必須為 0–100 的整數');
  const options = {online: values.online, auto: values.next, volume: Number(values.volume), duration};
  if (values.lang != null) {
    const target = song || items?.[0];
    const code = target?.editions?.find(e=>e.code.toLowerCase() === values.lang.toLowerCase())?.code;
    if (!code) throw new Error(target?.editions ? '可用語言：' + target.editions.map(e=>e.code).join(', ') : '請指定有多語言版本的作品');
    options[target.mode ? 'reading' : 'language'] = code;
  }
  if (!interactive && !song) return list(items.map(item => edition(item, options.reading)));
  const close = interactive ? openTerminal() : () => {};
  try {
    await runPlaylist({song, items, options, from, menu: !song, prompt: values.lang == null});
  } finally {
    close();
  }
}

async function runPlaylist({song, items, options, from, menu, prompt}) {
  let previous = !song && items ? {song:items[0]} : undefined;
  const requestedBook = !song && !prompt ? items : null;
  for (;;) {
    if (!song) {
      const choice = await selectSong(sections, previous && {...previous, reading:options.reading});
      if (!choice) return;
      previous = choice;
      if (choice.song.document) {
        const message = await exportDocument(choice.song).catch(error => error.message);
        if (await exportNotice(message) === 'quit') return;
        continue;
      }
      ({song, items} = choice);
      prompt = !requestedBook?.includes(song);
    }
    previous = {...previous, song};
    if (interactive && prompt && song.editions) {
      const key = song.mode ? 'reading' : 'language';
      const language = await selectLanguage(song, options[key], false);
      if (language == null) return;
      if (language === 'back') { menu = true; song = null; continue; }
      options[key] = language;
    }
    prompt = false;
    const action = await playEdition(song, options, from);
    if (action === 'quit') return;
    if (action === 'menu') { menu = true; song = null; }
    else if (action === 'p') song = items[Math.max(0, items.indexOf(song) - 1)];
    else if (action === 'n' || options.auto) song = items[items.indexOf(song) + 1];
    else song = null;
    if (!song && !menu) return;
    from = 0;
  }
}

main().catch(error => {
  console.error('NewEffects：' + error.message);
  process.exitCode = 1;
});

import {emitKeypressEvents} from 'node:readline';
import {accent, color, muted, time, width} from './view.mjs';

// A lone Esc should return promptly, but arrow keys can arrive in two chunks.
// Node sets this timeout only when it first attaches to a stream.
export function openTerminal(input = process.stdin, output = process.stdout) {
  if (input.isRaw) return () => {};
  emitKeypressEvents(input, {escapeCodeTimeout: 50});
  input.setRawMode(true);
  output.write('\x1b[?1049h\x1b[?25l\x1b[2J');
  input.resume();
  return () => {
    output.write('\x1b[?25h\x1b[?1049l');
    input.setRawMode(false);
    input.pause();
  };
}

const normalize = value => value.normalize('NFKC').replace(/\s/g, '').toLowerCase();

export function matching(items, query = '', prefix = false) {
  const keyword = normalize(query);
  if (!keyword) return items;
  if (/^\d+$/.test(keyword)) {
    const number = String(Number(keyword));
    const byNumber = items.filter(item => prefix
      ? String(item.number).startsWith(number) : String(item.number) === number);
    // Titles such as "65535" are searchable even though they look like numbers.
    if (byNumber.length) return byNumber;
  }
  const matches = value => value && normalize(value).includes(keyword);
  return items.filter(song =>
    [song.title, song.artist, song.category, song.id].some(matches) ||
    (song.mode && song.editions.some(e => matches(e.title))));
}

function step(index, key, count) {
  return count ? (index + (key === 'up' ? -1 : 1) + count) % count : 0;
}

function fit(text, columns) {
  let value = '', used = 0;
  for (const char of text) {
    const cells = width(char);
    if (used + cells > columns - 1) return value + '…' + ' '.repeat(columns - used - 1);
    value += char;
    used += cells;
  }
  return value.padEnd(value.length + columns - used);
}

// Group in web playlist order. Never renumber a track inside a shorter list.
const kinds = {anime: '動畫', game: '遊戲', radio: '廣播', artist: '歌手', song: '獨立歌曲'};
export function categories(songs) {
  return Object.entries(kinds).map(([kind, title]) => {
    const items = songs.filter(song => song.kind === kind);
    const works = new Map();
    for (const song of items) {
      if (!works.has(song.category)) works.set(song.category, {title: song.category, items: []});
      works.get(song.category).items.push(song);
    }
    return {title, items, children: [...works.values()]};
  }).filter(kind => kind.items.length);
}

export function statsLines(stats) {
  const count = n => n.toLocaleString('zh-TW');
  return ['共 ' + count(stats.code) + ' 行　' + count(stats.files) + ' 個原始碼檔案',
    ...stats.languages.map(({name, lines}) => name.padEnd(19) + count(lines).padStart(8) + ' 行'),
    'cloc 統計，排除空行、註解、字幕與資料檔。'];
}

export function edition(song, code) {
  if (!song.editions) return song;
  const selected = song.editions.find(e => e.code === code) || song.editions[0];
  return {...song, ...selected, cues:selected.cues ?? song.cues,
    language:languageKind(song) + ' · ' + selected.label};
}

export function languageKind(song) {
  return song.spokenOnly ? '開場與口白' : song.mode ? '朗讀與文字' : '配音與字幕';
}

function dialog(input, output, linesForWidth, onKey, exitValue) {
  const close = openTerminal(input, output);
  return new Promise(resolve => {
    function draw() {
      const lines = linesForWidth(Math.max(15, Math.min(88, (output.columns || 80) - 5)));
      output.write('\x1b[H' + lines.map(line => '  ' + line + '\x1b[K').join('\r\n') + '\x1b[J');
    }
    function done(result) {
      input.off('keypress', keypress);
      output.off('resize', draw);
      process.off('SIGINT', quit);
      process.off('SIGTERM', quit);
      close();
      resolve(result);
    }
    const quit = () => done(exitValue);
    function keypress(char, key) {
      if (key.name === 'q' || (key.ctrl && key.name === 'c')) return quit();
      const result = onKey(key.name, char);
      if (result !== undefined) return done(result);
      draw();
    }
    input.on('keypress', keypress);
    output.on('resize', draw);
    process.once('SIGINT', quit);
    process.once('SIGTERM', quit);
    draw();
  });
}

export function playbackError(title, message, input = process.stdin, output = process.stdout) {
  return dialog(input, output, width => [
    accent('無法播放') + '   ' + fit(title, Math.max(4, width - 11)),
    muted('─'.repeat(width)), '', message, '',
    'Enter 重試   Esc 返回歌單   Q 離開'
  ], name => {
    if (name === 'return' || name === 'enter') return 'retry';
    if (name === 'escape' || name === 'left') return 'menu';
  }, 'quit');
}

export function selectLanguage(song, preferred, switching, input = process.stdin, output = process.stdout) {
  const rows = song.editions;
  let active = Math.max(0, rows.findIndex(row => row.code === preferred));
  return dialog(input, output, width => {
    return [accent('NewEffects') + '   選擇語言　' + languageKind(song),
      muted('─'.repeat(width)), fit(song.title, width),
      song.spokenOnly ? muted('日語演唱與繁中字幕不變') : '',
      ...rows.map(({label,code}, i) => {
        const text = fit((i === active ? '› ' : '  ') + (i+1) + '   ' + label + '   ' + code +
          (switching && code === preferred ? '　目前使用' : ''), width);
        return i === active ? color('1;7',text) : text;
      }), '', muted('─'.repeat(width)),
      '↑ ↓ 或 1–' + rows.length + ' 選取   Enter 確認   Esc ' + (switching ? '取消切換' : '返回') + '   Q 離開'];
  }, (name, char) => {
    if (name === 'left' || name === 'escape') return 'back';
    if (['right','return','enter'].includes(name)) return rows[active].code;
    if (name === 'up' || name === 'down') active = step(active, name, rows.length);
    else if (/^[1-9]$/.test(char) && +char <= rows.length) active = +char-1;
  }, null);
}

export const aboutDocuments = [
  {id:'pdf', title:'匯出 PDF', document:'NewEffects-About.pdf'},
  {id:'ppt', title:'匯出 PowerPoint', document:'NewEffects-About.pptx'}
];

export function exportNotice(message) {
  return dialog(process.stdin, process.stdout, width => [
    accent('NewEffects') + '   關於', muted('─'.repeat(width)), '', message, '',
    'Enter 或 Esc 返回   Q 離開'
  ], name => {
    if (['return','enter','escape','left'].includes(name)) return 'menu';
  }, 'quit');
}

export function buildSections({songs, music, story, books, about, stats}) {
  const theater = [{title:'劇場播放', items:story},
    {title:'小說', choices:books.novel}, {title:'漫畫', choices:books.comic}];
  return [['歌詞 PV', songs], ['鋒兄音樂劇場', music], ['鋒兄劇場', story, theater],
    ['關於', [], [...about, {title:'程式碼行數', stats}, ...aboutDocuments]]];
}

function initialPath(sections, song) {
  const children = sections.map(([title, items, choices], i) => ({
    title, items, choices, children: i === 0 ? categories(items) : undefined
  }));
  function locate(page) {
    const rows = page.choices ?? page.items ?? [];
    if (rows.includes(song)) return [{...page, selected:rows.indexOf(song)}];
    for (const [selected, row] of (page.choices || []).entries()) {
      if (!row.items && !row.choices) continue;
      const sub = locate(row);
      if (sub) return [{...page, selected}, ...sub];
    }
  }
  const root = {title:'選擇專區', choices:children, selected:0};
  const path = (song && locate(root)) || [root];
  if (path.at(-1).children) path.push({title:'全部分類', items:path.at(-1).items});
  return path;
}

function label(row, depth, index, choice) {
  if (choice) {
    const count = row.choices?.length ?? row.items?.length;
    const unit = row.unit || (row.choices ? '項' : row.items?.[0]?.id ? '部' : '首');
    const info = row.document || (row.stats ? row.stats.code.toLocaleString('zh-TW') + ' 行' :
      row.asset ? time(row.duration) : count + ' ' + unit);
    return (index + 1) + '   ' + row.title + '    ' + info;
  }
  if (!row.items) {
    return [String(row.number).padStart(3), time(Math.round(row.duration)).padStart(5),
      row.version, row.title, row.editions && !row.mode && '〔' + row.editions.length + ' 語〕',
      !row.mode && row.artist, !row.mode && (row.id || (depth < 4 && row.category))].filter(Boolean).join('  ');
  }
  const count = row.items.length;
  const unit = row.items[0]?.id ? ' 部' : ' 首';
  const first = row.items[0].number, last = row.items.at(-1).number;
  const number = n => String(n).padStart(2, '0');
  const range = first === last ? number(first) : number(first) + '–' + number(last);
  const prefix = depth === 1 ? (index + 1) + '   ' : depth === 3 && !row.all ? range.padStart(7) + '   ' : '';
  return prefix + row.title + '    ' + count + unit;
}

export function selectSong(sections, previous, input = process.stdin, output = process.stdout) {
  const path = previous?.path ?? initialPath(sections, previous?.song);
  let page = path.at(-1);
  let query = previous?.query || '', visible;
  if (previous) {
    const rows = query ? previous.items : page.choices ?? page.items;
    page.selected = rows.indexOf(previous.song);
  }
  const pageSize = () => Math.max(1, (output.rows || 24) - 9);

  function draw() {
    const cols = Math.max(12, Math.min(100, (output.columns || 80) - 5));
    const count = pageSize();
    const depth = path.length;
    const folders = page.children && !query;
    if (page.stats) {
      visible = statsLines(page.stats);
    } else if (page.choices) {
      visible = page.choices;
    } else if (folders) {
      visible = depth === 1 ? page.children :
        [{title: depth === 2 ? '全部分類' : '全部' + page.title, items: page.items, all: true}, ...page.children];
    } else {
      visible = matching(page.items, query.replace(/^\//, ''), true);
    }
    page.selected = Math.max(0, Math.min(page.selected, visible.length - 1));
    const selected = page.selected;
    const top = Math.max(0, Math.min(selected - Math.floor(count / 2), visible.length - count));
    const position = (visible.length ? selected + 1 : 0) + ' / ' + visible.length;
    const title = page.stats || page.choices ? page.title : folders ? ['選擇專區', '主分類', '次分類'][depth - 1] :
      page.unit ? '選擇' + page.unit + '次' : page.items[0]?.id ? '作品' : '歌曲';
    const trail = path.slice(1).map(node => node.title).join(' / ');
    const lines = [
      accent('NewEffects') + '   ' + title + '    ' + muted(position),
      muted('─'.repeat(cols)),
      fit(query ? '搜尋  ' + query : trail || '↑ ↓ 選擇專區，或輸入 1–' + visible.length, cols),
      ''
    ];
    visible.slice(top, top + count).forEach((row, i) => {
      const index = top + i;
      const active = selected === index;
      if (page.stats) return lines.push(fit(row, cols));
      const display = row.mode ? edition(row, previous?.reading) : row;
      const text = fit((active ? '› ' : '  ') + label(display, depth, index, page.choices), cols);
      lines.push(active ? color('1;7', text) : text);
    });
    if (!visible.length) lines.push('找不到符合的作品，按 Esc 清除搜尋。');
    lines.push('', muted('─'.repeat(cols)),
      fit('↑ ↓ 選取   Enter 確認   ' + (query ? 'Esc 清除搜尋   ' : depth > 1 ? '← / Esc 回上一層   ' : '') + 'Q 離開', cols));
    if (depth > 1 && !page.choices && !page.stats) lines.push(muted(fit('輸入編號或關鍵字搜尋   PgUp / PgDn 翻頁   Home / End 首尾', cols)));
    output.write('\x1b[H' + lines.map(line => '  ' + line + '\x1b[K').join('\r\n') + '\x1b[J');
  }

  return new Promise(resolve => {
    function finish(result) {
      input.off('keypress', onKey);
      output.off('resize', draw);
      process.off('SIGTERM', quit);
      process.off('SIGINT', quit);
      close();
      resolve(result);
    }
    function quit() { finish(null); }
    function onKey(char, key) {
      const name = key.name;
      if ((key.ctrl && name === 'c') || name === 'q') return quit();
      if (page.stats && ['return','enter','right'].includes(name)) {
        path.pop(); page = path.at(-1);
      } else if (name === 'return' || name === 'enter' || name === 'right') {
        const row = visible[page.selected];
        if (!row) return;
        if (!row.items && !row.choices && !row.stats) {
          // A number jumps within the current queue. Words create a filtered queue.
          if (query && !/^\d+$/.test(normalize(query))) {
            return finish({items: visible, song: row, path, query});
          }
          if (page.children) {
            page.selected = 0;
            path.push({title: path.length === 2 ? '全部分類' : '全部' + page.title, items: page.items});
          }
          return finish({items: page.choices?.filter(item => item.asset) ?? page.items, song: row, path});
        }
        page = {...row, selected: row.children ? 1 : 0};
        path.push(page);
      } else if (name === 'escape' || name === 'left') {
        if (query) { query = ''; page.selected = 0; }
        else if (path.length === 1) return;
        else { path.pop(); page = path.at(-1); }
      } else if (name === 'down' || name === 'up') page.selected = step(page.selected, name, visible.length);
      else if (name === 'pageup') page.selected -= pageSize();
      else if (name === 'pagedown') page.selected += pageSize();
      else if (name === 'home') page.selected = 0;
      else if (name === 'end') page.selected = visible.length - 1;
      else if (page.choices && /^[1-9]$/.test(char) && Number(char) <= visible.length) page.selected = Number(char) - 1;
      else if (page.choices || page.stats) return;
      else if (path.length > 1 && name === 'backspace') {
        query = [...query].slice(0, -1).join('');
        page.selected = 0;
      } else if (path.length > 1 && char && !key.ctrl && !key.meta && !/\p{Cc}/u.test(char)) {
        query = char === '*' ? '' : query + char;
        page.selected = 0;
      } else return;
      draw();
    }
    const close = openTerminal(input, output);
    input.on('keypress', onKey);
    output.on('resize', draw);
    process.once('SIGTERM', quit);
    process.once('SIGINT', quit);
    draw();
  });
}

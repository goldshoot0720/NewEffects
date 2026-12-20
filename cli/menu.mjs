import {emitKeypressEvents} from 'node:readline';
import {accent, color, muted, time, width} from './view.mjs';

export function matching(items, query) {
  const keyword = query.trim().toLowerCase();
  return items.filter(s => [s.title, s.artist, s.category, s.id].join(' ').toLowerCase().includes(keyword));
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

function initialPath(sections, song) {
  const children = sections.map(([title, items], i) => ({
    title, items, children: i === 0 ? categories(items) : undefined
  }));
  const selected = children.findIndex(row => row.items.includes(song));
  const path = [{title: '選擇專區', children, selected: Math.max(0, selected)}];
  if (selected >= 0) {
    const section = children[selected];
    path.push({...section, selected: 0});
    if (section.children) path.push({title: '全部分類', items: section.items});
  }
  return path;
}

function label(row, depth, index) {
  if (!row.items) {
    return [String(row.number).padStart(3), time(Math.round(row.duration)).padStart(5),
      row.version, row.title, row.artist, row.id || (depth < 4 && row.category)].filter(Boolean).join('  ');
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
  if (previous) page.selected = page.items.indexOf(previous.song);
  let query = '', visible;
  const pageSize = () => Math.max(1, (output.rows || 24) - 9);

  function draw() {
    const cols = Math.max(12, Math.min(100, (output.columns || 80) - 5));
    const count = pageSize();
    const depth = path.length;
    const folders = page.children && !query;
    if (folders) {
      visible = depth === 1 ? page.children :
        [{title: depth === 2 ? '全部分類' : '全部' + page.title, items: page.items, all: true}, ...page.children];
    } else {
      visible = /^\d+$/.test(query)
        ? page.items.filter(item => String(item.number).startsWith(String(Number(query))))
        : matching(page.items, query.replace(/^\//, ''));
    }
    page.selected = Math.max(0, Math.min(page.selected, visible.length - 1));
    const selected = page.selected;
    const top = Math.max(0, Math.min(selected - Math.floor(count / 2), visible.length - count));
    const position = (visible.length ? selected + 1 : 0) + ' / ' + visible.length;
    const title = folders ? ['選擇專區', '主分類', '次分類'][depth - 1] : page.items[0]?.id ? '作品' : '歌曲';
    const trail = path.slice(1).map(node => node.title).join(' / ');
    const lines = [
      accent('NewEffects') + '   ' + title + '    ' + muted(position),
      muted('─'.repeat(cols)),
      fit(query ? '搜尋  ' + query : trail || '↑ ↓ 選擇專區，或輸入 1–3', cols),
      ''
    ];
    visible.slice(top, top + count).forEach((row, i) => {
      const index = top + i;
      const active = selected === index;
      const text = fit((active ? '› ' : '  ') + label(row, depth, index), cols);
      lines.push(active ? color('1;7', text) : text);
    });
    if (!visible.length) lines.push('找不到符合的作品，按 Esc 清除搜尋。');
    lines.push('', muted('─'.repeat(cols)),
      fit('↑ ↓ 選取   Enter 確認   ' + (query ? 'Esc 清除搜尋   ' : depth > 1 ? 'Esc 回上一層   ' : '') + 'Q 離開', cols));
    if (depth > 1) lines.push(muted(fit('輸入編號或關鍵字搜尋   PgUp / PgDn 翻頁   Home / End 首尾', cols)));
    output.write('\x1b[H' + lines.map(line => '  ' + line + '\x1b[K').join('\r\n') + '\x1b[J');
  }

  return new Promise(resolve => {
    function finish(result) {
      input.off('keypress', onKey);
      output.off('resize', draw);
      process.off('SIGTERM', quit);
      process.off('SIGINT', quit);
      input.setRawMode(false);
      input.pause();
      output.write('\x1b[?25h\x1b[?1049l');
      resolve(result);
    }
    function quit() { finish(null); }
    function onKey(char, key) {
      const name = key.name;
      if ((key.ctrl && name === 'c') || name === 'q') return quit();
      if (name === 'return' || name === 'enter' || name === 'right') {
        const row = visible[page.selected];
        if (!row) return;
        if (!row.items) {
          if (page.children) {
            page.selected = 0;
            path.push({title: path.length === 2 ? '全部分類' : '全部' + page.title, items: page.items});
          }
          return finish({items: page.items, song: row, path});
        }
        page = {...row, selected: row.children ? 1 : 0};
        path.push(page);
      } else if (name === 'escape' || name === 'left') {
        if (query) { query = ''; page.selected = 0; }
        else if (path.length === 1) return;
        else { path.pop(); page = path.at(-1); }
      } else if (name === 'down') page.selected++;
      else if (name === 'up') page.selected--;
      else if (name === 'pageup') page.selected -= pageSize();
      else if (name === 'pagedown') page.selected += pageSize();
      else if (name === 'home') page.selected = 0;
      else if (name === 'end') page.selected = visible.length - 1;
      else if (path.length === 1 && /^[1-3]$/.test(char)) page.selected = Number(char) - 1;
      else if (path.length > 1 && name === 'backspace') {
        query = [...query].slice(0, -1).join('');
        page.selected = 0;
      } else if (path.length > 1 && char && !key.ctrl && !key.meta && !/\p{Cc}/u.test(char)) {
        query = char === '*' ? '' : query + char;
        page.selected = 0;
      } else return;
      draw();
    }
    emitKeypressEvents(input);
    input.setRawMode(true);
    input.on('keypress', onKey);
    output.on('resize', draw);
    process.once('SIGTERM', quit);
    process.once('SIGINT', quit);
    output.write('\x1b[?1049h\x1b[?25l\x1b[2J');
    draw();
    input.resume();
  });
}

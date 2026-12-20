// Repository-only adapter. Use the PV registry and its display order, including language groups.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const context = vm.createContext({window: {}});
for (const file of ['playlist-order.js', 'track-durations.js', 'lyric-text.js']) {
  vm.runInContext(read(file), context);
}
const {SongOrder, LyricText} = context.window;
const pv = read('pv.js');
function excerpt(first, last) {
  const start = pv.indexOf(first);
  const end = pv.indexOf(last, start);
  if (start < 0 || end < 0) throw new Error('無法讀取 pv.js 內的 ' + first);
  return pv.slice(start, end);
}
const registry = vm.runInContext(excerpt('const SONGS = [', '\n];') + '\n];SONGS', context);
export const songs = SongOrder.categories(registry).flatMap(group =>
  group.items.map((song, i) => ({
    number: group.firstNumber + i,
    title: song.title,
    artist: song.ver || song.originalArtist || '',
    kind: group.kind, category: group.label,
    version: group.kind === 'song' ? SongOrder.optionLabel(song, group) : undefined,
    file: song.audio || song.file + '.mp3',
    duration: SongOrder.durationOf(song),
    subs: song.subs, fill: song.fill
  }))
);

// Keep the same split between the primary text and its translation as the web player.
const {parseSrt, tokenize, SKIP_FILL} = vm.runInNewContext(
  excerpt('function parseSrt(text)', 'function tapeUnits(units)') +
  '({parseSrt, tokenize, SKIP_FILL})', {LyricText}
);
export function lyrics(song) {
  const cues = parseSrt(read('subtitles/' + song.subs));
  const {lines} = JSON.parse(read(song.fill));
  if (!cues.length || lines.length !== cues.length) throw new Error('字幕不完整：' + song.subs);
  return cues.map(({start, end, jp, zh}, i) => {
    const line = lines[i];
    // The terminal prints base characters in place of ruby annotations.
    const text = tokenize(jp).map(unit => unit.t).join('');
    const count = [...text].filter(char => !SKIP_FILL.test(char)).length;
    if (line.i !== i || line.t.length !== count || LyricText.clean(line.jp) !== jp) {
      throw new Error(song.subs + ' 第 ' + (i + 1) + ' 句與逐字時間不符');
    }
    return {start, end, text, translation: LyricText.plain(zh), starts: line.t.map(([at]) => Math.round(at * 1000))};
  });
}

// The two theater playlists use native frame times. Some films carry concurrent
// narration and a bilingual song, so preserve two independent caption timelines.
function theater() {
  const files = [...read('theater.html').matchAll(/src="(theater\/[\w-]+\.js)(?:\?[^"]*)?"/g)].map(m => m[1]);
  const scripts = files.slice(0, files.indexOf('theater/engagement.js') + 1);
  const films = vm.runInNewContext(scripts.map(read).join('\n') + '\n;theaterFilms');
  const music = [], story = [];
  const clean = s => s.replaceAll('|', '　').replaceAll('\n', ' ').trim();
  for (const [id, film] of Object.entries(films)) {
    const section = film.story ? story : music;
    const fps = film.fps;
    const cues = film.cues.map(row => {
      const [a,b,line,extra,voice] = row;
      const text = clean(fps === 24 ? row.slice(2).join('|') : line);
      const speaker = film.speakers && (extra || film.speakers[voice]);
      return {
        start: a / fps, end: b / fps, text, speaker,
        translation: film.bilingual ? clean(extra) : '',
        starts: Array.isArray(extra) ? extra.map(frame => Math.round(frame * 1000 / fps)) : []
      };
    });
    const backing = film.songCaptions?.map(([a,b,jp,zh,times]) => ({
      start: a / fps, end: b / fps, text: clean(jp), translation: clean(zh),
      starts: times.map(at => Math.round(at * 1000))
    }));
    section.push({
      id, number: section.length + 1, title: film.title, artist: '', duration: film.seconds,
      category: film.story ? '鋒兄劇場' : '鋒兄音樂劇場',
      asset: film.audio || 'theater/' + id + '/sound.m4a', cues, backing
    });
  }
  return {music, story};
}
export const {music, story} = theater();

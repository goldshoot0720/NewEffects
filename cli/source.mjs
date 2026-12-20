// Repository-only adapter. Use the PV registry and its display order, including language groups.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import trailerCuts from '../tools/trailer-cuts.cjs';
import trailerAudio from '../tools/trailer-audio.cjs';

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
  const html = read('theater.html');
  const files = [...html.matchAll(/src="(theater\/[\w-]+\.js)(?:\?[^"]*)?"/g)].map(m => m[1]);
  const scripts = files.slice(0, files.indexOf('theater/reader.js'));
  const select = html.match(/<select id="language">([\s\S]*?)<\/select>/)[1];
  const languages = [...select.matchAll(/<option value="([^"]+)"[^>]*>([^<]+)<\/option>/g)]
    .map(([, code, label]) => ({code, label: ({en: '英語 English', ja: '日語 日本語'})[code] || label}));
  const {films, pages, recordings} = vm.runInNewContext(scripts.map(read).join('\n') +
    '\n;({films:theaterFilms, pages:theaterBookPages, recordings:BookAudio})');
  const music = [], story = [];
  const clean = s => s.replaceAll('|', '　').replaceAll('\n', ' ').trim();
  function captions(film) {
    const fps = film.fps;
    return film.cues.map(row => {
      const [a,b,line,extra,voice] = row;
      const text = clean(fps === 24 ? row.slice(2).join('|') : line);
      const speaker = film.speakers && (extra || film.speakers[voice]);
      return {
        start: a / fps, end: b / fps, text, speaker,
        translation: film.bilingual ? clean(extra) : '',
        starts: Array.isArray(extra) ? extra.map(frame => Math.round(frame * 1000 / fps)) : []
      };
    });
  }
  for (const [id, film] of Object.entries(films)) {
    const section = film.story ? story : music;
    const fps = film.fps;
    const asset = film.audio || 'theater/' + id + '/sound.m4a';
    const editions = film.withLanguage && languages.flatMap(({code, label}) => {
      const edition = film.withLanguage(code);
      if (edition.language !== code) return [];
      // Spoken-only dubs share the original singing and lyric timeline.
      return [{code, label, title: edition.title, asset: edition.audio || asset,
        cues: edition.cues === film.cues ? undefined : captions(edition)}];
    });
    const backing = film.songCaptions?.map(([a,b,jp,zh,times]) => ({
      start: a / fps, end: b / fps, text: clean(jp), translation: clean(zh),
      starts: times.map(at => Math.round(at * 1000))
    }));
    section.push({
      id, number: section.length + 1, title: film.title, artist: '', duration: film.seconds,
      category: film.story ? '鋒兄劇場' : '鋒兄音樂劇場',
      asset, cues: captions(film), backing, editions, spokenOnly: film.spokenOnly
    });
  }
  const books = {};
  for (const [mode, library] of Object.entries(recordings)) {
    const novel = mode === 'novel';
    books[mode] = Object.entries(library).map(([id, versions]) => {
      const title = films[id].title;
      const tracks = languages.filter(lang => versions[lang.code]).map(({code, label}) => {
        const chapters = pages(id, films[id].withLanguage(code));
        return chapters.map((page, i) => {
          const record = versions[code].pages[i];
          const lines = [page.title, ...(novel ? page.prose.split('\n') : page.panels)];
          if (page.ending) lines.push(page.ending);
          if (record.cues.length !== lines.length) throw new Error('朗讀段落不符 ' + id + code + i);
          const cues = record.cues.flatMap((parts, n) => {
            const [first, speech] = lines[n].split('›');
            const speaker = !novel && n > 0 && n <= page.panels.length
              ? '第 ' + n + ' 格' + (speech ? '　' + first : '') : '';
            return parts.map(([offset, start], j) => ({
              start, end: parts[j + 1]?.[1] ?? record.cues[n + 1]?.[0][1] ?? record.duration,
              text: (speech || first).slice(offset, parts[j + 1]?.[0]).trim(), speaker, starts: []
            }));
          });
          return {code, label, title: page.title, duration: record.duration, cues,
            asset: 'theater/' + id + '/reading/' + mode + '/' + code + '/' + String(i+1).padStart(2,'0') + '.mp3'};
        });
      });
      const items = tracks[0].map((base, i) => ({
        id, mode, number: i + 1, title: base.title, artist: title, duration: base.duration,
        category: novel ? '小說' : '漫畫', editions: tracks.map(track => track[i])
      }));
      return {id, title, items, unit: novel ? '章' : '頁'};
    });
  }
  const guides = JSON.parse(read('cli/guides.json'));
  const about = Object.entries(guides).map(([id, lines], i) => ({
    id, number: i+1, category: '關於', title: ['網頁','手機 App ','電腦 App '][i] + '宣傳影片語音版',
    duration: 90, asset: 'assets/promo/' + id + '-voice.m4a',
    cues: lines.map(([start, text], n) => ({start, end: lines[n+1]?.[0] ?? 90, text, starts: []}))
  }));
  for (const [mode, title, duration] of [['cinema','電影預告片語音版',60],['tv','電視劇預告片語音版',30],['dvd','DVD 販售預告語音版',15]]) {
    const items = story.filter(s => trailerCuts[s.id + '-' + mode]).map((s, i) => {
      const id = s.id + '-' + mode;
      const cues = trailerAudio.cueList(s.id, films[s.id], trailerCuts[id])
        .map(({t, length, text}) => ({start:t, end:t+length, text:clean(text), starts:[]}));
      return {id, number:i+1, category:title, title:s.title, duration, cues, asset:'assets/promo/' + id + '.webm'};
    });
    about.push({id:mode, title, items});
  }
  return {music, story, books, about, stats: JSON.parse(read('about-stats.json'))};
}
export const {music, story, books, about, stats} = theater();

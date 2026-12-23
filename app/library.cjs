// Compile the same chapters and panel coordinates that the site uses. No videos
// or external requests are needed to read the books after installation.
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')
const input = ['catalog', 'episodes', 'storyboards', 'engagement', 'books', 'exam-languages', 'engagement-languages']
const script = input.map(name => fs.readFileSync(path.join(__dirname, '../theater', name + '.js'), 'utf8')).join('\n')
const { films, books } = vm.runInNewContext(script + '\n;({films:theaterFilms,books:theaterBooks})')
// Local theater previews do not ship with the offline readers.
const published = ['exam', 'engagement']
const data = Object.entries(books).filter(([id]) => published.includes(id)).map(([id, chapters]) => {
  const film = films[id]
  let i = 0
  const pages = chapters.map(page => {
    const panels = page.panels.map(words => {
      const [sheet, , , , , x, y, w, h] = film.art.camera[i++]
      const file = id + '/' + film.art.names[sheet] + '.webp'
      if (!fs.existsSync(path.join(__dirname, '..', 'theater', file))) throw Error(file)
      return { file, x, y, w, h, words }
    })
    return { ...page, panels }
  })
  if (i !== film.art.frames.length) throw Error('Incomplete storyboard for ' + id)
  return { id, title: film.title, subtitle: film.subtitle, pages }
})
const out = path.join(__dirname, 'NewEffects/obj/library.json')
fs.mkdirSync(path.dirname(out), {recursive:true})
fs.writeFileSync(out, JSON.stringify(data))

if (process.argv.includes('--native')) {
  const root = path.join(__dirname, 'native/Library')
  fs.mkdirSync(root, {recursive: true})
  const sorted = published.map(id => data.find(book => book.id === id))
  for (const book of sorted) {
    // Match the illustrated edition published by the theater, including each dub's cut.
    book.movies = {}
    for (const language of ['zh-TW', 'nan', 'hak', 'en', 'ja', 'yue']) {
      const film = films[book.id].withLanguage(language)
      if (film.language !== language) throw Error('Missing movie language ' + language)
      const tag = film.illustratedRelease || film.release || 'pv-feng-theater-2026-12-14-v2'
      const suffix = language === 'zh-TW' ? '' : '-' + language
      book.movies[language] = {
        url: `https://github.com/goldshoot0720/NewEffects/releases/download/${tag}/feng-${book.id}-illustrated${suffix}.mp4`,
        chapters: film.chapters.map(([seconds, title]) => [Math.round(seconds * 1000), title])
      }
    }
    fs.mkdirSync(path.join(root, book.id), {recursive: true})
    const sheets = new Set(book.pages.flatMap(page => page.panels.map(panel => panel.file)))
    for (const file of sheets) {
      fs.copyFileSync(path.join(__dirname, '../theater', file), path.join(root, file))
    }
  }
  fs.writeFileSync(path.join(root, 'library.json'), JSON.stringify(sorted))
}

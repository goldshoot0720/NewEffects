// Compile the same chapters and panel coordinates that the site uses. No videos
// or external requests are needed to read the books after installation.
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')
const input = ['catalog', 'episodes', 'storyboards', 'engagement', 'books']
const script = input.map(name => fs.readFileSync(path.join(__dirname, '../theater', name + '.js'), 'utf8')).join('\n')
const { films, books } = vm.runInNewContext(script + '\n;({films:theaterFilms,books:theaterBooks})')
const data = Object.entries(books).map(([id, chapters]) => {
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
  const sorted = ['exam','engagement'].map(id => data.find(book => book.id === id))
  for (const book of sorted) {
    fs.mkdirSync(path.join(root, book.id), {recursive: true})
    const sheets = new Set(book.pages.flatMap(page => page.panels.map(panel => panel.file)))
    for (const file of sheets) {
      fs.copyFileSync(path.join(__dirname, '../theater', file), path.join(root, file))
    }
  }
  fs.writeFileSync(path.join(root, 'library.json'), JSON.stringify(sorted))
}

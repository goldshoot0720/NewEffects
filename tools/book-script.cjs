// Derive narration directly from the same editions shown in the browser.
const fs = require('node:fs')
const vm = require('node:vm')
const {createHash} = require('node:crypto')
const files = [...fs.readFileSync('theater.html', 'utf8').matchAll(/src="(theater\/[\w-]+\.js)(?:\?[^"]*)?"/g)].map(m => m[1])
const program = files.slice(0,files.indexOf('theater/player.js'))
  .filter(f => f !== 'theater/book-audio.js').map(f => fs.readFileSync(f, 'utf8')).join('\n')
const {films, bookPages} = vm.runInNewContext(program+'\n;({films:theaterFilms, bookPages:theaterBookPages})')
const entries = []
for (const lang of ['zh-TW','en','ja','yue']) {
  for (const format of ['novel','comic']) {
    const titles = ['exam', 'engagement', 'yearbook-talk']
    for (const id of titles) {
      const edition = lang === 'zh-TW' ? {language: lang} : films[id].withLanguage(lang)
      const pages=bookPages(id,edition).map(page=>{
        // Only the prefix before › is a speaker label. Keep names within the dialogue.
        const lines = format==='novel' ? page.prose.split('\n')
          : page.panels.map(p=>p.slice(p.indexOf('›')+1))
        return [page.title,...lines,page.ending].filter(Boolean).map(line=>{
          if(/[。！？!?.…」”』]$/u.test(line)) return line
          return line+(lang==='en'?'.':'。')
        }).join('\n')
      })
      const hash = createHash('sha256').update(pages.join('\n\n')).digest('hex')
      entries.push({format,id,lang,pages,hash})
    }
  }
}
if (require.main === module) console.log(JSON.stringify(entries))
module.exports=entries

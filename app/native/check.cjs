// Verify the actual offline files consumed by both platform builds.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const root = path.join(__dirname, 'Library')
const books = JSON.parse(fs.readFileSync(path.join(root, 'library.json'), 'utf8'))
assert.deepEqual(books.map(book => book.id), ['exam', 'engagement'])
const expected = {exam: [16,64], engagement: [18,91]}
for (const book of books) {
  assert.equal(book.pages.length, expected[book.id][0])
  let count = 0
  for (const page of book.pages) {
    assert.ok(page.title && page.prose && page.panels.length)
    for (const {file,x,y,w,h,words} of page.panels) {
      assert.ok(words && file.startsWith(book.id + '/') && !file.includes('..'))
      assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x+w <= 1 && y+h <= 1)
      assert.equal(fs.readFileSync(path.join(root, file)).toString('ascii',8,12), 'WEBP')
      count++
    }
  }
  assert.equal(count, expected[book.id][1])
  console.log(book.id, book.pages.length, 'chapters,', count, 'panels')
}

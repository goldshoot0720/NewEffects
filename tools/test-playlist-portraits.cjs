// The image and the cast index ship together. A zero-byte WebP leaves only the tint.
const fs = require('node:fs')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const path = require('node:path')
const root = path.resolve(__dirname, '..')
const cast = require('../assets/ref/cast/cast.json')
const pv = fs.readFileSync(path.join(root, 'pv.js'), 'utf8')
const start = pv.indexOf('const SONGS = [')
const songs = vm.runInNewContext(pv.slice(start, pv.indexOf('\n];', start) + 3) + ';SONGS')
const bytes = fs.readFileSync(path.join(root, 'assets/ref/cast/portraits.webp'))
assert.equal(bytes.toString('ascii', 8, 16), 'WEBPVP8X')
assert.equal(bytes.readUInt32LE(4) + 8, bytes.length)
const width = bytes.readUIntLE(24, 3) + 1
const height = bytes.readUIntLE(27, 3) + 1
const tile = width / 16
assert.ok(Number.isInteger(tile) && height % tile === 0)
for (const s of songs) {
  const [sheet, idx] = s.cast[s.lead || 0]
  const k = cast[sheet]?.[idx]?.portrait
  assert.ok(Number.isInteger(k) && k >= 0 && k < height / tile * 16, s.title)
}
console.log(songs.length, 'playlist portraits in', width, '×', height)

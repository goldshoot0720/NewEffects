// One list per chapter. Numbers refer to art-01.webp, art-02.webp, etc.
// Return to a detail or a reaction at a lyric boundary, never mid-line.
const edits = {
  wedding: [
    [1,12,1,5], [2,1,2], [13,3], [14,4], [5,13,3,4,5],
    [6], [7,6,7], [15,8], [9,4,8,9], [10,11,5,9],
  ],
  evolution: [
    [1,4,1], [2], [3], [4], [5,4,5], [6], [7], [8,6,8], [9,5,9],
  ],
  bubu: [
    [1,13,1], [2,14], [3,2,3], [4,14,4], [5,17,5], [6,15], [7,17,7],
    [16,5,7,8], [9,14,9], [10,9,10], [11,14,11,12],
  ],
  plumbing: [
    [1], [2,1,2], [3,2,3], [4], [5,4,5], [6,3,6], [7], [8], [9,7,8,2,9], [10,1,10],
  ],
  century: [
    [1,2,1], [2], [3,2,3], [4], [5], [6,5,6], [7], [8], [9,1,9],
  ],
  yearbook: [
    [1,2,1], [2,1,2], [3,2,3,2,3], [4], [5,4,5], [6,5,6], [7,6,7], [8,5,8],
    [9,6,3,9], [10,11,2,10,11], [12,3,12], [13,14], [15,14,15],
    [16,12,16], [17,1,18],
  ],
  prince: [
    [1,7,1], [2], [3], [4], [5,4,5], [6,2,6,3,6], [7,1,7], [8], [9,7,9],
    [10,9,10], [11,7,11], [12,13,9,12], [14], [15,16,7,16], [17,18],
  ],
  legend: [
    [1,12,1], [2,1,2], [3], [4], [5], [6], [7,4,7], [8], [9], [10], [11,12,1,11,12],
  ],
}

// Horizontal focal points in percent, in file order. Keep the full ensemble
// in the frame on group shots, especially the two weddings and the curtain calls.
const focus = {
  wedding:   [50, 52, 44, 55, 50, 37, 55, 55, 50, 50, 50, 52, 47, 55, 46],
  evolution: [49, 45, 40, 45, 50, 49, 50, 39, 50],
  bubu:      [48, 42, 51, 50, 60, 46, 50, 50, 54, 38, 59, 52, 44, 50, 49, 50, 58],
  plumbing:  [42, 44, 49, 40, 43, 44, 50, 38, 50, 59],
  century:   [50, 56, 50, 45, 59, 51, 50, 42, 38],
  yearbook:  [49, 39, 46, 44, 44, 55, 36, 48, 50, 51, 51, 54, 55, 64, 30, 34, 52, 34],
  prince:    [48, 45, 43, 50, 49, 50, 45, 49, 50, 43, 46, 50, 44, 50, 55, 41, 53, 50],
  legend:    [47, 45, 43, 50, 50, 44, 45, 44, 50, 45, 50, 55],
}

// A crop stays square in normalized coordinates, preserving each painting's aspect ratio.
// A shot is [zero-based painting, focus x/y, initial and final visible fractions].
module.exports = function storyboard(id, panels, chapters, fps) {
  const plan = edits[id]
  if (plan.length !== chapters.length) throw Error('Missing art direction for ' + id)
  const starts = chapters.map(([time]) => panels.indexOf(Math.round(time * fps)))
  starts.push(panels.length)
  if (starts[0] !== 0) throw Error('Missing first shot for ' + id)
  const camera = plan.flatMap((sequence, i) => {
    const count = starts[i + 1] - starts[i]
    if (count < sequence.length) throw Error('Too few cuts in ' + id + ' / ' + chapters[i][1])
    return Array.from({ length: count }, (_, j) => {
      const cell = sequence[Math.floor((j * sequence.length) / count)]
      const x = focus[id][cell - 1] / 100
      if (!(x >= 0 && x <= 1)) throw Error('Invalid focal point for ' + id + ' / ' + cell)
      const close = j % 2 && j < count - 1
      const [wide, tight] = close ? (x === 0.5 ? [0.96, 0.9] : [0.91, 0.84]) : [1, 0.94]
      const pull = (starts[i] + j) % 3 === 2 || j === count - 1
      return [cell - 1, x, 0.24, pull ? tight : wide, pull ? wide : tight]
    })
  })
  const sheets = Array.from({ length: Math.max(...plan.flat()) }, (_, i) => 'art-' + String(i + 1).padStart(2, '0'))
  return { poster: [sheets[0], 0], sheets, camera }
}

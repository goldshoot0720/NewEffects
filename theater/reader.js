// Each page is tied to its first shot, so switching formats keeps the same scene.
function createTheaterReader(root, pathFor, seekTo) {
  const get = id => document.getElementById(id)
  const body = get('bookPage'), picker = get('pagePicker'), toc = get('bookIndex')
  let pages, art, key, format, current
  function element(tag, cls, content) {
    const el = document.createElement(tag)
    el.className = cls
    if (content) el.textContent = content
    return el
  }
  function picture(index) {
    const [sheet, , , , , x, y, w, h] = art.camera[index]
    const frame = element('div', 'illustration')
    const img = element('img', '')
    img.alt = ''
    img.style.setProperty('--panel-y', (y + h / 2) * 100 + '%')
    img.src = pathFor(key, art.names[sheet] + '.webp')
    img.draggable = false
    Object.assign(img.style, {
      width: 100 / w + '%', height: 100 / h + '%',
      left: -100 * x / w + '%', top: -100 * y / h + '%',
    })
    frame.append(img)
    return frame
  }
  function panel(index, caption) {
    const box = element('figure', 'comicFrame')
    const [first, speech] = caption.split('›')
    const words = element('figcaption', speech ? 'bubble' : 'narration')
    if (speech) words.append(element('strong', '', first))
    words.append(document.createTextNode(speech || first))
    box.append(picture(index), words)
    return box
  }
  function chapterLabel(novel) {
    const n = current + 1
    const part = current < 13 ? 'Ⅰ' : 'Ⅱ'
    if (body.lang === 'en') {
      const phase = key === 'exam' ? 'Cross-country rally' : current < 8 ? 'Main story' : 'Parallel timeline ' + part
      return phase + ' / ' + (novel ? 'Chapter ' : 'Page ') + n
    }
    if (body.lang === 'ja') {
      const phase = key === 'exam' ? 'クロスカントリーラリー' : current < 8 ? '本編' : '並行世界 ' + part
      return phase + '　／　' + (novel ? '第' + n + '章' : n + 'ページ')
    }
    const phase = key === 'exam' ? '越野拉力賽' : current < 8 ? '本篇' : '平行時空 ' + part
    return phase + '　／　第 ' + n + (novel ? ' 章' : ' 頁')
  }
  function show(n, manual = true) {
    current = Math.min(pages.length - 1, Math.max(0, n))
    const page = pages[current], novel = format === 'novel'
    const count = pages.length
    const url = new URL(location.href)
    url.searchParams.delete('t')
    url.searchParams.set('version', format)
    url.searchParams.set('page', current + 1)
    history.replaceState(history.state, '', url)
    get('pageName').textContent = toc.children[current].textContent
    Array.from(toc.children).forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'page')
      else link.removeAttribute('aria-current')
    })
    const title = element('h2', 'readTitle', page.title)
    title.id = 'readTitle'
    body.replaceChildren(element('p', 'readKicker', chapterLabel(novel)), title)
    if (novel) {
      const prose = element('div', 'prose')
      prose.append(picture(page.start))
      for (const paragraph of page.prose.split('\n')) prose.append(element('p', '', paragraph))
      body.append(prose)
    } else {
      const grid = element('div', 'comicGrid')
      page.panels.forEach((caption, i) => grid.append(panel(page.start + i, caption)))
      body.append(grid)
    }
    if (page.ending) body.append(element('p', 'readEnding', page.ending))
    get('pageStatus').textContent = (current + 1) + ' / ' + count
    get('previousPage').disabled = current === 0
    get('nextPage').textContent = current === count - 1 ? '回到開頭' : novel ? '下一章 →' : '下一頁 →'
    get('previousPage').textContent = novel ? '← 上一章' : '← 上一頁'
    if (manual) {
      setIndexOpen(false)
      seekTo(page.time)
      body.focus({ preventScroll: true })
      root.scrollIntoView({ block: 'start' })
    }
  }
  const pageAt = time => Math.max(0, pages.findLastIndex(p => p.time <= time + .0001))
  function turn(by) {
    if (current + by >= 0 && current + by < pages.length) show(current + by)
  }
  // Only deliberate horizontal swipes turn pages. Keep scrolling, selection and pinch zoom native.
  let touch
  body.addEventListener('touchstart', e => {
    const first = e.touches[0]
    touch = e.touches.length === 1 && first.clientX > 26 && first.clientX < innerWidth - 26
      ? { x: first.clientX, y: first.clientY, time: e.timeStamp } : null
  }, { passive: true })
  body.addEventListener('touchcancel', () => { touch = null })
  body.addEventListener('touchend', e => {
    const start = touch
    touch = null
    if (!start || e.touches.length || e.timeStamp - start.time > 750 || !window.getSelection()?.isCollapsed) return
    const dx = e.changedTouches[0].clientX - start.x, dy = e.changedTouches[0].clientY - start.y
    if (Math.abs(dx) > Math.max(60, Math.abs(dy) * 2)) turn(dx < 0 ? 1 : -1)
  }, { passive: true })
  get('previousPage').onclick = () => turn(-1)
  get('nextPage').onclick = () => show((current + 1) % pages.length)
  function setIndexOpen(open) {
    toc.hidden = !open
    picker.setAttribute('aria-expanded', String(open))
    if (open) {
      const selected = toc.children[current]
      toc.scrollTop = selected.offsetTop - (toc.clientHeight - selected.offsetHeight) / 2
    }
  }
  picker.onclick = () => setIndexOpen(toc.hidden)
  get('contents').onkeydown = e => {
    if (e.key === 'Escape' && !toc.hidden) {
      setIndexOpen(false)
      picker.focus()
    } else if (e.key === 'ArrowDown' && e.target === picker) {
      e.preventDefault()
      setIndexOpen(true)
      toc.children[current].focus()
    }
  }
  const size = get('bookScale')
  size.onchange = () => root.style.setProperty('--reading-size', size.value + 'px')
  return {
    turn,
    follow(time) {
      const next = pageAt(time)
      if (next === current) return
      const { top, bottom } = root.getBoundingClientRect()
      // Let a listener keep keyboard focus on the transport when the page changes.
      show(next, false)
      if (top < 0 && bottom > 0) root.scrollIntoView({ block: 'start' })
    },
    open(id, film, mode, time, requestedPage) {
      key = id
      format = mode
      const book = theaterBookPages(id, film)
      art = film.art
      body.lang = get('pageName').lang = toc.lang = film.language
      root.dataset.book = key
      root.dataset.format = format
      const novel = mode === 'novel'
      get('sizeLabel').hidden = !novel
      get('indexTitle').textContent = novel ? '小說目錄' : '漫畫目錄'
      let start = 0
      pages = book.map(page => {
        const entry = { ...page, start, time: art.frames[start] / film.fps }
        start += page.panels.length
        return entry
      })
      const label = (page, i) => String(i + 1).padStart(2, '0') + '　' + page.title
      setIndexOpen(false)
      toc.replaceChildren(...pages.map((page, i) => {
        const button = element('button', '', label(page, i))
        button.type = 'button'
        button.onclick = () => show(i)
        return button
      }))
      const index = pageAt(time)
      const specified = Number.isInteger(requestedPage) && requestedPage > 0
      show(specified ? requestedPage - 1 : index, false)
      return specified ? pages[current].time : time
    },
  }
}

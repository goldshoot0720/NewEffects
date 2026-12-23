// Shot times map each page back to its corresponding film scene.
function createTheaterReader(root, pathFor, changePage, playFrom, clock) {
  const get = id => document.getElementById(id)
  const body = get('bookPage'), picker = get('pagePicker'), toc = get('bookIndex')
  let pages, art, key, format, current
  let sentences = [], activeSentence
  const topNav = element('div', 'bookNav')
  const previous = [element('button', 'previous'), get('previousPage')]
  const next = [element('button', 'next'), get('nextPage')]
  topNav.append(previous[0], next[0])
  const voice = get('readerVoice')
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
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
    if (key === 'yearbook-talk') {
      if (body.lang === 'en') return 'Feng Theater / ' + (novel ? 'Chapter ' : 'Page ') + n
      if (body.lang === 'ja') return '鋒兄劇場　／　' + (novel ? '第' + n + '章' : n + 'ページ')
      return '鋒兄劇場　／　第 ' + n + (novel ? ' 章' : ' 頁')
    }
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
  function linkAudio(el, time, label) {
    el.classList.add('readJump')
    el.setAttribute('role', 'button')
    el.title = '從 ' + clock(time) + ' 開始朗讀'
    if (label) el.setAttribute('aria-label', label + '，' + el.title)
    el.onclick = () => {
      if (get('seek').disabled || !window.getSelection()?.isCollapsed) return
      setIndexOpen(false)
      playFrom(time)
    }
    el.onkeydown = event => {
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault()
      event.stopPropagation()
      el.click()
    }
  }
  function bindNarration(cues) {
    sentences = []
    activeSentence = null
    const blocks = body.querySelectorAll('.readTitle, .prose p, figcaption, .readEnding')
    if (!cues || cues.length !== blocks.length) return
    blocks.forEach((block, i) => {
      // Preserve the visible speaker label. Only the final text node is spoken.
      const original = block.lastChild
      const panel = block.closest('.comicFrame')
      if (panel) linkAudio(panel.querySelector('.illustration'), cues[i][0][1], '第 ' + i + ' 格')
      const parts = cues[i].map(([start, time], j) => {
        const end = cues[i][j + 1]?.[0]
        const span = element('span', 'readSentence', original.textContent.slice(start, end))
        linkAudio(span, time)
        sentences.push({ time, span, panel })
        return span
      })
      original.replaceWith(...parts)
    })
    const cover = body.querySelector('.prose .illustration')
    if (cover) linkAudio(cover, cues[1][0][1], '正文第一句')
  }
  function follow(time, seeking = false) {
    if (!sentences.length) return
    const current = sentences.findLast(s => s.time <= time + .001) || sentences[0]
    if (current === activeSentence && !seeking) return
    activeSentence?.span.removeAttribute('aria-current')
    activeSentence = current
    current.span.setAttribute('aria-current', 'true')
    if (!toc.hidden || !window.getSelection()?.isCollapsed) return
    const top = voice.offsetHeight + 16
    const bottom = innerHeight - 24
    const rect = (current.panel || current.span).getBoundingClientRect()
    if (rect.top >= top && rect.bottom <= bottom) return
    // Leave some of the following paragraph visible. For tall panels give
    // priority to the caption, keeping it clear of the sticky controls.
    const room = bottom - top - rect.height
    const y = top + (room < 0 ? (format === 'comic' ? room : 0) : room * .32)
    window.scrollBy({ top: rect.top - y, behavior: seeking || reducedMotion.matches ? 'instant' : 'smooth' })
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
    const head = element('div', 'readHead')
    head.append(element('p', 'readKicker', chapterLabel(novel)), topNav)
    body.replaceChildren(head, title)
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
    bindNarration(page.cues)
    get('pageStatus').textContent = (current + 1) + ' / ' + count
    for (const button of previous) {
      button.disabled = current === 0
      button.textContent = novel ? '← 上一章' : '← 上一頁'
    }
    for (const button of next) {
      button.textContent = current === count - 1 ? '回到開頭' : novel ? '下一章 →' : '下一頁 →'
    }
    if (manual) {
      setIndexOpen(false)
      changePage()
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
  for (const button of previous) button.onclick = () => turn(-1)
  for (const button of next) button.onclick = () => show((current + 1) % pages.length)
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
    turn, follow,
    enableJumps(ready) {
      for (const el of body.querySelectorAll('.readJump')) {
        el.tabIndex = ready ? 0 : -1
        el.setAttribute('aria-disabled', String(!ready))
      }
    },
    get page() { return current + 1 },
    get filmTime() { return pages[current].time },
    advance() {
      if (current + 1 >= pages.length) return
      const { top, bottom } = root.getBoundingClientRect()
      show(current + 1, false)
      if (top < 0 && bottom > 0) root.scrollIntoView({ block: 'start' })
      changePage(true)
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
      pages = book.map((page, i) => {
        const entry = { ...page, start, time: art.frames[start] / film.fps, cues: film.recording?.pages[i]?.cues }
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
    },
  }
}

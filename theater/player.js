;(() => {
  'use strict'
  const $ = (id) => document.getElementById(id)
  const screen = $('screen'),
    frame = $('frame'),
    audio = $('audio'),
    seek = $('seek'),
    chapters = $('chapters'),
    lines = $('lines'),
    status = $('status')
  const pathFor = (id, asset) => window.theaterMedia?.[id + '/' + asset] || 'theater/' + id + '/' + asset
  const clock = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
  const textOf = (film, row) => (film.fps === 24 ? row.slice(2).join('|') : row[2]).replaceAll('|', '　')
  let key,
    film,
    scene,
    images,
    render,
    illustrated = true,
    captions = true,
    lastLine = -1,
    request = 0,
    lastFrame = -1,
    loading
  PlayerVolume.bind(audio)

  function paint(force = false) {
    const t = audio.currentTime || 0,
      f = Math.floor(t * film.fps + 0.00001)
    if (!force && lastFrame === f) return
    lastFrame = f
    render(t === 0 && audio.paused && film.preview ? film.preview : t, captions)
    seek.value = t
    seek.setAttribute('aria-valuetext', clock(t))
    $('clock').textContent = clock(t) + ' / ' + clock(film.seconds)
    if (document.activeElement !== chapters)
      chapters.selectedIndex = Math.max(
        0,
        film.chapters.findLastIndex(([a]) => a <= t),
      )
    const index = film.cues.findIndex(([a, b]) => f >= a && f < b)
    if (index === lastLine) return
    lines.children[lastLine]?.firstChild.removeAttribute('aria-current')
    lastLine = index
    if (index < 0) return
    const el = lines.children[index].firstChild
    el.setAttribute('aria-current', 'true')
    if (!lines.contains(document.activeElement) && !lines.matches(':hover')) {
      lines.scrollTop = el.offsetTop - (lines.clientHeight - el.offsetHeight) / 2
    }
  }
  function tick() {
    cancelAnimationFrame(request)
    paint()
    if (!audio.paused) request = requestAnimationFrame(tick)
  }
  function jump(t) {
    if (seek.disabled) return
    audio.currentTime = Math.max(0, Math.min(t, film.seconds))
    paint(true)
  }
  function toggle() {
    if ($('play').disabled) return
    if (!audio.paused) {
      audio.pause()
      return
    }
    if (audio.ended) jump(0)
    audio.play().catch((err) => {
      if (err.name !== 'AbortError') status.textContent = '音訊暫時無法播放，請再試一次。'
    })
  }
  function reflectPlayback() {
    const stop = audio.paused
    $('playIcon').setAttribute('d', stop ? 'M5 2L22 12 5 22Z' : 'M5 3H10V21H5Z M14 3H19V21H14Z')
    $('play').setAttribute('aria-label', stop ? (audio.ended ? '重播' : '播放') : '暫停')
    tick()
  }

  // Every renderer samples the same audio clock, including while switching versions.
  function setVersion(art) {
    illustrated = art
    $('art').setAttribute('aria-pressed', String(art))
    $('code').setAttribute('aria-pressed', String(!art))
    status.textContent = ''
    const draw = () => {
      const sheets = illustrated ? images : null
      render = film.shots ? createConcertScene(frame, film, sheets) : scene(frame, film.scene, film.cues, sheets)
      paint(true)
    }
    if (!art || images) {
      draw()
      return
    }
    if (!render) draw()
    status.textContent = '載入插畫中…'
    if (loading) return
    const page = film,
      entry = key
    const current = Promise.all(
      page.sheets.map(async (name) => {
        const image = new Image()
        image.src = pathFor(entry, name + '.webp')
        await image.decode()
        return image
      }),
    )
    loading = current
    current
      .then((sheets) => {
        if (current !== loading) return
        loading = null
        images = page.fps === 24 ? Object.fromEntries(page.sheets.map((name, i) => [name, sheets[i]])) : sheets
        if (illustrated) {
          status.textContent = ''
          draw()
        }
      })
      .catch(() => {
        if (current !== loading) return
        loading = null
        if (illustrated) {
          setVersion(false)
          status.textContent = '插畫未載入，請點「圖片影片」重試。'
        }
      })
  }

  function showProgram() {
    const story = key === 'exam'
    const section = story ? '鋒兄劇場' : '鋒兄音樂劇場'
    document.title = film.title + ' | ' + section
    $('title').textContent = film.title
    $('byline').textContent = film.subtitle
    $('program').textContent = section
    $('cueHeading').textContent = story ? '逐句台詞' : '逐句歌詞'
    $('cc').title = film.bilingual ? '顯示或關閉日文與繁體中文字幕' : '顯示或關閉繁體中文字幕'
    $(story ? 'storyLink' : 'musicLink').setAttribute('aria-current', 'page')
    $(story ? 'musicLink' : 'storyLink').removeAttribute('aria-current')
    const rows = []
    for (const [id, item] of Object.entries(theaterFilms)) {
      if ((id === 'exam') !== story) continue
      const a = document.createElement('a'),
        picture = document.createElement('span'),
        img = new Image()
      a.href = '#' + id
      if (key === id) a.setAttribute('aria-current', 'true')
      picture.className = 'thumb'
      img.src = pathFor(id, item.poster[0] + '.webp')
      img.alt = ''
      img.dataset.panel = item.poster[1]
      picture.append(img)
      const body = document.createElement('span'),
        title = document.createElement('strong'),
        time = document.createElement('time')
      title.textContent = item.title
      time.textContent = clock(item.seconds)
      body.append(title, time)
      a.append(picture, body)
      rows.push(a)
    }
    $('playlist').replaceChildren(...rows)
    chapters.replaceChildren(...film.chapters.map(([t, s]) => new Option(clock(t) + '　' + s, t)))
    lines.replaceChildren(
      ...film.cues.map((cue) => {
        const li = document.createElement('li'),
          button = document.createElement('button'),
          time = document.createElement('time')
        const sec = cue[0] / film.fps
        time.textContent = clock(sec)
        button.append(time)
        if (film.bilingual) {
          const pair = document.createElement('span'),
            lyric = document.createElement('span'),
            translation = document.createElement('small')
          lyric.lang = 'ja'
          lyric.textContent = cue[2]
          translation.textContent = cue[3]
          pair.append(lyric, translation)
          button.append(pair)
        } else button.append(textOf(film, cue))
        button.onclick = () => jump(sec + 0.003)
        li.append(button)
        return li
      }),
    )
    lines.scrollTop = 0
  }
  // A local static server may not support byte ranges. A complete audio blob keeps seeking available.
  let fetchAudio, blobUrl
  function enableTransport(ready) {
    for (const el of [$('play'), $('forward'), $('rewind'), chapters, seek, ...lines.querySelectorAll('button')]) {
      el.disabled = !ready
    }
  }
  async function loadAudio(id) {
    fetchAudio?.abort()
    fetchAudio = new AbortController()
    const { signal } = fetchAudio
    enableTransport(false)
    audio.removeAttribute('src')
    audio.load()
    if (blobUrl) URL.revokeObjectURL(blobUrl)
    blobUrl = null
    const src = pathFor(id, 'sound.m4a')
    if (src.startsWith('data:') || location.protocol === 'file:') {
      audio.src = src
      return
    }
    try {
      const response = await fetch(src, { signal })
      if (!response.ok) throw new Error(response.status)
      const data = await response.blob()
      if (signal.aborted) return
      blobUrl = URL.createObjectURL(data)
      audio.src = blobUrl
    } catch (error) {
      if (!signal.aborted) audio.src = src
    }
  }
  function select() {
    const hash = location.hash.slice(1)
    const id = Object.hasOwn(theaterFilms, hash) ? hash : 'duet'
    if (key === id) return
    audio.pause()
    cancelAnimationFrame(request)
    lastLine = lastFrame = -1
    key = id
    film = theaterFilms[key]
    frame.width = film.width ?? 1920
    scene = film.fps === 24 ? createStoryScene : createMusicScene
    images = loading = render = null
    frame.setAttribute('aria-label', film.description)
    seek.max = film.seconds
    showProgram()
    loadAudio(key)
    setVersion(illustrated)
    reflectPlayback()
  }

  $('play').onclick = frame.onclick = toggle
  $('code').onclick = () => setVersion(false)
  $('art').onclick = () => setVersion(true)
  $('cc').onclick = () => {
    captions = !captions
    $('cc').setAttribute('aria-pressed', String(captions))
    paint(true)
  }
  $('rewind').onclick = () => jump(audio.currentTime - 5)
  $('forward').onclick = () => jump(audio.currentTime + 5)
  chapters.onchange = () => jump(Number(chapters.value))
  seek.oninput = () => jump(Number(seek.value))
  audio.onplay = audio.onpause = audio.onended = reflectPlayback
  audio.onseeked = () => paint(true)
  audio.onloadedmetadata = () => {
    enableTransport(true)
    paint(true)
  }
  audio.onerror = () => {
    status.textContent = '音訊載入失敗，請檢查連線或重新載入。'
  }
  $('full').hidden = !document.fullscreenEnabled
  $('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : screen.requestFullscreen())
  document.onfullscreenchange = () => {
    const label = document.fullscreenElement ? '離開全螢幕' : '全螢幕'
    $('full').setAttribute('aria-label', label)
    $('full').title = label
  }
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.target.closest('input,select,button,a,[contenteditable]')) return
    if (e.code === 'Space') {
      e.preventDefault()
      toggle()
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      jump(audio.currentTime + (e.key === 'ArrowRight' ? 5 : -5))
    }
  })
  window.addEventListener('hashchange', select)
  select()
})()

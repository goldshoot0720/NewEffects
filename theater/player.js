;(() => {
  'use strict'
  const $ = (id) => document.getElementById(id)
  const screen = $('screen'),
    frame = $('frame'),
    audio = $('audio'),
    video = $('metalVideo'),
    seek = $('seek'),
    chapters = $('chapters'),
    lines = $('lines'),
    status = $('status')
  const pathFor = (id, asset) => window.theaterMedia?.[id + '/' + asset] || 'theater/' + id + '/' + asset
  const release = 'https://github.com/goldshoot0720/NewEffects/releases/download/'
  const collection = release + 'pv-feng-theater-2026-12-14-v2/'
  const codeCollection = release + 'pv-feng-theater-code-2026-12-14/'
  const editionUrl = (id, type) => {
    const tag = theaterFilms[id].release
    const base = tag ? release + tag + '/' : type === 'code' ? codeCollection : collection
    return base + 'feng-' + id + '-' + type + '.mp4'
  }
  const movie = (id) => editionUrl(id, 'metal')
  const downloads = {
    code: ['程式碼', (id) => editionUrl(id, 'code')],
    art: ['圖片', (id) => editionUrl(id, 'illustrated')],
    metal: ['Metal', movie],
  }
  const poster = (id) => 'theater/metal/' + id + '.webp'
  const requested = new URLSearchParams(location.search).get('version')
  const clock = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
  const textOf = (film, row) => (film.fps === 24 ? row.slice(2).join('|') : row[2]).replaceAll('|', '　')
  let key,
    film,
    scene,
    images,
    render,
    version = ['metal', 'code'].includes(requested) ? requested : 'art',
    media = audio,
    pending = null,
    captions = true,
    lastChapter = -1,
    lastLine = -1,
    request = 0,
    lastFrame = -1
  PlayerVolume.bind(audio)
  function syncVolume() {
    video.volume = audio.volume
    video.muted = audio.muted
  }
  audio.addEventListener('volumechange', syncVolume)
  syncVolume()

  function paint(force = false) {
    const t = pending?.time ?? media.currentTime ?? 0,
      f = Math.floor(t * film.fps + 0.0001)
    if (!force && lastFrame === f) return
    lastFrame = f
    if (media === audio && render) render(t === 0 && media.paused && film.preview ? film.preview : t, captions)
    if (version === 'code' && render) drawTheaterDetails(frame, film, t)
    seek.value = t
    seek.setAttribute('aria-valuetext', clock(t))
    $('clock').textContent = clock(t) + ' / ' + clock(film.seconds)
    const current = Math.max(
      0,
      film.chapters.findLastIndex(([a]) => a <= t + 0.000001),
    )
    if (document.activeElement !== chapters) chapters.selectedIndex = current
    if (current !== lastChapter && film.panels) {
      lastChapter = current
      $('sceneNumber').textContent = '劇情 ' + String(current + 1).padStart(2, '0') + ' / ' + film.chapters.length
      $('sceneTitle').textContent = film.chapters[current][1]
      $('sceneStory').textContent = film.chapters[current][2]
    }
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
    if (!media.paused) request = requestAnimationFrame(tick)
  }
  function jump(t) {
    if (seek.disabled) return
    media.currentTime = Math.max(0, Math.min(t, film.seconds))
    paint(true)
  }
  function toggle() {
    if ($('play').disabled) return
    if (!media.paused) {
      media.pause()
      return
    }
    if (media.ended) jump(0)
    startPlayback()
  }
  function startPlayback() {
    const source = media
    source.play().catch((err) => {
      if (source !== media || err.name === 'AbortError' || source.error) return
      status.textContent = '請按播放鍵繼續。'
    })
  }
  function reflectPlayback() {
    const stop = media.paused
    $('playIcon').setAttribute('d', stop ? 'M5 2L22 12 5 22Z' : 'M5 3H10V21H5Z M14 3H19V21H14Z')
    $('play').setAttribute('aria-label', stop ? (media.ended ? '重播' : '播放') : '暫停')
    tick()
  }

  // Keep only the current and next sheet decoded, including during arbitrary seeks.
  function storyboard(id) {
    const cache = new Map()
    const {
      art: { names, frames, camera },
      fps,
      seconds,
      width,
    } = theaterFilms[id]
    let current = -1
    function read(index) {
      if (!names[index] || cache.has(index)) return
      const image = new Image()
      cache.set(index, image)
      image.src = pathFor(id, names[index] + '.webp')
      image
        .decode()
        .then(() => {
          if (current === index && images === selectSheet && version === 'art') paint(true)
        })
        .catch(() => {
          if (cache.get(index) !== image) return
          cache.delete(index)
          if (current === index && images === selectSheet && version === 'art') {
            if (film.illustratedOnly) {
              status.textContent = '分鏡未載入，請重新整理頁面。'
              return
            }
            images = null
            setVersion('code')
            status.textContent = '分鏡圖未載入，已切換至程式碼影片。'
          }
        })
    }
    function selectSheet(c, time) {
      const frame = Math.floor(time * fps + 0.0001)
      const i = frames.findLastIndex((start) => start <= frame)
      const [index, x, y, from, to, left, top, w, h] = camera[i]
      const next = camera[i + 1]?.[0]
      current = index
      for (const k of cache.keys()) if (k !== index && k !== next) cache.delete(k)
      read(index)
      read(next)
      const sheet = cache.get(index)
      if (!sheet?.naturalWidth || !sheet.complete) return null
      const elapsed = frame - frames[i]
      const u = Math.min(1, elapsed / ((frames[i + 1] ?? Math.ceil(seconds * fps)) - frames[i]))
      const scale = from + (to - from) * u * u * (3 - 2 * u)
      const sw = sheet.naturalWidth,
        sh = sheet.naturalHeight
      c.imageSmoothingQuality = 'high'
      c.drawImage(
        sheet,
        (left + w * (1 - scale) * x) * sw,
        (top + h * (1 - scale) * y) * sh,
        scale * w * sw,
        scale * h * sh,
        0,
        0,
        width === 1440 ? 960 : 1280,
        720,
      )
      return { i, dt: elapsed / fps }
    }
    return selectSheet
  }
  // Canvas scenes use the original audio clock. Metal has its own synchronized audio and picture.
  function setVersion(next, newFilm = false) {
    if (film.illustratedOnly) next = 'art'
    if (!newFilm && next === version) return
    const useVideo = next === 'metal'
    const target = useVideo ? video : audio
    version = next
    for (const id of ['code', 'art', 'metal']) $(id).setAttribute('aria-pressed', String(id === version))
    $('cc').hidden = useVideo
    $('fixedCC').hidden = !useVideo
    frame.hidden = useVideo
    video.hidden = !useVideo
    status.textContent = ''
    const [edition, getDownload] = downloads[version]
    const download = $('downloadMetal')
    download.href = getDownload(key)
    $('downloadLabel').textContent = edition + ' MP4'
    download.title = '下載含字幕的' + edition + '版 MP4'
    download.setAttribute('aria-label', '下載《' + film.title + '》' + edition + '版 MP4')
    updatePosters()
    if (!newFilm) {
      const url = new URL(location.href)
      if (next === 'art') url.searchParams.delete('version')
      else url.searchParams.set('version', next)
      history.replaceState(history.state, '', url)
    }

    if (newFilm || target !== media) {
      // A second click during metadata loading must not lose the original position.
      pending = newFilm
        ? { time: 0, playing: false }
        : pending || { time: media.currentTime, playing: !media.paused }
      media.pause()
      cancelAnimationFrame(request)
      media = target
      enableTransport(false)
      if (useVideo) {
        video.poster = poster(key)
        video.src = movie(key)
        status.textContent = '載入 Metal 版…'
      } else {
        video.removeAttribute('src')
        video.load()
        if (!audio.hasAttribute('src') && !fetchAudio) loadAudio(key)
        if (audio.readyState >= 1) ready()
      }
      reflectPlayback()
    }
    if (useVideo) return
    if (version === 'art' && !images) images = storyboard(key)
    const picture = version === 'art' ? images : null
    render = film.createScene
      ? film.createScene(frame, film, picture)
      : film.shots || film.panels
        ? createConcertScene(frame, film, picture)
        : scene(frame, film.scene, film.cues, picture)
    paint(true)
  }

  function updatePosters() {
    for (const link of $('playlist').children) {
      const id = link.hash.slice(1)
      const img = link.querySelector('img')
      const [sheet, panel] = theaterFilms[id].poster
      const useVideo = !theaterFilms[id].illustratedOnly &&
        (version === 'metal' || (version === 'code' && !!theaterFilms[id].panels))
      const src = useVideo ? poster(id) : pathFor(id, sheet + '.webp')
      if (img.getAttribute('src') === src) continue
      img.classList.toggle('metalPoster', useVideo || !!theaterFilms[id].track)
      img.classList.toggle('studioPoster', !useVideo && theaterFilms[id].grid === 3)
      if (useVideo) delete img.dataset.panel
      else img.dataset.panel = panel
      img.src = src
    }
  }
  function filterProgram() {
    const list = $('playlist')
    const filter = $('programFilter')
    const active = list.querySelector('[aria-current]')
    for (const link of list.children)
      link.hidden = !filter.hidden && filter.value === 'episodes' && !theaterFilms[link.hash.slice(1)].panels
    list.scrollTop =
      active && !active.hidden ? active.offsetTop - (list.clientHeight - active.offsetHeight) / 2 : 0
  }
  $('programFilter').onchange = () => {
    filterProgram()
    const url = new URL(location.href)
    if ($('programFilter').value === 'episodes') url.searchParams.set('list', 'episodes')
    else url.searchParams.delete('list')
    history.replaceState(history.state, '', url)
  }
  function showProgram() {
    $('plot').hidden = !film.panels
    $('versions').hidden = !!film.illustratedOnly
    $('sourcePV').hidden = !film.source && !film.track
    if (film.panels && (film.source || film.track)) {
      $('sourcePV').href = film.source || 'pv.html?track=' + film.track
      $('sourcePV').textContent = film.source ? '原曲影片 ↗' : '原曲 PV ' + film.track + ' ↗'
    }
    screen.style.setProperty('--ratio', frame.width + ' / 1080')
    video.setAttribute('aria-label', film.description + '（含內嵌字幕）')
    const story = !!film.story
    $('programFilter').hidden = story
    const list = new URLSearchParams(location.search).get('list')
    $('programFilter').value = !story && list === 'episodes' ? 'episodes' : 'all'
    const section = story ? '鋒兄劇場' : '鋒兄音樂劇場'
    document.title = film.title + ' | ' + section
    $('title').textContent = film.title
    $('byline').textContent = film.subtitle
    $('program').textContent = section
    const lyrics = $('songLyrics')
    lyrics.hidden = !film.lyrics
    lyrics.open = false
    $('lyricPairs').replaceChildren(...(film.lyrics || []).map(([, , ja, zh]) => {
      const pair = document.createElement('p')
      const original = document.createElement('span')
      original.lang = 'ja'
      original.textContent = ja
      pair.append(original, document.createElement('br'), zh)
      return pair
    }))
    $('cueHeading').textContent = story && !film.bilingual ? '逐句台詞' : '逐句歌詞'
    $('cc').title = film.bilingual ? '顯示或關閉日文與繁體中文字幕' : '顯示或關閉繁體中文字幕'
    $(story ? 'storyLink' : 'musicLink').setAttribute('aria-current', 'page')
    $(story ? 'musicLink' : 'storyLink').removeAttribute('aria-current')
    const rows = []
    for (const [id, item] of Object.entries(theaterFilms)) {
      if (!!item.story !== story) continue
      const a = document.createElement('a'),
        picture = document.createElement('span'),
        img = new Image()
      a.href = '#' + id
      if (key === id) a.setAttribute('aria-current', 'true')
      picture.className = 'thumb'
      img.alt = ''
      img.loading = 'lazy'
      picture.append(img)
      const body = document.createElement('span'),
        title = document.createElement('strong'),
        time = document.createElement('time')
      title.textContent = item.title
      time.textContent = clock(item.seconds)
      body.append(title, time)
      if (item.panels) {
        const kind = document.createElement('small')
        kind.textContent = '劇情'
        body.append(kind)
      }
      a.append(picture, body)
      rows.push(a)
    }
    $('playlist').replaceChildren(...rows)
    filterProgram()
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
  function clearAudio() {
    fetchAudio?.abort()
    fetchAudio = null
    audio.removeAttribute('src')
    audio.load()
    if (blobUrl) URL.revokeObjectURL(blobUrl)
    blobUrl = null
  }
  async function loadAudio(id) {
    fetchAudio = new AbortController()
    const { signal } = fetchAudio
    const src = theaterFilms[id].audio || pathFor(id, 'sound.m4a')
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
    media.pause()
    clearAudio()
    cancelAnimationFrame(request)
    lastLine = lastFrame = lastChapter = -1
    key = id
    film = theaterFilms[key]
    frame.width = film.width ?? 1920
    scene = film.fps === 24 ? createStoryScene : createMusicScene
    images = render = null
    frame.setAttribute('aria-label', film.description)
    seek.max = film.seconds
    showProgram()
    setVersion(version, true)
  }

  $('play').onclick = frame.onclick = video.onclick = toggle
  for (const id of ['code', 'art', 'metal']) $(id).onclick = () => setVersion(id)
  $('cc').onclick = () => {
    captions = !captions
    $('cc').setAttribute('aria-pressed', String(captions))
    paint(true)
  }
  $('rewind').onclick = () => jump(media.currentTime - 5)
  $('forward').onclick = () => jump(media.currentTime + 5)
  // MP3 seeking can round a fractional frame down by a few microseconds.
  chapters.onchange = () => {
    const start = Number(chapters.value)
    jump(start ? start + 0.003 : 0)
  }
  seek.oninput = () => jump(Number(seek.value))
  function ready() {
    if (media.readyState < 1) return
    const resume = pending
    pending = null
    enableTransport(true)
    if (media === video) status.textContent = ''
    if (resume && resume.time !== media.currentTime) media.currentTime = Math.min(resume.time, media.duration)
    paint(true)
    if (resume?.playing) startPlayback()
  }
  for (const source of [audio, video]) {
    source.onplay =
      source.onpause =
      source.onended =
        () => {
          if (media === source) reflectPlayback()
        }
    source.onseeked = () => {
      if (media === source) paint(true)
    }
    source.onloadedmetadata = () => {
      if (media === source) ready()
    }
  }
  audio.onerror = () => {
    if (media === audio) status.textContent = '音訊載入失敗，請檢查連線或重新載入。'
  }
  video.onwaiting = () => {
    if (media === video) status.textContent = '載入 Metal 版…'
  }
  video.onplaying = video.oncanplay = () => {
    if (media === video) status.textContent = ''
  }
  video.onerror = () => {
    if (media !== video || !video.error) return
    setVersion('code')
    status.textContent = 'Metal 版暫時無法播放，已切換至程式碼影片。可點選下方連結下載。'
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
      jump(media.currentTime + (e.key === 'ArrowRight' ? 5 : -5))
    }
  })
  const fromPV = new URL(location.href)
  const track = Number(fromPV.searchParams.get('track'))
  if (fromPV.searchParams.get('list') === 'episodes' && !track && !fromPV.hash) {
    fromPV.hash = 'wedding'
    history.replaceState(history.state, '', fromPV)
  }
  if (track && !fromPV.hash) {
    const match = Object.keys(theaterFilms).find((id) => theaterFilms[id].track === track)
    if (match) {
      fromPV.hash = match
      fromPV.searchParams.delete('track')
      history.replaceState(history.state, '', fromPV)
    }
  }
  window.addEventListener('hashchange', select)
  select()
})()

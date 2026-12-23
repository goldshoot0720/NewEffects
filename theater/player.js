;(() => {
  'use strict'
  const $ = (id) => document.getElementById(id)
  const screen = $('screen'),
    controls = screen.querySelector('.controls'),
    frame = $('frame'),
    audio = $('audio'),
    video = $('metalVideo'),
    language = $('language'),
    seek = $('seek'),
    chapters = $('chapters'),
    lines = $('lines'),
    status = $('status')
  function pathFor(id, asset) {
    const key = id + '/' + asset
    if (window.theaterMedia?.[key]) return window.theaterMedia[key]
    const revision = asset.endsWith('.webp') && (theaterFilms[id]?.illustratedRelease || theaterFilms[id]?.artRevision)
    const query = revision && location.protocol !== 'file:' ? '?v=' + encodeURIComponent(revision) : ''
    return 'theater/' + key + query
  }
  const readingMode = $('readingMode')
  const mobileCaption = $('mobileCaption')
  const landscape = matchMedia('(orientation: landscape) and (max-height: 520px)')
  const formats = ['code', 'art', 'metal', 'novel', 'comic']
  const isBook = mode => mode === 'novel' || mode === 'comic'
  const languageOptions = [...language.options]
  let movieLanguage
  const audioFailure = '音訊載入失敗，請檢查連線或重新載入。'
  const release = 'https://github.com/goldshoot0720/NewEffects/releases/download/'
  // The soundtrack keeps its filename across releases. Refresh it with the film.
  function audioUrl(id) {
    const src = film.audio || pathFor(id, 'sound.m4a')
    if (!(film.release || film.audioRevision) || !src.startsWith('theater/') || location.protocol === 'file:') return src
    return src + '?v=' + encodeURIComponent(film.audioRevision || film.illustratedRelease || film.release)
  }
  const collection = release + 'pv-feng-theater-2026-12-14-v2/'
  const codeCollection = release + 'pv-feng-theater-code-2026-12-14/'
  const editionUrl = (id, type) => {
    const tag = type === 'illustrated' ? film.illustratedRelease || film.release : film.release
    const base = tag ? release + tag + '/' : film.movieDirectory || (type === 'code' ? codeCollection : collection)
    const suffix = film.language && film.language !== 'zh-TW' ? '-' + film.language : ''
    const revision = film.movieDirectory && !tag && film.audioRevision ? '?v=' + encodeURIComponent(film.audioRevision) : ''
    return base + 'feng-' + id + '-' + type + suffix + '.mp4' + revision
  }
  const movie = (id) => editionUrl(id, 'metal')
  const downloads = {
    code: ['程式碼', (id) => editionUrl(id, 'code')],
    art: ['圖片', (id) => editionUrl(id, 'illustrated')],
    metal: ['Metal', movie],
  }
  const poster = (id) => 'theater/metal/' + id + '.webp' +
    (theaterFilms[id].stageCast && location.protocol !== 'file:' ? '?v=' + theaterFilms[id].release : '')
  // Save the stable film IDs, so reordering the playlist won't change a selection.
  const preference = 'lyricfx:theater:'
  function saved(name) {
    try { return localStorage.getItem(preference + name) } catch { return null }
  }
  function remember(name, value) {
    try { localStorage.setItem(preference + name, value) } catch {}
  }
  readingMode.value = saved('readingMode') === 'next' ? 'next' : 'single'
  readingMode.onchange = () => remember('readingMode', readingMode.value)
  function selectedFilm(url) {
    const hash = url.hash.slice(1)
    if (Object.hasOwn(theaterFilms, hash)) return hash
    const track = Number(url.searchParams.get('track'))
    if (!hash && track) {
      const match = Object.keys(theaterFilms).find(id => theaterFilms[id].track === track)
      if (match) return match
    }
    const story = hash === 'story' || (!hash && !url.searchParams.has('list') && saved('section') === 'story')
    const last = saved(story ? 'story' : 'music')
    const valid = last && Object.hasOwn(theaterFilms, last) && !!theaterFilms[last].story === story
    if (story) return valid ? last : 'exam'
    // Only an explicit filter can override a remembered title outside that list.
    if (url.searchParams.get('list') === 'episodes' && (!valid || !theaterFilms[last].panels)) return 'wedding'
    return valid ? last : 'duet'
  }
  const videoPreference = saved('video')
  const requested = new URLSearchParams(location.search).get('version') ?? (isBook(videoPreference) ? 'art' : videoPreference)
  const clock = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
  // Local productions have a timed script before they have a release URL.
  function localSubtitles(film) {
    const stamp = frame => new Date(Math.round(frame * 1000 / film.fps)).toISOString().slice(11, 23).replace('.', ',')
    const srt = film.cues.map(([start, end, line, , role], index) =>
      [index + 1, stamp(start) + ' --> ' + stamp(end), film.speakers[role] + '　' + line].join('\r\n')
    ).join('\r\n\r\n')
    return 'data:text/plain;charset=utf-8,' + encodeURIComponent('\uFEFF' + srt + '\r\n')
  }
  const reader = createTheaterReader($('reader'), pathFor, changePage, playFrom, clock)
  const textOf = (film, row, lineBreak = film.language === 'en' ? ' ' : '') => {
    const name = film.speakers && (row[3] || film.speakers[row[4]])
    const words = (film.fps === 24 ? row.slice(2).join('|') : row[2])
      .replaceAll('|', '　').replaceAll('\n', lineBreak)
    return name ? name + '　' + words : words
  }
  let key,
    film,
    scene,
    images,
    render,
    version = formats.includes(requested) ? requested : 'art',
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

  // Never expose a silent tail when a local preview is shorter than the edit.
  function playableSeconds() {
    if (isBook(version)) {
      const page = film.recording?.pages[reader.page - 1]
      return media.readyState >= 1 && Number.isFinite(media.duration) ? media.duration : page?.duration ?? 0
    }
    return media.readyState >= 1 && Number.isFinite(media.duration)
      ? Math.min(film.seconds, media.duration) : film.seconds
  }
  function paint(force = false) {
    const end = playableSeconds()
    const t = Math.min(end, pending?.time ?? media.currentTime ?? 0),
      f = Math.floor(t * film.fps + 0.0001)
    if (!force && lastFrame === f) return
    lastFrame = f
    seek.max = end
    seek.value = t
    seek.setAttribute('aria-valuetext', clock(t))
    $('clock').textContent = clock(t) + ' / ' + clock(end)
    if (isBook(version)) {
      if (!media.paused && !pending) reader.follow(t)
      return
    }
    const titleCard = film.titleEnd && (f < film.titleEnd || f >= film.credits.start)
    const separate = captions && !titleCard && (film.withLanguage || film.speakers) && !film.spokenOnly && media === audio && (screen.clientWidth < 665 || landscape.matches)
    mobileCaption.hidden = !separate
    if (media === audio && render) {
      if (version === 'art' && film.credits && f >= film.credits.start) {
        images.album(frame, f)
      } else {
        render(t === 0 && media.paused && film.preview ? film.preview : t, captions && !separate)
        if (version === 'code') drawTheaterDetails(frame, film, t)
        drawVoiceCredit(frame, film, t)
        if (version === 'art' && film.credits && f >= film.credits.start - film.fps) images.prepareAlbum()
      }
    }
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
    if (separate && (force || index !== lastLine)) {
      mobileCaption.lang = film.language
      const lineBreak = ['zh-TW', 'nan', 'hak'].includes(film.language) ? '\n' : undefined
      mobileCaption.textContent = index < 0 ? '' : textOf(film, film.cues[index], lineBreak).replaceAll('　', ' ')
    }
    if (index === lastLine) return
    lines.children[lastLine]?.firstChild.removeAttribute('aria-current')
    lastLine = index
    if (index < 0) return
    const el = lines.children[index].firstChild
    el.setAttribute('aria-current', 'true')
    if (!lines.contains(document.activeElement) && !lines.matches(':hover')) centerLine()
  }
  function centerLine() {
    if ($('linePanel').hidden || isBook(version)) return
    // Between cues, keep the last spoken line in view when reopening.
    const index = lastLine >= 0 ? lastLine : film.cues.findLastIndex(([start]) => start <= lastFrame)
    const el = lines.children[Math.max(0, index)]?.firstChild
    if (el) lines.scrollTop = el.offsetTop - (lines.clientHeight - el.offsetHeight) / 2
  }
  function showLines(open) {
    $('toggleLines').setAttribute('aria-expanded', String(open))
    $('linePanel').hidden = !open
    if (open) centerLine()
  }
  $('toggleLines').onclick = () => showLines($('linePanel').hidden)
  function tick() {
    cancelAnimationFrame(request)
    paint()
    if (!media.paused) request = requestAnimationFrame(tick)
  }
  function jump(t) {
    const time = Math.max(0, Math.min(t, playableSeconds()))
    // Browsing a book works even before the voice track has finished loading.
    if (pending && isBook(version)) pending.time = time
    else if (!seek.disabled) media.currentTime = time
    else return
    if (isBook(version)) reader.follow(time, true)
    paint(true)
  }
  function playFrom(time) {
    if (seek.disabled || !isBook(version)) return
    jump(time)
    if (media.paused) startPlayback()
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
    if (landscape.matches && !isBook(version)) {
      screen.scrollIntoView({ block: 'center' })
    }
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

  // Decode only the current and next shots, or the current and next pairs in the credits.
  function storyboard(id) {
    const cache = new Map()
    const { movieArt, art, fps } = film
    const { names, frames, camera } = movieArt || art
    let current = -1, albumSheets = null
    function read(index) {
      if (!names[index] || cache.has(index)) return
      const image = new Image()
      cache.set(index, image)
      const src = pathFor(id, names[index] + '.webp')
      image.src = src
      const decode = async () => {
        try {
          await image.decode()
        } catch (error) {
          if (cache.get(index) !== image || images !== selectSheet) return
          if (!src.startsWith('theater/') || location.protocol === 'file:') throw error
          // A failed cached request can otherwise force a permanent switch to code.
          image.src = src + (src.includes('?') ? '&' : '?') + 'retry=1'
          await image.decode()
        }
      }
      decode().then(() => {
        if (images === selectSheet && media === audio &&
          (albumSheets ? albumSheets.has(index) : current === index && version === 'art')) paint(true)
      }, () => {
        if (cache.get(index) !== image || albumSheets?.has(index)) return
        cache.delete(index)
        if (current === index && images === selectSheet && version === 'art') {
          images = null
          setVersion('code')
          status.textContent = '分鏡圖未載入，已切換至程式碼影片。'
        }
      })
    }
    function selectSheet(c, time) {
      const frame = Math.floor(time * fps + 0.0001)
      const i = frames.findLastIndex((start) => start <= frame)
      const [index] = camera[i]
      const next = camera[i + 1]?.[0] ?? film.credits?.images[0]?.[0]
      albumSheets = null
      current = index
      for (const k of cache.keys()) if (k !== index && k !== next) cache.delete(k)
      read(index)
      read(next)
      const sheet = cache.get(index)
      if (!sheet?.naturalWidth || !sheet.complete) return null
      return paintTheaterPanel(c, film, sheet, frame, i)
    }
    selectSheet.prepareAlbum = () => {
      for (const [sheet] of film.credits.images.slice(0, 2)) read(sheet)
    }
    selectSheet.album = (canvas, frame) => {
      const { images, start, step } = film.credits
      const i = Math.min(Math.floor((frame - start) / step), Math.ceil(images.length / 2) - 1) * 2
      albumSheets = new Set(images.slice(i, i + 4).map(shot => shot[0]))
      for (const k of cache.keys()) if (!albumSheets.has(k)) cache.delete(k)
      albumSheets.forEach(read)
      film.drawCredits(canvas, frame, index => cache.get(index))
    }
    return selectSheet
  }
  // Reading and film editions share controls, with separate recordings.
  function setVersion(next, newFilm = false, resume = null) {
    if (!newFilm && next === version) return
    const available = Object.hasOwn(theaterBooks, key)
    $('novel').hidden = $('comic').hidden = !available
    if (isBook(next) && !available) next = 'art'
    // Local previews can use rendered MP4s before a public release is available.
    const localOnly = film.movieDirectory && !film.release
    const preview = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) || location.protocol === 'file:'
    $('metal').hidden = !!localOnly && !preview
    if (next === 'metal' && $('metal').hidden) next = 'code'
    const reading = isBook(next), fromBook = isBook(version)
    const url = new URL(location.href)
    const page = resume?.page ?? Number(url.searchParams.get('page'))
    $('reader').hidden = !reading
    document.body.classList.toggle('reading', reading)
    for (const id of formats) $(id).setAttribute('aria-pressed', String(id === next))
    if (reading && screen.classList.contains('expanded')) expand(false)
    const container = reading ? $('readerVoice') : screen
    if (controls.parentElement !== container) container.append(controls, status)
    audio.setAttribute('aria-label', reading ? '逐頁朗讀' : '影片音軌')
    seek.setAttribute('aria-label', reading ? '語音播放位置' : '播放位置')
    const bookLabel = next === 'novel' ? '小說' : '全彩漫畫'
    $('dubLabel').textContent = reading ? '文字與朗讀' : film.spokenOnly ? '開場與口白' : '配音與字幕'
    $('byline').textContent = reading ? bookLabel + ' · 點選句子或圖片開始朗讀' : film.subtitle
    document.title = film.title + (reading ? ' · ' + bookLabel : '') + ' | ' + $('program').textContent
    if (reading) {
      reader.open(key, film, next, resume?.time || 0, page)
      resume = { time: 0, playing: !!resume?.playing }
    }
    const useVideo = next === 'metal'
    const target = useVideo ? video : audio
    version = next
    $('cc').hidden = useVideo
    $('fixedCC').hidden = !useVideo
    frame.hidden = useVideo
    video.hidden = !useVideo
    if (useVideo || reading) mobileCaption.hidden = true
    status.textContent = !useVideo && audio.error ? audioFailure : ''
    if (!reading) {
      const [edition, getDownload] = downloads[version]
      const download = $('downloadMetal')
      download.href = getDownload(key)
      download.hidden = !!localOnly && !preview
      $('downloadLabel').textContent = edition + ' MP4'
      download.title = '下載含字幕的' + edition + '版 MP4'
      download.setAttribute('aria-label', '下載《' + film.title + '》' + edition + '版 MP4')
    }
    updatePosters()
    // Center the selected work when the playlist layout changes.
    if (newFilm || reading !== fromBook) filterProgram()
    if (!reading && (!newFilm || fromBook)) {
      url.searchParams.delete('page')
      if (next === 'art') url.searchParams.delete('version')
      else url.searchParams.set('version', next)
      history.replaceState(history.state, '', url)
    }

    if (newFilm || target !== media) {
      // A second click during metadata loading must not lose the original position.
      pending = newFilm
        ? resume || { time: 0, playing: false }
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
        if (reading && !film.recording?.pages[reader.page - 1]) {
          status.textContent = '朗讀音訊暫時無法載入，仍可手動翻頁。'
        } else if (!audio.hasAttribute('src') && !fetchAudio) loadAudio(key)
        if (audio.readyState >= 1) ready()
      }
      reflectPlayback()
    }
    if (useVideo) return
    if (reading) return paint(true)
    if (version === 'art' && !images) images = storyboard(key)
    const picture = version === 'art' ? images : null
    render = picture && film.createScene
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
      const useVideo = (version === 'metal' || (version === 'code' && !!theaterFilms[id].panels))
      const src = useVideo ? poster(id) : pathFor(id, sheet + '.webp')
      if (img.getAttribute('src') === src) continue
      img.classList.toggle('metalPoster', useVideo || !!theaterFilms[id].track || !!theaterFilms[id].fullPoster)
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
    remember('list', $('programFilter').value)
    filterProgram()
    const url = new URL(location.href)
    if ($('programFilter').value === 'episodes') url.searchParams.set('list', 'episodes')
    else url.searchParams.delete('list')
    history.replaceState(history.state, '', url)
  }
  function showProgram(mode) {
    $('plot').hidden = !film.panels
    $('sourcePV').hidden = !film.source && !film.track
    if (film.panels && (film.source || film.track)) {
      $('sourcePV').href = film.source || 'pv.html?track=' + film.track
      $('sourcePV').textContent = film.source ? '原曲影片 ↗' : '原曲 PV ' + film.track + ' ↗'
    }
    screen.style.setProperty('--ratio', frame.width + ' / 1080')
    video.setAttribute('aria-label', film.description + '（含內嵌字幕）')
    const story = !!film.story
    $('programFilter').hidden = story
    const list = new URLSearchParams(location.search).get('list') ?? saved('list')
    $('programFilter').value = !story && film.panels && list === 'episodes' ? 'episodes' : 'all'
    const section = story ? '鋒兄劇場' : '鋒兄音樂劇場'
    $('title').textContent = film.title
    $('gameLink').hidden = key !== 'engagement'
    $('dub').hidden = !film.withLanguage
    language.value = film.language || 'zh-TW'
    const captionLanguage = film.spokenOnly ? 'zh-TW' : language.value
    lines.lang = chapters.lang = $('title').lang = captionLanguage
    const trackFiles = !isBook(mode) && (film.spokenOnly || language.value !== 'zh-TW')
    $('trackFiles').hidden = !trackFiles
    document.querySelector('.keys').hidden = trackFiles
    if (trackFiles) {
      const base = 'feng-' + key + '-' + film.language
      $('downloadAudio').href = audioUrl(key)
      $('downloadAudio').download = base + '.m4a'
      const tag = film.illustratedRelease || film.release
      $('downloadCaptions').download = base + '.srt'
      $('downloadCaptions').href = tag ? release + tag + '/' + base + '.srt' : localSubtitles(film)
    }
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
    document.body.classList.toggle('story', story)
    $('cc').title = film.lyrics ? '顯示或關閉中文旁白、日文歌詞與繁中翻譯' : film.bilingual ? '顯示或關閉日文與繁體中文字幕' : '顯示或關閉繁體中文字幕'
    if (captionLanguage !== 'zh-TW') $('cc').title = '顯示或關閉字幕（' + language.selectedOptions[0].text + '）'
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
      const recording = globalThis.BookAudio?.[mode]?.[id]?.[film.language]
      time.textContent = recording ? recording.pages.length + (mode === 'novel' ? ' 章' : ' 頁') : clock(item.seconds)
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
    if (isBook(version)) reader.enableJumps(ready)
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
  function changePage(playing = pending?.playing ?? !audio.paused) {
    pending = { time: 0, playing }
    audio.pause()
    clearAudio()
    enableTransport(false)
    if (film.recording?.pages[reader.page - 1]) {
      status.textContent = ''
      loadAudio(key)
    } else status.textContent = '朗讀音訊暫時無法載入，仍可手動翻頁。'
    reflectPlayback()
  }
  function pageAudioUrl(id) {
    const page = reader.page
    const src = pathFor(id, 'reading/' + version + '/' + film.language + '/' + String(page).padStart(2, '0') + '.mp3')
    if (location.protocol === 'file:' || !src.startsWith('theater/')) return src
    return src + '?v=' + film.recording.pages[page - 1].hash
  }
  async function loadAudio(id) {
    fetchAudio = new AbortController()
    const { signal } = fetchAudio
    const src = isBook(version) ? pageAudioUrl(id) : audioUrl(id)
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
  function select(mode = version) {
    const url = new URL(location.href)
    const id = selectedFilm(url)
    // An explicit app launch requests playback only for the first selection.
    const autoplay = !key && url.searchParams.get('autoplay') === '1'
    if (autoplay) url.searchParams.delete('autoplay')
    if (isBook(mode) && !Object.hasOwn(theaterBooks, id)) mode = 'art'
    const recordings = isBook(mode) ? globalThis.BookAudio?.[mode]?.[id] ?? {} : null
    let requestedLanguage = url.searchParams.get('lang') ?? saved('language')
    if (recordings && !Object.hasOwn(recordings, requestedLanguage)) {
      // A temporary fallback in the reader must not erase a movie language preference.
      if (requestedLanguage === 'nan' || requestedLanguage === 'hak') {
        movieLanguage = requestedLanguage
        url.searchParams.set('lang', 'zh-TW')
      }
      requestedLanguage = 'zh-TW'
    } else if (!recordings && movieLanguage) {
      requestedLanguage = movieLanguage
      url.searchParams.set('lang', movieLanguage)
      movieLanguage = null
    }
    const original = theaterFilms[id]
    const edition = original.withLanguage?.(requestedLanguage) ?? original
    const recording = recordings?.[edition.language]
    const next = recording ? { ...edition, recording } : edition
    // Resolve the section's entrance to a shareable link to the actual film.
    url.hash = id
    url.searchParams.delete('track')
    if (key && key !== id) {
      // A shared time or page belongs only to the episode it came with.
      url.searchParams.delete('page')
      url.searchParams.delete('t')
    }
    if (url.href !== location.href) history.replaceState(history.state, '', url)
    if (key === id && film.language === next.language && version === mode) return
    language.replaceChildren(...languageOptions.filter(option =>
      (!original.languages || original.languages.includes(option.value)) &&
      (!recordings || Object.hasOwn(recordings, option.value) || option.value === 'zh-TW')))
    const section = original.story ? 'story' : 'music'
    remember(section, id)
    remember('section', section)
    // Several rapid changes may happen before the next soundtrack has loaded.
    const offset = Number(url.searchParams.get('t'))
    let resume = key === id ? pending || { time: media.currentTime, playing: !media.paused } : null
    if (resume && isBook(version)) {
      resume = { page: reader.page, time: reader.filmTime, playing: resume.playing }
    }
    if (resume && film.language !== next.language && next.translateTime) {
      resume = { ...resume, time: next.translateTime(film, resume.time) }
    }
    if (!key) {
      resume = { time: offset > 0 && offset < next.seconds ? offset : 0, playing: autoplay }
    }
    media.pause()
    clearAudio()
    cancelAnimationFrame(request)
    lastLine = lastFrame = lastChapter = -1
    if (key !== id) showLines(false)
    key = id
    film = next
    frame.width = film.width ?? 1920
    scene = film.fps === 24 ? createStoryScene : createMusicScene
    images = render = null
    frame.setAttribute('aria-label', film.description)
    showProgram(mode)
    setVersion(mode, true, resume)
  }

  language.onchange = () => {
    movieLanguage = null
    remember('language', language.value)
    const url = new URL(location.href)
    if (language.value === 'zh-TW') url.searchParams.delete('lang')
    else url.searchParams.set('lang', language.value)
    history.replaceState(history.state, '', url)
    select()
  }
  $('play').onclick = frame.onclick = video.onclick = toggle
  for (const id of formats) $(id).onclick = () => {
    // A temporary network fallback must not overwrite the chosen video format.
    if (!isBook(id)) remember('video', id)
    if (isBook(id) || isBook(version)) select(id)
    else setVersion(id)
  }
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
    if (resume && resume.time !== media.currentTime) media.currentTime = Math.min(resume.time, playableSeconds())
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
  audio.addEventListener('ended', () => {
    if (media === audio && audio.ended && isBook(version) && readingMode.value === 'next') reader.advance()
  })
  audio.onerror = () => {
    if (media !== audio || !audio.error) return
    pending ??= { time: audio.currentTime, playing: false }
    enableTransport(false)
    status.textContent = audioFailure
  }
  audio.onplaying = () => {
    if (media === audio) status.textContent = ''
  }
  video.onwaiting = () => {
    if (media === video) status.textContent = '載入 Metal 版…'
  }
  video.onplaying = video.oncanplay = () => {
    if (media === video) status.textContent = ''
  }
  video.onerror = () => {
    if (isBook(version) || media !== video || !video.error) return
    setVersion('code')
    status.textContent = 'Metal 版暫時無法播放，已切換至程式碼影片。可點選下方連結下載。'
  }
  // Some mobile WebViews only allow native fullscreen for a <video>, not the canvas.
  function updateFullscreen() {
    paint(true)
    const label = document.fullscreenElement || screen.classList.contains('expanded') ? '離開全螢幕' : '全螢幕'
    $('full').setAttribute('aria-label', label)
    $('full').title = label
  }
  document.onfullscreenchange = updateFullscreen
  function expand(active) {
    screen.classList.toggle('expanded', active)
    document.body.classList.toggle('watching', active)
    for (const el of document.querySelectorAll('header, .heading, aside, #transcript, .tools, #plot')) el.inert = active
    updateFullscreen()
  }
  $('full').onclick = async () => {
    if (document.fullscreenElement) return document.exitFullscreen()
    if (screen.classList.contains('expanded')) return expand(false)
    if (document.fullscreenEnabled) {
      try { await screen.requestFullscreen(); return } catch { /* use the viewport */ }
    }
    expand(true)
  }
  landscape.addEventListener('change', () => {
    paint(true)
    if (!media.paused && !isBook(version)) requestAnimationFrame(() => screen.scrollIntoView({ block: 'center' }))
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && screen.classList.contains('expanded')) return expand(false)
    if (e.altKey || e.metaKey || e.ctrlKey || e.target.closest('input,select,[contenteditable]')) return
    if (isBook(version) && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault()
      reader.turn(e.key === 'ArrowRight' ? 1 : -1)
      return
    }
    if (e.target.closest('button,a')) return
    if (e.code === 'Space') {
      e.preventDefault()
      toggle()
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      jump(media.currentTime + (e.key === 'ArrowRight' ? 5 : -5))
    }
  })
  window.addEventListener('hashchange', () => select())
  select()
  new ResizeObserver(() => {
    if (screen.offsetHeight && !document.fullscreenElement && !screen.classList.contains('expanded')) {
      document.querySelector('.layout').style.setProperty('--screen-height', screen.offsetHeight + 'px')
    }
    paint(true)
  }).observe(screen)
  new ResizeObserver(centerLine).observe(lines)
})()

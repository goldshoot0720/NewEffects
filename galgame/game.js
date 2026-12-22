'use strict'

// The film and its adaptation share the Mandarin script, acting and illustration cuts.
// A line is [sheet + quadrant, speaker, caption, recording]. Keep narration separate.
const film = theaterFilms.engagement
const dialogue = film.cues.filter(cue => !cue[5])
// First-person recollections retain the original actor. Third-person narration has its own track.
const recollections = new Set([
  0, 1, 3, 9, 19, 24, 26, 27, 28, 33, 34, 35, 36, 37, 38, 39, 41, 42, 44, 48, 49, 50, 57, 58, 59,
  60, 63, 64, 65, 67, 69, 70, 72, 77, 85, 90, 91, 96, 97, 101, 104, 107, 111, 113,
])
function movie(first, last) {
  const { frames, camera, names } = film.art
  return dialogue.slice(first, last + 1).map(([start, end, text, label, role], i) => {
    const shot = camera[frames.findLastIndex(frame => frame <= (start + end) / 2)]
    const cell = (shot[5] > .5 ? 1 : 0) + (shot[6] > .5 ? 2 : 0)
    const name = label || film.speakers[role] + (recollections.has(first + i) ? '（自述）' : '')
    return [names[shot[0]] + cell, name, text, 'film-' + (first + i)]
  })
}

const scenes = {
  reunion: {
    title: '靠窗的位子',
    lines: movie(0, 6),
    choices: [['選擇芷萱，把桌子併在一起', 'engaged'], ['婉拒芷萱，說出心裡的話', 'apart']],
  },
  engaged: {
    title: '七年之約',
    lines: movie(7, 23),
    choices: [['守著七年之約，等孩子來', 'step'], ['轉動戒指，給彼此一次新機會', 'mother']],
  },
  apart: {
    title: '沒擲出的硬幣',
    lines: [
      ['desks1', '鋒兄', '對不起，芷萱。妳問我願不願意跟妳交往，我想到的是初戀。', 'decline'],
      ['reunion3', '芷萱', '九班一號，江同學。你以前每次經過九班，連腳步都會放輕。', 'guess'],
      ['graduation2', '旁白', '二十年前的畢業典禮結束後，江同學把鋒兄的紀念冊還給他，卻沒鬆手。', 'memory'],
      ['graduation2', '江同學（回憶）', '鋒兄，我喜歡你。', 'confession'],
      ['desks1', '鋒兄（心裡話）', '會不會剛好九班也在同一天、同一地點舉辦同學會？', 'question'],
      ['reunion1', '旁白', '走廊那頭，九班門口果然掛著同學會的布條。窗外開始下雨了。', 'sign'],
    ],
    choices: [['去九班，找初戀江同學', 'jiang'], ['走出校門，去咖啡館躲雨', 'ratih']],
  },
  step: {
    title: '第一排',
    lines: movie(24, 64),
    ending: [1, '小企鵝繼母芷萱', 'wedding3', '芷萱和小企鵝各往旁邊挪了挪。這一次，她們把中間的位子留給了鋒兄。'],
  },
  mother: {
    title: '多一張桌子',
    lines: [
      ['wedding3', '旁白', '芷萱望著戒指。金色的光圈裡，她看見了七年後的自己，穿著婚紗，牽著一個小女孩。', 'ring'],
      ...movie(65, 95),
      ['together2', '旁白', '登記那天，天放晴了。走出戶政事務所，芷萱突然拉了拉鋒兄的袖子。', 'register'],
      ...movie(96, 110),
    ],
    ending: [2, '小企鵝媽媽芷萱', 'together3', '靠窗的兩張桌子旁，多了一張小桌子。小企鵝一手牽著爸爸，一手牽著媽媽。'],
  },
  jiang: {
    title: '九班一號',
    lines: [
      ['rewind1', '旁白', '鋒兄朝九班走去。芷萱望著他的背影，忽然看見自己手上多了一枚婚戒。', 'answer'],
      ...movie(111, 131),
      ['routes0', '旁白', '放學鐘聲一響，眼前又是二十年後的走廊。九班門口，江同學正抱著畢業紀念冊。', 'meet'],
      ['routes0', '江同學', '還記得畢業那天嗎？我在你的紀念冊裡寫了那四個字，還親口對你說了一遍。', 'kept'],
      ['routes0', '旁白', '江同學把自己的紀念冊攤在窗邊，將筆遞給了鋒兄。', 'pen'],
      ['routes0', '江同學', '今天換你了。這一頁，我一直替你留著。', 'turn'],
      ['routes0', '鋒兄', '對不起，讓妳等了這麼久。我也喜歡妳。', 'response'],
      ['routes0', '旁白', '鋒兄寫下了遲到二十年的回答，又在旁邊補上今天的日期。', 'ink'],
      ['endings1', '旁白', '兩人沿著湖畔走到天黑。第一朵煙火升起時，鋒兄握住了她的手。', 'lake'],
      ['endings1', '鋒兄', '下個星期五，還願意一起散步嗎？', 'date'],
      ['endings1', '江同學', '下星期太久了。明天來接我吧。', 'tomorrow'],
    ],
    ending: [3, '初戀江同學', 'endings1', '江同學把兩本紀念冊並排放在一起。隔了二十年，兩句話終於有了下文。'],
  },
  ratih: {
    title: '雨停以前',
    lines: [
      ['routes2', '旁白', '鋒兄走出校門，拐進咖啡館躲雨。窗邊的白髮女子把包包挪開，對他招了招手。', 'cafe'],
      ['routes2', '拉蒂', '這裡可以坐。我叫拉蒂，來自印尼的日惹。你也在等雨停嗎？', 'seat'],
      ['routes2', '鋒兄', '我叫鋒兄。我好像剛剛才學會，怎麼好好跟一個人說再見。', 'name'],
      ['routes2', '拉蒂', '那很難耶。我第一次離開日惹，和媽媽道別了三次，每次都想起還有一道菜沒學。', 'cook'],
      ['endings0', '旁白', '雨早就停了。兩人約好，星期五一起做印尼炒飯。', 'friday'],
      ['routes3', '拉蒂', '先試一口。上次你把甜醬油當成醬油，媽媽在視訊那頭笑了好久。', 'rice'],
      ['endings3', '旁白', '後來他們有了女兒。拉蒂替她買了件企鵝外套，從此兩人都叫她小企鵝。', 'coat'],
      ['endings2', '拉蒂', '鋒兄，我決定回到印尼。今天的班機，我一個人走。', 'flight'],
      ...movie(36, 38),
    ],
    ending: [4, '另一個女人（印尼籍）', 'endings0', '拉蒂回到了印尼。餐桌旁那張空椅子，後來換成了小企鵝的高腳椅。'],
  },
}

const $ = id => document.getElementById(id)
const endings = Object.values(scenes).filter(s => s.ending).map(s => s.ending)
const storageKey = 'neweffects.galgame.engagement.v1'
let save = {}
try { save = JSON.parse(localStorage.getItem(storageKey)) || {} } catch {}
let voiced = save?.voiced !== false
let soundtrack = save?.soundtrack !== false
const unlocked = new Set(Array.isArray(save.unlocked) ? save.unlocked.filter(id => endings.some(e => e[0] === id)) : [])
let current = save.current
if (!current || !Object.hasOwn(scenes, current.id) || !Number.isInteger(current.index) ||
    current.index < 0 || current.index >= scenes[current.id].lines.length) current = null

let timer
function notify(message) {
  $('notice').textContent = message
  clearTimeout(timer)
  timer = setTimeout(() => { $('notice').textContent = '' }, 3000)
}

let warned = false
function persist() {
  try { localStorage.setItem(storageKey, JSON.stringify({ current, voiced, soundtrack, unlocked: [...unlocked] })) }
  catch {
    if (!warned) notify('無法儲存，進度只會保留到關閉此頁。')
    warned = true
  }
}

const speech = $('speech')
let automatic = false
let advanceTimer
let clip = ''
let reading = false
let played = false
let request = 0

function scheduleNext() {
  clearTimeout(advanceTimer)
  if (!automatic || reading || document.hidden || $('story').hidden || $('next').hidden) return
  const silentDelay = Math.max(3000, 1000 + $('line').textContent.length * 180)
  advanceTimer = setTimeout(next, played ? 900 : silentDelay)
}

function setAuto(enabled) {
  automatic = enabled
  $('auto').setAttribute('aria-pressed', String(enabled))
  $('auto').querySelector('span').textContent = enabled ? '暫停自動' : '自動播放'
  $('auto').querySelector('use').setAttribute('href', enabled ? '#autoPause' : '#autoPlay')
  $('auto').title = enabled ? '暫停自動播放 (A)' : '自動播放下一句 (A)'
  scheduleNext()
}

function playVoice() {
  if (!reading || document.hidden || $('gallery').open) return
  const id = request
  speech.play().catch(() => {
    if (id !== request || document.hidden || $('gallery').open) return
    reading = false
    notify('語音載入失敗，請點重播再試一次。')
    scheduleNext()
  })
}

function speak(key) {
  ++request
  clearTimeout(advanceTimer)
  speech.pause()
  clip = key
  played = false
  reading = !!key && voiced
  $('repeat').hidden = !key || !voiced
  if (!reading) return scheduleNext()
  speech.src = 'galgame/voice/' + key + '.mp3'
  playVoice()
}

speech.onended = () => {
  if (!reading || !speech.ended) return
  reading = false
  played = true
  scheduleNext()
}

function updateVoice() {
  $('voice').setAttribute('aria-pressed', String(voiced))
  $('waves').setAttribute('href', voiced ? '#soundOn' : '#soundOff')
  label($('voice'), voiced ? '關閉國語配音' : '開啟國語配音')
}

$('voice').onclick = () => {
  voiced = !voiced
  updateVoice()
  persist()
  speak(clip)
}
$('repeat').onclick = () => speak(clip)
$('auto').onclick = () => setAuto(!automatic)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    music.pause()
    clearTimeout(advanceTimer)
    speech.pause()
  } else {
    playMusic()
    playVoice()
    scheduleNext()
  }
})

function art(frame) {
  const file = frame.slice(0, -1)
  const cell = Number(frame.at(-1))
  const src = (file === 'routes' || file === 'endings' ? 'galgame/' : 'theater/engagement/') + file + '.webp'
  return { src, position: (cell % 2 ? '100%' : '0%') + ' ' + (cell > 1 ? '100%' : '0%') }
}

let previousFrame
function show(screen, title = '', frame) {
  $('game').dataset.screen = screen
  for (const id of ['menu', 'theater', 'credit']) $(id).hidden = screen !== 'home'
  $('home').hidden = screen === 'home'
  $('chapter').textContent = title
  $('story').hidden = screen !== 'story'
  $('ending').hidden = screen !== 'ending'
  if (frame && previousFrame !== frame) {
    const { src, position } = art(frame)
    const picture = $('picture')
    picture.style.backgroundImage = 'url("' + src + '")'
    picture.style.backgroundPosition = position
    picture.classList.remove('enter')
    void picture.offsetWidth
    picture.classList.add('enter')
  }
  previousFrame = frame
}

function home() {
  setAuto(false)
  speak('')
  show('home')
  $('count').textContent = unlocked.size + ' / 4'
  $('resume').hidden = !current
  $('start').classList.toggle('primary', !current)
}

function read(id, index = 0) {
  if (document.activeElement === $('back') || document.activeElement === $('next')) document.activeElement.blur()
  const scene = scenes[id]
  const [frame, name, line, recording] = scene.lines[index]
  const options = index === scene.lines.length - 1 && scene.choices
  current = { id, index }
  persist()
  show('story', scene.title, frame)
  playMusic()
  $('name').textContent = name
  $('story').classList.toggle('narration', name === '旁白')
  $('line').textContent = line
  $('choices').replaceChildren()
  $('back').disabled = id === 'reunion' && !index
  $('advance').hidden = $('next').hidden = !!options
  if (options) {
    options.forEach(([label, target], i) => {
      const button = document.createElement('button')
      button.dataset.number = i + 1
      button.textContent = label
      const route = document.createElement('small')
      route.textContent = '結局 ' + (scenes[target].ending?.[0] ?? (target === 'engaged' ? '1、2' : '3、4'))
      button.append(route)
      button.onclick = () => read(target)
      $('choices').append(button)
    })
  }
  const upcoming = scene.lines[index + 1]?.[0] || scene.ending?.[2]
  if (upcoming && art(upcoming).src !== art(frame).src) new Image().src = art(upcoming).src
  speak(recording)
}

function finish(ending, replaying = false) {
  setAuto(false)
  const [number, title, frame, text] = ending
  if (!replaying) {
    unlocked.add(number)
    current = null
    persist()
  }
  show('ending', '退婚流', frame)
  playMusic()
  $('badge').textContent = '✦　結局 0' + number + '　／　' + (replaying ? '相簿回顧' : '已收集 ' + unlocked.size + ' / 4')
  $('result').textContent = title
  $('epilogue').textContent = text
  const id = Object.keys(scenes).find(key => scenes[key].ending === ending)
  speak(id + '-end')
  $('rewind').onclick = () => decision(number <= 2 ? 'engaged' : 'apart')
}

function next() {
  if ($('story').hidden || $('next').hidden) return
  const { id, index } = current
  const scene = scenes[id]
  if (index + 1 < scene.lines.length) read(id, index + 1)
  else finish(scene.ending)
}

function decision(id) { read(id, scenes[id].lines.length - 1) }
function back() {
  if ($('story').hidden || $('back').disabled) return
  const { id, index } = current
  if (index) return read(id, index - 1)
  const parent = Object.keys(scenes).find(key => scenes[key].choices?.some(([, target]) => target === id))
  decision(parent)
}

function gallery() {
  speech.pause()
  $('photos').replaceChildren()
  for (const ending of endings) {
    const [number, title, frame] = ending
    const button = document.createElement('button')
    const photo = document.createElement('span')
    photo.className = 'photo'
    const stamp = document.createElement('small')
    stamp.textContent = '結局 0' + number
    button.disabled = !unlocked.has(number)
    if (button.disabled) photo.textContent = '✧'
    else {
      const { src, position } = art(frame)
      photo.style.backgroundImage = 'url("' + src + '")'
      photo.style.backgroundPosition = position
    }
    button.append(photo, stamp, button.disabled ? '未解鎖' : title)
    button.onclick = () => { $('gallery').close(); finish(ending, true) }
    $('photos').append(button)
  }
  $('gallery').showModal()
}

$('start').onclick = $('replay').onclick = () => read('reunion')
$('resume').onclick = () => read(current.id, current.index)
$('home').onclick = home
$('advance').onclick = $('next').onclick = next
$('back').onclick = back
$('album').onclick = $('collection').onclick = gallery
$('dismiss').onclick = () => $('gallery').close()
$('gallery').onclose = () => { if (speech.paused) playVoice() }
document.addEventListener('keydown', e => {
  if (e.altKey || e.metaKey || e.ctrlKey || $('gallery').open) return
  if (e.key === 'Escape') return home()
  if ($('story').hidden) return
  if (e.key.toLowerCase() === 'a' && !e.repeat) return setAuto(!automatic)
  if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('button, a')) {
    if (e.repeat) e.preventDefault()
    return
  }
  if (!['ArrowLeft', 'ArrowRight', 'Enter', ' ', '1', '2'].includes(e.key)) return
  e.preventDefault()
  if (e.repeat) return
  if (e.key === 'ArrowLeft') back()
  else if (e.key === '1' || e.key === '2') $('choices').children[Number(e.key) - 1]?.click()
  else next()
})

function label(button, text) {
  button.title = text
  button.setAttribute('aria-label', text)
}
const music = $('music')
music.volume = .22
function playMusic() {
  if (!soundtrack || !music.paused || document.hidden) return
  music.play().catch(error => {
    if (error.name !== 'AbortError' && error.name !== 'NotAllowedError') notify('配樂載入失敗，請再試一次。')
  })
}
function updateMusic() {
  $('audio').setAttribute('aria-pressed', String(soundtrack))
  label($('audio'), soundtrack ? '關閉配樂' : '開啟配樂')
}
$('audio').onclick = () => {
  soundtrack = !soundtrack
  updateMusic()
  persist()
  if (soundtrack) playMusic()
  else music.pause()
}
updateMusic()
$('fullscreen').hidden = !document.fullscreenEnabled
$('fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch { notify('目前無法切換全螢幕。') }
}
document.onfullscreenchange = () => {
  $('fullscreen').querySelector('use').setAttribute('href', document.fullscreenElement ? '#collapse' : '#expand')
  label($('fullscreen'), document.fullscreenElement ? '離開全螢幕' : '全螢幕')
}
updateVoice()
home()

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

// Insert a separate voiced page after the named recording. The last field links
// to a one-based novel chapter. The café and reunion epilogues are game originals.
const memories = new Map([
  ['film-1', ['reunion0', '旁白', '芷萱差點把名字簽進緊急聯絡人那一欄。她一抬頭，鋒兄正把佔著椅子的傘往桌肚裡塞。', 'umbrella', '桌肚裡的傘', 1]],
  ['film-3', ['reunion2', '旁白', '她一路上練習的開場白，是問他在哪裡上班。才一坐下，說出口的卻是另一件事。', 'greeting', '沒用上的開場白', 1]],
  ['film-7', ['desks2', '旁白', '鋒兄推了兩次眼鏡，又偷偷推了一次桌子。硬幣還在他手上，兩張桌沿已經碰在一起。', 'seam', '桌沿的縫', 1]],
  ['film-10', ['fortune0', '旁白', '頭一次中獎，鋒兄傳了照片。第二次，他打了電話。第三次，他從街尾跑回來，差點撞翻番薯爐。', 'stove', '第三次中獎', 2]],
  ['film-16', ['windfall3', '旁白', '芷萱把大地瓜塞進他手裡。鋒兄騰出另一隻手，從口袋摸出一個紅絨盒。', 'velvet', '紅絨盒', 2]],
  ['film-19', ['terms0', '旁白', '月曆上多了個十三月三十二日。鋒兄拿紅筆圈得太用力，連底下那一頁也沾了一點紅。', 'calendar', '十三月三十二日', 3]],
  ['film-25', ['terms3', '旁白', '那雙米色毛線鞋一直躺在抽屜裡。芷萱擦過三次鞋盒上的灰，一次也沒洗過鞋。', 'dust', '鞋盒上的灰', 3]],
  ['film-28', ['rain0', '旁白', '玻璃上有兩道水痕。芷萱盯著它們往下滑，猜左邊那道會先碰到窗框。', 'racing', '窗上的水痕', 4]],
  ['film-29', ['rain1', '旁白', '她以為鋒兄又找到一家診所，伸手去拿包包裡下個月的班表。', 'shifts', '下個月的班表', 4]],
  ['film-30', ['rain1', '旁白', '右邊那道水先到了。芷萱的手還停在包包裡。', 'droplet', '先到的那一滴', 4]],
  ['film-33', ['rain3', '旁白', '走到第二個路口，芷萱才想起來。那把紅傘還在鋒兄那裡。', 'forgotten', '第二個路口', 4]],
  ['film-37', ['family1', '旁白', '行李箱的輪子在樓梯上一階一階地磕。到了樓下，聲音就停了。', 'wheels', '樓梯上的輪聲', 5]],
  ['film-40', ['family3', '旁白', '鋒兄把腳往椅子底下縮。兩隻鞋上的蝴蝶結，果然一大一小。', 'laces', '一大一小的蝴蝶結', 5]],
  ['film-44', ['seat1', '旁白', '小企鵝在入場券背面畫了三個歪歪的方框，拿紅蠟筆把中間那格塗得滿滿的。', 'stub', '紅色的座位', 6]],
  ['film-51', ['promise0', '旁白', '小企鵝堅持每顆小番茄都要切成兩半。照她的算法，這樣就能吃到兩倍的番茄。', 'tomatoes', '兩倍的番茄', 7]],
  ['film-56', ['promise3', '旁白', '房間裡傳來一聲歡呼。鋒兄和芷萱這才知道，小企鵝一直在裝睡。', 'awake', '裝睡的孩子', 7]],
  ['film-58', ['wedding0', '旁白', '叫號燈亮了。鋒兄還忙著替女兒擦掉嘴角的番茄汁，直到芷萱用手肘輕輕碰了他一下。', 'counter', '亮起的號碼燈', 8]],
  ['film-66', ['rewind1', '旁白', '兩片花瓣擦過芷萱的鼻尖，飛回枝頭。小企鵝剛丟出去的捧花，也落回了她手裡。', 'petals', '飛回來的捧花', 9]],
  ['film-75', ['desks3', '旁白', '這次，芷萱忍著笑，等他把桌子推過來。桌沿輕輕一碰，像有人敲了敲門。', 'knock', '像敲門的聲音', 10]],
  ['film-78', ['fortune0', '旁白', '第三個星期五，鋒兄又從街尾跑了過來。芷萱早一步往旁邊站，順手扶住了番薯爐。', 'catch', '扶穩的番薯爐', 10]],
  ['film-82', ['windfall2', '旁白', '戒指盒還沒拿出來，芷萱已經伸好了手。鋒兄愣了一下，把吃了一半的地瓜交給她。', 'wronghand', '伸錯的手', 10]],
  ['film-90', ['terms2', '旁白', '這回，芷萱把小鞋擺在玄關，夾在兩雙大鞋中間。鋒兄每天下班，都會蹲下來把它們排整齊。', 'hallway', '玄關的三雙鞋', 11]],
  ['film-102', ['together3', '旁白', '小企鵝踢了一下。才剛穿好的小鞋飛了出去，正中爸爸的眼鏡。', 'kick', '飛出去的小鞋', 12]],
  ['film-105', ['seat1', '旁白', '入場券背面，還是那三個歪歪的方框。這回，小企鵝一開口，叫的就是媽媽。', 'crayon', '同一張入場券', 13]],
  ['film-111', ['graduation0', '旁白', '芷萱攤開手，掌心多了一截粉筆。黑板上，值日生正擦掉畢業典禮的流程。', 'chalk', '掌心的粉筆', 14]],
  ['film-113', ['graduation2', '旁白', '她一口氣跑過八間教室，黑緞帶一路往後飄。九班門邊，江同學手裡的筆都還沒蓋好。', 'ribbon', '九班門口', 14]],
  ['film-120', ['arrival2', '旁白', '鋒兄的書包背帶扭了半圈。芷萱差點伸手去替他理好。', 'strap', '扭了半圈的背帶', 16]],
  ['film-130', ['sigh2', '旁白', '芷萱慢慢放下戴著戒指的手。窗邊那兩張課桌中間，還隔著一條走道。', 'aisle', '兩張桌子之間', 18]],
  ['coat', ['endings3', '旁白', '冰箱上還貼著一張食譜。甜醬油那三個字，拉蒂用紅筆圈了兩遍。', 'recipe', '甜醬油', 0]],
  ['meet', ['routes0', '旁白', '紀念冊裡夾著一支沒蓋好的筆。江同學低頭看了看指尖，笑著把那點藍墨水擦掉。', 'bookmark', '指尖的藍墨水', 0]],
  ['wronghand', ['windfall2', '芷萱', '另一隻手啦！', 'hand', '另一隻手', 10]],
])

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
// Older saves used an index into the film-only script. Resolve the recording
// before inserting pages so that loading never moves the player to a new line.
let current = save.current
if (!current || !Object.hasOwn(scenes, current.id) || !Number.isInteger(current.index) ||
    current.index < 0) current = null

const resumeKey = current && (current.key || scenes[current.id].lines[current.index]?.[3])
const pages = new Map()
for (const scene of Object.values(scenes)) {
  const lines = []
  for (let line of scene.lines) {
    lines.push(line)
    while (memories.has(line[3])) {
      line = memories.get(line[3])
      pages.set(line[3], line)
      lines.push(line)
    }
  }
  scene.lines = lines
}
if (current) {
  const index = scenes[current.id].lines.findIndex(line => line[3] === resumeKey)
  current = index < 0 ? null : { id: current.id, index, key: resumeKey }
}

// One memory can appear on two different routes. Return to the one the
// player actually visited, even if the other route has never been unlocked.
const collected = new Map()
for (const entry of Array.isArray(save.pages) ? save.pages : []) {
  if (!Array.isArray(entry)) continue
  const [key, id] = entry
  if (pages.has(key) && Object.hasOwn(scenes, id) && scenes[id].lines.includes(pages.get(key)))
    collected.set(key, id)
}
const journal = $('journal')
const journalAudio = new Audio()
journalAudio.preload = 'none'
const notebook = $('notebook')
let bookmark = save.bookmark
let timer
function notify(message) {
  $('notice').textContent = message
  clearTimeout(timer)
  timer = setTimeout(() => { $('notice').textContent = '' }, 3000)
}

let warned = false
function persist() {
  try { localStorage.setItem(storageKey, JSON.stringify({ current, voiced, soundtrack, pages: [...collected], bookmark, unlocked: [...unlocked] })) }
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
  if (!automatic || reading || journal.open || document.hidden || $('story').hidden || $('next').hidden) return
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
  if (!reading || document.hidden || journal.open || $('gallery').open) return
  const id = request
  speech.play().catch(() => {
    if (id !== request || document.hidden || journal.open || $('gallery').open) return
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
    journalAudio.pause()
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
  $('game').dataset.weather = frame?.startsWith('rain') || frame === 'family1' || frame === 'endings2'
    ? 'rain' : frame?.startsWith('rewind') ? 'rewind' : ''
  notebook.hidden = !collected.size
  $('novel').hidden = screen !== 'home' || !!collected.size
  notebook.classList.toggle('marked', screen === 'story' && pages.has(current.key))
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
  current = { id, index, key: recording }
  if (pages.has(recording)) {
    collected.set(recording, id)
    bookmark = recording
  }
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

// The notebook only exposes scenes already read. Browsing or replaying a
// memory must not overwrite a route in progress or advance the story clock.
function turnPage(key) {
  journalAudio.pause()
  const id = collected.get(key)
  const [frame, who, text, recording, title, chapter] = pages.get(key)
  const { src, position } = art(frame)
  const keys = [...collected.keys()]
  const index = keys.indexOf(key)
  $('memoryArt').style.backgroundImage = 'url("' + src + '")'
  $('memoryArt').style.backgroundPosition = position
  $('memoryChapter').textContent = scenes[id].title
  $('memoryTitle').textContent = title
  $('memoryText').textContent = text
  $('folio').textContent = (index + 1) + ' / ' + keys.length
  $('earlier').disabled = !index
  $('later').disabled = index === keys.length - 1
  $('earlier').onclick = () => turnPage(keys[index - 1])
  $('later').onclick = () => turnPage(keys[index + 1])
  $('source').hidden = !chapter
  $('source').href = 'theater.html?version=novel&lang=zh-TW&page=' + chapter + '#engagement'
  $('source').textContent = '讀小說第 ' + chapter + ' 章 ↗'
  $('listen').hidden = !voiced
  $('readerName').textContent = '重聽' + who
  journalAudio.src = 'galgame/voice/' + recording + '.mp3'
  $('returnHere').onclick = () => {
    setAuto(false)
    journalAudio.pause()
    journal.close()
    read(id, scenes[id].lines.indexOf(pages.get(key)))
  }
}
notebook.onclick = () => {
  clearTimeout(advanceTimer)
  speech.pause()
  turnPage(collected.has(bookmark) ? bookmark : [...collected.keys()].at(-1))
  journal.showModal()
}
$('listen').onclick = () => {
  journalAudio.currentTime = 0
  journalAudio.play().catch(error => {
    if (error.name !== 'AbortError') $('readerName').textContent = '載入失敗，點此重試'
  })
}
$('closeJournal').onclick = () => journal.close()
journal.onclose = () => {
  journalAudio.pause()
  if (speech.paused) playVoice()
  scheduleNext()
}
journal.onkeydown = e => {
  if (e.key === 'ArrowLeft') $('earlier').click()
  if (e.key === 'ArrowRight') $('later').click()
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
  if (e.altKey || e.metaKey || e.ctrlKey || journal.open || $('gallery').open) return
  if (e.key.toLowerCase() === 'm' && !e.repeat && !notebook.hidden) return notebook.click()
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

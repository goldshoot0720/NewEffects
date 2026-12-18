// Drive-in Tori. Cut and caption times follow the recording, independent of the PV track order.
;(() => {
  const fps = 30
  const frames = [0, 54, 93, 141, 184, 282, 481, 511]
  const camera = [
    [0, .40, .60, 1, .89], [0, .55, .43, .89, 1], [0, .5, .48, 1, .9], [0, .5, .1, .95, 1],
    [1, .72, .35, 1, .89], [1, .5, .1, .86, 1], [1, .43, .03, 1, .84], [1, .35, .32, .77, 1],
  ].map((pose, i) => [...pose, i % 2 * .5 + .003, (i >> 1) % 2 * .5 + .005, .494, .49])
  const cues = [
    [4, 54, '焼き鳥 1番', '一號，炭烤雞肉串', [.33, .49, .65, 1.14, 1.63]],
    [54, 92, 'とりめし 2番', '二號，香噴噴的雞肉飯', [1.80, 1.95, 2.11, 2.27, 2.43, 2.92]],
    [92, 141, '3はサラダで', '三號是清爽沙拉', [3.08, 3.56, 3.73, 3.89, 4.05, 4.21]],
    [141, 184, '4（よい）健康', '四，吃得健康', [4.7, 5.19, 5.35, 5.51, 5.67]],
    [184, 282, '5（いつ）もニコニコ鳥で満腹', '五，笑咪咪，吃雞吃得飽飽的', [6.16, 6.65, 6.81, 6.97, 7.13, 7.29, 7.45, 7.61, 7.77, 8.26, 8.42, 8.91]],
    [282, 315, 'イェーイ！', '耶！', [9.4, 9.61, 9.72, 9.88]],
    [315, 369, '新鮮 美味しい 楽しい', '新鮮、好吃、開心', [10.52, 10.68, 11.16, 11.325, 11.49, 11.655, 11.82, 11.98, 12.145]],
    [369, 481, 'みんなで行こう 今日も元気だ', '大家一起去吧，今天也元氣十足', [12.31, 12.8, 12.96, 13.13, 13.29, 13.45, 13.775, 14.1, 14.43, 14.76, 15.09, 15.42, 15.75]],
    [481, 510, 'コッコッ！', '咕咕！', [16.05, 16.3, 16.45, 16.72]],
    [510, 600, 'ドライブイン鳥', 'Drive-in 鳥', [17.02, 17.28, 17.57, 17.85, 18.13, 18.41, 18.69]],
  ]
  theaterFilms.tori = {
    title: 'ドライブイン鳥',
    subtitle: 'フランシュシュ　《佐賀偶像是傳奇》插曲',
    description: '傍晚，三位單車旅人循著炭火的香氣，來到一間亮著公雞招牌的小店。',
    story: true, bilingual: true, illustratedOnly: true, release: 'pv-drive-in-tori',
    audio: 'audio/drive-in-tori.mp3', seconds: 25.24, fps, cues,
    poster: ['friends', 1], panels: frames, art: { names: ['kitchen', 'friends'], frames, camera },
    chapters: [
      [0, '炭火上的一二三', '雞肉串刷上最後一層醬，雞肉飯盛進藍碗，沙拉淋上醬汁。'],
      [4.7, '今天的第一桌', '店員剛端起托盤，門外就響起三聲腳踏車鈴。'],
      [184 / fps, '聞香而來', '騎了一整天的三個朋友把車停好，掀開布簾，剛好趕上開飯。'],
      [9.4, '為今天乾杯', '三杯冰檸檬汽水碰在一起。明天還要騎多遠？先吃飽再說！'],
      [481 / fps, '誰也想加入？', '窗邊傳來兩聲咕咕。三人一轉頭，原來是招牌上的那隻公雞。'],
      [511 / fps, '路邊那盞燈', '天色暗了，屋頂的公雞亮了起來。下一次旅行，大家還約在這裡。'],
    ],
    createScene,
  }

  function createScene(canvas, film, picture) {
    const c = canvas.getContext('2d')
    const shade = c.createLinearGradient(0, 452, 0, 720)
    shade.addColorStop(0, 'rgba(9,9,22,0)')
    shade.addColorStop(1, 'rgba(9,9,22,.89)')
    function label(text, y, size, color, ratio = 0) {
      c.font = 'bold ' + size + 'px "Hiragino Sans", "PingFang TC", sans-serif'
      const width = c.measureText(text).width
      c.lineJoin = 'round'
      c.lineWidth = 7
      c.strokeStyle = 'rgba(24,13,19,.83)'
      c.strokeText(text, 640, y)
      c.fillStyle = color
      c.fillText(text, 640, y)
      if (!ratio) return
      c.save()
      c.beginPath()
      c.rect(640 - width / 2 - 2, y - size, width * ratio + 4, size * 1.35)
      c.clip()
      c.fillStyle = '#ffda65'
      c.fillText(text, 640, y)
      c.restore()
    }
    return (time, captions) => {
      c.save()
      c.scale(canvas.width / 1280, canvas.height / 720)
      c.textAlign = 'center'
      const shot = picture(c, time)
      if (!shot) { c.restore(); return }
      // Embers from the charcoal and fireflies outside share the last light of the day.
      if (shot.i === 0 || shot.i === 7) {
        const night = shot.i === 7
        c.save()
        c.globalCompositeOperation = 'lighter'
        for (let n = 1; n <= 42; n++) {
          const age = (shot.dt * (night ? .13 : .6) + n * .618) % 1
          const x = (n * 293) % 1280 + Math.sin(4 * age + n) * 36
          const y = night ? 620 - (n * 137) % 270 + Math.sin(time * 2 + n) * 23 : 640 - age * 540
          c.globalAlpha = Math.sin(age * Math.PI) ** 2 * .75
          c.fillStyle = night ? '#ffec76' : '#fa8538'
          c.shadowColor = c.fillStyle
          c.shadowBlur = 10
          c.beginPath()
          c.arc(x, y, 1 + (n % 3), 0, Math.PI * 2)
          c.fill()
        }
        c.restore()
      }
      const f = Math.floor(time * fps + .0001)
      const line = cues.find(([a, b]) => a <= f && f < b)
      if (line && captions) {
        const [, end, ja, zh, starts] = line
        const i = starts.findLastIndex(start => start <= time)
        const step = (starts[i + 1] ?? end / fps) - starts[i]
        const ratio = i < 0 ? 0 : (i + Math.min(1, (time - starts[i]) / step)) / starts.length
        c.fillStyle = shade
        c.fillRect(0, 452, 1280, 268)
        label(ja, 604, 54, '#fffdf6', ratio)
        label(zh, 670, 46, '#fff7e4')
      } else if (time >= 20) {
        c.globalAlpha = Math.min(1, (time - 20) * 2)
        c.fillStyle = shade
        c.fillRect(0, 452, 1280, 268)
        label(film.title, 602, 64, '#ffda65')
        label('フランシュシュ', 660, 32, '#fff7e4')
      }
      c.restore()
    }
  }
})()

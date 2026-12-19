// All three editions follow the same 30 fps dialogue recording.
;(() => {
  const fps = 30
  const panels = [0, 267, 514, 674, 853, 1078, 1265, 1482, 1655, 1816, 2180, 2325, 2450, 2660, 2842, 3043, 3159, 3410, 3617, 3898, 4097, 4329, 4548, 4735]
  const names = ['reunion', 'fortune', 'terms', 'rain', 'seat', 'wedding']
  const speakers = { Z: '芷萱', F: '鋒兄', P: '小企鵝' }
  const chapters = [
    ['靠窗的位子', '高中畢業二十年，芷萱重回高一的教室。有人替她留了位子。', 'school', 'FZ', 'book', '畢業二十年'],
    ['紅鸞星動', '芷萱只給紅鸞星一年。鋒兄嘴上沒答應，手倒是先動了。', 'school', 'FZ', 'letter', '最長一年'],
    ['偏財運', '夜市裡，鋒兄的好運跟芷萱的紅鸞星一樣有期限。', 'night', 'FZ', 'coins', '星期五的夜市'],
    ['兩條地瓜', '芷萱把大條的留給鋒兄的女兒。他想好那兩百元要怎麼花了。', 'city', 'FZ', 'rings', '真愛的證據'],
    ['未婚妻的期限', '訂婚隔天，鋒兄攤開月曆。要考慮孩子，結婚先緩七年，婚約卻能提前解除。', 'room', 'FZ', 'plan', '最長七年'],
    ['下禮拜呢', '大人排了七年的計畫，小企鵝卻只想知道，下週的表演誰會來看。', 'room', 'FPZ', 'mic', '女兒的問題'],
    ['訂婚第七天', '下大雨的那天，鋒兄先開了口。芷萱問他，到底問過誰的意見。', 'night', 'FZ', 'drink', '提前退婚'],
    ['一張票', '戒指留在桌上。芷萱走出門，身後傳來小企鵝的聲音。', 'city', 'ZP', 'letter', '雨中的邀請'],
    ['第一排', '畫裡三個人牽著手。小企鵝說，這次是她自己想請芷萱來。', 'garden', 'ZP', 'palette', '我幫妳留了位子'],
    ['從頭追起', '鋒兄重新約芷萱吃地瓜。表演那天，換芷萱主動伸手。', 'stage', 'FPZ', 'mic', '星期五見'],
    ['一年後', '紅鸞星和偏財運都到期了。兩個人卻一起走進戶政事務所。', 'civic', 'FZ', 'stamp', '結婚登記'],
    ['誰是拖油瓶', '婚禮上，小企鵝搶先宣布，媽媽是她先訂的。那新郎坐哪裡？', 'garden', 'FPZ', 'camera', '一家三口'],
  ].map((scene, i) => [panels[i * 2] / fps, ...scene])

  const cues = [
    [94, 187, '高中畢業二十年，我回到高一的教室。', '', 'Z'],
    [195, 258, '靠窗那個位子，還空著。', '', 'Z'],
    [272, 363, '芷萱，這邊！我幫妳留了位子。', '', 'F'],
    [371, 505, '我叫芷萱。這個人，是我高一的同班同學，鋒兄。', '', 'Z'],
    [519, 614, '鋒兄，我紅鸞星動了。最長一年。', '', 'Z'],
    [622, 665, '你要不要跟我交往？', '', 'Z'],
    [679, 749, '我心想，我看這個女人瘋了吧！', '', 'F'],
    [757, 839, '那你幹嘛，把兩張桌子併在一起？', '', 'Z'],
    [865, 962, '後來，每個星期五，我們都去逛夜市。', '', 'Z'],
    [970, 1069, '算命的說，我偏財運亨通，最長也是一年！', '', 'F'],
    [1083, 1185, '中了！芷萱，妳看，我中了！', '', 'F'],
    [1193, 1208, '多少？', '', 'Z'],
    [1222, 1243, '兩百。', '', 'F'],
    [1270, 1393, '那就買兩條烤地瓜吧。大的那條，留給你女兒。', '', 'Z'],
    [1401, 1465, '我看這個女人，是真愛。', '', 'F'],
    [1487, 1549, '芷萱，妳願意跟我訂婚嗎？', '', 'F'],
    [1557, 1636, '好啊。地瓜先拿好，別掉了！', '', 'Z'],
    [1667, 1743, '訂婚隔天，他攤開一本月曆。', '', 'Z'],
    [1751, 1807, '結婚嘛，先緩七年。', '', 'F'],
    [1821, 1923, '七年？我的紅鸞星，明年就下班了耶！', '', 'Z'],
    [1931, 2028, '得考慮小孩。除非有別的充分理由。', '', 'F'],
    [2036, 2171, '未婚妻，最長七年。看情況，可以提前退婚。', '', 'F'],
    [2185, 2309, '爸爸，那我下禮拜的表演，阿姨還能來嗎？', '', 'P'],
    [2330, 2423, '他排得出七年，我卻答不出下禮拜。', '', 'Z'],
    [2462, 2577, '沒等到第七年。訂婚第七天，下了場大雨。', '', 'Z'],
    [2585, 2635, '芷萱，我們退婚吧。', '', 'F'],
    [2665, 2757, '我怕女兒捨不得妳。也怕妳等不起。', '', 'F'],
    [2765, 2833, '你問過她嗎？你問過我嗎？', '', 'Z'],
    [2847, 2930, '我把戒指放回盒子，起身就走。', '', 'Z'],
    [2944, 3023, '他留了二十年的位子，我不坐了。', '', 'Z'],
    [3048, 3141, '芷萱阿姨，等一下！妳的票！', '', 'P'],
    [3171, 3277, '她遞給我一張畫。三個人，手牽著手。', '', 'Z'],
    [3285, 3401, '第一排，爸爸旁邊。我幫妳留了位子。', '', 'P'],
    [3415, 3505, '可是，我已經不是妳爸爸的未婚妻了。', '', 'Z'],
    [3513, 3594, '我知道啊。是我請妳來的。', '', 'P'],
    [3622, 3721, '對不起。我老是替妳們兩個做決定。', '', 'F'],
    [3729, 3774, '可以讓我從頭追妳嗎？', '', 'F'],
    [3782, 3879, '可以。星期五，烤地瓜。你請。', '', 'Z'],
    [3903, 4019, '那天，我坐在第一排。他連我的手都不敢牽。', '', 'Z'],
    [4027, 4080, '這回，我先牽了他。', '', 'Z'],
    [4109, 4217, '一年後，紅鸞星下班了，偏財運也沒了。', '', 'Z'],
    [4225, 4320, '我們倒是去戶政事務所，登記結婚了。', '', 'Z'],
    [4334, 4412, '被高一同班同學未婚夫退婚的我，', '', 'Z'],
    [4420, 4534, '華麗轉身，成功結婚，變成拖油瓶的繼母！', '', 'Z'],
    [4553, 4613, '等等，誰是拖油瓶？', '', 'F'],
    [4621, 4703, '爸爸呀！媽媽是我先訂的！', '', 'P'],
    [4740, 4820, '你問我，男主角是同一個人嗎？', '', 'Z'],
    [4828, 4947, '當然。這一次，是我們倆，幫他留了位子。', '', 'Z'],
  ]
  // Focus points and zoom endpoints in each of the four panels per sheet.
  const camera = [
    [.58, .52, 1, .82], [.36, .34, .85, 1], [.55, .31, 1, .81], [.51, .55, .84, 1],
    [.45, .36, 1, .87], [.53, .57, .81, 1], [.62, .47, 1, .82], [.51, .48, .86, 1],
    [.55, .56, .86, 1], [.54, .37, 1, .79], [.48, .39, 1, .86], [.55, .32, .83, 1],
    [.5, .33, 1, .87], [.42, .34, .91, .75], [.51, .5, .77, 1], [.58, .38, 1, .9],
    [.56, .55, 1, .78], [.5, .42, .82, 1], [.48, .33, 1, .85], [.48, .62, .82, 1],
    [.55, .5, 1, .86], [.5, .28, .85, 1], [.48, .48, 1, .9], [.5, .37, .82, 1],
  ].map(([x, y, from, to], i) => [
    i >> 2, x, y, from, to, .5 * (i % 2) + .006, .5 * ((i >> 1) % 2) + .006, .488, .488,
  ])

  // Movement in front of the illustrations stays on the audio clock, including after seeks.
  function drawDialogue(c, t, frame, shot, cc, illustrated) {
    const { sin, cos, min, max } = Math
    const clamp = x => max(0, min(1, x))
    const remaining = this.seconds - t
    const cue = cues.find(([a, b]) => frame >= a && frame < b)
    const title = illustrated && (t < 3.1 || frame > cues.at(-1)[1])
    c.save()
    if (illustrated && shot >= 12 && shot <= 15) {
      c.strokeStyle = '#cae5ff44'
      c.lineWidth = 1.6
      c.beginPath()
      for (let i = 0; i < 115; i++) {
        const y = (t * (590 + i % 5 * 136) + i * 137.5) % 810 - 45
        const x = (i * 743.8) % 1480 - y * .22
        if (shot !== 15 && x > 270 && x < 1010) continue
        c.moveTo(x, y)
        c.lineTo(x - 4, y + 18)
      }
      c.stroke()
    } else if (illustrated) {
      const confetti = shot >= 21
      for (let i = 0; i < 30; i++) {
        const fall = confetti ? 55 + i % 4 * 12 : -11 - i % 4 * 3
        const x = (83 + i * 479.3 + sin(t * .91 + i) * 50) % 1360 - 40
        const y = (i * 143.1 + fall * t + 16000) % 800 - 40
        c.fillStyle = confetti && i % 2 ? '#ffb8b2' : '#ffde99'
        c.globalAlpha = (.43 + .34 * sin(t * 2 + i)) * (x > 300 && x < 980 ? .43 : 1)
        const r = confetti ? 5 + i % 5 : 1.5 + i % 3
        c.beginPath()
        c.ellipse(x, y, r, confetti ? r * (.32 + .24 * cos(i + t * 3)) : r, t + i, 0, 2 * Math.PI)
        c.fill()
      }
    }
    c.globalAlpha = 1
    if (title || (cc && (illustrated || cue))) {
      const shade = c.createLinearGradient(0, title ? 135 : 449, 0, 720)
      shade.addColorStop(0, '#170e2000')
      shade.addColorStop(.64, '#140d23ac')
      shade.addColorStop(1, '#100a19ed')
      c.fillStyle = shade
      c.fillRect(0, 0, 1280, 720)
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.shadowColor = '#1e0916'
      c.shadowBlur = 6
      c.shadowOffsetY = 2
      if (title) {
        const opening = t < 3.1
        const progress = opening ? t : (frame - cues.at(-1)[1]) / fps
        c.globalAlpha = clamp(progress * 2.3) * (opening ? clamp((3.1 - t) * 2.8) : 1)
        c.translate(640, (opening ? 490 : 602) + 22 * (1 - clamp(progress)) ** 2)
        if (!opening) c.scale(.77, .77)
        c.font = '600 25px "PingFang TC", sans-serif'
        c.fillStyle = '#ffdfa3'
        c.fillText(opening ? '鋒  兄  劇  場' : '劇　終', 0, -105)
        c.font = 'bold 116px "Songti TC", "PingFang TC", serif'
        c.fillStyle = '#fff7e6'
        c.fillText(this.title, 0, -5)
        // A red thread meets a pair of rings under the title.
        c.strokeStyle = '#ff796b'
        c.lineWidth = 3
        c.beginPath()
        c.moveTo(-326, 97)
        c.bezierCurveTo(-245, 51, -149, 138, -18, 85)
        c.moveTo(18, 85)
        c.bezierCurveTo(138, 121, 238, 56, 326, 94)
        c.stroke()
        c.strokeStyle = '#ffe0a5'
        for (const side of [-1, 1]) {
          c.beginPath()
          c.arc(side * 10, 85, 16, 0, 2 * Math.PI)
          c.stroke()
        }
      } else if (cue) {
        const who = cue[4]
        c.fillStyle = { Z: '#ffb9c3', F: '#9ee9fe', P: '#ffdc86' }[who]
        c.font = '600 29px "PingFang TC", sans-serif'
        c.fillText(speakers[who], 640, 570)
        c.fillStyle = '#fffbef'
        c.font = '600 46px "PingFang TC", sans-serif'
        c.fillText(cue[2], 640, 634, 1160)
      }
    }
    c.restore()
    if (remaining < .8) {
      c.save()
      c.fillStyle = '#130e1c'
      c.globalAlpha = 1 - clamp(remaining / .8)
      c.fillRect(0, 0, 1280, 720)
      c.restore()
    }
  }

  theaterFilms.engagement = {
    title: '退婚流',
    story: true,
    subtitle: '芷萱、鋒兄與小企鵝　國語配音',
    description: '說好最長七年的婚約，第七天就退了。再見面時，女兒遞給我一張第一排的票。',
    release: 'pv-feng-engagement-2026-12-19',
    poster: ['reunion', 2],
    preview: 1.5,
    seconds: 5042 / fps,
    fps, bpm: 108, panels, chapters, cues, speakers, drawDialogue,
    art: { names, frames: panels, camera },
  }
})()

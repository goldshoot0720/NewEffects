// All three editions follow the same 30 fps dialogue recording.
;(() => {
  const fps = 30
  const repeatDelay = 844 // Repeat the entire exchange when Feng reaches Class Nine.
  // Only the original night market visit pauses for Feng's inner monologue.
  const thoughtPause = 120
  const replayStart = 7585
  const openingPanels = [0, 267, 496, 639, 880, 1078, 1265, 1474, 1647, 1808]
  // In 2027, go straight from the question to the answer, and from the
  // sweet potatoes to the proposal. Leave six and eight frames between lines.
  function replayFrame(frame) {
    const afterQuestion = Math.min(64, Math.max(0, frame - 637))
    const afterGift = Math.min(86, Math.max(0, frame - 1393))
    return replayStart + frame - afterQuestion - afterGift
  }
  const panels = [
    ...openingPanels.map(frame => frame >= openingPanels[6] ? frame + thoughtPause : frame),
    2320, 2489, 2622, 2824, 3000, 3214, 3353, 3531, 3731, 3888, 4099, 4435, 4741, 4998, 5210, 5475, 5673, 6032, 6206, 6455, 6675, 6866, 7165, 7431,
    ...openingPanels.map(replayFrame),
    9635, 9950, 10322, 10635, 10961, 11211, 11365, 11618, 11864, 12146, 12277, 12358,
    12496, 12570, 12685, 12775,
    12867, 13002,
  ]
  panels.push(...panels.slice(54, 60).map(frame => frame + repeatDelay), 13713, 13868)
  const names = ['reunion', 'fortune', 'terms', 'rain', 'family', 'seat', 'promise', 'wedding', 'rewind', 'together', 'graduation', 'answer', 'desks', 'windfall', 'encounter', 'arrival', 'sigh', 'guests']
  const speakers = { Z: '芷萱', F: '鋒兄', P: '小企鵝', J: '江同學', W: '另一個女人', N: '旁白' }
  const openingChapters = [
    ['靠窗的位子', '高中畢業二十年，芷萱重回高一的教室。有人替她留了位子。', 'school', 'FZ', 'book', '畢業二十年'],
    ['紅鸞星動', '芷萱只給紅鸞星一年。她問鋒兄要不要交往，鋒兄把答案交給了偏財運。', 'school', 'FZ', 'letter', '最長一年'],
    ['偏財運', '夜市裡，鋒兄的好運跟芷萱的紅鸞星一樣有期限。', 'night', 'FZ', 'coins', '星期五的夜市'],
    ['兩條地瓜', '鋒兄連續中獎三次，每次十五萬元。芷萱只買了兩條烤地瓜，把大條的留給他。他手裡還藏著一個小盒子。', 'city', 'FZ', 'rings', '真愛的證據'],
    ['未婚妻的期限', '鋒兄圈起了 2027 年 13 月 32 日。兩人約好，婚約最長七年，有了孩子或其他充分理由就提早結婚。', 'room', 'FZ', 'calendar', '最長七年'],
  ]
  const chapters = [
    ...openingChapters,
    ['一雙小鞋', '訂婚第一年買的小鞋，到了第六年，鞋底還跟新的一樣。', 'room', 'FZ', 'shoes', '第一年到第六年'],
    ['訂婚第七年', '七年了，兩人始終未能生育。鋒兄想當爸爸，在雨夜向芷萱提出退婚。', 'night', 'FZ', 'drink', '七年之約'],
    ['戒指留下了', '芷萱以為兩個人也能成家。她放下戒指，獨自走進雨裡。', 'city', 'Z', 'rings', '雨夜的決定'],
    ['後來的她', '退婚後，鋒兄和一位印尼籍女子生了女兒。女兒還沒滿周歲，生母便獨自回到了印尼。', 'room', 'F', 'house', '退婚以後'],
    ['父女倆', '從半夜餵奶到早上綁鞋帶，鋒兄獨自把女兒帶到上幼稚園。', 'room', 'FP', 'shoes', '爸爸學綁鞋帶'],
    ['多畫一個人', '芷萱在母校園遊會遇見鋒兄和小企鵝。小企鵝拿起蠟筆，在畫裡添上了芷萱。', 'garden', 'ZP', 'palette', '園遊會重逢'],
    ['第一排', '鋒兄向芷萱道歉。表演那天，她坐上小企鵝留給她的位子。', 'stage', 'FPZ', 'mic', '換我牽你的手'],
    ['明天的便當', '一起過了一年平凡的日子。這一次，提出結婚的人是芷萱。', 'room', 'FPZ', 'house', '記得小番茄'],
    ['我願意當繼母', '芷萱願意當繼母，和鋒兄一起養大女兒。聽到她的心意，鋒兄答應結婚。', 'room', 'FZ', 'shoes', '一起把她養大'],
    ['同一個新郎', '紅鸞星和偏財運都到期了。當年退婚的兩個人，終於走進戶政事務所。', 'civic', 'FZ', 'stamp', '結婚登記'],
    ['幫他留了位子', '從前替芷萱留位子的父女，今天換了隊伍。母女倆招手，讓鋒兄坐到中間。', 'garden', 'FPZ', 'camera', '本篇結局'],
    ['平行時空', '芷萱一轉婚戒，花瓣飛回樹上，月曆也開始倒著翻。', 'night', 'Z', 'rings', '婚戒倒轉'],
    ['回到 2027 年', ...openingChapters[0].slice(1)],
    ...openingChapters.slice(1),
    ['七年之內', '這回訂婚才到第三年，芷萱就帶回了超音波照片。鋒兄一口答應結婚。', 'room', 'FZ', 'shoes', '訂婚第三年'],
    ['多一張桌子', '婚禮後，芷萱認出了擦肩而過的白髮女子。她輕聲說了句「祝兩位幸福」。後來小企鵝出生，靠窗的兩張桌子得再加一張了。', 'garden', 'WFZ', 'house', '寶寶出生'],
    ['小企鵝的全家福', '小企鵝還是穿著那件企鵝外套。這回，她把畫交給親生媽媽芷萱，還替她留了第一排的位子。', 'garden', 'FPZ', 'palette', '我們的女兒'],
    ['坐我們中間', '便當裡還是要有小番茄。爸爸又找不到位子，母女倆一起招手，叫他坐到中間。', 'room', 'FPZ', 'house', '一家三口'],
    ['回到 2007 年', '婚戒再轉一圈。高中畢業前夕，芷萱連紀念冊都沒拿就往九班跑。', 'school', 'Z', 'rings', '畢業前夕'],
    ['九班一號', '江同學從畢業紀念冊前抬起頭，聽見芷萱一口氣喊出了整整二十年的委屈。', 'school', 'ZJ', 'book', '江同學'],
    ['妳到底是誰？', '江同學指了指自己，疑惑地問起眼前這個女孩的身分。', 'school', 'ZJ', 'book', '九班教室'],
    ['未來的未婚妻', '芷萱亮出戒指。這回，輪到江同學說不出話了。', 'school', 'ZJ', 'rings', '鋒兄的初戀'],
    ['鋒兄也來了', '鋒兄也跑到了九班，正好撞見芷萱對江同學大小聲。芷萱豎起一根手指，要再說一遍。', 'school', 'FZJ', 'book', '九班門口'],
    ['我再說一遍', '當著鋒兄的面，芷萱從「九班一號，江同學！」開始重說。', 'school', 'ZJ', 'book', '九班一號'],
    ['當著他的面', '江同學問她是誰。芷萱挺起胸膛，報上了自己的名字。', 'school', 'ZJ', 'book', '同班同學'],
    ['未婚妻與初戀', '芷萱再度舉起戴著戒指的手，這次鋒兄就在旁邊。', 'school', 'ZJ', 'rings', '那枚戒指'],
    ['要等到 2027 年嗎？', '鋒兄攔在兩人中間。芷萱失望地放下手，低頭看著那枚戒指。', 'school', 'JFZ', 'rings', '畢業前夕'],
  ].map((scene, i) => [panels[i * 2] / fps, ...scene])

  const openingCues = [
    [94, 187, '高中畢業二十年，我回到高一的教室。', '', 'Z'],
    [195, 258, '靠窗那個位子，還空著。', '', 'Z'],
    [272, 363, '芷萱，這邊！我幫妳留了位子。', '', 'F'],
    [371, 490, '我叫芷萱。這個人，是我高一的同班同學，鋒兄。', '', 'Z'],
    [499, 583, '鋒兄，我紅鸞星動了。最長一年。', '', 'Z'],
    [589, 631, '你要不要跟我交往？', '', 'Z'],
    [642, 693, '我看這個女人瘋了吧！', '鋒兄（心裡話）', 'F'],
    [701, 770, '我看還是交由偏財運來決定吧。', '', 'F'],
    [777, 876, '比起偏財運，那你幹嘛把兩張桌子併在一起？', '', 'Z'],
    [884, 972, '後來，每個星期五，我們都去逛夜市。', '', 'Z'],
    [978, 1069, '算命的說，我偏財運亨通，最長也是一年！', '', 'F'],
    [1083, 1129, '芷萱，我又中了！', '', 'F'],
    [1143, 1158, '多少？', '', 'Z'],
    [1173, 1249, '我連續中了三次，每次十五萬！', '', 'F'],
    [1270, 1385, '那就買兩條烤地瓜吧。大的給你，我吃小的。', '', 'Z'],
    [1393, 1457, '我看這個女人，是真愛。', '鋒兄（心裡話）', 'F'],
    [1479, 1541, '芷萱，妳願意跟我訂婚嗎？', '', 'F'],
    [1549, 1628, '好啊。地瓜先拿好，別掉了！', '', 'Z'],
    [1659, 1735, '訂婚隔天，他攤開一本月曆。', '', 'Z'],
    [1743, 1799, '結婚嘛，先緩七年。', '', 'F'],
    [1813, 1915, '七年？我的紅鸞星，明年就下班了耶！', '', 'Z'],
    [1923, 2037, '有了孩子，或是有別的充分理由，就提早結婚。', '', 'F'],
    [2045, 2180, '未婚妻，最長七年。看情況，可以提前退婚。', '', 'F'],
  ]
  const cues = [
    ...openingCues.slice(0, 13),
    [1165, 1280, '真是太神奇了！莫非芷萱對我帶財？', '鋒兄（心裡話）', 'F'],
    ...openingCues.slice(13).map(([a, b, ...line]) => [a + thoughtPause, b + thoughtPause, ...line]),
    [2325, 2398, '第一年，我們買了一雙小鞋。', '', 'Z'],
    [2413, 2468, '這麼小一雙，穿得下嗎？', '', 'F'],
    [2494, 2595, '第六年了。那雙鞋，鞋底還是新的。', '', 'Z'],
    [2634, 2731, '訂婚第七年，我們一直沒能生出孩子。', '', 'Z'],
    [2748, 2803, '那天，下了好大的雨。', '', 'Z'],
    [2829, 2890, '芷萱，我還是想當爸爸。', '', 'F'],
    [2913, 2979, '七年了。我們退婚吧。', '', 'F'],
    [3005, 3072, '我以為，你想跟我有個家。', '', 'Z'],
    [3080, 3185, '原來，少了孩子，兩個人就不算家了。', '', 'Z'],
    [3219, 3312, '我把戒指放回盒子，自己走回了家。', '', 'Z'],
    [3365, 3447, '退婚後，我和一位印尼籍女子交往。', '', 'F'],
    [3455, 3526, '後來，我們生了一個女兒。', '', 'F'],
    [3534, 3650, '女兒還沒滿周歲，她媽媽就獨自回到了印尼。', '', 'F'],
    [3656, 3725, '拉著行李箱，一去就沒回來。', '', 'F'],
    [3736, 3869, '我總算當上爸爸了。可是一到半夜，她哭，我也哭。', '', 'F'],
    [3893, 3993, '一個人帶她到上幼稚園，總算學會綁鞋帶了。', '', 'F'],
    [4001, 4063, '爸爸，是我教你的耶！', '', 'P'],
    [4111, 4197, '再見到鋒兄，是在母校的園遊會。', '', 'Z'],
    [4205, 4324, '他女兒拿起蠟筆，在全家福裡，多畫了一個人。', '', 'Z'],
    [4332, 4426, '這是爸爸，這是我。這個是妳！', '', 'P'],
    [4440, 4566, '後來，我們常常見面。她還邀請我去看她表演。', '', 'Z'],
    [4574, 4727, '芷萱阿姨，第一排，爸爸旁邊。我幫妳留了位子。', '', 'P'],
    [4746, 4842, '芷萱，當年是我傷了妳。對不起。', '', 'F'],
    [4850, 4979, '鋒兄，花我收了。我的位子，你可別給別人坐。', '', 'Z'],
    [5003, 5119, '那天，我坐在第一排。他連我的手都不敢牽。', '', 'Z'],
    [5134, 5187, '這回，我先牽了他。', '', 'Z'],
    [5222, 5334, '接下來這一年，我陪她上學，聽她說心事。', '', 'Z'],
    [5342, 5453, '阿姨，明天的便當，還要有小番茄喔！', '', 'P'],
    [5480, 5531, '鋒兄，我們結婚吧。', '', 'Z'],
    [5539, 5641, '妳想清楚。我還帶著一個拖油瓶。', '', 'F'],
    [5678, 5819, '我想得很清楚。我願意當她的繼母，和你一起把她養大。', '', 'Z'],
    [5834, 5995, '從前那雙鞋，她早就穿不下了。明天，咱們帶她去買新的。', '', 'Z'],
    [6037, 6178, '芷萱，妳願意跟我一起養她，那我答應妳。我們結婚。', '', 'F'],
    [6218, 6342, '當年的紅鸞星，早就下班了。偏財運，也沒了。', '', 'Z'],
    [6350, 6446, '我們終於去戶政事務所，登記結婚了。', '', 'Z'],
    [6460, 6538, '被高一同班同學未婚夫退婚的我，', '', 'Z'],
    [6546, 6660, '華麗轉身，成功結婚，變成拖油瓶的繼母！', '', 'Z'],
    [6680, 6765, '媽媽，爸爸還在找位子耶！', '', 'P'],
    [6773, 6841, '快叫他過來，坐我們中間！', '', 'Z'],
    [6871, 6951, '你問我，男主角是同一個人嗎？！', '', 'Z'],
    [6959, 7078, '當然。這一次，是我們倆，幫他留了位子。', '', 'Z'],
    [7249, 7322, '婚禮那天，我轉了一下戒指。', '', 'Z'],
    [7330, 7409, '奇怪，花瓣怎麼往天上飛了？', '', 'Z'],
    [7436, 7566, '我再轉一圈。那七年的月曆，一頁一頁，倒著翻。', '', 'Z'],
    [7597, 7659, '2027 年，我回來了！', '', 'Z'],
    ...openingCues.filter(cue => !cue[3]).map(([a, b, ...line]) => [replayFrame(a), replayFrame(b), ...line]),
    [9647, 9720, '第一年，我們買了一雙小鞋。', '', 'Z'],
    [9758, 9855, '訂婚第三年，我把超音波照片遞給他。', '', 'Z'],
    [9863, 9926, '鋒兄，咱們做人成功啦！', '', 'Z'],
    [9955, 10012, '這、這是我們的孩子？', '', 'F'],
    [10020, 10155, '對啊。那雙小鞋，總算有人穿了。你還要我等嗎？', '', 'Z'],
    [10169, 10293, '不等了！芷萱，我答應妳。我們結婚！', '', 'F'],
    [10327, 10447, '這個時空，我沒被退婚，也沒當上拖油瓶的繼母。', '', 'Z'],
    [10451, 10486, '至於另一個女人……', '', 'Z'],
    [10488, 10533, '祝兩位幸福。', '', 'W'],
    [10535, 10575, '她漂亮嗎？', '', 'Z'],
    [10577, 10622, '沒有妳漂亮。', '', 'F'],
    [10639, 10723, '我生下了小企鵝，成了她的親媽。', '', 'Z'],
    [10736, 10815, '芷萱，妳看，鞋子剛剛好。', '', 'F'],
    [10833, 10940, '靠窗那兩張桌子，現在，得再加一張了。', '', 'Z'],
    [10968, 11095, '幾年後，我們的女兒小企鵝，又畫了這張全家福。', '', 'Z'],
    [11105, 11199, '這是爸爸，這是我。這個是妳！', '', 'P'],
    [11218, 11353, '媽媽，第一排，爸爸旁邊。我幫妳留了位子。', '', 'P'],
    [11372, 11484, '接下來這一年，我陪她上學，聽她說心事。', '', 'Z'],
    [11494, 11606, '媽媽，明天的便當，還要有小番茄喔！', '', 'P'],
    [11625, 11710, '媽媽，爸爸還在找位子耶！', '', 'P'],
    [11720, 11788, '快叫他過來，坐我們中間！', '', 'Z'],
    [11948, 12002, '戒指，又轉了一圈。', '', 'Z'],
    [12010, 12128, '2007 年？這回，竟然是高中畢業前夕！', '', 'Z'],
    [12151, 12253, '我連畢業紀念冊都沒拿，拔腿就往九班跑。', '', 'Z'],
    [12282, 12334, '九班一號，江同學！', '', 'Z'],
    [12363, 12485, '當初要是如果沒有妳，老娘就不需要等到 2027 年！', '', 'Z'],
    [12504, 12563, '妳到底是誰？', '', 'J'],
    [12575, 12681, '我可是鋒兄的高一同班同學芷萱，', '', 'Z'],
    [12689, 12771, '同時也是鋒兄未來的未婚妻。', '', 'Z'],
    [12780, 12860, '而妳只不過是鋒兄的初戀而已。', '', 'Z'],
  ]
  cues.push(
    [12872, 12996, '鋒兄也跑到了九班，正好撞見芷萱對江同學大小聲。', '', 'N'],
    [13005, 13062, '妳是在大聲什麼啦？', '', 'F'],
    [13072, 13111, '我再說一遍！', '', 'Z'],
    ...cues.slice(114, 120).map(([a, b, ...line]) => [a + repeatDelay, b + repeatDelay, ...line]),
    [13718, 13830, '什麼未婚妻、初戀、2027 年？\n妳到底是在自說自話什麼？', '', 'F'],
    [13834, 13894, '反正輪不到妳芷萱插手！', '', 'F'],
    [13900, 14005, '難道要等到 2027 年，我才能當他的未婚妻……？', '', 'Z'],
  )
  // Focus points and zoom endpoints in each of the four panels per sheet.
  const camera = [
    [.58, .52, 1, .82], [.36, .34, .85, 1], [.55, .31, 1, .81], [.51, .55, .84, 1],
    [.45, .36, 1, .87], [.53, .57, .81, 1], [.62, .47, 1, .82], [.51, .48, .86, 1],
    // Keep the circled 32 to the left of the speaker's name in both timelines.
    [.55, .56, .86, 1], [.99, .98, .855, .82], [.48, .39, 1, .86], [.55, .32, .83, 1],
    [.5, .33, 1, .87], [.42, .34, .91, .75], [.51, .5, .77, 1], [.58, .38, 1, .9],
    [.54, .55, 1, .86], [.68, .44, .86, 1], [.43, .52, 1, .8], [.64, .58, .8, 1],
    [.56, .55, 1, .78], [.5, .42, .82, 1], [.48, .33, 1, .85], [.48, .62, .82, 1],
    [.52, .43, 1, .86], [.47, .38, .86, 1], [.44, .38, 1, .81], [.56, .38, .82, 1],
    [.55, .5, 1, .86], [.5, .28, .85, 1], [.48, .48, 1, .9], [.5, .37, .82, 1],
    [.59, .39, 1, .8], [.5, .37, 1, .6], [.56, .4, .78, 1], [.58, .28, 1, .91],
    [.51, .38, 1, .84], [.5, .64, .84, 1], [.48, .31, 1, .85], [.5, .45, .78, 1],
    [.51, .48, 1, .78], [.47, .37, .86, 1], [.5, .32, 1, .86], [.5, .34, .79, 1],
    [.65, .36, 1, .84], [.47, .36, .9, 1], [.63, .41, 1, .85], [.55, .37, .87, 1],
  ].map(([x, y, from, to], i) => [
    i >> 2, x, y, from, to, .5 * (i % 2) + .006, .5 * ((i >> 1) % 2) + .006, .488, .488,
  ])

  // Replay the original shots through the engagement. The first divergence is the ultrasound.
  camera.splice(34, 2, ...camera.slice(0, 10))
  camera.splice(48, 0, camera[20], camera[21], camera[24], camera[31])

  // The picture edition and the comic share these extra cuts. Keep the stage
  // clock independent so character blocking and scene effects keep their timing.
  function detail(sheet, cell, x, y, from = 1, to = .91) {
    return [names.indexOf(sheet), x, y, from, to,
      .5 * (cell % 2) + .006, .5 * Math.floor(cell / 2) + .006, .488, .488]
  }
  camera.push(
    detail('arrival', 0, .44, .42), detail('arrival', 2, .36, .4),
    ...camera.slice(54, 60),
    detail('sigh', 0, .4, .38), detail('sigh', 2, .54, .63, .94, 1),
  )
  const coin = detail('desks', 0, .49, .41)
  const reaction = detail('desks', 1, .43, .34, .96, 1)
  const slide = detail('desks', 2, .4, .69)
  const seam = detail('desks', 3, .62, .46, .93, 1)
  const ticket = detail('windfall', 0, .47, .38)
  const glance = detail('windfall', 1, .51, .38)
  const gift = detail('windfall', 2, .47, .55, .92, 1)
  const box = detail('windfall', 3, .45, .5)
  const shots = new Map(panels.map((frame, i) => [frame, camera[i]]))
  function insert(start, ...cuts) {
    for (const [offset, view] of cuts) shots.set(start + offset, view)
  }
  // He thinks before answering. In 2027, show the coin as soon as he answers.
  insert(0, [openingPanels[3], reaction], [701, coin], [777, slide], [819, seam])
  insert(0, [panels[37], coin], [replayFrame(777), slide], [replayFrame(819), seam])
  insert(0, [panels[5], ticket], [1165, glance], [1293, camera[5]], [1440, gift], [1513, box])
  insert(0, [panels[39], ticket], [replayFrame(1173), camera[5]], [replayFrame(1308), gift], [replayFrame(1354), box])
  // Both first years begin with the same shoes. The ultrasound belongs to year three.
  insert(0, [panels[44], camera[10]], [cues[91][0], camera[44]])
  // After the wedding, catch the passerby and then cut back to the newlyweds.
  insert(0,
    [cues[97][0], detail('encounter', 0, .64, .42)],
    [cues[98][0], detail('encounter', 1, .55, .4, .95, 1)],
    [cues[99][0], detail('encounter', 2, .53, .42)],
    [cues[100][0], detail('encounter', 3, .47, .39)])
  insert(0,
    [12927, detail('arrival', 1, .66, .47, .93, 1)],
    [cues[122][0], detail('arrival', 3, .52, .44)],
    // Cut to the three classmates on the second question, before Feng steps in.
    [13787, detail('sigh', 1, .59, .47, .94, 1)],
    [cues[131][0], detail('sigh', 3, .44, .5, 1, .87)])
  const cuts = [...shots.keys()].sort((a, b) => a - b)

  // The album shows each illustration once, even if the dialogue was replayed.
  // The title is read only once. Keep the source edit and the 2027 replay
  // relative to the classroom, then translate them to the playback clock.
  const introFrames = 8 * fps
  const storyFrame = frame => frame + introFrames
  const fromStart = frame => frame === 0 ? 0 : storyFrame(frame)
  // Keep the comic panels and the credits album tied to the original narration.
  // Only the film cuts away to classmates, shoppers and guests.
  const sequence = frames => ({ names, frames: frames.map(fromStart), camera: frames.map(frame => shots.get(frame)) })
  const art = sequence(cuts)
  insert(0,
    [184, detail('guests', 0, .5, .45)],
    [995, detail('guests', 1, .5, .43)],
    [5061, detail('guests', 2, .5, .43)],
    [5134, camera[23]],
    [6769, detail('guests', 3, .5, .42)])
  const movieArt = sequence([...shots.keys()].sort((a, b) => a - b))
  const openingEnd = storyFrame(cues[0][0]) - 1
  const longTitle = ['被高一同班同學未婚夫退婚的我，', '華麗轉身成功結婚變成拖油瓶的繼母，', '男主角是同一人物？！']
  const credits = {
    subtitle: [longTitle[0], longTitle[1] + longTitle[2]],
    start: storyFrame(14130), step: fps * 1.5, title: '退婚流', writer: '編劇　鋒兄', production: '使用 GPT-6.3 Astra 製作影片',
    castHeading: '演員表',
    cast: ['鋒兄', '芷萱', '小企鵝', '另一個女人', '江同學', '旁白'],
    images: cuts.map(frame => shots.get(frame)).filter((shot, i, all) => all.indexOf(shot) === i)
      .map(([sheet, , , , , ...crop]) => [sheet, ...crop]),
  }
  const frames = credits.start + Math.ceil(credits.images.length / 2) * credits.step
  // Switch the text halfway through the album without interrupting a photo pair.
  credits.castEnd = Math.round((credits.start + frames) / 2)
  for (const chapter of chapters) chapter[0] = fromStart(Math.round(chapter[0] * fps)) / fps
  chapters.push([credits.start / fps, '片尾曲', '〈幫妳留了位子〉　編劇　鋒兄。使用 GPT-6.3 Astra 製作影片。', 'school', 'Z', 'rings', '幫妳留了位子'])

  // Canvas playback and both offline Canvas editions use the same album clock.
  function drawCredits(canvas, frame, read, curtainCall) {
    const { credits } = this
    const frames = Math.round(this.seconds * this.fps)
    const { start, step, images, title, writer, production } = credits
    const elapsed = Math.min(frames - 1, frame) - start
    const page = Math.floor(elapsed / step)
    const pair = images.slice(page * 2, page * 2 + 2)
    const c = canvas.getContext('2d')
    c.save()
    c.setTransform(canvas.width / 1280, 0, 0, canvas.height / 720, 0, 0)
    const dusk = c.createLinearGradient(0, 0, 0, 720)
    dusk.addColorStop(0, '#382033')
    dusk.addColorStop(1, '#110f20')
    c.fillStyle = dusk
    c.fillRect(0, 0, 1280, 720)
    for (let i = 0; i < 52; i++) {
      const y = (i * 271 + 1440 - elapsed * (.13 + i % 5 * .08)) % 720
      c.fillStyle = i % 3 ? '#fff0bd42' : '#ffb7a962'
      c.beginPath()
      c.arc((i * 353 + 24) % 1280, y, 1 + .5 * (i % 4), 0, 2 * Math.PI)
      c.fill()
    }
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#fff2d9'
    c.font = 'bold 56px "Songti TC", "PingFang TC", serif'
    const showCast = frame < credits.castEnd
    const titleY = showCast && credits.subtitle.length ? 53 : 88
    const wide = title.length > 6
    c.fillText(title, 640, titleY, 700)
    c.fillStyle = '#cc9671'
    const width = wide ? 190 : 250
    for (const side of [-1, 1]) c.fillRect(640 + side * (wide ? 475 : 273) - width / 2, titleY, width, 1.5)
    if (showCast) {
      c.fillStyle = '#ffe3bd'
      c.font = '500 32px "PingFang TC", sans-serif'
      credits.subtitle.forEach((line, i) => c.fillText(line, 640, 111 + i * 41, 1170))
    }
    if (curtainCall) curtainCall()
    else pair.forEach(([sheet, left, top, w, h], i) => {
      const image = read(sheet)
      if (!image?.naturalWidth) return
      const x = pair.length === 1 ? 640 : i ? 938 : 342
      c.save()
      c.translate(x, 361)
      c.rotate(pair.length === 1 ? 0 : i ? .023 : -.023)
      c.fillStyle = '#fff6e6'
      c.fillRect(-281, -162, 562, 324)
      const sw = image.naturalWidth, sh = image.naturalHeight
      c.imageSmoothingQuality = 'high'
      c.drawImage(image, left * sw, top * sh, w * sw, h * sh, -272, -153, 544, 306)
      c.restore()
    })
    c.globalAlpha = 1
    c.font = 'bold 38px "PingFang TC", sans-serif'
    c.fillStyle = '#fff3df'
    c.fillText(showCast ? credits.castHeading : writer, 640, 580)
    c.font = '500 31px "PingFang TC", sans-serif'
    c.fillStyle = '#f6cca8'
    const voiceCredit = !showCast && theaterVoiceCredit(this)
    c.fillText(showCast ? credits.cast.join('　　') : production, 640, voiceCredit ? 628 : 643, 1170)
    if (voiceCredit) c.fillText(voiceCredit, 640, 675, 1170)
    c.fillStyle = '#110f20'
    c.globalAlpha = Math.max(0, 1 - Math.min(elapsed, frames - frame) / 10)
    c.fillRect(0, 0, 1280, 720)
    c.restore()
  }

  // Cards are part of the film, even with dialogue captions switched off.
  const dialogue = cues.map(([a, b, ...line]) => [storyFrame(a), storyFrame(b), ...line])
  const cards = [
    [cues[64][1], panels[32], '退婚流', '完結？！'],
    [panels[32], cues[65][0], '平行時空 Ⅰ', '回到 2027 年'],
    [cues[110][1], panels[52], '平行時空 Ⅰ', '完結？！'],
    [panels[52], cues[111][0], '平行時空 Ⅱ', '回到 2007 年'],
    [cues.at(-1)[1] + 17, credits.start - introFrames, '全劇終', '完！！！'],
  ].map(([a, b, ...text]) => [storyFrame(a), storyFrame(b), ...text])

  // Keep announcements out of the dialogue replay in both parallel timelines.
  const announcements = [
    [3, 99, '歡迎收看，鋒兄劇場《退婚流》。', '', 'N', 'welcome'],
    [103, 174, longTitle[0], '', 'N', 'premise'],
    [178, 271, longTitle[1], '', 'N', 'stepmom'],
    [275, openingEnd - 2, longTitle[2], '', 'N', 'twist'],
    [cards[1][0] + 2, cards[1][1] - 4, '平行時空，回到 2027 年。', '', 'N', 'year2027'],
    [cards[3][0] + 2, cards[3][1] - 4, '平行時空，回到 2007 年。', '', 'N', 'year2007'],
    [cards[4][0] + 11, cards[4][1] - 24, '全劇終，完！', '', 'N', 'finale'],
    ...[cards[0], cards[2]].map(([start]) =>
      [start + 4, start + 74, '還沒有完結，請繼續看下去。', '', 'N', 'continue']),
  ]
  // Read each credit once. Photo changes never restart the narrator.
  const creditCues = [
    [15, 54, credits.title, 'creditTitle'],
    [60, 156, longTitle[0], 'premise'],
    [160, 264, longTitle[1], 'stepmom'],
    [270, 333, longTitle[2], 'twist'],
    [363, 582, credits.castHeading + '：' + credits.cast.join('、') + '。', 'creditCast'],
  ].map(([a, b, text, key]) => [credits.start + a, credits.start + b, text, '', 'N', key])
  creditCues.push(
    [credits.castEnd + 9, credits.castEnd + 66, credits.writer, '', 'N', 'creditWriter'],
    [credits.castEnd + 80, credits.castEnd + 205, credits.production, '', 'N', 'creditProduction'],
  )
  const timeline = [...dialogue, ...announcements, ...creditCues].sort(([a], [b]) => a - b)

  // Movement in front of the illustrations stays on the audio clock, including after seeks.
  function drawDialogue(c, t, frame, shot, cc, illustrated) {
    const { sin, cos, min, max } = Math
    const clamp = x => max(0, min(1, x))
    const remaining = this.credits.start / fps - t
    const cue = this.cues.find(([a, b]) => frame >= a && frame < b)
    const card = this.cards.find(([a, b]) => frame >= a && frame < b)
    const opening = frame < openingEnd
    const title = opening || card
    c.save()
    if ((shot >= 12 && shot <= 15) || (!illustrated && shot === 17)) {
      c.strokeStyle = '#cae5ff44'
      c.lineWidth = 1.6
      c.beginPath()
      for (let i = 0; i < 115; i++) {
        const y = (t * (590 + i % 5 * 136) + i * 137.5) % 810 - 45
        const x = (i * 743.8) % 1480 - y * .22
        if (shot < 15 && x > 270 && x < 1010) continue
        c.moveTo(x, y)
        c.lineTo(x - 4, y + 18)
      }
      c.stroke()
    } else if (illustrated) {
      const confetti = (shot >= 28 && shot <= 33) || shot === 46 || shot === 51
      for (let i = 0; i < 30; i++) {
        const fall = confetti ? (shot >= 32 && shot < 34 ? -1 : 1) * (55 + i % 4 * 12) : -11 - i % 4 * 3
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
        const teaser = card && (card === this.cards[0] || card === this.cards[2])
        const progress = opening ? t : (frame - card[0]) / fps
        c.globalAlpha = clamp(progress * 2.3) * (opening ? clamp((openingEnd / fps - t) * 3.5) : 1)
        c.translate(640, (opening ? 398 : teaser ? 552 : 602) + 22 * (1 - clamp(progress)) ** 2)
        if (opening) {
          c.font = '600 37px "PingFang TC", sans-serif'
          for (let i = 1; i <= 3; ++i) {
            const line = this.cues[i]
            c.fillStyle = cue === line ? '#ffdc93' : '#fff7e6'
            c.fillText(line[2], 0, 142 + 51 * (i - 1), 1160)
          }
        } else c.scale(.77, .77)
        c.font = '600 25px "PingFang TC", sans-serif'
        c.fillStyle = '#ffdfa3'
        c.fillText(opening ? this.welcomeTitle : card[2], 0, -105)
        if (cc && cue?.[5] === 'continue') {
          c.font = '600 42px "PingFang TC", sans-serif'
          c.fillStyle = '#fff7e6'
          c.fillText(cue[2], 0, 151, 1220)
        }
        c.font = this.language === 'en' ? 'bold 86px Georgia, serif' : 'bold 116px "Songti TC", "PingFang TC", serif'
        c.fillStyle = '#fff7e6'
        c.fillText(opening ? this.title : card[3], 0, -5, 1050)
        // Android WebView can clip the whole frame to a shadowed path's bounds.
        // Keep the title shadow on the lettering only.
        c.shadowBlur = 0
        c.shadowColor = 'transparent'
        c.shadowOffsetY = 0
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
        const lines = cue[2].split('\n')
        const two = lines.length === 2
        c.fillStyle = { Z: '#ffb9c3', F: '#9ee9fe', P: '#ffdc86', J: '#b7cfff', W: '#ffb8c4', N: '#ffe2b0' }[who]
        c.font = '600 29px "PingFang TC", sans-serif'
        c.fillText(cue[3] || this.speakers[who], 640, two ? 537 : 570, 580)
        c.fillStyle = '#fffbef'
        const face = this.language === 'ja' ? '"Hiragino Sans", "Noto Sans JP"' : '"PingFang TC"'
        c.font = '600 ' + (two ? 43 : 46) + 'px ' + face + ', sans-serif'
        lines.forEach((line, i) => c.fillText(line, 640, two ? 594 + i * 55 : 634, 1160))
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
    subtitle: '本篇與兩段平行時空　國語配音',
    description: '本篇中，鋒兄與芷萱在訂婚第七年退婚。後來，鋒兄和一位印尼籍女子有了小企鵝。女兒還沒滿周歲，生母便獨自回到了印尼。第一次穿越回 2027 年，兩人從同學會一路走到訂婚，這回芷萱生下了小企鵝。第二次穿越，芷萱回到 2007 年的畢業前夕，在九班教室向江同學亮出戒指，卻被趕來的鋒兄撞見。',
    welcomeTitle: '歡迎收看　鋒兄劇場',
    release: 'pv-feng-engagement-stage-2026-12-22',
    illustratedRelease: 'pv-feng-engagement-art-2026-12-22',
    audioRevision: '20261222-feng-2',
    poster: ['reunion', 2],
    preview: 1.5,
    seconds: frames / fps,
    fps, bpm: 108, introFrames, openingEnd, panels: panels.map(fromStart), chapters, cues: timeline, speakers, cards, credits, drawCredits, drawDialogue,
    // The stage editions use their own actors, sets and props, including the credits.
    stageCast: { Z: 4, W: 6, J: 2 },
    art, movieArt,
  }
})()

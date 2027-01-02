/* 參考人物舞者：使用 tools/cutout.mjs 從參考圖去背的角色切圖，腳踩地、上半身分條側彎，搭配跳躍與壓縮。 */
(() => {
  'use strict';
  const status = document.getElementById('danceStatus');
  // best4u 依主唱選單：小日向理瀬、葉山陽和、前原純華、小鷹咲希、橘雪乃、御社智
  // anaru 是「生徒会にも穴はある！」六人，lucky 是招財喵布布八人，都只在該首歌使用
  const SETS = {
    dinoRock: {"sheet":"dinoRock","idx":[0]},
    clover: {"sheet":"clover","idx":[0]},
    milky: {"sheet":"milky","idx":[0,1,2,3]},
    konbini: {"sheet":"konbini","idx":[0]},
    robotBunny: {"sheet":"robotBunny","idx":[0]},
    orchard: {"sheet":"orchard","idx":[0,1]},
    diary: {"sheet":"diary","idx":[0]},
    fishFest: {"sheet":"fishFest","idx":[0]},
    feathers: {"sheet":"feathers","idx":[0,1]},
    rise: {"sheet":"idol","idx":[0,1,2,3,4]},
    helloHero: {"sheet":"casual","idx":[8,7,11,9,10]},
    loveLab: {"sheet":"loveLab","idx":[0,1,2,3,4]},
    driveHeart: {"sheet":"driveHeart","idx":[0,1,2,3,4]},
    koisuruMode: {"sheet":"koisuruMode","idx":[0,1,2,3]},
    meguri: {"sheet":"meguri","idx":[0]},
    influenceIdol: {"sheet":"influenceIdol","idx":[0]},
    kerotto: {"sheet":"kerotto","idx":[0,1]},
    alaMode: {"sheet":"alaMode","idx":[0]},
    atarashii: {"sheet":"atarashii","idx":[0,1,2,3,4]},
    partyNight: {"sheet":"partyNight","idx":[0,1,2,3,4]},
    ameNiji: {"sheet":"ameNiji","idx":[0,1,2,3,4,5,6,7]},
    galaxyKickoff: {"sheet":"galaxyKickoff","idx":[0,1,2,3,4,5,6,7,8]},
    cyberFormula: {"sheet":"cyberFormula","idx":[0,1,2,3,4,5,6,7]},
    yotsuiroHoukago: {"sheet":"yotsuiroHoukago","idx":[0,1,2,3]},
    sannenmeUwaki: {"sheet":"sannenmeUwaki","idx":[0,1]},
    shigureUi: {"sheet":"shigureUi","idx":[0]},
    chikaiKyun: {"sheet":"chikaiKyun","idx":[0]},
    kashikomari: {"sheet":"kashikomari","idx":[0]},
    houkagoStride: {"sheet":"houkagoStride","idx":[0,1,2]},
    sekiraraCandy: {"sheet":"sekiraraCandy","idx":[0]},
    tempestMyWay: {"sheet":"busamenGachi","idx":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]},
    esoragotoSpiral: {"sheet":"esoragotoSpiral","idx":[0]},
    kizugusuri: {"sheet":"kizugusuri","idx":[0]},
    sportsSports: {"sheet":"sportsSports","idx":[0]},
    bukiyouSenpai: {"sheet":"bukiyouSenpai","idx":[0,1,2,3]},
    bukiyouIloveyou: {"sheet":"bukiyouIloveyou","idx":[0,1]},
    seKirara: {"sheet":"seKirara","idx":[0,1,2,3,4]},
    fabiniku: {"sheet":"fabiniku","idx":[0,1]},
    discotheque: {"sheet":"discotheque","idx":[0]},
    gegegeKitaro: {"sheet":"gegegeKitaro","idx":[0,1,2,3,4,5,6,7,8]},
    nijigasaki: {"sheet":"nijigasaki","idx":[0,1,2,3,4,5,6,7,8,9,10,11]},
    shinda: {"sheet":"shinda","idx":[0,1,2,3,4]},
    kochikame: {"sheet":"kochikame","idx":[0,1,2,3]},
    engageKiss: {"sheet":"engageKiss","idx":[0,1,2,3]},
    sylphy: {"sheet":"sylphy","idx":[0,1,2,3,4,5,6]},
    c3bu: {"sheet":"c3bu","idx":[0,1,2,3,4,5]},
    diamondHappy: {"sheet":"hasunosora","idx":[1,4,7]},
    // 僕らのLIVE 君とのLIFE／蓮ノ空女学院スクールアイドルクラブ：初期六人（花帆、梢、さやか、綴理、瑠璃乃、慈）
    bokuraNoLive: {"sheet":"hasunosora","idx":[0,1,3,4,6,7]},
    dollchestra: {"sheet":"hasunosora","idx":[3,4,5]},
    sabagebu: {"sheet":"sabagebu","idx":[0,1,2,3,4,5,6,7,8,9,10,11]},
    mirapa: {"sheet":"hasunosora","idx":[6,7,8]},
    koe: {"sheet":"koe","idx":[0,1,2]},
    bouquet: {"sheet":"hasunosora","idx":[0,1,2]},
    // Welcome!／乙宗 梢：GAMERS 金澤看板娘的個人曲，單人舞步
    welcome: {"sheet":"hasunosora","idx":[1]},
    // 浅草Guilty Girlの歌／高橋ポルカ：いきづらい部！的個人曲，單人舞步
    asakusaGuiltyGirl: {"sheet":"ikizurai","idx":[0]},
    // What is my LIFE?／いきづらい部！：十位成員全員（高橋ポルカ領銜）
    whatIsMyLife: {"sheet":"ikizurai","idx":[0,1,2,3,4,5,6,7,8,9]},
    // Dou-Da？ DOING！／いきづらい部！：十位成員全員（高橋ポルカ領銜）
    douDaDoing: {"sheet":"ikizurai","idx":[0,1,2,3,4,5,6,7,8,9]},
    // 君じゃなきゃダメみたい／Plumina：いきづらい部！的三人小隊（春宮ゆくり、此花輝夜、山田真緑）
    plumina: {"sheet":"ikizurai","idx":[6,7,8]},
    // REGAIN AGAIN LLLLOVE／いきづらい部！：十位成員全員（高橋ポルカ領銜）
    regainAgain: {"sheet":"ikizurai","idx":[0,1,2,3,4,5,6,7,8,9]},
    // Silent Stella／SH1ON：佐々木翔音的個人曲，單人舞步
    silentStella: {"sheet":"ikizurai","idx":[9]},
    // 大大大大大好きな君へ♡／にじさんじ五人：月ノ美兎、星川サラ、文野環、周央サンゴ、ソフィア・ヴァレンタイン
    nijisanji5: {"sheet":"nijisanji5","idx":[0,1,2,3,4]},
    // それゆけ！学級委員長／月ノ美兎（にじさんじ）：月ノ美兎的個人曲，單人舞步
    tsukino: {"sheet":"tsukino","idx":[0]},
    // キラッとアイズ／根羽清ココロ（ロート製薬公式Vtuber）：單人舞步
    nebasei: {"sheet":"nebasei","idx":[0]},
    // I LOVE MEでいられるように／ナナヲアカリ feat. 湊あくあ：ナナヲアカリ與湊あくあ的雙人舞步
    nanoraAqua: {"sheet":"nanoraAqua","idx":[0,1]},
    // これからのSomeday／μ's：九位成員（高坂穂乃果、絢瀬絵里、南ことり、園田海未、星空凛、西木野真姫、東條希、小泉花陽、矢澤にこ）的九人舞步
    mus: {"sheet":"mus","idx":[0,1,2,3,4,5,6,7,8]},
    // 恋するフォーチュンクッキー／いきづらい部！：封面截圖的四人（高橋ポルカ、麻布麻衣、五桐 玲、駒形花火）
    koiSuruFortuneCookie: {"sheet":"ikizurai","idx":[0,1,2,3]},
    marikowa: {"sheet":"marikowa","idx":[0,1,2,3,4]},
    kamisama: {"sheet":"kamisama","idx":[0,1,2,3,4,5,6,7]},
    watanare: {"sheet":"watanare","idx":[0,1,2,3,4]},
    toshokan: {"sheet":"toshokan","idx":[0,1,2,3,4,5]},
    hasunosora: {"sheet":"hasunosora","idx":[0,1,2,3,4,5,6,7,8]},
    makeineAnna: {"sheet":"makeine","idx":[0]},
    zlsFlag: {"sheet":"zls","idx":[0,3,1,2,4,5,6]},
    zlsSaki: {"sheet":"zls","idx":[3,0,1,2,4,5,6]},
    zlsJellyfish: {"sheet":"zls","idx":[2,0,1,3,4,5,6]},
    zlsLight: {"sheet":"zls","idx":[0,3,2,4,5,6]},
    zlsIdols: {"sheet":"zls","idx":[0,2,3,4,5,6]},
    zlsAll: {"sheet":"zls","idx":[0,1,2,3,4,5,6,7,8,9]},
    nananaED: {sheet: 'nanana', idx: [1, 0, 2, 3, 4, 7]},
    nanana: {sheet: 'nanana', idx: [1, 0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]},
    // 氷菓：古典部四人（折木奉太郎、千反田える、福部里志、伊原摩耶花）
    kotenbu: {"sheet":"kotenbu","idx":[0,1,2,3]},
    zls: {"sheet":"zls","idx":[0,1,2,3,4,5,6]},
    yumemiru: {"sheet":"yumemiru","idx":[0]},
    osalove: {"sheet":"osalove","idx":[0]},
    ansatsu: {"sheet":"ansatsu","idx":[0,1,2,3,4]},
    // 青春…サツバツ論！：3年E組うた担五人＋殺せんせー
    ansatsuOp: {"sheet":"ansatsuOp","idx":[0,1,2,3,4,5]},
    egatae: {"sheet":"egatae","idx":[0,1,2,3,4,5,6,7,8,9,10]},
    imouza: {"sheet":"imouza","idx":[0,1,2,3,4]},
    osamakeTrio: {sheet:'osamake', idx:[1,2,3]},
    osamakeEd: {sheet:'osamake', idx:[1,2,3,0]},
    revueFinale: {sheet:'revue', idx:[0,1,4,3]},
    cocoa: {sheet:'blitzwing', idx:[2]},
    blitzwing: {sheet:'blitzwing', idx:Array.from({length:6}, (_, i) => i)},
    riotemotions: {sheet:'riotemotions', idx:Array.from({length:5}, (_, i) => i)},
    baka: {sheet:'baka', idx:Array.from({length:10}, (_, i) => i)},
    atashinchi: {sheet:'atashinchi', idx:Array.from({length:4}, (_, i) => i)},
    nagase: {sheet:'nagase', idx:Array.from({length:1}, (_, i) => i)},
    ameagari: {sheet:'ameagari', idx:Array.from({length:4}, (_, i) => i)},
    aparank: {sheet:'aparank', idx:Array.from({length:20}, (_, i) => i)},
    gnosina1: {sheet:'gnosina1', idx:[0,1,2,3,4,5,6]},
    gnosinaBeyond: {sheet:'gnosinaBeyond', idx:[0,1,2,3,4,5]},
    shiunji: {sheet:'shiunji', idx:[0,1,2,3,4]},
    lemon: {sheet:'lemon', idx:[0,1,2,3,4]},
    turkey: {sheet:'turkey', idx:[0,1,2,3,4]},
    kirare: {sheet:'kirare', idx:[0,1,2,3,4,5]},
    ortensia: {sheet:'ortensia', idx:[0,1,2,3,4]},
    vending: {sheet:'vending', idx:Array.from({length:15},(_,i)=>i)},
    hatsuboshi: {sheet:'hatsuboshi', idx:Array.from({length:15},(_,i)=>i)},
    lights: {sheet:'lights', idx:[0,1,2,3,4]},
    tenro: {sheet:'tenro', idx:[0,1,2,3]},
    isesuma: {sheet:'isesuma', idx:[0,1,2,3,4,5,6]},
    mil: {sheet:'mil', idx:[0,1,2,3,4,5,6,7,8,9,10,11,12]},
    riot: {sheet:'riot', idx:Array.from({length:13}, (_, i) => i)},
    seika: {sheet:'seika', idx:[0,2,3,4,5,6,7,8]},
    seikaChild: {sheet:'seika', idx:[1,2,3,4,5,6,7,8]},
    mumu: {sheet:'mumu', idx:[0,1,2,3,4,5,6,7,8,9]},
    puraore: {sheet:'puraore', idx:[0,1,2,3,4,5,6]},
    kaidan: {sheet:'kaidan', idx:[0,1,2,3,4,5]},
    kaidanED: {sheet:'kaidan', idx:[0,1,2,3,4]},
    nube: {sheet:'nube', idx:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14]},
    bit: {sheet:'bit', idx:[0,1,2,3,4,5,6]},
    kami: {sheet:'kami', idx:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]},
    pencils: {sheet:'pencils', idx:[0,1,2,3,4]},
    trillion: {sheet:'trillion', idx:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]},
    liar: {sheet:'liar', idx:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33]},
    hotel: {sheet:'hotel', idx:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22]},
    taso: {sheet:'taso', idx:[0,1,2,3,4,5,6]},
    konin: {sheet:'konin', idx:[0,1,2,3,4,5,6]},
    yakitate: {sheet:'yakitate', idx:[0,1,2,3,4,5,6,7,8,9,10]},
    bakuman: {sheet:'bakuman', idx:[0,1,2,3]},
    danjoru: {sheet:'danjoru', idx:[0,1,2,3,4,5]},
    koresawa: {sheet:'koresawa', idx:[0,1]},
    kuranika: {sheet:'kuranika', idx:[0,1,2,3]},
    magnet: {sheet:'magnet', idx:[0,1,2,3]},
    level99: {sheet:'level99', idx:[0,1,2,3,4,5,6]},
    hamehura: {sheet:'hamehura', idx:[0,1,2,3,4,5,6,7,8,9]},
    jikan: {sheet:'jikan', idx:[0,1,2]},
    hanamaru: {sheet:'hanamaru', idx:[0,1,2]},
    puniru: {sheet:'puniru', idx:[0]},
    umm: {sheet:'umm', idx:[0,1,2]},
    kiseki: {sheet:'kiseki', idx:[0,1,2,3,4,5,6]},
    oraf: {sheet:'oraf', idx:[0]},
    bleach: {sheet:'bleach', idx:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97]},
    ririsa: {sheet:'ririsa', idx:[0,1,2,3]},
    haru: {sheet:'haru', idx:[0]},
    bishonen: {sheet:'bishonen', idx:[0,1,2,3,4,5,6,7,8,9,10,11]},
    pyoco: {sheet:'pyoco', idx:[0,1,2]},
    cider: {sheet:'cider', idx:[0,1,2]},
    howto: {sheet:'howto', idx:[0,1]},
    arale2: {sheet:'arale', idx:[2]},
    arale1: {sheet:'arale', idx:[1]},
    arale0: {sheet:'arale', idx:[0]},
    tsubasa: {sheet:'tsubasa', idx:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23]},
    bluelock: {sheet:'bluelock', idx:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25]},
    sugar: {sheet:'sugar', idx:[0,1,2,3]},
    yumemita: {sheet:'yumemita', idx:[0,1,2,3,4,5,6,7,8]},
    dozle: {sheet:'dozle', idx:[0,1,2,3,4]},
    dozleDance: {sheet:'dozleDance', idx:[0,1,2,3,4]},
    ficotorista: {sheet:'ficotorista', idx:[0,1,2,3,4,5]},
    gnosina: {sheet:'gnosina', idx:[0,1,2,3,4,5]},
    unmei: {sheet:'unmei', idx:[0,1,2]},
    ace: {sheet:'ace', idx:[0,1,2,3,4]},
    major: {sheet:'major', idx:[0,1,2,3,4,5]},
    kokoroe: {sheet:'major', idx:[0,1,2,3,4,5,6]},
    since: {sheet:'since', idx:[0,1,2,3,4]},
    vwest:{sheet:'vwest',idx:Array.from({length:17},(_,i)=>i)},
    best4u: {sheet: 'casual', idx: [4, 1, 0, 2, 3, 8]},
    anaru: {sheet: 'anaru', idx: [0, 1, 2, 3, 4, 5]},
    lucky: {sheet: 'lucky', idx: [0, 1, 2, 3, 4, 5, 6, 7]},
    kaguya: {sheet: 'kaguya', idx: [0, 1, 2]},
    aiura: {sheet: 'aiura', idx: [0, 1, 2]},
    // 上を向いて歩こう：MV 插畫的粉紅髮封面少女
    nemu: {sheet: 'nemu', idx: [0]},
    growup: {sheet: 'growup', idx: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]},
    extreme: {sheet: 'casual', idx: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]},
    forever: {sheet: 'forever', idx: [0, 1, 2, 3, 4, 5]},
    tsuki: {sheet: 'tsuki', idx: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]},
    kaze: {sheet: 'kaze', idx: [0, 1, 2, 3, 4, 5, 6]},
    osewa: {sheet: 'osewa', idx: [0, 1, 2, 3, 4, 5, 6, 7]},
    fx: {sheet: 'fx', idx: [0, 1, 2, 3]},
    rolling: {sheet: 'rolling', idx: [0, 1, 2, 3]},
    mirai: {sheet: 'mirai', idx: [0]},
    kaiji: {sheet: 'kaiji', idx: [0, 1, 2, 3, 4, 5, 6, 7]},
    inside: {sheet: 'inside', idx: [0, 1, 2, 3]},
    hachinai: {sheet: 'hachinai', idx: [0, 1, 2, 3]},
    revue: {sheet: 'revue', idx: Array.from({length: 33}, (_, i) => i)},
    twincrew: {sheet: 'twincrew', idx: [0, 1]},
    spyfamily: {sheet: 'spyfamily', idx: [0, 1, 2, 3]},
    rufome: {sheet: 'rufome', idx: [0, 1, 2]},
    forger: {sheet: 'forger', idx: [0, 1, 2, 3]},
    osamake: {sheet: 'osamake', idx: [0, 1, 2, 3, 4]},
    mobseka: {sheet: 'mobseka', idx: [0, 1, 2, 3, 4, 5, 6, 7, 8]},
    goddess: {sheet: 'goddess', idx: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]},
    // ゾンビランドサガ：官方角色總覽上的十人全員
    // 負けヒロインが多すぎる！：三位女主角（八奈見杏菜・焼塩檸檬・小鞠知花）
    makeine: {sheet: 'makeine', idx: [0, 1, 2]},
    // 恋愛フロップス：五位女主角（和泉沢愛生・アメリア・アーヴィング・イリーナ・イリューヒナ・バイ・モンファ・カリン・イステル）
    loveflops: {sheet: 'loveflops', idx: [0, 1, 2, 3, 4]},
    // ガールフレンド（仮）：五位女主角（椎名心実・櫻井明音・村上文緒・クロエ・ルメール・望月エレナ）
    girlfriend: {sheet: 'girlfriend', idx: [0, 1, 2, 3, 4]},
    // さくらさくら咲く／marble：ひだまりスケッチ×☆☆☆ ED 主視覺的ゆの與宮子
    sakuraSaku: {sheet: 'sakuraSaku', idx: [0, 1]},
    // できるかなって☆☆☆：ひだまりスケッチ×☆☆☆ OP 主視覺的ゆの與宮子
    dekiruKanatte: {sheet: 'dekiruKanatte', idx: [0, 1]},
    // おーぷん☆きゃんばす：ひだまりスケッチ×ハニカム OP 主視覺的六人
    openCanvas: {sheet: 'openCanvas', idx: [0, 1, 2, 3, 4, 5]},
    happyShiny: {sheet: 'happyShiny', idx: [0, 1, 2, 3, 4]},
    mugendai: {sheet: 'mugendai', idx: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]},
    hydrangea: {sheet: 'hydrangea', idx: [0, 1]},
    buzzEveryday: {sheet: 'buzzEveryday', idx: [0, 1, 2, 3, 4]},
    riseUpDream: {sheet: 'riseUpDream', idx: [0, 1, 2]},
    linkDoll: {sheet: 'linkDoll', idx: [0, 1, 2, 3, 4, 5]},
    aozora: {sheet: 'aozora', idx: [0]},
    nanimonaki: {sheet: 'nanimonaki', idx: [0]},
    yagakimi: {sheet: 'yagakimi', idx: [0, 1]},
    sweetMagic: {sheet: 'sweetMagic', idx: [0]}
  };
  const actors = Object.fromEntries(Object.keys(SETS).map(name=>[name,[]]));
  let active = 'best4u';
  const api = window.SpriteDancers = {ready: false, error: null, draw, use, count};
  let catalog;
  const pending = new Set();
  function use(name){
    active = Object.hasOwn(SETS, name) ? name : 'best4u';
    api.ready = actors[active].length > 0;
    if(!catalog || api.ready || pending.has(active)) return;
    const key = active;
    pending.add(key);
    loadSet(catalog, SETS[key]).then(loaded=>{
      actors[key] = loaded;
      if(active!==key) return;
      api.ready = true;
      if(status) status.textContent = `${loaded.length} 位人物已就緒 · 按播放開始`;
    }).catch(e=>fail('人物素材讀取失敗：'+e.message));
  }
  // 只有目前這組已載入時才回報人數，讓呼叫端在素材還沒好之前沿用預設的六人
  function count(name){ return active === name ? actors[name].length : 0; }
  function fail(message){
    api.error = message;
    if(status) status.textContent = '人物素材無法載入，使用 Q 版舞者';
    console.warn(message);
  }
  function loadSet(cast, spec){
    return Promise.all(spec.idx.map(i => new Promise(ok => {
      const meta = cast[spec.sheet]?.[i];
      if(!meta?.file){ ok(null); return; }
      const img = new Image();
      img.onload = () => ok({img, meta});
      img.onerror = () => { console.warn('找不到 ' + meta.file); ok(null); };
      img.src = 'assets/ref/cast/' + meta.file;
    })));
  }
  fetch('assets/ref/cast/cast.json')
    .then(r => { if(!r.ok) throw new Error('找不到 assets/ref/cast/cast.json'); return r.json(); })
    .then(cast => { catalog = cast; use(active); })
    .catch(e => fail('人物素材讀取失敗：' + e.message));

  function draw(ctx, index, x, y, height, state){
    const actor = actors[active][index];
    if(!api.ready || !actor) return false;
    const {img} = actor, aspect = img.width / img.height;
    // 預留左右傾斜與踏步的空間。跳躍幅度跟著實際身高縮放，避免上排出框。
    if(state.maxWidth) height = Math.min(height, state.maxWidth / (aspect + .2));
    const w = aspect * height;
    const wave = state.wave || 0, energy = state.energy || 0, squash = state.squash || 0;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, y, w*.32, height*.022, 0, 0, Math.PI*2); ctx.fill();
    ctx.restore();
    // 手臂／腿／身體分層的傀儡動畫，見 dance-rig.js
    SpriteRig.draw(ctx, img, x + (actor.meta.intact ? wave*height*.018 : 0), y, height, {
      wave, energy, hop: Math.min(state.hop || 0, height * .08), tilt: state.tilt || 0, squash: squash*.45,
      armScale: actor.meta.armScale, legScale: actor.meta.legScale, intact: !!actor.meta?.intact,
      halo: actor.meta?.halo ?? .18
    });
    if(state.lead){
      // 主唱腳下的光圈
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(255,190,230,${.35 + .4*(state.mouth || 0)})`; ctx.lineWidth = Math.max(1, height*.006);
      ctx.beginPath(); ctx.ellipse(x, y, w*.42, height*.03, 0, 0, Math.PI*2); ctx.stroke();
      ctx.restore();
    }
    return true;
  }
})();

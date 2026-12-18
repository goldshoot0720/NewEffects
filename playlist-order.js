// Keep the stored song IDs/indices stable while grouping language versions for display and navigation.
(() => {
  'use strict';
  // 同一首歌的版本：中文（原版）→ 英文 → 日文 → 粵文
  const languages={英文:1,日文:2,粵文:3};
  const describe=title=>{
    const text=String(title||'').replace(/\s*[\[【][^\]】]*[\]】]\s*$/,'').trim(),match=text.match(/[（(](英文|日文|粵文)歌詞[）)]$/);
    return {base:match?text.slice(0,match.index).trim():text,language:match?languages[match[1]]:0};
  };
  // 歌名本身用哪種語言寫：英文 → 日文 → 中文（有假名算日文，漢字算中文，其餘算英文）
  const scripts={en:1,ja:2,zh:3};
  // 歌名後面常附「[歌手ver.]」，判斷語言前先去掉，免得歌手的日文假名把英文歌名算成日文
  const bareName=base=>base.replace(/\s*[\[【][^\]】]*[\]】]\s*$/,'').trim()||base;
  // 有些日文歌名整首都是漢字，沒有假名可判斷（例：脳天気）。下面這些是新字體，
  // 只有日本這樣寫，繁體與簡體都不使用；出現任何一個就當日文，免得日文歌被排到中文歌後面。
  const JA_ONLY=/[脳気変図実発経対応売読鉄駅転伝単戦様悪圧囲栄営円塩縁穏仮価広払抜沢択訳辺弁歩桜涙覚観関験険剣検権歓銭闘雑霊頼竜亀増蔵臓醸陥徳恵蛍齢斎剤済砕粋酔髄摂渋猟塁圏顕]/;
  const scriptOf=base=>{
    const name=bareName(base);
    if(/[\u3040-\u30ff]/.test(name)) return scripts.ja;
    if(name==='平行線'||JA_ONLY.test(name)) return scripts.ja;
    if(/[\u3400-\u9fff]/.test(name)) return scripts.zh;
    return scripts.en;
  };
  // 專輯新曲排在既有曲目後面，保留劇場與已分享的 01–77 曲號。
  const appended=new Set(['葛飾ラプソディー','おはよう。','そばかす','ヒカリへ','青い栞','嘘の火花','平行線','君色シグナル','光るなら','七色シンフォニー','フィクション',
    'LIKE YOU o (ᐳᐸ = ᐳᐸ) o LOVE YOU?','ハニーレモン','ヒャクニチソウ','もしも','Don’t think, スマイル!!','憧れFuture Sign','キライキライCЯY','キラメキFuture','Yes, We Are!!!',
    'ファンファーレ','いつものスープ','未来サイダー',
    'メタモルフォーゼ','自己肯定感爆上げ↑↑しゅきしゅきソング','Agitato','世界一可愛い私','Love & Joy',
    'プラネタリウム','私たちのSTARTRAIL','700,000,000,000,000,000,000,000の空で','BAD SURPRISE','すーぱーびっぐらぶ！','Another World','純情エモーショナル',
    '恥ずかしいか青春は','キミに100パーセント','Zzz','ミカヅキ','ロックンロールは鳴り止まないっ',
    'チェリー','だから僕は音楽を辞めた','POP STAR','奏','アイマイモコ','明日の私に幸あれ','宇宙的MYSTERY','なんとなく','ふしぎなきみ','MOVE MOVE','さよなら人類','すばらしい日々',
    'ファイオー・ファイト！','グロウアップ','Sexy Sexy','バリバリ最強No.1','ミエナイチカラ ～INVISIBLE ONE～','SPIRIT','P0WER-悪霊退散-','ひまわり','65535','リンク～past and future～',
    'コイノシルシ','たった一度の奇跡','ハッピークレセント','初めて恋をした記憶','すいみん不足','キズナノユクエ','アイノヨカン','かのん100%','夏色サプライズ','Oh! My☆God!!','ALL 4 YOU','LOVE KANON','Dangerholic','Beat the odds','over the top','アンビリーバブル','EGOIST','あぶく','Merry Go Round','黄昏ラビリンス','たそかれ','Twilight','誰ソ彼パピヨン回廊',
    '未完成婚姻論','未完成 (incomplete)','One for Everything','スターチス','ハッピー☆マテリアル','Climax Jump']);
  function group(items,reference=items){
    const byId=new Map(reference.filter(s=>s.id!=null).map(s=>[s.id,s]));
    const meta=new Map();   // 歌名（去掉語言標註）→ {語言, 首次出現順序}
    const note=base=>{if(!meta.has(base)) meta.set(base,{script:scriptOf(base),first:meta.size});};
    for(const song of reference) note(describe(song.title).base);
    const entries=items.map((song,index)=>{
      const {base,language}=describe(byId.get(song.id)?.title||song.title);
      note(base);
      return {song,index,base,language,category:(byId.get(song.id)||song).category};
    });
    return entries.sort((a,b)=>{
      if(a.category || b.category) return Number(!!a.category)-Number(!!b.category) || a.index-b.index;
      const ma=meta.get(a.base),mb=meta.get(b.base);
      return appended.has(a.base)-appended.has(b.base)||(!appended.has(a.base) && ma.script-mb.script)||ma.first-mb.first||a.language-b.language||a.index-b.index;
    }).map(e=>e.song);
  }
  const animeTitles={
    'こちら葛飾区亀有公園前派出所':['葛飾ラプソディー'],
    'HUNTER×HUNTER':['おはよう。'],
    'るろうに剣心 -明治剣客浪漫譚-':['そばかす'],
    'ONE PIECE':['ヒカリへ'],
    'あの日見た花の名前を僕達はまだ知らない。':['青い栞'],
    'クズの本懐':['嘘の火花','平行線'],
    '冴えない彼女の育てかた':['君色シグナル'],
    '四月は君の嘘':['光るなら','七色シンフォニー'],
    'ヲタクに恋は難しい':['フィクション'],
    '紫雲寺家の子供たち':['LIKE YOU o (ᐳᐸ = ᐳᐸ) o LOVE YOU?','ハニーレモン'],
    'Turkey!':['ヒャクニチソウ','もしも'],
    'Re:ステージ! ドリームデイズ♪':['Don’t think, スマイル!!','憧れFuture Sign','キライキライCЯY','キラメキFuture','Yes, We Are!!!'],
    '自動販売機に生まれ変わった俺は迷宮を彷徨う':['ファンファーレ','いつものスープ','未来サイダー'],
    'Lapis Re:LiGHTs':['プラネタリウム','私たちのSTARTRAIL','700,000,000,000,000,000,000,000の空で'],
    'ばっどがーる':['BAD SURPRISE','すーぱーびっぐらぶ！'],
    '異世界はスマートフォンとともに。':['Another World','純情エモーショナル'],
    '俺は星間国家の悪徳領主！':['宇宙的MYSTERY','なんとなく'],
    '宇宙人ムームー':['ふしぎなきみ','MOVE MOVE','さよなら人類','すばらしい日々'],
    'プラオレ！～PRIDE OF ORANGE～':['ファイオー・ファイト！'],
    '学校の怪談':['グロウアップ','Sexy Sexy'],
    '地獄先生ぬ〜べ〜':['バリバリ最強No.1','ミエナイチカラ ～INVISIBLE ONE～','SPIRIT','P0WER-悪霊退散-','ひまわり'],
    '16bitセンセーション ANOTHER LAYER':['65535','リンク～past and future～'],
    '神のみぞ知るセカイ':['コイノシルシ','たった一度の奇跡','ハッピークレセント','初めて恋をした記憶','すいみん不足','キズナノユクエ','アイノヨカン','かのん100%','夏色サプライズ','Oh! My☆God!!','ALL 4 YOU','LOVE KANON'],
    'トリリオンゲーム':['Dangerholic','Beat the odds','over the top','アンビリーバブル','EGOIST'],
    'LIAR GAME':['あぶく'],
    'ホテル・インヒューマンズ':['Merry Go Round'],
    '誰ソ彼ホテル':['黄昏ラビリンス','たそかれ','Twilight','誰ソ彼パピヨン回廊'],
    '逆転裁判':['逆転Winner','人生は素晴らしい'],
    'Extreme Hearts':['大好きだよって叫ぶんだ','SUNRISE','HELLO HERO','明日へのBreakShoot'],
    '女神のカフェテラス':['ドラマチック'],
    '生徒会にも穴はある！':['風の中は走るっきゃないっ！','ぴ'],
    '超かぐや姫！':['私は、わたしの事が好き。'],
    'あいうら':['カニ☆Do-Luck!'],
    'メジャー':['心絵','さらば碧き面影','PLAY THE GAME'],
    'グロウアップショウ ～ひまわりのサーカス団～':['ユラリユレル','DAYS!'],
    '真夜中ハートチューン':['月に向かって撃て','声の軌跡'],
    'FX戦士くるみちゃん':['$・¥・€','FX戦士くるみちゃん'],
    '才女のお世話':['完璧じゃないわたし','最最最高級のお世話して'],
    'ローリング☆ガールズ':['人にやさしく','月の爆撃機','英雄にあこがれて','1000のバイオリン','脳天気','TRAIN-TRAIN','シャララ','STONES','夕暮れ','終わらない歌'],
    '逆境無頼カイジ':['未来は僕等の手の中','負け犬たちのレクイエム','Chase the Light!','CからはじまるABC'],
    '中二病でも恋がしたい！':['INSIDE IDENTITY'],
    '[C] THE MONEY OF SOUL AND POSSIBILITY CONTROL':['マトリョーシカ','RPG']
  };
  const animeByTitle=new Map(Object.entries(animeTitles).flatMap(([name,titles])=>titles.map(t=>[t,name])));
  const workKey=title=>title.normalize('NFKC').replace(/\s*&\s*/g,'&');
  const worksByTitle=new Map([
    [workKey('未完成婚姻論'),{kind:'artist',label:'Dannie May'}],
    ...['恥ずかしいか青春は','キミに100パーセント','Zzz','ミカヅキ'].map(title=>[workKey(title),{kind:'artist',label:'ミリプロ'}]),
    ...['ロックンロールは鳴り止まないっ','チェリー','だから僕は音楽を辞めた','POP STAR','奏','アイマイモコ','明日の私に幸あれ','未完成 (incomplete)','スターチス','ハッピー☆マテリアル','Climax Jump'].map(title=>[workKey(title),{kind:'artist',label:'RIOT MUSIC'}]),
    [workKey('One for Everything'),{kind:'artist',label:'RIOT OF EMOTIONS'}],
    ...['メタモルフォーゼ','自己肯定感爆上げ↑↑しゅきしゅきソング','Agitato','世界一可愛い私','Love & Joy'].map(title=>[workKey(title),{kind:'game',label:'学園アイドルマスター'}]),
    [workKey('光と影のラプラス'),{kind:'game',label:'Memories Offシリーズ'}],
    [workKey('Forever＆ever'),{kind:'game',label:'ゲーム「メモリーズオフ 双想 Break out of my shell」'}],
    [workKey('U・N・M・E・Iライブ'),{kind:'radio',label:'アイドルマスター ミリオンライブ！'}]
  ]);
  function categories(items,reference=items){
    const result=new Map(),byId=new Map(reference.filter(s=>s.id!=null).map(s=>[s.id,s]));
    for(const item of group(items,reference)){
      const song=byId.get(item.id)||item;
      // Display titles identify the work; audio filenames may be romanized
      // aliases (ユラリユレル is stored as yurariyureru.mp3).
      const {base}=describe(song.title||song.file||song.audio?.replace(/\.mp3$/,''));
      const anime=animeByTitle.get(bareName(base));
      const work=worksByTitle.get(workKey(bareName(base)));
      const kind=song.category?.kind || (anime?'anime':work?.kind||'song');
      const label=song.category?.label || anime || work?.label || base,id=`${kind}:${label}`;
      if(!result.has(id))result.set(id,{id,label,kind,items:[]});
      result.get(id).items.push(item);
    }
    let firstNumber=1;
    for(const category of result.values()){
      category.firstNumber=firstNumber;
      firstNumber+=category.items.length;
    }
    return [...result.values()];
  }
  const numberLabel=number=>String(number).padStart(2,'0');
  function categoryLabel(category){
    const first=numberLabel(category.firstNumber);
    const last=numberLabel(category.firstNumber+category.items.length-1);
    return (first===last ? first : first+'–'+last)+'　'+category.label;
  }
  function optionLabel(item,category){
    if(category.kind==='anime' && item.originalArtist) return `${describe(item.title).base}（原唱：${item.originalArtist}）`;
    if(category.kind!=='song') return item.ver?`${item.title}（${item.ver}）`:item.title;
    if(category.items.length===1 && item.originalArtist) return `原唱：${item.originalArtist}`;
    const {language}=describe(item.title||item.file||item.audio?.replace(/\.mp3$/,''));
    return ['中文','英文','日文','粵文'][language]=== '中文' && category.items.length===1
      ? '原版' : ['中文','英文','日文','粵文'][language];
  }
  function numberedOption(category,offset){
    return numberLabel(category.firstNumber+offset)+'　'+optionLabel(category.items[offset],category);
  }
  function durationOf(song){
    const file=song.audio || (song.file && song.file+'.mp3');
    return file ? window.TrackSeconds?.[file.normalize('NFC')] : undefined;
  }
  function formatDuration(seconds){
    if(!Number.isFinite(seconds)) return '—';
    const total=Math.round(seconds), minutes=Math.floor(total/60);
    const mm=minutes<60 ? minutes : Math.floor(minutes/60)+':'+String(minutes%60).padStart(2,'0');
    return mm+':'+String(total%60).padStart(2,'0');
  }
  window.SongOrder={group,categories,optionLabel,numberLabel,categoryLabel,numberedOption,durationOf,formatDuration};
})();

// Keep source files intact; normalize only lyrics shown or exported by the players.
(() => {
  // 讀音標註：漢字或英文主詞＋假名讀音（淑女(レディー)），以及片假名主詞＋以平假名起頭的讀音
  // （テスト(お化け)）。片假名主詞前面緊接漢字或片假名時不算（玉ネギ(きざんで)是歌詞括號，不是讀音）。
  const rubyPattern=/([一-鿿々〆ヶ]+|[A-Za-z]+(?: +[A-Za-z]+)*)[(（]([ぁ-ゟ゠-ヿ]+)[)）]|(?<![一-鿿々〆ヶぁ-ゟァ-ヺー])([ァ-ヺー]+)[(（]([ぁ-ゟ][ぁ-ゟ一-鿿々〆ヶ]*)[)）]/gu;
  function clean(value){
    const ruby=[];
    // 百分比與顏文字中的符號有語意，與注音一起保留到清理完成。
    let text=String(value??'').replace(/\d+(?:\.\d+)?[%％]|\d+[\/:]\d+|o\(＞＜ = ＞＜\)o|DRe:am START⇒/gu,match=>{
      ruby.push(match);
      return '\uE000'+(ruby.length-1)+'\uE001';
    }).replace(/(世界|軌跡|奇跡|輝石)-(ここ|キセキ)-/gu,'$1($2)')
      .replace(/700(?:,000){7}\((セブンハンドレッドセクスティリオン)\)/gu,'$1')
      .replace(rubyPattern,(_,b1,r1,b2,r2)=>{
      const base=b1??b2, reading=r1??r2;
      // 合唱回應與漢字讀音要分開，否則回應的音節會被併入前一個字。
      if(reading==='しゅきっ') return base+' '+reading;
      ruby.push(`${base}(${reading})`);
      return `\uE000${ruby.length-1}\uE001`;
    });
    // 字母之間的連字號與＆改成空格，避免 Forever＆ever、Story－旅路 黏成一字。
    text=text.replace(/(?<=\p{L})[-‐‑‒–—－](?=\p{L})/gu,' ')
      .replace(/(?<=\p{L})[&＆](?=\p{L})/gu,' ')
      .replace(/[\p{P}\p{S}]/gu,'').replace(/[ \t]+/g,' ').trim();
    return text.replace(/\uE000(\d+)\uE001/g,(_,i)=>ruby[+i]);
  }
  const plain=value=>clean(value).replace(rubyPattern,(_,b1,r1,b2,r2)=>b1??b2);
  // 英、日主句下的中文只可以略小，不能比畫出來的主句大。中文、粵文主句維持原本的翻譯字級。
  const glossRatio=0.9;
  function mainIsEnOrJa(text){
    const raw=String(text??'');
    if(/[ぁ-ゟ゠-ヿ]/.test(raw)) return true;
    const value=plain(raw);
    const letters=(value.match(/[A-Za-z]/g)||[]).length;
    const cjk=(value.match(/[一-鿿]/g)||[]).length;
    return letters>0 && letters>=cjk;
  }
  function translationSize(mainText, mainSize, requested){
    if(!mainIsEnOrJa(mainText)) return requested;
    return Math.min(requested, mainSize*glossRatio);
  }
  window.LyricText=Object.freeze({clean,plain,mainIsEnOrJa,translationSize});
})();

// Shared navigation for the player and the transparent PNG gallery.
(() => {
  const $ = (id) => document.getElementById(id);
  const menu = $('menu'),
    nav = $('more');
  const open = (on) => {
    menu.setAttribute('aria-expanded', String(on));
    nav.classList.toggle('open', on);
  };
  menu.onclick = () => open(!nav.classList.contains('open'));
  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target)) open(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      open(false);
      menu.focus();
    }
  });
  if (!$('pv')) return;
  const deck = document.querySelector('.deck');
  const wide = $('wide'),
    full = $('full');
  function fullState() {
    const active = !!document.fullscreenElement || deck.classList.contains('full-window');
    full.setAttribute('aria-label', (full.title = active ? '離開全螢幕' : '全螢幕'));
    full.setAttribute('aria-pressed', String(active));
    wide.disabled = active;
  }
  function fallback() {
    deck.classList.toggle('full-window');
    fullState();
  }
  document.addEventListener('fullscreenchange', fullState);
  full.onclick = async () => {
    if (document.fullscreenElement) return document.exitFullscreen();
    if (!deck.requestFullscreen || deck.classList.contains('full-window')) return fallback();
    try {
      await deck.requestFullscreen();
    } catch {
      fallback();
    }
  };
  wide.onclick = () => wide.setAttribute('aria-pressed', String(document.body.classList.toggle('expanded')));
  $('pv').onclick = () => $('play').click();
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && deck.classList.contains('full-window') && !$('manualCopy').open) fallback();
    if (e.target !== document.body || e.altKey || e.metaKey || e.ctrlKey) return;
    const key = { ArrowLeft: 'rewind5', ArrowRight: 'forward5', f: 'full', m: 'mute' }[e.key];
    if (key) {
      e.preventDefault();
      $(key).click();
    }
  });
  function trackFill(el) {
    const fill = (el.value / el.max) * 100 + '%';
    if (el.style.getPropertyValue('--fill') !== fill) el.style.setProperty('--fill', fill);
  }
  const vol = $('volume');
  new MutationObserver(() => trackFill(vol)).observe(vol, {
    attributes: true,
    attributeFilter: ['aria-valuetext'],
  });
  const setPlaying = (on) => {
    document.body.classList.toggle('playing', on);
    const play = $('play');
    play.setAttribute('aria-pressed', String(on));
    play.setAttribute('aria-label', (play.title = on ? '暫停' : '播放'));
  };
  let copyTimer;
  function bindSongCopy(song, group) {
    const status = $('copyStatus');
    clearTimeout(copyTimer);
    status.textContent = '';
    // Independent songs list the title in the category row and the language in the song row.
    const independent = group.kind === 'song';
    const title = independent ? group.label : song.title;
    $(independent ? 'category' : 'song').closest('.picker-row').append($('copySong'));
    $('copySong').onclick = async () => {
      clearTimeout(copyTimer);
      status.textContent = '';
      try {
        await navigator.clipboard.writeText(title);
        status.textContent = '已複製歌名';
        copyTimer = setTimeout(() => { status.textContent = ''; }, 1800);
      } catch {
        $('copyTitle').value = title;
        $('manualCopy').showModal();
        $('copyTitle').select();
      }
    };
  }
  const filter = $('filter'),
    category = $('queueCategory'),
    list = $('tracks');
  function drawQueue({ groups, cast, changeSong }) {
    const normal = (s) => s.normalize('NFKC').toLowerCase().replace(/\s/g, '');
    const kinds = { anime: '動畫', game: '遊戲', radio: '廣播', artist: '歌手', song: '獨立歌曲' };
    for (const [kind, label] of Object.entries(kinds)) {
      const section = document.createElement('optgroup');
      section.label = label;
      const matches = groups.filter((g) => g.kind === kind);
      if (!matches.length) continue;
      section.append(new Option('全部' + label, kind));
      for (const group of matches) section.append(new Option(SongOrder.categoryLabel(group), group.id));
      category.append(section);
    }
    const previous = new URLSearchParams(location.search).get('list');
    if (previous) category.value = previous;
    if (category.selectedIndex < 0) category.value = '';
    const items = [];
    let currentRow;
    for (const group of groups)
      for (const [i, s] of group.items.entries()) {
        const track = group.firstNumber + i;
        const [sheet, index, , tint] = s.cast[s.lead || 0];
        const lead = cast[sheet]?.[index];
        const node = document.createElement('button');
        node.className = 'track';
        node.innerHTML =
          '<span class="index"><span class="num"></span><span class="bars" aria-hidden="true"><i></i><i></i><i></i></span></span><span class="portrait"></span><span class="track-copy"><strong></strong><small></small><span class="track-duration"></span></span>';
        node.querySelector('.num').textContent = String(track).padStart(2, '0');
        const art = node.querySelector('.portrait');
        if (lead?.portrait != null) {
          const k = lead.portrait;
          art.style.setProperty('--x', -(k % 16));
          art.style.setProperty('--y', -Math.floor(k / 16));
          art.style.setProperty('--tint', tint || '#454460');
        }
        node.querySelector('strong').textContent = s.title;
        const sub = s.originalArtist || s.ver || group.label;
        node.querySelector('small').textContent = sub;
        const duration = SongOrder.durationOf(s);
        node.querySelector('.track-duration').textContent = SongOrder.formatDuration(duration);
        node.title = s.title + ' · ' + sub;
        node.onclick = () => node === currentRow ? $('play').click() : changeSong(s.index, undefined, category.value);
        list.append(node);
        const names = s.cast.map(([sheet, index, name]) => (cast[sheet]?.[index]?.name || '') + name);
        items.push({
          node,
          index: s.index,
          group,
          duration,
          match: normal([track, node.title, s.ver, group.label, s.tv, s.series, ...names].join(' ')),
        });
      }
    function update() {
      const q = normal(filter.value);
      const selected = category.value;
      let n = 0;
      let seconds = 0;
      for (const { node, group, match, duration } of items) {
        const included = !selected || selected === group.id || selected === group.kind;
        node.hidden = !included || !match.includes(q);
        if (!node.hidden) {
          n++;
          seconds += duration;
        }
      }
      $('count').textContent = n + ' 首' + (n && Number.isFinite(seconds) ? ' · ' + SongOrder.formatDuration(seconds) : '');
      $('empty').hidden = !!n;
      list.scrollTop =
        q || currentRow.hidden
          ? 0
          : Math.max(0, currentRow.offsetTop - list.offsetTop - list.clientHeight / 3);
    }
    category.onchange = update;
    filter.oninput = update;
    return index => {
      currentRow?.removeAttribute('aria-current');
      currentRow = items.find(item => item.index === index).node;
      currentRow.setAttribute('aria-current', 'true');
      update();
    };
  }
  // Character sheets belong to the static reference section only.
  const profiles = {
    osalove: {
      url: 'https://anime-osalove.com/character/',
      credit: '©三簾真也・講談社／幼馴染とラブコメになりたい製作委員会',
      cast: [
        ['sakaiyonosuke', '界世之介'],
        ['minamoshio', '水萌汐'],
        ['hiodoshiakari', '火威灯'],
        ['tsukimiruna', '月見るな'],
        ['hinataharu', '日向春'],
      ],
    },
    yumemiru: {
      url: 'https://yumemirudanshi.com/character/#/',
      credit: '©おけまる・ホビージャパン／『夢見る男子は現実主義者』製作委員会',
      cast: [
        ['wataru', '佐城渉'],
        ['aika', '夏川愛華'],
        ['kei', '芦田圭'],
        ['kaede', '佐城楓'],
        ['rin', '四ノ宮凛'],
        ['mina', '一ノ瀬深那'],
        ['fuka', '笹木風香'],
      ],
    },
    zls: {
      url: 'https://zombielandsaga.com/character/',
      credit: '©MAPPA・Cygames・エイベックス・ピクチャーズ／ゾンビランドサガ リベンジ製作委員会',
      // 官方角色頁是編號頁，第三欄是頁面檔名。
      cast: [
        ['sakura', '源さくら', '2.php'],
        ['tatsumi', '巽幸太郎', '1.php'],
        ['saki', '二階堂サキ', '3.php'],
        ['ai', '水野愛', '4.php'],
        ['junko', '紺野純子', '5.php'],
        ['yuugiri', 'ゆうぎり', '6.php'],
        ['lily', '星川リリィ', '7.php'],
      ],
    },
    kotenbu: {
      url: 'https://kotenbu.com/chara/',
      credit: '©米澤穂信・角川書店／神山高校古典部OB会',
      // 官方角色頁是一張三面設定圖，圖檔取自京都アニメーション的角色頁。
      cast: [
        ['hotaro', '折木奉太郎', 'hotaro.html'],
        ['eru', '千反田える', 'eru.html'],
        ['satoshi', '福部里志', 'satoshi.html'],
        ['mayaka', '伊原摩耶花', 'mayaka.html'],
      ],
    },
  };
  function drawProfiles({ art, series }) {
    $('profiles')?.remove();
    const group = profiles[art];
    if (!group) return;
    const template = $('profileList');
    const section = template.content.firstElementChild.cloneNode(true);
    section.querySelector('b').textContent = series;
    section.querySelector('p').textContent = group.credit;
    const list = section.querySelector('div');
    for (const [key, name, page] of group.cast) {
      const link = document.createElement('a');
      link.href = group.url + (page || key + (art === 'osalove' ? '/' : ''));
      link.target = '_blank';
      link.rel = 'noopener';
      const image = document.createElement('img');
      image.alt = '';
      image.loading = 'lazy';
      image.src = 'assets/ref/' + art + '/' + key + '.png';
      link.append(image, name);
      list.append(link);
    }
    template.after(section);
    if (location.hash === '#profiles') section.scrollIntoView();
  }
  window.PVControls = { bindSongCopy, drawProfiles, drawQueue, setPlaying, trackFill };
})();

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
  const upNext = globalThis.PlayerUpNext;
  function drawQueue({ groups, cast, changeSong, nextOf }) {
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
    const strip = $('upnext'),
      stripFold = $('upnextFold'),
      stripLabel = $('upnextLabel'),
      stripTitle = $('upnextTitle'),
      stripMore = $('upnextMore'),
      stripList = $('upnextList'),
      stripClear = $('upnextClear');
    const foldKey = 'neweb:upnext-open';
    try {
      stripFold.open = sessionStorage.getItem(foldKey) === '1';
    } catch {}
    stripFold.addEventListener('toggle', () => {
      try {
        sessionStorage.setItem(foldKey, stripFold.open ? '1' : '0');
      } catch {}
    });
    stripClear.onclick = () => upNext?.clear();
    const items = [];
    let currentRow, currentIndex;
    for (const group of groups)
      for (const [i, s] of group.items.entries()) {
        const track = group.firstNumber + i;
        const [sheet, index, , tint] = s.cast[s.lead || 0];
        const lead = cast[sheet]?.[index];
        const row = document.createElement('div');
        row.className = 'track-row';
        const node = document.createElement('button');
        node.type = 'button';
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
        // 插播：任選一首成為下一首；再按一次取消
        const insert = document.createElement('button');
        insert.type = 'button';
        insert.className = 'track-insert';
        insert.innerHTML =
          '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 5v6a4 4 0 0 0 4 4h11m0 0-4-4m4 4-4 4" /></svg><span>插播</span>';
        insert.onclick = () => {
          if (!upNext || s.index === currentIndex) return;
          if (upNext.has(s.index)) upNext.remove(s.index);
          else upNext.insert(s.index, currentIndex, nextOf(currentIndex), nextOf(s.index));
        };
        row.append(node, insert);
        list.append(row);
        const names = s.cast.map(([sheet, index, name]) => (cast[sheet]?.[index]?.name || '') + name);
        items.push({
          row,
          node,
          insert,
          index: s.index,
          track,
          title: s.title,
          group,
          duration,
          match: normal([track, node.title, s.ver, group.label, s.tv, s.series, ...names].join(' ')),
        });
      }
    // 插播狀態：列上的按鈕標成「下一首／插播 N」，清單上方顯示接下來要播的插播歌
    function refresh() {
      const queue = upNext ? upNext.queue() : [];
      const resume = upNext ? upNext.resume() : null;
      const byIndex = new Map(items.map((item) => [item.index, item]));
      for (const item of items) {
        const pos = queue.indexOf(item.index);
        const current = item.index === currentIndex;
        const queued = pos >= 0 && !current;
        item.row.classList.toggle('queued', queued);
        item.insert.disabled = current;
        item.insert.classList.toggle('on', queued);
        item.insert.setAttribute('aria-pressed', String(queued));
        item.insert.querySelector('span').textContent = queued ? (pos === 0 ? '下一首' : '插播 ' + (pos + 1)) : '插播';
        const hint = current
          ? item.title + '（播放中）'
          : (queued ? '取消插播：' : '插播：') + item.title + (queued ? '' : '（設為下一首）');
        item.insert.title = hint;
        item.insert.setAttribute('aria-label', hint);
      }
      // 佇列空的時候，只有「插播後要回到的那首」和目前歌曲的正常下一首不同，才需要提示
      const returning = resume != null && resume !== nextOf(currentIndex) ? byIndex.get(resume) : null;
      const upcoming = queue.length ? byIndex.get(queue[0]) : returning || null;
      strip.hidden = !upcoming;
      if (!upcoming) return;
      stripLabel.textContent = queue.length ? '插播' : '接著回到';
      stripTitle.textContent = String(upcoming.track).padStart(2, '0') + '　' + upcoming.title;
      stripMore.textContent = queue.length > 1 ? '＋' + (queue.length - 1) + ' 首' : '';
      stripClear.hidden = !queue.length;
      const order = queue.map((i) => byIndex.get(i)).filter(Boolean);
      const resumeItem = resume != null ? byIndex.get(resume) : null;
      const rows = order.map((item, index) => ({
        item,
        note: index === 0 ? '下一首' : '插播 ' + (index + 1),
      }));
      if (resumeItem && order[order.length - 1] !== resumeItem) rows.push({ item: resumeItem, note: '接著回到' });
      stripList.replaceChildren(
        ...rows.map(({ item, note }) => {
          const row = document.createElement('li');
          const num = document.createElement('span');
          const title = document.createElement('span');
          const label = document.createElement('small');
          num.className = 'num';
          title.className = 'title';
          num.textContent = String(item.track).padStart(2, '0');
          title.textContent = item.title;
          label.textContent = note;
          row.append(num, title, label);
          return row;
        }),
      );
      const summary = queue.length
        ? '插播順序：' + rows.map(({ item }) => item.title).join(' → ')
        : '插播的歌播完後回到原本的下一首：' + upcoming.title;
      strip.title = summary;
      stripFold.querySelector('summary').title = summary;
    }
    function update() {
      const q = normal(filter.value);
      const selected = category.value;
      let n = 0;
      let seconds = 0;
      for (const { row, group, match, duration } of items) {
        const included = !selected || selected === group.id || selected === group.kind;
        row.hidden = !included || !match.includes(q);
        if (!row.hidden) {
          n++;
          seconds += duration;
        }
      }
      $('count').textContent = n + ' 首' + (n && Number.isFinite(seconds) ? ' · ' + SongOrder.formatDuration(seconds) : '');
      $('empty').hidden = !!n;
      list.scrollTop =
        q || !currentRow || currentRow.parentElement.hidden
          ? 0
          : Math.max(0, currentRow.offsetTop - list.offsetTop - list.clientHeight / 3);
    }
    category.onchange = update;
    filter.oninput = update;
    upNext?.onChange?.(refresh);
    refresh();
    return index => {
      currentRow?.removeAttribute('aria-current');
      currentIndex = index;
      currentRow = items.find((item) => item.index === index)?.node;
      currentRow?.setAttribute('aria-current', 'true');
      refresh();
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

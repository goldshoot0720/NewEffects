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
    if (e.key === 'Escape' && deck.classList.contains('full-window')) fallback();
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
  const filter = $('filter'),
    list = $('tracks');
  function drawQueue({ groups, current, cast, changeSong }) {
    const normal = (s) => s.normalize('NFKC').toLowerCase().replace(/\s/g, '');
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
          '<span class="index"><span class="num"></span><span class="bars" aria-hidden="true"><i></i><i></i><i></i></span></span><span class="portrait"></span><span class="track-copy"><strong></strong><small></small></span>';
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
        node.title = s.title + ' · ' + sub;
        if (current === s.index) {
          node.setAttribute('aria-current', 'true');
          currentRow = node;
          node.onclick = () => $('play').click();
        } else node.onclick = () => changeSong(s.index);
        list.append(node);
        const names = s.cast.map(([sheet, index, name]) => (cast[sheet]?.[index]?.name || '') + name);
        items.push({
          node,
          match: normal([track, node.title, s.ver, group.label, s.tv, s.series, ...names].join(' ')),
        });
      }
    function update() {
      const q = normal(filter.value);
      let n = 0;
      for (const { node, match } of items) {
        node.hidden = !match.includes(q);
        if (!node.hidden) n++;
      }
      $('count').textContent = n + ' 首';
      $('empty').hidden = !!n;
      list.scrollTop = q ? 0 : Math.max(0, currentRow.offsetTop - list.offsetTop - list.clientHeight / 3);
    }
    filter.oninput = update;
    update();
  }
  window.PVControls = { drawQueue, setPlaying, trackFill };
})();

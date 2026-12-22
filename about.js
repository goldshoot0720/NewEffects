const film = document.querySelector('#film');
const choices = [...document.querySelectorAll('[data-film]')];
const description = document.querySelector('#description');
const download = document.querySelector('#download');
const preview = document.querySelector('#preview');
const previewTitle = document.querySelector('#previewTitle');
const trailer = document.querySelector('#trailer');
const routes = document.querySelector('#routes');
const enlarged = document.querySelector('#enlarged');
const save = preview.querySelector('.save');
const trailers = [...document.querySelectorAll('[data-trailer]')];

function selectFilm(choice, play) {
  const key = choice.dataset.film;
  const name = choice.querySelector('span').textContent;
  const path = 'assets/promo/' + key;
  for (const button of choices) button.setAttribute('aria-pressed', String(button === choice));
  if (film.getAttribute('src') !== path + '.webm?v=169-90-20261222') {
    film.pause();
    film.poster = path + '.jpg?v=169-90-20261222';
    film.src = path + '.webm?v=169-90-20261222';
    film.setAttribute('aria-label', name);
    film.parentElement.classList.toggle('vertical', key === 'mobile');
    download.href = film.src;
    download.download = 'NewEffects-' + key + '.webm';
  }
  description.textContent = key === 'web' ? '網頁實機畫面' : '以網頁版示範' + (key === 'mobile' ? '手機' : '電腦') + ' App 介面';
  if (play) film.play().catch(() => {
    if (film.error) description.textContent = '瀏覽器無法播放，可下載影片觀看。';
  });
}
for (const button of choices) {
  button.onclick = () => {
    history.replaceState(null, '', '#' + button.dataset.film);
    selectFilm(button, true);
  };
}

function showPreview(button, play) {
  const card = button.closest('article');
  const key = button.dataset.trailer;
  const name = card.querySelector('h3').textContent;
  const title = card.id === 'adventure' ? name + ' · ' : '《' + name + '》';
  routes.hidden = key !== 'galgame-walkthrough';
  film.pause();
  trailer.pause();
  trailer.hidden = !key;
  enlarged.hidden = !!key;
  preview.classList.toggle('posterView', !key);
  if (key) {
    previewTitle.textContent = title + button.querySelector('span').textContent;
    trailer.setAttribute('aria-label', previewTitle.textContent);
    const revision = card.id === 'adventure' ? '?v=20261222-novel1' : key.startsWith('engagement-') ? '?v=20261222' : '?v=short-2';
    trailer.poster = 'assets/promo/' + key + '.jpg' + revision;
    trailer.src = 'assets/promo/' + key + '.webm' + revision;
    save.href = trailer.src;
    save.download = 'NewEffects-' + key + '.webm';
  } else {
    previewTitle.textContent = title + '電影海報';
    enlarged.src = button.querySelector('img').src;
    enlarged.alt = previewTitle.textContent;
    save.href = enlarged.src;
    save.download = 'NewEffects-' + card.id + '-poster.webp';
  }
  save.querySelector('span').textContent = key ? '下載影片' : '下載海報';
  if (!preview.open) preview.showModal();
  if (play && key) trailer.play().catch(() => {
    if (trailer.error) previewTitle.textContent += '（請下載影片觀看）';
  });
}
for (const button of document.querySelectorAll('.poster, [data-trailer]')) {
  button.onclick = () => {
    if (button.dataset.trailer) history.replaceState(null, '', '#' + button.dataset.trailer);
    showPreview(button, true);
  };
}
const routeButtons = [...routes.querySelectorAll('button')];
function updateRoute() {
  if (routes.hidden) return;
  const active = routeButtons.findLast(button => trailer.currentTime >= Number(button.dataset.time));
  for (const button of routeButtons) {
    if (button === active) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  }
}
trailer.addEventListener('loadedmetadata', updateRoute);
trailer.addEventListener('timeupdate', updateRoute);
for (const button of routeButtons) {
  button.onclick = () => {
    trailer.currentTime = Number(button.dataset.time);
    trailer.play().catch(() => {});
  };
}
function closePreview() {
  trailer.pause();
  preview.close();
}
preview.querySelector('button').onclick = closePreview;
preview.addEventListener('cancel', () => trailer.pause());
preview.addEventListener('click', event => {
  if (event.target !== preview) return;
  const {left,right,top,bottom} = preview.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) closePreview();
});
preview.addEventListener('close', () => {
  if (preview.open) return;
  trailer.pause();
  if (trailers.some(b => '#' + b.dataset.trailer === location.hash)) {
    history.replaceState(null, '', location.hash.startsWith('#galgame-') ? '#adventure' : '#previews');
  }
});
function fromHash() {
  const movie = trailers.find(b => '#' + b.dataset.trailer === location.hash);
  if (movie) {
    movie.closest('article').scrollIntoView({block:'center'});
    showPreview(movie, false);
  } else {
    if (preview.open) closePreview();
    const choice = choices.find(b => '#' + b.dataset.film === location.hash);
    if (choice) selectFilm(choice, false);
  }
}
window.addEventListener('hashchange', fromHash);
fromHash();

async function showStats() {
  const response = await fetch('about-stats.json');
  if (!response.ok) throw new Error('無法載入統計');
  const { tracks, duration, files, code, languages } = await response.json();
  const count = new Intl.NumberFormat('zh-TW');
  document.querySelector('#catalog').textContent = tracks + ' 首歌曲　·　總長 ' + duration;
  document.querySelector('#total').textContent = count.format(code);
  document.querySelector('#scope').textContent = '以 cloc 統計 ' + files + ' 個原始碼檔案，排除空行、註解、字幕與資料檔。';
  const colors = ['#b69aff', '#ff96be', '#72c6eb', '#89e1c0', '#f4c177', '#94a4fd', '#f49179', '#b6d778', '#c3bed1'];
  for (const [i, {name, lines}] of languages.entries()) {
    const part = document.createElement('span');
    const item = document.createElement('li');
    const number = document.createElement('span');
    part.style.flex = String(lines);
    part.style.backgroundColor = colors[i % colors.length];
    item.style.setProperty('--dot', part.style.backgroundColor);
    number.textContent = count.format(lines);
    item.append(name, number);
    document.querySelector('.meter').append(part);
    document.querySelector('#languages').append(item);
  }
}
showStats().catch(() => { document.querySelector('#scope').textContent = '統計資料載入失敗，請重新整理。'; });

const film = document.querySelector('#film');
const choices = [...document.querySelectorAll('[data-film]')];
const description = document.querySelector('#description');
const download = document.querySelector('#download');

function selectFilm(choice, play) {
  const key = choice.dataset.film;
  const name = choice.querySelector('span').textContent;
  const path = 'assets/promo/' + key;
  for (const button of choices) button.setAttribute('aria-pressed', String(button === choice));
  if (film.getAttribute('src') !== path + '.webm') {
    film.pause();
    film.poster = path + '.jpg';
    film.src = path + '.webm';
    film.setAttribute('aria-label', name);
    film.parentElement.classList.toggle('vertical', key === 'mobile');
    download.href = film.src;
    download.download = 'NewEffects-' + key + '.webm';
  }
  description.textContent = key === 'web' ? '網頁實機畫面' : '以網頁版示範 ' + (key === 'mobile' ? '手機' : '電腦') + ' App 介面';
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
function fromHash() {
  selectFilm(choices.find(b => '#' + b.dataset.film === location.hash) || choices[0], false);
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

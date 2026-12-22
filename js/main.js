'use strict';

// Меню остаётся доступным и при отключённом JavaScript.
function setupMenu() {
  const header = document.querySelector('.header');
  const button = header.querySelector('.header__toggle');
  const menu = header.querySelector('.header__nav');
  const compact = window.matchMedia('(max-width: 58rem)');

  function setOpen(open) {
    menu.classList.toggle('header__nav_open', open);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  }

  header.classList.add('header_compact');
  button.hidden = false;
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    setOpen(open);
    if (open) menu.querySelector('a').focus({ preventScroll: true });
  });

  document.addEventListener('click', event => {
    if (!button.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('header__nav_open')) {
      setOpen(false);
      button.focus();
    }
  });
  header.addEventListener('focusout', event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setOpen(false);
  });
  compact.addEventListener('change', () => setOpen(false));
}

// Фон. В режиме экономии трафика или уменьшения движения ждём нажатия.
// При прокрутке и во время просмотра трейлера фон останавливается.
function setupBackground() {
  const video = document.querySelector('.hero__video');
  const button = document.querySelector('.hero__toggle');
  const icon = button?.querySelector('use');
  const trailer = document.querySelector('.trailer__video');
  const mobile = window.matchMedia('(max-width: 45rem)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let enabled = !reducedMotion.matches && !navigator.connection?.saveData;
  let visible = false;

  function setButton(playing) {
    button?.setAttribute('aria-label', playing ? 'Приостановить фоновое видео' : 'Включить фоновое видео');
    icon?.setAttribute('href', playing ? '#icon-pause' : '#icon-play');
  }

  let request = null;
  let objectUrl = '';

  function clearSource() {
    request?.abort();
    request = null;
    video.pause();
    video.classList.remove('hero__video_ready');
    video.removeAttribute('src');
    video.load();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = '';
  }

  async function prepareVideo() {
    const source = mobile.matches ? video.dataset.mobile : video.dataset.wide;
    // При открытии index.html с диска fetch недоступен.
    if (location.protocol === 'file:') {
      video.src = source;
      return;
    }

    const current = new AbortController();
    request = current;
    if (button) button.hidden = true;
    try {
      // Дожидаемся всех байтов выбранной версии ролика.
      const response = await fetch(source, { signal: current.signal });
      if (response.status !== 200) throw new Error('HTTP ' + response.status);
      const file = await response.blob();
      if (current.signal.aborted) return;
      objectUrl = URL.createObjectURL(file);
      video.src = objectUrl;
    } catch (error) {
      if (current.signal.aborted) return;
      console.warn('Не удалось загрузить фоновое видео', error);
      enabled = false;
      setButton(false);
    } finally {
      if (request === current) {
        request = null;
        if (button) button.hidden = false;
      }
    }
  }

  function canPlay() {
    return enabled && visible && !document.hidden && trailer.paused;
  }

  async function syncPlayback() {
    if (!canPlay()) {
      video.pause();
      return;
    }
    if (request || !video.paused) return;
    if (!video.hasAttribute('src')) await prepareVideo();
    // Пока шла загрузка, зритель мог прокрутить страницу или включить трейлер.
    if (!canPlay() || !video.hasAttribute('src') || !video.paused) return;
    video.muted = true;
    try {
      await video.play();
    } catch (error) {
      if (error.name === 'AbortError') return;
      enabled = false;
      setButton(false);
    }
  }

  if (button) button.hidden = false;
  button?.addEventListener('click', () => {
    enabled = video.paused;
    if (!trailer.paused) trailer.pause();
    syncPlayback();
  });
  video.addEventListener('playing', () => {
    video.classList.add('hero__video_ready');
    setButton(true);
  });
  video.addEventListener('pause', () => setButton(false));
  video.addEventListener('error', () => {
    video.classList.remove('hero__video_ready');
    if (button) button.hidden = true;
  });
  reducedMotion.addEventListener('change', () => {
    enabled = !reducedMotion.matches && !navigator.connection?.saveData;
    syncPlayback();
  });
  mobile.addEventListener('change', () => {
    clearSource();
    if (button) button.hidden = false;
    syncPlayback();
  });
  document.addEventListener('visibilitychange', syncPlayback);
  trailer.addEventListener('play', syncPlayback);
  trailer.addEventListener('pause', syncPlayback);

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  });
  observer.observe(video);
}

// Трейлер запускается со звуком только после команды зрителя.
function setupTrailer() {
  const video = document.querySelector('.trailer__video');
  const start = document.querySelector('.trailer__start');
  const fallback = document.querySelector('.trailer__fallback');

  function showCover() {
    start.hidden = false;
    video.controls = false;
  }

  function showFallback() {
    start.hidden = true;
    video.controls = true;
    fallback.hidden = false;
  }

  showCover();
  start.addEventListener('click', () => {
    start.hidden = true;
    video.controls = true;
    video.focus({ preventScroll: true });
    video.play().catch(showFallback);
  });
  video.addEventListener('error', showFallback);
  video.addEventListener('ended', () => {
    video.load();
    showCover();
  });
}

// Карту загружаем только по нажатию. Обычная ссылка работает и без dialog.
function setupMap() {
  const dialog = document.querySelector('.viewer');
  if (!dialog.showModal) return;
  const content = dialog.querySelector('.viewer__content');
  const link = document.querySelector('[data-map]');
  const external = dialog.querySelector('.viewer__external');

  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    external.href = link.href;
    external.hidden = false;
    content.replaceChildren(document.querySelector('#map').content.cloneNode(true));
    dialog.showModal();
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => content.replaceChildren());
}

setupMenu();
setupTrailer();
setupMap();
setupBackground();

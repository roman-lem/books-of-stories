'use strict';

// Вставьте между кавычками числовой ID счётчика. Пустая строка отключает Метрику.
const METRIKA_ID = '';

function setupCookies() {
  // Согласие для превью не переносим на подключённый счётчик.
  const key = 'kniga-skazok:analytics:v1:' + (METRIKA_ID || 'preview');
  const banner = document.querySelector('.cookies');
  const settings = document.querySelector('[data-cookie-settings]');
  const choices = banner.querySelectorAll('[data-consent]');
  let requested = false;
  let consent = readConsent();

  function readConsent() {
    try {
      const value = localStorage.getItem(key);
      return value === 'accepted' || value === 'declined' ? value : null;
    } catch {
      return null;
    }
  }

  function showBanner(visible) {
    banner.hidden = !visible;
    settings.setAttribute('aria-expanded', String(visible));
    choices.forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.consent === consent));
    });
  }

  function updateAnalytics() {
    if (consent !== 'accepted') {
      // После отзыва согласия выгружаем уже запущенный сторонний скрипт.
      if (requested) window.location.reload();
      return;
    }

    // Для локального просмотра и незаполненного ID сетевых запросов нет.
    if (requested || !/^[1-9]\d*$/.test(METRIKA_ID) || location.protocol === 'file:') return;
    requested = true;

    // Очередь команд до загрузки библиотеки Яндекс Метрики.
    window.ym = window.ym || function () {
      window.ym.a = window.ym.a || [];
      window.ym.a.push(arguments);
    };
    window.ym.l = Date.now();

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://mc.yandex.ru/metrika/tag.js';
    document.head.append(script);
    window.ym(Number(METRIKA_ID), 'init', {
      webvisor: false,
      clickmap: false,
      trackLinks: false
    });
  }

  choices.forEach(button => {
    button.addEventListener('click', () => {
      const fromSettings = Boolean(consent);
      consent = button.dataset.consent;
      try {
        localStorage.setItem(key, consent);
      } catch {
        // При запрете хранилища выбор действует до закрытия страницы.
      }
      showBanner(false);
      if (fromSettings) settings.focus({ preventScroll: true });
      updateAnalytics();
    });
  });

  settings.addEventListener('click', () => {
    showBanner(banner.hidden || !consent);
    if (!banner.hidden) {
      const selected = banner.querySelector('[aria-pressed="true"]');
      (selected || choices[0]).focus();
    }
  });

  // Синхронизируем выбор между вкладками и при возврате из истории браузера.
  function restoreConsent() {
    consent = readConsent();
    showBanner(!consent);
    updateAnalytics();
  }

  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) restoreConsent();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) restoreConsent();
  });

  settings.hidden = false;
  showBanner(!consent);
  updateAnalytics();
}

setupCookies();

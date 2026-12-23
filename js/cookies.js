'use strict';

// Вставьте между кавычками числовой ID счётчика. Пустая строка отключает Метрику.
const METRIKA_ID = '115285275';
const MAIL_COUNTER_ID = '3831096';

function initMailCounter() {
  if (document.getElementById('tmr-code')) return;

  window._tmr = window._tmr || [];

  window._tmr.push({
    id: MAIL_COUNTER_ID,
    type: 'pageView',
    start: Date.now()
  });

  const script = document.createElement('script');

  script.id = 'tmr-code';
  script.async = true;
  script.src = 'https://top-fwz1.mail.ru/js/code.js';

  document.head.append(script);
}

function setupCookies() {
  // Согласие для превью не переносим на подключённый счётчик.
  const key = `kniga-skazok:analytics:v2:${METRIKA_ID}:${MAIL_COUNTER_ID}`;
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
      if (requested) window.location.reload();
      return;
    }

    if (requested || location.protocol === 'file:') return;

    requested = true;

    // Яндекс Метрика
    if (/^[1-9]\d*$/.test(METRIKA_ID)) {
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

    // Top.Mail.Ru
    if (/^[1-9]\d*$/.test(MAIL_COUNTER_ID)) {
      initMailCounter();
    }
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

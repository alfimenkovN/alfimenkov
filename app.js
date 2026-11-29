(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const config = window.SITE_CONFIG || {};
  const calculator = $('#calculator');
  const typeSelect = $('#siteType');
  const pageOutput = $('#pageCount');
  const totalOutput = $('#total');
  const summaryOutput = $('#calcSummary');
  const discussButton = $('#discussProject');
  let pages = 1;

  function selectedExtras() {
    return $$('input[type="checkbox"]:checked', calculator).map(input => ({
      name: input.value || (input.id === 'animation' ? 'Микроанимации и эффекты' : input.id === 'catalog' ? 'Каталог товаров' : input.parentElement.querySelector('span:not(.fake-check)')?.textContent.trim() || 'Дополнительная опция'),
      cost: Number(input.dataset.cost || 0)
    }));
  }

  function updateEstimate() {
    const base = Number(typeSelect.value);
    const extras = selectedExtras();
    const total = base === 0 ? null : base + Math.max(0, pages - 1) * 700 + extras.reduce((sum, item) => sum + item.cost, 0);
    const formatted = total === null ? 'По договорённости' : total.toLocaleString('ru-RU') + ' ₽';
    totalOutput.textContent = formatted;
    $('#estimateNote').textContent = base === 0
      ? 'Стоимость индивидуального проекта обсуждается отдельно.'
      : 'Включено: базовая цена, дополнительные страницы и выбранные опции.';
    const typeName = typeSelect.options[typeSelect.selectedIndex].text.split(' — ')[0];
    const summary = `${typeName}; страниц: ${pages}; опции: ${extras.map(item => item.name).join(', ') || 'нет'}; оценка: ${formatted}`;
    summaryOutput.value = summary;
    discussButton.dataset.summary = summary;
    discussButton.dataset.type = typeName;
  }

  $('#minus').addEventListener('click', () => {
    pages = Math.max(1, pages - 1);
    pageOutput.textContent = pages;
    updateEstimate();
  });
  $('#plus').addEventListener('click', () => {
    pages = Math.min(30, pages + 1);
    pageOutput.textContent = pages;
    updateEstimate();
  });
  typeSelect.addEventListener('change', updateEstimate);
  $$('input[type="checkbox"]', calculator).forEach(input => input.addEventListener('change', updateEstimate));
  updateEstimate();

  // Contact destinations are configured in config.js.
  const telegramLink = $('#telegramLink');
  const vkLink = $('#vkLink');
  const phoneLink = $('#phoneLink');
  if (config.telegram) telegramLink.href = `https://t.me/${String(config.telegram).replace(/^@/, '')}`;
  if (config.vkProfile) vkLink.href = config.vkProfile;
  if (config.phone) phoneLink.href = `tel:${String(config.phone).replace(/[^\d+]/g, '')}`;
  else phoneLink.hidden = true;

  // Carry the current calculator result into the contact form.
  discussButton.addEventListener('click', () => {
    const typeName = discussButton.dataset.type || 'Лендинг';
    $('#formType').value = typeName;
    $('#contact').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const description = $('textarea[name="description"]');
    description.value = `Хочу обсудить проект. Предварительный расчёт: ${discussButton.dataset.summary || ''}`;
    window.setTimeout(() => $('input[name="name"]').focus({ preventScroll: true }), 550);
  });

  function buildMessage(form) {
    const data = new FormData(form);
    const fields = [
      ['Имя', data.get('name')],
      ['Контакт для связи', data.get('contact')],
      ['Тип сайта', data.get('type')],
      ['Бюджет', data.get('budget')],
      ['Описание проекта', data.get('description')],
      ['Расчёт стоимости', data.get('calculator')]
    ];
    return 'Новая заявка с сайта NIKITA ALFIMENKOV\n\n' + fields
      .filter(([, value]) => String(value || '').trim())
      .map(([label, value]) => `${label}: ${String(value).trim()}`)
      .join('\n');
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try { await navigator.clipboard.writeText(text); return true; } catch (_) {}
    }
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(field);
    field.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch (_) {}
    field.remove();
    return copied;
  }

  const form = $('#leadForm');
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const status = $('.form-status', form);
    if (!config.telegram) {
      status.textContent = 'Не настроен Telegram username. Проверьте config.js.';
      return;
    }
    const username = String(config.telegram).replace(/^@/, '').trim();
    const message = buildMessage(form);
    const webUrl = `https://t.me/${encodeURIComponent(username)}?text=${encodeURIComponent(message)}`;
    status.textContent = 'Открываем Telegram с подготовленной заявкой. Проверьте текст и нажмите «Отправить».';
    window.location.assign(webUrl);
  });

  $$('[data-send-vk]').forEach(button => {
    button.addEventListener('click', async () => {
      if (!form.reportValidity()) return;
      const status = $('.form-status', form);
      const copied = await copyText(buildMessage(form));
      status.textContent = copied
        ? 'Заявка скопирована. В VK откройте сообщения, вставьте текст и отправьте его.'
        : 'Не удалось автоматически скопировать заявку. Откройте VK и скопируйте данные вручную.';
      if (config.vkProfile) window.open(config.vkProfile, '_blank', 'noopener');
    });
  });

  // Mobile navigation.
  const menuButton = $('.menu-toggle');
  const nav = $('.main-nav');
  menuButton.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  });
  $$('.main-nav a').forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
  }));

  // Reveal sections in a progressive, staggered sequence.
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const revealItems = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    document.body.classList.add('js-ready');
    revealItems.forEach((element, index) => {
      element.style.setProperty('--delay', `${(index % 4) * 75}ms`);
      element.classList.add(index % 2 ? 'from-right' : 'from-left');
    });
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06, rootMargin: '0px 0px 70px 0px' });
    revealItems.forEach(element => observer.observe(element));
    window.setTimeout(() => revealItems.forEach(element => {
      const rect = element.getBoundingClientRect();
      if (rect.top < innerHeight + 100 && rect.bottom > -100) element.classList.add('visible');
    }), 1100);
  } else {
    revealItems.forEach(element => element.classList.add('visible'));
  }

  // Scroll progress and timeline visual.
  const progress = $('.scroll-progress');
  const updateScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  };
  addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();

  const observedSections = $$('.portrait-spread, .workflow');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          sectionObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2 });
    observedSections.forEach(section => sectionObserver.observe(section));
  } else observedSections.forEach(section => section.classList.add('in-view'));

  // Desktop-only cursor response; touch devices use press feedback instead.
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduceMotion) {
    $$('.magnetic').forEach(element => {
      element.addEventListener('pointermove', event => {
        const rect = element.getBoundingClientRect();
        const dx = (event.clientX - rect.left - rect.width / 2) * 0.08;
        const dy = (event.clientY - rect.top - rect.height / 2) * 0.12;
        element.style.transform = `translate(${dx}px, ${dy}px)`;
      });
      element.addEventListener('pointerleave', () => { element.style.transform = ''; });
    });
    const hero = $('.hero');
    hero.addEventListener('pointermove', event => {
      const x = (event.clientX / innerWidth - .5) * 8;
      const y = (event.clientY / innerHeight - .5) * 6;
      $('.hero-image').style.transform = `scale(1.055) translate(${x}px, ${y}px)`;
    });
    hero.addEventListener('pointerleave', () => { $('.hero-image').style.transform = ''; });
  }

  // Soft tactile press state on both mouse and touch.
  $$('a, button').forEach(element => {
    element.addEventListener('pointerdown', () => element.classList.add('is-pressed'), { passive: true });
    const release = () => element.classList.remove('is-pressed');
    element.addEventListener('pointerup', release, { passive: true });
    element.addEventListener('pointercancel', release, { passive: true });
    element.addEventListener('pointerleave', release, { passive: true });
  });
})();

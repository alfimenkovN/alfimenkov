(() => {
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const config = window.SITE_CONFIG || {};
  // Interactive five-step client brief + server-side lead delivery.
  const leadDialog = $('#leadDialog');
  const briefForm = $('#briefForm');
  const briefSteps = $$('.step');
  const briefState = {
    type: 'Лендинг',
    business: '',
    goal: 'Получать заявки и обращения',
    style: 'Премиальный минимализм',
    features: [],
    budget: '15 000–30 000 ₽',
    deadline: 'В течение месяца',
    name: '',
    contact: '',
    phone: '',
    description: '',
    calculator: ''
  };
  let briefStep = 0;
  const briefLabels = ['О проекте','Задача бизнеса','Дизайн и функции','Бюджет и сроки','Контакты'];

  function updateBriefView() {
    briefSteps.forEach((section, index) => {
      const active = index === briefStep;
      section.hidden = !active;
      section.classList.toggle('is-active', active);
    });
    const success = briefStep === 5;
    $('#briefActions').hidden = success;
    $('#briefStepCount').textContent = success ? '05 / 05' : `${String(briefStep+1).padStart(2,'0')} / 05`;
    $('#briefStepLabel').textContent = success ? 'Готово' : briefLabels[briefStep];
    $('#briefProgressFill').style.width = `${success ? 100 : ((briefStep+1)/5)*100}%`;
    $('#briefBack').disabled = briefStep === 0;
    $('#briefNext').hidden = briefStep === 4;
    $('#briefSubmit').hidden = briefStep !== 4;
    $('#briefStatus').textContent = '';
  }

  function setBriefChoice(group, value) {
    briefState[group] = value;
    const container = briefForm.querySelector(`[data-brief-group="${group}"]`);
    if (container) {
      container.querySelectorAll('.choice').forEach(button => {
        button.classList.toggle('is-selected', button.dataset.value === value);
      });
    }
  }

  briefForm.querySelectorAll('[data-brief-group]').forEach(group => {
    group.addEventListener('click', event => {
      const button = event.target.closest('[data-value]');
      if (!button) return;
      setBriefChoice(group.dataset.briefGroup, button.dataset.value);
    });
  });

  briefForm.querySelectorAll('[data-brief-field]').forEach(field => {
    field.addEventListener('input', () => {
      briefState[field.dataset.briefField] = field.value.trim();
    });
  });

  briefForm.querySelectorAll('input[name="features"]').forEach(input => {
    input.addEventListener('change', () => {
      briefState.features = [...briefForm.querySelectorAll('input[name="features"]:checked')].map(item => item.value);
    });
  });

  function validateBriefStep() {
    if (briefStep === 1 && !briefForm.querySelector('[name="business"]').value.trim()) {
      $('#briefStatus').textContent = 'Укажите сферу или название проекта.';
      briefForm.querySelector('[name="business"]').focus();
      return false;
    }
    if (briefStep === 4) {
      const name = briefForm.querySelector('[name="name"]');
      const contact = briefForm.querySelector('[name="contact"]');
      if (!name.value.trim()) {
        $('#briefStatus').textContent = 'Укажите, как к вам обращаться.';
        name.focus();
        return false;
      }
      if (!contact.value.trim()) {
        $('#briefStatus').textContent = 'Оставьте Telegram или email для ответа.';
        contact.focus();
        return false;
      }
      if (!$('#briefConsent').checked) {
        $('#briefStatus').textContent = 'Подтвердите согласие на обработку данных.';
        $('#briefConsent').focus();
        return false;
      }
    }
    return true;
  }

  function openLeadDialog(event) {
    briefState.calculator = '';
    briefStep = 0;
    updateBriefView();
    leadDialog.classList.remove('is-closing');
    if (typeof leadDialog.showModal === 'function') leadDialog.showModal();
    else leadDialog.setAttribute('open', '');
  }

  function closeLeadDialogAnimated() {
    if (!leadDialog.open) return;
    leadDialog.classList.add('is-closing');
    window.setTimeout(() => {
      if (leadDialog.open) leadDialog.close();
      leadDialog.classList.remove('is-closing');
    }, 360);
  }

  $$('[data-open-brief], #openBriefFromContact').forEach(el => el.addEventListener('click', openLeadDialog));
  $('#closeLeadDialog').addEventListener('click', closeLeadDialogAnimated);
  $('#briefDone').addEventListener('click', closeLeadDialogAnimated);
  $('#briefNext').addEventListener('click', () => {
    if (!validateBriefStep()) return;
    briefStep = Math.min(4, briefStep + 1);
    updateBriefView();
  });
  $('#briefBack').addEventListener('click', () => {
    if (briefStep > 0) {
      briefStep -= 1;
      updateBriefView();
    }
  });
  leadDialog.addEventListener('click', event => {
    if (event.target === leadDialog) closeLeadDialogAnimated();
  });
  leadDialog.addEventListener('cancel', event => {
    event.preventDefault();
    closeLeadDialogAnimated();
  });

  function buildBriefPayload() {
    const name = briefForm.querySelector('[name="name"]').value.trim();
    const contact = briefForm.querySelector('[name="contact"]').value.trim();
    const phone = briefForm.querySelector('[name="phone"]').value.trim();
    const business = briefForm.querySelector('[name="business"]').value.trim();
    const description = briefForm.querySelector('[name="description"]').value.trim();
    return {
      ...briefState,
      name, contact, phone, business, description,
      features: [...briefForm.querySelectorAll('input[name="features"]:checked')].map(item => item.value),
      source: window.location.href,
      submittedAt: new Date().toISOString(),
      website: briefForm.querySelector('[name="website"]').value
    };
  }

  function briefMessage(payload, requestId) {
    const rows = [
      `НОВАЯ ЗАЯВКА · NIKITA ALFIMENKOV`,
      `Номер: ${requestId}`,
      `Имя: ${payload.name}`,
      `Контакт: ${payload.contact}`,
      `Телефон: ${payload.phone || 'Не указан'}`,
      `Тип сайта: ${payload.type}`,
      `Бизнес: ${payload.business}`,
      `Цель: ${payload.goal}`,
      `Стиль: ${payload.style}`,
      `Функции: ${payload.features.join(', ') || 'Не указаны'}`,
      `Бюджет: ${payload.budget}`,
      `Срок: ${payload.deadline}`,
      `Комментарий: ${payload.description || 'Нет'}`,
      `Калькулятор: ${payload.calculator || 'Не использовался'}`
    ];
    return rows.join('\n');
  }

  briefForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (briefStep !== 4 || !validateBriefStep()) return;
    const payload = buildBriefPayload();
    const status = $('#briefStatus');
    const submit = $('#briefSubmit');
    const endpoint = String(config.leadEndpoint || '').trim();

    if (payload.website) return; // honeypot for simple spam bots
    if (!endpoint) {
      status.textContent = 'Приём заказов ещё не подключён. Нужно указать адрес серверного обработчика в config.js.';
      return;
    }

    submit.disabled = true;
    submit.classList.add('is-loading');
    status.textContent = 'Отправляем заказ…';

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) {
        throw new Error(result.error || 'Не удалось отправить заявку. Попробуйте ещё раз.');
      }
      $('#briefRequestNumber').textContent = `Заявка № ${result.requestId || 'принята'}`;
      briefStep = 5;
      updateBriefView();
    } catch (error) {
      status.textContent = error.message || 'Ошибка отправки. Проверьте соединение и попробуйте ещё раз.';
    } finally {
      submit.disabled = false;
      submit.classList.remove('is-loading');
    }
  });


  // Telegram / VK links from config
  const tg = $('#telegramLink');
  if (config.telegram) tg.href = `https://t.me/${config.telegram.replace(/^@/,'')}`;
  const vk = $('#vkLink');
  if (config.vkProfile) vk.href = config.vkProfile;

  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Mobile menu: opens as a glass sheet, closes on link, outside tap or Escape
  const menuButton = $('.menu-toggle'), nav = $('.nav'), header = $('.header');
  function setMenu(open) {
    nav.classList.toggle('open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  }
  menuButton.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  $$('.nav a').forEach(link => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('pointerdown', e => { if (nav.classList.contains('open') && !header.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  // One passive scroll handler per frame: header thickens, current section lights up in the menu
  let ticking = false;
  function onScroll() {
    ticking = false;
    header.classList.toggle('is-scrolled', window.scrollY > 24);
  }
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  if ('IntersectionObserver' in window) {
    const links = new Map($$('.nav a').map(a => [a.getAttribute('href').slice(1), a]));
    const spy = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      links.forEach((a, id) => { const on = id === entry.target.id; a.classList.toggle('active', on); on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
    }), { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((a, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
  }

  // Blur-in on scroll, staggered inside each group. Content stays visible without observers.
  try {
    const groups = ['.project', '.price-list li', '.about p', '.contact-grid > *', '.links a'];
    const items = groups.flatMap(sel => $$(sel));
    if ('IntersectionObserver' in window && !reduce) {
      root.classList.add('js');
      groups.forEach(sel => {
        const seen = new Map();
        $$(sel).forEach(el => { const k = el.parentElement; const n = seen.get(k) || 0; seen.set(k, n + 1); el.style.setProperty('--i', n); });
      });
      items.forEach(el => el.classList.add('reveal'));
      const io = new IntersectionObserver(entries => entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); }
      }), { threshold: 0.06, rootMargin: '0px 0px -40px 0px' });
      items.forEach(el => io.observe(el));
      setTimeout(() => items.forEach(el => { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in'); }), 900);
    }
  } catch (e) { /* content simply stays visible */ }

  // Glass interactions: light that follows the pointer, ripple where you press
  const GLASS = '.header,.project,.price-list li,.show-copy,.brief-cta,.links a,.hero-facts li,.steps li,.btn,.header-cta,.menu-toggle';
  if (canHover && !reduce) {
    let raf = 0, last;
    document.addEventListener('pointermove', e => {
      last = e;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const el = last.target.closest && last.target.closest(GLASS);
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (last.clientX - r.left) + 'px');
        el.style.setProperty('--my', (last.clientY - r.top) + 'px');
      });
    }, { passive: true });
  }
  if (!reduce) {
    const PRESS = '.btn,.header-cta,.menu-toggle,.choice,.links a,.features span,.dialog-close';
    document.addEventListener('pointerdown', e => {
      const el = e.target.closest && e.target.closest(PRESS);
      if (!el || el.disabled) return;
      const r = el.getBoundingClientRect();
      const d = Math.max(r.width, r.height) * 2.2;
      const dot = document.createElement('span');
      dot.className = 'ripple';
      dot.style.cssText = `--x:${e.clientX - r.left}px;--y:${e.clientY - r.top}px;--d:${d}px`;
      el.appendChild(dot);
      dot.addEventListener('animationend', () => dot.remove(), { once: true });
    }, { passive: true });
  }
})();

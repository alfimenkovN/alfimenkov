(() => {
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const config = window.SITE_CONFIG || {};
  const typeSelect = $('#siteType'), pageOutput = $('#pageCount'), totalOutput = $('#total');
  let pages = 1;

  function selectedExtras() {
    return $$('input[type="checkbox"]:checked', $('#calculator')).map(el => ({
      name: el.hasAttribute('value') ? el.value : (el.id === 'animation' ? 'Микроанимации и эффекты' : el.id === 'catalog' ? 'Каталог товаров' : el.parentElement.querySelector('span:not(.custom-check)')?.textContent?.trim() || 'Дополнительная опция'),
      cost: Number(el.dataset.cost || 0)
    }));
  }
  function calculate() {
    const base = Number(typeSelect.value);
    const extraPages = Math.max(0, pages - 1) * 700;
    const extras = selectedExtras();
    const total = base === 0 ? null : base + extraPages + extras.reduce((sum, item) => sum + item.cost, 0);
    totalOutput.textContent = total === null ? 'По договорённости' : total.toLocaleString('ru-RU') + ' ₽';
    $('#estimateNote').textContent = base === 0 ? 'Стоимость индивидуального проекта обсуждается отдельно.' : 'Включено: базовая цена, страницы и выбранные опции.';
    const typeName = typeSelect.options[typeSelect.selectedIndex].text.split(' — ')[0];
    const summary = `${typeName}; страниц: ${pages}; опции: ${extras.map(x=>x.name).join(', ') || 'нет'}; оценка: ${total === null ? 'по договорённости' : total.toLocaleString('ru-RU')+' ₽'}`;
    const calcSummaryField = $('#calcSummary');
    if (calcSummaryField) calcSummaryField.value = summary;
    $('#discussProject').dataset.summary = summary;
    $('#discussProject').dataset.type = typeName;
  }
  $('#minus').addEventListener('click', () => { pages = Math.max(1, pages - 1); pageOutput.textContent = pages; calculate(); });
  $('#plus').addEventListener('click', () => { pages = Math.min(30, pages + 1); pageOutput.textContent = pages; calculate(); });
  typeSelect.addEventListener('change', calculate);
  $$('#calculator input[type="checkbox"]').forEach(el => el.addEventListener('change', calculate));
  // Interactive five-step client brief + server-side lead delivery.
  const leadDialog = $('#leadDialog');
  const briefForm = $('#briefForm');
  const briefSteps = $$('.brief-step');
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
      container.querySelectorAll('.brief-choice').forEach(button => {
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

  function openLeadDialog() {
    const calculatorButton = $('#discussProject');
    if (calculatorButton?.dataset.type) setBriefChoice('type', calculatorButton.dataset.type);
    briefState.calculator = calculatorButton?.dataset.summary || '';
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

  $('#discussProject').addEventListener('click', openLeadDialog);
  $('#openBriefFromContact').addEventListener('click', openLeadDialog);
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
      status.textContent = 'Приём заявок ещё не подключён. Нужно указать адрес серверного обработчика в config.js.';
      return;
    }

    submit.disabled = true;
    submit.classList.add('is-loading');
    status.textContent = 'Отправляем заявку…';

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

  calculate();

  // Contact links only become clickable when real destinations are configured.
  const tg = $('#telegramLink');
  if (config.telegram) tg.href = `https://t.me/${config.telegram.replace(/^@/,'')}`;
  if (config.telegram) $('#contactConfigNote').textContent = 'Контактные ссылки настроены в config.js.';

  // Mobile navigation
  const menuButton = $('.menu-toggle'), nav = $('.nav');
  menuButton.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuButton.setAttribute('aria-expanded', String(open));
  });
  $$('.nav a').forEach(link => link.addEventListener('click', () => { nav.classList.remove('open'); menuButton.setAttribute('aria-expanded','false'); }));

  // Subtle stagger on repeated cards and rows for a more polished reveal.
  $$('.reveal').forEach((el, index) => {
    el.style.setProperty('--reveal-delay', `${(index % 5) * 65}ms`);
    // Alternate directional entrances for a subtle cinematic, liquid-like reveal.
    if (!el.classList.contains('from-left') && !el.classList.contains('from-right')) {
      el.classList.add(index % 2 ? 'from-right' : 'from-left');
    }
  });

  // Thin reading-progress indicator.
  const progress = document.createElement('div');
  progress.className = 'reading-progress';
  progress.setAttribute('aria-hidden', 'true');
  document.body.appendChild(progress);
  const updateProgress = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, window.scrollY / max) : 0;
    progress.style.transform = `scaleX(${ratio})`;
  };
  window.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();

  // Reliable scroll reveals: use a low threshold so short mobile cards animate too.
  // Content always fails open if the observer is unavailable or the page is restored.
  try {
    const revealItems = $$('.reveal');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if ('IntersectionObserver' in window && !reduceMotion) {
      document.body.classList.add('reveal-ready');
      const revealObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.01, rootMargin: '0px 0px 90px 0px' });
      revealItems.forEach(el => revealObserver.observe(el));
      // Never leave an element hidden if a mobile browser pauses observers.
      window.setTimeout(() => {
        revealItems.forEach(el => {
          const rect = el.getBoundingClientRect();
          if (rect.top < window.innerHeight + 120 && rect.bottom > -120) el.classList.add('visible');
        });
      }, 900);
      window.addEventListener('pageshow', () => revealItems.forEach(el => {
        if (el.getBoundingClientRect().top < window.innerHeight + 80) el.classList.add('visible');
      }));
    } else revealItems.forEach(el => el.classList.add('visible'));
  } catch (error) {
    $$('.reveal').forEach(el => el.classList.add('visible'));
  }

  // Tactile feedback for touch and mouse: quick press-in, then a soft release.
  const interactiveItems = $$('a, button, .demo-item, .project-card, .price-row, .process-step');
  interactiveItems.forEach(el => {
    el.addEventListener('pointerdown', () => el.classList.add('is-pressed'), { passive: true });
    const release = () => el.classList.remove('is-pressed');
    el.addEventListener('pointerup', release, { passive: true });
    el.addEventListener('pointercancel', release, { passive: true });
    el.addEventListener('pointerleave', release, { passive: true });

  });

  // Subtle pointer parallax for the hero sculpture and atmospheric depth.
  const hero = $('.hero');
  const heroArt = $('.hero-art');
  if (hero && heroArt && window.matchMedia('(pointer:fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    hero.addEventListener('pointermove', event => {
      const rect = hero.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      heroArt.style.setProperty('--pointer-x', `${x * 12}px`);
      heroArt.style.setProperty('--pointer-y', `${y * 12}px`);
      heroArt.style.transform = `translate3d(${x * 12}px,${y * 12}px,0)`;
    });
    hero.addEventListener('pointerleave', () => {
      heroArt.style.transform = '';
    });
  }

  // Slight image-card depth on desktop; disabled for touch devices.
  $$('.project-card').forEach(card => {
    const visual = $('.project-visual', card);
    if (!visual || !window.matchMedia('(pointer:fine)').matches) return;
    visual.addEventListener('pointermove', event => {
      const r = visual.getBoundingClientRect();
      const rx = ((event.clientY-r.top)/r.height-.5)*-2;
      const ry = ((event.clientX-r.left)/r.width-.5)*2;
      visual.style.transform = `perspective(1000px) rotateX(${rx*.8}deg) rotateY(${ry*.8}deg)`;
    });
    visual.addEventListener('pointerleave', () => visual.style.transform = '');
  });


  // The metallic sculpture is tied to page progress, like a product film.
  (function bindScrollSculpture(){
    const sculpture = document.getElementById('scrollSculpture');
    if (!sculpture) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    let raf = 0;
    let pointerX = 0, pointerY = 0;
    function render(){
      raf = 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / max));
      const spin = progress * 520;
      const drift = Math.sin(progress * Math.PI * 2.4) * 52 + progress * 115;
      const tilt = Math.sin(progress * Math.PI * 2) * 11;
      sculpture.style.setProperty('--scroll-rotate', `${spin}deg`);
      sculpture.style.setProperty('--scroll-rotate-b', `${62 - spin * .72}deg`);
      sculpture.style.setProperty('--body-yaw', `${-17 + spin * .16}deg`);
      sculpture.style.setProperty('--scroll-drift', `${drift}px`);
      sculpture.style.setProperty('--scroll-tilt', `${tilt}deg`);
      sculpture.style.setProperty('--pointer-x', `${pointerX}px`);
      sculpture.style.setProperty('--pointer-y', `${pointerY}px`);
      sculpture.style.opacity = String(.58 - Math.max(0, progress - .86) * 2.1);
    }
    function requestRender(){ if (!raf) raf = requestAnimationFrame(render); }
    window.addEventListener('scroll', requestRender, {passive:true});
    window.addEventListener('resize', requestRender, {passive:true});
    if (window.matchMedia('(pointer:fine)').matches){
      window.addEventListener('pointermove', event => {
        pointerX = (event.clientX / window.innerWidth - .5) * 14;
        pointerY = (event.clientY / window.innerHeight - .5) * 10;
        requestRender();
      }, {passive:true});
    }
    render();
  })();

  // Premium entrance: the entry screen dissolves into the NA signature without a hard cut.
  (function runBrandIntro(){
    const gate=document.getElementById('entryGate');
    const enter=document.getElementById('entryStart');
    const audio=document.getElementById('introAudio');
    const overlay=document.getElementById('introOverlay');
    const lockup=document.getElementById('introLockup');
    const target=document.querySelector('.header .brand');
    const skip=document.getElementById('introSkip');
    if(!gate||!enter||!overlay||!lockup||!target)return;

    const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let started=false,finished=false;
    document.body.classList.add('intro-active','entry-locked');

    function finish(){
      if(finished)return;
      finished=true;
      document.body.classList.remove('intro-active','entry-locked','intro-transition');
      document.body.classList.add('intro-done');
      overlay.classList.add('leaving');
      window.setTimeout(()=>overlay.remove(),1100);
    }
    function lift(){
      if(finished)return;
      overlay.classList.add('lifting');
      const from=lockup.getBoundingClientRect();
      const name=document.querySelector('.intro-name').getBoundingClientRect();
      const to=target.getBoundingClientRect();
      const scale=Math.max(.34,Math.min(.58,to.height/Math.max(name.height,1)));
      const fromX=from.left+from.width/2,fromY=from.top+from.height/2;
      const nameX=name.left+name.width/2,nameY=name.top+name.height/2;
      const dx=to.left+to.width/2-(fromX+(nameX-fromX)*scale);
      const dy=to.top+to.height/2-(fromY+(nameY-fromY)*scale);
      lockup.style.transition='transform 1.55s cubic-bezier(.2,.8,.15,1),opacity 1.1s';
      lockup.style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(${scale})`;
      window.setTimeout(finish,1640);
    }
    function playSequence(){
      document.body.classList.add('intro-started');
      overlay.classList.remove('leaving');
      overlay.style.opacity='';
      overlay.style.visibility='';
      overlay.style.pointerEvents='';
      if(reduced){finish();return}
      window.setTimeout(()=>overlay.classList.add('name-revealed'),1780);
      window.setTimeout(lift,4250);
      window.setTimeout(finish,6100);
    }
    enter.addEventListener('click',()=>{
      if(started)return;
      started=true;
      enter.disabled=true;

      // Start audio in the actual user gesture, so mobile browsers allow playback.
      if(audio){
        audio.currentTime=0;
        audio.volume=.72;
        const playback=audio.play();
        if(playback&&typeof playback.catch==='function'){
          playback.catch(()=>gate.classList.add('audio-unavailable'));
        }
      }

      // Reveal the intro beneath the gate, then dissolve the gate over it.
      document.body.classList.add('intro-transition');
      gate.classList.add('handoff');

      if(reduced){
        window.setTimeout(()=>{
          gate.remove();
          finish();
        },380);
        return;
      }

      window.setTimeout(playSequence,360);
      window.setTimeout(()=>gate.remove(),1640);
    });
    if(skip)skip.addEventListener('click',finish);
    overlay.addEventListener('click',event=>{if(event.target===overlay)finish()});
  })();

  // Premium custom selector: native select remains the calculator's source of truth.
  (function setupPremiumSelect(){
    const root = document.getElementById('premiumSiteSelect');
    if (!root) return;
    const native = root.querySelector('select');
    const trigger = root.querySelector('.premium-select-trigger');
    const value = root.querySelector('.premium-select-value');
    const options = [...root.querySelectorAll('[role="option"]')];
    function sync(){
      const selected = native.options[native.selectedIndex];
      const parts = selected.text.split(' — ');
      value.innerHTML = `${parts[0]} <small>${parts[1] || ''}</small>`;
      options.forEach(button => {
        const active = button.dataset.value === native.value;
        button.setAttribute('aria-selected', String(active));
      });
    }
    function setOpen(open){
      root.classList.toggle('is-open', open);
      trigger.setAttribute('aria-expanded', String(open));
    }
    trigger.addEventListener('click', () => setOpen(!root.classList.contains('is-open')));
    options.forEach(button => button.addEventListener('click', () => {
      native.value = button.dataset.value;
      native.dispatchEvent(new Event('change', {bubbles:true}));
      sync();
      setOpen(false);
      trigger.focus();
    }));
    document.addEventListener('pointerdown', event => {
      if (!root.contains(event.target)) setOpen(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') setOpen(false);
      if ((event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') &&
          document.activeElement === trigger) {
        event.preventDefault();
        setOpen(true);
        const selected = options.find(option => option.dataset.value === native.value) || options[0];
        selected?.focus();
      }
    });
    options.forEach((option, index) => option.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        options[(index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length].focus();
      }
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); option.click(); }
    }));
    sync();
  })();

  // Subtle tactile feedback on buttons, including modal actions and stepper controls.
  (function addMicroInteractions(){
    document.addEventListener('pointerdown', event => {
      const button = event.target.closest('button,.button');
      if (!button || button.disabled) return;
      const rect = button.getBoundingClientRect();
      const ripple = document.createElement('span');
      ripple.className = 'ui-ripple';
      ripple.style.left = `${event.clientX - rect.left}px`;
      ripple.style.top = `${event.clientY - rect.top}px`;
      button.appendChild(ripple);
      window.setTimeout(() => ripple.remove(), 700);
    }, {passive:true});
  })();

})();

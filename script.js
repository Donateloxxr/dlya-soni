/* =========================================================
   ДЛЯ СОНИ — интерактив
   ========================================================= */
(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const html = document.documentElement;
  const body = document.body;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------
     1. Прелюдия: конверт
     --------------------------------------------------------- */
  const intro = $('#intro');
  const openLetterBtn = $('#openLetter');
  const siteHeader = $('#siteHeader');
  const mainEl = $('#main');
  const footerEl = $('.site-footer');
  const skipLink = $('.skip-link');

  let introDone = false;
  let petalsStarted = false;

  const setPageInert = (state) => {
    [siteHeader, mainEl, footerEl, skipLink].forEach((el) => {
      if (!el) return;
      el.inert = state;
    });
  };

  const unlockPage = () => {
    html.classList.remove('is-locked');
    setPageInert(false);
  };

  const openIntro = () => {
    if (introDone || !intro) return;
    introDone = true;

    intro.classList.add('is-opening');
    body.classList.add('is-ready');
    openLetterBtn.tabIndex = -1;
    openLetterBtn.setAttribute('aria-disabled', 'true');

    const leaveDelay = reduceMotion ? 40 : 1050;
    const hideDelay = reduceMotion ? 240 : 1950;

    window.setTimeout(() => {
      intro.classList.add('is-leaving');
      unlockPage();
      startPetals();
    }, leaveDelay);

    window.setTimeout(() => {
      intro.hidden = true;
      intro.setAttribute('aria-hidden', 'true');
      const title = $('#heroTitle');
      if (title) title.focus({ preventScroll: true });
    }, hideDelay);
  };

  if (intro && openLetterBtn) {
    html.classList.add('is-locked');
    setPageInert(true);
    openLetterBtn.addEventListener('click', openIntro);
  } else if (intro) {
    intro.hidden = true;
    body.classList.add('is-ready');
  } else {
    body.classList.add('is-ready');
  }

  /* ---------------------------------------------------------
     2. Появление блоков при скролле
     --------------------------------------------------------- */
  const revealEls = $$('[data-reveal]');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* ---------------------------------------------------------
     3. Шапка, меню, подсветка активного раздела
     --------------------------------------------------------- */
  const menuToggle = $('#menuToggle');
  const mobileNav = $('#mobileNav');

  const setMenu = (open) => {
    if (!menuToggle || !mobileNav) return;
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    mobileNav.classList.toggle('is-open', open);
    mobileNav.setAttribute('aria-hidden', String(!open));
  };

  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', (event) => {
      event.stopPropagation();
      setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
    });
    mobileNav.addEventListener('click', (event) => {
      if (event.target.closest('a')) setMenu(false);
    });
    document.addEventListener('click', (event) => {
      if (menuToggle.getAttribute('aria-expanded') !== 'true') return;
      if (!event.target.closest('#siteHeader')) setMenu(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (menuToggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        menuToggle.focus();
      }
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 900) setMenu(false);
    }, { passive: true });
  }

  const onScroll = () => {
    if (siteHeader) siteHeader.classList.toggle('is-scrolled', window.scrollY > 24);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const navLinks = $$('.nav__link, .mobile-nav__link');
  const spySections = ['home', 'letter', 'promises', 'distance', 'reasons', 'hug']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if ('IntersectionObserver' in window && spySections.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = '#' + entry.target.id;
        navLinks.forEach((link) => {
          link.classList.toggle('is-active', entry.target.id !== 'home' && link.getAttribute('href') === id);
        });
      });
    }, { rootMargin: '-44% 0px -52% 0px', threshold: 0 });
    spySections.forEach((section) => spy.observe(section));
  }

  /* ---------------------------------------------------------
     4. Нежная мелодия (Web Audio, без файлов)
     --------------------------------------------------------- */
  const musicBtn = $('#musicToggle');

  const createMusic = () => {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;

    const ctx = new AudioCtor();
    const master = ctx.createGain();
    master.gain.value = 0;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2300;
    filter.Q.value = 0.4;

    const dry = ctx.createGain();
    dry.gain.value = 0.85;
    const wet = ctx.createGain();
    wet.gain.value = 0.3;

    const convolver = ctx.createConvolver();
    const impulseRate = ctx.sampleRate;
    const impulseLength = Math.floor(impulseRate * 2.4);
    const impulse = ctx.createBuffer(2, impulseLength, impulseRate);
    for (let channel = 0; channel < 2; channel += 1) {
      const data = impulse.getChannelData(channel);
      for (let i = 0; i < impulseLength; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / impulseLength, 2.6);
      }
    }
    convolver.buffer = impulse;

    filter.connect(dry);
    dry.connect(master);
    filter.connect(convolver);
    convolver.connect(wet);
    wet.connect(master);
    master.connect(ctx.destination);

    // Dadd9 — Bm7 — Gmaj7 — Aadd9
    const chords = [
      [50, 57, 62, 64, 66],
      [47, 54, 59, 62, 66],
      [43, 50, 55, 59, 66],
      [45, 52, 57, 61, 64]
    ];
    const pattern = [0, 2, 3, 4, 3, 2, 4, 1];
    const STEP = 0.38;
    const TOTAL_STEPS = 32;

    let step = 0;
    let timer = null;
    let nextTime = 0;
    let playing = false;

    const midiToHz = (note) => 440 * Math.pow(2, (note - 69) / 12);

    const playNote = (freq, time, duration, peak, type) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(peak, time + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
      osc.connect(gain);
      gain.connect(filter);
      osc.start(time);
      osc.stop(time + duration + 0.1);
    };

    const scheduleStep = (index, time) => {
      const chord = chords[Math.floor(index / 8) % chords.length];
      const position = index % 8;
      const note = chord[pattern[position]];

      playNote(midiToHz(note), time, 2.5, 0.08, 'triangle');
      playNote(midiToHz(note), time, 2.1, 0.028, 'sine');

      if (position === 0) playNote(midiToHz(chord[0] - 12), time, 3.6, 0.15, 'sine');
      if (position === 4) playNote(midiToHz(chord[4] + 12), time, 1.9, 0.02, 'sine');
      if (position === 7) playNote(midiToHz(chord[2] + 12), time + STEP * 0.5, 1.6, 0.015, 'sine');
    };

    const scheduler = () => {
      const horizon = ctx.currentTime + 0.18;
      while (nextTime < horizon) {
        scheduleStep(step, nextTime);
        step = (step + 1) % TOTAL_STEPS;
        nextTime += STEP;
      }
    };

    const start = async () => {
      if (ctx.state === 'suspended') await ctx.resume();
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.62, ctx.currentTime + 1.1);
      step = 0;
      nextTime = ctx.currentTime + 0.1;
      scheduler();
      window.clearInterval(timer);
      timer = window.setInterval(scheduler, 80);
      playing = true;
    };

    const stop = () => {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.45);
      window.clearInterval(timer);
      timer = null;
      playing = false;
    };

    return {
      toggle: async () => {
        if (playing) stop();
        else await start();
        return playing;
      }
    };
  };

  if (musicBtn) {
    if (!(window.AudioContext || window.webkitAudioContext)) {
      musicBtn.hidden = true;
    } else {
      let music = null;
      musicBtn.addEventListener('click', async () => {
        try {
          if (!music) music = createMusic();
          if (!music) return;
          const isPlaying = await music.toggle();
          musicBtn.classList.toggle('is-playing', isPlaying);
          musicBtn.setAttribute('aria-pressed', String(isPlaying));
          musicBtn.setAttribute('aria-label', isPlaying ? 'Выключить мелодию' : 'Включить мелодию');
          musicBtn.title = isPlaying ? 'Выключить мелодию' : 'Включить мелодию';
        } catch (error) {
          musicBtn.hidden = true;
        }
      });
    }
  }

  /* ---------------------------------------------------------
     5. Падающие лепестки (canvas)
     --------------------------------------------------------- */
  const petalsCanvas = document.createElement('canvas');
  petalsCanvas.id = 'petals';
  petalsCanvas.setAttribute('aria-hidden', 'true');
  body.insertBefore(petalsCanvas, body.firstChild);
  const petalCtx = petalsCanvas.getContext('2d');

  const PETAL_COLORS = ['#f3b7b0', '#ea8f99', '#f8d4c8', '#dc7183', '#f7e2d6', '#e9a3a4'];
  let petals = [];
  let petalW = 0;
  let petalH = 0;
  let petalRaf = 0;
  let petalLast = 0;

  const makePetal = (initial) => {
    const count = petalW < 700 ? 9 : (petalW < 1100 ? 14 : 19);
    return {
      count,
      x: Math.random() * petalW,
      y: initial ? Math.random() * petalH : -30 - Math.random() * petalH * 0.35,
      size: 6 + Math.random() * 9,
      vy: 18 + Math.random() * 26,
      drift: (Math.random() - 0.5) * 20,
      sway: 16 + Math.random() * 26,
      swaySpeed: 0.5 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 1.1,
      color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
      alpha: 0.26 + Math.random() * 0.28
    };
  };

  const resizePetals = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    petalW = window.innerWidth;
    petalH = window.innerHeight;
    petalsCanvas.width = Math.round(petalW * dpr);
    petalsCanvas.height = Math.round(petalH * dpr);
    petalCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    petals = Array.from({ length: petalW < 700 ? 9 : (petalW < 1100 ? 14 : 19) }, () => makePetal(true));
  };

  const drawPetal = (petal) => {
    const s = petal.size;
    petalCtx.save();
    petalCtx.translate(petal.x, petal.y);
    petalCtx.rotate(petal.rot);
    petalCtx.globalAlpha = petal.alpha;
    petalCtx.fillStyle = petal.color;
    petalCtx.beginPath();
    petalCtx.moveTo(0, -s);
    petalCtx.bezierCurveTo(s * 1.05, -s * 0.65, s * 0.95, s * 0.55, 0, s);
    petalCtx.bezierCurveTo(-s * 0.95, s * 0.55, -s * 1.05, -s * 0.65, 0, -s);
    petalCtx.fill();
    petalCtx.globalAlpha = petal.alpha * 0.5;
    petalCtx.strokeStyle = '#fff7ef';
    petalCtx.lineWidth = Math.max(0.6, s * 0.09);
    petalCtx.beginPath();
    petalCtx.moveTo(0, -s * 0.65);
    petalCtx.quadraticCurveTo(s * 0.22, 0, 0, s * 0.7);
    petalCtx.stroke();
    petalCtx.restore();
  };

  const petalFrame = (time) => {
    if (!petalsStarted) return;
    const dt = Math.min((time - petalLast) / 1000 || 0, 0.05);
    petalLast = time;
    petalCtx.clearRect(0, 0, petalW, petalH);

    petals.forEach((petal) => {
      petal.y += petal.vy * dt;
      petal.x += (petal.drift + Math.sin(petal.phase) * petal.sway) * dt;
      petal.phase += petal.swaySpeed * dt;
      petal.rot += petal.vr * dt;

      if (petal.y > petalH + 30) {
        const fresh = makePetal(false);
        Object.assign(petal, fresh, { y: -30 - Math.random() * 80 });
      }
      if (petal.x < -40) petal.x = petalW + 30;
      if (petal.x > petalW + 40) petal.x = -30;

      drawPetal(petal);
    });

    petalRaf = window.requestAnimationFrame(petalFrame);
  };

  function startPetals() {
    if (petalsStarted || reduceMotion || !petalCtx) return;
    petalsStarted = true;
    resizePetals();
    petalLast = performance.now();
    cancelAnimationFrame(petalRaf);
    petalRaf = window.requestAnimationFrame(petalFrame);
  }

  window.addEventListener('resize', () => {
    if (!petalsStarted) return;
    resizePetals();
  }, { passive: true });

  /* ---------------------------------------------------------
     6. Сердечки при кликах
     --------------------------------------------------------- */
  const fxLayer = $('#fxLayer');
  const FX_COLORS = ['#d95267', '#ee8590', '#b93c56', '#f2a0a5', '#8a3150', '#e77a6f'];

  function burstHearts(x, y, count = 14, spread = 130) {
    if (!fxLayer || reduceMotion) return;
    for (let i = 0; i < count; i += 1) {
      const el = document.createElement('span');
      el.className = 'heart-fx';
      const size = 13 + Math.random() * 17;
      const angle = Math.random() * Math.PI * 2;
      const distance = spread * (0.35 + Math.random() * 0.75);
      const tx = Math.cos(angle) * distance;
      const ty = Math.sin(angle) * distance - 30 - Math.random() * 50;

      el.style.setProperty('--x', `${(x - size / 2).toFixed(1)}px`);
      el.style.setProperty('--y', `${(y - size / 2).toFixed(1)}px`);
      el.style.setProperty('--tx', `${tx.toFixed(1)}px`);
      el.style.setProperty('--ty', `${ty.toFixed(1)}px`);
      el.style.setProperty('--rot', `${((Math.random() - 0.5) * 140).toFixed(0)}deg`);
      el.style.setProperty('--s', (0.75 + Math.random() * 0.6).toFixed(2));
      el.style.setProperty('--sz', `${size.toFixed(1)}px`);
      el.style.setProperty('--dur', `${(0.95 + Math.random() * 0.45).toFixed(2)}s`);
      el.style.setProperty('--c', FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)]);
      el.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-heart"></use></svg>';
      fxLayer.appendChild(el);

      const remove = () => el.remove();
      el.addEventListener('animationend', remove, { once: true });
      window.setTimeout(remove, 1900);
    }
  }

  /* ---------------------------------------------------------
     7. Причины «за что я тебя люблю»
     --------------------------------------------------------- */
  const reasons = [
    'За твой смех. Даже в трубке он делает самый серый день светлее.',
    'За твою заботу. Ты умеешь согревать одним сообщением.',
    'За твои глаза на видео. В них хочется оставаться дольше, чем длится звонок.',
    'За то, как ты превращаешь обычный вечер в переписке в самый тёплый.',
    'За твою искренность. С тобой не нужно никем притворяться — даже за экраном.',
    'За твоё «как ты?», которое всегда так вовремя.',
    'За то, что даже через экран ты делаешь меня лучше.',
    'За твои «обнимаю» в сообщениях — в них весь мир становится тише.',
    'За твоё мягкое сердце и терпение, которых у тебя больше, чем у кого-либо.',
    'За то, что ты — Соня. И этого уже более чем достаточно.'
  ];

  const reasonCard = $('#reasonCard');
  const reasonText = $('#reasonText');
  const reasonNum = $('#reasonNum');
  const reasonDots = $('#reasonDots');
  const nextReasonBtn = $('#nextReason');

  if (reasonCard && reasonText && reasonNum && reasonDots && nextReasonBtn) {
    let currentReason = 0;
    let switching = false;

    const pad = (value) => String(value).padStart(2, '0');

    const dots = reasons.map((_, index) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'reason-dot';
      dot.setAttribute('aria-label', `Причина ${index + 1}`);
      dot.addEventListener('click', () => goToReason(index));
      reasonDots.appendChild(dot);
      return dot;
    });

    const renderReason = () => {
      reasonText.textContent = reasons[currentReason];
      reasonNum.innerHTML = `${pad(currentReason + 1)} <i>/ ${reasons.length}</i>`;
      dots.forEach((dot, index) => {
        dot.classList.toggle('is-active', index === currentReason);
        if (index === currentReason) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
    };

    function goToReason(nextIndex) {
      if (nextIndex === currentReason || switching) return;
      switching = true;
      reasonCard.classList.add('is-changing');

      window.setTimeout(() => {
        currentReason = nextIndex;
        renderReason();
        reasonCard.classList.remove('is-changing');
        window.setTimeout(() => { switching = false; }, reduceMotion ? 0 : 280);
      }, reduceMotion ? 0 : 250);
    }

    nextReasonBtn.addEventListener('click', () => {
      goToReason((currentReason + 1) % reasons.length);
    });

    renderReason();
  }

  /* ---------------------------------------------------------
     8. Обнимашки через экран
     --------------------------------------------------------- */
  const hugBtn = $('#hugBtn');
  const hugMessage = $('#hugMessage');
  const hugCountEl = $('#hugCount');
  const hugWordEl = $('#hugWord');

  const hugFixedMessages = [
    '',
    'Обнимаю крепко-крепко. Через экран — но ты чувствуешь, как я скучаю?',
    'Ещё чуть-чуть тепла. И ещё немного нежности — прямо в твой телефон.',
    'Ты — моя самая любимая. Это официально, даже на расстоянии.',
    'Я рядом. Пусть пока и через экран.'
  ];
  const hugExtraMessages = [
    'Обнимаю так, чтобы всё плохое растворилось — даже сквозь километры.',
    'Сколько бы раз ты ни нажала — я всё ещё здесь, в твоём телефоне и в твоём сердце.',
    'Ты самое тёплое место на всей планете. И оно у меня в телефоне.',
    'Сердце у меня большое, но ты в нём — главная.',
    'Ещё одно объятие через экран. И ещё одно. И ещё…'
  ];

  const pluralRu = (value, forms) => {
    const lastTwo = value % 100;
    const lastOne = value % 10;
    if (lastOne === 1 && lastTwo !== 11) return forms[0];
    if (lastOne >= 2 && lastOne <= 4 && (lastTwo < 12 || lastTwo > 14)) return forms[1];
    return forms[2];
  };

  let hugs = 0;
  let extraIndex = 0;

  if (hugBtn) {
    hugBtn.addEventListener('click', () => {
      hugs += 1;

      if (hugCountEl) hugCountEl.textContent = String(hugs);
      if (hugWordEl) hugWordEl.textContent = pluralRu(hugs, ['раз', 'раза', 'раз']);

      if (hugMessage) {
        hugMessage.textContent = hugs < hugFixedMessages.length
          ? hugFixedMessages[hugs]
          : hugExtraMessages[extraIndex++ % hugExtraMessages.length];
        hugMessage.classList.remove('is-new');
        void hugMessage.offsetWidth;
        hugMessage.classList.add('is-new');
      }

      hugBtn.classList.remove('is-bouncing');
      void hugBtn.offsetWidth;
      hugBtn.classList.add('is-bouncing');

      const rect = hugBtn.getBoundingClientRect();
      burstHearts(rect.left + rect.width / 2, rect.top + rect.height / 2, hugs > 15 ? 10 : 16, 125);
    });

    hugBtn.addEventListener('animationend', (event) => {
      if (event.animationName === 'hugPop') hugBtn.classList.remove('is-bouncing');
    });
  }

  /* ---------------------------------------------------------
     9. Если прелюдии нет — запускаем лепестки сразу
     --------------------------------------------------------- */
  if (!intro) startPetals();
})();

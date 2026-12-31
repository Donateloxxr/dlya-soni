/* =========================================================
   С Новым годом, любимая Соня!
   Интерактив: снег, счётчик, шар желаний, подарок
   ========================================================= */
(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const rand = (min, max) => Math.random() * (max - min) + min;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const html = document.documentElement;

  const onMediaChange = (mq, callback) => {
    if (mq.addEventListener) mq.addEventListener('change', callback);
    else if (mq.addListener) mq.addListener(callback);
  };

  const debounce = (fn, wait = 150) => {
    let timer = 0;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), wait);
    };
  };

  /* =======================================================
     ЧАСТИЦЫ (конфетти, сердечки, искры)
     ======================================================= */
  const FX = (() => {
    const canvas = $('#fxCanvas');
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const COLORS = ['#ff8fd2', '#ffb3e2', '#c2a8ff', '#8bd4ff', '#8ff1df', '#ffe5a8', '#ffffff', '#ffb27a'];
    const MAX = 520;
    let width = 0;
    let height = 0;
    let particles = [];
    let rafId = 0;
    let lastTime = 0;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function roundRect(c, x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h / 2);
      c.beginPath();
      c.moveTo(x + radius, y);
      c.arcTo(x + w, y, x + w, y + h, radius);
      c.arcTo(x + w, y + h, x, y + h, radius);
      c.arcTo(x, y + h, x, y, radius);
      c.arcTo(x, y, x + w, y, radius);
      c.closePath();
    }

    function drawSparkle(c, x, y, size, rot, alpha, color) {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.globalAlpha = alpha;
      c.fillStyle = color;
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const radius = i % 2 === 0 ? size : size * 0.28;
        const angle = i * (Math.PI / 4) - Math.PI / 2;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
      c.fill();
      c.restore();
    }

    function drawHeart(c, x, y, size, rot, alpha, color) {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.globalAlpha = alpha;
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(0, size * 0.42);
      c.bezierCurveTo(-size * 1.15, -size * 0.28, -size * 0.62, -size * 1.05, 0, -size * 0.42);
      c.bezierCurveTo(size * 0.62, -size * 1.05, size * 1.15, -size * 0.28, 0, size * 0.42);
      c.closePath();
      c.fill();
      c.restore();
    }

    function add(p) {
      if (particles.length >= MAX) particles.splice(0, particles.length - MAX + 1);
      particles.push(p);
    }

    function schedule() {
      if (rafId) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }

    function tick(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.034);
      lastTime = now;
      ctx.clearRect(0, 0, width, height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += dt;
        if (p.age >= p.life) {
          particles.splice(i, 1);
          continue;
        }

        p.vy += (p.gravity || 0) * dt;
        const drag = Math.pow(p.drag || 0.99, dt * 60);
        p.vx *= drag;
        p.vy *= drag;

        if (p.type === 'confetti') {
          p.vx += Math.sin(p.age * p.flutterFreq + p.phase) * p.flutter * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vr * dt;

          const progress = p.age / p.life;
          const fade = progress > 0.72 ? Math.max(0, (1 - progress) / 0.28) : Math.min(1, progress / 0.06);
          const alpha = (p.alpha || 1) * fade;
          const squash = Math.cos(p.age * p.spin + p.phase);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.scale(1, 0.35 + Math.abs(squash) * 0.65);
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          if (p.round) {
            ctx.beginPath();
            ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
            ctx.fill();
          } else {
            roundRect(ctx, -p.w / 2, -p.h / 2, p.w, p.h, p.h * 0.3);
            ctx.fill();
          }
          ctx.restore();
        } else if (p.type === 'sparkle') {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vr * dt;
          const progress = p.age / p.life;
          const fade = progress > 0.55 ? Math.max(0, (1 - progress) / 0.45) : Math.min(1, progress / 0.08);
          const twinkle = 0.65 + 0.35 * Math.sin(p.age * 12 + p.phase);
          drawSparkle(ctx, p.x, p.y, p.size * twinkle, p.rot, fade, p.color);
        } else if (p.type === 'heart') {
          p.vx += Math.sin(p.age * p.flutterFreq + p.phase) * p.flutter * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vr * dt;
          const progress = p.age / p.life;
          const fade = progress > 0.6 ? Math.max(0, (1 - progress) / 0.4) : Math.min(1, progress / 0.1);
          const scale = 0.65 + Math.min(1, progress * 5) * 0.35;
          drawHeart(ctx, p.x, p.y, p.size * scale, p.rot, fade, p.color);
        }
      }

      if (particles.length) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
        ctx.clearRect(0, 0, width, height);
      }
    }

    function confettiBurst({ x, y, count = 48, angle = -Math.PI / 2, spread = Math.PI * 0.7, power = 760, gravity = 980 }) {
      for (let i = 0; i < count; i++) {
        const a = angle + rand(-spread / 2, spread / 2);
        const speed = power * rand(0.42, 1);
        add({
          type: 'confetti', x, y,
          vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
          gravity, drag: 0.985,
          w: rand(6, 11), h: rand(9, 18), round: Math.random() < 0.14,
          color: pick(COLORS), rot: rand(0, Math.PI * 2), vr: rand(-10, 10),
          spin: rand(5, 11), flutter: rand(18, 70), flutterFreq: rand(2, 5), phase: rand(0, 6.28),
          age: 0, life: rand(1.9, 3.3), alpha: rand(0.82, 1)
        });
      }
      schedule();
    }

    function sparkles({ x, y, count = 16, power = 320, spread = Math.PI * 2, angle = -Math.PI / 2 }) {
      for (let i = 0; i < count; i++) {
        const a = spread >= Math.PI * 1.9 ? rand(0, Math.PI * 2) : angle + rand(-spread / 2, spread / 2);
        const speed = power * rand(0.3, 1);
        add({
          type: 'sparkle', x: x + rand(-8, 8), y: y + rand(-8, 8),
          vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - rand(0, 40),
          gravity: rand(10, 70), drag: 0.925,
          size: rand(4, 10.5), color: pick(['#ffffff', '#ffe8b0', '#ffd1ee', '#c3e8ff', '#d9c8ff']),
          rot: rand(0, Math.PI * 2), vr: rand(-4, 4), phase: rand(0, 6.28),
          age: 0, life: rand(0.65, 1.2)
        });
      }
      schedule();
    }

    function hearts({ x, y, count = 9, power = 260 }) {
      for (let i = 0; i < count; i++) {
        const a = -Math.PI / 2 + rand(-0.95, 0.95);
        const speed = power * rand(0.45, 1);
        add({
          type: 'heart', x: x + rand(-16, 16), y: y + rand(-10, 10),
          vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
          gravity: rand(80, 170), drag: 0.984,
          size: rand(6, 12.5), color: pick(['#ff8fd2', '#ffb4e2', '#ff6fbe', '#ffd0ec', '#c5a8ff']),
          rot: rand(-0.35, 0.35), vr: rand(-0.9, 0.9),
          flutter: rand(30, 90), flutterFreq: rand(2.4, 4.6), phase: rand(0, 6.28),
          age: 0, life: rand(1.25, 2.1)
        });
      }
      schedule();
    }

    function rain(count = 54) {
      for (let i = 0; i < count; i++) {
        const fromTop = Math.random() < 0.72;
        const x = rand(0, width);
        const y = fromTop ? rand(-height * 0.25, -16) : rand(-40, height * 0.2);
        add({
          type: 'confetti', x, y,
          vx: rand(-55, 55), vy: rand(70, 230),
          gravity: rand(40, 110), drag: 0.994,
          w: rand(5, 10), h: rand(8, 16), round: Math.random() < 0.18,
          color: pick(COLORS), rot: rand(0, 6.28), vr: rand(-7, 7),
          spin: rand(4, 9), flutter: rand(24, 70), flutterFreq: rand(2, 4.2), phase: rand(0, 6.28),
          age: 0, life: rand(2.9, 4.8), alpha: rand(0.75, 1)
        });
      }
      schedule();
    }

    function celebrate() {
      confettiBurst({ x: width * 0.06, y: height * 0.9, count: 46, angle: -Math.PI / 3.05, spread: 0.62, power: 920, gravity: 1000 });
      confettiBurst({ x: width * 0.94, y: height * 0.9, count: 46, angle: -Math.PI + Math.PI / 3.05, spread: 0.62, power: 920, gravity: 1000 });
      hearts({ x: width * 0.5, y: height * 0.62, count: 12, power: 330 });
      rain(46);
    }

    function celebrateSecond() {
      sparkles({ x: width * 0.5, y: height * 0.42, count: 26, power: 420 });
      confettiBurst({ x: width * 0.5, y: height * 0.58, count: 30, angle: -Math.PI / 2, spread: Math.PI * 1.6, power: 560, gravity: 900 });
    }

    resize();
    window.addEventListener('resize', debounce(resize, 120));
    window.addEventListener('scroll', () => {
      // частицы живут в координатах окна; при скролле просто даём им догореть
    }, { passive: true });

    return { confettiBurst, sparkles, hearts, celebrate, celebrateSecond, resize };
  })();

  /* =======================================================
     ФОН: звёзды и снег
     ======================================================= */
  function initSky() {
    const canvas = $('#skyCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let stars = [];
    let flakes = [];
    let rafId = 0;
    let lastTime = 0;
    let time = 0;
    // Снег идёт всегда — это часть праздника. При «уменьшении движения» он просто чуть спокойнее.
    let motion = reduceMotion.matches ? 0.72 : 1;

    function build() {
      const area = width * height;
      const starCount = clamp(Math.round(area / 8200), 50, 200);
      const flakeCount = clamp(Math.round(area / 7600), 74, 250);

      stars = Array.from({ length: starCount }, () => ({
        x: rand(0, width),
        y: rand(0, height * 0.9),
        r: rand(0.45, 1.55),
        alpha: rand(0.25, 0.88),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.35, 1.3),
        warm: Math.random() < 0.24
      }));

      flakes = Array.from({ length: flakeCount }, () => {
        const layer = Math.random();
        let near = false;
        let big = false;
        let radius;
        let speed;
        let alpha;
        let sway;

        if (layer < 0.18) {
          // близкие крупные снежинки — мягкие, с сиянием
          near = true;
          big = true;
          radius = rand(2.8, 5.2);
          speed = rand(46, 88);
          alpha = rand(0.55, 0.9);
          sway = rand(14, 34);
        } else if (layer < 0.54) {
          // средний план
          big = Math.random() < 0.5;
          radius = big ? rand(2.1, 3.3) : rand(1.4, 2.3);
          speed = rand(28, 56);
          alpha = rand(0.5, 0.92);
          sway = rand(10, 24);
        } else {
          // дальние мелкие снежинки — медленные и лёгкие
          radius = rand(0.9, 1.8);
          speed = rand(14, 30);
          alpha = rand(0.34, 0.74);
          sway = rand(6, 16);
        }

        return {
          x: rand(-20, width + 20),
          y: rand(-height, height),
          r: radius,
          speed,
          drift: rand(-10, 10),
          sway,
          swaySpeed: rand(0.35, 0.95),
          phase: rand(0, Math.PI * 2),
          alpha,
          near,
          big
        };
      });
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    }

    function drawStars() {
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const twinkle = 0.6 + 0.4 * Math.sin(time * s.speed + s.phase);
        ctx.globalAlpha = s.alpha * twinkle;
        ctx.fillStyle = s.warm ? '#ffe6bd' : '#e6efff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        if (s.r > 1.15) {
          ctx.globalAlpha = s.alpha * twinkle * 0.35;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function drawFlake(f) {
      ctx.fillStyle = '#ffffff';
      if (f.r > 2.6) {
        ctx.globalAlpha = f.alpha * 0.16;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = f.alpha * 0.46;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 1.55, 0, Math.PI * 2);
        ctx.fill();
      } else if (f.r > 2) {
        ctx.globalAlpha = f.alpha * 0.2;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = f.alpha;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }

    function update(dt) {
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speed * dt;
        f.x += (f.drift + Math.sin(time * f.swaySpeed + f.phase) * f.sway) * dt;
        if (f.y > height + 16) {
          f.y = -16;
          f.x = rand(-10, width + 10);
        }
        if (f.x < -28) f.x = width + 24;
        else if (f.x > width + 28) f.x = -24;
      }
    }

    function render(dt) {
      ctx.clearRect(0, 0, width, height);
      drawStars();
      if (dt > 0) update(dt);
      for (let i = 0; i < flakes.length; i++) drawFlake(flakes[i]);
      ctx.globalAlpha = 1;
    }

    function frame(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.034);
      lastTime = now;
      const step = dt * motion;
      time += step;
      render(step);
      if (!document.hidden) {
        rafId = requestAnimationFrame(frame);
      } else {
        rafId = 0;
      }
    }

    function start() {
      if (rafId || document.hidden) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(frame);
    }

    function stop() {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    }

    resize();
    start();

    window.addEventListener('resize', debounce(resize, 140));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else start();
    });
    onMediaChange(reduceMotion, () => {
      motion = reduceMotion.matches ? 0.72 : 1;
    });
  }

  /* =======================================================
     КУРСОРНОЕ СВЕЧЕНИЕ
     ======================================================= */
  function initCursorGlow() {
    const glow = $('#cursorGlow');
    if (!glow || !finePointer.matches || reduceMotion.matches) return;

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let x = targetX;
    let y = targetY;
    let rafId = 0;

    function loop() {
      x += (targetX - x) * 0.13;
      y += (targetY - y) * 0.13;
      glow.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      if (Math.abs(targetX - x) + Math.abs(targetY - y) > 0.5) {
        rafId = requestAnimationFrame(loop);
      } else {
        rafId = 0;
      }
    }

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      targetX = e.clientX;
      targetY = e.clientY;
      glow.classList.add('is-on');
      if (!rafId) rafId = requestAnimationFrame(loop);
    }, { passive: true });

    document.addEventListener('pointerleave', () => glow.classList.remove('is-on'));
    window.addEventListener('blur', () => glow.classList.remove('is-on'));
  }

  /* =======================================================
     ШАПКА, МЕНЮ, ПРОКРУТКА
     ======================================================= */
  function initHeader() {
    const header = $('#siteHeader');
    const progress = $('#scrollProgress');
    if (!header) return;

    let ticking = false;
    function update() {
      ticking = false;
      const y = window.scrollY || window.pageYOffset || 0;
      header.classList.toggle('is-scrolled', y > 18);
      if (progress) {
        const max = Math.max(1, html.scrollHeight - window.innerHeight);
        progress.style.width = `${clamp((y / max) * 100, 0, 100).toFixed(2)}%`;
      }
    }
    function onScroll() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', debounce(update, 120));
    update();
  }

  function initMenu() {
    const header = $('#siteHeader');
    const button = $('#menuBtn');
    const menu = $('#mobileMenu');
    if (!header || !button || !menu) return;

    function setOpen(open) {
      button.setAttribute('aria-expanded', String(open));
      button.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-hidden', String(!open));
    }

    button.addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(button.getAttribute('aria-expanded') !== 'true');
    });

    $$('a', menu).forEach((link) => link.addEventListener('click', () => setOpen(false)));

    document.addEventListener('click', (e) => {
      if (button.getAttribute('aria-expanded') !== 'true') return;
      if (!menu.contains(e.target) && !button.contains(e.target)) setOpen(false);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        button.focus();
      }
    });

    window.addEventListener('resize', debounce(() => {
      if (window.innerWidth > 960) setOpen(false);
    }, 120));

    // Подсветка активного раздела
    const map = {
      home: 'home', countdown: 'home', reasons: 'reasons', letter: 'letter', wishes: 'wishes', gift: 'gift'
    };
    const links = $$('.nav__link, .mobile-menu a');
    function setActive(id) {
      links.forEach((link) => link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`));
    }
    const sections = Object.keys(map).map((id) => document.getElementById(id)).filter(Boolean);
    if ('IntersectionObserver' in window && sections.length) {
      const spy = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(map[entry.target.id] || 'home');
        });
      }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });
      sections.forEach((section) => spy.observe(section));
    }
  }

  /* =======================================================
     ПОЯВЛЕНИЕ ПРИ ПРОКРУТКЕ
     ======================================================= */
  function initReveal() {
    const elements = $$('.reveal');
    if (!elements.length) return;
    if (!('IntersectionObserver' in window)) {
      elements.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -7% 0px' });
    elements.forEach((el) => observer.observe(el));
  }

  /* =======================================================
     ОБЪЁМ КАРТОЧЕК И БЛИК
     ======================================================= */
  function initTilt() {
    if (!finePointer.matches || reduceMotion.matches) return;
    $$('.tilt').forEach((card) => {
      let rafId = 0;
      let rect = null;
      let px = 0;
      let py = 0;
      const maxTilt = 5;

      function apply() {
        rafId = 0;
        if (!rect) return;
        const nx = (px / rect.width) * 2 - 1;
        const ny = (py / rect.height) * 2 - 1;
        card.style.setProperty('--ry', `${(nx * maxTilt).toFixed(2)}deg`);
        card.style.setProperty('--rx', `${(-ny * maxTilt).toFixed(2)}deg`);
        card.style.setProperty('--mx', `${px.toFixed(0)}px`);
        card.style.setProperty('--my', `${py.toFixed(0)}px`);
      }

      card.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse') return;
        rect = card.getBoundingClientRect();
        card.classList.add('is-tilting');
      });

      card.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        if (!rect) rect = card.getBoundingClientRect();
        px = e.clientX - rect.left;
        py = e.clientY - rect.top;
        if (!rafId) rafId = requestAnimationFrame(apply);
      });

      card.addEventListener('pointerleave', (e) => {
        if (e.pointerType !== 'mouse') return;
        rect = null;
        if (rafId) cancelAnimationFrame(rafId);
        rafId = 0;
        card.classList.remove('is-tilting');
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
        card.style.setProperty('--mx', '18%');
        card.style.setProperty('--my', '0%');
      });
    });
  }

  function initSpot() {
    if (!finePointer.matches) return;
    $$('[data-spot]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const rect = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(0)}px`);
        el.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(0)}px`);
      });
      el.addEventListener('pointerleave', () => {
        el.style.setProperty('--mx', '18%');
        el.style.setProperty('--my', '0%');
      });
    });
  }

  /* =======================================================
     ОБРАТНЫЙ ОТСЧЁТ ДО НОВОГО ГОДА
     ======================================================= */
  function initCountdown() {
    const title = $('[data-countdown-title]');
    const sub = $('[data-countdown-sub]');
    const dateEl = $('[data-countdown-date]');
    const timer = $('[data-countdown-timer]');
    const celebrate = $('[data-countdown-celebrate]');
    if (!title || !sub || !dateEl || !timer || !celebrate) return;

    const units = {
      days: $('[data-unit="days"]'),
      hours: $('[data-unit="hours"]'),
      minutes: $('[data-unit="minutes"]'),
      seconds: $('[data-unit="seconds"]')
    };
    const yearEls = $$('[data-ny-year]');
    const last = { days: '', hours: '', minutes: '', seconds: '' };
    let mode = '';

    function getState(now) {
      const year = now.getFullYear();
      const startOfYear = new Date(year, 0, 1, 0, 0, 0, 0);
      const sinceNewYear = now.getTime() - startOfYear.getTime();
      const celebrationWindow = 7 * 24 * 60 * 60 * 1000 - 1000; // 1–7 января
      if (sinceNewYear >= 0 && sinceNewYear < celebrationWindow) {
        return { celebrate: true, displayYear: year, target: null, isDecember: false };
      }
      const target = new Date(year + 1, 0, 1, 0, 0, 0, 0);
      return { celebrate: false, displayYear: year + 1, target, isDecember: now.getMonth() === 11 };
    }

    function update() {
      const now = new Date();
      const state = getState(now);

      yearEls.forEach((el) => { el.textContent = String(state.displayYear); });

      if (state.celebrate) {
        if (mode !== 'celebrate') {
          mode = 'celebrate';
          title.textContent = 'С Новым годом, любимая!';
          sub.textContent = 'Праздник уже наступил — и весь этот год наш. Пусть он будет самым тёплым.';
          dateEl.textContent = `01.01.${state.displayYear} • уже наступило`;
          timer.hidden = true;
          celebrate.hidden = false;
        }
        return;
      }

      const nextMode = state.isDecember ? 'countdown-dec' : 'countdown-other';
      if (mode !== nextMode) {
        mode = nextMode;
        timer.hidden = false;
        celebrate.hidden = true;
        if (state.isDecember) {
          title.textContent = 'До Нового года осталось';
          sub.textContent = 'Совсем чуть-чуть — и наступит год, в котором будет ещё больше наших тёплых моментов.';
        } else {
          title.textContent = 'До следующего Нового года осталось';
          sub.textContent = 'Праздник ещё впереди, а хорошее настроение и поводы для радости есть уже сейчас.';
        }
      }
      dateEl.textContent = `01.01.${state.displayYear} • 00:00`;

      const diff = Math.max(0, state.target.getTime() - now.getTime());
      const values = {
        days: Math.floor(diff / 86400000),
        hours: Math.floor(diff / 3600000) % 24,
        minutes: Math.floor(diff / 60000) % 60,
        seconds: Math.floor(diff / 1000) % 60
      };

      Object.keys(units).forEach((key) => {
        const el = units[key];
        if (!el) return;
        const str = String(values[key]).padStart(2, '0');
        if (last[key] === str) return;
        last[key] = str;
        el.textContent = str;
        if (mode === 'countdown-dec' || mode === 'countdown-other') {
          el.classList.remove('is-tick');
          void el.offsetWidth;
          el.classList.add('is-tick');
        }
      });
    }

    update();
    window.setInterval(update, 250);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
  }

  /* =======================================================
     МЫ ВМЕСТЕ (21 августа 2026, 19:09)
     ======================================================= */
  function initLoveTimer() {
    const root = $('[data-love-timer]');
    if (!root) return;

    const units = {
      days: $('[data-love="days"]', root),
      hours: $('[data-love="hours"]', root),
      minutes: $('[data-love="minutes"]', root),
      seconds: $('[data-love="seconds"]', root)
    };
    const labels = {
      days: $('[data-love-label="days"]', root),
      hours: $('[data-love-label="hours"]', root),
      minutes: $('[data-love-label="minutes"]', root),
      seconds: $('[data-love-label="seconds"]', root)
    };
    const forms = {
      days: ['день', 'дня', 'дней'],
      hours: ['час', 'часа', 'часов'],
      minutes: ['минута', 'минуты', 'минут'],
      seconds: ['секунда', 'секунды', 'секунд']
    };
    const start = new Date(2026, 7, 21, 19, 9, 0, 0);
    const last = { days: '', hours: '', minutes: '', seconds: '' };

    function plural(n, [one, few, many]) {
      const mod10 = n % 10;
      const mod100 = n % 100;
      if (mod10 === 1 && mod100 !== 11) return one;
      if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
      return many;
    }

    function update() {
      const now = Date.now();
      const total = Math.max(0, Math.floor((now - start.getTime()) / 1000));
      const values = {
        days: Math.floor(total / 86400),
        hours: Math.floor(total / 3600) % 24,
        minutes: Math.floor(total / 60) % 60,
        seconds: total % 60
      };

      Object.keys(units).forEach((key) => {
        const el = units[key];
        const label = labels[key];
        const str = key === 'days' ? String(values[key]) : String(values[key]).padStart(2, '0');

        if (el && last[key] !== str) {
          last[key] = str;
          el.textContent = str;
          if (key === 'seconds' || key === 'minutes') {
            el.classList.remove('is-tick');
            void el.offsetWidth;
            el.classList.add('is-tick');
          }
        }

        if (label) {
          const text = plural(values[key], forms[key]);
          if (label.textContent !== text) label.textContent = text;
        }
      });
    }

    update();
    window.setInterval(update, 500);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
  }

  /* =======================================================
     СНЕГ ВНУТРИ ШАРОВ
     ======================================================= */
  function initGlobeSnow() {
    $$('[data-globe-snow]').forEach((container) => {
      const isWishGlobe = !!container.closest('.wish-globe');
      const count = isWishGlobe ? 20 : 26;
      const fragment = document.createDocumentFragment();
      for (let i = 0; i < count; i++) {
        const flake = document.createElement('i');
        const size = rand(2.2, 5.6);
        if (size > 4.6) flake.classList.add('is-big');
        flake.style.setProperty('--x', `${rand(8, 92).toFixed(1)}%`);
        flake.style.setProperty('--s', `${size.toFixed(1)}px`);
        flake.style.setProperty('--dur', `${rand(7, 15).toFixed(1)}s`);
        flake.style.setProperty('--delay', `${(-rand(0, 15)).toFixed(1)}s`);
        flake.style.setProperty('--dx', `${rand(-26, 26).toFixed(0)}px`);
        flake.style.setProperty('--o', rand(0.45, 0.9).toFixed(2));
        fragment.appendChild(flake);
      }
      container.appendChild(fragment);
    });
  }

  /* =======================================================
     БОЛЬШОЙ СНЕЖНЫЙ ШАР В HERO
     ======================================================= */
  function initHeroGlobe() {
    const button = $('#heroGlobe');
    const caption = $('#globeCaption');
    const captionText = $('#globeCaptionText');
    if (!button || !caption || !captionText) return;

    const messages = [
      'Загадай желание — Вселенная уже подписана на тебя ✨',
      'В этом шаре спрятан целый снегопад удачи. Он теперь твой!',
      'Говорят, если потрясти шар три раза, желание исполнится быстрее. Проверим?',
      'Столько снежинок — столько поводов для радости в новом году!',
      'Шар шепчет: «Соня, ты — самое красивое чудо этой зимы» ♡',
      'Кажется, шар в тебя влюбился. Как и я, впрочем ♡',
      'Даже на расстоянии этот шар передаёт тебе миллион объятий ♡',
      'С 21 августа 2026 года, 19:09, каждый день — наш. И этот шар тоже ♡'
    ];
    let index = 0;
    let lastClick = 0;
    let shakeTimer = 0;

    button.addEventListener('click', () => {
      const now = performance.now();
      if (now - lastClick < 260) return;
      lastClick = now;

      button.classList.remove('is-shaking');
      void button.offsetWidth;
      button.classList.add('is-shaking');
      clearTimeout(shakeTimer);
      shakeTimer = setTimeout(() => button.classList.remove('is-shaking'), 920);

      captionText.textContent = messages[index % messages.length];
      index += 1;
      caption.classList.remove('is-updating');
      void caption.offsetWidth;
      caption.classList.add('is-updating');

      if (FX) {
        const rect = button.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height * 0.46;
        FX.sparkles({ x: cx, y: cy, count: 16, power: 340 });
        FX.hearts({ x: cx, y: cy + rect.height * 0.08, count: 6, power: 270 });
      }
    });
  }

  /* =======================================================
     КОТЁНОЧЕК-СЮРПРИЗ В ПИСЬМЕ
     ======================================================= */
  function initCatCard() {
    const card = $('#catCard');
    if (!card) return;
    const wrap = card.closest('.cat-card');
    const hint = $('#catCardHint');
    const hintText = hint ? $('span', hint) : null;
    const defaultHint = hintText ? hintText.textContent : '';
    const revealedHint = 'Котёночек, это мы ^^ Обнимаю крепко-крепко ♡';
    const labelClosed = 'Нажми на котоёночка с сердечком — показать сюрприз';
    const labelOpen = 'Котёночек, это мы ^^ Нажми, чтобы вернуться к котоёночку с сердечком';
    let revealed = false;

    function burst() {
      if (!FX) return;
      const rect = card.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height * 0.46;
      FX.hearts({ x: cx, y: cy, count: 15, power: 340 });
      FX.sparkles({ x: cx, y: cy - rect.height * 0.05, count: 13, power: 300 });
    }

    function setRevealed(next) {
      revealed = next;
      if (wrap) wrap.classList.toggle('is-revealed', revealed);
      card.setAttribute('aria-pressed', String(revealed));
      card.setAttribute('aria-label', revealed ? labelOpen : labelClosed);
      if (hintText) hintText.textContent = revealed ? revealedHint : defaultHint;
      if (hint) hint.classList.toggle('is-done', revealed);
      if (revealed) burst();
    }

    card.setAttribute('aria-pressed', 'false');
    card.setAttribute('aria-label', labelClosed);
    card.addEventListener('click', () => setRevealed(!revealed));
  }

  /* =======================================================
     ШАР ЖЕЛАНИЙ
     ======================================================= */
  function initWishes() {
    const globe = $('#wishGlobe');
    const button = $('#wishBtn');
    const quote = $('#wishQuote');
    const quoteText = $('#wishQuoteText');
    const countEl = $('#wishCount');
    const dotsEl = $('#wishDots');
    if (!globe || !quote || !quoteText) return;

    const wishes = [
      'Пусть каждый твой день начинается с улыбки.',
      'Пусть все дороги в новом году ведут тебя к счастью — и ко мне.',
      'Пусть желания исполняются быстрее, чем ты успеваешь их загадывать.',
      'Пусть в твоей жизни будет больше «да», от которых светятся глаза.',
      'Пусть этот год подарит тебе много поводов гордиться собой.',
      'Пусть тревоги останутся в старом году, а всё самое тёплое найдёт дорогу к тебе.',
      'Пусть у тебя всегда будет человек, который обнимет крепче всех. Спойлер: это я.',
      'Пусть следующий Новый год мы встретим вместе — и это станет нашей традицией.'
    ];

    let current = 0;
    let busy = false;
    let switchTimer = 0;
    let shakeTimer = 0;

    function formatCount(i) {
      return `Пожелание ${String(i + 1).padStart(2, '0')} / ${String(wishes.length).padStart(2, '0')}`;
    }

    if (dotsEl) {
      wishes.forEach((_, i) => {
        const dot = document.createElement('span');
        if (i === 0) dot.classList.add('is-active');
        dotsEl.appendChild(dot);
      });
    }

    function setDots(i) {
      if (!dotsEl) return;
      Array.from(dotsEl.children).forEach((dot, k) => dot.classList.toggle('is-active', k === i));
    }

    function shake() {
      globe.classList.remove('is-shaking');
      void globe.offsetWidth;
      globe.classList.add('is-shaking');
      clearTimeout(shakeTimer);
      shakeTimer = setTimeout(() => globe.classList.remove('is-shaking'), 960);
    }

    function trigger() {
      if (busy) return;
      busy = true;
      clearTimeout(switchTimer);

      const next = (current + 1 + Math.floor(Math.random() * (wishes.length - 1))) % wishes.length;
      shake();

      if (FX) {
        const rect = globe.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        FX.sparkles({ x: cx, y: cy, count: 18, power: 370 });
        FX.hearts({ x: cx, y: cy + rect.height * 0.1, count: 7, power: 260 });
        FX.confettiBurst({ x: cx, y: cy, count: 16, power: 430, spread: Math.PI * 1.45, gravity: 760 });
      }

      quote.classList.add('is-changing');
      if (countEl) countEl.textContent = 'Ловим пожелание…';

      switchTimer = setTimeout(() => {
        current = next;
        quoteText.textContent = wishes[current];
        if (countEl) countEl.textContent = formatCount(current);
        setDots(current);
        quote.classList.remove('is-changing');
        busy = false;
      }, 250);
    }

    globe.addEventListener('click', trigger);
    if (button) button.addEventListener('click', trigger);
  }

  /* =======================================================
     ПОДАРОК И МОДАЛЬНОЕ ОКНО
     ======================================================= */
  function initGift() {
    const modal = $('#giftModal');
    if (!modal) return;
    const dialog = $('.modal__dialog', modal);
    const closeButton = $('.modal__close', modal);
    const giftBox = $('#giftBox');
    const openers = [$('#giftBtn'), giftBox].filter(Boolean);
    const hugButton = $('#hugBtn');
    const hugText = $('#hugBtnText');
    const hugCount = $('#hugCount');
    const background = [$('.site-header'), $('main'), $('.footer')].filter(Boolean);

    let isOpen = false;
    let lastFocus = null;
    let hugs = 0;
    let lidTimer = 0;
    let secondTimer = 0;

    function onKeydown(e) {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
        return;
      }
      if (e.key !== 'Tab') return;

      const focusables = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', dialog)
        .filter((el) => !el.disabled && el.offsetParent !== null);
      if (!focusables.length) {
        e.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    function openModal(source) {
      if (isOpen) return;
      isOpen = true;
      lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;

      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      html.classList.add('modal-open');
      background.forEach((el) => { el.inert = true; });
      document.addEventListener('keydown', onKeydown);

      if (giftBox && source === giftBox) {
        giftBox.classList.remove('is-opening');
        void giftBox.offsetWidth;
        giftBox.classList.add('is-opening');
        clearTimeout(lidTimer);
        lidTimer = setTimeout(() => giftBox.classList.remove('is-opening'), 760);
      }

      setTimeout(() => {
        if (isOpen && dialog) dialog.focus({ preventScroll: true });
      }, 80);

      if (FX) {
        FX.celebrate();
        clearTimeout(secondTimer);
        secondTimer = setTimeout(() => { if (isOpen) FX.celebrateSecond(); }, 340);
      }
    }

    function closeModal() {
      if (!isOpen) return;
      isOpen = false;
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      html.classList.remove('modal-open');
      background.forEach((el) => { el.inert = false; });
      document.removeEventListener('keydown', onKeydown);
      clearTimeout(secondTimer);

      const target = lastFocus && document.contains(lastFocus) ? lastFocus : openers[0];
      if (target && typeof target.focus === 'function') {
        target.focus({ preventScroll: true });
      }
    }

    openers.forEach((opener) => opener.addEventListener('click', () => openModal(opener)));
    $$('[data-modal-close]', modal).forEach((el) => el.addEventListener('click', closeModal));

    if (hugButton) {
      hugButton.addEventListener('click', () => {
        hugs += 1;
        let message = `Обнимашек: ${hugs}`;
        if (hugs === 1) message = 'Обнимашек: 1 — крепко-крепко, хоть и виртуально ♡';
        else if (hugs === 2) message = 'Обнимашек: 2 — ещё теплее!';
        else if (hugs === 3) message = 'Обнимашек: 3 — маловато, давай ещё ♡';
        else if (hugs === 5) message = 'Обнимашек: 5 — вот это уже тепло!';
        else if (hugs === 10) message = 'Обнимашек: 10 — ты абсолютная чемпионка ♡';
        else if (hugs === 15) message = 'Обнимашек: 15 — при встрече обниму тебя по-настоящему ♡';
        else if (hugs > 15 && hugs % 5 === 0) message = `Обнимашек: ${hugs} — бесконечность не предел!`;

        if (hugCount) {
          hugCount.textContent = message;
          hugCount.classList.remove('is-popping');
          void hugCount.offsetWidth;
          hugCount.classList.add('is-popping');
        }
        if (hugText) hugText.textContent = 'Обнять ещё раз';
        hugButton.classList.remove('is-bumping');
        void hugButton.offsetWidth;
        hugButton.classList.add('is-bumping');

        if (FX) {
          const rect = hugButton.getBoundingClientRect();
          FX.hearts({ x: rect.left + rect.width / 2, y: rect.top + rect.height * 0.24, count: 10, power: 310 });
          FX.sparkles({ x: rect.left + rect.width / 2, y: rect.top + rect.height * 0.3, count: 6, power: 200 });
        }
        if (navigator.vibrate) {
          try { navigator.vibrate(12); } catch (error) { /* без вибрации */ }
        }
      });
    }

    // Закрытие по клику на фон (дублирует data-modal-close на всякий случай)
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    if (closeButton) {
      closeButton.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeModal();
      });
    }
  }

  /* =======================================================
     ЗАПУСК
     ======================================================= */
  function init() {
    initSky();
    initCursorGlow();
    initHeader();
    initMenu();
    initGlobeSnow();
    initReveal();
    initTilt();
    initSpot();
    initCountdown();
    initLoveTimer();
    initHeroGlobe();
    initCatCard();
    initWishes();
    initGift();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

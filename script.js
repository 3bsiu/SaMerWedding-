/* Plain JavaScript only: no framework, modules, network calls, or server. */
(() => {
  'use strict';
  const root = document.querySelector('.wi');
  if (!root) return;

  const motionReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const musicButton = root.querySelector('.music-btn');
  const pages = root.querySelector('.pages');
  const hero = root.querySelector('.hero');
  let opened = false;

  /* ---------------------------------------------------------------------
   * Offline background music; playback starts only after an explicit tap.
   * ------------------------------------------------------------------- */
  const audio = document.createElement('audio');
  audio.src = 'assets/wedding/music.mp3';
  audio.loop = true;
  audio.preload = 'auto';
  audio.setAttribute('aria-hidden', 'true');
  document.body.appendChild(audio);

  /* ---------------------------------------------------------------------
   * Scroll reveal: every `.rv` block starts hidden (opacity:0 in CSS) and
   * fades/slides in via its own animation the moment it enters view.
   * ------------------------------------------------------------------- */
  const revealNow = el => el.classList.add('in');

  const revealObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            revealNow(entry.target);
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.22, rootMargin: '0px 0px -8% 0px' })
    : null;

  const armReveal = () => {
    root.querySelectorAll('.rv').forEach(el => {
      if (motionReduced || !revealObserver) revealNow(el);
      else revealObserver.observe(el);
    });
  };

  /* ---------------------------------------------------------------------
   * Hero intro: the opening screen (names, verse, hosts, date...) plays
   * its choreographed entrance once, driven purely by the `.go` class.
   * ------------------------------------------------------------------- */
  const runHeroIntro = () => {
    if (!hero) return;
    if (motionReduced) {
      hero.classList.add('go', 'done');
      return;
    }
    hero.classList.add('go');
    window.setTimeout(() => hero.classList.add('done'), 2200);
  };

  /* ---------------------------------------------------------------------
   * Cover: the pink envelope video with the gold seal. Tapping the button
   * plays it, then the invitation pages fade in underneath.
   * ------------------------------------------------------------------- */
  const cover = document.getElementById('cover');
  const envVideo = document.getElementById('envVid');
  const openBtn = document.getElementById('openBtn');

  const coverFx = document.getElementById('coverFx');
  if (coverFx && !motionReduced) {
    for (let i = 0; i < 16; i++) {
      const mote = document.createElement('span');
      mote.className = 'mote';
      const size = 3 + Math.random() * 5;
      mote.style.cssText = `left:${Math.random() * 100}%;width:${size}px;height:${size}px;animation-duration:${9 + Math.random() * 8}s;animation-delay:${Math.random() * 9}s;opacity:${.5 + Math.random() * .5}`;
      coverFx.append(mote);
    }
  }

  const startMusic = () => {
    if (!audio.paused) return;
    audio.play().then(() => {
      if (musicButton) {
        musicButton.classList.add('playing');
        musicButton.setAttribute('aria-label', 'إيقاف الموسيقى');
        musicButton.setAttribute('aria-pressed', 'true');
      }
    }).catch(() => {
      if (musicButton) musicButton.setAttribute('aria-label', 'تشغيل الموسيقى');
    });
  };

  const revealInvitation = () => {
    document.body.classList.remove('locked');
    root.classList.add('opened');
    if (pages) {
      pages.removeAttribute('inert');
      pages.removeAttribute('aria-hidden');
    }
    if (musicButton) {
      musicButton.classList.add('show');
      musicButton.tabIndex = 0;
    }
    window.scrollTo(0, 0);
    runHeroIntro();
    armReveal();
    if (cover) {
      cover.classList.add('is-open');
      window.setTimeout(() => cover.remove(), 2000);
    }
  };

  const openInvitation = () => {
    if (opened) return;
    opened = true;
    // The tap is a user gesture, so browsers allow the song to start right here.
    startMusic();
    if (cover) cover.classList.add('is-playing');

    let done = false;
    const once = () => {
      if (done) return;
      done = true;
      revealInvitation();
    };
    if (!envVideo || motionReduced) {
      window.setTimeout(once, motionReduced ? 0 : 300);
      return;
    }
    envVideo.addEventListener('ended', once, { once: true });
    envVideo.addEventListener('error', once, { once: true });
    const playback = envVideo.play();
    if (playback && typeof playback.then === 'function') {
      playback.then(() => window.setTimeout(once, 4300)).catch(once);
    }
    window.setTimeout(once, 4800);
  };

  if (openBtn) {
    openBtn.addEventListener('click', openInvitation);
    openBtn.addEventListener('pointerdown', openInvitation, { once: true });
  }

  const scrollButton = root.querySelector('.scroll-btn');
  if (scrollButton) {
    scrollButton.addEventListener('click', () => {
      const next = root.querySelector('.after-hero');
      if (next) next.scrollIntoView({ behavior: motionReduced ? 'auto' : 'smooth', block: 'start' });
    });
  }

  if (musicButton) {
    musicButton.addEventListener('click', async () => {
      if (audio.paused) {
        try {
          await audio.play();
          musicButton.classList.add('playing');
          musicButton.setAttribute('aria-label', 'إيقاف الموسيقى');
          musicButton.setAttribute('aria-pressed', 'true');
        } catch (_) {
          musicButton.setAttribute('aria-label', 'تعذّر تشغيل الموسيقى');
        }
      } else {
        audio.pause();
        musicButton.classList.remove('playing');
        musicButton.setAttribute('aria-label', 'تشغيل الموسيقى');
        musicButton.setAttribute('aria-pressed', 'false');
      }
    });
  }

  /* ---------------------------------------------------------------------
   * Live countdown to Friday, 15 January 2027, 6:00 p.m. (Amman) — with the
   * flip-card transition each unit uses when its value changes.
   * ------------------------------------------------------------------- */
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  const countdown = root.querySelector('.cd-card');
  const cdUnits = countdown ? Array.from(countdown.querySelectorAll('.cd-num')) : [];
  const weddingDate = new Date('2027-01-15T18:00:00+03:00'); // الجمعة ١٥/١/٢٠٢٧ الساعة ٦:٠٠ مساءً بتوقيت عمّان
  const lastValues = [null, null, null, null];
  const unitLengths = [0, 2, 2, 2]; // days: no padding, h/m/s: 2 digits

  const digitsMarkup = (value, len) => {
    const str = len ? String(value).padStart(len, '0') : String(value);
    return str.split('').map(ch => `<span class="dg">${arabicDigits[Number(ch)] ?? ch}</span>`).join('');
  };

  const setUnit = (node, value, len, animate) => {
    if (!node) return;
    const markup = digitsMarkup(value, len);
    if (!animate || motionReduced) {
      node.innerHTML = markup;
      return;
    }
    node.classList.remove('in');
    node.classList.add('out');
    window.setTimeout(() => {
      node.innerHTML = markup;
      node.classList.remove('out');
      node.classList.add('in');
      window.setTimeout(() => node.classList.remove('in'), 380);
    }, 220);
  };

  const updateCountdown = () => {
    if (!cdUnits.length) return;
    const now = Date.now();
    let ms = Math.max(0, weddingDate.getTime() - now);
    const days = Math.floor(ms / 86400000); ms %= 86400000;
    const hours = Math.floor(ms / 3600000); ms %= 3600000;
    const minutes = Math.floor(ms / 60000); ms %= 60000;
    const seconds = Math.floor(ms / 1000);
    const values = [days, hours, minutes, seconds];
    values.forEach((value, i) => {
      if (lastValues[i] === value) return;
      setUnit(cdUnits[i], value, unitLengths[i], lastValues[i] !== null);
      lastValues[i] = value;
    });
    countdown.classList.toggle('passed', weddingDate.getTime() <= now);
  };
  updateCountdown();
  window.setInterval(updateCountdown, 1000);

  /* ---------------------------------------------------------------------
   * Drifting petals on the fixed background canvas.
   * ------------------------------------------------------------------- */
  const petalCanvas = root.querySelector('.petals');
  if (petalCanvas && !motionReduced && petalCanvas.getContext) {
    const ctx = petalCanvas.getContext('2d');
    const petalColors = ['#E9CBC9', '#DEB6B4', '#D9B46F', '#E8CFA0'];
    let width = 0;
    let height = 0;
    let petals = [];
    let running = true;

    const makePetal = fromTop => ({
      x: Math.random() * width,
      y: fromTop ? -20 - Math.random() * height * 0.4 : Math.random() * height,
      size: 4.5 + Math.random() * 5.5,
      speedY: 0.32 + Math.random() * 0.48,
      speedX: (Math.random() - 0.5) * 0.35,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.018,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: 0.008 + Math.random() * 0.012,
      color: petalColors[Math.floor(Math.random() * petalColors.length)],
      opacity: 0.28 + Math.random() * 0.32
    });

    const resize = () => {
      const bounds = root.querySelector('.col') || root;
      const rect = bounds.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width || window.innerWidth);
      height = Math.max(1, window.innerHeight);
      petalCanvas.width = Math.round(width * dpr);
      petalCanvas.height = Math.round(height * dpr);
      petalCanvas.style.width = width + 'px';
      petalCanvas.style.height = height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = width < 420 ? 9 : 14;
      petals = Array.from({ length: count }, () => makePetal(false));
    };

    const drawPetal = p => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.opacity;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const step = () => {
      if (!running) return;
      ctx.clearRect(0, 0, width, height);
      petals.forEach(p => {
        p.sway += p.swaySpeed;
        p.y += p.speedY;
        p.x += p.speedX + Math.sin(p.sway) * 0.35;
        p.rot += p.rotSpeed;
        if (p.y > height + 20 || p.x < -20 || p.x > width + 20) {
          Object.assign(p, makePetal(true));
        }
        drawPetal(p);
      });
      requestAnimationFrame(step);
    };

    document.addEventListener('visibilitychange', () => {
      running = document.visibilityState === 'visible';
      if (running) requestAnimationFrame(step);
    });

    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(step);
  }
})();

/* ---------------------------------------------------------------------
 * Scratch the gold foil to reveal the date (fades out once ~45% is scratched).
 * ------------------------------------------------------------------- */
(() => {
  'use strict';
  const box = document.querySelector('[data-scratch]');
  if (!box) return;
  const canvas = box.querySelector('.scratch-foil');
  const skip = document.querySelector('.scratch-skip');
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1, drawing = false, last = null, finished = false;

  const reveal = () => {
    if (finished) return;
    finished = true;
    box.classList.add('done');
  };

  const paint = () => {
    const rect = box.getBoundingClientRect();
    if (!rect.width) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = rect.width; h = rect.height;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#9A7440'); g.addColorStop(.25, '#E9CC8C'); g.addColorStop(.5, '#F7E6B6');
    g.addColorStop(.72, '#D4A95C'); g.addColorStop(1, '#A9824A');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {           // foil grain
      ctx.fillStyle = Math.random() > .5 ? 'rgba(255,250,230,.22)' : 'rgba(90,60,25,.16)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 1.2, 1.2);
    }
    ctx.strokeStyle = 'rgba(90,60,25,.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(6.5, 6.5, w - 13, h - 13);
    ctx.fillStyle = 'rgba(58,41,31,.85)';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 22px "Aref Ruqaa", serif';
    ctx.fillText('✦ اكشطوا الذهب ✦', w / 2, h / 2 - 6);
    ctx.font = '500 12px "El Messiri", sans-serif';
    ctx.fillStyle = 'rgba(58,41,31,.7)';
    ctx.fillText('ليظهر موعد الفرح', w / 2, h / 2 + 20);
  };

  const point = e => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const scratch = p => {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 46;
    ctx.beginPath();
    if (last) ctx.moveTo(last.x, last.y); else ctx.moveTo(p.x - .1, p.y);
    ctx.lineTo(p.x, p.y); ctx.stroke();
    last = p;
  };
  const cleared = () => {
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let clear = 0, total = 0;
    for (let i = 3; i < data.length; i += 64) { total++; if (data[i] < 40) clear++; }
    return clear / total;
  };

  canvas.addEventListener('pointerdown', e => { drawing = true; last = null; canvas.setPointerCapture(e.pointerId); scratch(point(e)); });
  canvas.addEventListener('pointermove', e => { if (drawing) scratch(point(e)); });
  const end = () => { if (!drawing) return; drawing = false; last = null; if (cleared() > .25) reveal(); };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  if (skip) skip.addEventListener('click', reveal);

  const ready = () => paint();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ready); else ready();
  window.addEventListener('resize', () => { if (!finished) paint(); });
  // the card is hidden until the envelope opens, so repaint once it is laid out
  new ResizeObserver(() => { if (!finished) paint(); }).observe(box);
})();

/* ---------------------------------------------------------------------
 * Auto-scroll: starts by itself a moment after the invitation opens and
 * stops for good the moment the guest touches, drags, scrolls or presses a key.
 * ------------------------------------------------------------------- */
(() => {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const SPEED = 38;                       // pixels per second — raise for faster, lower for slower
  const root = document.documentElement;
  const wi = document.querySelector('.wi');
  if (!wi) return;
  let running = false, stopped = false, raf = 0, last = 0, pos = 0;
  const events = ['wheel', 'touchstart', 'touchmove', 'mousedown', 'keydown'];

  const atBottom = () => window.innerHeight + window.pageYOffset >= root.scrollHeight - 2;
  const stop = e => {
    if (e && e.target && e.target.closest && e.target.closest('.music-btn')) return; // music button does not stop it
    stopped = true; running = false;
    cancelAnimationFrame(raf);
    root.style.scrollBehavior = '';
    events.forEach(ev => window.removeEventListener(ev, stop, true));
  };
  const step = t => {
    if (stopped) return;
    if (!last) last = t;
    const dt = Math.min(t - last, 100); last = t;
    if (Math.abs(window.pageYOffset - pos) > 3) { stop(); return; } // guest moved the page
    pos += SPEED * dt / 1000;
    window.scrollTo(0, pos);
    if (atBottom()) { stop(); return; }
    raf = requestAnimationFrame(step);
  };
  const start = () => {
    if (running || stopped) return;
    running = true;
    root.style.scrollBehavior = 'auto';
    pos = window.pageYOffset; last = 0;
    events.forEach(ev => window.addEventListener(ev, stop, { capture: true, passive: true }));
    raf = requestAnimationFrame(step);
  };
  const begin = () => setTimeout(start, 3200); // let the first page's entrance play first
  if (wi.classList.contains('opened')) { begin(); return; }
  const mo = new MutationObserver(() => {
    if (wi.classList.contains('opened')) { mo.disconnect(); begin(); }
  });
  mo.observe(wi, { attributes: true, attributeFilter: ['class'] });
})();

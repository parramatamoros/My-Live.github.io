(() => {
  'use strict';

  document.documentElement.classList.add('js');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Guirnalda de luces ---------- */
  const bulbs = document.querySelector('.garland__bulbs');
  const colors = ['#e5384a', '#ffd34d', '#4fc3f7', '#5bd18b', '#f48fb1'];
  const buildGarland = () => {
    bulbs.innerHTML = '';
    const count = Math.max(8, Math.round(window.innerWidth / 70));
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) / count;               // 0..1
      // la curva del cable: picos cada 1/8 del ancho
      const y = 10 + 25 * Math.abs(Math.sin(x * Math.PI * 8)) * 0.9;
      const li = document.createElement('li');
      li.className = 'bulb';
      li.style.left = (x * 100) + '%';
      li.style.top = (y + 4) + 'px';
      li.style.setProperty('--c', colors[i % colors.length]);
      li.style.setProperty('--delay', (i % 5) * 0.3 + 's');
      bulbs.appendChild(li);
    }
  };
  buildGarland();

  /* ---------- Nieve de fondo ---------- */
  const canvas = document.getElementById('snow');
  const ctx = canvas.getContext('2d');
  let W, H, flakes = [];
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    confettiCanvas.width = W * dpr; confettiCanvas.height = H * dpr;
    cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const makeFlake = (top) => ({
    x: Math.random() * W,
    y: top ? -10 : Math.random() * H,
    r: Math.random() * 2.6 + 0.8,
    s: Math.random() * 0.8 + 0.4,
    a: Math.random() * Math.PI * 2,
    o: Math.random() * 0.6 + 0.35
  });

  /* ---------- Confeti ---------- */
  const confettiCanvas = document.getElementById('confetti');
  const cctx = confettiCanvas.getContext('2d');
  let confetti = [];

  resize();
  const flakeCount = () => Math.min(140, Math.round(W / 9));
  flakes = Array.from({ length: reduceMotion ? 40 : flakeCount() }, () => makeFlake(false));

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resize(); buildGarland();
      flakes = Array.from({ length: reduceMotion ? 40 : flakeCount() }, () => makeFlake(false));
      if (reduceMotion) drawStaticSnow();
    }, 150);
  });

  const drawFlakes = () => {
    ctx.clearRect(0, 0, W, H);
    for (const f of flakes) {
      ctx.globalAlpha = f.o;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  const drawStaticSnow = () => drawFlakes();

  const tick = () => {
    for (const f of flakes) {
      f.a += 0.01;
      f.y += f.s;
      f.x += Math.sin(f.a) * 0.4;
      if (f.y > H + 10) Object.assign(f, makeFlake(true));
    }
    drawFlakes();

    if (confetti.length) {
      cctx.clearRect(0, 0, W, H);
      confetti = confetti.filter(p => p.life > 0);
      for (const p of confetti) {
        p.vy += 0.18; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life--;
        cctx.save();
        cctx.globalAlpha = Math.min(1, p.life / 40);
        cctx.translate(p.x, p.y); cctx.rotate(p.rot);
        cctx.fillStyle = p.c; cctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        cctx.restore();
      }
      if (!confetti.length) cctx.clearRect(0, 0, W, H);
    }

    tickGlobeSnow();
    requestAnimationFrame(tick);
  };

  /* ---------- Nieve dentro de la esfera ---------- */
  const globeSnow = document.getElementById('globe-snow');
  const SVGNS = 'http://www.w3.org/2000/svg';
  const gFlakes = [];
  const addGlobeFlake = (burst) => {
    const c = document.createElementNS(SVGNS, 'circle');
    const f = {
      el: c,
      x: 45 + Math.random() * 310,
      y: burst ? 150 + Math.random() * 180 : 20 + Math.random() * 320,
      r: Math.random() * 2.2 + 1,
      vy: burst ? -(Math.random() * 3 + 1.5) : Math.random() * 0.5 + 0.25,
      vx: burst ? (Math.random() - 0.5) * 3 : 0,
      a: Math.random() * 6
    };
    c.setAttribute('r', f.r.toFixed(1));
    globeSnow.appendChild(c);
    gFlakes.push(f);
  };
  for (let i = 0; i < 45; i++) addGlobeFlake(false);

  const tickGlobeSnow = () => {
    for (const f of gFlakes) {
      f.a += 0.02;
      if (f.vy < 0.6) f.vy += 0.06;           // desacelera tras agitar
      f.vx *= 0.97;
      f.y += f.vy; f.x += f.vx + Math.sin(f.a) * 0.25;
      if (f.y > 340) { f.y = 30 + Math.random() * 20; f.x = 60 + Math.random() * 280; f.vy = Math.random() * 0.5 + 0.25; }
      f.el.setAttribute('cx', f.x.toFixed(1));
      f.el.setAttribute('cy', f.y.toFixed(1));
    }
    // evita que crezca sin límite tras varios "agites"
    while (gFlakes.length > 120) gFlakes.shift().el.remove();
  };

  const globe = document.getElementById('globe');
  globe.addEventListener('click', () => {
    globe.classList.remove('is-shaking');
    void globe.offsetWidth;                    // reinicia la animación
    globe.classList.add('is-shaking');
    for (const f of gFlakes) { f.vy = -(Math.random() * 3 + 1); f.vx = (Math.random() - 0.5) * 3; }
    for (let i = 0; i < 25; i++) addGlobeFlake(true);
  });
  globe.addEventListener('animationend', (e) => {
    if (e.animationName === 'shake') globe.classList.remove('is-shaking');
  });

  if (reduceMotion) {
    drawStaticSnow();
    tickGlobeSnow();
  } else {
    requestAnimationFrame(tick);
  }

  /* ---------- Regalo ---------- */
  const gift = document.getElementById('gift');
  const giftMsg = document.getElementById('gift-msg');
  const giftLabel = gift.querySelector('.gift__label');
  const burstConfetti = (x, y) => {
    const palette = ['#e5384a', '#ffd34d', '#4fc3f7', '#5bd18b', '#ffffff', '#f48fb1'];
    for (let i = 0; i < 140; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = Math.random() * 9 + 3;
      confetti.push({
        x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 6,
        w: Math.random() * 8 + 4, h: Math.random() * 5 + 3,
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
        c: palette[i % palette.length], life: 90 + Math.random() * 50
      });
    }
  };
  gift.addEventListener('click', () => {
    const open = gift.getAttribute('aria-expanded') === 'true';
    gift.setAttribute('aria-expanded', String(!open));
    giftMsg.hidden = open;
    giftLabel.textContent = open ? 'Ábrelo' : 'Ciérralo';
    if (!open && !reduceMotion) {
      const r = gift.querySelector('svg').getBoundingClientRect();
      burstConfetti(r.left + r.width / 2, r.top + r.height / 3);
    }
  });

  /* ---------- Cuenta regresiva ---------- */
  const $ = (id) => document.getElementById(id);
  const cd = document.querySelector('.countdown');
  const pad = (n) => String(n).padStart(2, '0');
  const target = () => {
    const now = new Date();
    return new Date(now.getFullYear(), 11, 24, 0, 0, 0);   // 24 de diciembre, 00:00 hora local
  };
  /* ---------- Carta sellada ---------- */
  const carta = $('carta');
  const sobre = $('sobre');
  const hint = $('carta-hint');
  const hintText = hint.textContent.trim();
  let cartaAbierta = false;
  let hintTimer;

  const abrirCarta = (animar) => {
    if (cartaAbierta) return;
    cartaAbierta = true;
    const mostrar = () => {
      carta.classList.add('is-open');
      $('mensaje').hidden = false;
      if (animar && !reduceMotion) {
        const r = $('mensaje').getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) burstConfetti(r.left + r.width / 2, r.top + 40);
      }
    };
    if (animar && !reduceMotion) {
      carta.classList.add('is-opening');
      setTimeout(mostrar, 1100);   // espera a que se abra la solapa y salga la hoja
    } else {
      mostrar();
    }
  };

  // Si tocan el sello antes de tiempo: el sobre "dice que no"
  $('sello').addEventListener('click', () => {
    if (cartaAbierta) return;
    sobre.classList.remove('is-nope');
    void sobre.offsetWidth;
    sobre.classList.add('is-nope');
    const dias = Math.floor((target() - new Date()) / 86400000);   // igual que el contador
    hint.textContent = dias >= 1
      ? `¡Aún no, mi niña! Faltan ${dias} ${dias === 1 ? 'día' : 'días'}. Paciencia…`
      : '¡Ya casi! Falta muy poquito…';
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => { hint.textContent = hintText; }, 3500);
  });
  sobre.addEventListener('animationend', (e) => {
    if (e.animationName === 'nope') sobre.classList.remove('is-nope');
  });

  let primeraVez = true;
  const updateCountdown = () => {
    const now = new Date();
    const diff = target() - now;
    if (diff <= 0) {
      cd.classList.add('countdown--done');
      abrirCarta(!primeraVez);   // si ya era Navidad al cargar, se muestra abierta sin animación
      $('cd-label').textContent = now.getMonth() === 11 && now.getDate() <= 26
        ? '¡Ya es Navidad, mi niña!'
        : 'Feliz Navidad, siempre contigo';
      return;
    }
    const s = Math.floor(diff / 1000);
    $('cd-d').textContent = Math.floor(s / 86400);
    $('cd-h').textContent = pad(Math.floor(s / 3600) % 24);
    $('cd-m').textContent = pad(Math.floor(s / 60) % 60);
    $('cd-s').textContent = pad(s % 60);
  };
  updateCountdown();
  primeraVez = false;
  setInterval(updateCountdown, 1000);

  /* ---------- Deseos que se desbloquean por fecha ---------- */
  const STORAGE_KEY = 'navidad2026-deseos-abiertos';
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
                 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const ICON_LOCK = '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  const ICON_GIFT = '<svg viewBox="0 0 24 24"><rect x="3" y="9" width="18" height="4" rx="1"/><rect x="5" y="13" width="14" height="8" rx="1"/><path d="M12 9v12M12 9C10 5 6 5 7 8c.6 1.4 5 1 5 1zm0 0c2-4 6-4 5-1-.6 1.4-5 1-5 1z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
  const wishStatus = $('wishes-status');

  const leerAbiertos = () => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch { return []; }
  };
  const guardarAbierto = (n) => {
    const abiertos = leerAbiertos();
    if (!abiertos.includes(n)) abiertos.push(n);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(abiertos)); } catch { /* modo privado */ }
  };

  const wishes = [...document.querySelectorAll('.wish[data-unlock]')].map((li, i) => {
    const [y, m, d] = li.dataset.unlock.split('-').map(Number);
    const icon = li.querySelector('.wish__icon');
    return {
      li, n: i + 1, icon,
      iconOriginal: icon.innerHTML,
      text: li.querySelector('.wish__text'),
      btn: li.querySelector('.wish__btn'),
      fecha: new Date(y, m - 1, d, 0, 0, 0),   // 00:00 hora local de ese día
      estado: null
    };
  });

  const diasHasta = (fecha) => {
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    return Math.round((fecha - hoy) / 86400000);
  };
  const textoBloqueado = (w) => {
    const dias = diasHasta(w.fecha);
    const cuando = `${w.fecha.getDate()} de ${MESES[w.fecha.getMonth()]}`;
    return dias === 1 ? `Se abre mañana, ${cuando}` : `Se abre el ${cuando} (en ${dias} días)`;
  };

  const pintarDeseo = (w, animar) => {
    const abiertos = leerAbiertos();
    const estado = abiertos.includes(w.n) ? 'open' : (new Date() >= w.fecha ? 'ready' : 'locked');
    if (estado === w.estado && estado !== 'locked') return;
    w.estado = estado;
    w.li.classList.toggle('is-locked', estado === 'locked');
    w.li.classList.toggle('is-ready', estado === 'ready');

    if (estado === 'open') {
      w.icon.innerHTML = w.iconOriginal;
      w.text.hidden = false;
      w.btn.hidden = true;
      if (animar) {
        w.li.classList.add('is-unlocking');
        setTimeout(() => w.li.classList.remove('is-unlocking'), 700);
      }
    } else {
      w.text.hidden = true;
      w.btn.hidden = false;
      w.icon.innerHTML = estado === 'ready' ? ICON_GIFT : ICON_LOCK;
      w.btn.textContent = estado === 'ready' ? '¡Ya puedes abrirlo! Toca para descubrirlo' : textoBloqueado(w);
    }
  };

  wishes.forEach((w) => {
    w.btn.addEventListener('click', () => {
      if (w.estado === 'ready') {
        guardarAbierto(w.n);
        pintarDeseo(w, true);
        wishStatus.textContent = `Deseo #${w.n}: ${w.text.textContent.trim()}`;
        if (!reduceMotion) {
          const r = w.li.getBoundingClientRect();
          burstConfetti(r.left + r.width / 2, r.top + r.height / 2);
        }
      } else if (w.estado === 'locked') {
        w.li.classList.remove('is-nope');
        void w.li.offsetWidth;
        w.li.classList.add('is-nope');
        const original = textoBloqueado(w);
        w.btn.textContent = 'Aún no, mi niña. Paciencia…';
        wishStatus.textContent = `Aún no. ${original}`;
        setTimeout(() => { if (w.estado === 'locked') w.btn.textContent = textoBloqueado(w); }, 2000);
      }
    });
    w.li.addEventListener('animationend', (e) => {
      if (e.animationName === 'nope') w.li.classList.remove('is-nope');
    });
  });

  const pintarDeseos = () => wishes.forEach((w) => pintarDeseo(w, false));
  pintarDeseos();
  setInterval(pintarDeseos, 30000);   // por si llega la medianoche con la página abierta

  /* ---------- Revelado al hacer scroll ---------- */
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
      }
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('is-visible'));
  }
})();

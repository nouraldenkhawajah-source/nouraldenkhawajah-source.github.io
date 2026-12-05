import { FORMULA_TEAMS, RACING_MEDIA, LEGAL_DOCS } from './data.js';
import {
  getCurrentUser,
  signUpUser,
  loginUser,
  logoutUser,
  exportUserDataJson,
  deleteCurrentUserAccount,
  formatLapMs,
} from './auth.js';

const STORAGE_COOKIE = 'nk_racer_cookie_v1';
const STORAGE_FEEDBACK = 'nk_racer_feedback_v1';
const STORAGE_UNIT = 'nk_racer_unit_v1';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const prefersReducedMotion = () =>
  window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let toastTimeout = null;
let returnModalAfterLegal = null;
let lastFocusedEl = null;

function showToast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.classList.remove('show'), 3200);
}

function notifyGameAuthChanged() {
  const frame = $('#gpGameFrame');
  if (frame && frame.contentWindow) {
    frame.contentWindow.postMessage({ type: 'racer-auth-updated' }, '*');
  }
}

/* ==========================================================================
   Accessible Modal Shell
   ========================================================================== */
function openModal(selector) {
  if (!document.querySelector('.modal-backdrop.open')) {
    lastFocusedEl = document.activeElement;
  }
  $$('.modal-backdrop.open').forEach((m) => {
    m.classList.remove('open');
    m.setAttribute('aria-hidden', 'true');
    m.inert = true;
  });
  const m = $(selector);
  if (!m) return;
  m.inert = false;
  m.classList.add('open');
  m.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  m.querySelector('[data-close-modal]')?.focus({ preventScroll: true });
}

function closeModals() {
  const legalWasOpen = $('#legalModal')?.classList.contains('open');
  const hadOpen = $$('.modal-backdrop.open').length > 0;
  $$('.modal-backdrop.open').forEach((m) => {
    m.classList.remove('open');
    m.setAttribute('aria-hidden', 'true');
    m.inert = true;
  });
  document.body.style.overflow = '';

  if (legalWasOpen && returnModalAfterLegal) {
    const target = returnModalAfterLegal;
    returnModalAfterLegal = null;
    openModal(target);
    return;
  }
  if (hadOpen && lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
    lastFocusedEl.focus({ preventScroll: true });
    lastFocusedEl = null;
  }
}

function initModalShell() {
  $$('[data-close-modal]').forEach((b) => b.addEventListener('click', closeModals));
  $$('.modal-backdrop').forEach((bg) => {
    bg.addEventListener('click', (e) => {
      if (e.target === bg) closeModals();
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModals();
  });
}

/* ==========================================================================
   Hero Scene Switcher (Starting Grid <-> Wet-Track Duel, Lazy-Loaded)
   ========================================================================== */
function initHeroReel() {
  const reelBar = $('#heroReelBar');
  const backdropWrap = $('#heroBackdropWrap');
  if (!reelBar || !backdropWrap) return;

  const buttons = $$('.hero-reel-btn', reelBar);
  if (buttons.length < 2) return;

  const slides = new Map();
  const initialSlide = backdropWrap.querySelector('.hero-slide[data-slide="0"]');
  if (initialSlide) slides.set(0, initialSlide);

  let activeIdx = 0;
  let timer = null;
  const reduced = prefersReducedMotion();

  const ensureSlide = (idx) => {
    if (slides.has(idx)) return slides.get(idx);
    const btn = buttons[idx];
    if (!btn) return null;
    const slide = document.createElement('div');
    slide.className = 'hero-slide';
    slide.dataset.slide = String(idx);
    const w800 = btn.getAttribute('data-webp-800');
    const wFull = btn.getAttribute('data-webp-full');
    const jpg = btn.getAttribute('data-jpg');
    slide.innerHTML = `
      <picture>
        <source type="image/webp" srcset="${w800} 800w, ${wFull} 1376w" sizes="100vw" />
        <img src="${jpg}" alt="" width="1376" height="768" decoding="async" />
      </picture>
    `;
    backdropWrap.appendChild(slide);
    slides.set(idx, slide);
    return slide;
  };

  const activate = (idx, restartAuto = false) => {
    const nextIdx = (idx + buttons.length) % buttons.length;
    if (!ensureSlide(nextIdx)) return;

    requestAnimationFrame(() => {
      slides.forEach((el, key) => el.classList.toggle('is-active', key === nextIdx));
    });

    buttons.forEach((btn, i) => {
      const isCurrent = i === nextIdx;
      btn.classList.remove('active');
      btn.setAttribute('aria-selected', String(isCurrent));
      if (isCurrent) {
        requestAnimationFrame(() => btn.classList.add('active'));
      }
    });

    activeIdx = nextIdx;
    if (restartAuto) scheduleNext();
  };

  const clearAuto = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const scheduleNext = () => {
    clearAuto();
    if (reduced) return;
    reelBar.classList.remove('is-paused');
    timer = setTimeout(() => {
      if (!document.hidden) activate(activeIdx + 1, true);
    }, 6500);
  };

  buttons.forEach((btn, i) => btn.addEventListener('click', () => activate(i, true)));
  reelBar.addEventListener('mouseenter', () => {
    clearAuto();
    reelBar.classList.add('is-paused');
  });
  reelBar.addEventListener('mouseleave', scheduleNext);
  scheduleNext();
}

/* ==========================================================================
   Navigation, Scroll Progress & GPU Parallax
   ========================================================================== */
function initNavigation() {
  const header = $('#siteHeader');
  const mobileNav = $('#mobileNav');
  const openBtn = $('#menuOpenBtn');
  const closeBtn = $('#menuCloseBtn');

  const closeMenu = () => {
    if (!mobileNav) return;
    mobileNav.classList.remove('open');
    mobileNav.setAttribute('aria-hidden', 'true');
    mobileNav.inert = true;
    openBtn?.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  };

  openBtn?.addEventListener('click', () => {
    if (mobileNav) mobileNav.inert = false;
    mobileNav?.classList.add('open');
    mobileNav?.setAttribute('aria-hidden', 'false');
    openBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    closeBtn?.focus({ preventScroll: true });
  });
  closeBtn?.addEventListener('click', () => {
    closeMenu();
    openBtn?.focus({ preventScroll: true });
  });
  $$('.mobile-link').forEach((a) => a.addEventListener('click', closeMenu));

  if (!header) return;
  const navLinks = $$('.primary-nav a[href^="#"]');
  const sections = navLinks.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  const scrollBar = $('#scrollProgressBar');
  const heroBg = $('#heroBackdropWrap');
  const reduced = prefersReducedMotion();

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      header.classList.toggle('scrolled', y > 36);

      if (scrollBar) {
        const docH = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docH > 0 ? Math.min(1, Math.max(0, y / docH)) : 0;
        scrollBar.style.transform = `scaleX(${pct.toFixed(4)})`;
      }
      if (heroBg && !reduced && y < window.innerHeight * 1.4) {
        heroBg.style.transform = `translate3d(0, ${(y * 0.2).toFixed(1)}px, 0)`;
      }
      if (sections.length) {
        let activeId = sections[0].id;
        for (const sec of sections) {
          if (y >= sec.offsetTop - 240) activeId = sec.id;
        }
        navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${activeId}`));
      }
      ticking = false;
    });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

function initScrollReveals() {
  const targets = $$('.reveal');
  if (!targets.length) return;
  if (prefersReducedMotion()) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -20px 0px' }
  );
  targets.forEach((el) => io.observe(el));
}

/* ==========================================================================
   Driver Account Auth (Synced Directly with 3D RACER)
   ========================================================================== */
function syncAuthUI() {
  const user = getCurrentUser();
  const navBtn = $('#navAuthBtn');
  const mobileBtn = $('#mobileAuthBtn');
  const guestView = $('#authGuestView');
  const profileView = $('#authProfileView');

  if (user) {
    if (navBtn) navBtn.textContent = `@${user.handle}`;
    if (mobileBtn) mobileBtn.textContent = `@${user.handle} · Profile`;
    $$('footer [data-open-auth]').forEach((b) => (b.textContent = `Driver Profile (@${user.handle})`));
    if (guestView) guestView.style.display = 'none';
    if (profileView) profileView.style.display = 'block';
    $('#authModalTitle') && ($('#authModalTitle').textContent = 'Driver Profile');
    $('#profName') && ($('#profName').textContent = user.fullName);
    $('#profHandleEmail') && ($('#profHandleEmail').textContent = `@${user.handle} · ${user.email}`);
    $('#profId') && ($('#profId').textContent = user.id);
    $('#profRaces') && ($('#profRaces').textContent = String(user.stats?.racesCompleted || 0));
    $('#profWins') && ($('#profWins').textContent = String(user.stats?.wins || 0));
    $('#profBest') && ($('#profBest').textContent = formatLapMs(user.stats?.bestLapMs));
  } else {
    if (navBtn) navBtn.textContent = 'Log In / Sign Up';
    if (mobileBtn) mobileBtn.textContent = 'Log In / Sign Up';
    $$('footer [data-open-auth]').forEach((b) => (b.textContent = 'Log In / Sign Up'));
    if (guestView) guestView.style.display = 'block';
    if (profileView) profileView.style.display = 'none';
    $('#authModalTitle') && ($('#authModalTitle').textContent = 'RACER Driver Account');
  }
}

function initAuth() {
  const authModal = $('#authModal');
  if (!authModal) return;

  const setTab = (tab) => {
    const isSignup = tab === 'signup';
    $$('button[data-auth-tab]', $('#authModeTabs')).forEach((b) =>
      b.classList.toggle('active', b.dataset.authTab === tab)
    );
    $('#loginForm').style.display = isSignup ? 'none' : 'grid';
    $('#signupForm').style.display = isSignup ? 'grid' : 'none';
    $('#loginErr').textContent = '';
    $('#signupErr').textContent = '';
  };

  $('#authModeTabs')?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-auth-tab]');
    if (btn) setTab(btn.dataset.authTab);
  });

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-open-auth]');
    if (!trigger) return;
    $('#mobileNav')?.classList.remove('open');
    returnModalAfterLegal = null;
    syncAuthUI();
    if (!getCurrentUser()) setTab(trigger.dataset.openAuth === 'signup' ? 'signup' : 'login');
    openModal('#authModal');
  });

  $('#loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = $('#loginErr');
    errEl.textContent = '';
    try {
      const user = await loginUser({
        identifier: $('#loginId').value,
        password: $('#loginPass').value,
        remember: $('#loginRemember').checked,
      });
      $('#loginForm').reset();
      syncAuthUI();
      notifyGameAuthChanged();
      closeModals();
      showToast(`Welcome back, @${user.handle}!`);
    } catch (err) {
      errEl.textContent = err.message || 'Could not log in.';
    }
  });

  $('#signupForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = $('#signupErr');
    errEl.textContent = '';
    const pass = $('#suPass').value;
    if (pass !== $('#suPass2').value) {
      errEl.textContent = 'Passwords do not match.';
      return;
    }
    if (!$('#suAgree').checked) {
      errEl.textContent = 'Please confirm age (13+) and accept the Terms, Privacy Policy & Copyright Rules.';
      return;
    }
    try {
      const user = await signUpUser({
        fullName: $('#suName').value,
        handle: $('#suHandle').value,
        email: $('#suEmail').value,
        password: pass,
        remember: true,
      });
      $('#signupForm').reset();
      syncAuthUI();
      notifyGameAuthChanged();
      closeModals();
      showToast(`Account created! Welcome, @${user.handle}.`);
    } catch (err) {
      errEl.textContent = err.message || 'Could not create account.';
    }
  });

  $('#logoutBtn')?.addEventListener('click', () => {
    logoutUser();
    syncAuthUI();
    notifyGameAuthChanged();
    closeModals();
    showToast('Signed out.');
  });
  $('#exportAccountBtn')?.addEventListener('click', () => {
    if (exportUserDataJson()) showToast('Account data exported (.json).');
  });
  $('#deleteAccountBtn')?.addEventListener('click', () => {
    if (deleteCurrentUserAccount()) {
      syncAuthUI();
      notifyGameAuthChanged();
      closeModals();
      showToast('Account permanently deleted from this browser.');
    }
  });

  syncAuthUI();
}

/* ==========================================================================
   3D Formula Racing Stage (Fast Click-to-Launch + Mode/Car Bridge + Showroom)
   ========================================================================== */
function initFormulaGame() {
  const stageEl = $('#gp3dStage');
  const launchPoster = $('#gpLaunchPoster');
  const modeTabs = $('#gpModeTabs');
  const mpLobbyPanel = $('#mpLobbyPanel');
  const mpRoomInput = $('#mpRoomInput');
  const mpLobbyStatus = $('#mpLobbyStatus');
  const popoutLink = $('#gpPopoutLink');
  const fpsPill = $('#gpFpsPill');

  let activeCarIdx = 0;
  let paintIdx = 0;
  let activeMode = 'quick_race';
  let activeRoomCode = '';
  let unit = localStorage.getItem(STORAGE_UNIT) === 'mph' ? 'mph' : 'kmh';
  let gameFrame = null;
  let pendingMsg = null;
  let fpsStarted = false;

  const startFpsCounter = () => {
    if (fpsStarted || !fpsPill) return;
    fpsStarted = true;
    fpsPill.classList.add('active');
    let frames = 0;
    let last = performance.now();
    const tick = (now) => {
      frames += 1;
      if (now - last >= 1000) {
        const fps = Math.round((frames * 1000) / (now - last));
        fpsPill.textContent = `${fps} FPS · 3D LIVE`;
        frames = 0;
        last = now;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const buildGameUrl = (embedded = true) => {
    const car = FORMULA_TEAMS[activeCarIdx];
    const params = new URLSearchParams();
    if (embedded) params.set('embedded', '1');
    params.set('car', car.gameId);
    if (activeMode === 'garage') {
      params.set('screen', 'garage');
    } else {
      params.set('mode', activeMode);
      if (activeMode === 'multiplayer' && activeRoomCode) params.set('room', activeRoomCode);
    }
    return `game/index.html?${params.toString()}`;
  };

  const syncPopoutHref = () => {
    if (popoutLink) popoutLink.href = buildGameUrl(false);
  };

  const ensure3DMounted = (initialPayload = null) => {
    if (gameFrame) {
      if (initialPayload && gameFrame.contentWindow) {
        gameFrame.contentWindow.postMessage(initialPayload, '*');
        try {
          gameFrame.focus();
        } catch {
          // ignore
        }
      }
      return;
    }

    pendingMsg = initialPayload;
    if (launchPoster) launchPoster.style.display = 'none';

    const iframe = document.createElement('iframe');
    iframe.id = 'gpGameFrame';
    iframe.className = 'gp-3d-frame';
    iframe.src = buildGameUrl(true);
    iframe.title = 'RACER 3D Formula Racing Game';
    iframe.allow = 'fullscreen; autoplay; gamepad; pointer-lock';
    iframe.allowFullscreen = true;

    iframe.addEventListener('load', () => {
      startFpsCounter();
      if (pendingMsg && iframe.contentWindow) {
        setTimeout(() => {
          iframe.contentWindow?.postMessage(pendingMsg, '*');
          pendingMsg = null;
        }, 250);
      }
      try {
        iframe.focus();
      } catch {
        // ignore
      }
    });

    stageEl?.appendChild(iframe);
    gameFrame = iframe;
  };

  const sendTo3DGame = (payload) => {
    ensure3DMounted(payload);
  };

  // Launch buttons (Hero Play, Nav Play, Stage Launch Poster)
  $$('[data-launch-racer]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      $('#race')?.scrollIntoView({ behavior: 'smooth' });
      ensure3DMounted();
    });
  });

  // Auto-mount if URL explicitly lands on #race
  if (window.location.hash === '#race') {
    ensure3DMounted();
  }

  window.addEventListener('message', (ev) => {
    if (!ev.data) return;
    if (ev.data.type === 'life1-stats-updated') {
      syncAuthUI();
      showToast('Lap record saved to your Driver Profile!');
    } else if (ev.data.type === 'racer-auth-updated') {
      syncAuthUI();
    }
  });

  $('#gpFullscreenBtn')?.addEventListener('click', () => {
    ensure3DMounted();
    const target = stageEl || gameFrame;
    if (!target) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      target.requestFullscreen?.().catch(() => {
        window.open(popoutLink?.href || 'game/index.html', '_blank', 'noopener');
      });
    }
  });

  const activateModeTab = (mode, autoLaunch = true) => {
    activeMode = mode;
    $$('button[data-gp-mode]', modeTabs || document).forEach((b) => {
      const active = b.dataset.gpMode === mode;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    if (mpLobbyPanel) mpLobbyPanel.style.display = mode === 'multiplayer' ? 'flex' : 'none';
    syncPopoutHref();
    if (!autoLaunch) return;

    const car = FORMULA_TEAMS[activeCarIdx];
    if (mode === 'garage') {
      sendTo3DGame({ type: 'life1-open-garage', car: car.gameId });
    } else if (mode !== 'multiplayer') {
      sendTo3DGame({ type: 'life1-launch-mode', mode, car: car.gameId });
    }
  };

  modeTabs?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-gp-mode]');
    if (btn) activateModeTab(btn.dataset.gpMode, true);
  });

  const genRoomCode = () => `GP-${Math.floor(1000 + Math.random() * 9000)}`;

  $('#mpCreateRoomBtn')?.addEventListener('click', () => {
    activeRoomCode = genRoomCode();
    if (mpRoomInput) mpRoomInput.value = activeRoomCode;
    syncPopoutHref();
    sendTo3DGame({
      type: 'life1-launch-mode',
      mode: 'multiplayer',
      car: FORMULA_TEAMS[activeCarIdx].gameId,
      room: activeRoomCode,
    });
    if (mpLobbyStatus) {
      mpLobbyStatus.textContent = `Room ${activeRoomCode} is LIVE. Open a 2nd tab with the same code to race head-to-head in real 3D.`;
    }
    showToast(`3D Room ${activeRoomCode} created!`);
  });

  $('#mpJoinRoomBtn')?.addEventListener('click', () => {
    const code = (mpRoomInput?.value || '').trim().toUpperCase();
    if (code.length < 3) {
      showToast('Enter a valid Room Code (e.g. GP-4821).');
      return;
    }
    activeRoomCode = code;
    syncPopoutHref();
    sendTo3DGame({
      type: 'life1-launch-mode',
      mode: 'multiplayer',
      car: FORMULA_TEAMS[activeCarIdx].gameId,
      room: activeRoomCode,
    });
    if (mpLobbyStatus) mpLobbyStatus.textContent = `Joined 3D Room ${activeRoomCode}. Both tabs sync live at 60 FPS.`;
    showToast(`Joined 3D Room ${activeRoomCode}!`);
  });

  $('#mpOpenSecondTabBtn')?.addEventListener('click', () => {
    const code = (mpRoomInput?.value || activeRoomCode || genRoomCode()).trim().toUpperCase();
    activeRoomCode = code;
    if (mpRoomInput) mpRoomInput.value = code;
    const altCar = FORMULA_TEAMS[(activeCarIdx + 1) % FORMULA_TEAMS.length].gameId;
    window.open(
      `game/index.html?mode=multiplayer&room=${encodeURIComponent(code)}&car=${altCar}&autostart=1`,
      '_blank',
      'noopener'
    );
    sendTo3DGame({
      type: 'life1-launch-mode',
      mode: 'multiplayer',
      car: FORMULA_TEAMS[activeCarIdx].gameId,
      room: code,
    });
    showToast(`Opened 2nd racer tab in Room ${code}!`);
  });

  // 5 Formula Teams Quick Pills & Showroom
  const gpCarPills = $('#gpCarPills');
  const strip = $('#carStrip');
  const unitTabs = $('#unitTabs');

  const renderCarPills = () => {
    if (!gpCarPills) return;
    gpCarPills.innerHTML = FORMULA_TEAMS.map(
      (c, i) =>
        `<button type="button" class="gp-car-pill ${i === activeCarIdx ? 'active' : ''}" aria-pressed="${i === activeCarIdx}" data-car-idx="${i}">${c.name}</button>`
    ).join('');
  };

  const selectFormulaTeam = (idx, notifyGame = true) => {
    activeCarIdx = (idx + FORMULA_TEAMS.length) % FORMULA_TEAMS.length;
    paintIdx = 0;
    syncPopoutHref();
    if (notifyGame && gameFrame) {
      sendTo3DGame({ type: 'life1-select-car', car: FORMULA_TEAMS[activeCarIdx].gameId });
    }
    renderCarPills();
    renderShowroom();
  };

  const renderShowroom = () => {
    if (!strip) return;
    const v = FORMULA_TEAMS[activeCarIdx];
    const paint = v.paints[paintIdx] || v.paints[0];
    const speedVal = unit === 'mph' ? Math.round(v.topKmh * 0.621371) : v.topKmh;

    const img = $('#carImg');
    if (img && !img.src.endsWith(v.image)) {
      img.style.opacity = '0.28';
      setTimeout(() => {
        img.src = v.image;
        img.alt = `${v.name} open-wheel Formula car`;
        img.style.opacity = '1';
      }, 120);
    }

    $('#carCategory').textContent = v.tier;
    $('#carName').textContent = v.name;
    $('#carSummary').textContent = v.summary;
    $('#carDrivetrain').textContent = v.drivetrain;
    $('#carHp').textContent = v.hp.toLocaleString();
    $('#carSpeed').textContent = speedVal;
    $('#carSpeedUnit').textContent = unit === 'mph' ? 'mph Top' : 'km/h Top';
    $('#carAccel').textContent = v.zeroTo100;
    $('#carAccelUnit').textContent = unit === 'mph' ? '0–62 mph' : '0–100 km/h';
    $('#carPaintLabel').textContent = paint.name;

    $('#carSwatches').innerHTML = v.paints
      .map(
        (p, i) =>
          `<button type="button" class="swatch ${i === paintIdx ? 'active' : ''}" style="background:${p.hex}" title="${p.name}" aria-label="${p.name}" aria-pressed="${i === paintIdx}" data-paint="${i}"></button>`
      )
      .join('');

    const bars = [
      ['Top Speed', v.ratings.speed],
      ['Launch', v.ratings.accel],
      ['Braking', v.ratings.braking],
      ['Downforce Grip', v.ratings.grip],
    ];
    $('#carBars').innerHTML = bars
      .map(
        ([label, val]) => `
          <div class="stat-bar-row">
            <span>${label}</span>
            <div class="stat-track"><div class="stat-fill" style="width:${val}%"></div></div>
            <span style="text-align:right;color:var(--ink)">${val}</span>
          </div>
        `
      )
      .join('');

    strip.innerHTML = FORMULA_TEAMS.map(
      (item, i) => `
        <button type="button" class="car-tile ${i === activeCarIdx ? 'active' : ''}" role="tab" aria-selected="${i === activeCarIdx}" data-car="${i}">
          <img src="${item.thumb}" alt="${item.name}" width="800" height="446" loading="lazy" decoding="async" />
          <div class="car-tile-meta">
            <strong>${item.name}</strong>
            <span>${item.hp.toLocaleString()} hp · ${item.weightKg}</span>
          </div>
        </button>
      `
    ).join('');
  };

  gpCarPills?.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-car-idx]');
    if (b) {
      selectFormulaTeam(Number(b.dataset.carIdx), true);
      ensure3DMounted({ type: 'life1-select-car', car: FORMULA_TEAMS[activeCarIdx].gameId });
    }
  });
  strip?.addEventListener('click', (e) => {
    const tile = e.target.closest('.car-tile');
    if (tile) selectFormulaTeam(Number(tile.dataset.car), true);
  });
  $('#carSwatches')?.addEventListener('click', (e) => {
    const sw = e.target.closest('.swatch');
    if (!sw) return;
    paintIdx = Number(sw.dataset.paint);
    renderShowroom();
  });
  $('#carPrevBtn')?.addEventListener('click', () => selectFormulaTeam(activeCarIdx - 1, true));
  $('#carNextBtn')?.addEventListener('click', () => selectFormulaTeam(activeCarIdx + 1, true));
  $('#driveSelectedBtn')?.addEventListener('click', () => {
    const v = FORMULA_TEAMS[activeCarIdx];
    $('#race')?.scrollIntoView({ behavior: 'smooth' });
    sendTo3DGame({
      type: 'life1-launch-mode',
      mode: activeMode === 'garage' ? 'quick_race' : activeMode,
      car: v.gameId,
      room: activeRoomCode || undefined,
    });
    showToast(`${v.name} loaded onto the 3D circuit!`);
  });

  unitTabs?.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-unit]');
    if (!b) return;
    unit = b.dataset.unit;
    localStorage.setItem(STORAGE_UNIT, unit);
    $$('button', unitTabs).forEach((btn) => {
      btn.classList.toggle('active', btn === b);
      btn.setAttribute('aria-pressed', String(btn === b));
    });
    renderShowroom();
  });
  $$('button', unitTabs || document).forEach((btn) => {
    const active = btn.dataset.unit === unit;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  renderCarPills();
  renderShowroom();
  syncPopoutHref();

  // Formula Media Gallery + Lightbox
  const mediaGrid = $('#mediaGrid');
  const mediaFilters = $('#mediaFilters');
  if (mediaGrid && mediaFilters) {
    let filter = 'all';
    let visible = RACING_MEDIA;
    let lbIdx = 0;

    const renderMedia = () => {
      visible = filter === 'all' ? RACING_MEDIA : RACING_MEDIA.filter((m) => m.category === filter);
      mediaGrid.innerHTML = visible
        .map(
          (item, i) => `
            <figure class="media-card" data-lb="${i}" tabindex="0" role="button" aria-label="Open ${item.title} full screen">
              <div class="media-thumb">
                <img src="${item.thumb}" alt="${item.title}" width="800" height="446" loading="lazy" decoding="async" />
              </div>
              <figcaption class="media-caption"><strong>${item.title}</strong><span>${item.kind}</span></figcaption>
            </figure>
          `
        )
        .join('');
    };

    const openLb = (idx) => {
      lbIdx = (idx + visible.length) % visible.length;
      const item = visible[lbIdx];
      $('#lbImg').src = item.image;
      $('#lbImg').alt = item.title;
      $('#lbTitle').textContent = `${item.title} · ${item.kind}`;
      $('#lbCaption').textContent = `${item.caption} (${lbIdx + 1} / ${visible.length})`;
      openModal('#lightboxModal');
    };

    mediaFilters.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-filter]');
      if (!b) return;
      filter = b.dataset.filter;
      $$('button', mediaFilters).forEach((btn) => {
        btn.classList.toggle('active', btn === b);
        btn.setAttribute('aria-pressed', String(btn === b));
      });
      renderMedia();
    });

    mediaGrid.addEventListener('click', (e) => {
      const card = e.target.closest('.media-card');
      if (card) openLb(Number(card.dataset.lb));
    });
    mediaGrid.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const card = e.target.closest('.media-card');
      if (!card) return;
      e.preventDefault();
      openLb(Number(card.dataset.lb));
    });
    $('#lbPrev')?.addEventListener('click', () => openLb(lbIdx - 1));
    $('#lbNext')?.addEventListener('click', () => openLb(lbIdx + 1));
    document.addEventListener('keydown', (e) => {
      if (!$('#lightboxModal')?.classList.contains('open')) return;
      if (e.key === 'ArrowLeft') openLb(lbIdx - 1);
      if (e.key === 'ArrowRight') openLb(lbIdx + 1);
    });
    renderMedia();
  }
}

/* ==========================================================================
   Legal Center, Feedback Form & Cookie Notice
   ========================================================================== */
function initLegalReader() {
  const tabs = $('#legalTabs');
  if (!tabs) return;
  tabs.innerHTML = Object.entries(LEGAL_DOCS)
    .map(([key, doc]) => `<button type="button" class="legal-tab" data-doc="${key}">${doc.tab}</button>`)
    .join('');

  const showDoc = (key) => {
    const doc = LEGAL_DOCS[key] || LEGAL_DOCS.privacy;
    $('#legalModalTitle').textContent = doc.title;
    $('#legalUpdated').textContent = doc.updated;
    $('#legalBody').innerHTML = doc.sections
      .map((s) => `<h3>${s.heading}</h3>${s.paragraphs.map((p) => `<p>${p}</p>`).join('')}`)
      .join('');
    $$('.legal-tab', tabs).forEach((b) => b.classList.toggle('active', b.dataset.doc === key));
  };

  tabs.addEventListener('click', (e) => {
    const btn = e.target.closest('.legal-tab');
    if (btn) showDoc(btn.dataset.doc);
  });

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-legal]');
    if (!trigger) return;
    e.preventDefault();
    e.stopPropagation();
    const parentModal = trigger.closest('.modal-backdrop');
    returnModalAfterLegal = parentModal && parentModal.id !== 'legalModal' ? `#${parentModal.id}` : null;
    showDoc(trigger.dataset.legal);
    openModal('#legalModal');
  });
}

function initFeedbackModal() {
  const form = $('#feedbackForm');
  const tabs = $('#fbModeTabs');
  if (!form || !tabs) return;

  let mode = 'bug';
  const setMode = (m) => {
    mode = m === 'suggestion' ? 'suggestion' : 'bug';
    $$('button', tabs).forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
    $('#fbModalTitle').textContent = mode === 'bug' ? 'Report a Bug' : 'Suggest a Feature';
    $('#fbSubmitBtn').textContent = mode === 'bug' ? 'Submit Bug Report' : 'Send Suggestion';
  };

  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-mode]');
    if (b) setMode(b.dataset.mode);
  });

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-open-feedback]');
    if (!b) return;
    returnModalAfterLegal = null;
    setMode(b.dataset.openFeedback);
    openModal('#feedbackModal');
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const summary = $('#fbSummary').value.trim();
    const details = $('#fbDetails').value.trim();
    $('#errFbSummary').textContent = '';
    $('#errFbDetails').textContent = '';
    let ok = true;
    if (summary.length < 3) {
      $('#errFbSummary').textContent = 'Enter a brief summary.';
      ok = false;
    }
    if (details.length < 6) {
      $('#errFbDetails').textContent = 'Enter a few details.';
      ok = false;
    }
    if (!ok) return;

    const list = JSON.parse(localStorage.getItem(STORAGE_FEEDBACK) || '[]');
    const id = `${mode === 'bug' ? 'BUG' : 'SUG'}-${Math.floor(1000 + Math.random() * 9000)}`;
    list.push({
      id,
      mode,
      area: $('#fbArea')?.value || 'Formula Racing',
      email: $('#fbEmail')?.value.trim() || '',
      summary,
      details,
      at: new Date().toISOString(),
    });
    localStorage.setItem(STORAGE_FEEDBACK, JSON.stringify(list));
    form.reset();
    closeModals();
    showToast(`Submitted (${id}) — thank you!`);
  });
}

function initCookieBar() {
  const bar = $('#cookieBar');
  if (!bar) return;
  if (!localStorage.getItem(STORAGE_COOKIE)) {
    setTimeout(() => bar.classList.add('visible'), 900);
  }
  const save = (val, msg) => {
    localStorage.setItem(STORAGE_COOKIE, val);
    bar.classList.remove('visible');
    showToast(msg);
  };
  $('#cookieAcceptBtn')?.addEventListener('click', () => save('all', 'Cookie preferences saved.'));
  $('#cookieEssentialBtn')?.addEventListener('click', () => save('essential', 'Essential storage only saved.'));
}

document.addEventListener('DOMContentLoaded', () => {
  initModalShell();
  initHeroReel();
  initNavigation();
  initScrollReveals();
  initAuth();
  initFormulaGame();
  initLegalReader();
  initFeedbackModal();
  initCookieBar();
});

/* ==========================================================================
   Calendari d'Advent — Interactive Logic, Date Locking & Handmade Postcards
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEYS = {
    opened: 'advent_med_opened_days_v1',
    redeemed: 'advent_med_redeemed_days_v1',
    preview: 'advent_med_preview_mode_v1',
    snow: 'advent_med_snow_enabled_v1',
  };

  const CATALAN_MONTHS = [
    'de gener',
    'de febrer',
    'de març',
    'd’abril',
    'de maig',
    'de juny',
    'de juliol',
    'd’agost',
    'de setembre',
    'd’octubre',
    'de novembre',
    'de desembre',
  ];

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Safe localStorage helpers (never throw in private mode or sandboxed iframes) */
  function readJSON(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota or privacy restrictions gracefully.
    }
  }

  const TOTAL_DAYS = ADVENT_DAYS.length;

  /* Application State */
  const state = {
    openedDays: new Set(
      readJSON(STORAGE_KEYS.opened, []).filter((n) => Number.isInteger(n) && n >= 1 && n <= TOTAL_DAYS)
    ),
    redeemedDays: new Set(
      readJSON(STORAGE_KEYS.redeemed, []).filter((n) => Number.isInteger(n) && n >= 1 && n <= TOTAL_DAYS)
    ),
    previewMode: Boolean(readJSON(STORAGE_KEYS.preview, false)),
    snowEnabled: readJSON(STORAGE_KEYS.snow, true) !== false,
    activeDay: null,
    lastFocusedEl: null,
    resetConfirmTimer: null,
    toastTimer: null,
    copyResetTimer: null,
    openingTimer: null,
  };

  /* DOM Elements */
  const dom = {
    grid: document.getElementById('calendar-grid'),
    eyebrow: document.getElementById('hero-eyebrow'),
    statusDateText: document.getElementById('status-date-text'),
    openedCount: document.getElementById('opened-count'),
    progressFill: document.getElementById('progress-fill'),
    walletBadge: document.getElementById('wallet-badge'),
    openWalletBtn: document.getElementById('open-wallet-btn'),
    previewBanner: document.getElementById('preview-banner'),
    previewBannerExit: document.getElementById('preview-banner-exit'),
    previewToggle: document.getElementById('preview-mode-toggle'),
    snowToggle: document.getElementById('snow-toggle'),
    resetBtn: document.getElementById('reset-progress-btn'),
    toast: document.getElementById('toast'),
    ambientCanvas: document.getElementById('ambient-canvas'),
    confettiCanvas: document.getElementById('confetti-canvas'),

    // Handmade Christmas postcard modal
    dayBackdrop: document.getElementById('day-modal-backdrop'),
    dayStage: document.querySelector('#day-modal-backdrop .postcard-stage'),
    dayCard: document.getElementById('day-modal-card'),
    dayScroll: document.querySelector('#day-modal-card .postcard__scroll'),
    dayCloseBtn: document.getElementById('modal-close-btn'),
    modalDayLabel: document.getElementById('modal-day-label'),
    modalMorning: document.getElementById('modal-morning'),
    modalGreeting: document.getElementById('modal-greeting'),
    modalPostmark: document.getElementById('modal-postmark'),
    modalStampNum: document.getElementById('modal-stamp-num'),
    modalArtImg: document.getElementById('modal-art-img'),
    modalQuote: document.getElementById('modal-quote'),
    modalRule: document.getElementById('modal-rule'),
    modalNoteSlip: document.getElementById('modal-note-slip'),
    modalSlipMeta: document.getElementById('modal-slip-meta'),
    modalWashi: document.getElementById('modal-washi'),
    modalCategory: document.getElementById('modal-category'),
    modalTag: document.getElementById('modal-tag'),
    modalTitle: document.getElementById('modal-title'),
    modalPlan: document.getElementById('modal-plan'),
    modalVideoWrap: document.getElementById('modal-video-wrap'),
    modalVideoHeading: document.getElementById('modal-video-heading'),
    modalVideoIframe: document.getElementById('modal-video-iframe'),
    modalVideoExternal: document.getElementById('modal-video-external'),
    modalVideoLabel: document.getElementById('modal-video-label'),
    modalSongLink: document.getElementById('modal-song-link'),
    modalSongLabel: document.getElementById('modal-song-label'),
    modalSongSub: document.getElementById('modal-song-sub'),
    modalExtra: document.getElementById('modal-extra'),
    modalExtraLabel: document.getElementById('modal-extra-label'),
    modalExtraText: document.getElementById('modal-extra-text'),
    modalClue: document.getElementById('modal-clue'),
    modalClueToggle: document.getElementById('modal-clue-toggle'),
    modalClueBtnLabel: document.getElementById('modal-clue-btn-label'),
    modalClueBody: document.getElementById('modal-clue-body'),
    modalClueTitle: document.getElementById('modal-clue-title'),
    modalClueText: document.getElementById('modal-clue-text'),
    modalPs: document.getElementById('modal-ps'),
    modalWaxSeal: document.getElementById('modal-wax-seal'),
    modalWaxText: document.getElementById('modal-wax-text'),
    modalRedeemBtn: document.getElementById('modal-redeem-btn'),
    modalCopyBtn: document.getElementById('modal-copy-btn'),
    modalCopyLabel: document.getElementById('modal-copy-label'),
    modalPrevBtn: document.getElementById('modal-prev-btn'),
    modalNextBtn: document.getElementById('modal-next-btn'),
    modalPrevLabel: document.getElementById('modal-prev-label'),
    modalNextLabel: document.getElementById('modal-next-label'),
    modalNavCounter: document.getElementById('modal-nav-counter'),

    // Vouchers folder modal
    walletBackdrop: document.getElementById('wallet-modal-backdrop'),
    walletCloseBtn: document.getElementById('wallet-close-btn'),
    walletSub: document.getElementById('wallet-modal-sub'),
    walletList: document.getElementById('wallet-list'),
  };

  /* Date Locking Helpers */
  function getCalendarDateInfo() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth(); // 0 = Jan, 11 = Dec
    const dayOfMonth = now.getDate();
    const isDecember = month === 11;
    const unlockedMax = isDecember ? Math.min(dayOfMonth, TOTAL_DAYS) : 0;
    const todayDay = isDecember && dayOfMonth <= TOTAL_DAYS ? dayOfMonth : null;

    return { now, year, month, dayOfMonth, isDecember, unlockedMax, todayDay };
  }

  function isDayUnlocked(dayNumber, dateInfo = getCalendarDateInfo()) {
    if (state.previewMode) return true;
    return dateInfo.isDecember && dayNumber <= dateInfo.unlockedMax;
  }

  function isDayVisiblyOpened(dayNumber, dateInfo = getCalendarDateInfo()) {
    return state.openedDays.has(dayNumber) && isDayUnlocked(dayNumber, dateInfo);
  }

  function getDaysUntil(dayNumber, dateInfo = getCalendarDateInfo()) {
    const todayMidnight = new Date(dateInfo.year, dateInfo.month, dateInfo.dayOfMonth);
    const target = new Date(dateInfo.year, 11, dayNumber);
    const diffMs = target.getTime() - todayMidnight.getTime();
    return Math.max(1, Math.round(diffMs / 86400000));
  }

  function padTwo(num) {
    return String(num).padStart(2, '0');
  }

  /* Gently preload the small watercolor assets in the background after load */
  function preloadWatercolorArt() {
    Object.values(CARD_ART).forEach((art) => {
      const img = new Image();
      img.src = art.src;
    });
  }

  /* Toast Notification */
  function showToast(message, duration = 3100) {
    clearTimeout(state.toastTimer);
    dom.toast.textContent = message;
    dom.toast.classList.add('is-visible');
    state.toastTimer = window.setTimeout(() => {
      dom.toast.classList.remove('is-visible');
    }, duration);
  }

  /* Persist State */
  function saveOpened() {
    writeJSON(STORAGE_KEYS.opened, Array.from(state.openedDays).sort((a, b) => a - b));
  }

  function saveRedeemed() {
    writeJSON(STORAGE_KEYS.redeemed, Array.from(state.redeemedDays).sort((a, b) => a - b));
  }

  /* Header & Progress Rendering */
  function updateStatusUI() {
    const info = getCalendarDateInfo();
    dom.eyebrow.textContent = `1 — ${TOTAL_DAYS} de desembre · ${info.year}`;

    if (info.isDecember) {
      dom.statusDateText.textContent = `${info.dayOfMonth} de desembre`;
    } else {
      const daysToDec1 = getDaysUntil(1, info);
      const label = daysToDec1 === 1 ? 'falta 1 dia' : `falten ${daysToDec1} dies`;
      dom.statusDateText.textContent = `${info.dayOfMonth} ${CATALAN_MONTHS[info.month]} · ${label}`;
    }

    const visibleOpenedCount = ADVENT_DAYS.filter((entry) =>
      isDayVisiblyOpened(entry.day, info)
    ).length;

    dom.openedCount.textContent = String(visibleOpenedCount);
    dom.walletBadge.textContent = String(visibleOpenedCount);
    dom.progressFill.style.width = `${(visibleOpenedCount / ADVENT_DAYS.length) * 100}%`;

    dom.previewToggle.checked = state.previewMode;
    dom.previewBanner.hidden = !state.previewMode;

    dom.snowToggle.checked = state.snowEnabled;
    dom.ambientCanvas.classList.toggle('is-hidden', !state.snowEnabled);
  }

  /* Pick understated festive ornament for each door flap */
  function getDoorOrnament(entry) {
    if (entry.featured || entry.finale) return ICONS.starFour;
    const mod = entry.day % 3;
    if (mod === 0) return ICONS.hollyDot;
    if (mod === 1) return ICONS.twigTiny;
    return ICONS.starFour;
  }

  /* Build Door DOM Node */
  function createDoorElement(entry, index, dateInfo) {
    const slot = document.createElement('div');
    slot.className = 'door-slot';
    if (entry.starFinale) slot.classList.add('door-slot--star');
    slot.style.setProperty('--index', String(index));

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = `advent-door-${entry.day}`;
    btn.dataset.day = String(entry.day);
    btn.className = `door door--${entry.finish}`;
    if (entry.featured) btn.classList.add('door--featured');
    if (entry.finale) btn.classList.add('door--finale');
    if (entry.starFinale) btn.classList.add('door--star');

    if (entry.starFinale) {
      btn.innerHTML = `
        <span class="door__cavity door__cavity--star" aria-hidden="true">
          <span class="door__cavity-day">${padTwo(entry.day)}</span>
          <img class="door-star__art door-star__art--sm" src="assets/xmas-star.webp" alt="" decoding="async">
          <span class="door-star__copy">
            <span class="door__cavity-label door__cavity-label--star">${entry.shortLabel}</span>
            <span class="door__cavity-status"></span>
          </span>
        </span>
        <span class="door__flap" aria-hidden="true">
          <span class="door__front door__front--star">
            <span class="door__frame"></span>
            <img class="door-star__art" src="assets/xmas-star.webp" alt="" decoding="async">
            <span class="door-star__meta">
              <span class="door-star__kicker">Dia de Nadal</span>
              <span class="door__number door__number--star">${entry.day}</span>
              <span class="door__hint door__hint--star"></span>
            </span>
          </span>
          <span class="door__back"></span>
        </span>
      `;
    } else {
      btn.innerHTML = `
        <span class="door__cavity" aria-hidden="true">
          <span class="door__cavity-day">${padTwo(entry.day)}</span>
          <span class="door__cavity-icon">${ICONS[entry.icon] || ICONS.star}</span>
          <span class="door__cavity-label">${entry.shortLabel}</span>
          <span class="door__cavity-status"></span>
        </span>
        <span class="door__flap" aria-hidden="true">
          <span class="door__front">
            <span class="door__frame"></span>
            <span class="door__ornament">${getDoorOrnament(entry)}</span>
            <span class="door__number">${entry.day}</span>
            <span class="door__hint"></span>
          </span>
          <span class="door__back"></span>
        </span>
      `;
    }

    applyDoorVisualState(btn, entry, dateInfo);
    btn.addEventListener('click', () => handleDoorClick(btn, entry));

    slot.appendChild(btn);
    return slot;
  }

  function applyDoorVisualState(btn, entry, dateInfo = getCalendarDateInfo()) {
    const unlocked = isDayUnlocked(entry.day, dateInfo);
    const opened = isDayVisiblyOpened(entry.day, dateInfo);
    const redeemed = state.redeemedDays.has(entry.day);
    const isToday = dateInfo.todayDay === entry.day;

    btn.classList.toggle('is-locked', !unlocked);
    btn.classList.toggle('is-unlocked', unlocked);
    btn.classList.toggle('is-opened', opened);
    btn.classList.toggle('is-redeemed', redeemed);
    btn.classList.toggle('is-today', isToday);
    if (!opened) btn.classList.remove('is-opening');

    const hintEl = btn.querySelector('.door__hint');
    const cavityStatusEl = btn.querySelector('.door__cavity-status');

    if (!unlocked) {
      hintEl.innerHTML = `${ICONS.lock}<span>${padTwo(entry.day)} des</span>`;
      btn.setAttribute(
        'aria-label',
        `Dia ${entry.day} de desembre, bloquejat fins al ${entry.day} de desembre`
      );
    } else if (opened) {
      hintEl.innerHTML = `<span>Obert</span>`;
      cavityStatusEl.innerHTML = redeemed
        ? `${ICONS.check}<span>${entry.actionDoneLabel}</span>`
        : `<span>Veure</span>`;
      btn.setAttribute(
        'aria-label',
        `Dia ${entry.day} de desembre: ${entry.shortLabel}. Obert. Toca per tornar a llegir la postal.`
      );
    } else if (isToday) {
      hintEl.innerHTML = `<span>Avui · Obrir</span>`;
      btn.setAttribute(
        'aria-label',
        `Dia ${entry.day} de desembre, avui. Toca per obrir la sorpresa.`
      );
    } else {
      hintEl.innerHTML = `<span>Obrir</span>`;
      btn.setAttribute(
        'aria-label',
        `Dia ${entry.day} de desembre, desbloquejat. Toca per obrir la sorpresa.`
      );
    }
  }

  function renderCalendar() {
    const dateInfo = getCalendarDateInfo();
    const fragment = document.createDocumentFragment();
    ADVENT_DAYS.forEach((entry, idx) => {
      fragment.appendChild(createDoorElement(entry, idx, dateInfo));
    });
    dom.grid.innerHTML = '';
    dom.grid.appendChild(fragment);
    updateStatusUI();
  }

  function refreshAllDoorStates() {
    const dateInfo = getCalendarDateInfo();
    ADVENT_DAYS.forEach((entry) => {
      const btn = document.getElementById(`advent-door-${entry.day}`);
      if (btn) applyDoorVisualState(btn, entry, dateInfo);
    });
    updateStatusUI();
  }

  /* Door Click Handler */
  function handleDoorClick(btn, entry) {
    const dateInfo = getCalendarDateInfo();
    const unlocked = isDayUnlocked(entry.day, dateInfo);

    if (!unlocked) {
      btn.classList.remove('is-shaking');
      void btn.offsetWidth;
      btn.classList.add('is-shaking');
      btn.addEventListener(
        'animationend',
        () => btn.classList.remove('is-shaking'),
        { once: true }
      );

      const daysLeft = getDaysUntil(entry.day, dateInfo);
      if (daysLeft === 1) {
        showToast(`Quasi! El dia ${entry.day} s’obre demà. Una mica de paciència ✨`);
      } else {
        showToast(`Encara no! El dia ${entry.day} s’obre d’aquí a ${daysLeft} dies ✨`);
      }
      return;
    }

    const alreadyOpened = state.openedDays.has(entry.day);
    state.lastFocusedEl = btn;

    if (!alreadyOpened) {
      state.openedDays.add(entry.day);
      saveOpened();

      const rect = btn.getBoundingClientRect();
      confetti.burst(
        rect.left + rect.width / 2,
        rect.top + rect.height * 0.45,
        entry.starFinale ? 72 : entry.featured || entry.finale ? 44 : 28
      );

      if (prefersReducedMotion()) {
        applyDoorVisualState(btn, entry, dateInfo);
        updateStatusUI();
        openDayModal(entry.day);
      } else {
        btn.classList.add('is-opening');
        clearTimeout(state.openingTimer);
        state.openingTimer = window.setTimeout(() => {
          applyDoorVisualState(btn, entry, dateInfo);
          updateStatusUI();
          openDayModal(entry.day);
        }, 340);
        window.setTimeout(() => {
          btn.classList.remove('is-opening');
        }, 640);
      }
    } else {
      openDayModal(entry.day);
    }
  }

  /* Handmade Christmas Postcard Reveal Modal */
  function openDayModal(dayNumber) {
    const entry = ADVENT_DAYS.find((d) => d.day === dayNumber);
    if (!entry) return;

    const dateInfo = getCalendarDateInfo();
    if (!state.openedDays.has(dayNumber) && isDayUnlocked(dayNumber, dateInfo)) {
      state.openedDays.add(dayNumber);
      saveOpened();
      const btn = document.getElementById(`advent-door-${dayNumber}`);
      if (btn) applyDoorVisualState(btn, entry, dateInfo);
      updateStatusUI();
    }

    state.activeDay = dayNumber;
    closeWalletModal({ restoreFocus: false });

    const isSpecial = Boolean(entry.featured || entry.finale);
    const isForestFeatured = Boolean(entry.featured && entry.finish === 'forest');
    const isMinimal = Boolean(entry.minimal);

    dom.dayStage.className = 'postcard-stage';
    if (isSpecial) dom.dayStage.classList.add('is-featured');
    if (isForestFeatured) dom.dayStage.classList.add('is-forest-featured');

    dom.dayCard.className = `postcard postcard--${entry.finish}`;
    if (isSpecial) dom.dayCard.classList.add('postcard--featured');
    if (isForestFeatured) dom.dayCard.classList.add('postcard--forest-featured');
    if (isMinimal) dom.dayCard.classList.add('postcard--minimal');
    if (entry.starFinale) dom.dayCard.classList.add('postcard--star');

    // Subtle organic handmade angle per card & taped slip
    const tilt = typeof entry.tilt === 'number' ? entry.tilt : 0;
    dom.dayCard.style.setProperty('--card-tilt', `${tilt}deg`);
    dom.modalNoteSlip.style.setProperty('--slip-tilt', `${(-tilt * 0.85).toFixed(2)}deg`);

    dom.modalDayLabel.textContent = `${entry.day} de desembre`;
    dom.modalMorning.hidden = isMinimal;
    dom.modalGreeting.textContent = entry.greeting || '';
    dom.modalGreeting.hidden = !entry.greeting;
    dom.modalPostmark.textContent = entry.postmark || 'BARCELONA';
    dom.modalStampNum.textContent = padTwo(entry.day);

    // Swap hand-painted watercolor artwork
    const art = CARD_ART[entry.art] || CARD_ART.garland;
    dom.modalArtImg.src = art.src;
    dom.modalArtImg.alt = art.alt;
    dom.modalArtImg.className = `postcard__art ${art.sizeClass}`;

    dom.modalQuote.textContent = entry.quote ? `«${entry.quote}»` : '';
    dom.modalQuote.hidden = !entry.quote;
    dom.modalRule.hidden = !entry.quote;

    // Holiday washi tape stripe style
    dom.modalWashi.className = `washi-tape washi-tape--${entry.tape || 'stripe-red'}`;

    dom.modalSlipMeta.hidden = isMinimal;
    dom.modalCategory.textContent = entry.category;
    dom.modalTag.textContent = entry.tag;
    dom.modalTitle.textContent = entry.title;
    dom.modalPlan.textContent = entry.plan || '';
    dom.modalPlan.hidden = !entry.plan;

    // Embedded YouTube player (with subtle YouTube link fallback) or plain link button
    const videoId = entry.link ? extractYouTubeId(entry.link.url) : null;
    const placeVideoAtBottom = Boolean(entry.link && videoId && entry.link.atBottom);
    dom.modalNoteSlip.classList.toggle('has-bottom-video', placeVideoAtBottom);
    dom.modalVideoWrap.classList.toggle('song-player--bottom', placeVideoAtBottom);
    if (placeVideoAtBottom) {
      dom.modalPs.after(dom.modalVideoWrap);
    } else {
      dom.modalPlan.after(dom.modalVideoWrap);
    }

    if (entry.link && videoId) {
      const embedUrl = `https://www.youtube.com/embed/${videoId}?rel=0`;
      if (dom.modalVideoIframe.dataset.videoId !== videoId) {
        dom.modalVideoIframe.src = embedUrl;
        dom.modalVideoIframe.dataset.videoId = videoId;
      }
      if (entry.link.heading) {
        dom.modalVideoHeading.textContent = entry.link.heading;
        dom.modalVideoHeading.hidden = false;
      } else {
        dom.modalVideoHeading.textContent = '';
        dom.modalVideoHeading.hidden = true;
      }
      dom.modalVideoIframe.title = `${entry.link.label} — YouTube`;
      dom.modalVideoExternal.href = entry.link.url;
      dom.modalVideoLabel.textContent = `▶ ${entry.link.label} · Obrir a YouTube`;
      dom.modalVideoWrap.hidden = false;
      dom.modalSongLink.href = '#';
      dom.modalSongLink.hidden = true;
    } else if (entry.link) {
      stopEmbeddedVideo();
      dom.modalSongLink.href = entry.link.url;
      dom.modalSongLabel.textContent = entry.link.label;
      dom.modalSongSub.textContent = entry.link.sub || '';
      dom.modalSongLink.hidden = false;
    } else {
      stopEmbeddedVideo();
      dom.modalSongLink.href = '#';
      dom.modalSongLink.hidden = true;
    }

    // Optional extra mini-challenge or paired voucher (e.g., fotògrafa oficial, spinning)
    if (entry.extra) {
      dom.modalExtraLabel.textContent = entry.extra.label;
      dom.modalExtraText.textContent = entry.extra.text;
      dom.modalExtra.hidden = false;
    } else {
      dom.modalExtra.hidden = true;
    }

    // Optional interactive secret clue flap (always starts folded so surprises stay hidden until tapped)
    if (entry.secretClue) {
      dom.modalClueBtnLabel.textContent = entry.secretClue.buttonLabel;
      dom.modalClueTitle.textContent = entry.secretClue.title;
      dom.modalClueText.textContent = entry.secretClue.text;
      dom.modalClueToggle.hidden = false;
      dom.modalClueToggle.setAttribute('aria-expanded', 'false');
      dom.modalClueBody.hidden = true;
      dom.modalClue.hidden = false;
    } else {
      dom.modalClue.hidden = true;
    }

    dom.modalPs.textContent = entry.ps ? `P.D. ${entry.ps}` : '';
    dom.modalPs.hidden = !entry.ps;

    // Reset scroll & copy label
    dom.dayScroll.scrollTop = 0;
    clearTimeout(state.copyResetTimer);
    dom.modalCopyLabel.textContent = 'Copiar per WhatsApp';

    updateModalSealAndButton(entry, { animate: false });
    updateModalNav(entry.day, dateInfo);

    dom.dayBackdrop.classList.add('is-visible');
    dom.dayBackdrop.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');

    window.requestAnimationFrame(() => dom.dayCloseBtn.focus({ preventScroll: true }));
  }

  function updateModalSealAndButton(entry, { animate = false } = {}) {
    const isDone = state.redeemedDays.has(entry.day);

    dom.modalWaxSeal.classList.remove('just-stamped');
    dom.modalWaxSeal.classList.toggle('is-stamped', isDone);
    dom.modalWaxText.textContent = isDone ? entry.sealText || 'FET' : 'SEGELL';

    if (isDone && animate) {
      void dom.modalWaxSeal.offsetWidth;
      dom.modalWaxSeal.classList.add('just-stamped');
    }

    dom.modalRedeemBtn.classList.toggle('is-active', isDone);
    dom.modalRedeemBtn.setAttribute('aria-pressed', String(isDone));
    dom.modalRedeemBtn.innerHTML = isDone
      ? `${ICONS.check}<span>Segellat · ${entry.actionDoneLabel}</span>`
      : `${ICONS.seal}<span>${entry.actionLabel}</span>`;
  }

  function updateModalNav(dayNumber, dateInfo) {
    const prevDay = dayNumber > 1 ? dayNumber - 1 : null;
    const nextDay = dayNumber < TOTAL_DAYS ? dayNumber + 1 : null;
    const canPrev = prevDay !== null && isDayUnlocked(prevDay, dateInfo);
    const canNext = nextDay !== null && isDayUnlocked(nextDay, dateInfo);

    dom.modalPrevBtn.disabled = !canPrev;
    dom.modalNextBtn.disabled = !canNext;
    dom.modalPrevLabel.textContent = prevDay ? `Dia ${prevDay}` : 'Inici';
    dom.modalNextLabel.textContent = nextDay ? `Dia ${nextDay}` : 'Final';
    dom.modalNavCounter.textContent = `${padTwo(dayNumber)} de ${TOTAL_DAYS}`;
  }

  function extractYouTubeId(rawUrl) {
    if (!rawUrl) return null;
    try {
      const url = new URL(rawUrl);
      const host = url.hostname.replace(/^www\./, '');
      if (host === 'youtu.be') {
        const id = url.pathname.slice(1).split('/')[0];
        return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
      }
      if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
        const v = url.searchParams.get('v');
        if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
        const parts = url.pathname.split('/').filter(Boolean);
        if ((parts[0] === 'embed' || parts[0] === 'shorts') && /^[A-Za-z0-9_-]{11}$/.test(parts[1] || '')) {
          return parts[1];
        }
      }
    } catch {
      return null;
    }
    return null;
  }

  function stopEmbeddedVideo() {
    if (dom.modalVideoIframe.dataset.videoId) {
      dom.modalVideoIframe.src = '';
      delete dom.modalVideoIframe.dataset.videoId;
    }
    dom.modalVideoWrap.hidden = true;
  }

  function closeDayModal({ restoreFocus = true } = {}) {
    if (!dom.dayBackdrop.classList.contains('is-visible')) return;
    stopEmbeddedVideo();
    dom.dayBackdrop.classList.remove('is-visible');
    dom.dayBackdrop.setAttribute('aria-hidden', 'true');
    state.activeDay = null;

    if (!dom.walletBackdrop.classList.contains('is-visible')) {
      document.body.classList.remove('modal-open');
    }
    if (restoreFocus && state.lastFocusedEl) {
      state.lastFocusedEl.focus({ preventScroll: true });
    }
  }

  function handleToggleRedeem() {
    if (state.activeDay === null) return;
    const entry = ADVENT_DAYS.find((d) => d.day === state.activeDay);
    if (!entry) return;

    const wasDone = state.redeemedDays.has(entry.day);
    if (wasDone) {
      state.redeemedDays.delete(entry.day);
      showToast(`Segell tret del dia ${entry.day}.`);
    } else {
      state.redeemedDays.add(entry.day);
      const sealRect = dom.modalWaxSeal.getBoundingClientRect();
      confetti.burst(
        sealRect.left + sealRect.width / 2,
        sealRect.top + sealRect.height / 2,
        20
      );
      showToast(`${entry.actionDoneLabel}! Segellat al calendari ✨`);
    }

    saveRedeemed();
    updateModalSealAndButton(entry, { animate: !wasDone });

    const doorBtn = document.getElementById(`advent-door-${entry.day}`);
    if (doorBtn) applyDoorVisualState(doorBtn, entry);
  }

  async function handleCopyPlan() {
    if (state.activeDay === null) return;
    const entry = ADVENT_DAYS.find((d) => d.day === state.activeDay);
    if (!entry) return;

    let shareText = '';
    if (entry.minimal && entry.link) {
      shareText = `${entry.title}\n${entry.link.url}`;
    } else {
      const lines = [`🎄 Dia ${entry.day} de desembre — ${entry.title}`];
      if (entry.quote) lines.push(`«${entry.quote}»`);
      if (entry.plan) lines.push('', entry.plan);
      if (entry.link && !entry.link.atBottom) lines.push(entry.link.url);
      if (entry.extra) lines.push('', `${entry.extra.label}: ${entry.extra.text}`);
      if (entry.ps) lines.push('', `P.D. ${entry.ps}`);
      if (entry.link && entry.link.atBottom) {
        lines.push('', entry.link.heading ? `${entry.link.heading}: ${entry.link.url}` : entry.link.url);
      }
      shareText = lines.join('\n');
    }

    let copied = false;
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(shareText);
        copied = true;
      } catch {
        copied = false;
      }
    }

    if (!copied) {
      const textarea = document.createElement('textarea');
      textarea.value = shareText;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      }
      document.body.removeChild(textarea);
    }

    if (copied) {
      dom.modalCopyLabel.textContent = 'Copiat ✓';
      showToast('Postal copiada! Llista per enviar per WhatsApp 💬');
      clearTimeout(state.copyResetTimer);
      state.copyResetTimer = window.setTimeout(() => {
        dom.modalCopyLabel.textContent = 'Copiar per WhatsApp';
      }, 2200);
    } else {
      showToast('No s’ha pogut copiar automàticament.');
    }
  }

  /* Collected Vouchers Folder Modal */
  function openWalletModal() {
    state.lastFocusedEl = dom.openWalletBtn;
    const dateInfo = getCalendarDateInfo();
    const visibleEntries = ADVENT_DAYS.filter((entry) => isDayVisiblyOpened(entry.day, dateInfo));

    if (visibleEntries.length === 0) {
      dom.walletSub.textContent = 'Encara no has obert cap sobre.';
      dom.walletList.innerHTML = `
        <div class="wallet-empty">
          Quan obris la primera porta del calendari, les teves postals, vals i plans apareixeran aquí ben guardats.
        </div>
      `;
    } else {
      const doneCount = visibleEntries.filter((e) => state.redeemedDays.has(e.day)).length;
      dom.walletSub.textContent = `${visibleEntries.length} ${
        visibleEntries.length === 1 ? 'obert' : 'oberts'
      } · ${doneCount} ${doneCount === 1 ? 'segellat' : 'segellats'}`;

      const frag = document.createDocumentFragment();
      visibleEntries.forEach((entry) => {
        const isDone = state.redeemedDays.has(entry.day);
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'wallet-item';
        if (entry.featured || entry.finale) item.classList.add('wallet-item--featured');
        if (isDone) item.classList.add('wallet-item--redeemed');

        item.innerHTML = `
          <span class="wallet-item__day">${padTwo(entry.day)}</span>
          <span class="wallet-item__info">
            <span class="wallet-item__title">${entry.title}</span>
            <span class="wallet-item__desc">${entry.plan || (entry.link ? `🎵 ${entry.link.label}` : '')}</span>
          </span>
          <span class="wallet-item__pill">${isDone ? `${entry.actionDoneLabel} ✓` : entry.category}</span>
        `;
        item.addEventListener('click', () => openDayModal(entry.day));
        frag.appendChild(item);
      });

      dom.walletList.innerHTML = '';
      dom.walletList.appendChild(frag);
    }

    dom.walletBackdrop.classList.add('is-visible');
    dom.walletBackdrop.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    window.requestAnimationFrame(() => dom.walletCloseBtn.focus({ preventScroll: true }));
  }

  function closeWalletModal({ restoreFocus = true } = {}) {
    if (!dom.walletBackdrop.classList.contains('is-visible')) return;
    dom.walletBackdrop.classList.remove('is-visible');
    dom.walletBackdrop.setAttribute('aria-hidden', 'true');

    if (!dom.dayBackdrop.classList.contains('is-visible')) {
      document.body.classList.remove('modal-open');
    }
    if (restoreFocus && state.lastFocusedEl) {
      state.lastFocusedEl.focus({ preventScroll: true });
    }
  }

  /* Preview Mode & Reset Controls */
  function setPreviewMode(enabled) {
    state.previewMode = Boolean(enabled);
    writeJSON(STORAGE_KEYS.preview, state.previewMode);
    refreshAllDoorStates();

    if (state.activeDay !== null && !isDayUnlocked(state.activeDay)) {
      closeDayModal({ restoreFocus: false });
    } else if (state.activeDay !== null) {
      updateModalNav(state.activeDay, getCalendarDateInfo());
    }

    showToast(
      state.previewMode
        ? `Mode vista prèvia actiu: tots els ${TOTAL_DAYS} dies desbloquejats ✨`
        : 'Mode data real activat: els dies s’obren al seu ritme.'
    );
  }

  function handleResetClick() {
    if (!dom.resetBtn.classList.contains('is-confirming')) {
      dom.resetBtn.classList.add('is-confirming');
      dom.resetBtn.textContent = 'Segur? Clica de nou';
      clearTimeout(state.resetConfirmTimer);
      state.resetConfirmTimer = window.setTimeout(() => {
        dom.resetBtn.classList.remove('is-confirming');
        dom.resetBtn.textContent = 'Reiniciar progrés';
      }, 4000);
      return;
    }

    clearTimeout(state.resetConfirmTimer);
    dom.resetBtn.classList.remove('is-confirming');
    dom.resetBtn.textContent = 'Reiniciar progrés';

    state.openedDays.clear();
    state.redeemedDays.clear();
    saveOpened();
    saveRedeemed();
    closeDayModal({ restoreFocus: false });
    closeWalletModal({ restoreFocus: false });
    refreshAllDoorStates();
    showToast('Calendari reiniciat. Totes les portes tornen a estar tancades.');
  }

  /* ========================================================================
     Subtle Ambient Winter Sparkles / Soft Snow Canvas
     ======================================================================== */
  const ambient = (() => {
    const canvas = dom.ambientCanvas;
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let particles = [];
    let rafId = null;

    function createParticle(randomY = true) {
      const isGold = Math.random() < 0.34;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -12,
        r: isGold ? 1.1 + Math.random() * 1.5 : 1.5 + Math.random() * 2.4,
        vy: 0.16 + Math.random() * 0.32,
        vx: (Math.random() - 0.5) * 0.18,
        driftPhase: Math.random() * Math.PI * 2,
        driftSpeed: 0.005 + Math.random() * 0.009,
        alpha: isGold ? 0.22 + Math.random() * 0.26 : 0.32 + Math.random() * 0.35,
        isGold,
      };
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = width < 640 ? 24 : 42;
      if (particles.length === 0) {
        particles = Array.from({ length: targetCount }, () => createParticle(true));
      } else if (particles.length < targetCount) {
        while (particles.length < targetCount) particles.push(createParticle(true));
      } else if (particles.length > targetCount) {
        particles.length = targetCount;
      }
    }

    function step() {
      if (!state.snowEnabled || prefersReducedMotion()) {
        rafId = null;
        return;
      }

      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.driftPhase += p.driftSpeed;
        p.x += p.vx + Math.sin(p.driftPhase) * 0.22;
        p.y += p.vy;

        if (p.y > height + 12) {
          p.y = -10;
          p.x = Math.random() * width;
        }
        if (p.x < -12) p.x = width + 10;
        if (p.x > width + 12) p.x = -10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        if (p.isGold) {
          const twinkle = 0.72 + Math.sin(p.driftPhase * 2.4) * 0.28;
          ctx.fillStyle = `rgba(200, 162, 82, ${(p.alpha * twinkle).toFixed(3)})`;
        } else {
          ctx.fillStyle = `rgba(255, 253, 248, ${p.alpha.toFixed(3)})`;
        }
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(step);
    }

    function start() {
      if (prefersReducedMotion() || !state.snowEnabled) return;
      if (rafId === null) {
        resize();
        rafId = window.requestAnimationFrame(step);
      }
    }

    function stop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      ctx.clearRect(0, 0, width, height);
    }

    window.addEventListener('resize', resize, { passive: true });
    return { start, stop, resize };
  })();

  /* ========================================================================
     Celebratory Warm Holiday Confetti & Gold Starlight Sparkles
     ======================================================================== */
  const confetti = (() => {
    const canvas = dom.confettiCanvas;
    const ctx = canvas.getContext('2d');
    const COLORS = ['#c8a252', '#e2c88a', '#a63829', '#bc5537', '#1d3c2e', '#fcf9f2'];
    let width = 0;
    let height = 0;
    let sparks = [];
    let rafId = null;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawFourPointStar(size) {
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.quadraticCurveTo(0, 0, size, 0);
      ctx.quadraticCurveTo(0, 0, 0, size);
      ctx.quadraticCurveTo(0, 0, -size, 0);
      ctx.quadraticCurveTo(0, 0, 0, -size);
      ctx.closePath();
      ctx.fill();
    }

    function burst(originX, originY, count = 30) {
      if (prefersReducedMotion()) return;
      if (width === 0 || height === 0) resize();

      for (let i = 0; i < count; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.45;
        const speed = 2.6 + Math.random() * 5.8;
        const shapeRoll = Math.random();
        sparks.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.5,
          gravity: 0.11 + Math.random() * 0.06,
          drag: 0.975,
          size: 3.5 + Math.random() * 4.2,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.22,
          life: 1,
          decay: 0.011 + Math.random() * 0.011,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          shape: shapeRoll < 0.42 ? 'star' : shapeRoll < 0.78 ? 'rect' : 'dot',
        });
      }

      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    function tick() {
      ctx.clearRect(0, 0, width, height);

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.vx *= s.drag;
        s.vy = s.vy * s.drag + s.gravity;
        s.x += s.vx;
        s.y += s.vy;
        s.rot += s.vRot;
        s.life -= s.decay;

        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.globalAlpha = Math.max(0, Math.min(1, s.life * 1.25));
        ctx.fillStyle = s.color;

        if (s.shape === 'star') {
          drawFourPointStar(s.size * 1.15);
        } else if (s.shape === 'rect') {
          ctx.fillRect(-s.size * 0.7, -s.size * 0.36, s.size * 1.4, s.size * 0.72);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, s.size * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (sparks.length > 0) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    window.addEventListener('resize', resize, { passive: true });
    resize();
    return { burst };
  })();

  /* Event Bindings */
  function bindEvents() {
    dom.previewToggle.addEventListener('change', (e) => {
      setPreviewMode(e.target.checked);
    });

    dom.previewBannerExit.addEventListener('click', () => {
      setPreviewMode(false);
    });

    dom.snowToggle.addEventListener('change', (e) => {
      state.snowEnabled = e.target.checked;
      writeJSON(STORAGE_KEYS.snow, state.snowEnabled);
      dom.ambientCanvas.classList.toggle('is-hidden', !state.snowEnabled);
      if (state.snowEnabled) {
        ambient.start();
      } else {
        ambient.stop();
      }
    });

    dom.resetBtn.addEventListener('click', handleResetClick);

    // Postcard modal events
    dom.dayCloseBtn.addEventListener('click', () => closeDayModal());
    dom.dayBackdrop.addEventListener('click', (e) => {
      if (e.target === dom.dayBackdrop) closeDayModal();
    });
    dom.modalRedeemBtn.addEventListener('click', handleToggleRedeem);
    dom.modalCopyBtn.addEventListener('click', handleCopyPlan);
    dom.modalClueToggle.addEventListener('click', () => {
      dom.modalClueToggle.hidden = true;
      dom.modalClueToggle.setAttribute('aria-expanded', 'true');
      dom.modalClueBody.hidden = false;
      const rect = dom.modalClueBody.getBoundingClientRect();
      confetti.burst(rect.left + rect.width / 2, rect.top + 10, 14);
    });

    dom.modalPrevBtn.addEventListener('click', () => {
      if (state.activeDay && state.activeDay > 1 && isDayUnlocked(state.activeDay - 1)) {
        openDayModal(state.activeDay - 1);
      }
    });

    dom.modalNextBtn.addEventListener('click', () => {
      if (state.activeDay && state.activeDay < TOTAL_DAYS && isDayUnlocked(state.activeDay + 1)) {
        openDayModal(state.activeDay + 1);
      }
    });

    // Wallet modal events
    dom.openWalletBtn.addEventListener('click', openWalletModal);
    dom.walletCloseBtn.addEventListener('click', () => closeWalletModal());
    dom.walletBackdrop.addEventListener('click', (e) => {
      if (e.target === dom.walletBackdrop) closeWalletModal();
    });

    // Global keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (dom.dayBackdrop.classList.contains('is-visible')) {
          closeDayModal();
        } else if (dom.walletBackdrop.classList.contains('is-visible')) {
          closeWalletModal();
        }
      } else if (state.activeDay !== null) {
        if (e.key === 'ArrowLeft' && state.activeDay > 1 && isDayUnlocked(state.activeDay - 1)) {
          e.preventDefault();
          openDayModal(state.activeDay - 1);
        } else if (
          e.key === 'ArrowRight' &&
          state.activeDay < TOTAL_DAYS &&
          isDayUnlocked(state.activeDay + 1)
        ) {
          e.preventDefault();
          openDayModal(state.activeDay + 1);
        }
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        ambient.stop();
      } else if (state.snowEnabled) {
        ambient.start();
      }
    });
  }

  /* Init */
  renderCalendar();
  bindEvents();
  if (state.snowEnabled) {
    ambient.start();
  }
  window.addEventListener('load', preloadWatercolorArt, { once: true });
})();

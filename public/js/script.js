const nsfwStorageKey = 'hornyho_nsfw_toggle';
const catalogViewKey = 'hornyho_catalog_view';
const catalogViews = new Set(['ribbon', 'grid', 'large', 'rows']);

const readLocalStorage = (key) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const writeLocalStorage = (key, value) => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    return false;
  }
  return true;
};

const readSessionStorage = (key) => {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
};

const writeSessionStorage = (key, value) => {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {}
};

const readCookie = (name) => {
  try {
    const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return document.cookie.match(new RegExp(`(?:^|;\\s*)${escapedName}=([^;]*)`))?.[1] || null;
  } catch {
    return null;
  }
};

const resolveNsfwState = () => {
  const urlState = new URLSearchParams(window.location.search).get('nsfw');
  if (urlState === '1') return true;
  if (urlState === '0') return false;
  const storedState = readLocalStorage(nsfwStorageKey);
  if (storedState === 'true' || storedState === 'false') return storedState === 'true';
  const cookieState = readCookie(nsfwStorageKey);
  if (cookieState === 'true' || cookieState === 'false') return cookieState === 'true';
  return document.documentElement.dataset.nsfw === 'true';
};

const setNsfwState = (enabled, persist = false) => {
  const value = String(Boolean(enabled));
  document.documentElement.dataset.nsfw = value;
  document.body.dataset.nsfw = value;
  document.querySelectorAll('.nav-nsfw-toggle[data-nsfw-param]').forEach((button) => {
    button.setAttribute('aria-pressed', value);
    button.setAttribute('aria-label', enabled ? 'Скрыть контент 18+' : 'Показать контент 18+');
  });
  if (persist) {
    writeLocalStorage(nsfwStorageKey, value);
    try {
      document.cookie = `${nsfwStorageKey}=${value}; Max-Age=31536000; Path=/; SameSite=Lax`;
    } catch {}
  }
};

const restorePrepaintState = () => {
  document.documentElement.dataset.uiHydrating = 'true';
  setNsfwState(resolveNsfwState(), true);
  const view = readLocalStorage(catalogViewKey);
  if (window.location.pathname === '/catalog' && catalogViews.has(view)) {
    document.documentElement.dataset.catalogView = view;
  }
  document.dispatchEvent(new CustomEvent('hornyhouistaterestore'));
  window.requestAnimationFrame(() => {
    delete document.documentElement.dataset.uiHydrating;
    document.querySelectorAll('.nsfw-toggle-initializing').forEach((button) => {
      button.classList.remove('nsfw-toggle-initializing');
    });
  });
};

window.addEventListener('pageshow', (event) => {
  if (event.persisted) restorePrepaintState();
});

window.addEventListener('storage', (event) => {
  if (event.key === nsfwStorageKey && (event.newValue === 'true' || event.newValue === 'false')) {
    setNsfwState(event.newValue === 'true');
    if (window.location.pathname === '/catalog' || window.location.pathname.startsWith('/catalog/')) {
      const url = new URL(window.location.href);
      if (url.searchParams.get('nsfw') !== (event.newValue === 'true' ? '1' : '0')) {
        url.searchParams.set('nsfw', event.newValue === 'true' ? '1' : '0');
        window.location.replace(url.toString());
      }
    }
  }
  if (event.key === catalogViewKey && catalogViews.has(event.newValue) && window.location.pathname === '/catalog') {
    document.documentElement.dataset.catalogView = event.newValue;
    document.querySelector('[data-games-grid]')?.dispatchEvent(new CustomEvent('catalogviewstorage', { detail: { view: event.newValue } }));
  }
});

document.addEventListener('DOMContentLoaded', () => {
  const header = document.querySelector('.pill-navbar-wrap');
  let lastScrollY = window.scrollY;
  let ticking = false;

  const updateHeader = () => {
    if (!header) return;
    const currentScrollY = window.scrollY;
    const navbar = header.querySelector('.pill-navbar');
    const interacting = document.body.classList.contains('nav-open')
      || navbar?.classList.contains('search-open')
      || header.contains(document.activeElement);
    if (interacting || currentScrollY < 80 || currentScrollY < lastScrollY - 6) {
      header.classList.remove('header-hidden');
    } else if (currentScrollY > 120 && currentScrollY > lastScrollY + 8) {
      header.classList.add('header-hidden');
    }
    lastScrollY = Math.max(currentScrollY, 0);
    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(updateHeader);
      ticking = true;
    }
  }, { passive: true });

  const navBurger = document.getElementById('navBurger');
  const navLinks = document.getElementById('navLinks');
  const pageShell = document.querySelector('.page-shell');
  let lockedScrollY = 0;
  const inertSiblings = pageShell
    ? Array.from(pageShell.children).filter((child) => child !== header)
    : [];
  const setSiblingsInert = (inert) => inertSiblings.forEach((element) => { element.inert = inert; });
  const closeMobileNav = () => {
    const wasOpen = document.body.classList.contains('nav-open');
    document.body.classList.remove('nav-open');
    if (navBurger) {
      navBurger.setAttribute('aria-expanded', 'false');
      navBurger.setAttribute('aria-label', 'Открыть меню');
    }
    setSiblingsInert(false);
    if (wasOpen) {
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      window.scrollTo(0, lockedScrollY);
      navBurger?.focus();
    }
  };
  if (navBurger) {
    navBurger.addEventListener('click', () => {
      const open = !document.body.classList.contains('nav-open');
      if (open) {
        const searchOpen = pillNavbar?.classList.contains('search-open');
        if (searchOpen) navSearchClose?.click();
        lockedScrollY = window.scrollY;
        document.body.style.position = 'fixed';
        document.body.style.top = `-${lockedScrollY}px`;
        document.body.style.width = '100%';
        setSiblingsInert(true);
      }
      document.body.classList.toggle('nav-open', open);
      navBurger.setAttribute('aria-expanded', String(open));
      navBurger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      if (open) navLinks?.querySelector('a[href]')?.focus();
    });
    if (navLinks) {
      navLinks.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', closeMobileNav);
      });
    }
    document.addEventListener('keydown', (event) => {
      if (!document.body.classList.contains('nav-open')) return;
      if (event.key === 'Escape') {
        closeMobileNav();
        return;
      }
      if (event.key !== 'Tab' || !navLinks) return;
      const links = Array.from(navLinks.querySelectorAll('a[href]:not([aria-disabled="true"])'));
      const first = links[0];
      const last = links[links.length - 1];
      if (!navLinks.contains(document.activeElement) && document.activeElement !== navBurger) {
        event.preventDefault();
        (first || navBurger).focus();
        return;
      }
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        navBurger.focus();
      } else if (event.shiftKey && document.activeElement === navBurger) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        navBurger.focus();
      } else if (!event.shiftKey && document.activeElement === navBurger) {
        event.preventDefault();
        first?.focus();
      }
    });
    navLinks?.addEventListener('click', (event) => {
      if (event.target === navLinks) closeMobileNav();
    });
    const desktopNavQuery = window.matchMedia('(min-width:1121px)');
    if (desktopNavQuery.addEventListener) {
      desktopNavQuery.addEventListener('change', (event) => {
        if (event.matches) closeMobileNav();
      });
    } else {
      desktopNavQuery.addListener((event) => {
        if (event.matches) closeMobileNav();
      });
    }
  }

  const navSearchToggle = document.getElementById('navSearchToggle');
  const navSearchClose = document.getElementById('navSearchClose');
  const navSearchForm = document.getElementById('navSearchForm');
  const navSearchInput = document.getElementById('gameSearch');
  const pillNavbar = document.querySelector('.pill-navbar');
  if (navSearchToggle && navSearchForm && pillNavbar) {
    const closeSearch = () => {
      pillNavbar.classList.remove('search-open');
      navSearchToggle.setAttribute('aria-expanded', 'false');
    };
    navSearchToggle.addEventListener('click', () => {
      closeMobileNav();
      pillNavbar.classList.add('search-open');
      navSearchToggle.setAttribute('aria-expanded', 'true');
      if (navSearchInput) navSearchInput.focus();
    });
    navSearchForm.addEventListener('submit', () => {
      let nsfwInput = navSearchForm.querySelector('input[name="nsfw"]');
      if (!nsfwInput) {
        nsfwInput = document.createElement('input');
        nsfwInput.type = 'hidden';
        nsfwInput.name = 'nsfw';
        navSearchForm.appendChild(nsfwInput);
      }
      nsfwInput.value = resolveNsfwState() ? '1' : '0';
    });
    if (navSearchClose) {
      navSearchClose.addEventListener('click', () => {
        closeSearch();
        navSearchToggle.focus();
      });
    }
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && pillNavbar.classList.contains('search-open')) {
        closeSearch();
        navSearchToggle.focus();
      }
    });
  }

  const nav = document.querySelector('.pill-navbar');
  const navIndicator = document.getElementById('navActiveIndicator');
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    closeMobileNav();
    pillNavbar?.classList.remove('search-open');
    navSearchToggle?.setAttribute('aria-expanded', 'false');
    header?.classList.remove('header-hidden');
  });
  document.querySelectorAll('a[href^="/catalog"]').forEach((link) => {
    link.addEventListener('click', () => {
      const destination = new URL(link.href, window.location.href);
      destination.searchParams.set('nsfw', resolveNsfwState() ? '1' : '0');
      link.href = destination.toString();
    });
  });
  if (nav && navIndicator) {
    const indicatorStorageKey = 'hornyho_nav_indicator';
    const navTargets = Array.from(nav.querySelectorAll('.nav-brand, .nav-links a, .nav-actions a'));
    const activeNavTarget = nav.querySelector('.nav-brand.active, .nav-links a.active, .nav-actions a.active');
    const measureNavTarget = (target) => {
      const targetRect = target.getBoundingClientRect();
      const navRect = nav.getBoundingClientRect();
      return {
        left: targetRect.left - navRect.left - nav.clientLeft,
        top: targetRect.top - navRect.top - nav.clientTop,
        width: targetRect.width,
        height: targetRect.height
      };
    };
    const placeIndicator = (position) => {
      if (!position) return;
      navIndicator.style.left = `${position.left}px`;
      navIndicator.style.top = `${position.top}px`;
      navIndicator.style.width = `${position.width}px`;
      navIndicator.style.height = `${position.height}px`;
    };
    const placeIndicatorImmediately = (position) => {
      navIndicator.style.transition = 'none';
      placeIndicator(position);
      void navIndicator.offsetWidth;
      navIndicator.style.removeProperty('transition');
    };
    const savedTargetPath = readSessionStorage(indicatorStorageKey);
    const savedTarget = savedTargetPath
      ? navTargets.find((target) => new URL(target.href, window.location.href).pathname === savedTargetPath)
      : null;
    navIndicator.style.transition = 'none';
    if (savedTarget) {
      placeIndicator(measureNavTarget(savedTarget));
      navIndicator.classList.add('is-ready');
      void navIndicator.offsetWidth;
      navIndicator.style.removeProperty('transition');
      if (activeNavTarget && savedTarget !== activeNavTarget) placeIndicator(measureNavTarget(activeNavTarget));
      try {
        window.sessionStorage.removeItem(indicatorStorageKey);
      } catch {}
    } else if (activeNavTarget) {
      placeIndicator(measureNavTarget(activeNavTarget));
      void navIndicator.offsetWidth;
      navIndicator.style.removeProperty('transition');
      navIndicator.classList.add('is-ready');
    } else {
      navIndicator.style.removeProperty('transition');
    }

    navTargets.forEach((target) => {
      target.addEventListener('click', () => {
        if (target.target === '_blank') return;
        const destination = new URL(target.href, window.location.href);
        if (destination.origin === window.location.origin) {
          writeSessionStorage(indicatorStorageKey, destination.pathname);
        }
      });
    });
    const repositionIndicator = () => {
      if (activeNavTarget) {
        placeIndicatorImmediately(measureNavTarget(activeNavTarget));
      }
    };
    window.addEventListener('resize', repositionIndicator);
    if ('ResizeObserver' in window) {
      const navResizeObserver = new ResizeObserver(repositionIndicator);
      navResizeObserver.observe(nav);
      if (activeNavTarget) navResizeObserver.observe(activeNavTarget);
    }
    if (document.fonts?.ready) document.fonts.ready.then(repositionIndicator);
  }

  const builderSteps = [
    { title: 'Выбери игру', kicker: '1 / 5', text: 'Найди нужную игру в каталоге и открой её список доступных модов.', bar: 'ШАГ 1 · ВЫБОР ИГРЫ', preview: 'GAME DIRECTORY' },
    { title: 'Сверь версию', kicker: '2 / 5', text: 'Проверь версию игры и совместимость каждого выбранного релиза перед установкой.', bar: 'ШАГ 2 · ВЕРСИЯ ИГРЫ', preview: 'VERSION CHECK' },
    { title: 'Подбери моды', kicker: '3 / 5', text: 'Добавляй подходящие моды в сборку. Используй категории и SFW / NSFW фильтр.', bar: 'ШАГ 3 · ВЫБОР МОДОВ', preview: 'MOD CHECKLIST' },
    { title: 'Изучи установку', kicker: '4 / 5', text: 'Открой страницу каждого мода и сверь зависимости, порядок загрузки и инструкцию.', bar: 'ШАГ 4 · ИНСТРУКЦИИ', preview: 'INSTALL NOTES' },
    { title: 'Сохрани модпак', kicker: '5 / 5', text: 'Укажи версию и способ установки, затем войди в аккаунт, чтобы сохранить сборку.', bar: 'ШАГ 5 · ГОТОВАЯ СБОРКА', preview: 'BUILD EXPORT' }
  ];

  const builderTabs = Array.from(document.querySelectorAll('.builder-tab'));
  const updateBuilderStep = (tab) => {
    builderTabs.forEach((item) => {
      const active = item === tab;
      item.classList.toggle('active', active);
      item.setAttribute('aria-selected', String(active));
    });
    const step = builderSteps[Number(tab.dataset.step || 1) - 1];
    const title = document.getElementById('builderTitle');
    const kicker = document.getElementById('builderKicker');
    const name = document.getElementById('builderName');
    const text = document.getElementById('builderText');
    const previewLabel = document.getElementById('builderPreviewLabel');
    const previewPanel = document.getElementById('builder-preview-panel');
    const screen = document.getElementById('builderScreen');
    if (!step || !title || !kicker || !name || !text || !previewLabel || !previewPanel || !screen) return;
    title.textContent = step.bar;
    kicker.textContent = step.kicker;
    name.textContent = step.title;
    text.textContent = step.text;
    previewLabel.textContent = step.preview;
    previewPanel.setAttribute('aria-labelledby', tab.id);
  };

  builderTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => updateBuilderStep(tab));
    tab.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const nextIndex = event.key === 'Home' ? 0
        : event.key === 'End' ? builderTabs.length - 1
          : (index + (event.key === 'ArrowRight' ? 1 : -1) + builderTabs.length) % builderTabs.length;
      builderTabs[nextIndex]?.focus();
      if (builderTabs[nextIndex]) updateBuilderStep(builderTabs[nextIndex]);
    });
  });

  const filterButtons = document.querySelectorAll('#modFilterTabs .filter-tab');
  const modCards = document.querySelectorAll('#modsShowcaseGrid .mod-card');
  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      filterButtons.forEach((item) => item.classList.remove('active'));
      button.classList.add('active');
      const filter = button.dataset.filter || 'all';
      modCards.forEach((card) => {
        const category = card.dataset.category || '';
        card.classList.toggle('is-hidden', filter !== 'all' && category !== filter);
      });
    });
  });

  const heroStage = document.getElementById('heroStage');
  if (heroStage && window.matchMedia('(pointer:fine)').matches) {
    heroStage.addEventListener('mousemove', (event) => {
      const rect = heroStage.getBoundingClientRect();
      const px = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      const py = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      heroStage.style.setProperty('--px', px.toFixed(2));
      heroStage.style.setProperty('--py', py.toFixed(2));
    });
  }

  const gameSearch = document.getElementById('gameSearch');
  const gameSort = document.getElementById('gameSort');
  if (gameSort) {
    gameSort.addEventListener('change', () => {
      const form = gameSort.form;
      const searchQuery = gameSort.form?.querySelector('input[name="q"]');
      if (searchQuery && gameSearch) searchQuery.value = gameSearch.value;
      if (!form) return;
      let nsfwInput = form.querySelector('input[name="nsfw"]');
      if (!nsfwInput) {
        nsfwInput = document.createElement('input');
        nsfwInput.type = 'hidden';
        nsfwInput.name = 'nsfw';
        form.appendChild(nsfwInput);
      }
      nsfwInput.value = resolveNsfwState() ? '1' : '0';
      if (typeof form.requestSubmit === 'function') form.requestSubmit();
      else form.submit();
    });
  }
  const gameCards = Array.from(document.querySelectorAll('[data-game-card]'));
  const emptyGames = document.querySelector('[data-empty-games]');
  if (gameSearch && gameCards.length) {
    const filterGames = () => {
      const search = gameSearch.value.trim().toLocaleLowerCase('ru');
      let visibleCount = 0;
      gameCards.forEach((card) => {
        const content = (card.dataset.search || '').toLocaleLowerCase('ru');
        const visible = !search || content.includes(search);
        card.hidden = !visible;
        if (visible) visibleCount += 1;
      });
      if (emptyGames) emptyGames.hidden = visibleCount !== 0;
    };
    gameSearch.addEventListener('input', filterGames);
    filterGames();
  } else if (emptyGames && !gameCards.length) {
    emptyGames.hidden = false;
  }

  setNsfwState(resolveNsfwState());
  const nsfwButtons = Array.from(document.querySelectorAll('.nav-nsfw-toggle[data-nsfw-param]'));
  if (nsfwButtons.length) {
    const buildNsfwUrl = (enabled) => {
      const url = new URL(window.location.href);
      url.searchParams.set('nsfw', enabled ? '1' : '0');
      return url.toString();
    };
    nsfwButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const newEnabled = btn.getAttribute('aria-pressed') !== 'true';
        setNsfwState(newEnabled, true);
        const path = window.location.pathname;
        if (path === '/catalog' || path.startsWith('/catalog/')) {
          window.location.href = buildNsfwUrl(newEnabled);
        }
      });
    });
  }
  window.requestAnimationFrame(() => {
    delete document.documentElement.dataset.uiHydrating;
    nsfwButtons.forEach((button) => button.classList.remove('nsfw-toggle-initializing'));
  });

  const gamesGrid = document.querySelector('[data-games-grid]');
  const ribbonViewport = document.querySelector('[data-ribbon-viewport]');
  const catalogViewButtons = Array.from(document.querySelectorAll('[data-catalog-view-button]'));
  let scheduleRibbonElevation = () => {};
  if (gamesGrid && catalogViewButtons.length) {
    const setCatalogView = (view, persist = true) => {
      if (!catalogViews.has(view)) return;
      const isRibbonView = view === 'ribbon';
      const wasRibbonView = document.body.classList.contains('catalog-ribbon-mode');
      if (isRibbonView && !wasRibbonView && window.scrollY > 0) window.scrollTo(0, 0);
      document.documentElement.classList.toggle('catalog-ribbon-mode', isRibbonView);
      document.body.classList.toggle('catalog-ribbon-mode', isRibbonView);
      document.documentElement.dataset.catalogView = view;
      gamesGrid.dataset.view = view;
      if (ribbonViewport) ribbonViewport.dataset.view = view;
      catalogViewButtons.forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.catalogViewButton === view));
      });
      gamesGrid.querySelectorAll('.game-poster').forEach((poster) => {
        const targetSrc = (view === 'ribbon' ? poster.dataset.verticalSrc : poster.dataset.tileSrc)
          || poster.dataset.coverSrc
          || (view === 'ribbon' ? poster.dataset.tileSrc : poster.dataset.verticalSrc);
        const img = poster.querySelector('.game-poster-image');
        if (targetSrc && img) {
          if (img.getAttribute('src') !== targetSrc) img.setAttribute('src', targetSrc);
          img.hidden = false;
          poster.classList.add('game-poster--covered');
          poster.classList.remove('game-poster--text-fallback');
        } else if (!targetSrc) {
          if (img) img.hidden = true;
          poster.classList.remove('game-poster--covered');
          poster.classList.add('game-poster--text-fallback');
        }
      });
      if (persist) writeLocalStorage(catalogViewKey, view);
      scheduleRibbonElevation();
    };
    const storedView = document.documentElement.dataset.catalogView;
    setCatalogView(catalogViews.has(storedView) ? storedView : 'ribbon', false);
    catalogViewButtons.forEach((button) => {
      button.addEventListener('click', () => setCatalogView(button.dataset.catalogViewButton));
    });
    document.addEventListener('hornyhouistaterestore', () => {
      const restoredView = document.documentElement.dataset.catalogView;
      setCatalogView(catalogViews.has(restoredView) ? restoredView : 'ribbon');
    });
    gamesGrid.addEventListener('catalogviewstorage', (event) => {
      setCatalogView(event.detail?.view, false);
    });
  }

  if (gamesGrid && ribbonViewport) {
    const ribbonCards = Array.from(gamesGrid.querySelectorAll('[data-game-card]'));
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let ribbonFrame = 0;
    let snapTimer = 0;
    let snapFinishTimer = 0;
    let isSnapping = false;
    let isDragging = false;
    let pointerStartX = 0;
    let pointerStartY = 0;
    let scrollStart = 0;
    let dragged = false;
    const updateRibbonElevation = () => {
      if (gamesGrid.dataset.view !== 'ribbon') {
        ribbonCards.forEach((card) => {
          card.style.removeProperty('transform');
          card.style.removeProperty('z-index');
        });
        return;
      }

      const viewportRect = gamesGrid.getBoundingClientRect();
      const center = viewportRect.left + gamesGrid.clientWidth / 2;
      ribbonCards.forEach((card) => {
        if (card.hidden) {
          card.style.removeProperty('transform');
          card.style.removeProperty('z-index');
          return;
        }
        const cardRect = card.getBoundingClientRect();
        const distance = Math.abs(cardRect.left + cardRect.width / 2 - center);
        const reach = card.offsetWidth * 2.2;
        const progress = Math.min(distance / reach, 1);
        const elevation = (1 + Math.cos(Math.PI * progress)) / 2;
        const offset = -22 * elevation;
        const scale = 1 + 0.06 * elevation;
        const transform = `translate3d(0, ${offset.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
        const zIndex = String(10 + Math.round(elevation * 10));
        if (card.style.transform !== transform) card.style.transform = transform;
        if (card.style.zIndex !== zIndex) card.style.zIndex = zIndex;
      });
    };
    scheduleRibbonElevation = () => {
      if (ribbonFrame) return;
      ribbonFrame = window.requestAnimationFrame(() => {
        ribbonFrame = 0;
        updateRibbonElevation();
      });
    };
    const snapToNearestCard = () => {
      if (gamesGrid.dataset.view !== 'ribbon') return;
      const visibleCards = ribbonCards.filter((card) => !card.hidden);
      if (!visibleCards.length) return;
      const viewportCenter = gamesGrid.getBoundingClientRect().left + gamesGrid.clientWidth / 2;
      const nearest = visibleCards.reduce((best, card) => {
        const rect = card.getBoundingClientRect();
        const distance = Math.abs(rect.left + rect.width / 2 - viewportCenter);
        return distance < best.distance ? { card, distance } : best;
      }, { card: visibleCards[0], distance: Infinity }).card;
      const rect = nearest.getBoundingClientRect();
      const desired = gamesGrid.scrollLeft + rect.left + rect.width / 2 - viewportCenter;
      const left = Math.max(0, Math.min(desired, gamesGrid.scrollWidth - gamesGrid.clientWidth));
      if (Math.abs(left - gamesGrid.scrollLeft) < 2) {
        isSnapping = false;
        return;
      }
      isSnapping = true;
      gamesGrid.scrollTo({ left, behavior: reducedMotion ? 'auto' : 'smooth' });
      if (!('onscrollend' in gamesGrid)) {
        window.clearTimeout(snapFinishTimer);
        snapFinishTimer = window.setTimeout(() => { isSnapping = false; }, 550);
      }
    };
    const scheduleSnap = () => {
      if (gamesGrid.dataset.view !== 'ribbon' || isDragging || isSnapping) return;
      window.clearTimeout(snapTimer);
      if ('onscrollend' in gamesGrid) return;
      snapTimer = window.setTimeout(snapToNearestCard, 240);
    };
    gamesGrid.addEventListener('scroll', () => {
      scheduleRibbonElevation();
      if (!isSnapping) scheduleSnap();
    }, { passive: true });
    gamesGrid.addEventListener('scrollend', () => {
      isSnapping = false;
      snapToNearestCard();
    });
    window.addEventListener('resize', () => {
      scheduleRibbonElevation();
      scheduleSnap();
    }, { passive: true });
    scheduleRibbonElevation();
    gamesGrid.addEventListener('dragstart', (event) => event.preventDefault());
    ribbonViewport.addEventListener('wheel', (event) => {
      if (gamesGrid.dataset.view !== 'ribbon' || Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;
      if (gamesGrid.scrollWidth <= gamesGrid.clientWidth) return;
      event.preventDefault();
      isSnapping = false;
      window.clearTimeout(snapFinishTimer);
      gamesGrid.scrollBy({ left: event.deltaY * 1.3, behavior: reducedMotion ? 'auto' : 'smooth' });
      scheduleSnap();
    }, { passive: false });

    ribbonViewport.querySelectorAll('[data-ribbon-direction]').forEach((button) => {
      button.addEventListener('click', () => {
        const direction = Number(button.dataset.ribbonDirection) || 1;
        isSnapping = false;
        window.clearTimeout(snapFinishTimer);
        gamesGrid.scrollBy({ left: direction * gamesGrid.clientWidth * 0.72, behavior: reducedMotion ? 'auto' : 'smooth' });
        scheduleSnap();
      });
    });

    gamesGrid.addEventListener('pointerdown', (event) => {
      if (gamesGrid.dataset.view !== 'ribbon'
        || !['mouse', 'touch'].includes(event.pointerType)
        || (event.pointerType === 'mouse' && event.button !== 0)) return;
      if (event.target instanceof Element && event.target.closest('button')) return;
      pointerStartX = event.clientX;
      pointerStartY = event.clientY;
      scrollStart = gamesGrid.scrollLeft;
      isSnapping = false;
      window.clearTimeout(snapFinishTimer);
      isDragging = true;
      dragged = false;
    });
    gamesGrid.addEventListener('pointermove', (event) => {
      if (!isDragging) return;
      const deltaX = event.clientX - pointerStartX;
      const deltaY = event.clientY - pointerStartY;
      if (event.pointerType === 'touch' && Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > 8) {
        isDragging = false;
        return;
      }
      if (Math.abs(deltaX) > Math.max(4, Math.abs(deltaY) * 1.15)) {
        if (!dragged) gamesGrid.setPointerCapture(event.pointerId);
        dragged = true;
        gamesGrid.classList.add('is-dragging');
        event.preventDefault();
        gamesGrid.scrollLeft = scrollStart - deltaX;
      }
    });
    const endRibbonDrag = (event) => {
      if (!isDragging) return;
      isDragging = false;
      gamesGrid.classList.remove('is-dragging');
      if (gamesGrid.hasPointerCapture(event.pointerId)) gamesGrid.releasePointerCapture(event.pointerId);
      if (dragged) {
        scheduleSnap();
        window.setTimeout(() => { dragged = false; }, 500);
      }
    };
    gamesGrid.addEventListener('pointerup', endRibbonDrag);
    gamesGrid.addEventListener('pointercancel', endRibbonDrag);
    gamesGrid.addEventListener('click', (event) => {
      if (!dragged) return;
      event.preventDefault();
      event.stopPropagation();
      dragged = false;
    }, true);
  }

  const gameMenuTriggers = Array.from(document.querySelectorAll('.game-menu-trigger'));
  const closeGameMenus = () => {
    gameMenuTriggers.forEach((trigger) => {
      const menu = document.getElementById(trigger.getAttribute('aria-controls'));
      trigger.setAttribute('aria-expanded', 'false');
      if (menu) {
        if (typeof menu.hidePopover === 'function' && menu.matches(':popover-open')) menu.hidePopover();
        menu.hidden = true;
      }
      trigger.closest('.game-directory-card')?.classList.remove('is-menu-open');
    });
  };
  const positionGameMenu = (trigger, menu) => {
    if (!menu.matches(':popover-open')) return;
    const triggerRect = trigger.getBoundingClientRect();
    const menuWidth = menu.offsetWidth;
    const menuHeight = menu.offsetHeight;
    const left = Math.max(12, Math.min(triggerRect.right - menuWidth, window.innerWidth - menuWidth - 12));
    const top = triggerRect.bottom + menuHeight + 8 <= window.innerHeight
      ? triggerRect.bottom + 8
      : Math.max(12, triggerRect.top - menuHeight - 8);
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
  };
  gameMenuTriggers.forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const menu = document.getElementById(trigger.getAttribute('aria-controls'));
      if (!menu) return;
      const shouldOpen = trigger.getAttribute('aria-expanded') !== 'true';
      closeGameMenus();
      if (shouldOpen) {
        menu.hidden = false;
        if (typeof menu.showPopover === 'function') {
          menu.showPopover();
          positionGameMenu(trigger, menu);
        }
        trigger.setAttribute('aria-expanded', 'true');
        trigger.closest('.game-directory-card')?.classList.add('is-menu-open');
      }
    });
  });
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element) || !event.target.closest('.game-directory-card')) closeGameMenus();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeGameMenus();
  });
  if (gamesGrid) {
    gamesGrid.addEventListener('scroll', () => {
      const openTrigger = gameMenuTriggers.find((trigger) => trigger.getAttribute('aria-expanded') === 'true');
      if (!openTrigger) return;
      const menu = document.getElementById(openTrigger.getAttribute('aria-controls'));
      if (menu) positionGameMenu(openTrigger, menu);
    }, { passive: true });
  }

  document.querySelectorAll('[data-placeholder="true"]').forEach((link) => {
    link.addEventListener('click', (event) => event.preventDefault());
  });

  document.querySelectorAll('.otp-input').forEach((input) => {
    input.addEventListener('paste', (event) => {
      const pasted = event.clipboardData?.getData('text') || '';
      const code = pasted.replace(/\D/g, '').slice(0, Number(input.maxLength) || 6);
      if (!code) return;
      event.preventDefault();
      input.value = code;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });

  let validationDescriptionCounter = 0;
  document.querySelectorAll('form').forEach((form) => {
    form.addEventListener('invalid', (event) => {
      if (!(event.target instanceof HTMLElement)) return;
      const field = event.target;
      field.setAttribute('aria-invalid', 'true');
      let descriptionId = field.dataset.validationDescription;
      if (!descriptionId) {
        descriptionId = `field-validation-${validationDescriptionCounter++}`;
        const description = document.createElement('span');
        description.id = descriptionId;
        description.className = 'sr-only';
        description.textContent = 'Проверь значение этого поля.';
        form.appendChild(description);
        field.dataset.validationDescription = descriptionId;
      }
      const descriptions = (field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
      if (!descriptions.includes(descriptionId)) {
        field.setAttribute('aria-describedby', [...descriptions, descriptionId].join(' '));
      }
    }, true);
    form.querySelectorAll('input,select,textarea').forEach((field) => {
      const clearValidationState = () => {
        if (!field.checkValidity()) return;
        field.setAttribute('aria-invalid', 'false');
        const descriptionId = field.dataset.validationDescription;
        if (!descriptionId) return;
        const descriptions = (field.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== descriptionId);
        if (descriptions.length) field.setAttribute('aria-describedby', descriptions.join(' '));
        else field.removeAttribute('aria-describedby');
        document.getElementById(descriptionId)?.remove();
        delete field.dataset.validationDescription;
      };
      field.addEventListener('input', clearValidationState);
      field.addEventListener('change', clearValidationState);
    });
    if (form.method.toUpperCase() !== 'POST') return;
    form.addEventListener('submit', (event) => {
      if (event.defaultPrevented) return;
      if (form.dataset.submitting === 'true') {
        event.preventDefault();
        return;
      }
      form.dataset.submitting = 'true';
      form.setAttribute('aria-busy', 'true');
      window.setTimeout(() => {
        if (event.defaultPrevented) {
          delete form.dataset.submitting;
          form.removeAttribute('aria-busy');
          return;
        }
        form.querySelectorAll('button[type="submit"],input[type="submit"]').forEach((button) => {
          button.disabled = true;
        });
      }, 0);
    });
  });

  const backToTop = document.getElementById('backToTop');
  if (backToTop) {
    const updateBackToTop = () => backToTop.classList.toggle('is-visible', window.scrollY > 320);
    backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    window.addEventListener('scroll', updateBackToTop, { passive: true });
    updateBackToTop();
  }

  // Левая боковая панель навигации и Scroll Spy (только на главной)
  const sideScrollNav = document.getElementById('sideScrollNav');
  if (sideScrollNav) {
    const scrollProgress = document.getElementById('sideScrollProgress');
    const sideItems = Array.from(sideScrollNav.querySelectorAll('[data-scroll-target]'));
    const sections = sideItems
      .map((item) => document.getElementById(item.dataset.scrollTarget))
      .filter(Boolean);

    const setActiveSection = (id) => {
      sideItems.forEach((item) => {
        item.classList.toggle('is-active', item.dataset.scrollTarget === id);
      });
    };

    const updateScrollProgress = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)) : 0;
      if (scrollProgress) scrollProgress.style.height = `${pct.toFixed(1)}%`;
    };

    if ('IntersectionObserver' in window && sections.length) {
      const observer = new IntersectionObserver((entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length) {
          setActiveSection(visible[0].target.id);
        }
      }, {
        rootMargin: '-25% 0px -45% 0px',
        threshold: [0.1, 0.35, 0.6]
      });
      sections.forEach((section) => observer.observe(section));
    }

    // Плавная прокрутка при клике по точкам/названиям и якорным ссылкам в шапке
    const smoothScrollToId = (id, event) => {
      const target = document.getElementById(id);
      if (!target) return;
      if (event) event.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveSection(id);
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', id === 'hero' ? '/' : `#${id}`);
      }
      document.body.classList.remove('nav-open');
    };

    sideItems.forEach((item) => {
      item.addEventListener('click', (event) => smoothScrollToId(item.dataset.scrollTarget, event));
    });

    document.querySelectorAll('.nav-links a[data-nav-anchor]').forEach((link) => {
      link.addEventListener('click', (event) => {
        const anchor = link.dataset.navAnchor;
        if (document.getElementById(anchor)) {
          smoothScrollToId(anchor, event);
        }
      });
    });

    window.addEventListener('scroll', updateScrollProgress, { passive: true });
    updateScrollProgress();
  }
});

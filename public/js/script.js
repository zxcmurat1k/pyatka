document.addEventListener('DOMContentLoaded', () => {
  const favoriteAction = new URLSearchParams(window.location.search).get('favorite');
  if (favoriteAction === 'added' || favoriteAction === 'removed') {
    const toast = document.createElement('div');
    toast.className = 'favorite-toast';
    toast.setAttribute('role', 'status');
    toast.textContent = favoriteAction === 'added' ? 'Мод добавлен в избранное' : 'Мод удалён из избранного';
    document.body.appendChild(toast);
    const url = new URL(window.location.href);
    url.searchParams.delete('favorite');
    window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    window.setTimeout(() => {
      toast.classList.add('is-leaving');
      window.setTimeout(() => toast.remove(), 220);
    }, 2400);
  }

  const header = document.querySelector('.pill-navbar-wrap');
  let lastScrollY = window.scrollY;
  let ticking = false;

  const updateHeader = () => {
    if (!header) return;
    const currentScrollY = window.scrollY;
    if (currentScrollY > 80 && currentScrollY > lastScrollY + 2) {
      header.classList.add('header-hidden');
    } else if (currentScrollY < lastScrollY - 2) {
      header.classList.remove('header-hidden');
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
  const closeMobileNav = () => {
    document.body.classList.remove('nav-open');
    if (navBurger) {
      navBurger.setAttribute('aria-expanded', 'false');
      navBurger.setAttribute('aria-label', 'Открыть меню');
    }
  };
  if (navBurger) {
    navBurger.addEventListener('click', () => {
      const open = document.body.classList.toggle('nav-open');
      navBurger.setAttribute('aria-expanded', String(open));
      navBurger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    });
    if (navLinks) {
      navLinks.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', closeMobileNav);
      });
    }
    document.addEventListener('click', (event) => {
      if (document.body.classList.contains('nav-open')
        && event.target instanceof Element
        && !event.target.closest('.pill-navbar')) {
        closeMobileNav();
      }
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeMobileNav();
    });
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
    if (navSearchClose) {
      navSearchClose.addEventListener('click', closeSearch);
    }
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && pillNavbar.classList.contains('search-open')) {
        closeSearch();
      }
    });
  }

  const nsfwStorageKey = 'hornyho_nsfw_toggle';
  const nav = document.querySelector('.pill-navbar');
  const navIndicator = document.getElementById('navActiveIndicator');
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
    const savedPositionText = sessionStorage.getItem(indicatorStorageKey);
    let savedPosition = null;
    if (savedPositionText) {
      try {
        const parsedPosition = JSON.parse(savedPositionText);
        if (Number.isFinite(parsedPosition.left) && Number.isFinite(parsedPosition.width)) {
          savedPosition = { left: parsedPosition.left, width: parsedPosition.width };
        }
      } catch {
        sessionStorage.removeItem(indicatorStorageKey);
      }
    }

    navIndicator.style.transition = 'none';
    if (savedPosition) {
      const activePosition = activeNavTarget ? measureNavTarget(activeNavTarget) : {};
      placeIndicator({ ...activePosition, ...savedPosition });
      navIndicator.classList.add('is-ready');
      void navIndicator.offsetWidth;
      navIndicator.style.removeProperty('transition');
      if (activeNavTarget) placeIndicator(measureNavTarget(activeNavTarget));
      sessionStorage.removeItem(indicatorStorageKey);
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
          if (destination.pathname === '/catalog') {
            const nsfwEnabled = document.body.dataset.nsfwAgeVerified === 'true'
              && window.localStorage.getItem(nsfwStorageKey) === 'true';
            if (nsfwEnabled) destination.searchParams.set('nsfw', '1');
            else destination.searchParams.delete('nsfw');
            target.href = destination.toString();
          }
          const currentTarget = activeNavTarget || target;
          if (currentTarget) {
            const position = measureNavTarget(currentTarget);
            sessionStorage.setItem(indicatorStorageKey, JSON.stringify({ left: position.left, width: position.width }));
          }
        }
      });
    });
    window.addEventListener('resize', () => {
      if (activeNavTarget) placeIndicatorImmediately(measureNavTarget(activeNavTarget));
    });
    document.fonts.ready.then(() => {
      if (activeNavTarget) {
        const position = measureNavTarget(activeNavTarget);
        if (savedPosition) placeIndicator(position);
        else placeIndicatorImmediately(position);
      }
    });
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
    const screenImage = document.getElementById('builderScreenImage');
    const screen = document.getElementById('builderScreen');
    if (!step || !title || !kicker || !name || !text || !previewLabel || !previewPanel || !screenImage || !screen) return;
    title.textContent = step.bar;
    kicker.textContent = step.kicker;
    name.textContent = step.title;
    text.textContent = step.text;
    previewLabel.textContent = step.preview;
    const imageSrc = tab.dataset.image;
    if (imageSrc && screenImage.getAttribute('src') !== imageSrc) {
      screen.classList.remove('has-image');
      screenImage.hidden = false;
      screenImage.src = imageSrc;
      screenImage.alt = `Предпросмотр шага: ${step.title.toLowerCase()}`;
    } else if (!imageSrc) {
      screenImage.removeAttribute('src');
      screenImage.hidden = true;
      screen.classList.remove('has-image');
    }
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
      const searchQuery = gameSort.form?.querySelector('input[name="q"]');
      if (searchQuery && gameSearch) searchQuery.value = gameSearch.value;
      gameSort.form?.requestSubmit();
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

  const nsfwTriggers = [
    document.getElementById('navNsfwToggle'),
    document.getElementById('mobileNsfwToggle')
  ].filter(Boolean);
  const nsfwMenu = document.getElementById('nsfwModeMenu');
  const nsfwOptions = Array.from(document.querySelectorAll('[data-nsfw-option]'));
  const ageDialog = document.getElementById('nsfwAgeDialog');
  const ageForm = document.getElementById('nsfwAgeForm');
  const birthDateInput = document.getElementById('nsfwBirthDate');
  const ageRedirectInput = document.getElementById('nsfwAgeRedirect');
  const ageError = document.getElementById('nsfwAgeError');
  if (nsfwTriggers.length && nsfwMenu && ageDialog && ageForm && birthDateInput && ageRedirectInput && ageError) {
    let activeNsfwTrigger = null;
    const ageVerified = document.body.dataset.nsfwAgeVerified === 'true';
    const isCatalogPage = window.location.pathname === '/catalog' || window.location.pathname.startsWith('/catalog/');
    const getNsfwFromUrl = () => {
      const value = new URLSearchParams(window.location.search).get('nsfw');
      return value === '1' ? true : value === '0' ? false : null;
    };
    const buildNsfwUrl = (enabled) => {
      const url = new URL(window.location.href);
      url.searchParams.delete('age');
      url.searchParams.set('nsfw', enabled ? '1' : '0');
      const currentView = document.querySelector('[data-games-grid]')?.dataset.view;
      if (currentView) url.searchParams.set('view', currentView);
      return url.pathname + url.search + url.hash;
    };
    const clearNsfwUrl = () => {
      const url = new URL(window.location.href);
      url.searchParams.delete('nsfw');
      url.searchParams.delete('age');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    };
    const applyNsfwState = (enabled) => {
      const active = Boolean(enabled && ageVerified);
      document.querySelectorAll('[data-nsfw-mode-label]').forEach((label) => {
        label.textContent = active ? 'Контент: 18+' : 'Контент: SFW';
      });
      nsfwOptions.forEach((option) => {
        option.setAttribute('aria-checked', String(option.dataset.nsfwOption === (active ? '1' : '0')));
      });
      nsfwTriggers.forEach((trigger) => {
        trigger.setAttribute('aria-label', active ? 'Режим контента: 18+' : 'Режим контента: SFW');
        trigger.classList.remove('nsfw-toggle-initializing');
      });
      window.localStorage.setItem(nsfwStorageKey, String(active));
      return active;
    };
    const closeNsfwMenu = () => {
      nsfwMenu.hidden = true;
      nsfwMenu.classList.remove('nsfw-menu-panel--mobile');
      nsfwMenu.style.removeProperty('left');
      nsfwMenu.style.removeProperty('top');
      activeNsfwTrigger = null;
      nsfwTriggers.forEach((trigger) => trigger.setAttribute('aria-expanded', 'false'));
    };
    const positionNsfwMenu = (trigger) => {
      const triggerRect = trigger.getBoundingClientRect();
      const menuWidth = nsfwMenu.getBoundingClientRect().width || 270;
      const left = Math.max(12, Math.min(triggerRect.left, window.innerWidth - menuWidth - 12));
      nsfwMenu.style.left = `${left}px`;
      nsfwMenu.style.top = `${triggerRect.bottom + 8}px`;
    };
    const openAgeDialog = (message = '') => {
      closeNsfwMenu();
      ageError.textContent = message;
      ageError.hidden = !message;
      ageRedirectInput.value = buildNsfwUrl(true);
      ageDialog.showModal();
      window.setTimeout(() => birthDateInput.focus(), 0);
    };
    nsfwTriggers.forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const opening = nsfwMenu.hidden;
        closeNsfwMenu();
        if (opening) {
          nsfwMenu.hidden = false;
          const isMobileTrigger = trigger.id === 'mobileNsfwToggle';
          nsfwMenu.classList.toggle('nsfw-menu-panel--mobile', isMobileTrigger);
          if (!isMobileTrigger) {
            activeNsfwTrigger = trigger;
            positionNsfwMenu(trigger);
          }
          trigger.setAttribute('aria-expanded', 'true');
        }
      });
    });
    nsfwOptions.forEach((option) => {
      option.addEventListener('click', () => {
        const enabled = option.dataset.nsfwOption === '1';
        closeNsfwMenu();
        if (enabled && !ageVerified) {
          openAgeDialog();
          return;
        }
        applyNsfwState(enabled);
        if (isCatalogPage) {
          window.location.href = buildNsfwUrl(enabled);
        } else if (enabled) {
          window.history.replaceState({}, '', buildNsfwUrl(true));
        } else {
          clearNsfwUrl();
        }
      });
    });
    document.addEventListener('click', (event) => {
      if (!nsfwMenu.hidden && !nsfwMenu.contains(event.target) && !nsfwTriggers.some((trigger) => trigger.contains(event.target))) {
        closeNsfwMenu();
      }
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeNsfwMenu();
    });
    window.addEventListener('resize', () => {
      if (nsfwMenu.hidden) return;
      if (!activeNsfwTrigger) {
        if (window.matchMedia('(min-width: 769px)').matches) closeNsfwMenu();
        return;
      }
      if (!activeNsfwTrigger.getClientRects().length) {
        closeNsfwMenu();
        return;
      }
      positionNsfwMenu(activeNsfwTrigger);
    });
    document.querySelectorAll('[data-close-age-dialog]').forEach((button) => {
      button.addEventListener('click', () => ageDialog.close());
    });
    ageDialog.addEventListener('close', () => {
      birthDateInput.value = '';
      ageError.textContent = '';
      ageError.hidden = true;
    });
    ageDialog.addEventListener('click', (event) => {
      if (event.target === ageDialog) ageDialog.close();
    });
    const isAdultBirthDate = (value) => {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
      if (!match) return false;
      const year = Number(match[1]);
      const month = Number(match[2]);
      const day = Number(match[3]);
      const parsed = new Date(Date.UTC(year, month - 1, day));
      if (year < 100 || parsed.getUTCFullYear() !== year || parsed.getUTCMonth() + 1 !== month || parsed.getUTCDate() !== day) {
        return false;
      }
      const today = new Date();
      let age = today.getUTCFullYear() - year;
      if (today.getUTCMonth() + 1 < month || (today.getUTCMonth() + 1 === month && today.getUTCDate() < day)) {
        age -= 1;
      }
      return age >= 18;
    };
    ageForm.addEventListener('submit', (event) => {
      if (!isAdultBirthDate(birthDateInput.value)) {
        event.preventDefault();
        ageError.textContent = 'Для включения режима 18+ вам должно исполниться 18 лет.';
        ageError.hidden = false;
        birthDateInput.focus();
        return;
      }
      ageRedirectInput.value = buildNsfwUrl(true);
    });
    const urlState = getNsfwFromUrl();
    const storedState = window.localStorage.getItem(nsfwStorageKey) === 'true';
    const initEnabled = ageVerified && (urlState !== null ? urlState : storedState);
    applyNsfwState(initEnabled);
    if (ageVerified && urlState === null && storedState && isCatalogPage) {
      window.location.replace(buildNsfwUrl(true));
    }
    const ageState = new URLSearchParams(window.location.search).get('age');
    if (ageState === 'required' || ageState === 'invalid') {
      openAgeDialog(ageState === 'invalid' ? 'Проверьте дату: для доступа нужно быть старше 18 лет.' : '');
      const url = new URL(window.location.href);
      url.searchParams.delete('age');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    }
  }

  const gamesGrid = document.querySelector('[data-games-grid]');
  const ribbonViewport = document.querySelector('[data-ribbon-viewport]');
  const catalogViewButtons = Array.from(document.querySelectorAll('[data-catalog-view-button]'));
  const catalogViews = new Set(['ribbon', 'grid', 'large', 'rows']);
  let scheduleRibbonElevation = () => {};
  if (gamesGrid && catalogViewButtons.length) {
    const catalogViewKey = 'hornyho_catalog_view';
    const mobileCatalogQuery = window.matchMedia('(max-width: 760px)');
    const setCatalogView = (view, persist = true) => {
      if (!catalogViews.has(view)) return;
      const isRibbonView = view === 'ribbon';
      const wasRibbonView = document.body.classList.contains('catalog-ribbon-mode');
      if (isRibbonView && !wasRibbonView && window.scrollY > 0) window.scrollTo(0, 0);
      document.documentElement.classList.toggle('catalog-ribbon-mode', isRibbonView);
      document.body.classList.toggle('catalog-ribbon-mode', isRibbonView);
      gamesGrid.dataset.view = view;
      if (ribbonViewport) ribbonViewport.dataset.view = view;
      catalogViewButtons.forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.catalogViewButton === view));
      });
      // Переключаем обложки между vertical (лента) и tiles (плитки/строки)
      gamesGrid.querySelectorAll('.game-poster').forEach((poster) => {
        const targetSrc = view === 'ribbon' ? poster.dataset.verticalSrc : poster.dataset.tileSrc;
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
      if (persist) window.localStorage.setItem(catalogViewKey, view);
      scheduleRibbonElevation();
    };
    const normalizeMobileView = (view) => mobileCatalogQuery.matches && view === 'large' ? 'grid' : view;
    const syncCatalogViewForViewport = () => {
      if (mobileCatalogQuery.matches && gamesGrid.dataset.view === 'large') {
        setCatalogView('grid', false);
      } else if (!mobileCatalogQuery.matches
        && window.localStorage.getItem(catalogViewKey) === 'large'
        && gamesGrid.dataset.view !== 'large') {
        setCatalogView('large', false);
      }
    };
    const requestedView = new URLSearchParams(window.location.search).get('view');
    const storedView = window.localStorage.getItem(catalogViewKey);
    const initialView = catalogViews.has(requestedView)
      ? requestedView
      : storedView && catalogViews.has(storedView) ? storedView : 'ribbon';
    setCatalogView(normalizeMobileView(initialView), false);
    if (typeof mobileCatalogQuery.addEventListener === 'function') {
      mobileCatalogQuery.addEventListener('change', syncCatalogViewForViewport);
    } else {
      mobileCatalogQuery.addListener(syncCatalogViewForViewport);
    }
    catalogViewButtons.forEach((button) => {
      button.addEventListener('click', () => setCatalogView(button.dataset.catalogViewButton));
    });
  }

  if (gamesGrid && ribbonViewport) {
    const ribbonCards = Array.from(gamesGrid.querySelectorAll('[data-game-card]'));
    let ribbonFrame = 0;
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
        card.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
        card.style.zIndex = String(10 + Math.round(elevation * 10));
      });
    };
    scheduleRibbonElevation = () => {
      if (ribbonFrame) return;
      ribbonFrame = window.requestAnimationFrame(() => {
        ribbonFrame = 0;
        updateRibbonElevation();
      });
    };
    gamesGrid.addEventListener('scroll', scheduleRibbonElevation, { passive: true });
    window.addEventListener('resize', scheduleRibbonElevation, { passive: true });
    scheduleRibbonElevation();
    gamesGrid.addEventListener('dragstart', (event) => event.preventDefault());
    ribbonViewport.addEventListener('wheel', (event) => {
      if (gamesGrid.dataset.view !== 'ribbon' || Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;
      if (gamesGrid.scrollWidth <= gamesGrid.clientWidth) return;
      event.preventDefault();
      gamesGrid.scrollBy({ left: event.deltaY * 1.3, behavior: 'smooth' });
    }, { passive: false });

    ribbonViewport.querySelectorAll('[data-ribbon-direction]').forEach((button) => {
      button.addEventListener('click', () => {
        const direction = Number(button.dataset.ribbonDirection) || 1;
        gamesGrid.scrollBy({ left: direction * gamesGrid.clientWidth * 0.72, behavior: 'smooth' });
      });
    });

    let pointerStartX = 0;
    let scrollStart = 0;
    let isDragging = false;
    let dragged = false;
    gamesGrid.addEventListener('pointerdown', (event) => {
      if (gamesGrid.dataset.view !== 'ribbon' || event.pointerType !== 'mouse' || event.button !== 0) return;
      if (event.target instanceof Element && event.target.closest('button')) return;
      pointerStartX = event.clientX;
      scrollStart = gamesGrid.scrollLeft;
      isDragging = true;
      dragged = false;
    });
    gamesGrid.addEventListener('pointermove', (event) => {
      if (!isDragging) return;
      const deltaX = event.clientX - pointerStartX;
      if (Math.abs(deltaX) > 4) {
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
      if (dragged) window.setTimeout(() => { dragged = false; }, 0);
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

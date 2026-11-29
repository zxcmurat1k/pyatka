document.addEventListener('DOMContentLoaded', () => {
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
  if (navBurger) {
    navBurger.addEventListener('click', () => {
      const open = document.body.classList.toggle('nav-open');
      navBurger.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        document.body.classList.remove('nav-open');
        navBurger.setAttribute('aria-expanded', 'false');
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
    if (!step || !title || !kicker || !name || !text || !previewLabel || !previewPanel) return;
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
  const gameCards = Array.from(document.querySelectorAll('[data-game-card]'));
  const gameCount = document.querySelector('[data-game-count]');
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
      if (gameCount) gameCount.textContent = String(visibleCount);
      if (emptyGames) emptyGames.hidden = visibleCount !== 0;
    };
    gameSearch.addEventListener('input', filterGames);
    filterGames();
  }

  const gameMenuTriggers = Array.from(document.querySelectorAll('.game-menu-trigger'));
  const closeGameMenus = () => {
    gameMenuTriggers.forEach((trigger) => {
      const menu = document.getElementById(trigger.getAttribute('aria-controls'));
      trigger.setAttribute('aria-expanded', 'false');
      if (menu) menu.hidden = true;
      trigger.closest('.game-directory-card')?.classList.remove('is-menu-open');
    });
  };
  gameMenuTriggers.forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const menu = document.getElementById(trigger.getAttribute('aria-controls'));
      if (!menu) return;
      const shouldOpen = trigger.getAttribute('aria-expanded') !== 'true';
      closeGameMenus();
      if (shouldOpen) {
        menu.hidden = false;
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

  document.querySelectorAll('[data-placeholder="true"]').forEach((link) => {
    link.addEventListener('click', (event) => event.preventDefault());
  });

  const backToTop = document.getElementById('backToTop');
  if (backToTop) backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
});

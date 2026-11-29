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
    { title: 'Выбери игру', kicker: '1 / 5', text: 'Minecraft, Skyrim SE, Terraria, Cyberpunk 2077 или Deadlock — сборщик сразу покажет доступные версии.', bar: 'ШАГ 1 · ВЫБОР ИГРЫ', preview: 'GAME SELECTOR' },
    { title: 'Укажи версию', kicker: '2 / 5', text: 'Выбери лаунчер и версию игры, чтобы исключить несовместимые сборки модов.', bar: 'ШАГ 2 · ВЕРСИЯ ИГРЫ', preview: 'VERSION PICKER' },
    { title: 'Подобери моды', kicker: '3 / 5', text: 'Добавляй моды по категориям и включай только нужный SFW или NSFW контент.', bar: 'ШАГ 3 · КАТАЛОГ МОДОВ', preview: 'MOD CHECKLIST' },
    { title: 'Проверь совместимость', kicker: '4 / 5', text: 'Сборщик проверит зависимости, порядок загрузки и конфликтующие списки файлов.', bar: 'ШАГ 4 · ПРОВЕРКА ПАКА', preview: 'CONFLICT CHECK' },
    { title: 'Сохрани модпак', kicker: '5 / 5', text: 'Получай краткую инструкцию установки и сохраняй готовую сборку в профиль.', bar: 'ШАГ 5 · ГОТОВАЯ СБОРКА', preview: 'BUILD EXPORT' }
  ];

  document.querySelectorAll('.builder-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.builder-tab').forEach((item) => {
        item.classList.remove('active');
        item.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      const step = builderSteps[Number(tab.dataset.step || 1) - 1];
      if (!step) return;
      document.getElementById('builderTitle').textContent = step.bar;
      document.getElementById('builderKicker').textContent = step.kicker;
      document.getElementById('builderName').textContent = step.title;
      document.getElementById('builderText').textContent = step.text;
      document.getElementById('builderPreviewLabel').textContent = step.preview;
    });
  });

  const filterButtons = document.querySelectorAll('#modFilterTabs .filter-tab');
  const modCards = document.querySelectorAll('#modsShowcaseGrid .mod-card');
  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      filterButtons.forEach((item) => item.classList.remove('active'));
      button.classList.add('active');
      const filter = button.dataset.filter || 'all';
      modCards.forEach((card, index) => {
        const category = card.dataset.category || '';
        const normalized = category.toLowerCase();
        let matches = filter === 'all';
        if (filter === 'Сборки') matches = normalized.includes('сбор') || [0, 3].includes(index);
        if (filter === 'Русификаторы') matches = normalized.includes('русиф') || normalized.includes('интерфейс');
        if (filter === 'Утилиты') matches = normalized.includes('утил') || normalized.includes('техн') || normalized.includes('оптимиз');
        card.classList.toggle('is-hidden', !matches);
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

  const backToTop = document.getElementById('backToTop');
  if (backToTop) backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
});

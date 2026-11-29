/* ==========================================================================
   HornyHo — Neo-Brutalist Landing Scripts
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // Smart fixed navbar: hide while scrolling down, reveal while scrolling up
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

  // 1. Mobile Navigation Toggle
  const navBurger = document.getElementById('navBurger');
  const mobileDrawer = document.getElementById('mobileDrawer');

  if (navBurger && mobileDrawer) {
    navBurger.addEventListener('click', () => {
      const isOpen = mobileDrawer.classList.toggle('open');
      navBurger.setAttribute('aria-expanded', String(isOpen));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        mobileDrawer.classList.remove('open');
        navBurger.setAttribute('aria-expanded', 'false');
      }
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileDrawer.classList.remove('open');
        navBurger.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // 2. Interactive Mod/Category Filter Showcase
  const filterButtons = document.querySelectorAll('#modFilterTabs .filter-tab-btn');
  const modCards = document.querySelectorAll('#modsShowcaseGrid .mod-brutal-card');

  if (filterButtons.length && modCards.length) {
    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter || 'all';

        filterButtons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');

        modCards.forEach((card) => {
          const cat = card.dataset.category || '';
          if (filter === 'all' || cat === filter) {
            card.classList.remove('is-hidden');
          } else {
            card.classList.add('is-hidden');
          }
        });
      });
    });
  }

  // 3. Smooth Active Nav Highlight on Scroll
  const navLinks = document.querySelectorAll('.nav-links .nav-link[href^="#"]');
  const sections = Array.from(navLinks)
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  if (sections.length) {
    window.addEventListener('scroll', () => {
      const scrollY = window.scrollY + 140;
      let activeId = null;

      sections.forEach((sec) => {
        if (scrollY >= sec.offsetTop) {
          activeId = `#${sec.id}`;
        }
      });

      if (activeId) {
        navLinks.forEach((link) => {
          link.classList.toggle('active', link.getAttribute('href') === activeId);
        });
      }
    }, { passive: true });
  }

  // 4. Back to Top
  const backToTop = document.getElementById('backToTop');
  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
});

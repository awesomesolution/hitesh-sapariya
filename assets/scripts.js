(() => {
  'use strict';

  const root = document.documentElement;
  const header = document.getElementById('site-header');
  const scrollProgress = document.getElementById('scroll-progress');
  const backToTop = document.getElementById('back-to-top');
  const bttRingFill = document.getElementById('btt-ring-fill');
  const toastEl = document.getElementById('toast');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia('(pointer: fine)').matches;

  const RING_CIRCUMFERENCE = 2 * Math.PI * 21; // r=21 in SVG progress ring

  // 1. Dynamic footer year
  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // Toast helper
  let toastTimer;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2600);
  }

  // 2. Theme Toggle with Circular View-Transition Ripple (persisted in localStorage)
  const themeToggle = document.getElementById('theme-toggle');
  const savedTheme = localStorage.getItem('portfolio-theme');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    root.setAttribute('data-theme', savedTheme);
  }

  function applyTheme(next) {
    root.setAttribute('data-theme', next);
    localStorage.setItem('portfolio-theme', next);
    showToast(`Switched to ${next} mode`);
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const current = root.getAttribute('data-theme') || 'dark';
      const next = current === 'dark' ? 'light' : 'dark';

      if (!prefersReducedMotion && typeof document.startViewTransition === 'function') {
        const rect = themeToggle.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        const maxRadius = Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y)
        );
        root.style.setProperty('--theme-x', `${x}px`);
        root.style.setProperty('--theme-y', `${y}px`);
        root.style.setProperty('--theme-r', `${maxRadius}px`);
        document.startViewTransition(() => applyTheme(next));
      } else {
        applyTheme(next);
      }
    });
  }

  // 3. Mobile Navigation Drawer
  const navToggle = document.getElementById('nav-toggle');
  const primaryNav = document.getElementById('primary-nav');

  function closeMobileNav() {
    if (!primaryNav || !navToggle) return;
    primaryNav.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
  }

  if (navToggle && primaryNav) {
    navToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = primaryNav.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });

    document.addEventListener('click', (e) => {
      if (
        primaryNav.classList.contains('open') &&
        !primaryNav.contains(e.target) &&
        !navToggle.contains(e.target)
      ) {
        closeMobileNav();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 780) closeMobileNav();
    });
  }

  // Smooth scrolling + closing mobile nav on link click
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
        closeMobileNav();
      }
    });
  });

  // 4. Scroll Progress, Parallax, Back-to-Top Ring, Sliding Nav Pill & Scroll-Spy
  const navLinks = Array.from(document.querySelectorAll('.primary-nav .nav-link'));
  const navPillIndicator = document.getElementById('nav-pill-indicator');
  const observedSections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  function positionSlidingPill(container, indicator, activeEl) {
    if (!container || !indicator || !activeEl) return;
    if (window.innerWidth <= 780 && container === primaryNav) {
      container.classList.remove('has-pill');
      indicator.style.opacity = '0';
      return;
    }
    const containerRect = container.getBoundingClientRect();
    const elRect = activeEl.getBoundingClientRect();
    if (elRect.width === 0) return;

    const x = elRect.left - containerRect.left - container.clientLeft;
    const y = elRect.top - containerRect.top - container.clientTop;
    container.classList.add('has-pill');
    indicator.style.width = `${elRect.width}px`;
    indicator.style.height = `${elRect.height}px`;
    indicator.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    indicator.style.opacity = '1';
  }

  function updateNavPill() {
    const activeLink = document.querySelector('.primary-nav .nav-link.active');
    positionSlidingPill(primaryNav, navPillIndicator, activeLink);
  }

  function updateScrollUI() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
    const percent = ratio * 100;

    root.style.setProperty('--scroll-y', `${scrollTop}px`);

    if (scrollProgress) {
      scrollProgress.style.width = `${percent}%`;
    }
    if (bttRingFill) {
      bttRingFill.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - ratio));
    }
    if (header) {
      header.classList.toggle('scrolled', scrollTop > 20);
    }
    if (backToTop) {
      backToTop.classList.toggle('visible', scrollTop > 500);
    }

    // Active nav item calculation
    let currentId = 'home';
    const offset = 140;
    for (const section of observedSections) {
      if (section.offsetTop - offset <= scrollTop) {
        currentId = section.id;
      }
    }
    navLinks.forEach((link) => {
      const isMatch = link.getAttribute('href') === `#${currentId}`;
      link.classList.toggle('active', isMatch);
    });
    updateNavPill();
  }

  window.addEventListener('scroll', updateScrollUI, { passive: true });
  window.addEventListener('resize', updateNavPill);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      updateNavPill();
      updateFilterPill();
    });
  }
  updateScrollUI();

  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // 5. Hero Interactive Spotlight Switcher
  const spotlightData = [
    {
      title: 'AstraKAT Designs',
      tag: 'Interior Design Studio',
      url: 'astrakatdesigns.com',
      href: 'https://www.astrakatdesigns.com/',
      img: 'assets/images/astrakat.webp',
      alt: 'AstraKAT Designs website preview'
    },
    {
      title: 'Bhavani Jewelers',
      tag: 'Luxury Jewelry Brand',
      url: 'bhavanijewelers.com',
      href: 'https://www.bhavanijewelers.com/',
      img: 'assets/images/bhavanijewelers.png',
      alt: 'Bhavani Jewelers website preview'
    },
    {
      title: 'Manifest with Jaya',
      tag: 'Life Coaching & Wellness',
      url: 'manifestwithjaya.com',
      href: 'https://manifestwithjaya.com/',
      img: 'assets/images/manifest-with-jaya.jpeg',
      alt: 'Manifest with Jaya website preview'
    },
    {
      title: 'RNG Realty',
      tag: 'Real Estate Showcase',
      url: 'rngrealty.com',
      href: 'http://www.rngrealty.com',
      img: 'assets/images/rngrealty.png',
      alt: 'RNG Realty website preview'
    }
  ];

  const spotlightImg = document.getElementById('spotlight-img');
  const spotlightTitle = document.getElementById('spotlight-title');
  const spotlightTag = document.getElementById('spotlight-tag');
  const spotlightUrl = document.getElementById('spotlight-url');
  const spotlightExternal = document.getElementById('spotlight-external');
  const spotlightProgressBar = document.getElementById('spotlight-progress-bar');
  const switchPills = Array.from(document.querySelectorAll('.switch-pill'));
  const heroSpotlight = document.getElementById('hero-spotlight');

  let activeSpotlight = 0;
  let spotlightTimer;

  function restartSpotlightProgress() {
    if (!spotlightProgressBar || prefersReducedMotion) return;
    spotlightProgressBar.classList.remove('is-running');
    void spotlightProgressBar.offsetWidth; // trigger reflow to restart bar animation
    spotlightProgressBar.classList.add('is-running');
  }

  function setSpotlight(index) {
    const item = spotlightData[index];
    if (!item || !spotlightImg) return;
    activeSpotlight = index;

    spotlightImg.style.opacity = '0.25';
    setTimeout(() => {
      spotlightImg.src = item.img;
      spotlightImg.alt = item.alt;
      spotlightImg.style.opacity = '1';
    }, 140);

    if (spotlightTitle) spotlightTitle.textContent = item.title;
    if (spotlightTag) spotlightTag.textContent = item.tag;
    if (spotlightUrl) spotlightUrl.textContent = item.url;
    if (spotlightExternal) spotlightExternal.href = item.href;

    switchPills.forEach((pill, i) => {
      const selected = i === index;
      pill.classList.toggle('active', selected);
      pill.setAttribute('aria-selected', String(selected));
    });
    restartSpotlightProgress();
  }

  function startSpotlightCycle() {
    if (prefersReducedMotion) return;
    clearInterval(spotlightTimer);
    restartSpotlightProgress();
    spotlightTimer = setInterval(() => {
      setSpotlight((activeSpotlight + 1) % spotlightData.length);
    }, 5000);
  }

  if (switchPills.length > 0) {
    switchPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        const idx = Number(pill.dataset.index);
        setSpotlight(idx);
        startSpotlightCycle();
      });
    });

    if (heroSpotlight) {
      heroSpotlight.addEventListener('mouseenter', () => clearInterval(spotlightTimer));
      heroSpotlight.addEventListener('mouseleave', startSpotlightCycle);
    }

    startSpotlightCycle();
  }

  // 6. Cursor-follow radial spotlight effect on cards
  document.querySelectorAll('.spotlight-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
      card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
    });
  });

  // 7. Portfolio Category Filtering with Sliding Pill & Staggered Entry
  const filterBar = document.getElementById('filter-bar');
  const filterPillIndicator = document.getElementById('filter-pill-indicator');
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
  const projectCards = Array.from(document.querySelectorAll('#projects-grid .project-card'));

  function updateFilterPill() {
    const activeFilter = document.querySelector('.filter-btn.active');
    positionSlidingPill(filterBar, filterPillIndicator, activeFilter);
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      updateFilterPill();

      let visibleOrder = 0;
      projectCards.forEach((card) => {
        const match = filter === 'all' || card.dataset.category === filter;
        card.classList.remove('is-filtering-in');
        card.classList.toggle('is-hidden', !match);
        if (match) {
          card.classList.add('revealed');
          if (!prefersReducedMotion) {
            card.style.animationDelay = `${Math.min(visibleOrder * 45, 270)}ms`;
            void card.offsetWidth;
            card.classList.add('is-filtering-in');
            visibleOrder += 1;
          }
        }
      });
    });
  });

  window.addEventListener('resize', updateFilterPill);
  requestAnimationFrame(updateFilterPill);

  // 8. Project Quick Preview Modal (with Prev/Next + Desktop/Mobile Viewport Switcher)
  const modal = document.getElementById('project-modal');
  const modalClose = document.getElementById('modal-close');
  const modalPrev = document.getElementById('modal-prev');
  const modalNext = document.getElementById('modal-next');
  const modalCounter = document.getElementById('modal-counter');
  const modalMedia = document.getElementById('modal-media');
  const viewportBtns = Array.from(document.querySelectorAll('.viewport-btn'));
  const modalImg = document.getElementById('modal-img');
  const modalTag = document.getElementById('modal-tag');
  const modalTitle = document.getElementById('modal-title');
  const modalDesc = document.getElementById('modal-desc');
  const modalHighlights = document.getElementById('modal-highlights');
  const modalLiveLink = document.getElementById('modal-live-link');
  const modalInquireBtn = document.getElementById('modal-inquire-btn');
  let lastFocusedTrigger = null;
  let currentModalIndex = 0;

  function setModalViewport(mode) {
    if (!modalMedia) return;
    const isMobile = mode === 'mobile';
    modalMedia.classList.toggle('is-mobile-view', isMobile);
    viewportBtns.forEach((btn) => {
      const active = btn.dataset.viewport === mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  viewportBtns.forEach((btn) => {
    btn.addEventListener('click', () => setModalViewport(btn.dataset.viewport));
  });

  function getActiveProjectList() {
    const visible = projectCards.filter((c) => !c.classList.contains('is-hidden'));
    return visible.length > 0 ? visible : projectCards;
  }

  function populateModal(card, list) {
    if (!card) return;
    const idx = list.indexOf(card);
    currentModalIndex = idx >= 0 ? idx : 0;

    const title = card.dataset.title || '';
    const tag = card.dataset.tag || '';
    const url = card.dataset.url || '#';
    const img = card.dataset.img || '';
    const desc = card.dataset.desc || '';
    const highlights = (card.dataset.highlights || '').split('|').filter(Boolean);

    if (modalImg) {
      modalImg.src = img;
      modalImg.alt = `${title} full preview`;
    }
    if (modalTag) modalTag.textContent = tag;
    if (modalTitle) modalTitle.textContent = title;
    if (modalDesc) modalDesc.textContent = desc;
    if (modalLiveLink) modalLiveLink.href = url;
    if (modalCounter) {
      const currentNum = String(currentModalIndex + 1).padStart(2, '0');
      const totalNum = String(list.length).padStart(2, '0');
      modalCounter.textContent = `${currentNum} / ${totalNum}`;
    }
    if (modalHighlights) {
      modalHighlights.innerHTML = '';
      highlights.forEach((item) => {
        const span = document.createElement('span');
        span.textContent = item;
        modalHighlights.appendChild(span);
      });
    }
  }

  function openProjectModal(card, triggerEl) {
    if (!modal || !card) return;
    lastFocusedTrigger = triggerEl || null;
    const list = getActiveProjectList();
    setModalViewport('desktop');
    populateModal(card, list);

    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (modalClose) modalClose.focus();
  }

  function stepProjectModal(delta) {
    if (!modal || modal.hidden) return;
    const list = getActiveProjectList();
    if (list.length === 0) return;
    const nextIndex = (currentModalIndex + delta + list.length) % list.length;
    populateModal(list[nextIndex], list);
  }

  function closeProjectModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocusedTrigger) {
      lastFocusedTrigger.focus();
      lastFocusedTrigger = null;
    }
  }

  if (modalPrev) modalPrev.addEventListener('click', () => stepProjectModal(-1));
  if (modalNext) modalNext.addEventListener('click', () => stepProjectModal(1));

  document.querySelectorAll('.preview-trigger').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.project-card');
      openProjectModal(card, btn);
    });
  });

  if (modalClose) {
    modalClose.addEventListener('click', closeProjectModal);
  }

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target && e.target.dataset.closeModal === 'true') {
        closeProjectModal();
      }
    });
  }

  if (modalInquireBtn) {
    modalInquireBtn.addEventListener('click', () => {
      const title = modalTitle ? modalTitle.textContent : 'a similar website';
      closeProjectModal();
      const messageField = document.getElementById('message');
      if (messageField && !messageField.value.trim()) {
        messageField.value = `Hi Hitesh, I’d like to build a website similar to ${title}. Here are my project details:\n`;
      }
      setTimeout(() => {
        if (messageField) messageField.focus();
      }, 450);
    });
  }

  // 9. Copy Email Button
  const copyEmailBtn = document.getElementById('copy-email-btn');
  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', async () => {
      const email = copyEmailBtn.dataset.email || '';
      try {
        await navigator.clipboard.writeText(email);
        copyEmailBtn.textContent = 'Copied!';
        showToast('Email copied to clipboard');
        setTimeout(() => {
          copyEmailBtn.textContent = 'Copy';
        }, 2000);
      } catch {
        showToast(email);
      }
    });
  }

  // 10. Contact Form Quick Topic Chips & Submission
  const topicChips = Array.from(document.querySelectorAll('.topic-chip'));
  const messageTextarea = document.getElementById('message');
  let selectedTopic = '';

  topicChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const wasActive = chip.classList.contains('active');
      topicChips.forEach((c) => c.classList.remove('active'));
      if (!wasActive) {
        chip.classList.add('active');
        selectedTopic = chip.dataset.topic || '';
        if (messageTextarea && !messageTextarea.value.trim()) {
          messageTextarea.value = `Interested in: ${selectedTopic}\n\nProject details: `;
          messageTextarea.focus();
        }
      } else {
        selectedTopic = '';
      }
    });
  });

  const contactForm = document.querySelector('.contact-form');
  const formStatus = document.getElementById('form-status');
  if (contactForm) {
    let isSubmitting = false;
    contactForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (isSubmitting) return;

      const honeypot = this.querySelector('input[name="_gotcha"]');
      if (honeypot && honeypot.value) {
        return;
      }

      const formData = new FormData(this);
      if (selectedTopic) {
        formData.append('project_type', selectedTopic);
      }

      const submitBtn = this.querySelector('button[type="submit"]');
      const btnText = submitBtn ? submitBtn.querySelector('span') : null;
      const originalLabel = btnText ? btnText.textContent : 'Send Message';

      isSubmitting = true;
      if (submitBtn) submitBtn.disabled = true;
      if (btnText) btnText.textContent = 'Sending...';
      if (formStatus) {
        formStatus.className = 'form-status';
        formStatus.textContent = '';
      }

      try {
        const response = await fetch(this.action, {
          method: 'POST',
          body: formData,
          headers: { Accept: 'application/json' }
        });

        if (!response.ok) {
          throw new Error('Submission failed');
        }

        if (formStatus) {
          formStatus.className = 'form-status success';
          formStatus.textContent = 'Thanks! Your inquiry has been sent — I will get back to you soon.';
        }
        showToast('Message sent successfully!');
        this.reset();
        topicChips.forEach((c) => c.classList.remove('active'));
        selectedTopic = '';

        setTimeout(() => {
          if (submitBtn) submitBtn.disabled = false;
          if (btnText) btnText.textContent = originalLabel;
          isSubmitting = false;
        }, 5000);
      } catch (err) {
        console.error('Form error:', err);
        if (formStatus) {
          formStatus.className = 'form-status error';
          formStatus.textContent = 'Could not send message right now. Please try WhatsApp or email directly.';
        }
        if (submitBtn) submitBtn.disabled = false;
        if (btnText) btnText.textContent = originalLabel;
        isSubmitting = false;
      }
    });
  }

  // 11. Staggered Scroll Reveal Animations + Metric Count-Up
  document.querySelectorAll('.services-grid .service-card, .projects-grid .project-card, .benefits-grid .benefit-item').forEach((el, idx) => {
    if (!el.dataset.delay) {
      el.dataset.delay = String((idx % 4) * 65);
    }
  });

  function animateCounter(el) {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    if (!Number.isFinite(target) || prefersReducedMotion) return;

    const duration = 1100;
    const start = performance.now();
    function tick(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = `${Math.round(target * eased)}${suffix}`;
      if (progress < 1) {
        requestAnimationFrame(tick);
      }
    }
    requestAnimationFrame(tick);
  }

  const counterEls = document.querySelectorAll('.metric-value[data-count]');
  let countersStarted = false;
  const heroMetrics = document.querySelector('.hero-metrics');
  if (heroMetrics && counterEls.length > 0 && 'IntersectionObserver' in window) {
    const metricObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !countersStarted) {
          countersStarted = true;
          counterEls.forEach(animateCounter);
          metricObserver.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    metricObserver.observe(heroMetrics);
  }

  const revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const delay = Number(entry.target.dataset.delay || 0);
            setTimeout(() => {
              entry.target.classList.add('revealed');
            }, delay);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );

    revealItems.forEach((el) => observer.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add('revealed'));
  }

  // 12. Global Cursor Aura & Interactive Constellation Canvas
  if (hasFinePointer && !prefersReducedMotion) {
    document.body.classList.add('has-pointer');
    let auraRaf = null;
    let pointerX = -999;
    let pointerY = -999;

    window.addEventListener(
      'pointermove',
      (e) => {
        pointerX = e.clientX;
        pointerY = e.clientY;
        if (!auraRaf) {
          auraRaf = requestAnimationFrame(() => {
            root.style.setProperty('--aura-x', `${pointerX}px`);
            root.style.setProperty('--aura-y', `${pointerY}px`);
            auraRaf = null;
          });
        }
      },
      { passive: true }
    );

    // Lightweight Interactive Particle Mesh
    const canvas = document.getElementById('ambient-canvas');
    if (canvas && canvas.getContext) {
      const ctx = canvas.getContext('2d');
      let width = 0;
      let height = 0;
      let particles = [];
      let animId = null;

      function initCanvas() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const count = Math.min(48, Math.max(20, Math.floor(width / 32)));
        particles = Array.from({ length: count }, () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.32,
          vy: (Math.random() - 0.5) * 0.32,
          r: Math.random() * 1.6 + 0.9
        }));
      }

      function drawParticles() {
        ctx.clearRect(0, 0, width, height);
        const isLight = root.getAttribute('data-theme') === 'light';
        const nodeColor = isLight ? '2, 132, 199' : '56, 189, 248';
        const linkColor = isLight ? '79, 70, 229' : '99, 102, 241';

        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;

          if (p.x < 0 || p.x > width) p.vx *= -1;
          if (p.y < 0 || p.y > height) p.vy *= -1;

          // Gentle pointer repulsion/attraction halo
          const dxMouse = pointerX - p.x;
          const dyMouse = pointerY - p.y;
          const distMouse = Math.hypot(dxMouse, dyMouse);
          if (distMouse < 160 && distMouse > 1) {
            p.x -= (dxMouse / distMouse) * 0.35;
            p.y -= (dyMouse / distMouse) * 0.35;
          }

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${nodeColor}, ${isLight ? 0.25 : 0.38})`;
          ctx.fill();

          for (let j = i + 1; j < particles.length; j += 1) {
            const q = particles[j];
            const dist = Math.hypot(p.x - q.x, p.y - q.y);
            if (dist < 135) {
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(q.x, q.y);
              ctx.strokeStyle = `rgba(${linkColor}, ${(1 - dist / 135) * (isLight ? 0.12 : 0.18)})`;
              ctx.lineWidth = 0.8;
              ctx.stroke();
            }
          }
        }
        animId = requestAnimationFrame(drawParticles);
      }

      initCanvas();
      drawParticles();
      window.addEventListener('resize', initCanvas);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          cancelAnimationFrame(animId);
        } else {
          animId = requestAnimationFrame(drawParticles);
        }
      });
    }
  }

  // 13. 3D Perspective Tilt & Glare (Hero Spotlight + Project Cards)
  if (hasFinePointer && !prefersReducedMotion) {
    function attachTilt(el, maxTilt) {
      el.addEventListener('pointermove', (e) => {
        const rect = el.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rotateY = (px - 0.5) * maxTilt * 2;
        const rotateX = (0.5 - py) * maxTilt * 2;
        el.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-4px)`;
        el.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
        el.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
      });

      el.addEventListener('pointerleave', () => {
        el.style.transform = '';
      });
    }

    if (heroSpotlight) {
      attachTilt(heroSpotlight, Number(heroSpotlight.dataset.tiltMax || 6));
    }
    projectCards.forEach((card) => attachTilt(card, 3.5));

    // 14. Magnetic Buttons & Cursor-Tracking Button Spotlight
    document.querySelectorAll('.btn').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const rect = btn.getBoundingClientRect();
        btn.style.setProperty('--btn-x', `${e.clientX - rect.left}px`);
        btn.style.setProperty('--btn-y', `${e.clientY - rect.top}px`);
      });
    });

    document.querySelectorAll('.magnetic').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const rect = btn.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.2;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.transform = '';
      });
    });
  }

  // 15. Quick Command Palette (Ctrl+K / Cmd+K)
  const cmdPalette = document.getElementById('cmd-palette');
  const cmdTrigger = document.getElementById('cmd-trigger');
  const cmdInput = document.getElementById('cmd-input');
  const cmdList = document.getElementById('cmd-list');
  let cmdSelectedIndex = 0;
  let lastCmdFocus = null;

  const baseCommands = [
    { group: 'Sections', label: 'Intro & Highlights', badge: '#home', run: () => document.querySelector('#home')?.scrollIntoView({ behavior: 'smooth' }) },
    { group: 'Sections', label: 'Web Development Services', badge: '#services', run: () => document.querySelector('#services')?.scrollIntoView({ behavior: 'smooth' }) },
    { group: 'Sections', label: 'Portfolio Projects', badge: '#work', run: () => document.querySelector('#work')?.scrollIntoView({ behavior: 'smooth' }) },
    { group: 'Sections', label: 'Process & Why Choose Me', badge: '#why', run: () => document.querySelector('#why')?.scrollIntoView({ behavior: 'smooth' }) },
    { group: 'Sections', label: 'Start a Project / Contact', badge: '#contact', run: () => document.querySelector('#contact')?.scrollIntoView({ behavior: 'smooth' }) },
    { group: 'Actions', label: 'Toggle Dark / Light Theme', badge: 'Theme', run: () => themeToggle?.click() },
    { group: 'Actions', label: 'Copy Email Address', badge: 'Email', run: () => copyEmailBtn?.click() },
    { group: 'Actions', label: 'Chat on WhatsApp', badge: 'External', run: () => window.open('https://wa.me/919824872103', '_blank', 'noopener') }
  ];

  const projectCommands = projectCards.map((card) => ({
    group: 'Projects',
    label: card.dataset.title || 'Project',
    badge: card.dataset.tag || 'Preview',
    searchExtra: card.dataset.desc || '',
    run: () => {
      const workSection = document.getElementById('work');
      if (workSection) workSection.scrollIntoView({ behavior: 'smooth' });
      openProjectModal(card, cmdTrigger);
    }
  }));

  const allCommands = [...baseCommands, ...projectCommands];
  let filteredCommands = allCommands;

  function renderCmdList() {
    if (!cmdList) return;
    cmdList.innerHTML = '';
    if (filteredCommands.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'cmd-empty';
      empty.textContent = 'No matching sections, projects, or actions.';
      cmdList.appendChild(empty);
      return;
    }

    let currentGroup = '';
    filteredCommands.forEach((item, index) => {
      if (item.group !== currentGroup) {
        currentGroup = item.group;
        const label = document.createElement('div');
        label.className = 'cmd-group-label';
        label.textContent = currentGroup;
        cmdList.appendChild(label);
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `cmd-item${index === cmdSelectedIndex ? ' is-selected' : ''}`;
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', String(index === cmdSelectedIndex));

      const main = document.createElement('span');
      main.className = 'cmd-item-main';
      main.textContent = item.label;

      const badge = document.createElement('span');
      badge.className = 'cmd-item-badge';
      badge.textContent = item.badge;

      btn.append(main, badge);
      btn.addEventListener('mouseenter', () => {
        cmdSelectedIndex = index;
        cmdList.querySelectorAll('.cmd-item').forEach((el, idx) => {
          el.classList.toggle('is-selected', idx === index);
        });
      });
      btn.addEventListener('click', () => {
        closeCmdPalette();
        item.run();
      });

      cmdList.appendChild(btn);
    });
  }

  function openCmdPalette() {
    if (!cmdPalette) return;
    lastCmdFocus = document.activeElement;
    filteredCommands = allCommands;
    cmdSelectedIndex = 0;
    if (cmdInput) cmdInput.value = '';
    renderCmdList();
    cmdPalette.hidden = false;
    document.body.style.overflow = 'hidden';
    if (cmdInput) cmdInput.focus();
  }

  function closeCmdPalette() {
    if (!cmdPalette || cmdPalette.hidden) return;
    cmdPalette.hidden = true;
    document.body.style.overflow = '';
    if (lastCmdFocus && typeof lastCmdFocus.focus === 'function') {
      lastCmdFocus.focus();
      lastCmdFocus = null;
    }
  }

  if (cmdTrigger) {
    cmdTrigger.addEventListener('click', openCmdPalette);
  }

  if (cmdPalette) {
    cmdPalette.addEventListener('click', (e) => {
      if (e.target && e.target.dataset.closeCmd === 'true') {
        closeCmdPalette();
      }
    });
  }

  if (cmdInput) {
    cmdInput.addEventListener('input', () => {
      const q = cmdInput.value.trim().toLowerCase();
      filteredCommands = q
        ? allCommands.filter((item) =>
            `${item.label} ${item.badge} ${item.group} ${item.searchExtra || ''}`.toLowerCase().includes(q)
          )
        : allCommands;
      cmdSelectedIndex = 0;
      renderCmdList();
    });

    cmdInput.addEventListener('keydown', (e) => {
      if (filteredCommands.length === 0) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        cmdSelectedIndex = (cmdSelectedIndex + 1) % filteredCommands.length;
        renderCmdList();
        cmdList?.querySelector('.cmd-item.is-selected')?.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        cmdSelectedIndex = (cmdSelectedIndex - 1 + filteredCommands.length) % filteredCommands.length;
        renderCmdList();
        cmdList?.querySelector('.cmd-item.is-selected')?.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const chosen = filteredCommands[cmdSelectedIndex];
        if (chosen) {
          closeCmdPalette();
          chosen.run();
        }
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (cmdPalette && !cmdPalette.hidden) {
        closeCmdPalette();
      } else {
        closeProjectModal();
        openCmdPalette();
      }
    } else if (e.key === 'Escape') {
      closeCmdPalette();
      closeProjectModal();
      closeMobileNav();
    } else if (modal && !modal.hidden) {
      if (e.key === 'ArrowLeft') stepProjectModal(-1);
      if (e.key === 'ArrowRight') stepProjectModal(1);
    }
  });
})();

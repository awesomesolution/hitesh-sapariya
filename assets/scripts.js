(() => {
  'use strict';

  const root = document.documentElement;
  const header = document.getElementById('site-header');
  const scrollProgress = document.getElementById('scroll-progress');
  const backToTop = document.getElementById('back-to-top');
  const toastEl = document.getElementById('toast');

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

  // 2. Theme Toggle (persisted in localStorage)
  const themeToggle = document.getElementById('theme-toggle');
  const savedTheme = localStorage.getItem('portfolio-theme');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    root.setAttribute('data-theme', savedTheme);
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const current = root.getAttribute('data-theme') || 'dark';
      const next = current === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      localStorage.setItem('portfolio-theme', next);
      showToast(`Switched to ${next} mode`);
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

  // 4. Scroll Progress, Header State, Back to Top, and Scroll-Spy
  const navLinks = Array.from(document.querySelectorAll('.primary-nav .nav-link'));
  const observedSections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  function updateScrollUI() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const percent = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;

    if (scrollProgress) {
      scrollProgress.style.width = `${percent}%`;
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
  }

  window.addEventListener('scroll', updateScrollUI, { passive: true });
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
  const switchPills = Array.from(document.querySelectorAll('.switch-pill'));
  const heroSpotlight = document.getElementById('hero-spotlight');

  let activeSpotlight = 0;
  let spotlightTimer;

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
  }

  function startSpotlightCycle() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    clearInterval(spotlightTimer);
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

  // 7. Portfolio Category Filtering
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
  const projectCards = Array.from(document.querySelectorAll('#projects-grid .project-card'));

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });

      projectCards.forEach((card) => {
        const match = filter === 'all' || card.dataset.category === filter;
        card.classList.toggle('is-hidden', !match);
        if (match) {
          card.classList.add('revealed');
        }
      });
    });
  });

  // 8. Project Quick Preview Modal
  const modal = document.getElementById('project-modal');
  const modalClose = document.getElementById('modal-close');
  const modalImg = document.getElementById('modal-img');
  const modalTag = document.getElementById('modal-tag');
  const modalTitle = document.getElementById('modal-title');
  const modalDesc = document.getElementById('modal-desc');
  const modalHighlights = document.getElementById('modal-highlights');
  const modalLiveLink = document.getElementById('modal-live-link');
  const modalInquireBtn = document.getElementById('modal-inquire-btn');
  let lastFocusedTrigger = null;

  function openProjectModal(card, triggerEl) {
    if (!modal || !card) return;
    lastFocusedTrigger = triggerEl || null;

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
    if (modalHighlights) {
      modalHighlights.innerHTML = '';
      highlights.forEach((item) => {
        const span = document.createElement('span');
        span.textContent = item;
        modalHighlights.appendChild(span);
      });
    }

    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (modalClose) modalClose.focus();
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

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeProjectModal();
      closeMobileNav();
    }
  });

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

  // 11. Scroll Reveal Animations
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
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
    );

    revealItems.forEach((el) => observer.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add('revealed'));
  }
})();

/**
 * Javier Iglesias Olloqui — Interactive Animated CV
 * Progressive Enhancement: Scroll Reveals, CSS Custom Property Drivers,
 * View-Transition Theme Toggle, Skill Filtering & Micro-Interactions.
 */
(() => {
  const root = document.documentElement;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
     1. THEME MANAGEMENT + CIRCULAR VIEW TRANSITION
     ------------------------------------------------------------------------ */
  const THEME_KEY = "cv-javier-theme";
  const themeBtn = document.getElementById("btn-theme-toggle");

  const applyTheme = (theme) => {
    root.setAttribute("data-theme", theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", theme === "light" ? "#f8f5ef" : "#0c0f12");
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* Ignore storage restrictions */
    }
  };

  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") {
      applyTheme(saved);
    }
  } catch {
    /* Default dark theme */
  }

  if (themeBtn) {
    themeBtn.addEventListener("click", (event) => {
      const current = root.getAttribute("data-theme") === "light" ? "light" : "dark";
      const next = current === "dark" ? "light" : "dark";

      if (!document.startViewTransition || prefersReducedMotion) {
        applyTheme(next);
        return;
      }

      const rect = themeBtn.getBoundingClientRect();
      const x = event.clientX || rect.left + rect.width / 2;
      const y = event.clientY || rect.top + rect.height / 2;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      const transition = document.startViewTransition(() => {
        applyTheme(next);
      });

      transition.ready.then(() => {
        root.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`
            ]
          },
          {
            duration: 560,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)"
          }
        );
      }).catch(() => {});
    });
  }

  /* ------------------------------------------------------------------------
     2. MOBILE MENU DRAWER
     ------------------------------------------------------------------------ */
  const mobileBtn = document.getElementById("btn-mobile-menu");
  const navLinksList = document.getElementById("nav-links");

  const closeMobileMenu = () => {
    if (!mobileBtn || !navLinksList) return;
    mobileBtn.setAttribute("aria-expanded", "false");
    navLinksList.classList.remove("is-open");
  };

  if (mobileBtn && navLinksList) {
    mobileBtn.addEventListener("click", () => {
      const expanded = mobileBtn.getAttribute("aria-expanded") === "true";
      mobileBtn.setAttribute("aria-expanded", String(!expanded));
      navLinksList.classList.toggle("is-open", !expanded);
    });

    navLinksList.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMobileMenu);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMobileMenu();
    });
  }

  /* ------------------------------------------------------------------------
     3. HEADER STATE, SCROLL PROGRESS FALLBACK & ACTIVE SECTION NAV
     ------------------------------------------------------------------------ */
  const siteHeader = document.getElementById("site-header");
  const scrollProgress = document.getElementById("scroll-progress");
  const sections = Array.from(document.querySelectorAll("main section[id]"));
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));

  let ticking = false;
  const updateOnScroll = () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = docHeight > 0 ? Math.min(Math.max(scrollTop / docHeight, 0), 1) : 0;

    if (scrollProgress) {
      scrollProgress.style.setProperty("--scroll-ratio", ratio.toFixed(4));
    }

    if (siteHeader) {
      siteHeader.classList.toggle("is-scrolled", scrollTop > 28);
    }

    // Active section indicator
    const checkpoint = scrollTop + window.innerHeight * 0.34;
    let activeId = "";
    for (const sec of sections) {
      if (sec.offsetTop <= checkpoint) {
        activeId = sec.id;
      }
    }

    navLinks.forEach((link) => {
      const target = link.getAttribute("href");
      link.classList.toggle("is-active", target === `#${activeId}`);
    });

    ticking = false;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        window.requestAnimationFrame(updateOnScroll);
        ticking = true;
      }
    },
    { passive: true }
  );
  updateOnScroll();

  /* ------------------------------------------------------------------------
     4. INTERSECTION OBSERVER — STAGGERED SCROLL REVEALS
     ------------------------------------------------------------------------ */
  const revealElements = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.05,
        rootMargin: "0px 0px -20px 0px"
      }
    );

    revealElements.forEach((el) => revealObserver.observe(el));
  } else {
    revealElements.forEach((el) => el.classList.add("is-visible"));
  }

  /* ------------------------------------------------------------------------
     5. POINTER INTERACTIONS: 3D HERO STAGE, SPOTLIGHT CARDS & MAGNETIC BTNS
     ------------------------------------------------------------------------ */
  if (!prefersReducedMotion && window.matchMedia("(pointer: fine)").matches) {
    // 3D Hero Portrait Tilt
    const heroStage = document.getElementById("hero-stage");
    if (heroStage) {
      heroStage.addEventListener("pointermove", (e) => {
        const rect = heroStage.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        heroStage.style.setProperty("--stage-ry", `${(nx * 13).toFixed(2)}deg`);
        heroStage.style.setProperty("--stage-rx", `${(-ny * 11).toFixed(2)}deg`);
      });

      heroStage.addEventListener("pointerleave", () => {
        heroStage.style.setProperty("--stage-ry", "0deg");
        heroStage.style.setProperty("--stage-rx", "0deg");
      });
    }

    // Spotlight Cards Cursor Coordinates
    document.querySelectorAll(".spotlight-card").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${(e.clientX - rect.left).toFixed(1)}px`);
        card.style.setProperty("--my", `${(e.clientY - rect.top).toFixed(1)}px`);
      });
    });

    // Subtle Magnetic Pull on Primary/Secondary Buttons
    document.querySelectorAll(".btn-magnetic").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const rect = btn.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
        btn.style.setProperty("--mag-x", `${dx.toFixed(1)}px`);
        btn.style.setProperty("--mag-y", `${dy.toFixed(1)}px`);
      });

      btn.addEventListener("pointerleave", () => {
        btn.style.setProperty("--mag-x", "0px");
        btn.style.setProperty("--mag-y", "0px");
      });
    });
  }

  /* ------------------------------------------------------------------------
     6. INTERACTIVE SKILL CATEGORY FILTER
     ------------------------------------------------------------------------ */
  const filterBtns = document.querySelectorAll(".filter-btn");
  const skillCards = document.querySelectorAll(".skill-card");

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const category = btn.getAttribute("data-filter");

      filterBtns.forEach((b) => {
        const isCurrent = b === btn;
        b.classList.toggle("is-active", isCurrent);
        b.setAttribute("aria-selected", String(isCurrent));
      });

      skillCards.forEach((card) => {
        const cardCat = card.getAttribute("data-category");
        const match = category === "all" || cardCat === category;

        card.classList.remove("is-filtering-in");
        if (match) {
          card.classList.remove("is-filtered-out");
          // Trigger reflow for smooth CSS pop-in
          void card.offsetWidth;
          card.classList.add("is-filtering-in");
        } else {
          card.classList.add("is-filtered-out");
        }
      });
    });
  });

  /* ------------------------------------------------------------------------
     7. KINETIC COMPETENCIES ACCORDION MEMORY
     ------------------------------------------------------------------------ */
  const compPanels = document.querySelectorAll(".comp-panel");
  const activatePanel = (target) => {
    compPanels.forEach((panel) => {
      panel.classList.toggle("is-expanded", panel === target);
    });
  };

  compPanels.forEach((panel) => {
    panel.addEventListener("pointerenter", () => activatePanel(panel));
    panel.addEventListener("focus", () => activatePanel(panel));
    panel.addEventListener("click", () => activatePanel(panel));
  });

  /* ------------------------------------------------------------------------
     8. TERMINAL REPLAY BUTTON
     ------------------------------------------------------------------------ */
  const replayBtn = document.getElementById("btn-replay-terminal");
  const terminalCard = document.getElementById("terminal-card");

  if (replayBtn && terminalCard) {
    replayBtn.addEventListener("click", () => {
      terminalCard.classList.remove("is-visible", "is-replaying");
      void terminalCard.offsetWidth;
      terminalCard.classList.add("is-replaying");
    });
  }

  /* ------------------------------------------------------------------------
     9. ONE-CLICK EMAIL COPY & BACK TO TOP
     ------------------------------------------------------------------------ */
  const copyBtn = document.getElementById("btn-copy-email");
  if (copyBtn) {
    let copyTimer = null;
    copyBtn.addEventListener("click", async () => {
      const email = copyBtn.getAttribute("data-copy") || "jiglesiasolloqui@gmail.com";
      try {
        await navigator.clipboard.writeText(email);
      } catch {
        const temp = document.createElement("textarea");
        temp.value = email;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand("copy");
        temp.remove();
      }

      copyBtn.textContent = "Copiado ✓";
      copyBtn.classList.add("is-copied");
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        copyBtn.textContent = "Copiar";
        copyBtn.classList.remove("is-copied");
      }, 2200);
    });
  }

  const backTopBtn = document.getElementById("btn-back-top");
  if (backTopBtn) {
    backTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
    });
  }
})();

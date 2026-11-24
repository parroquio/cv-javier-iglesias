/**
 * Javier Iglesias Olloqui — Interactive Animated CV
 * Progressive Enhancement: System Theme Detection + View Transitions,
 * Sticky Scrollytelling Scroll-Driven Terminal Typewriter,
 * Scroll Reveals, 3D Tilt, Spotlight Cards, Skill Filters & Copy-to-Clipboard.
 */
(() => {
  const root = document.documentElement;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
     1. THEME MANAGEMENT (SYSTEM DEFAULT + LIVE OS SYNC + VIEW TRANSITION)
     ------------------------------------------------------------------------ */
  const THEME_KEY = "cv-javier-theme";
  const themeBtn = document.getElementById("btn-theme-toggle");
  const systemLightQuery = window.matchMedia("(prefers-color-scheme: light)");

  const getSavedTheme = () => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved === "light" || saved === "dark" ? saved : null;
    } catch {
      return null;
    }
  };

  const applyTheme = (theme, persist = false) => {
    root.setAttribute("data-theme", theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", theme === "light" ? "#f8f5ef" : "#0c0f12");
    }
    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch {
        /* Ignore storage restrictions */
      }
    }
  };

  // Initialize from saved override or system preference
  const initialTheme = getSavedTheme() || (systemLightQuery.matches ? "light" : "dark");
  applyTheme(initialTheme, false);

  // Stay in sync with OS theme changes if user hasn't manually overridden it
  if (systemLightQuery.addEventListener) {
    systemLightQuery.addEventListener("change", (e) => {
      if (!getSavedTheme()) {
        applyTheme(e.matches ? "light" : "dark", false);
      }
    });
  }

  if (themeBtn) {
    themeBtn.addEventListener("click", (event) => {
      const current = root.getAttribute("data-theme") === "light" ? "light" : "dark";
      const next = current === "dark" ? "light" : "dark";

      if (!document.startViewTransition || prefersReducedMotion) {
        applyTheme(next, true);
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
        applyTheme(next, true);
      });

      transition.ready
        .then(() => {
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
        })
        .catch(() => {});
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
     3. STICKY SCROLLYTELLING — SCROLL-DRIVEN TERMINAL TYPEWRITER
     ------------------------------------------------------------------------ */
  const aboutStage = document.getElementById("about-scroll-stage");
  const terminalBody = document.getElementById("terminal-body");
  const terminalFill = document.getElementById("terminal-progress-fill");
  const terminalStatus = document.getElementById("terminal-scroll-status");
  const terminalHint = document.getElementById("terminal-hint");
  const replayBtn = document.getElementById("btn-replay-terminal");

  const TERMINAL_SCRIPT = [
    { type: "cmd", text: "whoami --perfil" },
    { type: "kv", key: "nombre:", val: ' "Javier Iglesias Olloqui"' },
    { type: "kv", key: "ubicacion:", val: ' "Pamplona, Navarra (ES)"' },
    { type: "kv", key: "grado:", val: ' "Ingeniería Informática @ UPNA"' },
    { type: "kv", key: "especialidad_objetivo:", val: ' "Ciberseguridad"' },
    { type: "cmd", text: "ls ./lenguajes-y-herramientas" },
    {
      type: "badges",
      items: ["C / C++", "Rust", "Python", "Dart", "Flutter", "Parallels", "AutoCAD"]
    },
    {
      type: "status",
      cmd: "status --disponibilidad",
      val: " · Listo para nuevos retos"
    }
  ];

  const getLineWeight = (line) => {
    if (line.type === "cmd") return line.text.length;
    if (line.type === "kv") return line.key.length + line.val.length;
    if (line.type === "badges") return line.items.length * 4;
    if (line.type === "status") return line.cmd.length + line.val.length;
    return 0;
  };

  const TOTAL_UNITS = TERMINAL_SCRIPT.reduce((acc, line) => acc + getLineWeight(line), 0);
  let lastRenderedUnits = -1;
  let replayRaf = null;

  const escapeHtml = (str) =>
    str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const renderTerminalAt = (progress) => {
    if (!terminalBody) return;
    const clamped = Math.min(Math.max(progress, 0), 1);
    const units = Math.round(clamped * TOTAL_UNITS);

    if (terminalFill) {
      terminalFill.style.transform = `scaleX(${clamped.toFixed(4)})`;
    }

    const pct = Math.round(clamped * 100);
    if (terminalStatus) {
      terminalStatus.textContent = pct >= 100 ? "Listo · 100%" : `Scroll · ${pct}%`;
    }
    if (terminalHint) {
      if (pct <= 2) {
        terminalHint.textContent = "Desliza hacia abajo para ejecutar el comando";
      } else if (pct < 100) {
        terminalHint.textContent = "Sigue haciendo scroll para escribir...";
      } else {
        terminalHint.textContent = "Comando ejecutado · Continúa bajando";
      }
    }

    if (units === lastRenderedUnits) return;
    lastRenderedUnits = units;

    if (units === 0) {
      terminalBody.innerHTML =
        '<div class="term-line"><span class="term-prompt">➜</span><span class="term-cursor" aria-hidden="true"></span></div>';
      return;
    }

    let remaining = units;
    const htmlParts = [];

    for (let i = 0; i < TERMINAL_SCRIPT.length; i += 1) {
      const line = TERMINAL_SCRIPT[i];
      const weight = getLineWeight(line);
      if (remaining <= 0) break;

      const take = Math.min(remaining, weight);
      const isLastActive = remaining <= weight;
      const cursor = isLastActive ? '<span class="term-cursor" aria-hidden="true"></span>' : "";

      if (line.type === "cmd") {
        const txt = escapeHtml(line.text.slice(0, take));
        htmlParts.push(
          `<div class="term-line"><span class="term-prompt">➜</span><span class="term-cmd">${txt}</span>${cursor}</div>`
        );
      } else if (line.type === "kv") {
        const keyPart = escapeHtml(line.key.slice(0, Math.min(take, line.key.length)));
        const valChars = Math.max(0, take - line.key.length);
        const valPart = escapeHtml(line.val.slice(0, valChars));
        htmlParts.push(
          `<div class="term-line"><span class="term-key">${keyPart}</span><span class="term-val">${valPart}</span>${cursor}</div>`
        );
      } else if (line.type === "badges") {
        const count = Math.min(line.items.length, Math.ceil(take / 4));
        const badges = line.items
          .slice(0, count)
          .map((item) => `<span class="term-badge">${escapeHtml(item)}</span>`)
          .join("");
        htmlParts.push(`<div class="term-line">${badges}${cursor}</div>`);
      } else if (line.type === "status") {
        const cmdPart = escapeHtml(line.cmd.slice(0, Math.min(take, line.cmd.length)));
        const valChars = Math.max(0, take - line.cmd.length);
        const valPart = escapeHtml(line.val.slice(0, valChars));
        htmlParts.push(
          `<div class="term-line"><span class="term-prompt">➜</span><span class="term-cmd">${cmdPart}</span><span class="term-val">${valPart}</span>${cursor}</div>`
        );
      }

      remaining -= weight;
    }

    terminalBody.innerHTML = htmlParts.join("");
  };

  const updateTerminalFromScroll = () => {
    if (!aboutStage || !terminalBody) return;
    if (prefersReducedMotion) {
      renderTerminalAt(1);
      return;
    }
    if (replayRaf !== null) return;

    const rect = aboutStage.getBoundingClientRect();
    const scrollable = aboutStage.offsetHeight - window.innerHeight;

    let progress = 0;
    if (scrollable > 120 && window.innerWidth > 1024) {
      // Desktop sticky scroll pinning: 0 when stage hits top, 1 when stage finishes
      progress = -rect.top / scrollable;
    } else {
      // Mobile / tablet smooth viewport progress fallback
      progress = (window.innerHeight * 0.78 - rect.top) / (window.innerHeight * 0.72);
    }

    renderTerminalAt(progress);
  };

  if (replayBtn && terminalBody) {
    replayBtn.addEventListener("click", () => {
      if (replayRaf !== null) {
        cancelAnimationFrame(replayRaf);
        replayRaf = null;
      }
      lastRenderedUnits = -1;
      const startTime = performance.now();
      const duration = 2200;

      const step = (now) => {
        const t = Math.min((now - startTime) / duration, 1);
        renderTerminalAt(t);
        if (t < 1) {
          replayRaf = requestAnimationFrame(step);
        } else {
          replayRaf = null;
        }
      };
      replayRaf = requestAnimationFrame(step);
    });
  }

  /* ------------------------------------------------------------------------
     4. HEADER STATE, SCROLL PROGRESS FALLBACK & ACTIVE SECTION NAV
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

    // Drive scrollytelling terminal typewriter
    updateTerminalFromScroll();

    ticking = false;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (replayRaf !== null) {
        cancelAnimationFrame(replayRaf);
        replayRaf = null;
      }
      if (!ticking) {
        window.requestAnimationFrame(updateOnScroll);
        ticking = true;
      }
    },
    { passive: true }
  );
  window.addEventListener("resize", updateOnScroll, { passive: true });
  updateOnScroll();

  /* ------------------------------------------------------------------------
     5. INTERSECTION OBSERVER — STAGGERED SCROLL REVEALS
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
     6. POINTER INTERACTIONS: 3D HERO STAGE, SPOTLIGHT CARDS & MAGNETIC BTNS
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
     7. INTERACTIVE SKILL CATEGORY FILTER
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
          void card.offsetWidth;
          card.classList.add("is-filtering-in");
        } else {
          card.classList.add("is-filtered-out");
        }
      });
    });
  });

  /* ------------------------------------------------------------------------
     8. KINETIC COMPETENCIES ACCORDION MEMORY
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

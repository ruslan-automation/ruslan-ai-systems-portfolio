(() => {
  /* 1. Adaptive Fixed Header: hide on scroll down, show on scroll up, flip color on ivory layers */
  const header = document.getElementById("nf-header");
  const navLinks = header ? [...header.querySelectorAll(".nf-nav a[href^='#']")] : [];
  const themedLayers = [...document.querySelectorAll("[data-theme]")];
  const trackedIds = ["directions", "experience", "works", "about", "faq"];
  const trackedSections = trackedIds.map((id) => document.getElementById(id)).filter(Boolean);

  if (header) {
    let lastY = window.scrollY;
    let rafId = null;

    const updateHeader = () => {
      rafId = null;
      const y = window.scrollY;
      const h = header.offsetHeight || 88;
      const probeY = h * 0.5;

      // Scroll-hide / scroll-reveal on desktop only (keep mobile menu button always reachable)
      const isDesktop = window.innerWidth > 960;
      if (isDesktop && y > 140 && y > lastY + 6) {
        header.classList.add("is-hidden");
      } else if (!isDesktop || y < lastY - 4 || y <= 80) {
        header.classList.remove("is-hidden");
      }
      header.classList.toggle("is-scrolled", y > 24);
      lastY = y;

      // Detect whether ivory or dark layer is behind header midpoint
      let onIvory = false;
      for (const layer of themedLayers) {
        const rect = layer.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom > probeY) {
          onIvory = layer.dataset.theme === "ivory";
          break;
        }
      }
      header.classList.toggle("on-ivory", onIvory);

      // Active navigation link sync
      const current = trackedSections.filter((s) => s.getBoundingClientRect().top <= Math.min(h + 180, innerHeight * 0.48)).at(-1);
      const id = current ? current.id : "";
      navLinks.forEach((link) => {
        if (link.hash === `#${id}`) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    };

    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(updateHeader);
    };

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    updateHeader();
  }

  /* 2. Full-Screen Mobile Drawer */
  const burger = document.getElementById("nf-burger");
  const drawer = document.getElementById("nf-drawer");
  const drawerClose = document.getElementById("nf-drawer-close");

  if (burger && drawer && drawerClose) {
    const openDrawer = () => {
      drawer.hidden = false;
      burger.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
      drawerClose.focus();
    };
    const closeDrawer = () => {
      drawer.hidden = true;
      burger.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
    };

    burger.addEventListener("click", openDrawer);
    drawerClose.addEventListener("click", () => {
      closeDrawer();
      burger.focus();
    });
    drawer.addEventListener("click", (event) => {
      if (event.target.closest("a")) closeDrawer();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !drawer.hidden) {
        closeDrawer();
        burger.focus();
      }
    });
    matchMedia("(min-width: 961px)").addEventListener("change", (e) => {
      if (e.matches && !drawer.hidden) closeDrawer();
    });
  }

  /* 3. Hero Video Trigger delegates cleanly to portfolio.js fullscreen modal */
  const heroVideoBtn = document.getElementById("hero-video-open");
  const filmOpen = document.querySelector(".film-open");
  if (heroVideoBtn && filmOpen) {
    heroVideoBtn.addEventListener("click", () => filmOpen.click());
  }

  /* 4. Interactive RAG Document Workbench */
  const ragRoot = document.getElementById("rag-workbench");
  if (ragRoot) {
    const ragData = {
      saturday: {
        status: "Подтверждено регламентом · § 1",
        boundary: false,
        answer: "В субботу курьерская доставка работает с 9:00 до 14:00.",
        meta: "Точный ответ по § 1 без додумывания условий.",
        clause: "clause-1",
      },
      deadline: {
        status: "Подтверждено регламентом · § 2",
        boundary: false,
        answer: "Заказ на субботу нужно подтвердить до пятницы, 16:00.",
        meta: "Условие комплектации взято из § 2.",
        clause: "clause-2",
      },
      sunday: {
        status: "Ответа нет в файле · Перевод менеджеру",
        boundary: true,
        answer: "В регламенте нет доставки в воскресенье — передаю запрос менеджеру.",
        meta: "Защита от выдумок: ассистент не обещает несуществующий интервал.",
        clause: "clause-3",
      },
    };

    const qButtons = [...ragRoot.querySelectorAll("[data-rag-q]")];
    const answerBox = document.getElementById("rag-answer-box");
    const statusPill = document.getElementById("rag-status-pill");
    const answerText = document.getElementById("rag-answer-text");
    const answerMeta = document.getElementById("rag-answer-meta");
    const clauses = [...ragRoot.querySelectorAll("[data-clause]")];

    const selectRag = (key) => {
      const item = ragData[key];
      if (!item) return;
      qButtons.forEach((btn) => btn.setAttribute("aria-pressed", String(btn.dataset.ragQ === key)));
      answerBox.classList.add("is-switching");
      setTimeout(() => {
        statusPill.textContent = item.status;
        statusPill.classList.toggle("is-boundary", item.boundary);
        answerBox.classList.toggle("is-boundary", item.boundary);
        answerText.textContent = item.answer;
        answerMeta.textContent = item.meta;
        answerBox.classList.remove("is-switching");
      }, 110);

      clauses.forEach((cl) => {
        const match = cl.id === item.clause;
        cl.classList.toggle("is-cited", match && !item.boundary);
        cl.classList.toggle("is-missing", match && item.boundary);
      });
    };

    qButtons.forEach((btn) => {
      btn.addEventListener("click", () => selectRag(btn.dataset.ragQ));
    });
  }

  /* 5. Single-Open Neurofam FAQ Accordion */
  const faqItems = [...document.querySelectorAll(".nf-faq-item")];
  faqItems.forEach((item) => {
    const btn = item.querySelector(".nf-faq-trigger");
    const panel = item.querySelector(".nf-faq-panel");
    if (!btn || !panel) return;
    btn.addEventListener("click", () => {
      const willOpen = !item.classList.contains("is-open");
      faqItems.forEach((other) => {
        const oBtn = other.querySelector(".nf-faq-trigger");
        const oPanel = other.querySelector(".nf-faq-panel");
        other.classList.remove("is-open");
        if (oBtn) oBtn.setAttribute("aria-expanded", "false");
        if (oPanel) oPanel.hidden = true;
      });
      if (willOpen) {
        item.classList.add("is-open");
        btn.setAttribute("aria-expanded", "true");
        panel.hidden = false;
      }
    });
  });
})();

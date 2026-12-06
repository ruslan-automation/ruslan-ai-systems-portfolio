(() => {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  /* 1. Adaptive Fixed Header (desktop hide on scroll down, flip color over ivory layers) */
  const header = document.getElementById("nf-header");
  const navLinks = header ? [...header.querySelectorAll(".nf-nav a[href^='#']")] : [];
  const themedLayers = [...document.querySelectorAll("[data-theme]")];
  const trackedIds = ["directions", "experience", "works", "about", "faq"];
  const trackedSections = trackedIds.map((id) => document.getElementById(id)).filter(Boolean);

  /* 2. Scroll-Driven Silhouette Mask Zoom Transition (Section 04) */
  const maskTrack = document.getElementById("scale-transition");
  const maskSticky = document.getElementById("nf-mask-sticky");
  const maskGroup = document.getElementById("nf-mask-group");

  const updateScrollEffects = () => {
    const y = window.scrollY;

    if (header) {
      const h = header.offsetHeight || 88;
      const probeY = h * 0.5;
      const isDesktop = window.innerWidth > 960;

      if (isDesktop && y > 140 && y > lastY + 6) {
        header.classList.add("is-hidden");
      } else if (!isDesktop || y < lastY - 4 || y <= 80) {
        header.classList.remove("is-hidden");
      }
      header.classList.toggle("is-scrolled", y > 24);
      lastY = y;

      let onIvory = false;
      for (const layer of themedLayers) {
        const rect = layer.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom > probeY) {
          onIvory = layer.dataset.theme === "ivory";
          break;
        }
      }
      header.classList.toggle("on-ivory", onIvory);

      const current = trackedSections.filter((s) => s.getBoundingClientRect().top <= Math.min(h + 180, innerHeight * 0.48)).at(-1);
      const id = current ? current.id : "";
      navLinks.forEach((link) => {
        if (link.hash === `#${id}`) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }

    if (maskTrack && maskSticky && maskGroup && !reducedMotion.matches) {
      const rect = maskTrack.getBoundingClientRect();
      const travel = Math.max(1, maskTrack.offsetHeight - window.innerHeight);
      const raw = Math.max(0, Math.min(1, -rect.top / travel));
      // Smooth silhouette expansion (0 -> 0.62) then editorial typography reveal (0.48 -> 0.85)
      const zoomP = Math.min(1, raw / 0.64);
      const scale = 1 + Math.pow(zoomP, 2.15) * 16;
      maskGroup.style.transform = `scale(${scale.toFixed(3)})`;

      const textP = Math.max(0, Math.min(1, (raw - 0.46) / 0.34));
      maskSticky.style.setProperty("--mask-text-opacity", textP.toFixed(3));
      maskSticky.style.setProperty("--mask-text-y", `${((1 - textP) * 26).toFixed(1)}px`);
    }
  };

  let lastY = window.scrollY;
  let scrollRaf = null;
  const scheduleScroll = () => {
    if (!scrollRaf) {
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = null;
        updateScrollEffects();
      });
    }
  };

  window.addEventListener("scroll", scheduleScroll, { passive: true });
  window.addEventListener("resize", scheduleScroll);
  updateScrollEffects();

  /* 3. Ambient Bioluminescent Ember Sprouts & Sparks Canvas (Inside Silhouette Mask) */
  const canvas = document.getElementById("nf-ember-canvas");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    let w = 0;
    let h = 0;
    let visible = false;
    let animId = null;

    const sprouts = [
      { rx: 0.44, ry: 0.86, len: 0.22, sway: 0.9, phase: 0.2, leaf: 1.0 },
      { rx: 0.50, ry: 0.88, len: 0.28, sway: 1.1, phase: 1.4, leaf: 1.25 },
      { rx: 0.55, ry: 0.85, len: 0.21, sway: 0.85, phase: 2.6, leaf: 0.95 },
      { rx: 0.37, ry: 0.90, len: 0.17, sway: 0.75, phase: 3.8, leaf: 0.85 },
      { rx: 0.62, ry: 0.90, len: 0.19, sway: 0.95, phase: 4.5, leaf: 0.9 },
      { rx: 0.48, ry: 0.76, len: 0.15, sway: 1.2, phase: 5.1, leaf: 0.78 },
      { rx: 0.53, ry: 0.75, len: 0.14, sway: 1.0, phase: 0.9, leaf: 0.72 },
      { rx: 0.28, ry: 0.92, len: 0.16, sway: 0.7, phase: 2.0, leaf: 0.8 },
      { rx: 0.72, ry: 0.92, len: 0.18, sway: 0.8, phase: 3.1, leaf: 0.85 },
    ];

    const sparks = Array.from({ length: 42 }, (_, i) => ({
      x: (i * 0.6180339) % 1,
      y: (i * 0.381966 + 0.1) % 1,
      r: 1.2 + (i % 4) * 0.85,
      sp: 0.00018 + (i % 5) * 0.00008,
      drift: (i % 2 ? 1 : -1) * 0.012,
      ph: i * 1.1,
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth || window.innerWidth;
      h = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (now) => {
      const t = now * 0.001;
      // Deep obsidian forest-charcoal backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#0b0908");
      bg.addColorStop(0.55, "#14100d");
      bg.addColorStop(1, "#1e1610");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Warm central ambient ember haze
      const aura = ctx.createRadialGradient(w * 0.5, h * 0.68, 20, w * 0.5, h * 0.64, Math.max(w, h) * 0.55);
      aura.addColorStop(0, "rgba(240, 110, 48, 0.34)");
      aura.addColorStop(0.45, "rgba(180, 74, 24, 0.14)");
      aura.addColorStop(1, "rgba(10, 8, 7, 0)");
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      // Subtle mossy dark hills at bottom
      ctx.fillStyle = "rgba(38, 42, 26, 0.42)";
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 60) {
        const hillY = h * 0.84 + Math.sin(x * 0.006 + 1.2) * 26 + Math.cos(x * 0.015) * 12;
        ctx.lineTo(x, hillY);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Luminous golden-orange bioluminescent sprouts
      sprouts.forEach((s) => {
        const bx = w * s.rx;
        const by = h * s.ry;
        const swayX = Math.sin(t * s.sway + s.phase) * 10;
        const tx = bx + swayX;
        const ty = by - h * s.len;

        // Soft bloom halo at tip
        const glowR = 54 * s.leaf;
        const g = ctx.createRadialGradient(tx, ty, 2, tx, ty, glowR);
        g.addColorStop(0, "rgba(255, 224, 148, 0.85)");
        g.addColorStop(0.35, "rgba(240, 114, 48, 0.42)");
        g.addColorStop(1, "rgba(240, 90, 40, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(tx, ty, glowR, 0, Math.PI * 2);
        ctx.fill();

        // Stem
        ctx.strokeStyle = "rgba(255, 162, 92, 0.65)";
        ctx.lineWidth = 2.2 * s.leaf;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(bx + swayX * 0.4, (by + ty) * 0.5, tx, ty);
        ctx.stroke();

        // Twin glowing petals/leaves
        const drawLeaf = (dir) => {
          ctx.save();
          ctx.translate(tx, ty);
          ctx.rotate(dir * 0.58 + swayX * 0.015);
          const lg = ctx.createLinearGradient(0, 0, dir * 24 * s.leaf, -14 * s.leaf);
          lg.addColorStop(0, "#ffe4a8");
          lg.addColorStop(0.55, "#ff8e47");
          lg.addColorStop(1, "#d94a1c");
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.ellipse(dir * 13 * s.leaf, -6 * s.leaf, 15 * s.leaf, 7.5 * s.leaf, dir * -0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        };
        drawLeaf(-1);
        drawLeaf(1);
      });

      // Rising warm amber bokeh sparks
      sparks.forEach((p) => {
        const py = ((p.y - t * p.sp * 60) % 1 + 1) % 1;
        const px = p.x + Math.sin(t * 0.8 + p.ph) * p.drift;
        const alpha = Math.sin(py * Math.PI) * 0.72;
        ctx.fillStyle = `rgba(255, 198, 128, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px * w, py * h, p.r, 0, Math.PI * 2);
        ctx.fill();
      });

      if (visible && !reducedMotion.matches) {
        animId = requestAnimationFrame(drawFrame);
      }
    };

    resize();
    window.addEventListener("resize", resize);
    drawFrame(1800);

    new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !reducedMotion.matches && !animId) {
          animId = requestAnimationFrame(drawFrame);
        } else if (!visible && animId) {
          cancelAnimationFrame(animId);
          animId = null;
        }
      },
      { threshold: 0.02 },
    ).observe(maskTrack || canvas);
  }

  /* 4. Full-Screen Mobile Drawer */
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

  /* 5. Hero Video Trigger delegates cleanly to portfolio.js fullscreen modal */
  const heroVideoBtn = document.getElementById("hero-video-open");
  const filmOpen = document.querySelector(".film-open");
  if (heroVideoBtn && filmOpen) {
    heroVideoBtn.addEventListener("click", () => filmOpen.click());
  }

  /* 6. Interactive RAG Modal (#rag-dialog) + 3-Question Document Highlighting */
  const ragDialog = document.getElementById("rag-dialog");
  const openRagBtn = document.getElementById("open-rag-modal");
  const closeRagBtn = document.getElementById("rag-modal-close");
  const slabRagTriggers = document.querySelectorAll("[data-open-rag]");

  if (ragDialog && typeof ragDialog.showModal === "function") {
    const openRag = () => {
      ragDialog.showModal();
      document.body.style.overflow = "hidden";
    };
    if (openRagBtn) openRagBtn.addEventListener("click", openRag);
    slabRagTriggers.forEach((el) => el.addEventListener("click", openRag));
    if (closeRagBtn) closeRagBtn.addEventListener("click", () => ragDialog.close());
    ragDialog.addEventListener("click", (event) => {
      const box = ragDialog.getBoundingClientRect();
      if (
        event.target === ragDialog &&
        (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)
      ) {
        ragDialog.close();
      }
    });
    ragDialog.addEventListener("close", () => {
      document.body.style.overflow = "";
      if (openRagBtn) openRagBtn.focus({ preventScroll: true });
    });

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

    const qButtons = [...ragDialog.querySelectorAll("[data-rag-q]")];
    const answerBox = document.getElementById("rag-answer-box");
    const statusPill = document.getElementById("rag-status-pill");
    const answerText = document.getElementById("rag-answer-text");
    const answerMeta = document.getElementById("rag-answer-meta");
    const clauses = [...ragDialog.querySelectorAll("[data-clause]")];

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

  /* 7. Single-Open FAQ Accordion */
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

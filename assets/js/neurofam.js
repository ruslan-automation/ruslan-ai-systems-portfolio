(() => {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  /* 1. Core Elements & Sticky Curtain Stack Metrics */
  const mainEl = document.getElementById("main");
  const footerEl = document.getElementById("contact");
  const header = document.getElementById("nf-header");
  const navLinks = header ? [...header.querySelectorAll(".nf-nav a[href^='#']")] : [];
  const themedLayers = [...document.querySelectorAll("[data-theme]")];
  const curtains = [...document.querySelectorAll(".nf-curtain[data-curtain]")];
  const recedeLayers = [...document.querySelectorAll(".nf-layer[data-stack-recede]")];
  const expandCards = [...document.querySelectorAll("[data-expand-card]")];

  const trackedIds = ["experience", "works", "about", "faq"];
  const trackedSections = trackedIds.map((id) => document.getElementById(id)).filter(Boolean);

  const bentoStage = document.getElementById("nf-bento-stage");
  const fannedStage = document.getElementById("nf-fanned-stage");
  const maskTrack = document.getElementById("scale-transition");
  const maskSticky = document.getElementById("nf-mask-sticky");
  const maskGroup = document.getElementById("nf-mask-group");
  const portalRing = document.getElementById("nf-portal-ring");
  const aboutCinema = document.getElementById("nf-about-cinema");
  const aboutImg = aboutCinema ? aboutCinema.querySelector(".nf-about-cinema-media img") : null;

  let lastY = window.scrollY;
  let portalRevealP = reducedMotion.matches ? 1 : 0;
  let renderFlowFrame = null;

  /* True unstuck document flow coordinates (immune to position:sticky & CSS scale) */
  const layerFlowTop = new Map();

  const getTopLayers = () => {
    const list = mainEl ? [...mainEl.children] : [];
    if (footerEl) list.push(footerEl);
    return list;
  };

  const computeCurtainLayout = () => {
    const vh = window.innerHeight || 900;
    const isDesktop = window.innerWidth > 960;

    curtains.forEach((el) => {
      if (isDesktop && !reducedMotion.matches) {
        const stickyTop = Math.min(0, Math.round(vh - el.offsetHeight));
        el.style.setProperty("--curtain-top", `${stickyTop}px`);
      } else {
        el.style.removeProperty("--curtain-top");
      }
    });

    layerFlowTop.clear();
    let cursor = 0;
    getTopLayers().forEach((layer) => {
      const mt = parseFloat(getComputedStyle(layer).marginTop) || 0;
      cursor += mt;
      layerFlowTop.set(layer, cursor);
      cursor += layer.offsetHeight;
    });
  };

  const offsetWithin = (el, ancestor) => {
    let y = 0;
    let cur = el;
    while (cur && cur !== ancestor) {
      y += cur.offsetTop;
      cur = cur.offsetParent;
    }
    return y;
  };

  const getTrueDocTop = (el) => {
    if (!el) return 0;
    if (el.id === "top") return 0;
    const parentLayer = getTopLayers().find((layer) => layer.contains(el));
    if (!parentLayer || getComputedStyle(parentLayer).position !== "sticky") {
      return el.getBoundingClientRect().top + window.scrollY;
    }
    if (el === parentLayer && layerFlowTop.has(el)) return layerFlowTop.get(el);
    return (layerFlowTop.get(parentLayer) || 0) + offsetWithin(el, parentLayer);
  };

  /* Expose flow offset helper for testing & deep-anchor consistency */
  window.__nfFlowTop = (id) => {
    const el = document.getElementById(id);
    return el ? getTrueDocTop(el) : 0;
  };

  /* Reliable anchor scrolling across sticky curtain layers (both in-page clicks & cross-page URL hashes) */
  const getAnchorDest = (target, id) => {
    computeCurtainLayout();
    if (id === "top") return 0;
    const headerH = header ? header.offsetHeight || 88 : 88;
    if (id === "about") {
      const card = document.getElementById("nf-about-cinema") || target;
      return Math.max(0, Math.round(getTrueDocTop(card) - (headerH + 28)));
    }
    if (id === "faq" || id === "directions" || layerFlowTop.has(target)) {
      return Math.max(0, Math.round(getTrueDocTop(target) - 20));
    }
    if (target.closest("#nf-catalog-list")) {
      return Math.max(0, Math.round(getTrueDocTop(target) - (headerH + 36)));
    }
    return Math.max(0, Math.round(getTrueDocTop(target) - (headerH + 16)));
  };

  const scrollToHashId = (id, smooth) => {
    const target = document.getElementById(id);
    if (!target) return false;
    if (target.hasAttribute("data-reveal")) target.classList.add("is-visible");
    target.querySelectorAll("[data-reveal]").forEach((el) => el.classList.add("is-visible"));
    const dest = getAnchorDest(target, id);
    const useSmooth =
      smooth &&
      !reducedMotion.matches &&
      getComputedStyle(document.documentElement).scrollBehavior !== "auto";
    window.scrollTo({ top: dest, behavior: useSmooth ? "smooth" : "instant" });
    if (!useSmooth) {
      lastY = dest;
      if (header) header.classList.remove("is-hidden");
    }
    return true;
  };

  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute("href");
    if (!hash || hash === "#") return;
    const id = hash.slice(1);
    if (!document.getElementById(id)) return;
    event.preventDefault();
    scrollToHashId(id, true);
    if (history.pushState) {
      history.pushState(null, "", hash);
    }
  });

  /* 2. Scroll-Driven Transitions: Overlap (Наложение) + Expansion (Раскрытие) */
  const updateScrollEffects = () => {
    const y = window.scrollY;
    const vh = window.innerHeight || 900;
    const isDesktop = window.innerWidth > 960;

    if (header) {
      const h = header.offsetHeight || 88;
      const probeY = h * 0.5;

      if (isDesktop && y > 140 && y > lastY + 6) {
        header.classList.add("is-hidden");
      } else if (!isDesktop || y < lastY - 4 || y <= 80) {
        header.classList.remove("is-hidden");
      }
      header.classList.toggle("is-scrolled", y > 24);
      lastY = y;

      // Check from TOPMOST (highest z-index) layer downward so rising sheets flip header accurately
      let onIvory = false;
      for (let i = themedLayers.length - 1; i >= 0; i--) {
        const layer = themedLayers[i];
        const rect = layer.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom > probeY) {
          onIvory = layer.dataset.theme === "ivory";
          break;
        }
      }
      header.classList.toggle("on-ivory", onIvory);

      // Active navigation tracking using true unstuck document flow coordinates
      const probeDocY = y + Math.min(h + 220, vh * 0.45);
      let activeId = "";
      for (const sec of trackedSections) {
        if (getTrueDocTop(sec) <= probeDocY) activeId = sec.id;
      }
      navLinks.forEach((link) => {
        if (link.hash === `#${activeId}`) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }

    if (reducedMotion.matches) return;

    /* 2A. Bento 3+2 Entry Lift */
    if (bentoStage) {
      const bRect = bentoStage.getBoundingClientRect();
      const raw = clamp((vh * 0.96 - bRect.top) / (vh * 0.52), 0, 1);
      if (raw >= 0.995) {
        bentoStage.style.transform = "";
      } else {
        const eased = 1 - Math.pow(1 - raw, 3);
        const ty = (1 - eased) * 26;
        const sc = 0.968 + eased * 0.032;
        bentoStage.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
      }
    }

    /* 2B. Sticky Curtain Overlap Recede (Наложение: pinned layer darkens & inner content recedes without exposing corners) */
    recedeLayers.forEach((layer) => {
      const next = layer.nextElementSibling;
      const inner = layer.querySelector(".nf-container");
      if (!next || !isDesktop) {
        layer.style.setProperty("--recede-veil", "0");
        if (inner && layer.id !== "experience") inner.style.transform = "";
        return;
      }
      const nextTop = next.getBoundingClientRect().top;
      const overlap = clamp((vh - nextTop) / vh, 0, 1);
      layer.style.setProperty("--recede-veil", (overlap * 0.48).toFixed(3));
      // Recede inner container so full-width outer sheet stays edge-to-edge (and skip #experience to preserve sticky video)
      if (inner && layer.id !== "experience" && overlap > 0.01) {
        const sc = 1 - overlap * 0.045;
        const ty = -overlap * 24;
        inner.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
      } else if (inner && layer.id !== "experience") {
        inner.style.transform = "";
      }
    });

    /* 2C. Expanding Showcase & About Cards (Раскрытие + Веер 3D-карточек) */
    expandCards.forEach((card) => {
      if (!isDesktop) {
        card.style.setProperty("--expand-scale", "1");
        return;
      }
      const cRect = card.getBoundingClientRect();
      const raw = clamp((vh * 0.98 - cRect.top) / (vh * 0.66), 0, 1);
      const eased = 1 - Math.pow(1 - raw, 3);
      const sc = 0.91 + eased * 0.09;
      card.style.setProperty("--expand-scale", sc.toFixed(4));

      if (card.id === "rag-workbench" && fannedStage) {
        const fan = 0.48 + eased * 0.52;
        fannedStage.style.setProperty("--slab-fan", fan.toFixed(4));
      }
      if (card.id === "nf-about-cinema" && aboutImg) {
        const zoom = 1.1 - eased * 0.08;
        aboutImg.style.setProperty("--about-zoom", zoom.toFixed(4));
      }
    });

    /* 2D. Concentric Diagonal-Rounded Geometric Portal Zoom (Раскрытие сквозь портал) */
    if (maskTrack && maskSticky && maskGroup) {
      const rect = maskTrack.getBoundingClientRect();
      const travel = Math.max(1, maskTrack.offsetHeight - vh);
      const raw = clamp(-rect.top / travel, 0, 1);

      const zoomP = clamp(raw / 0.42, 0, 1);
      const scale = 1 + Math.pow(zoomP, 2.2) * 14;
      const scaleTf = `scale(${scale.toFixed(3)})`;
      maskGroup.style.transform = scaleTf;

      if (portalRing) {
        portalRing.style.transform = scaleTf;
        portalRing.style.opacity = clamp(1 - zoomP * 2.1, 0, 1).toFixed(3);
      }

      const textP = clamp((raw - 0.04) / 0.24, 0, 1);
      portalRevealP = textP;
      maskSticky.style.setProperty("--mask-text-opacity", textP.toFixed(3));
      maskSticky.style.setProperty("--mask-text-y", `${((1 - textP) * 26).toFixed(1)}px`);
      if (renderFlowFrame) renderFlowFrame();
    }
  };

  let scrollRaf = null;
  const scheduleScroll = () => {
    if (!scrollRaf) {
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = null;
        updateScrollEffects();
      });
    }
  };

  const refreshLayout = () => {
    computeCurtainLayout();
    updateScrollEffects();
  };

  window.addEventListener("scroll", scheduleScroll, { passive: true });
  window.addEventListener("resize", refreshLayout);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(refreshLayout);
  }
  if (typeof ResizeObserver === "function" && mainEl) {
    const ro = new ResizeObserver(refreshLayout);
    ro.observe(mainEl);
  }
  refreshLayout();

  /* Align initial cross-page / cold-load URL hash & address-bar hashchange */
  if (mainEl && mainEl.classList.contains("nf-stack")) {
    if (location.hash.length > 1) {
      const navType = performance.getEntriesByType("navigation")[0]?.type;
      if (navType !== "back_forward") {
        let userWheeled = false;
        const markUserScroll = () => { userWheeled = true; };
        window.addEventListener("wheel", markUserScroll, { once: true, passive: true });
        window.addEventListener("touchmove", markUserScroll, { once: true, passive: true });

        const alignInitialHash = () => {
          if (userWheeled) return;
          const id = decodeURIComponent(location.hash.slice(1));
          if (id) scrollToHashId(id, false);
        };
        requestAnimationFrame(alignInitialHash);
        window.addEventListener(
          "load",
          () => {
            alignInitialHash();
            setTimeout(alignInitialHash, 60);
          },
          { once: true },
        );
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(() => requestAnimationFrame(alignInitialHash));
        }
      }
    }
    window.addEventListener("hashchange", () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (id) scrollToHashId(id, false);
    });
  }

  /* 3. 3D Perspective Electric-Cobalt Data-Flow Highway Canvas (Section 05) */
  const canvas = document.getElementById("nf-ember-canvas");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    let w = 0;
    let h = 0;
    let visible = false;
    let animId = null;

    const streamSpecs = [
      { sx: -0.06, sy: 0.96, c1x: 0.22, c1y: 0.76, c2x: 0.36, c2y: 0.56, width: 2.1, tint: "cobalt" },
      { sx: 0.14,  sy: 1.04, c1x: 0.30, c1y: 0.80, c2x: 0.42, c2y: 0.58, width: 1.7, tint: "cyan" },
      { sx: 0.36,  sy: 1.05, c1x: 0.42, c1y: 0.78, c2x: 0.47, c2y: 0.56, width: 1.5, tint: "cobalt" },
      { sx: 0.66,  sy: 1.05, c1x: 0.61, c1y: 0.78, c2x: 0.56, c2y: 0.56, width: 1.5, tint: "emerald" },
      { sx: 0.88,  sy: 1.04, c1x: 0.73, c1y: 0.80, c2x: 0.61, c2y: 0.58, width: 1.8, tint: "cyan" },
      { sx: 1.06,  sy: 0.95, c1x: 0.80, c1y: 0.74, c2x: 0.66, c2y: 0.55, width: 2.1, tint: "cobalt" },
      { sx: -0.04, sy: 0.22, c1x: 0.20, c1y: 0.30, c2x: 0.36, c2y: 0.40, width: 1.2, tint: "cyan" },
      { sx: 1.04,  sy: 0.20, c1x: 0.82, c1y: 0.28, c2x: 0.66, c2y: 0.40, width: 1.2, tint: "cobalt" },
    ];

    const packets = Array.from({ length: 28 }, (_, i) => ({
      stream: i % streamSpecs.length,
      offset: (i * 0.371) % 1,
      speed: 0.14 + (i % 5) * 0.036,
      size: 2.0 + (i % 3) * 0.9,
      tail: 0.09 + (i % 4) * 0.025,
      emerald: i % 7 === 0,
    }));

    const specks = Array.from({ length: 38 }, (_, i) => ({
      x: (i * 0.6180339) % 1,
      y: (i * 0.381966 + 0.06) % 1,
      r: 0.9 + (i % 4) * 0.75,
      sp: 0.011 + (i % 5) * 0.005,
      drift: (i % 2 ? 1 : -1) * 0.012,
      ph: i * 1.17,
    }));

    const cubicPt = (t, p0, p1, p2, p3) => {
      const m = 1 - t;
      return (
        m * m * m * p0 +
        3 * m * m * t * p1 +
        3 * m * t * t * p2 +
        t * t * t * p3
      );
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth || window.innerWidth;
      h = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    let lastFrameTime = 2400;

    const drawFrame = (now) => {
      lastFrameTime = now;
      const t = now * 0.001;
      const panShift = window.innerWidth > 960 ? portalRevealP * 0.24 : 0;
      const vpX = w * (0.50 + panShift) + Math.sin(t * 0.32) * Math.min(14, w * 0.01);
      const vpY = h * 0.465 + Math.cos(t * 0.25) * 6;

      // 1. Deep Midnight-Sapphire Atmosphere
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#050811");
      bg.addColorStop(0.46, "#091225");
      bg.addColorStop(0.72, "#0c1934");
      bg.addColorStop(1, "#060b16");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // 2. Multi-Layered Electric Cobalt Horizon Glow
      const horizonHalo = ctx.createRadialGradient(vpX, vpY, 8, vpX, vpY, Math.max(w, h) * 0.54);
      horizonHalo.addColorStop(0, "rgba(147, 197, 253, 0.38)");
      horizonHalo.addColorStop(0.18, "rgba(59, 130, 246, 0.32)");
      horizonHalo.addColorStop(0.48, "rgba(37, 99, 235, 0.13)");
      horizonHalo.addColorStop(1, "rgba(5, 8, 17, 0)");
      ctx.fillStyle = horizonHalo;
      ctx.fillRect(0, 0, w, h);

      const beam = ctx.createLinearGradient(0, vpY, w, vpY);
      beam.addColorStop(0, "rgba(59, 130, 246, 0)");
      beam.addColorStop(0.32, "rgba(96, 165, 250, 0.26)");
      beam.addColorStop(0.5, "rgba(224, 242, 254, 0.62)");
      beam.addColorStop(0.68, "rgba(96, 165, 250, 0.26)");
      beam.addColorStop(1, "rgba(59, 130, 246, 0)");
      ctx.fillStyle = beam;
      ctx.fillRect(0, vpY - 1, w, 2);

      // 3. Infinite 3D Perspective Architectural Floor Grid
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, vpY, w, h - vpY);
      ctx.clip();

      const rayCount = 18;
      for (let i = -rayCount; i <= rayCount; i++) {
        const spread = i / rayCount;
        const bx = vpX + spread * w * 1.45;
        const grad = ctx.createLinearGradient(vpX, vpY, bx, h);
        const strength = Math.max(0.04, 0.22 - Math.abs(spread) * 0.14);
        grad.addColorStop(0, "rgba(96, 165, 250, 0)");
        grad.addColorStop(0.28, `rgba(96, 165, 250, ${(strength * 0.7).toFixed(3)})`);
        grad.addColorStop(1, `rgba(59, 130, 246, ${strength.toFixed(3)})`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = i % 3 === 0 ? 1.15 : 0.7;
        ctx.beginPath();
        ctx.moveTo(vpX, vpY);
        ctx.lineTo(bx, h);
        ctx.stroke();
      }

      const depthBands = 14;
      const floorH = h - vpY;
      for (let i = 0; i < depthBands; i++) {
        const z = ((i / depthBands + t * 0.11) % 1);
        const persp = Math.pow(z, 2.35);
        const ly = vpY + persp * floorH;
        const alpha = Math.sin(z * Math.PI) * 0.22 * (0.35 + persp * 0.65);
        ctx.strokeStyle = `rgba(96, 165, 250, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 0.7 + persp * 0.9;
        ctx.beginPath();
        ctx.moveTo(0, ly);
        ctx.lineTo(w, ly);
        ctx.stroke();
      }
      ctx.restore();

      // 4. Sweeping 3D Ribbon Data Streams
      streamSpecs.forEach((s) => {
        const x0 = s.sx * w;
        const y0 = s.sy * h;
        const x1 = s.c1x * w;
        const y1 = s.c1y * h;
        const x2 = s.c2x * w;
        const y2 = s.c2y * h;

        const strokeGrad = ctx.createLinearGradient(x0, y0, vpX, vpY);
        if (s.tint === "emerald") {
          strokeGrad.addColorStop(0, "rgba(16, 185, 129, 0.05)");
          strokeGrad.addColorStop(0.45, "rgba(52, 211, 153, 0.34)");
          strokeGrad.addColorStop(1, "rgba(147, 197, 253, 0.56)");
        } else if (s.tint === "cyan") {
          strokeGrad.addColorStop(0, "rgba(96, 165, 250, 0.04)");
          strokeGrad.addColorStop(0.48, "rgba(96, 165, 250, 0.36)");
          strokeGrad.addColorStop(1, "rgba(224, 242, 254, 0.6)");
        } else {
          strokeGrad.addColorStop(0, "rgba(37, 99, 235, 0.05)");
          strokeGrad.addColorStop(0.48, "rgba(59, 130, 246, 0.42)");
          strokeGrad.addColorStop(1, "rgba(147, 197, 253, 0.58)");
        }

        ctx.strokeStyle = s.tint === "emerald" ? "rgba(16, 185, 129, 0.1)" : "rgba(37, 99, 235, 0.14)";
        ctx.lineWidth = s.width * 4.2;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.bezierCurveTo(x1, y1, x2, y2, vpX, vpY);
        ctx.stroke();

        ctx.strokeStyle = strokeGrad;
        ctx.lineWidth = s.width;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.bezierCurveTo(x1, y1, x2, y2, vpX, vpY);
        ctx.stroke();
      });

      // 5. Luminous High-Speed Data Packets & Comet Trails
      packets.forEach((pk) => {
        const s = streamSpecs[pk.stream];
        const x0 = s.sx * w;
        const y0 = s.sy * h;
        const x1 = s.c1x * w;
        const y1 = s.c1y * h;
        const x2 = s.c2x * w;
        const y2 = s.c2y * h;

        const u = (t * pk.speed + pk.offset) % 1;
        const fade = Math.sin(u * Math.PI);
        if (fade <= 0.02) return;

        const segs = 6;
        let prevX = cubicPt(u, x0, x1, x2, vpX);
        let prevY = cubicPt(u, y0, y1, y2, vpY);
        const headX = prevX;
        const headY = prevY;

        for (let k = 1; k <= segs; k++) {
          const uk = Math.max(0, u - (pk.tail * k) / segs);
          const nx = cubicPt(uk, x0, x1, x2, vpX);
          const ny = cubicPt(uk, y0, y1, y2, vpY);
          const ratio = 1 - k / (segs + 1);
          ctx.strokeStyle = pk.emerald
            ? `rgba(52, 211, 153, ${(fade * ratio * 0.78).toFixed(3)})`
            : `rgba(147, 197, 253, ${(fade * ratio * 0.85).toFixed(3)})`;
          ctx.lineWidth = pk.size * (0.35 + ratio * 0.9);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(nx, ny);
          ctx.stroke();
          prevX = nx;
          prevY = ny;
        }

        const glowR = pk.size * 7;
        const pg = ctx.createRadialGradient(headX, headY, 0.5, headX, headY, glowR);
        pg.addColorStop(0, pk.emerald ? `rgba(167, 243, 208, ${(fade * 0.92).toFixed(2)})` : `rgba(224, 242, 254, ${(fade * 0.95).toFixed(2)})`);
        pg.addColorStop(0.35, pk.emerald ? `rgba(16, 185, 129, ${(fade * 0.45).toFixed(2)})` : `rgba(59, 130, 246, ${(fade * 0.5).toFixed(2)})`);
        pg.addColorStop(1, "rgba(37, 99, 235, 0)");
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(headX, headY, glowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 255, 255, ${(fade * 0.95).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(headX, headY, pk.size * 0.72, 0, Math.PI * 2);
        ctx.fill();
      });

      // 6. Central Horizon Sync Nexus
      const pulse = (t * 0.38) % 1;
      for (let ring = 0; ring < 2; ring++) {
        const rp = (pulse + ring * 0.5) % 1;
        const rr = 14 + rp * 118;
        const ra = (1 - rp) * 0.34;
        ctx.strokeStyle = `rgba(147, 197, 253, ${ra.toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(vpX, vpY, rr, 0, Math.PI * 2);
        ctx.stroke();
      }

      const coreGlow = ctx.createRadialGradient(vpX, vpY, 1, vpX, vpY, 54);
      coreGlow.addColorStop(0, "rgba(255, 255, 255, 0.92)");
      coreGlow.addColorStop(0.22, "rgba(147, 197, 253, 0.72)");
      coreGlow.addColorStop(0.55, "rgba(37, 99, 235, 0.28)");
      coreGlow.addColorStop(1, "rgba(37, 99, 235, 0)");
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(vpX, vpY, 54, 0, Math.PI * 2);
      ctx.fill();

      // 7. Floating Bokeh Specks
      specks.forEach((sp) => {
        const py = ((sp.y - t * sp.sp) % 1 + 1) % 1;
        const px = sp.x + Math.sin(t * 0.65 + sp.ph) * sp.drift;
        const alpha = Math.sin(py * Math.PI) * 0.56;
        ctx.fillStyle = `rgba(191, 219, 254, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px * w, py * h, sp.r, 0, Math.PI * 2);
        ctx.fill();
      });

      if (visible && !reducedMotion.matches) {
        animId = requestAnimationFrame(drawFrame);
      }
    };

    renderFlowFrame = () => {
      if (!animId) drawFrame(lastFrameTime);
    };

    resize();
    window.addEventListener("resize", resize);
    drawFrame(2400);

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
    const setBackgroundInert = (state) => {
      [header, mainEl, footerEl].forEach((el) => {
        if (el) el.inert = state;
      });
    };
    const openDrawer = () => {
      drawer.hidden = false;
      burger.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
      setBackgroundInert(true);
      drawerClose.focus();
    };
    const closeDrawer = () => {
      setBackgroundInert(false);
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

  /* 5. Hero Video Trigger delegates cleanly to portfolio.js fullscreen modal with immediate playback */
  const heroVideoBtn = document.getElementById("hero-video-open");
  const filmOpen = document.querySelector(".film-open");
  if (heroVideoBtn && filmOpen) {
    heroVideoBtn.addEventListener("click", () => {
      filmOpen.dataset.forcePlay = "1";
      filmOpen.click();
    });
  }

  /* 6. Single-Open FAQ Accordion */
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

  /* 7. Catalog 5-Stand Live Hover/Focus Preview (Homepage Section 03) */
  const previewFrame = document.getElementById("nf-cat-preview-frame");
  const previewImg = document.getElementById("nf-cat-preview-img");
  const previewTag = document.getElementById("nf-cat-preview-tag");
  const previewTitle = document.getElementById("nf-cat-preview-title");
  const previewDesc = document.getElementById("nf-cat-preview-desc");
  const previewOpen = document.getElementById("nf-cat-preview-open");
  const previewBot = document.getElementById("nf-cat-preview-bot");
  const catalogRows = [...document.querySelectorAll("#nf-catalog-list .nf-demo-row[data-preview-img]")];
  if (previewImg && catalogRows.length) {
    const preloaded = new Map();
    const warmPreviews = () => {
      catalogRows.forEach((r) => {
        const src = r.dataset.previewImg;
        if (src && !preloaded.has(src)) {
          const img = new Image();
          img.src = src;
          preloaded.set(src, img);
        }
      });
    };
    if (document.readyState === "complete") setTimeout(warmPreviews, 120);
    else window.addEventListener("load", () => setTimeout(warmPreviews, 120), { once: true });

    let activePreviewSrc = previewImg.getAttribute("src") || "";
    const setPreview = (row) => {
      catalogRows.forEach((r) => r.classList.toggle("is-preview-active", r === row));
      const nextSrc = row.dataset.previewImg || "";
      if (nextSrc && activePreviewSrc !== nextSrc) {
        activePreviewSrc = nextSrc;
        const cached = preloaded.get(nextSrc);
        if (cached && cached.complete) {
          previewImg.src = nextSrc;
        } else {
          const loader = cached || new Image();
          loader.onload = () => {
            if (activePreviewSrc === nextSrc) previewImg.src = nextSrc;
          };
          if (!cached) {
            loader.src = nextSrc;
            preloaded.set(nextSrc, loader);
          }
        }
      }
      if (previewTag) previewTag.textContent = row.dataset.previewTag || "";
      if (previewTitle) previewTitle.textContent = row.dataset.previewTitle || "";
      if (previewDesc) previewDesc.textContent = row.dataset.previewDesc || "";
      const rowHref = row.getAttribute("href") || "project-knowledge.html";
      if (previewFrame) previewFrame.setAttribute("href", rowHref);
      if (previewOpen) {
        previewOpen.setAttribute("href", rowHref);
        previewOpen.textContent = row.dataset.previewCta || "Открыть стенд →";
      }
      if (previewBot) {
        const botUrl = row.dataset.previewBot || "";
        if (botUrl) {
          previewBot.hidden = false;
          previewBot.setAttribute("href", botUrl);
          previewBot.textContent = row.dataset.previewBotLabel || "Бот в Telegram ↗";
        } else {
          previewBot.hidden = true;
        }
      }
    };
    catalogRows.forEach((row) => {
      row.addEventListener("mouseenter", () => setPreview(row));
      row.addEventListener("focus", () => setPreview(row));
    });
  }

  /* 8. Collapsible 3-Click Task Matcher (Homepage Footer) */
  const matcherToggle = document.getElementById("nf-matcher-toggle");
  const matcherEl = document.getElementById("nf-matcher");
  if (matcherToggle && matcherEl) {
    const mState = {
      channel: "Telegram / мессенджеры",
      crm: "Битрикс24",
      goal: "Заказы и чистые поля CRM",
    };
    const mTitle = document.getElementById("nf-match-title");
    const mDesc = document.getElementById("nf-match-desc");
    const mCase = document.getElementById("nf-match-case");
    const mTg = document.getElementById("nf-match-tg");

    const updateMatcher = () => {
      let rec = {
        title: "Подбор техники и сделка в Битрикс24",
        desc: "Связка мессенджера с каталогом и Битрикс24: проверка цены и наличия по городу, заполнение полей и бережное обновление действующей сделки.",
        href: "cases.html#experience-retail",
        linkText: "Открыть похожий кейс →",
      };
      if (mState.channel === "Голосовые звонки") {
        rec = {
          title: "Голосовой администратор + запись",
          desc: "Голосовой ассистент проверяет свободные окна по API, фиксирует визит и передаёт расшифровку звонка.",
          href: "project-voice.html",
          linkText: "Послушать голосовой стенд →",
        };
      } else if (mState.goal === "Ответы по документам с цитатой" || mState.crm === "База документов (PDF)") {
        rec = {
          title: "Ответы по документам с точной цитатой",
          desc: "Поиск по регламентам и прайсам с дословной цитатой и ссылкой на пункт документа без додумывания условий.",
          href: "project-knowledge.html",
          linkText: "Смотреть стенд по PDF →",
        };
      } else if (mState.goal === "Онлайн-запись и контроль визитов" || mState.crm === "amoCRM / YCLIENTS") {
        rec = {
          title: "Запись по филиалам и дашборд визитов",
          desc: "Подбор свободных окон в YCLIENTS и веб-дашборд руководителя с учётом реальных визитов и списка «Нужен ответ».",
          href: "project-dashboard.html",
          linkText: "Открыть макет дашборда →",
        };
      } else if (mState.goal === "Рабочее окно для менеджеров" || mState.channel === "Чат на сайте") {
        rec = {
          title: "Веб-панель менеджеров для чата сайта",
          desc: "Очереди обращений, краткая сводка от бота, разграничение прав и остановка автоответов при входе сотрудника.",
          href: "cases.html#experience-panel",
          linkText: "Смотреть кейс веб-панели →",
        };
      } else if (mState.crm === "RetailCRM / каталог") {
        rec = {
          title: "Заказ и оплата в чате · RetailCRM",
          desc: "Подбор по каталогу, пересчёт корзины по API сайта на ходу, выдача ссылки на оплату и передача готового заказа в RetailCRM.",
          href: "cases.html#experience-ecommerce",
          linkText: "Смотреть кейс RetailCRM →",
        };
      }

      if (mTitle) mTitle.textContent = rec.title;
      if (mDesc) mDesc.textContent = rec.desc;
      if (mCase) {
        mCase.href = rec.href;
        mCase.textContent = rec.linkText;
      }
      if (mTg) {
        const msg = `Руслан, добрый день! Подобрал вводную на сайте: канал — ${mState.channel}, система — ${mState.crm}, задача — ${mState.goal}. Хочу обсудить внедрение.`;
        mTg.href = `https://t.me/RuslanFZ?text=${encodeURIComponent(msg)}`;
      }
    };

    matcherToggle.addEventListener("click", () => {
      const opening = matcherEl.hidden;
      matcherEl.hidden = !opening;
      matcherToggle.setAttribute("aria-expanded", String(opening));
      matcherToggle.textContent = opening ? "Свернуть подборщик ↑" : "Подобрать решение за 3 клика ↓";
      computeCurtainLayout();
    });

    matcherEl.querySelectorAll("[data-match-group]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const group = btn.dataset.matchGroup;
        mState[group] = btn.dataset.val;
        matcherEl.querySelectorAll(`[data-match-group="${group}"]`).forEach((b) => {
          b.setAttribute("aria-pressed", String(b === btn));
        });
        updateMatcher();
      });
    });

    updateMatcher();
  }

  /* 9. Smooth Ambient Cobalt Cursor Halo (Desktop fine pointer only) */
  if (matchMedia("(hover: hover) and (pointer: fine)").matches && !reducedMotion.matches) {
    const halo = document.createElement("div");
    halo.className = "nf-cursor-halo";
    halo.setAttribute("aria-hidden", "true");
    document.body.appendChild(halo);

    let hx = -200;
    let hy = -200;
    let haloRaf = null;

    const flushHalo = () => {
      haloRaf = null;
      halo.style.transform = `translate3d(${hx}px, ${hy}px, 0)`;
    };

    window.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
        hx = e.clientX;
        hy = e.clientY;
        halo.classList.add("is-active");
        const interactive = Boolean(e.target && e.target.closest("a, button, summary, [role='button']"));
        halo.classList.toggle("is-hover", interactive);
        if (!haloRaf) haloRaf = requestAnimationFrame(flushHalo);
      },
      { passive: true },
    );

    document.addEventListener("mouseleave", () => {
      halo.classList.remove("is-active");
    });
  }
})();

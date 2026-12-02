(() => {
  const video = document.querySelector("#story-video");
  const pauseButton = document.querySelector("#film-pause");
  const soundButton = document.querySelector("#film-sound");
  const dialog = document.querySelector("#film-dialog");
  const fullFilm = document.querySelector("#full-film");
  const filmOpen = document.querySelector(".film-open");
  const dealDialog = document.querySelector("#deal-dialog");
  const dealOpen = document.querySelector(".deal-open");
  const chapterList = document.querySelector(".film-chapters");
  const chapterNote = document.querySelector("#film-chapter-note");
  const chapterNotes = {
    request: "Клиент пишет модель и память в Telegram — ассистент уточняет только город.",
    catalog: "Сверка с каталогом: проверены наличие и цена именно выбранной комплектации.",
    deal: "Цвет, память и город сохраняются в полях карточки сделки Битрикс24.",
    handoff: "Менеджер принимает диалог с готовым контекстом, а автоответы ставятся на паузу.",
  };
  const chapters = Array.from(chapterList.querySelectorAll("button"), (button) => ({
    button,
    start: Number(button.dataset.start),
    still: Number(button.dataset.still),
  }));
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const narrowFilm = matchMedia("(max-width: 640px)");
  const filmUrl = "media/hero-bitrix-16x9-v11.mp4";
  let userPaused = false;
  let explicitPlayback = false;
  let inView = false;
  let covered = document.getElementById("experience").getBoundingClientRect().top < video.getBoundingClientRect().bottom - 8;
  let playingOnOpen = false;

  const icon = (button, name, label) => {
    button
      .querySelector("use")
      .setAttribute("href", `assets/icons/lucide.svg#${name}`);
    button.setAttribute("aria-label", label);
    button.title = label;
  };
  const playInline = () => {
    if (!video.getAttribute("src")) video.src = filmUrl;
    return video.play().catch(() => {});
  };
  const updatePlayback = () => {
    const paused = video.paused || video.ended;
    icon(
      pauseButton,
      paused ? "play" : "pause",
      paused ? "Воспроизвести видео" : "Приостановить видео",
    );
  };
  const updateChapters = () => {
    const time = video.currentTime;
    chapters.forEach(({ button, start }, index) => {
      const next = chapters[index + 1];
      const end = next?.start ?? video.duration;
      const progress = end > start ? Math.max(0, Math.min(1, (time - start) / (end - start))) : 0;
      button.style.setProperty("--chapter-progress", progress);
      if (time >= start && (!next || time < end)) {
        button.setAttribute("aria-current", "step");
        const nextText = chapterNotes[button.dataset.chapter];
        if (chapterNote && nextText && chapterNote.textContent !== nextText) {
          chapterNote.textContent = nextText;
        }
      } else button.removeAttribute("aria-current");
    });
  };
  const seekInline = (time) => {
    if (!video.getAttribute("src")) {
      video.preload = "auto";
      video.src = filmUrl;
    }
    video.currentTime = time;
    updateChapters();
  };
  chapters.forEach(({ button, start, still }) => {
    button.addEventListener("click", () => seekInline(video.paused ? still : start));
  });
  ["loadedmetadata", "seeked", "timeupdate"].forEach((event) => {
    video.addEventListener(event, updateChapters);
  });
  updateChapters();
  chapterList.hidden = false;
  document.querySelector(".film-controls").hidden = false;
  video.loop = true;
  video.muted = true;
  video.addEventListener("play", updatePlayback);
  video.addEventListener("pause", updatePlayback);
  video.addEventListener("ended", updatePlayback);
  video.addEventListener("error", updatePlayback);
  pauseButton.addEventListener("click", () => {
    if (video.paused) {
      userPaused = false;
      explicitPlayback = true;
      playInline();
    } else {
      userPaused = true;
      video.pause();
    }
  });
  const soundEnabled = () => !video.muted && video.volume > 0;
  video.addEventListener("volumechange", () => {
    const audible = soundEnabled();
    soundButton.setAttribute("aria-pressed", String(audible));
    icon(
      soundButton,
      audible ? "volume-2" : "volume-x",
      audible ? "Выключить звук" : "Включить звук",
    );
  });
  soundButton.addEventListener("click", () => {
    video.muted = soundEnabled();
    if (!video.muted && video.volume === 0) video.volume = 1;
  });
  const reconcilePlayback = () => {
    if (document.hidden || !inView || covered || dialog.open || dealDialog.open) video.pause();
    else if (
      !userPaused &&
      (explicitPlayback || (!motion.matches && !navigator.connection?.saveData))
    )
      playInline();
  };
  new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= 0.1;
      reconcilePlayback();
    },
    { threshold: 0.1 },
  ).observe(video);
  document.addEventListener("visibilitychange", reconcilePlayback);
  video.addEventListener("film-coverage", (event) => {
    covered = event.detail;
    reconcilePlayback();
  });
  motion.addEventListener("change", () => {
    if (motion.matches) {
      explicitPlayback = false;
      video.pause();
    } else reconcilePlayback();
  });

  if (typeof dealDialog.showModal === "function") {
    dealOpen.setAttribute("aria-haspopup", "dialog");
    dealOpen.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      dealDialog.showModal();
      document.body.classList.add("modal-open");
      video.pause();
      const dealChapter = chapters.find(({ button }) => button.dataset.chapter === "deal");
      if (video.getAttribute("src")) seekInline(dealChapter.still);
    });
    dealDialog.addEventListener("click", (event) => {
      const box = dealDialog.getBoundingClientRect();
      if (event.target === dealDialog && (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom)) dealDialog.close();
    });
    dealDialog.addEventListener("close", () => {
      document.body.classList.remove("modal-open");
      dealOpen.focus({ preventScroll: true });
      reconcilePlayback();
    });
  }
  filmOpen.addEventListener("click", () => {
    playingOnOpen = !video.paused;
    video.pause();
    const origin = filmOpen.getBoundingClientRect();
    dialog.showModal();
    document.body.classList.add("modal-open");
    const portrait = narrowFilm.matches;
    const fullUrl = portrait ? "media/hero-bitrix-9x16-v11.mp4" : filmUrl;
    fullFilm.style.aspectRatio = portrait ? "9 / 16" : "16 / 9";
    fullFilm.poster = portrait ? "assets/img/hero-bitrix-portrait-v5.webp" : video.poster;
    fullFilm.preload = "auto";
    if (fullFilm.getAttribute("src") !== fullUrl) fullFilm.src = fullUrl;
    fullFilm.currentTime = video.currentTime;
    fullFilm.muted = video.muted;
    fullFilm.volume = video.volume;
    const rect = dialog.getBoundingClientRect();
    const x = Math.max(0,Math.min(rect.width,origin.left + origin.width/2 - rect.left));
    const y = Math.max(0,Math.min(rect.height,origin.top + origin.height/2 - rect.top));
    dialog.style.setProperty("--iris-x",x+"px");
    dialog.style.setProperty("--iris-y",y+"px");
    dialog.style.setProperty("--iris-radius",Math.ceil(Math.hypot(Math.max(x,rect.width-x),Math.max(y,rect.height-y)))+"px");
    dialog.classList.add("iris-open");
    if (playingOnOpen) fullFilm.play().catch(() => {});
  });
  document
    .querySelector("#film-close")
    .addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    const rect = dialog.getBoundingClientRect();
    if (
      event.target === dialog &&
      (event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom)
    )
      dialog.close();
  });
  dialog.addEventListener("close", () => {
    const resume = !fullFilm.paused && !fullFilm.ended;
    fullFilm.pause();
    dialog.classList.remove("iris-open");
    document.body.classList.remove("modal-open");
    if (fullFilm.readyState >= 1 && (video.getAttribute("src") || fullFilm.currentTime > 0)) {
      seekInline(fullFilm.currentTime);
    }
    video.muted = fullFilm.muted;
    video.volume = fullFilm.volume;
    if (resume !== playingOnOpen) {
      userPaused = !resume;
      if (resume) explicitPlayback = true;
    }
    if (resume) reconcilePlayback();
    filmOpen.focus({ preventScroll: true });
  });

  const menuButton = document.querySelector(".menu-toggle");
  const mobileNav = document.querySelector("#mobile-nav");
  document.querySelector(".site-header").dataset.enhanced = "true";
  const closeMenu = () => {
    mobileNav.hidden = true;
    menuButton.setAttribute("aria-expanded", "false");
    icon(menuButton, "menu", "Открыть меню");
  };
  menuButton.hidden = false;
  menuButton.addEventListener("click", () => {
    const open = mobileNav.hidden;
    mobileNav.hidden = !open;
    menuButton.setAttribute("aria-expanded", String(open));
    icon(
      menuButton,
      open ? "x" : "menu",
      open ? "Закрыть меню" : "Открыть меню",
    );
  });
  mobileNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !mobileNav.hidden) {
      closeMenu();
      menuButton.focus();
    }
  });
  matchMedia("(min-width:641px)").addEventListener("change", (event) => {
    if (event.matches) closeMenu();
  });

  const revealTargets = [...document.querySelectorAll("[data-reveal]")];
  if (!motion.matches) {
    const reveal = (element) => {
      element.classList.add("is-visible");
      revealObserver.unobserve(element);
    };
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) reveal(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" },
    );
    revealTargets.forEach((element) => {
      element.style.setProperty(
        "--reveal-delay",
        `${element.dataset.delay || 0}ms`,
      );
      element.classList.add("reveal-pending");
    });
    requestAnimationFrame(() => {
      revealTargets.forEach((element) => revealObserver.observe(element));
    });
    document.addEventListener("focusin", (event) => {
      const target = event.target.closest(".reveal-pending");
      if (target) reveal(target);
    });
    motion.addEventListener("change", () => {
      if (motion.matches) {
        revealObserver.disconnect();
        revealTargets.forEach((element) =>
          element.classList.remove("reveal-pending"),
        );
      }
    });
  }

  const process = document.querySelector("#process");
  const steps = [...process.querySelectorAll("li")];
  const contact = document.querySelector("#contact");
  let processInView = false;
  let stepIndex = 0;
  let stepTimer = null;
  const showStep = () => {
    steps.forEach((step, index) => {
      step.classList.toggle("is-active", index === stepIndex);
      step.classList.toggle("is-complete", index < stepIndex);
    });
  };
  const reconcileMotion = () => {
    const enabled = !motion.matches && !document.hidden && !dialog.open;
    if (enabled && processInView && stepIndex < steps.length - 1) {
      if (stepTimer === null) {
        stepTimer = setInterval(() => {
          stepIndex += 1;
          showStep();
          if (stepIndex === steps.length - 1) {
            clearInterval(stepTimer);
            stepTimer = null;
          }
        }, 1400);
      }
    } else {
      clearInterval(stepTimer);
      stepTimer = null;
    }
  };
  showStep();
  const motionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.target === process) processInView = entry.isIntersecting;
      });
      reconcileMotion();
    },
    { threshold: 0.15 },
  );
  motionObserver.observe(process);
  document.addEventListener("visibilitychange", reconcileMotion);
  motion.addEventListener("change", reconcileMotion);
  filmOpen.addEventListener("click", reconcileMotion);
  dialog.addEventListener("close", reconcileMotion);
  const copyBtn = document.querySelector("#copy-email");
  if (copyBtn) {
    let copyTimer = null;
    copyBtn.addEventListener("click", async () => {
      const email = copyBtn.dataset.email || "rzaynullin108@gmail.com";
      let copied = false;
      try {
        await navigator.clipboard.writeText(email);
        copied = true;
      } catch {
        const area = document.createElement("textarea");
        area.value = email;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        try { copied = document.execCommand("copy"); } catch {}
        area.remove();
      }
      if (copied) {
        copyBtn.textContent = "Скопировано ✓";
        copyBtn.classList.add("is-copied");
        clearTimeout(copyTimer);
        copyTimer = setTimeout(() => {
          copyBtn.textContent = "Скопировать почту";
          copyBtn.classList.remove("is-copied");
        }, 2200);
      }
    });
  }
  reconcileMotion();
})();

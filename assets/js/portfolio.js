(() => {
  const copyButtons = document.querySelectorAll("[data-copy], #copy-email");
  copyButtons.forEach((btn) => {
    let timer = null;
    const label = btn.querySelector("[aria-live]") || btn;
    const initialLabel = label.textContent.trim();
    btn.addEventListener("click", async () => {
      const value = btn.dataset.copy || btn.dataset.email || "";
      if (!value) return;
      let ok = false;
      try {
        await navigator.clipboard.writeText(value);
        ok = true;
      } catch {
        const area = document.createElement("textarea");
        area.value = value;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        try {
          ok = document.execCommand("copy");
        } catch {}
        area.remove();
      }
      label.textContent = ok ? "Скопировано" : value;
      btn.classList.toggle("is-copied", ok);
      clearTimeout(timer);
      timer = setTimeout(() => {
        label.textContent = initialLabel;
        btn.classList.remove("is-copied");
      }, ok ? 2200 : 8000);
    });
  });

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const revealTargets = [...document.querySelectorAll("[data-reveal]")];
  if (!motion.matches && revealTargets.length) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: "220px 0px 260px 0px" },
    );
    revealTargets.forEach((element) => {
      element.style.setProperty("--reveal-delay", `${element.dataset.delay || 0}ms`);
      element.classList.add("reveal-pending");
    });
    requestAnimationFrame(() => {
      revealTargets.forEach((element) => revealObserver.observe(element));
    });
  }

  const dialog = document.querySelector("#film-dialog");
  if (!dialog) return;

  // The hero and the case share one player. Load the film only on request.
  const video = dialog.querySelector("#full-film");
  const fallback = dialog.querySelector(".film-fallback");
  const chapterList = dialog.querySelector(".film-chapters");
  const chapters = [...chapterList.querySelectorAll("button")].map(button => ({
    button,
    start: Number(button.dataset.start),
    still: Number(button.dataset.still),
  }));

  const updateChapters = () => {
    const time = video.currentTime;
    chapters.forEach(({ button, start }, i) => {
      const end = chapters[i + 1]?.start ?? (video.duration || 32);
      const progress = Math.max(0, Math.min(1, (time - start) / (end - start)));
      button.style.setProperty("--chapter-progress", progress);
      if (time >= start && time < end) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
  };
  video.addEventListener("timeupdate", updateChapters);
  video.addEventListener("seeked", updateChapters);
  chapters.forEach(({ button, start, still }) => {
    button.addEventListener("click", () => {
      video.currentTime = video.paused ? still : start;
      updateChapters();
    });
  });

  video.addEventListener("error", () => {
    fallback.hidden = false;
    video.hidden = chapterList.hidden = true;
  });
  document.querySelectorAll('[aria-controls="film-dialog"]').forEach(opener => {
    opener.addEventListener("click", () => {
      const portrait = matchMedia("(max-width: 640px) and (orientation: portrait)").matches;
      const url = portrait ? "media/hero-bitrix-9x16-v11.mp4" : "media/hero-bitrix-16x9-v11.mp4";
      fallback.hidden = true;
      video.hidden = chapterList.hidden = false;
      fallback.querySelector("a").href = url;
      video.style.aspectRatio = portrait ? "9 / 16" : "16 / 9";
      video.poster = portrait ? "assets/img/hero-bitrix-portrait-v5.webp" : "assets/img/hero-bitrix-landscape-v5.webp";
      if (video.error || video.getAttribute("src") !== url) video.src = url;
      else video.currentTime = 0;
      updateChapters();
      dialog.showModal();
      document.body.classList.add("modal-open");
      video.play().catch(() => {
        if (!dialog.open || video.error || video.muted) return;
        video.muted = true;
        video.play().catch(() => {});
      });
    });
  });

  document.querySelector("#film-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    const rect = dialog.getBoundingClientRect();
    if (
      event.target === dialog &&
      (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)
    ) {
      dialog.close();
    }
  });

  dialog.addEventListener("close", () => {
    video.pause();
    document.body.classList.remove("modal-open");
  });

  const process = document.querySelector("#process");
  if (process) {
    const steps = [...process.querySelectorAll("li")];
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
          }, 1300);
        }
      } else {
        clearInterval(stepTimer);
        stepTimer = null;
      }
    };
    showStep();
    new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.target === process) processInView = entry.isIntersecting;
        });
        reconcileMotion();
      },
      { threshold: 0.15 },
    ).observe(process);
    document.addEventListener("visibilitychange", reconcileMotion);
    motion.addEventListener("change", reconcileMotion);
  }
})();

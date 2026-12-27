(() => {
  const hover = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  let active;

  const offscreen = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting && active?.card === entry.target) active.stop();
    }
  });

  const warmup = new IntersectionObserver(entries => {
    for (const {target: video, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      warmup.unobserve(video);
      if (video.src || navigator.connection?.saveData || matchMedia("(prefers-reduced-motion: reduce)").matches) continue;
      video.preload = "auto";
      video.src = video.dataset.src;
    }
  }, {rootMargin: "360px 0px"});

  for (const card of document.querySelectorAll(".nf-site")) {
    const video = card.querySelector("video");
    const button = card.querySelector("button");
    const title = card.querySelector("h3").textContent;
    const icon = button.querySelector("use");
    let auto = false;

    function sync() {
      const playing = !video.paused;
      const label = playing ? "Пауза" : "Смотреть превью";
      button.title = label;
      button.setAttribute("aria-label", label + ": " + title);
      button.classList.toggle("playing", playing);
      icon.setAttribute("href", "assets/icons/lucide.svg#" + (playing ? "pause" : "play"));
    }

    function stop() {
      video.pause();
      video.classList.remove("has-frame");
      if (video.readyState) video.currentTime = 0;
      if (active?.card === card) active = null;
      auto = false;
    }

    function start(automatic) {
      if (active && active.card !== card) active.stop();
      active = {card, video, stop};
      auto = automatic;
      if (!video.src) video.src = video.dataset.src;
      video.play().catch(error => {
        if (error.name !== "AbortError") stop();
      });
    }

    button.hidden = false;
    button.addEventListener("click", () => {
      auto = false;
      if (video.paused) start(false);
      else video.pause();
    });
    card.addEventListener("pointerenter", event => {
      if (event.pointerType !== "mouse" || !hover.matches || navigator.connection?.saveData) return;
      if (button.matches(":hover") || active?.card === card) return;
      if (!active || active.video.paused) start(true);
    });
    card.addEventListener("pointerleave", () => {
      if (auto) stop();
    });
    video.addEventListener("playing", () => video.classList.add("has-frame"));
    video.addEventListener("play", sync);
    video.addEventListener("pause", sync);
    video.addEventListener("ended", stop);
    video.addEventListener("error", () => {
      stop();
      button.hidden = true;
    });
    offscreen.observe(card);
    if (video.hasAttribute("data-warm")) warmup.observe(video);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) active?.stop();
  });
})();

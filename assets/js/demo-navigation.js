(() => {
  const cards = {
    "project-knowledge.html": "knowledge",
    "project-consultant.html": "consultant",
    "project-questionnaire.html": "quiz",
    "project-voice.html": "voice",
  };
  const pageName = (url) => new URL(url, location.href).pathname.split("/").pop() || "index.html";
  const here = pageName(location.href);
  const gallery = here === "index.html";

  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    if (!link || link.origin !== location.origin || link.target || event.defaultPrevented ||
        event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (gallery && cards[pageName(link.href)] && link.closest("#works")) {
      history.replaceState({ ...history.state, galleryReturnY: scrollY }, "");
    } else if (cards[here] && link.hash === "#" + cards[here] && pageName(link.href) === "index.html") {
      const previous = window.navigation?.entries()[window.navigation.currentEntry.index - 1];
      if (previous?.url && pageName(previous.url) === "index.html" && new URL(previous.url).origin === location.origin) {
        event.preventDefault();
        history.back();
      }
    }
  });

  function restoreGallery() {
    if (gallery && Number.isFinite(history.state?.galleryReturnY)) {
      window.scrollTo({ top: history.state.galleryReturnY, behavior: "instant" });
    }
  }
  addEventListener("pageshow", (event) => {
    if (event.persisted || performance.getEntriesByType("navigation")[0]?.type === "back_forward") restoreGallery();
  });

  function pairCover(transition, otherUrl) {
    if (!transition) return;
    const other = otherUrl && pageName(otherUrl);
    const selector = gallery && cards[other] ? "#" + cards[other] + " .project-cover"
      : cards[here] && other === "index.html" ? ".knowledge-film" : null;
    const cover = selector && document.querySelector(selector);
    if (!cover || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      transition.skipTransition();
      return;
    }
    cover.style.viewTransitionName = "demo-cover";
    transition.finished.finally(() => cover.style.removeProperty("view-transition-name"));
  }
  addEventListener("pageswap", (event) => pairCover(event.viewTransition, event.activation?.entry?.url));
  addEventListener("pagereveal", (event) => {
    const activation = window.navigation?.activation;
    if (activation?.navigationType === "traverse") restoreGallery();
    pairCover(event.viewTransition, activation?.from?.url);
  });
})();

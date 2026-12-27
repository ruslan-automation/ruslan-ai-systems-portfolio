(() => {
  const cards = {
    "project-dashboard.html": "dashboard",
    "project-knowledge.html": "rag-row",
    "project-consultant.html": "consultant",
    "project-questionnaire.html": "quiz",
  };
  const STORAGE_KEY = "rz_gallery_return_y";
  const pageName = (url) => new URL(url, location.href).pathname.split("/").pop() || "index.html";
  const here = pageName(location.href);
  const gallery = here === "index.html";
  const narrow = matchMedia("(max-width: 640px)");

  function saveScroll(y) {
    try { sessionStorage.setItem(STORAGE_KEY, String(y)); } catch {}
    history.replaceState({ ...history.state, galleryReturnY: y }, "");
  }

  function readSavedScroll() {
    if (Number.isFinite(history.state?.galleryReturnY)) return history.state.galleryReturnY;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw !== null) {
        sessionStorage.removeItem(STORAGE_KEY);
        const parsed = Number(raw);
        if (Number.isFinite(parsed)) return parsed;
      }
    } catch {}
    return null;
  }

  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    if (!link || link.origin !== location.origin || link.target || event.defaultPrevented ||
        event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const targetPage = pageName(link.href);
    if (gallery && cards[targetPage] && (link.closest("#works") || link.closest("#experience") || link.closest("#directions"))) {
      saveScroll(scrollY);
    } else if (cards[here] && link.hash === "#" + cards[here] && targetPage === "index.html") {
      const previous = window.navigation?.entries?.()[window.navigation.currentEntry.index - 1];
      if (previous?.url && pageName(previous.url) === "index.html" && new URL(previous.url).origin === location.origin) {
        event.preventDefault();
        history.back();
      }
    }
  });

  function restoreGallery() {
    if (!gallery) return;
    const saved = readSavedScroll();
    if (saved !== null) {
      window.scrollTo({ top: saved, behavior: "instant" });
    }
  }

  addEventListener("pageshow", (event) => {
    const navType = performance.getEntriesByType("navigation")[0]?.type;
    if (event.persisted || navType === "back_forward") restoreGallery();
  });

  function skipCover(transition) {
    // An intentional skip rejects ready even though navigation succeeds.
    transition.ready.catch((error) => {
      if (error.name !== "AbortError") throw error;
    });
    transition.skipTransition();
  }

  function pairCover(transition, otherUrl) {
    if (!transition) return;
    // Skip cover morph on narrow mobile screens where aspect ratio switches from 16:10 to 9:16
    if (narrow.matches || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      skipCover(transition);
      return;
    }
    const other = otherUrl && pageName(otherUrl);
    const selector = gallery && cards[other] ? "#" + cards[other] + " .project-cover"
      : cards[here] && other === "index.html" ? ".knowledge-film" : null;
    const cover = selector && document.querySelector(selector);
    if (!cover) {
      skipCover(transition);
      return;
    }
    cover.style.viewTransitionName = "demo-cover";
    transition.finished.finally(() => cover.style.removeProperty("view-transition-name"));
  }

  addEventListener("pageswap", (event) => pairCover(event.viewTransition, event.activation?.entry?.url));
  addEventListener("pagereveal", (event) => {
    const activation = window.navigation?.activation;
    if (!activation || activation.navigationType === "traverse" || activation.navigationType === "push") {
      if (gallery && history.state?.galleryReturnY !== undefined && activation?.navigationType === "traverse") {
        restoreGallery();
      }
    }
    pairCover(event.viewTransition, activation?.from?.url);
  });
})();

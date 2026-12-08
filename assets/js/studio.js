(() => {
  const header = document.querySelector(".site-header");
  const stage = document.querySelector(".case-stage");
  const navigation = header ? [...header.querySelectorAll("nav a[href^='#']")] : [];
  const sectionIds = ["experience", "works", "about", "contact"];
  const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);

  /* 1. Instant Interactive Case Tabs (No Scroll-Hijacking) */
  if (stage) {
    const buttons = [...stage.querySelectorAll("[data-case-btn]")];
    const panels = [...stage.querySelectorAll(".case-panel")];

    const activateCase = (targetIndex, updateHash = false) => {
      const index = Math.max(0, Math.min(panels.length - 1, targetIndex));
      buttons.forEach((btn, i) => {
        const selected = i === index;
        btn.setAttribute("aria-selected", String(selected));
        btn.tabIndex = selected ? 0 : -1;
      });
      panels.forEach((panel, i) => {
        const active = i === index;
        if (active) {
          panel.hidden = false;
          panel.classList.remove("is-entering");
          void panel.offsetWidth;
          panel.classList.add("is-entering");
          if (updateHash && panel.id) {
            history.replaceState(null, "", `#${panel.id}`);
          }
        } else {
          panel.hidden = true;
          panel.classList.remove("is-entering");
        }
      });
    };

    buttons.forEach((btn, index) => {
      btn.addEventListener("click", () => activateCase(index, true));
      btn.addEventListener("keydown", (event) => {
        if (event.key === "ArrowDown" || event.key === "ArrowRight") {
          event.preventDefault();
          const next = (index + 1) % buttons.length;
          buttons[next].focus();
          activateCase(next, true);
        } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
          event.preventDefault();
          const prev = (index - 1 + buttons.length) % buttons.length;
          buttons[prev].focus();
          activateCase(prev, true);
        }
      });
    });

    const syncFromHash = () => {
      if (!location.hash) return;
      const idx = panels.findIndex((panel) => `#${panel.id}` === location.hash);
      if (idx >= 0) activateCase(idx, false);
    };

    window.addEventListener("hashchange", syncFromHash);
    syncFromHash();
  }

  /* 2. Header Theme & Active Nav Sync on Scroll */
  if (header && sections.length) {
    let selectedNav = "";
    let scheduled = false;

    const onScroll = () => {
      scheduled = false;
      const headH = header.offsetHeight || 68;
      if (stage) {
        const box = stage.getBoundingClientRect();
        const mid = headH * 0.5;
        header.classList.toggle("over-cases", box.top <= mid && box.bottom > mid);
      }
      const current = sections.filter((s) => s.getBoundingClientRect().top <= Math.min(headH + 160, innerHeight * 0.48)).at(-1);
      const atBottom = document.documentElement.scrollHeight - innerHeight - scrollY < 8;
      const id = (atBottom ? sections.at(-1) : current)?.id || "";
      if (id !== selectedNav) {
        selectedNav = id;
        navigation.forEach((link) => {
          if (link.hash === `#${id}`) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      }
    };

    const schedule = () => {
      if (!scheduled) {
        scheduled = true;
        requestAnimationFrame(onScroll);
      }
    };

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    onScroll();
  }

  /* 3. Interactive RAG Document Workbench */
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
})();

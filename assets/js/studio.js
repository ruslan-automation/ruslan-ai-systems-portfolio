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
        header.classList.toggle("over-cases", box.top <= headH && box.bottom > headH);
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
        meta: "Найдено точное совпадение в п. 1.2 без додумывания условий.",
        clause: "clause-1",
      },
      deadline: {
        status: "Подтверждено регламентом · § 2",
        boundary: false,
        answer: "Чтобы получить заказ в субботу, его нужно подтвердить до пятницы, 16:00.",
        meta: "Связано условие комплектации на складе из п. 2.1.",
        clause: "clause-2",
      },
      sunday: {
        status: "Ответа нет в файле · Перевод менеджеру",
        boundary: true,
        answer: "В регламенте нет доставки по воскресеньям — передаю запрос менеджеру для индивидуального согласования.",
        meta: "Защита от выдумок: модель не обещает несуществующий интервал.",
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

  /* 4. Interactive Operator Chat Panel Workbench */
  const opRoot = document.getElementById("operator-workbench");
  if (opRoot) {
    const dialogs = [
      {
        id: "c1",
        filter: ["all", "unread"],
        title: "Заказ #41820 · Сервиз на 6 персон",
        subtitle: "Чат сайта · Передан ботом 1 мин назад",
        badge: "Непрочитан",
        badgeClass: "op-badge op-badge--unread",
        context: "Сводка от ИИ-ассистента: проверены номер заказа #41820 и телефон владельца. Покупатель просит заменить пункт выдачи в Екатеринбурге до отправки.",
        clientMsg: "Здравствуйте! Успеем поменять ПВЗ на Малышева, 53, пока заказ ещё на складе?",
        botMsg: "Проверил ваш заказ #41820 — он собран, но ещё не передан курьерской службе. Переключаю диалог на менеджера, чтобы внести новый адрес в карточку.",
        managerReply: "Добрый день! Да, успеваем: уже изменил пункт выдачи на ул. Малышева, 53 в заказе #41820. Трек-номер обновится в течение часа.",
      },
      {
        id: "c2",
        filter: ["all", "mine"],
        title: "Подбор бокалов · Хрусталь 450 мл",
        subtitle: "Чат сайта · Ведёт: Руслан (менеджер)",
        badge: "Мои",
        badgeClass: "op-badge",
        context: "Сводка от ИИ-ассистента: показаны 4 набора из каталога Shop-Script в наличии. Клиент просит живое фото упаковки для подарка.",
        clientMsg: "Подскажите, подарочная коробка идёт с ложементом внутри, доедет транспортной компанией?",
        botMsg: "По каталогу в наличии 6 наборов Bohemia 450 мл (6 400 ₽). Передал вопрос менеджеру — пришлём фото упаковки со склада.",
        managerReply: "Прикрепил фото коробки со склада: внутри плотный ложемент под каждый бокал, дополнительно упаковываем в воздушно-пузырьковую плёнку.",
      },
      {
        id: "c3",
        filter: ["all", "mine", "wait"],
        title: "Заказ #41795 · Акт по доставке",
        subtitle: "Чат сайта · Статус: Ждём уточнения",
        badge: "Ждём уточнения",
        badgeClass: "op-badge op-badge--wait",
        context: "Сводка от ИИ-ассистента: получено обращение по сколу одного предмета при доставке. Бот запросил фото и номер заказа, автоответы поставлены на паузу.",
        clientMsg: "Номер заказа #41795, одна тарелка пришла со сколом на краю.",
        botMsg: "Принял обращение по заказу #41795 и поставил автоответы на паузу. Менеджер уже подключился к этой переписке.",
        managerReply: "Проверил заказ #41795. Пришлите, пожалуйста, одно фото коробки со штрихкодом — сегодня же оформим бесплатную досылку целой тарелки.",
      },
    ];

    let activeFilter = "all";
    let activeId = "c1";

    const filterBtns = [...opRoot.querySelectorAll("[data-op-filter]")];
    const queueList = document.getElementById("op-queue");
    const contextEl = document.getElementById("op-context");
    const clientEl = document.getElementById("op-msg-client");
    const botEl = document.getElementById("op-msg-bot");
    const managerEl = document.getElementById("op-msg-manager");
    const simBtn = document.getElementById("op-sim-btn");
    const simStatus = document.getElementById("op-sim-status");

    const renderPanel = () => {
      const visible = dialogs.filter((d) => d.filter.includes(activeFilter));
      if (!visible.some((d) => d.id === activeId) && visible[0]) {
        activeId = visible[0].id;
      }
      queueList.innerHTML = visible
        .map(
          (d) => `
        <li>
          <button type="button" class="op-item" data-op-id="${d.id}" aria-current="${d.id === activeId}">
            <strong>${d.title}</strong>
            <span class="${d.badgeClass}" style="grid-column:auto;">${d.badge}</span>
            <span>${d.subtitle}</span>
          </button>
        </li>`,
        )
        .join("");

      queueList.querySelectorAll("[data-op-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeId = btn.dataset.opId;
          simStatus.textContent = "Идемпотентный ключ отправки активен";
          renderPanel();
        });
      });

      const current = dialogs.find((d) => d.id === activeId) || dialogs[0];
      contextEl.textContent = current.context;
      clientEl.textContent = current.clientMsg;
      botEl.textContent = current.botMsg;
      managerEl.textContent = current.managerReply;
    };

    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFilter = btn.dataset.opFilter;
        filterBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        renderPanel();
      });
    });

    if (simBtn && simStatus) {
      let busy = false;
      simBtn.addEventListener("click", () => {
        if (busy) return;
        busy = true;
        simStatus.style.color = "#b45309";
        simStatus.textContent = "Обрыв сети при ответе → сверка истории чата...";
        setTimeout(() => {
          simStatus.style.color = "#059669";
          simStatus.textContent = "Повтор заблокирован ✓ Сообщение уже в чате — дубль покупателю не ушёл.";
          busy = false;
        }, 650);
      });
    }

    renderPanel();
  }
})();

(() => {
  const section = document.querySelector(".stories");
  if (!section) return;
  const one = selector => section.querySelector(selector);
  const all = selector => [...section.querySelectorAll(selector)];
  const slides = all(".story");
  const tabs = all(".story-tab");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const toggle = one("#story-play");
  const duration = 11000;
  let active = 0;
  let elapsed = 0;
  let playing = !motion.matches;
  let visible = false;
  let frame = 0;
  let lastTime = 0;
  let stage = -1;
  let userChoice = false;
  let question = 0;
  let pending = false;
  let straight = false;
  const animations = [];
  const selected = (list, i) => all(list).forEach((el, n) => el.setAttribute("aria-pressed", n === i));

  // One clock for the visuals and captions, including scroll, pause and replay.
  function animate(element, keys, start = 0, length = 750) {
    if (motion.matches || !element.animate) return;
    const effect = element.animate(keys, {
      duration: length, delay: start, fill: "both", easing: "cubic-bezier(.24,.75,.22,1)"
    });
    effect.pause();
    animations.push(effect);
  }

  function buildMotion() {
    animations.splice(0).forEach(effect => effect.cancel());
    const slide = slides[active];
    const background = slide.querySelector(".story-background");
    if (background) animate(background, [{ transform: "scale(1.09)" }, { transform: "scale(1)" }], 0, duration);
    animate(slide.querySelector(".story-intro"), [
      { opacity: 0, transform: "translateY(17px)" }, { opacity: 1, transform: "none" }
    ]);
    const lift = [{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }];
    if (slide.id === "rag-row") {
      animate(one(".paper-studio"), lift);
      animate(one(".paper-answer"), lift, 200);
      animate(one(".paper-source"), lift, 600);
    } else if (slide.id === "dashboard") {
      animate(one(".report-studio"), lift);
      animate(one(".report-plot svg"), [
        { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }
      ], 350, 1550);
      animate(one(".report-cursor"), [{ opacity: 0 }, { opacity: 1 }], 1350, 500);
      animate(one(".report-detail"), lift, 650);
    } else {
      animate(one(".kitchen-studio"), lift);
      animate(one(".phone-glass"), [
        { opacity: .2 }, { opacity: 1, offset: .35 }, { opacity: .45 }
      ], 100, 2200);
      animate(one(".from-client"), lift, 800, 450);
      animate(one(".phone-update"), lift, 2150, 450);
      animate(one(".phone-reply"), lift, 3480, 450);
    }
  }

  const answers = [
    ["Когда приедет курьер в субботу?", "С 9:00 до 14:00", "В субботу доставка по городу доступна ", "с 9:00 до 14:00."],
    ["Когда подтвердить заказ на субботу?", "До 16:00 пятницы", "Заказы на субботу нужно подтвердить ", "до 16:00 пятницы."],
    ["А в воскресенье доставляете?", "Нет данных", "В документе указаны только будни и суббота. Уточните у менеджера.", ""]
  ];

  function documentSearch(ms) {
    const next = userChoice || motion.matches ? question :
      Math.min(answers.length - 1, Math.floor(ms * answers.length / duration));
    if (next === stage) return;
    stage = next;
    const [prompt, reply, quote, highlighted] = answers[next];
    one("#paper-question").textContent = prompt;
    one("#paper-reply").textContent = reply;
    one("#paper-source").textContent = highlighted ? "Пункт " + (next + 1) : "Нет в документе";
    const mark = document.createElement("mark");
    mark.textContent = highlighted;
    one("#paper-excerpt").replaceChildren(quote, mark);
    one("#paper-page").textContent = "0" + (next + 1);
    one(".paper-track").style.setProperty("--page", next);
  }

  // Test days, oldest first. Both totals and the graph use the same period.
  const activity = [
    [2, 3, 5, 6, 6, 3, 2, 4, 6, 8, 6, 5, 3, 4, 6, 7, 8, 5, 4, 2, 3, 5, 6, 4, 5, 7, 9, 7, 3, 4],
    [0, 1, 1, 2, 2, 1, 1, 2, 3, 4, 2, 2, 0, 1, 2, 3, 3, 1, 1, 0, 1, 3, 2, 1, 2, 3, 4, 2, 1, 2],
    [0, 1, 1, 2, 1, 1, 0, 1, 3, 3, 2, 1, 0, 0, 1, 2, 3, 2, 1, 1, 0, 1, 3, 1, 1, 2, 3, 2, 1, 1]
  ];
  const plot = one(".report-plot");
  const slider = one(".report-plot input");
  const axis = one(".report-axis");
  let period = 30;
  let metric = 1;

  function showDay() {
    const day = +slider.value;
    const value = activity[metric].at(day - period - 1);
    const x = (day - 1) / (period - 1);
    plot.style.setProperty("--at", x * 100 + "%");
    plot.style.setProperty("--point", value / Math.max(...activity[metric].slice(-period)) * 76 + 4 + "%");
    one(".report-cursor span").textContent = value;
    const activeDay = axis.querySelector(".day");
    for (const tick of axis.children) {
      if (tick !== activeDay) tick.hidden = Math.abs(+tick.textContent - day) < period / 13;
    }
    activeDay.textContent = day;
    activeDay.style.left = x * 100 + "%";
    slider.setAttribute("aria-valuetext", "День " + day + ": " + value);
  }

  function drawReport() {
    const rows = activity.map(values => values.slice(-period));
    const totals = rows.map(row => row.reduce((a, b) => a + b));
    all(".report-stats strong").forEach((el, i) => el.textContent = totals[i]);
    selected(".report-stats button", metric);
    selected(".report-period button", period === 7 ? 0 : 1);

    const data = rows[metric];
    const peak = Math.max(...data);
    const step = 480 / (period - 1);
    const y = v => 140 * (.96 - .76 * v / peak);
    // Keep the curve flat at a local extremum, but smooth across rising/falling days.
    const slope = data.map((v, i) => {
      const before = v - data[i - 1], after = data[i + 1] - v;
      return before * after > 0 ? 2 * before * after / (before + after) : 0;
    });
    let path = "M0 " + y(data[0]);
    for (let i = 1; i < period; i++) {
      path += " C" + [
        (i - 2 / 3) * step, y(data[i - 1] + slope[i - 1] / 3),
        (i - 1 / 3) * step, y(data[i] - slope[i] / 3),
        i * step, y(data[i])
      ].join(" ");
    }
    one(".report-line").setAttribute("d", path);
    one(".report-area").setAttribute("d", path + " V140 H0 Z");
    const ticks = period === 7 ? [1, 2, 3, 4, 5, 6, 7] : [1, 5, 10, 15, 20, 25, 30];
    const marker = document.createElement("span");
    marker.className = "day";
    axis.replaceChildren(...ticks.map(day => {
      const label = document.createElement("span");
      label.textContent = day;
      label.style.left = (day - 1) / (period - 1) * 100 + "%";
      return label;
    }), marker);
    slider.max = period;
    slider.value = data.lastIndexOf(peak) + 1;
    slider.setAttribute("aria-label", ["Диалоги", "Записи", "Визиты"][metric] + " по дням");
    showDay();
    const bot = period === 7 ? 6 : 19;
    one(".report-summary").textContent = [
      period === 7 ? "Ждёт ответа: 1" : "Ждут ответа: 3",
      "Записал бот: " + bot + "   ·   Администратор: " + (totals[1] - bot),
      "Состоялось визитов: " + totals[2] + " из " + totals[1]
    ][metric];
  }

  function report(ms) {
    if (stage === -1) drawReport();
    const next = !userChoice && !motion.matches && ms > 6200 ? 1 : Number(pending);
    if (stage === next) return;
    stage = next;
    const detail = one(".report-detail");
    detail.classList.toggle("waiting", !!next);
    detail.title = next ? "Показать состоявшийся визит" : "Показать вопрос без ответа";
    one("#report-text").textContent = next ? "Сколько стоит окрашивание по фото?" : "Можно на уход в четверг после шести?";
    one("#report-journey").textContent = next ? "Ждёт ответа администратора" : "Бот записал на 18:30 · Клиент пришёл";
  }

  function kitchen() {
    if (stage === Number(straight)) return;
    stage = Number(straight);
    selected(".kitchen-choices button", stage);
    one(".story-consultant").classList.toggle("straight", straight);
    one(".kitchen-photo").setAttribute("aria-label", straight ? "Прямая кухня со светлым камнем" : "Угловая кухня с отделкой орехом");
    one("#kitchen-confirmation").textContent = "Обновил заявку. " + (straight ? "Прямая" : "Угловая") + ", 3,4 м, до 220 000 ₽.";
  }

  const draw = { "rag-row": documentSearch, dashboard: report, consultant: kitchen };
  function render() {
    animations.forEach(effect => effect.currentTime = elapsed);
    tabs[active].style.setProperty("--progress", Math.max(.02, elapsed / duration));
    draw[slides[active].id](elapsed);
  }

  function tick(now) {
    frame = 0;
    elapsed = Math.min(duration, elapsed + (lastTime ? now - lastTime : 0));
    lastTime = now;
    render();
    if (elapsed < duration) {
      frame = requestAnimationFrame(tick);
    } else if (userChoice || slides[active].contains(document.activeElement)) {
      playing = false;
      sync();
    } else {
      select((active + 1) % slides.length, false);
    }
  }

  function sync() {
    cancelAnimationFrame(frame);
    lastTime = 0;
    const label = playing ? "Пауза" : elapsed === duration ? "Повторить" : "Продолжить";
    toggle.title = label;
    toggle.setAttribute("aria-label", label);
    toggle.querySelector("use").setAttribute("href", "assets/icons/lucide.svg#" + (playing ? "pause" : "play"));
    if (visible && !document.hidden && playing) frame = requestAnimationFrame(tick);
  }

  function select(index, manual) {
    active = index;
    stage = -1;
    userChoice = manual;
    question = 0;
    pending = straight = false;
    period = 30;
    metric = 1;
    playing = !motion.matches;
    elapsed = playing ? 0 : duration;
    selected(".story-tab", index);
    slides.forEach((slide, i) => {
      slide.classList.toggle("is-current", index === i);
      slide.inert = index !== i;
    });
    buildMotion();
    render();
    sync();
  }

  function jump(index) {
    select(index, true);
    history.replaceState(history.state, "", "#" + slides[index].id);
  }

  function fromHash() {
    const id = location.hash.slice(1);
    const index = slides.findIndex(slide => slide.id === (id === "quiz" ? "consultant" : id));
    select(Math.max(0, index), index >= 0);
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => jump(i));
    tab.addEventListener("keydown", event => {
      if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      const next = (i + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
      tabs[next].focus({ preventScroll: true });
      jump(next);
    });
  });
  function finish() {
    userChoice = true;
    playing = false;
    elapsed = duration;
    render();
    sync();
  }
  all(".paper-select button").forEach((button, i) => button.addEventListener("click", () => {
    question = (stage + (i ? 1 : -1) + answers.length) % answers.length;
    finish();
  }));
  all(".kitchen-choices button").forEach((button, i) => button.addEventListener("click", () => {
    straight = i === 1;
    finish();
  }));
  all(".report-period button").forEach((button, i) => button.addEventListener("click", () => {
    period = i ? 30 : 7;
    drawReport();
    finish();
  }));
  all(".report-stats button").forEach((button, i) => button.addEventListener("click", () => {
    metric = i;
    drawReport();
    finish();
  }));
  one(".report-detail").addEventListener("click", () => {
    pending = stage === 0;
    finish();
  });
  slider.addEventListener("input", () => {
    showDay();
    finish();
  });
  toggle.addEventListener("click", () => {
    if (elapsed === duration) {
      select(active, true);
      if (motion.matches) {
        playing = true;
        elapsed = 0;
        stage = -1;
      }
    } else {
      playing = !playing;
    }
    sync();
  });
  let touch;
  section.addEventListener("touchstart", event => {
    touch = event.touches.length === 1 && event.target !== slider ? event.touches[0] : null;
  }, { passive: true });
  section.addEventListener("touchend", event => {
    if (!touch) return;
    const dx = event.changedTouches[0].clientX - touch.clientX;
    const dy = event.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > 68 && Math.abs(dx) > 2 * Math.abs(dy)) {
      jump((active + (dx > 0 ? -1 : 1) + slides.length) % slides.length);
    }
    touch = null;
  }, { passive: true });

  window.addEventListener("hashchange", fromHash);
  motion.addEventListener("change", fromHash);
  document.addEventListener("visibilitychange", sync);
  fromHash();
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .33;
    sync();
  }, { threshold: [0, .33] });
  observer.observe(section);
})();

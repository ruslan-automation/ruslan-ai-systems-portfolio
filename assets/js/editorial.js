(() => {
  const list = document.querySelector(".work-list");
  if (!list) return;
  const entries = [...list.querySelectorAll(".work-entry")];
  const copies = entries.map(el => el.querySelector(".work-copy"));
  const slip = list.querySelector(".order-slip");
  const replay = list.querySelector(".order-replay");
  const wide = matchMedia("(min-width: 961px) and (min-height: 610px)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let current = -1;
  let frame = 0;

  function show(index) {
    if (index === current) return;
    current = index;
    entries.forEach((entry, i) => entry.classList.toggle("is-active", i === index));
    slip.classList.toggle("play", index === 1 && !reduced.matches);
  }

  function followScroll() {
    frame = 0;
    const target = innerHeight * .52;
    const items = wide.matches ? copies : entries;
    const index = items.findIndex(el => el.getBoundingClientRect().bottom > target);
    show(index < 0 ? copies.length - 1 : index);
  }

  function layout() {
    list.classList.toggle("is-linked", wide.matches);
    replay.hidden = reduced.matches;
    current = -1;
    followScroll();
  }

  window.addEventListener("scroll", () => {
    if (!frame) frame = requestAnimationFrame(followScroll);
  }, { passive: true });
  window.addEventListener("resize", layout);
  reduced.addEventListener("change", layout);
  document.fonts.ready.then(layout);
  layout();

  copies.forEach((copy, i) => {
    copy.addEventListener("focusin", event => {
      if (event.target.matches(":focus-visible")) show(i);
    });
  });
  replay.addEventListener("click", () => {
    slip.classList.add("play");
    for (const effect of slip.getAnimations({ subtree: true })) {
      effect.currentTime = 0;
      effect.play();
    }
  });

  const capacityButtons = list.querySelectorAll(".phone-capacity button");
  const result = list.querySelector(".phone-result");
  capacityButtons.forEach(button => button.addEventListener("click", () => {
    if (button.getAttribute("aria-pressed") === "true") return;
    capacityButtons.forEach(item => item.setAttribute("aria-pressed", item === button));
    const { price, stock } = button.dataset;
    result.querySelector(".phone-price").textContent = Number(price).toLocaleString("ru-RU") + " ₽";
    result.querySelector(".phone-stock").textContent = "В наличии · " + stock + " шт.";
    result.querySelector(".phone-deal b").textContent = button.textContent;
    if (!reduced.matches) {
      result.animate([{ transform: "translateY(4px)", opacity: .45 }, { transform: "none", opacity: 1 }], 260);
    }
  }));

  const chatButtons = list.querySelectorAll(".inbox-queue button");
  chatButtons.forEach(button => button.addEventListener("click", () => {
    chatButtons.forEach(item => {
      item.setAttribute("aria-pressed", item === button);
      document.getElementById(item.getAttribute("aria-controls")).hidden = item !== button;
    });
  }));

  const canvas = document.querySelector(".connect-wave");
  const pen = canvas.getContext("2d");
  if (!pen) return;
  let w, h, light, waveFrame, visible;
  let last = 0;

  function draw(now) {
    const t = reduced.matches ? 0 : now * .00035;
    pen.clearRect(0, 0, w, h);
    pen.strokeStyle = light;
    pen.lineWidth = .85;
    for (let i = 0; i < 48; i++) {
      const k = i / 47;
      const bend = .11 * Math.sin(t + k * 2.2);
      pen.beginPath();
      pen.moveTo(-2, h * (.36 + k * .32 + bend));
      pen.bezierCurveTo(
        w * .14, h * (.05 + bend - k * .1),
        w * .2, h * (1.07 - k * .3),
        w * .5, h * (.72 - k * .1)
      );
      pen.bezierCurveTo(
        w * .78, h * (.68 + k * .74),
        w * .88, h * (.16 + bend - k * .2),
        w + 2, h * (.42 + k * .22 - bend)
      );
      pen.stroke();
    }
  }

  function tick(now) {
    if (now - last >= 1000 / 30) {
      draw(now);
      last = now;
    }
    waveFrame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(waveFrame);
    if (!visible || !w || !h || document.hidden) return;
    draw(performance.now());
    if (!reduced.matches) waveFrame = requestAnimationFrame(tick);
  }

  new ResizeObserver(() => {
    const dpr = Math.min(2, devicePixelRatio);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    light = pen.createLinearGradient(0, 0, w, 0);
    light.addColorStop(0, "#508aff91");
    light.addColorStop(.15, "#3779ff96");
    light.addColorStop(.34, "#336bff00");
    light.addColorStop(.66, "#336bff00");
    light.addColorStop(.85, "#5eacff85");
    light.addColorStop(1, "#3876ffad");
    sync();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(canvas);
  reduced.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
})();

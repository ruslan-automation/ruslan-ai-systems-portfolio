(() => {
  const stage = document.querySelector(".case-stage");
  const panels = Array.from(stage.querySelectorAll(".case-panel"));
  const choices = Array.from(stage.querySelectorAll("[data-case-choice]"));
  const header = document.querySelector(".site-header");
  const landing = document.querySelector(".landing");
  const film = document.getElementById("story-video");
  const contact = document.getElementById("contact");
  const desktop = matchMedia("(min-width:900px) and (min-height:540px) and (prefers-reduced-motion:no-preference)");
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  const navigation = [...header.querySelectorAll("nav a[href^='#']")];
  const sections = ["experience","works","about","contact"].map(id => document.getElementById(id));
  const clamp = (value, low=0, high=1) => Math.max(low, Math.min(high, value));
  let active = -1, selectedNav, covered, scheduled = false;

  function selectPanel(index) {
    if (index === active) return;
    const old = panels[active];
    if (old?.contains(document.activeElement) && index >= 0) choices[index].focus({preventScroll:true});
    active = index;
    panels.forEach((panel, i) => {
      panel.classList.toggle("current", index === i);
      panel.inert = desktop.matches && i !== index;
      if (index === i) choices[i].setAttribute("aria-current","true");
      else choices[i].removeAttribute("aria-current");
    });
  }

  function trackSize() {
    return Math.max(1, stage.offsetHeight - (innerHeight - header.offsetHeight));
  }

  function alignCase(index, behavior) {
    const start = scrollY + stage.getBoundingClientRect().top - header.offsetHeight;
    const target = start + trackSize() * (index + .15) / panels.length;
    window.scrollTo({top:target, behavior});
  }

  function alignHash() {
    const index = panels.findIndex(panel => "#"+panel.id === location.hash);
    if (desktop.matches && index >= 0) alignCase(index, "instant");
  }

  function render() {
    scheduled = false;
    const box = stage.getBoundingClientRect();
    const head = header.offsetHeight;
    const entry = clamp((innerHeight - box.top)/innerHeight);
    const progress = clamp((head - box.top)/trackSize());
    const stageInView = box.top < innerHeight && box.bottom > 0;
    selectPanel(desktop.matches ? Math.min(panels.length-1, Math.floor(progress*panels.length)) : -1);
    if (stageInView && !reduced.matches) {
      stage.style.setProperty("--wall-x", (17 + entry*26 + progress*48)+"%");
      const settle = clamp((innerHeight * .72 - box.top) / (innerHeight * .65));
      const space = Math.min(120, Math.max(0,(innerHeight-head-480)*.32));
      stage.style.setProperty("--case-offset", Math.round(space*settle)+"px");
    }
    if (box.top > -innerHeight && !reduced.matches) landing.style.setProperty("--hero-shift", (-20*entry)+"px");
    header.classList.toggle("over-cases", box.top <= head - 2 && box.bottom > head);
    const nowCovered = box.top < film.getBoundingClientRect().bottom - 8;
    if (nowCovered !== covered) {
      covered = nowCovered;
      film.dispatchEvent(new CustomEvent("film-coverage", {detail:covered}));
    }
    const current = sections.filter(section => section.getBoundingClientRect().top <= Math.min(head+168, innerHeight*.48)).at(-1);
    const last = document.documentElement.scrollHeight-innerHeight-scrollY < 5;
    const id = (last ? contact : current)?.id;
    if (id !== selectedNav) {
      selectedNav = id;
      navigation.forEach(link => {
        if (link.hash === "#"+id) link.setAttribute("aria-current","location");
        else link.removeAttribute("aria-current");
      });
    }
    const footerTop = contact.getBoundingClientRect().top;
    if (!reduced.matches && footerTop < innerHeight) {
      const t = clamp((innerHeight-footerTop)/(Math.min(contact.offsetHeight,innerHeight)*.72));
      const initial = [86,99,119], final = [36,87,197];
      const color = initial.map((n,i) => Math.round(n + (final[i]-n)*t));
      contact.style.setProperty("--footer-accent","rgb("+color.join(" ")+")");
    }
  }

  function schedule() {
    if (!scheduled) { scheduled = true; requestAnimationFrame(render); }
  }
  function layout() {
    stage.classList.toggle("enhanced",desktop.matches);
    if (!desktop.matches) panels.forEach(panel => { panel.inert=false; });
    render();
  }
  choices.forEach((choice,index) => choice.addEventListener("click", event => {
    if (!desktop.matches || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.replaceState(null,"",choice.hash);
    alignCase(index, "smooth");
  }));
  const routeObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => entry.target.closest(".case-panel").classList.toggle("route-visible",entry.isIntersecting));
  }, {threshold:.65, rootMargin:"-65px 0px 0px"});
  stage.querySelectorAll(".case-route").forEach(route => routeObserver.observe(route));
  window.addEventListener("scroll",schedule,{passive:true});
  window.addEventListener("resize",schedule);
  window.addEventListener("hashchange",alignHash);
  desktop.addEventListener("change",layout);
  reduced.addEventListener("change",schedule);
  window.addEventListener("load",alignHash,{once:true});
  layout();
})();

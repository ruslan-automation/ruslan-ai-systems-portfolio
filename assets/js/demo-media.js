(() => {
  const film = document.querySelector(".demo-film");
  const video = film.querySelector("video");
  const frame = film.querySelector("figure");
  const fallback = film.querySelector(".knowledge-film-error");
  document.querySelector(".demo-watch").addEventListener("click", () => {
    const portrait = matchMedia("(max-width: 640px) and (orientation: portrait)").matches;
    const type = portrait ? "portrait" : "landscape";
    const source = video.dataset[type + "Src"];
    frame.classList.toggle("is-portrait", portrait);
    video.poster = video.dataset[type + "Poster"];
    fallback.querySelector("a").href = source;
    fallback.hidden = true;
    if (video.getAttribute("src") !== source) video.src = source;
    audio?.pause();
    film.showModal();
    video.play().catch(() => { fallback.hidden = !video.error; });
  });
  film.querySelector(".demo-close").onclick = () => film.close();
  film.addEventListener("click", e => { if (e.target === film) film.close(); });
  film.addEventListener("close", () => video.pause());
  video.addEventListener("error", () => { fallback.hidden = false; });

  const audio = document.querySelector("#demo audio");
  if (!audio) return;
  const wave = document.querySelector(".demo-wave");
  const bars = Array.from({ length: 44 }, (_, i) => {
    const bar = document.createElement("i");
    bar.style.height = (16 + 77 * Math.abs(Math.sin(i * 3.9) * Math.cos(i * .15))) + "%";
    bar.style.animationDelay = (-i * 83) + "ms";
    wave.append(bar);
    return bar;
  });
  function sync() {
    const ratio = audio.duration ? audio.currentTime / audio.duration : 0;
    bars.forEach((bar, i) => bar.classList.toggle("heard", i / bars.length < ratio));
  }
  audio.addEventListener("timeupdate", sync);
  audio.addEventListener("emptied", sync);
  audio.addEventListener("playing", () => wave.classList.add("sounding"));
  ["pause", "waiting", "ended"].forEach(event => audio.addEventListener(event, () => wave.classList.remove("sounding")));
  document.addEventListener("visibilitychange", () => { if (document.hidden) audio.pause(); });
  window.addEventListener("pagehide", () => audio.pause());
})();

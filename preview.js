// The preview only plays the supplied silent sample. All processing is in the Windows app.
(() => {
  const player = document.querySelector(".preview");
  if (!player) return;
  const video = player.querySelector("video");
  const play = player.querySelector("[data-play]");
  const full = player.querySelector("[data-full]");
  const seek = player.querySelector("input");
  const elapsed = player.querySelector("time");
  const turns = player.querySelector(".turns");
  const transport = player.querySelector(".transport");
  let degrees = 0;

  turns.addEventListener("click", event => {
    const button = event.target.closest("[data-angle]");
    if (!button) return;
    const angle = Number(button.dataset.angle);
    degrees = angle ? degrees + angle : 0;
    const orientation = (degrees % 360 + 360) % 360;
    video.style.transform = "rotate(" + degrees + "deg) scale(" + (orientation % 180 ? 9 / 16 : 1) + ")";
    turns.querySelector("output").textContent = ["Original orientation", "90° right", "180°", "90° left"][orientation / 90];
  });
  turns.hidden = false;
  if (!video.canPlayType("video/mp4")) return;
  const fallback = () => {
    video.controls = true;
    transport.hidden = true;
  };
  const togglePlay = () => {
    if (!video.paused) video.pause();
    else video.play().catch(fallback);
  };
  play.addEventListener("click", togglePlay);
  video.addEventListener("click", () => { if (!video.controls) togglePlay(); });
  video.addEventListener("error", fallback);
  const setPlaying = () => {
    play.classList.toggle("playing", !video.paused);
    play.setAttribute("aria-label", video.paused ? "Play sample" : "Pause sample");
  };
  video.addEventListener("play", setPlaying);
  video.addEventListener("pause", setPlaying);
  function updateTime(seconds) {
    elapsed.textContent = "0:0" + Math.floor(seconds);
    seek.value = seconds;
    seek.style.setProperty("--position", seconds / seek.max * 100 + "%");
  }
  video.addEventListener("timeupdate", () => updateTime(video.currentTime));
  seek.addEventListener("input", () => {
    const next = seek.valueAsNumber;
    if (video.readyState === 0) video.preload = "auto";
    video.currentTime = next;
    updateTime(next);
  });
  full.hidden = !document.fullscreenEnabled;
  full.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await player.requestFullscreen();
    } catch { full.hidden = true; }
  });
  document.addEventListener("fullscreenchange", () => {
    full.setAttribute("aria-label", document.fullscreenElement ? "Exit full screen" : "Enter full screen");
  });
  video.controls = false;
  transport.hidden = false;
  document.addEventListener("visibilitychange", () => { if (document.hidden) video.pause(); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) video.pause(); }).observe(player);
  }
})();

// Keep all screenshots and captions available with JavaScript disabled or in print.
for (const gallery of document.querySelectorAll(".showcase")) {
  const links = [...gallery.querySelectorAll(".shot-nav a")];
  const choose = active => {
    for (const link of links) {
      const selected = link === active;
      link.setAttribute("aria-current", String(selected));
      document.getElementById(link.hash.slice(1)).hidden = !selected;
    }
  };
  for (const link of links) {
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      choose(link);
    });
  }
  const fromHash = () => links.find(link => link.hash === location.hash);
  choose(fromHash() || links[0]);
  window.addEventListener("hashchange", () => { if (fromHash()) choose(fromHash()); });
}

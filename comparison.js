(() => {
  for (const box of document.querySelectorAll("[data-frame-compare]")) {
    const groups = JSON.parse(box.dataset.frameCompare);
    const scene = box.querySelector("[data-scene]");
    const baseline = box.querySelector("[data-baseline]");
    const version = box.querySelector("[data-version]");
    const moment = box.querySelector("[data-moment]");
    const sizes = box.querySelector("[data-sizes]");
    const zoom = box.querySelector("[data-zoom]");
    const slider = box.querySelector("input");
    const readout = box.querySelector(".lab-readout");
    const left = box.querySelector("[data-left]");
    const right = box.querySelector("[data-right]");
    const [source, result] = box.querySelectorAll("img");
    const imageURL = key => "assets/quality/" + key + (moment ? "-" + moment.value : "") + ".png";
    function showSizes(group, option) {
      const [before, after] = [group.bytes, option[3]];
      const max = Math.max(before, after);
      for (const [index, bytes] of [before, after].entries()) {
        const line = sizes.querySelectorAll("[data-size]")[index];
        line.querySelector("span").textContent = bytes.toLocaleString("en-US") + " bytes";
        line.querySelector("i").style.width = 100 * bytes / max + "%";
      }
      const difference = 100 * (after / before - 1);
      sizes.querySelector("[data-difference]").textContent = Math.abs(difference).toFixed(1) + "% " +
        (difference < 0 ? "smaller" : "larger");
      sizes.querySelector("[data-original-file]").href = "assets/quality/" + group.file;
      sizes.querySelector("[data-mp4-file]").href = "assets/quality/" + option[1] + ".mp4";
      box.querySelector(".lab-picture").style.aspectRatio = group.width + " / " + group.height;
      box.querySelector("[data-resolution]").textContent = group.width + " × " + group.height + " · 25 fps";
    }
    let request = 0;
    function split() {
      box.style.setProperty("--split", slider.value + "%");
      slider.setAttribute("aria-valuetext", slider.value + "% left, " + (100 - Number(slider.value)) + "% right");
    }
    function selectScene() {
      const selected = version.selectedIndex;
      const group = groups[scene.selectedIndex];
      if (baseline) {
        const previous = baseline.selectedIndex;
        baseline.replaceChildren(new Option(group.label), ...group.options.map(([label]) => new Option(label)));
        baseline.selectedIndex = previous > 0 && previous <= group.options.length ? previous : 0;
      }
      version.replaceChildren(...group.options.map(([label]) =>
        new Option(sizes ? label.replace(/^MP4 · /, "") : label)));
      if (selected >= 0 && selected < group.options.length) version.selectedIndex = selected;
    }
    async function showFrames() {
      const id = ++request;
      const group = groups[scene.selectedIndex];
      const [baseName, baseKey, baseStats] = group.options[(baseline?.selectedIndex || 0) - 1] || [group.label, group.img, ""];
      const option = group.options[version.selectedIndex];
      const [name, key, caption] = option;
      const pair = [imageURL(baseKey), imageURL(key)];
      box.setAttribute("aria-busy", "true");
      readout.textContent = "Loading frames…";
      try {
        await Promise.all(pair.map(src => {
          const image = new Image();
          image.src = src;
          return image.decode();
        }));
        if (id !== request) return;
        source.src = left.href = pair[0];
        result.src = right.href = pair[1];
        if (sizes) showSizes(group, option);
        source.alt = group.name + " · " + baseName;
        result.alt = group.name + " · " + name;
        box.querySelector("[data-origin]").textContent = baseName;
        box.querySelector("[data-choice]").textContent = name;
        readout.textContent = baseStats ? "Left · " + baseStats + "\nRight · " + caption : caption;
      } catch {
        if (id === request) readout.textContent = "Could not load this pair. The previous comparison is still visible.";
      } finally {
        if (id === request) box.removeAttribute("aria-busy");
      }
    }
    scene.replaceChildren(...groups.map(group => new Option(group.name)));
    const requested = new URLSearchParams(location.search).get("source");
    const initial = groups.findIndex(group => group.id === requested);
    if (initial >= 0) scene.selectedIndex = initial;
    selectScene();
    scene.parentElement.hidden = groups.length === 1;
    version.parentElement.hidden = groups.every(group => group.options.length === 1);
    scene.addEventListener("change", () => { selectScene(); showFrames(); });
    baseline?.addEventListener("change", showFrames);
    version.addEventListener("change", showFrames);
    moment?.addEventListener("change", showFrames);
    zoom.addEventListener("change", () => {
      const [x, y, factor] = zoom.value.split(" ");
      box.classList.toggle("is-zoomed", factor !== "1");
      box.style.setProperty("--origin", x + "% " + y + "%");
      box.style.setProperty("--zoom", factor);
    });
    slider.addEventListener("input", split);
    split();
    box.querySelector(".lab-controls").hidden = false;
    box.querySelector(".lab-help").hidden = false;
    slider.hidden = false;
    if (initial > 0) showFrames();
  }
})();

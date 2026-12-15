(() => {
  const root = document.querySelector(".library");
  if (!root) return;
  const tools = root.querySelector(".guide-tools");
  const search = root.querySelector("#guide-query");
  const format = root.querySelector("#guide-format");
  const codec = root.querySelector("#guide-codec");
  const toggles = [...root.querySelectorAll("[data-category]")];
  const count = root.querySelector("#guide-count");
  const empty = root.querySelector("#guide-empty");
  const reset = root.querySelector("#guide-clear");
  const params = new URLSearchParams(location.search);
  const normalize = value => value.toLowerCase().normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\bh[.\s-]?265\b|\bhev1\b|\bhvc1\b/g, "hevc")
    .replace(/\bh[.\s-]?264\b|\bavc1?\b/g, "h264")
    .replace(/\bac[.\s-]?3\b|\bdolby digital\b/g, "ac3")
    .replace(/\bmotion jpeg\b/g, "mjpeg")
    .replace(/\b(?:no sound|missing audio|missing sound|silent)\b/g, "silent")
    .replace(/\b(mpeg|vp|av|h)[.\s-]+(\d+)/g, "$1$2")
    .replace(/[^\da-z]+/g, " ").trim();
  const extensions = new Set([...format.options].map(option => option.value).filter(Boolean));
  const groups = [...root.querySelectorAll("[data-group]")].map(group => ({
    group,
    entries: [...group.querySelectorAll("a")].map(link => ({
      link,
      formats: link.dataset.formats.split(" "),
      codecs: link.dataset.codecs.split("|"),
      text: normalize([link.querySelector("strong").textContent, link.querySelector("span").lastChild.textContent,
        link.dataset.terms, link.dataset.codecs, link.dataset.formats].join(" "))
    }))
  }));
  let category = toggles.find(b => b.dataset.category === params.get("category"))?.dataset.category || "";
  for (const [field, key] of [[format, "format"], [codec, "codec"]]) {
    field.value = [...field.options].find(opt => normalize(opt.value) === normalize(params.get(key) || ""))?.value || "";
  }
  search.value = params.get("q") || "";
  function update(syncUrl = true) {
    const terms = normalize(search.value).split(" ").filter(term => term && term !== "to");
    let visible = 0;
    for (const { group, entries } of groups) {
      const inCategory = !category || category === group.dataset.group;
      let matches = 0;
      for (const entry of entries) {
        const show = inCategory && (!format.value || entry.formats.includes(format.value))
          && (!codec.value || entry.codecs.includes(codec.value))
          && terms.every(term => extensions.has(term) ? entry.formats.includes(term) : entry.text.includes(term));
        entry.link.hidden = !show;
        if (show) matches++;
      }
      group.hidden = !matches;
      visible += matches;
    }
    toggles.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.category === category)));
    count.textContent = visible + (visible === 1 ? " guide" : " guides");
    empty.hidden = visible !== 0;
    if (syncUrl) {
      const url = new URL(location.href);
      for (const [key, value] of Object.entries({ category, format: format.value, codec: codec.value, q: search.value.trim() })) {
        if (value) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
      if (url.hash.startsWith("#category-")) url.hash = "library";
      history.replaceState(history.state, "", url);
    }
  }
  toggles.forEach(button => button.addEventListener("click", () => {
    category = button.dataset.category;
    update();
  }));
  reset.addEventListener("click", () => {
    search.value = category = format.value = codec.value = "";
    update();
    search.focus();
  });
  search.addEventListener("input", () => update());
  format.addEventListener("change", () => update());
  codec.addEventListener("change", () => update());
  update(false);
  tools.hidden = false;
})();

// Keep support tables and the test matrix readable without scripting.
for (const box of document.querySelectorAll(".lookup")) {
  const grid = box.nextElementSibling;
  const disclosure = grid.matches("details") ? grid : null;
  const search = box.querySelector("input");
  const status = box.querySelector("[role=status]");
  const clear = box.querySelector("button");
  const normalize = value => value.toLowerCase().replace(/[.\-_]/g, "")
    .replace(/\bh265\b/g, "hevc").replace(/\bavc\b/g, "h264");
  const words = value => normalize(value).split(/[^a-z0-9]+/);
  const rows = [...grid.querySelectorAll("tbody tr")].map(row => ({
    row,
    words: words([...row.cells].map(cell => cell.textContent).join(" ")),
    samples: Number(row.querySelector("[data-samples]")?.dataset.samples || 0)
  }));
  let openBeforeSearch;
  const update = () => {
    const query = search.value.trim();
    const terms = normalize(query).split(/\s+/);
    let matches = 0;
    let samples = 0;
    for (const item of rows) {
      const show = terms.every(term => item.words.some(word => word.startsWith(term)));
      item.row.hidden = !show;
      if (show) {
        matches++;
        samples += item.samples;
      }
    }
    if (disclosure) {
      if (query) {
        openBeforeSearch ??= disclosure.open;
        disclosure.open = true;
      } else if (openBeforeSearch !== undefined) {
        disclosure.open = openBeforeSearch;
        openBeforeSearch = undefined;
      }
      disclosure.querySelector("summary").textContent = query
        ? matches + (matches === 1 ? " decoder" : " decoders") : "All " + rows.length + " decoders";
    }
    grid.hidden = !matches;
    clear.hidden = !query;
    status.textContent = !query ? "" : !matches ? "No matches. Try a shorter term."
      : samples ? samples + (samples === 1 ? " test file" : " test files")
      : matches + (matches === 1 ? " match" : " matches");
  };
  search.addEventListener("input", update);
  clear.addEventListener("click", () => {
    search.value = "";
    update();
    search.focus();
  });
  if (disclosure) {
    let openForPrint;
    window.addEventListener("beforeprint", () => {
      openForPrint = disclosure.open;
      disclosure.open = true;
    });
    window.addEventListener("afterprint", () => { disclosure.open = openForPrint; });
  }
  box.hidden = false;
  update();
  window.addEventListener("pageshow", update);
}

// Derive the lookup from the visible tables, so the no-script reference is the source of truth.
// Automatic uses ConversionPlanner.CanCopy, with special handling for explicit HEVC and AV1.
function setupConversionLookup(section) {
  const video = section.querySelector("#source-video");
  const audio = section.querySelector("#source-audio");
  const rotate = section.querySelector("#turn-output");
  const rows = id => [...document.querySelectorAll(id + " tbody tr")].map(
    row => [...row.cells].map(cell => cell.textContent.trim())
  );
  const copy = new Map(rows("#copy").map(([container, picture, sound]) => [
    container, { video: picture.split(", "), audio: sound.split(", ") }
  ]));
  const profiles = rows("#outputs");
  const pcmLE = "signed 16/24-bit little-endian PCM";
  function options(track) {
    return [...new Set([...copy.values()].flatMap(rule => rule[track]))].sort();
  }
  for (const codec of [...options("video"), "Cinepak", "WMV9", "VP7"].sort()) {
    video.add(new Option(codec === "HEVC" ? "HEVC (H.265)" : codec, codec));
  }
  for (const codec of [...options("audio"), "WMA"].sort()) {
    const label = codec === pcmLE ? "PCM 16/24-bit LE" : codec === "PCM" ? "Other PCM" : codec;
    audio.add(new Option(label, codec));
  }
  audio.add(new Option("No audio", ""));
  video.value = "H.264";
  audio.value = "AC-3";
  const tbody = section.querySelector("tbody");
  const status = section.querySelector("[role=status]");
  function trackCell(row, input, output, keep) {
    const cell = row.insertCell();
    if (!input) {
      cell.textContent = "No audio";
      return;
    }
    const action = document.createElement("strong");
    action.textContent = keep ? "Copy" : "Encode";
    if (keep) action.className = "track-copy";
    cell.append(action, " " + (keep ? input : output));
  }
  function update() {
    tbody.replaceChildren();
    for (const [container, encoder, sound] of profiles) {
      const rule = copy.get(container);
      const codec = encoder.split(" (")[0];
      const sameRequired = codec === "HEVC" || codec === "AV1";
      const keepPicture = !rotate.checked && rule.video.includes(video.value)
        && (!sameRequired || video.value === codec);
      const keepAudio = rule.audio.includes(audio.value)
        || (audio.value === pcmLE && rule.audio.includes("PCM"));
      const row = tbody.insertRow();
      const th = document.createElement("th");
      th.scope = "row";
      th.textContent = container === "MP4" ? container + " · " + codec : container;
      row.append(th);
      trackCell(row, video.value, codec, keepPicture);
      trackCell(row, audio.value, sound, keepAudio);
    }
    status.textContent = "Estimates updated for " + video.value + ", " + (audio.value || "no audio")
      + (rotate.checked ? ", with rotation." : ", without rotation.");
  }
  section.addEventListener("change", update);
  window.addEventListener("pageshow", update);
  update();
  section.querySelectorAll("[hidden]").forEach(element => { element.hidden = false; });
}
const lookup = document.querySelector(".format-reference #compare");
if (lookup) setupConversionLookup(lookup);

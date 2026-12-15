(() => {
  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector(".site-nav");
  const header = menuButton?.closest(".site-header");

  // Keep the real column headers for assistive technology. On small screens
  // each wide guide row shows its own labels, drawn from those same headers.
  document.querySelectorAll(".guide-grid table").forEach((table) => {
    const columns = table.tHead?.rows[0]?.cells;
    if (!columns || columns.length < 3) return;
    const rows = Array.from(table.tBodies[0].rows);
    if (rows.some(row => row.cells.length !== columns.length)) return;
    for (const row of rows) {
      for (const cell of row.cells) {
        const label = document.createElement("span");
        label.className = "guide-label";
        label.setAttribute("aria-hidden", "true");
        label.textContent = columns[cell.cellIndex].textContent;
        const value = document.createElement("span");
        value.append(...cell.childNodes);
        cell.append(label, value);
      }
    }
    table.classList.add("guide-stack");
  });

  const closeMenu = (returnFocus = false) => {
    if (!menuButton || !navigation) return;
    if (returnFocus && menuButton.getAttribute("aria-expanded") === "true" &&
        navigation.contains(document.activeElement)) {
      menuButton.focus();
    }
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open navigation");
    navigation.classList.remove("is-open");
    document.body.classList.remove("menu-open");
  };

  if (menuButton && navigation) {
    menuButton.addEventListener("click", () => {
      const isOpen = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!isOpen));
      menuButton.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
      navigation.classList.toggle("is-open", !isOpen);
      document.body.classList.toggle("menu-open", !isOpen);
    });

    navigation.addEventListener("click", (event) => {
      if (event.target.closest("a")) closeMenu();
    });

    header?.addEventListener("focusout", (event) => {
      if (menuButton.getAttribute("aria-expanded") !== "true") return;
      if (event.relatedTarget) {
        if (!header.contains(event.relatedTarget)) closeMenu();
        return;
      }
      // Some browser focus changes omit relatedTarget. Wait for activeElement
      // to settle, and do not treat moving into browser chrome as a page control.
      queueMicrotask(() => {
        if (document.hasFocus() && !header.contains(document.activeElement)) closeMenu();
      });
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 1080) closeMenu();
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu(true);
  });

  let restoreVideo;
  document.querySelectorAll(".video-facade").forEach((facade) => {
    facade.addEventListener("click", () => {
      const id = facade.dataset.videoId;
      if (!id) return;

      const frame = document.createElement("iframe");
      frame.src =
        "https://www.youtube-nocookie.com/embed/" +
        encodeURIComponent(id) +
        "?autoplay=1&rel=0&modestbranding=1";
      frame.title = facade.dataset.videoTitle || "ClipTurn video";
      frame.allow =
        "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.allowFullscreen = true;

      // Stop the other player before starting this one, without loading the YouTube API.
      restoreVideo?.();
      facade.replaceWith(frame);
      restoreVideo = () => frame.replaceWith(facade);
      frame.focus();
    });
  });

  const dialog = document.querySelector("#image-lightbox");
  const stage = dialog?.querySelector(".lightbox-stage");
  const caption = dialog?.querySelector("figcaption");

  if (dialog && stage && caption) {
    let opener;
    let pending;
    for (const trigger of document.querySelectorAll("[data-lightbox]")) {
      trigger.addEventListener("click", async (event) => {
        if (trigger.matches("a") && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
        const preview = trigger.querySelector("img");
        if (!preview || !dialog.showModal) return;
        event.preventDefault();
        opener = trigger;

        // Size the dialog from the declared original dimensions, even on a cold cache.
        const width = Number(preview.getAttribute("width")) || preview.naturalWidth || 1452;
        const height = Number(preview.getAttribute("height")) || preview.naturalHeight || 968;
        dialog.style.setProperty("--shot-width", width + "px");
        dialog.style.setProperty("--shot-ratio", width / height);
        const small = new Image();
        small.alt = preview.alt || trigger.dataset.caption || "ClipTurn screenshot";
        small.src = preview.currentSrc || preview.src;
        stage.replaceChildren(small);
        caption.textContent = trigger.dataset.caption || small.alt;
        dialog.showModal();

        // Keep the preview visible while decoding. A previous request may finish after a new click.
        const full = new Image();
        pending = full;
        full.alt = small.alt;
        full.src = trigger.dataset.lightbox;
        try {
          await full.decode();
          if (pending === full && dialog.open) stage.replaceChildren(full);
        } catch {
          if (pending === full && dialog.open) caption.textContent += " Full-size image unavailable.";
        }
      });
    }
    dialog.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => {
      if (dialog.open) return;
      pending = null;
      stage.replaceChildren();
      opener?.focus({ preventScroll: true });
    });
  }
})();

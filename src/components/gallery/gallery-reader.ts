function enterScreen(source: HTMLElement | undefined, room: HTMLElement): Animation[] {
  if (!source || matchMedia("(prefers-reduced-motion: reduce)").matches) return [];
  const card = source.getBoundingClientRect();
  if (!card.width || card.bottom < 0 || card.top >= innerHeight) return [];
  if (source.getAttribute("href") === "#projects") {
    const viewport = room.getBoundingClientRect();
    const panel = source.closest<HTMLElement>(".section-panel");
    const projected = panel?.closest(".descent[data-world-panels]");
    let start = new DOMMatrix().translate(card.left, card.top).scale(card.width / viewport.width, card.height / viewport.height);
    if (projected && panel) {
      const top = panel.parentElement!.getBoundingClientRect().top;
      start = new DOMMatrix().translate(0, top)
        .multiply(new DOMMatrix(getComputedStyle(panel).transform))
        .scale(panel.offsetWidth / viewport.width, panel.offsetHeight / viewport.height);
    }
    const timing: KeyframeAnimationOptions = { duration: 780, easing: "cubic-bezier(.36,.06,.22,1)", fill: "both" };
    const foil = room.querySelector<HTMLElement>(".showcase-foil")!;
    return [
      room.animate([
        { transformOrigin: "0 0", transform: start.toString(), borderRadius: "4% / 6%" },
        { transformOrigin: "0 0", transform: "none", borderRadius: "0%" },
      ], timing),
      // Cross the printed cover while the thumbnail gives way to the responsive document.
      room.animate([{ opacity: 0 }, { opacity: 1, offset: .29 }, { opacity: 1 }], timing),
      foil.animate([{ opacity: 1 }, { opacity: .85, offset: .22 }, { opacity: 0, offset: .85 }, { opacity: 0 }], timing),
    ];
  }
  const surface = source.closest(".descent[data-world-panels]")?.querySelector("canvas") ?? source;
  const frame = surface.getBoundingClientRect();
  const scale = Math.max(1.65, innerWidth * 1.2 / card.width, innerHeight * 1.2 / card.height);
  const dx = innerWidth / 2 - frame.left - scale * (card.x + card.width / 2 - frame.left);
  const dy = innerHeight / 2 - frame.top - scale * (card.y + card.height / 2 - frame.top);
  const duration = 690;
  return [
    surface.animate([
      { transformOrigin: "0 0", transform: "none" },
      { transformOrigin: "0 0", transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
    ], { duration, easing: "cubic-bezier(.46,.04,.32,1)", fill: "both" }),
    room.animate([
      { opacity: 0, transform: "scale(.97)" },
      { opacity: 0, offset: .24 },
      { opacity: 1, transform: "scale(1)" },
    ], { duration, easing: "ease-in-out", fill: "both" }),
  ];
}

export function mountGalleryReader(scene: HTMLElement) {
  const room = document.querySelector<HTMLDialogElement>("#gallery-room");
  if (!room || typeof room.showModal !== "function") return;
  const reader = room.querySelector<HTMLElement>(".room-surface")!;
  const cases = [...reader.querySelectorAll<HTMLElement>(".client-case")];
  const clientLinks = [...reader.querySelectorAll<HTMLAnchorElement>(".case-index a")];
  const sections = [...reader.querySelectorAll<HTMLElement>("main > section")];
  const cards = [...scene.querySelectorAll<HTMLAnchorElement>(".section-panel a")];
  const descent = scene.querySelector<HTMLElement>(".descent")!;
  const back = room.querySelector<HTMLButtonElement>(".gallery-return")!;
  room.close();
  const title = scene.querySelector(".gallery-role");
  title?.setAttribute("role", "heading");
  title?.setAttribute("aria-level", "1");
  const sectionFor = (id: string) => {
    const target = document.getElementById(id);
    return sections.find(section => section === target || (target && section.contains(target)));
  };
  const cardFor = (section: HTMLElement) => cards.find(card => card.hash === "#" + section.id);
  const originalScroll = { top: window.scrollY };
  let returnTo: HTMLAnchorElement | undefined;
  let openedFromGallery = false;
  let transition: Animation[] = [];
  let leaving = false;
  function clearTransition() {
    for (const animation of transition) animation.cancel();
    transition = [];
  }
  // After rotation the projected card no longer occupies the original rectangle.
  window.addEventListener("resize", clearTransition);
  let pendingTouch: HTMLAnchorElement | null = null;

  function show(hash: string, source?: HTMLAnchorElement) {
    const target = document.getElementById(hash.slice(1));
    const section = sectionFor(hash.slice(1));
    if (!section || !target) {
      if (room!.open) {
        clearTransition();
        room!.close();
        scene.inert = false;
        scene.removeAttribute("aria-hidden");
        descent.removeAttribute("data-reading");
        if (openedFromGallery) window.scrollTo({ top: originalScroll.top, behavior: "instant" });
        else returnTo?.closest(".screen-stop")?.scrollIntoView({ block: "center", behavior: "instant" });
        returnTo?.focus({ preventScroll: true });
      }
      return;
    }
    const switchingClient = room!.open && room!.dataset.screen === "experience" && target.matches(".client-case");
    room!.dataset.screen = section.id;
    room!.setAttribute("aria-labelledby", section.getAttribute("aria-labelledby")!);
    for (const sibling of sections) sibling.hidden = sibling !== section;
    if (section.id === "experience") {
      const selectedCase = target.closest<HTMLElement>(".client-case") ?? cases[0];
      for (const item of cases) item.hidden = item !== selectedCase;
      for (const link of clientLinks) {
        if (link.hash === "#" + selectedCase.id) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      }
    }
    if (!room!.open) {
      originalScroll.top = scrollY;
      openedFromGallery = Boolean(source);
      returnTo = source ?? cardFor(section);
      descent.setAttribute("data-reading", "");
      room!.showModal();
      scene.inert = true;
      scene.setAttribute("aria-hidden", "true");
      back.focus({ preventScroll: true });
      transition = enterScreen(source, room!);
    }
    if (!switchingClient) room!.scrollTo({ top: 0, behavior: "instant" });
    if (target !== section && (!switchingClient || window.matchMedia("(max-width: 640px)").matches)) {
      target.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }

  async function leave() {
    if (leaving) return;
    leaving = true;
    if (transition.length && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (room!.dataset.screen === "projects") room!.scrollTo({ top: 0, behavior: "instant" });
      for (const animation of transition) animation.reverse();
      await Promise.allSettled(transition.map(animation => animation.finished));
    }
    leaving = false;
    if (!room!.open) return;
    if (history.state?.portfolioRoom) history.back();
    else {
      history.replaceState(history.state, "", location.pathname + location.search);
      show("");
    }
  }
  function preview(card: HTMLAnchorElement | null) {
    for (const link of cards) {
      if (link.hasAttribute("data-preview") === (link === card)) continue;
      link.toggleAttribute("data-preview", link === card);
      // The mobile poster and the live glass share a single camera take.
      if (link === card) link.dataset.previewStart = String(performance.now());
      else delete link.dataset.previewStart;
    }
  }
  let pointer = "";
  scene.addEventListener("pointerdown", event => { pointer = event.pointerType; });
  for (const link of cards) {
    link.addEventListener("pointerenter", event => { if (event.pointerType !== "touch") preview(link); });
    link.addEventListener("pointerleave", event => { if (event.pointerType !== "touch") preview(null); });
    link.addEventListener("focus", () => { if (link.matches(":focus-visible")) preview(link); });
    link.addEventListener("blur", () => preview(null));
  }
  window.addEventListener("scroll", () => {
    if (pendingTouch) { pendingTouch = null; preview(null); }
  }, { passive: true });
  document.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a") : null;
    if (!link || link.origin !== location.origin || link.pathname !== location.pathname) return;
    const hash = link.hash === "#main-content" ? "#profile" : link.hash;
    if (!sectionFor(hash.slice(1))) return;
    event.preventDefault();
    const card = cards.includes(link) ? link : undefined;
    if (card && pointer === "touch" && event.detail > 0 && pendingTouch !== card) {
      pendingTouch = card;
      preview(card);
      return;
    }
    pendingTouch = null;
    pointer = "";
    if (location.hash !== hash) {
      if (room.open) history.replaceState(history.state, "", hash);
      else history.pushState({ portfolioRoom: true }, "", hash);
    }
    const focusMovesWithContent = room.open && !!link.closest(".screen-sheet") && !link.closest(".case-index");
    show(hash, card);
    if (focusMovesWithContent) {
      const destination = document.getElementById(hash.slice(1));
      const heading = destination?.querySelector<HTMLElement>("h1, h2, h3");
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    }
  });
  back.addEventListener("click", leave);
  room.addEventListener("cancel", event => { event.preventDefault(); leave(); });
  window.addEventListener("hashchange", () => show(location.hash));
  show(location.hash);
}

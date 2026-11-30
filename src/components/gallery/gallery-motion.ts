import { mobileSpineMedia, positionHandoffPoster, previewModelPath } from "./spine-preview";
import type { startSpine } from "./spine-renderer";

export function mountSpine(canvas: HTMLCanvasElement) {
  const host = canvas?.closest<HTMLElement>(".descent");
  if (!canvas || !host || !window.ResizeObserver || !window.IntersectionObserver) return;
  const stops = [...host.querySelectorAll<HTMLElement>(".screen-stop")];
  const navbar = document.querySelector<HTMLElement>(".strates-header");
  const sequence = host.parentElement;
  const hasOpening = !!sequence?.querySelector(":scope > .trefoil-opening");
  function maskClosed() {
    const phase = hasOpening ? sequence?.getAttribute("data-trefoil-handoff") : null;
    return phase != null && phase !== "reveal";
  }
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  const posterMedia = window.matchMedia(
    "(max-width: 730px) and (orientation: portrait) and (prefers-reduced-motion: no-preference)",
  );
  let controller = new AbortController();
  let scene: Awaited<ReturnType<typeof startSpine>> = null;
  let active = false,
    frame = 0,
    pose: number | undefined,
    last = 0;
  let covered = maskClosed(),
    primed = false,
    loadStarted = false,
    nativeFallback = false,
    nearby = false,
    loadTimer = 0,
    idleJob = 0;
  let approach: IntersectionObserver | undefined;
  let previewPreload: HTMLLinkElement | undefined;
  let reading = host.hasAttribute("data-reading");
  function canDraw() {
    // Prime one complete frame under the mask before the first edge of the gallery appears.
    return (covered ? !primed : active) && !document.hidden && !reading;
  }
  function request() {
    if ((scene || (posterMedia.matches && !nativeFallback)) && canDraw() && !frame)
      frame = requestAnimationFrame(draw);
  }
  let lastSpatial: boolean | undefined;
  let dirty = true,
    goal = 0;
  let viewport: { rect: DOMRect; safeTop: number } | undefined;
  let panelPivot = 0,
    reflectionTime = 0,
    pointerX = 0,
    lightX = 0;
  function moveLight(event: PointerEvent) {
    if (event.pointerType === "mouse" && active && !media.matches) {
      pointerX = (event.clientX / window.innerWidth) * 2 - 1;
    }
  }
  function centerLight() {
    pointerX = 0;
  }
  function invalidate() {
    dirty = true;
    request();
  }
  function draw(now: number) {
    frame = 0;
    if (!canvas || !host || !canDraw()) return;
    const spatial = !media.matches;
    const layoutChanged = dirty || spatial !== lastSpatial;
    // Only the lighting changes at rest. Avoid reprojecting cards or updating the spine.
    if (
      spatial &&
      !layoutChanged &&
      pose === goal &&
      panelPivot === 0 &&
      now - last < 1000 / 24
    ) {
      request();
      return;
    }
    const elapsed = last ? Math.min(80, now - last) : 0;
    const dt = Math.min(32, elapsed);
    last = now;
    if (layoutChanged) {
      lastSpatial = spatial;
      dirty = false;
      host.toggleAttribute("data-world-panels", spatial && !!scene);
      const rect = canvas.getBoundingClientRect();
      const safeTop = (navbar?.getBoundingClientRect().bottom ?? 0) + 18;
      host.style.setProperty("--panel-safe-top", safeTop + "px");
      viewport = { rect, safeTop };
      const mid = rect.height / 2;
      let previous = host.getBoundingClientRect().top + mid,
        progress = 0;
      for (const stop of stops) {
        const bounds = stop.getBoundingClientRect(),
          center = bounds.top + bounds.height / 2;
        progress += Math.max(0, Math.min(1, (mid - previous) / Math.max(1, center - previous)));
        previous = center;
      }
      goal = spatial ? progress : Math.round(progress);
    }
    if (!viewport || !viewport.rect.width || !viewport.rect.height) return;
    const previousPose = pose ?? goal;
    pose = spatial ? previousPose + (goal - previousPose) * (1 - Math.exp(-dt / 70)) : goal;
    if (Math.abs(pose - goal) < 0.0008) pose = goal;
    const previousPivot = panelPivot;
    if (!scene) {
      if (posterMedia.matches && !nativeFallback) positionHandoffPoster(host, pose);
      else host.removeAttribute("data-handoff-poster");
      if (pose !== goal) request();
      return;
    }
    if (spatial) {
      const velocity = elapsed ? ((pose - previousPose) * 1000) / elapsed : 0;
      // A small yaw about the panel's own centre trails the turn and settles to its exact bearing.
      const targetPivot = -0.065 * Math.tanh(velocity);
      panelPivot += (targetPivot - panelPivot) * (1 - Math.exp(-elapsed / 130));
      if (pose === goal && Math.abs(panelPivot) < 0.00015) panelPivot = 0;
      reflectionTime += elapsed / 1000;
      lightX += (pointerX - lightX) * (1 - Math.exp(-elapsed / 220));
      scene.reflection.set(
        0.082 * Math.sin(reflectionTime * 0.56) + 0.06 * lightX,
        0.034 * Math.sin(reflectionTime * 0.39),
      );
    } else {
      panelPivot = 0;
      scene.reflection.set(0, 0);
    }
    // Negative Y yaw is clockwise viewed from above. A given scroll pose always has the same heading.
    const rotation = -1.55 * pose;
    if (layoutChanged || previousPose !== pose || previousPivot !== panelPivot) {
      scene.draw(
        viewport.rect.width,
        viewport.rect.height,
        pose,
        spatial ? viewport : undefined,
        rotation,
        panelPivot,
      );
      host.dataset["scene"] = "ready";
      host.removeAttribute("data-handoff-poster");
    } else {
      scene.render();
    }
    primed = true;
    if (spatial) request();
  }
  function pageHidden(event: PageTransitionEvent) {
    // Reloads discard the document. History navigation may restore this same scene.
    if (!event.persisted) controller.abort();
  }
  function visibilityChanged() {
    last = 0;
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else {
      if (nearby || !hasOpening) void load();
      else scheduleIdleLoad();
      invalidate();
    }
  }
  function cancelScheduledLoad() {
    clearTimeout(loadTimer);
    loadTimer = 0;
    if (idleJob) window.cancelIdleCallback(idleJob);
    idleJob = 0;
  }
  function scheduleIdleLoad() {
    if (loadStarted || loadTimer || idleJob || document.hidden || (posterMedia.matches && !nearby)) return;
    // Give the 2.65 s emblem entrance the GPU first. Scrolling toward the gallery overrides the timer.
    loadTimer = window.setTimeout(() => {
      loadTimer = 0;
      if (typeof window.requestIdleCallback === "function") {
        idleJob = window.requestIdleCallback(
          () => {
            idleJob = 0;
            void load();
          },
          { timeout: 1200 },
        );
      } else void load();
    }, 3200);
  }
  async function load() {
    if (loadStarted || controller.signal.aborted || document.hidden) return;
    loadStarted = true;
    cancelScheduledLoad();
    approach?.disconnect();
    const signal = controller.signal;
    if (matchMedia(mobileSpineMedia).matches && !previewPreload) {
      // Start the mobile mesh alongside the scene code, once the gallery is approached.
      previewPreload = document.createElement("link");
      previewPreload.rel = "preload";
      previewPreload.as = "fetch";
      previewPreload.crossOrigin = "anonymous";
      previewPreload.href = previewModelPath;
      document.head.append(previewPreload);
    }
    try {
      const { startSpine } = await import("./spine-renderer");
      if (signal.aborted || !canvas) return;
      const loaded = await startSpine(canvas, signal, stops);
      if (signal.aborted) {
        loaded?.dispose();
        return;
      }
      if (!loaded) {
        nativeFallback = true;
        host?.setAttribute("data-native-poster", "");
        host?.removeAttribute("data-handoff-poster");
      }
      scene = loaded;
      invalidate();
      if (loaded?.refine) {
        try {
          await loaded.refine();
          if (!signal.aborted) invalidate();
        } catch (error) {
          if (!signal.aborted) console.warn("Keeping the spine preview", error);
        }
      }
    } catch (error) {
      if (!signal.aborted) {
        nativeFallback = true;
        host?.setAttribute("data-native-poster", "");
        host?.removeAttribute("data-handoff-poster");
        console.warn("Anatomical scene unavailable", error);
      }
    }
  }
  function lost(event: Event) {
    event.preventDefault();
    controller.abort();
    scene?.dispose();
    scene = null;
    primed = false;
    if (host) {
      delete host.dataset["scene"];
      host.removeAttribute("data-world-panels");
    }
  }
  function restored() {
    controller = new AbortController();
    loadStarted = false;
    nativeFallback = false;
    if (!document.hidden) void load();
  }
  // Hold the projected frame through the zoom. Its enlarged bounds are not camera dimensions.
  const room = new MutationObserver(() => {
    reading = host.hasAttribute("data-reading");
    last = 0;
    invalidate();
  });
  room.observe(host, { attributes: true, attributeFilter: ["data-reading"] });
  function posterModeChanged() {
    if (!posterMedia.matches) host?.removeAttribute("data-handoff-poster");
    invalidate();
  }
  posterMedia.addEventListener("change", posterModeChanged);
  const resize = new ResizeObserver(invalidate);
  for (const el of [canvas, ...stops, ...host.querySelectorAll(".section-panel")])
    resize.observe(el);
  if (navbar) resize.observe(navbar);
  const labels = new MutationObserver(invalidate);
  for (const stop of stops)
    labels.observe(stop, {
      subtree: true,
      characterData: true,
      childList: true,
    });
  const handoff = new MutationObserver(() => {
    const next = maskClosed();
    if (covered === next) return;
    covered = next;
    last = 0;
    if (!covered) {
      pose = undefined;
      panelPivot = 0;
    }
    invalidate();
  });
  if (hasOpening && sequence) {
    handoff.observe(sequence, {
      attributes: true,
      attributeFilter: ["data-trefoil-handoff"],
    });
    // Desktop gallery starts ~2.7 screens down. Fetch and prepare after the first ~0.2 screen of scroll.
    approach = new IntersectionObserver(
      ([entry]) => {
        nearby = !!entry?.isIntersecting;
        if (nearby) void load();
      },
      { rootMargin: Math.round(window.innerHeight * 1.5) + "px 0px" },
    );
    approach.observe(host);
  }
  const visible = new IntersectionObserver(([entry]) => {
    active = !!entry?.isIntersecting;
    if (!active && !covered && host) {
      host.removeAttribute("data-world-panels");
      scene?.hidePanels();
      primed = false;
    }
    last = 0;
    if (active) {
      void load();
      pose = undefined;
      panelPivot = 0;
    }
    invalidate();
  });
  visible.observe(host);
  host.addEventListener("pointermove", moveLight, { passive: true });
  host.addEventListener("pointerleave", centerLight);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);
  window.addEventListener("pagehide", pageHidden);
  window.addEventListener("scroll", invalidate, { passive: true });
  document.addEventListener("visibilitychange", visibilityChanged);
  media.addEventListener("change", invalidate);
  if (hasOpening) scheduleIdleLoad();
  else void load();
  return () => {
    cancelScheduledLoad();
    approach?.disconnect();
    previewPreload?.remove();
    handoff.disconnect();
    controller.abort();
    active = false;
    cancelAnimationFrame(frame);
    scene?.dispose();
    delete host.dataset["scene"];
    host.removeAttribute("data-world-panels");
    host.style.removeProperty("--panel-safe-top");
    room.disconnect();
    labels.disconnect();
    resize.disconnect();
    posterMedia.removeEventListener("change", posterModeChanged);
    host.removeAttribute("data-handoff-poster");
    host.removeAttribute("data-native-poster");
    host.removeAttribute("data-baked-profile");
    visible.disconnect();
    host.removeEventListener("pointermove", moveLight);
    host.removeEventListener("pointerleave", centerLight);
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", restored);
    window.removeEventListener("pagehide", pageHidden);
    window.removeEventListener("scroll", invalidate);
    document.removeEventListener("visibilitychange", visibilityChanged);
    media.removeEventListener("change", invalidate);
  };

}

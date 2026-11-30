import type { EmblemPose, createEmblemRenderer } from "./trefoil-renderer";
import { emblemWireAnchors, wireSvgPath } from "./suspension-path";
import { createPointerFilaments } from "./pointer-filaments";

function smooth(from: number, to: number, progress: number) {
  const x = Math.max(0, Math.min(1, (progress - from) / (to - from)));
  return x * x * (3 - 2 * x);
}

const turn = 2 * Math.PI;
const spriteFrames = 48;
const arrivalDuration = 2.65;
const emblemCenter = 0.504;
// Convert the study's on-screen diameter to the site's perspective framing.
const projectedRadius = 0.75 * 1.125;
const suspendedSize = 0.273 / projectedRadius;

function paintFallback(node: HTMLElement, pose: EmblemPose) {
  const angle = ((pose.yaw % turn) + turn) % turn;
  const position = (angle / turn) * spriteFrames;
  const frame = Math.floor(position);
  const tile = (i: number) => `${((i % 8) * 100) / 7}% ${(Math.floor(i / 8) * 100) / 5}%`;
  node.style.backgroundPosition = tile(frame);
  node.style.setProperty("--next-pose", tile((frame + 1) % spriteFrames));
  node.style.setProperty("--mix", String(position - frame));
  node.style.setProperty("--diameter", String(pose.size / 1.06));
  node.style.setProperty("--glass-light", String(pose.shine / 1.42));
  node.style.top = `${pose.center * 100}%`;
}

const restingThreads = emblemWireAnchors.map((anchor) =>
  wireSvgPath(anchor, { yaw: 0, size: suspendedSize, center: emblemCenter }, 0, 1),
);

export function mountOpening(track: HTMLElement) {
  const sequence = track?.parentElement;
  if (!track || !sequence) return;
  if (!window.matchMedia || !window.ResizeObserver || !window.IntersectionObserver) {
    track.setAttribute("data-static", "");
    return;
  }
  const stage = track.querySelector<HTMLElement>(".trefoil-stage")!;
  const canvas = track.querySelector<HTMLCanvasElement>(".trefoil-surface")!;
  const title = track.querySelector<HTMLElement>(".trefoil-words > div")!;
  const trail = createPointerFilaments(
    track.querySelector<HTMLCanvasElement>(".trefoil-filaments")!,
  );
  track.querySelector(".trefoil-threads")?.setAttribute("data-ready", "");
  const threads = track.querySelectorAll<SVGPathElement>(".trefoil-threads g path");
  let layoutDirty = true;
  let width = 0,
    height = 0,
    progress = 0;
  let preparing = true;
  let arrivalTime = 0;
  let lightTime = 0;
  let lastTick: number | undefined;
  let firstFrame = true;
  let carriedTurn: number | undefined;
  const farImage = track.querySelector<HTMLElement>(".trefoil-small")!;
  const nearImage = track.querySelector<HTMLElement>(".trefoil-large")!;
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  let renderer: ReturnType<typeof createEmblemRenderer> = null;
  let disposed = false,
    generation = 0,
    pending = 0,
    nearPage = true,
    passFinished = false;

  function draw() {
    pending = 0;

    if (!track || !sequence || document.hidden) return;
    if (preference.matches) {
      trail?.setEnabled(false);
      sequence.removeAttribute("data-trefoil-handoff");
      sequence.removeAttribute("data-overview-visible");
      return;
    }
    const layoutChanged = layoutDirty;
    if (layoutChanged) {
      width = stage.clientWidth;
      height = stage.clientHeight;
      if (!width || !height) return;
      progress = Math.max(
        0,
        Math.min(
          1,
          -track.getBoundingClientRect().top / Math.max(1, track.clientHeight - height),
        ),
      );
      layoutDirty = false;
    }
    const p = progress;
    if (p >= 1) {
      lastTick = undefined;
      carriedTurn = undefined;
      firstFrame = false;
      arrivalTime = arrivalDuration;
      trail?.setEnabled(false);
      sequence.removeAttribute("data-trefoil-handoff");
      sequence.removeAttribute("data-overview-visible");
      track.dataset["departed"] = "";
      passFinished = true;
      return;
    }
    passFinished = false;
    if (layoutChanged) delete track.dataset["departed"];
    const wipe = smooth(0.455, 0.637, p),
      approach = smooth(0.49, 0.687, p);
    const cut = 1.165 - 1.28 * wipe;
    const now = performance.now();
    const suspended = cut > 0 && nearPage;
    // The camera can recede and the studio lights can drift. Only scroll changes the bearing.
    const elapsed = lastTick === undefined ? 0 : Math.min(0.1, (now - lastTick) / 1000);
    lastTick = now;
    if (!preparing) lightTime += elapsed;
    const previousArrival = arrivalTime;
    if ((firstFrame || preparing) && p > 0.001) arrivalTime = arrivalDuration;
    firstFrame = false;
    arrivalTime = Math.min(
      arrivalDuration,
      Math.max(arrivalTime + (preparing ? 0 : elapsed), arrivalDuration * smooth(0, 0.1, p)),
    );
    const retreat =
      1 +
      (4.7 * Math.exp(-11 * arrivalTime) + 1.76 * Math.exp(-1.25 * arrivalTime)) *
        (1 - smooth(1.35, arrivalDuration, arrivalTime));
    const wireReveal = smooth(1.48, arrivalDuration, arrivalTime);
    const lightPhase = 0.4 + lightTime * 0.31;
    const bearing = Math.PI * (1.7 * p + 2.6 * smooth(0.31, 0.79, p));
    const titleDrift = height * (0.33 * (1 - approach) - 0.25 * smooth(0.7, 1, p));
    trail?.setEnabled(suspended && p < 0.59);
    const far: EmblemPose = {
      yaw: bearing,
      size: Math.min(suspendedSize, (0.58 * width) / height / projectedRadius) * retreat,
      center: emblemCenter,
      shine: 0.12 + 1.3 * smooth(0, 0.7, arrivalTime) + 0.15 * smooth(0.12, 0.36, p),
    };
    const near: EmblemPose = {
      yaw: bearing,
      size: Math.min(0.765, (0.83 * width) / height) / projectedRadius,
      center: emblemCenter,
      shine: 1.65,
    };

    const reveal = smooth(0.655, 1, p);
    // Lighting advances at display cadence. Only scroll or resize moves the masks and text.
    if (layoutChanged) {
      stage.style.setProperty("--cut", `${cut * 100}%`);
      sequence.style.setProperty("--title-drift", `${titleDrift}px`);
      stage.style.setProperty("--parallax", `${-height * 0.26 * smooth(0.035, 0.64, p)}px`);
      stage.toggleAttribute("data-hide-cue", p > 0.15);
      // One edge cuts the actual gallery, the outgoing copy and the projected links in viewport pixels.
      const slope = Math.max(height * 0.15, Math.min(width * 0.14, height * 0.32));
      // Keep the original offscreen lead-in and exit for the handoff.
      const overscan = slope / 16 + 1;
      const left = (height + slope + overscan) * (1 - reveal) - overscan * reveal;
      const openingFold = wipe > 0 && wipe < 1;
      const handoff = reveal > 0 ? "reveal" : openingFold ? "opening" : "";
      if (sequence.dataset["trefoilHandoff"] !== handoff)
        sequence.dataset["trefoilHandoff"] = handoff;
      if (openingFold) {
        const incline = (height * 0.1) / width;
        // Bake the gallery ramp’s vertical offset into this mask so both shots fill the viewport.
        stage.style.setProperty("--fold-bearing", Math.PI - Math.atan(incline) + "rad");
        stage.style.setProperty(
          "--fold-offset",
          (height * (cut - 0.55) - 4) / Math.hypot(1, incline) + "px",
        );
      }
      sequence.style.setProperty(
        "--peripheral-light",
        String(openingFold ? 4 * wipe * (1 - wipe) : 4 * reveal * (1 - reveal)),
      );
      // Keep the gallery covered between a toolbar resize and the next measured frame.
      sequence.style.setProperty("--gallery-left", reveal > 0 ? `${left}px` : "100vh");
      sequence.style.setProperty("--gallery-right", reveal > 0 ? `${left - slope}px` : "100vh");
      sequence.style.setProperty("--title-cut", `${height * cut}px`);
      sequence.toggleAttribute("data-overview-visible", p > 0.49 && p < 0.95);
    }
    if (layoutChanged || arrivalTime !== previousArrival) {
      stage.style.setProperty(
        "--cue-opacity",
        String(smooth(0.55, 1.65, arrivalTime) * (1 - smooth(0.012, 0.14, p))),
      );
      stage.style.setProperty(
        "--studio-light",
        String(smooth(0.2, 1.6, arrivalTime) * (1 - smooth(0.22, 0.45, p))),
      );
    }
    if (suspended) {
      carriedTurn = far.yaw + ((carriedTurn ?? far.yaw) - far.yaw) * Math.exp(-elapsed / 0.19);
    } else {
      carriedTurn = undefined;
    }
    if (carriedTurn !== undefined && Math.abs(carriedTurn - far.yaw) < 0.0001)
      carriedTurn = far.yaw;
    const twistLag = Math.max(-0.72, Math.min(0.72, (carriedTurn ?? far.yaw) - far.yaw));
    if (!preparing && renderer) {
      renderer.draw(width, height, cut, far, near, twistLag, wireReveal, lightPhase, titleDrift);
      if (!stage.hasAttribute("data-knot-renderer")) stage.setAttribute("data-knot-renderer", "");
    } else if (!preparing) {
      if (cut > 0) {
        paintFallback(farImage, far);
        emblemWireAnchors.forEach((anchor, i) =>
          threads[i]?.setAttribute("d", wireSvgPath(anchor, far, twistLag, wireReveal)),
        );
      }
      if (wipe > 0) paintFallback(nearImage, near);
    }
    if (
      !preparing &&
      nearPage &&
      reveal < 1 &&
      (renderer || arrivalTime < arrivalDuration || Math.abs(twistLag) > 0.001)
    ) {
      invalidate();
    }
  }

  function invalidate() {
    if (!pending && nearPage && !document.hidden) pending = requestAnimationFrame(draw);
  }
  function updateLayout() {
    layoutDirty = true;
    invalidate();
  }
  async function load() {
    const version = ++generation;
    if (preference.matches || disposed) return;
    preparing = true;
    try {
      const { createEmblemRenderer } = await import("./trefoil-renderer");
      if (disposed || generation !== version || preference.matches) return;
      renderer = createEmblemRenderer(canvas, title);

    } catch (error) {
      if (disposed || generation !== version) return;
      renderer?.dispose();
      renderer = null;
      console.warn("BM using its rendered frames", error);
    } finally {
      if (!disposed && generation === version) {
        preparing = false;
        stage.toggleAttribute("data-emblem-frames", !renderer);
        lastTick = undefined;
        updateLayout();
      }
    }
  }
  function resetRenderer() {
    generation++;
    renderer?.dispose();
    renderer = null;
    stage.removeAttribute("data-knot-renderer");
  }
  function lost(event: Event) {
    event.preventDefault();
    resetRenderer();
    preparing = false;
    stage.setAttribute("data-emblem-frames", "");
    updateLayout();
  }
  function modeChanged() {
    resetRenderer();
    track?.removeAttribute("data-departed");
    sequence?.removeAttribute("data-trefoil-handoff");
    sequence?.removeAttribute("data-overview-visible");
    // Return directly to the resting pose when a visitor changes their motion preference.
    arrivalTime = arrivalDuration;
    lastTick = undefined;
    carriedTurn = undefined;
    if (preference.matches) {
      stage.removeAttribute("data-emblem-frames");
      restingThreads.forEach((d, i) => threads[i]?.setAttribute("d", d));
    } else void load();
    updateLayout();
  }
  const entry = sequence.querySelector<HTMLElement>(".descent-entry");
  function refreshTitle() {
    renderer?.invalidateTitle();
    updateLayout();
  }
  document.fonts?.addEventListener("loadingdone", refreshTitle);
  const resize = new ResizeObserver(() => {
    renderer?.invalidateTitle();
    if (entry) sequence.style.setProperty("--opening-entry-height", entry.offsetHeight + "px");
    updateLayout();
  });
  if (entry) resize.observe(entry);
  resize.observe(track);
  resize.observe(stage);
  resize.observe(title);
  const visibility = new IntersectionObserver(
    ([entry]) => {
      nearPage = !!entry?.isIntersecting;
      layoutDirty = true;
      if (nearPage) invalidate();
      else {
        lastTick = undefined;
        trail?.setEnabled(false);
      }
      if (!nearPage && !passFinished && entry && entry.boundingClientRect.bottom < 0) draw();
    },
    { rootMargin: "100% 0px" },
  );
  visibility.observe(track);
  window.addEventListener("scroll", updateLayout, { passive: true });
  document.addEventListener("visibilitychange", updateLayout);
  preference.addEventListener("change", modeChanged);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", load);
  draw();
  void load();
  return () => {
    disposed = true;

    trail?.dispose();
    cancelAnimationFrame(pending);
    resetRenderer();
    resize.disconnect();
    document.fonts?.removeEventListener("loadingdone", refreshTitle);
    visibility.disconnect();
    window.removeEventListener("scroll", updateLayout);
    document.removeEventListener("visibilitychange", updateLayout);
    preference.removeEventListener("change", modeChanged);
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", load);
    sequence.removeAttribute("data-trefoil-handoff");
    sequence.removeAttribute("data-overview-visible");
    for (const key of [
      "--peripheral-light",
      "--gallery-left",
      "--gallery-right",
      "--title-drift",
      "--title-cut",
      "--opening-entry-height",
    ])
      sequence.style.removeProperty(key);
  };

}

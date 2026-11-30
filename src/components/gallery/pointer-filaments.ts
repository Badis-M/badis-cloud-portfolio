type Point = { x: number; y: number };
type Sample = Point & { arc: number; time: number };
type PrismColor = { body: string; lit: string; pearl: string };

const colors: readonly PrismColor[] = [
  { body: "202,81,202", lit: "255,165,255", pearl: "255,227,255" },
  { body: "52,76,171", lit: "110,209,255", pearl: "214,239,255" },
  { body: "89,58,188", lit: "196,156,255", pearl: "238,224,255" },
];
const white = "255,251,255";
const steps = 12;
const maxFibres = 190;
const spacing = 13;

type Fibre = Point & {
  path: Sample[];
  origin: number;
  born: number;
  heading: number;
  cos: number;
  sin: number;
  priorHeading: number;
  priorLength: number;
  velocity: number;
  drag: number;
  curvature: number;
  lateral: number;
  guidance: number;
  phase: number;
  life: number;
  span: number;
  width: number;
  tip: number;
  opacity: number;
  color: PrismColor;
};

function clamp(value: number, low: number, high: number) {
  return Math.max(low, Math.min(high, value));
}

function mix(a: number, b: number, u: number) {
  return a + (b - a) * u;
}

function angleBetween(a: number, b: number) {
  return Math.atan2(Math.sin(b - a), Math.cos(b - a));
}

function position(f: Fibre, age: number, out: Point) {
  if (age < 0) {
    const back = Math.min(1, -age / 0.2);
    const angle = f.heading + angleBetween(f.heading, f.priorHeading) * back;
    const length = -f.priorLength * back;
    out.x = f.x + Math.cos(angle) * length;
    out.y = f.y + Math.sin(angle) * length;
    return;
  }

  // Inertia carries the tip around an arc even when no new pointer samples arrive.
  const arc = (-f.velocity * Math.expm1(-f.drag * age)) / f.drag;
  const turn = f.curvature * arc;
  const linear = Math.abs(turn) < 0.0001;
  const along = linear ? arc : Math.sin(turn) / f.curvature;
  const across = linear ? arc * turn * 0.5 : (1 - Math.cos(turn)) / f.curvature;
  out.x = f.x + f.cos * along - f.sin * across;
  out.y = f.y + f.sin * along + f.cos * across;

  const target = f.origin + arc;
  let lo = 0,
    hi = f.path.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (f.path[mid]!.arc < target) lo = mid;
    else hi = mid;
  }
  const a = f.path[lo]!,
    b = f.path[hi]!;
  const segment = b.arc - a.arc;
  if (segment < 0.01) return;
  const dx = (b.x - a.x) / segment,
    dy = (b.y - a.y) / segment;
  const lane = f.lateral + Math.sin(f.phase + age * 2) * Math.min(1, age * 3) * 2;
  const guidance = f.guidance * Math.exp(-Math.max(0, age - 0.7) * 0.89);
  out.x = mix(out.x, a.x + dx * (target - a.arc) - dy * lane, guidance);
  out.y = mix(out.y, a.y + dy * (target - a.arc) + dx * lane, guidance);
}

function paintFibre(ctx: CanvasRenderingContext2D, fibre: Fibre, age: number, points: Point[]) {
  const light =
    fibre.opacity * clamp(age / 0.09, 0, 1) * clamp((fibre.life - age) / (fibre.life * 0.42), 0, 1);
  if (light < 0.008) return;
  const start = age - Math.min(fibre.span, 0.15 + age);
  for (let i = 0; i <= steps; i++) position(fibre, mix(start, age, i / steps), points[i]!);
  const tail = points[0]!,
    last = points[steps - 1]!,
    head = points[steps]!;
  const dx = head.x - last.x,
    dy = head.y - last.y,
    length = Math.hypot(dx, dy);
  if (length < 0.03) return;

  const ux = dx / length,
    uy = dy / length;
  const { body, lit, pearl } = fibre.color;
  const ink = (rgb: string, alpha: number) => `rgba(${rgb},${light * alpha})`;
  const shade = ctx.createLinearGradient(tail.x, tail.y, head.x + 0.01, head.y + 0.01);
  shade.addColorStop(0, ink(body, 0));
  shade.addColorStop(0.21, ink(body, 0.25));
  shade.addColorStop(0.62, ink(lit, 0.96 * 0.52));
  shade.addColorStop(0.9, ink(lit, 0.96 * 0.83));
  shade.addColorStop(1, ink(lit, 0.96));
  ctx.strokeStyle = shade;
  ctx.lineWidth = fibre.width;
  ctx.beginPath();
  ctx.moveTo(tail.x, tail.y);
  for (let i = 1; i <= steps; i++) ctx.lineTo(points[i]!.x, points[i]!.y);
  ctx.stroke();

  const edge = 0.42 * fibre.width;
  const glint = 3 + Math.floor((1 + Math.sin(fibre.phase + age * 1.7)) * 2);
  const near = points[glint]!,
    far = points[glint + 2]!;
  ctx.strokeStyle = ink(pearl, 0.62);
  ctx.lineWidth = 0.58;
  ctx.beginPath();
  ctx.moveTo(near.x - uy * edge, near.y + ux * edge);
  ctx.lineTo(far.x - uy * edge, far.y + ux * edge);
  ctx.stroke();

  ctx.strokeStyle = ink(lit, 0.35);
  ctx.lineWidth = 0.56;
  ctx.beginPath();
  for (let i = 5; i <= steps; i++) {
    const p = points[i]!,
      q = points[i - 1]!;
    const normalScale = edge / Math.max(0.01, Math.hypot(p.x - q.x, p.y - q.y));
    const x = p.x + (p.y - q.y) * normalScale,
      y = p.y - (p.x - q.x) * normalScale;
    if (i === 5) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const cap = Math.min(
    fibre.tip,
    Math.max(1.65, Math.hypot(head.x - tail.x, head.y - tail.y) * 0.22),
  );
  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(Math.atan2(uy, ux));
  ctx.save();
  ctx.translate(cap * 0.36, 0);
  ctx.scale(2.9, 1);
  const radius = fibre.width * 3.22;
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  halo.addColorStop(0, ink(lit, 0.72 * 0.58));
  halo.addColorStop(0.34, ink(lit, 0.72 * 0.2));
  halo.addColorStop(1, ink(lit, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  ctx.restore();

  const halfHeight = fibre.width * 0.72;
  const tip = ctx.createLinearGradient(-cap, 0, 0.35, 0);
  tip.addColorStop(0, ink(lit, 0.52));
  tip.addColorStop(0.43, ink(lit, 1));
  tip.addColorStop(0.79, ink(pearl, 1));
  tip.addColorStop(1, ink(white, 1));
  ctx.fillStyle = tip;
  ctx.beginPath();
  ctx.moveTo(-cap, -halfHeight * 0.78);
  ctx.lineTo(-halfHeight * 0.64, -halfHeight);
  ctx.lineTo(0.35, halfHeight * 0.7);
  ctx.lineTo(-cap, halfHeight * 0.78);
  ctx.closePath();
  ctx.fill();
  const core = Math.max(0.95, cap * 0.42);
  ctx.fillStyle = ink(white, 0.98);
  ctx.fillRect(-core, -halfHeight * 0.39, core, halfHeight * 0.78);
  ctx.restore();
}

export function createPointerFilaments(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const fine = matchMedia("(any-pointer: fine)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const fibres: Fibre[] = [];
  const points = Array.from({ length: steps + 1 }, () => ({ x: 0, y: 0 }));
  let path: Sample[] = [];
  let heading = 0,
    bend = 0,
    gap = 0,
    distance = 0,
    group = 0,
    seed = 55387;
  let enabled = false,
    frame = 0,
    width = 0,
    height = 0,
    unit = 1,
    ratio = 0;

  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function endGesture() {
    // Released fibres keep their old path when the pointer leaves and returns.
    path = [];
    heading = 0;
    bend = 0;
    gap = 0;
  }
  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    ctx!.clearRect(0, 0, width / unit, height / unit);
    fibres.length = 0;
    group = 0;
    distance = 0;
    seed = 55387;
    endGesture();
  }
  function emit(
    x: number,
    y: number,
    direction: number,
    speed: number,
    born: number,
    origin: number,
  ) {
    const fan = Math.sin(distance * 0.0124 + 0.65 * Math.sin(distance * 0.004));
    const count = 1 + Number(random() < 0.34);
    const offset = (random() - 0.5) * 24,
      phase = random() * Math.PI * 2;
    const baseAngle = direction - bend * 0.56 + fan * 0.44 * 0.84;
    const source = path[Math.max(0, path.length - 6)]!;
    const priorLength = Math.min(29, Math.hypot(x - source.x, y - source.y) * 0.4);
    const priorHeading = Math.atan2(y - source.y, x - source.x);
    const turn = clamp(Math.abs(bend), 0, 1);
    for (let i = 0; i < count; i++) {
      const variation = random(),
        side = i - (count - 1) / 2;
      const pinch = 1 - 0.63 * turn;
      const lateral = (offset + side * 5.1) * pinch;
      const release = baseAngle + 0.84 * ((variation - 0.5) * 0.53 + side * 0.12) * pinch;
      const color = colors[(group + i + Number(random() > 0.82)) % colors.length]!;
      fibres.push({
        x: x - Math.sin(direction) * lateral,
        y: y + Math.cos(direction) * lateral,
        path,
        origin,
        born,
        heading: release,
        cos: Math.cos(release),
        sin: Math.sin(release),
        priorLength,
        priorHeading,
        velocity: (100 + speed * (0.2 + variation * 0.18)) * 0.79,
        drag: 1.08 * (0.82 + random() * 0.33),
        lateral,
        guidance: 0.3 * (1 - 0.22 * turn),
        curvature: 0.8 * (0.014 * bend + 0.0042 * fan + (random() - 0.5) * 0.004),
        life: 1.94 * (0.83 + random() * 0.33),
        span: 0.55 * (0.68 + random() * 0.73),
        width: 1.75 * 1.23 * (0.7 + random() * 0.61),
        tip: 6.2 * (0.73 + random() * 0.45),
        opacity: 0.66 + random() * 0.34,
        color,
        phase: phase + side * 0.36,
      });
    }
  }
  function draw(now: number) {
    frame = 0;
    ctx!.clearRect(0, 0, width / unit, height / unit);
    let alive = 0;
    for (const fibre of fibres) {
      const age = now / 1000 - fibre.born;
      if (age >= fibre.life) continue;
      fibres[alive++] = fibre;
      paintFibre(ctx!, fibre, age, points);
    }
    fibres.length = alive;
    if (alive) frame = requestAnimationFrame(draw);
  }
  function move(event: PointerEvent) {
    if (
      !fine.matches ||
      reduced.matches ||
      document.hidden ||
      event.pointerType === "touch" ||
      !event.isPrimary
    )
      return;
    if (
      event.target instanceof Element &&
      event.target.closest("a,button,input,select,textarea,dialog[open]")
    ) {
      endGesture();
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const cssX = event.clientX - rect.left,
      cssY = event.clientY - rect.top;
    if (
      !rect.width ||
      !rect.height ||
      cssX < 0 ||
      cssX > rect.width ||
      cssY < 0 ||
      cssY > rect.height
    ) {
      endGesture();
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (width !== rect.width || height !== rect.height || ratio !== dpr) {
      clear();
      width = rect.width;
      height = rect.height;
      ratio = dpr;
      // Uniform design units keep the bevel round at different viewport aspect ratios.
      unit = Math.min(width / 900, height / 525);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx!.setTransform((canvas.width * unit) / width, 0, 0, (canvas.height * unit) / height, 0, 0);
      ctx!.globalCompositeOperation = "lighter";
      ctx!.lineJoin = "round";
    }
    const time = performance.now() / 1000;
    const x = cssX / unit,
      y = cssY / unit,
      last = path.at(-1);
    const length = last ? Math.hypot(x - last.x, y - last.y) : 0;
    if (!last || time - last.time > 0.23 || length * unit > Math.min(width, height) * 0.45) {
      endGesture();
      path.push({ x, y, time, arc: 0 });
      return;
    }
    if (length < 0.7) return;
    const direction = Math.atan2(y - last.y, x - last.x);
    const previous = path.length === 1 ? direction : heading;
    const delta = angleBetween(previous, direction);
    heading = previous + delta * (1 - Math.exp(-length / 13));
    bend = mix(bend, clamp(delta * 2.8, -1.45, 1.45), 1 - Math.exp(-length / 17));
    const speed = clamp(length / Math.max(0.007, time - last.time), 10, 1450);
    path.push({ x, y, time, arc: last.arc + length });
    if (path.length > 950 && time - path[200]!.time > 3.7) path.splice(0, 180);
    let at = gap;
    while (at <= length) {
      const u = at / length;
      distance += spacing;
      emit(
        mix(last.x, x, u),
        mix(last.y, y, u),
        mix(previous, heading, u),
        speed,
        mix(last.time, time, u),
        last.arc + at,
      );
      group++;
      at += spacing * (0.6 + 0.86 * random()) * (group % 6 === 0 ? 1.62 : 1);
    }
    gap = at - length;
    if (fibres.length > maxFibres) fibres.splice(0, fibres.length - maxFibres);
    if (!frame && fibres.length) frame = requestAnimationFrame(draw);
  }
  function exit(event: PointerEvent) {
    if (!event.relatedTarget) endGesture();
  }
  function setEnabled(next: boolean) {
    if (next === enabled) return;
    enabled = next;
    if (enabled) window.addEventListener("pointermove", move, { passive: true });
    else {
      window.removeEventListener("pointermove", move);
      clear();
    }
  }
  fine.addEventListener("change", clear);
  window.addEventListener("resize", clear);
  window.addEventListener("pointerout", exit);
  window.addEventListener("blur", clear);
  document.addEventListener("visibilitychange", clear);
  return {
    setEnabled,
    dispose() {
      setEnabled(false);
      fine.removeEventListener("change", clear);
      window.removeEventListener("resize", clear);
      window.removeEventListener("pointerout", exit);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", clear);
    },
  };
}

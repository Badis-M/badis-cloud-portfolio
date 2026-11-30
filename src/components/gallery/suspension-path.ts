export type WireAnchor = readonly [number, number, number];

export const emblemScale = 2.25 / (2 * 85.1);
export const emblemPitch = -0.035;
const contact = 79 * emblemScale;
export const emblemWireAnchors: readonly WireAnchor[] = [
  [-contact, 0, 0],
  [contact, 0, 0],
];

export type WirePoint = { x: number; y: number; z: number };

export const wireReach = 10.8;
export const wireSegments = 96;
const eyeDistance = 5.6;

// In the frontal view, the first crossing falls roughly three ring radii below the roots.
export function sampleWire(root: WirePoint, drop: number, lag: number, out: WirePoint) {
  const freeLength = 1 - Math.exp(-0.64 * drop);
  const winding = -0.49 * drop - lag * freeLength;
  const spread = 1 + 0.085 * freeLength + 0.025 * Math.sin(0.77 * drop);
  const c = Math.cos(winding);
  const s = Math.sin(winding);
  out.x = spread * (root.x * c - root.z * s);
  out.z = spread * (root.x * s + root.z * c);
  out.y = root.y - drop;
}

// The SVG has a 1000-unit-high viewBox centered on x=0, matching the WebGL projection.
export function wireSvgPath(
  anchor: WireAnchor,
  pose: { yaw: number; size: number; center: number },
  lag: number,
  reveal: number,
  pitch = emblemPitch,
) {
  if (reveal <= 0) return "";
  const [x, y, z] = anchor;
  const tiltedZ = y * Math.sin(pitch) + z * Math.cos(pitch);
  const root = {
    x: x * Math.cos(pose.yaw) + tiltedZ * Math.sin(pose.yaw),
    y: y * Math.cos(pitch) - z * Math.sin(pitch),
    z: -x * Math.sin(pose.yaw) + tiltedZ * Math.cos(pose.yaw),
  };
  const scale = 375 * pose.size;
  const center = 1000 * pose.center;
  const rootY = center - (scale * root.y * eyeDistance) / (eyeDistance - root.z);
  const tipY = 1012 + (rootY - 1012 - 12) * reveal;
  const point = { ...root };
  let lastX = 0,
    lastY = 0;
  const path: string[] = [];
  for (let i = 0; i <= wireSegments; i++) {
    sampleWire(root, (i * wireReach) / wireSegments, lag, point);
    const perspective = (scale * eyeDistance) / (eyeDistance - point.z);
    const px = point.x * perspective;
    const py = center - point.y * perspective;
    if (py >= tipY) {
      if (!path.length && i > 0 && lastY < tipY) {
        const fraction = (tipY - lastY) / (py - lastY);
        path.push("M" + (lastX + fraction * (px - lastX)).toFixed(2) + " " + tipY.toFixed(2));
      }
      path.push((path.length ? "L" : "M") + px.toFixed(2) + " " + py.toFixed(2));
    }
    lastX = px;
    lastY = py;
  }
  return path.join(" ");
}

export const mobileSpineMedia = "(max-width: 730px) and (prefers-reduced-motion: no-preference)";
export const previewModelPath = "/models/spine-preview.glb.gz";

// Sampled from the same mobile gallery camera as the 6 × 4 poster atlas (390 × 844).
// Keep the accessible card moving between samples, even while the model is in flight.
const profileBounds = [
  [0.499999, 0.70724, 0.610597, 0.172506],
  [0.500001, 0.704959, 0.610666, 0.172548],
  [0.5, 0.698516, 0.610854, 0.172666],
  [0.5, 0.6885, 0.611142, 0.172847],
  [0.5, 0.675514, 0.611509, 0.173079],
  [0.5, 0.660149, 0.611938, 0.173349],
  [0.5, 0.643005, 0.612406, 0.173645],
  [0.5, 0.624675, 0.612895, 0.173955],
  [0.499999, 0.605752, 0.613387, 0.17427],
  [0.5, 0.586832, 0.61387, 0.174578],
  [0.5, 0.568511, 0.614326, 0.17487],
  [0.5, 0.551377, 0.614743, 0.175139],
  [0.5, 0.53603, 0.615109, 0.175375],
  [0.5, 0.52306, 0.615414, 0.175572],
  [0.499999, 0.513062, 0.615645, 0.175722],
  [0.5, 0.506627, 0.615794, 0.175818],
  [0.5, 0.504352, 0.615845, 0.175852],
  [0.419834, 0.476589, 0.601706, 0.181643],
  [0.341494, 0.447216, 0.558908, 0.186591],
  [0.26708, 0.416735, 0.490921, 0.190403],
  [0.199231, 0.385803, 0.403981, 0.19283],
  [0.139821, 0.3582, 0.303944, 0.199772],
  [0.090878, 0.332867, 0.197636, 0.207528],
  [0.054117, 0.309503, 0.091544, 0.21422],
] as const;

export function positionHandoffPoster(host: HTMLElement, step: number) {
  const sample = step <= 1 ? Math.max(0, step * 16) : 16 + (step - 1) * 7;
  const frame = Math.round(sample);
  host.toggleAttribute("data-native-poster", frame >= profileBounds.length);
  if (frame >= profileBounds.length) {
    host.removeAttribute("data-handoff-poster");
    return;
  }
  if (host.dataset["handoffPoster"] !== String(frame)) {
    host.dataset["handoffPoster"] = String(frame);
    host.toggleAttribute("data-baked-profile", frame > 16);
    host.style.setProperty(
      "--poster-position",
      `${(frame % 6) * 20}% ${(Math.floor(frame / 6) * 100) / 3}%`,
    );
  }
  const index = Math.floor(sample);
  const from = profileBounds[index]!;
  const to = profileBounds[index + 1] ?? from;
  const t = sample - index;
  const mix = (i: 0 | 1 | 2 | 3) => from[i] + (to[i] - from[i]) * t;
  host.style.setProperty("--profile-x", mix(0) * 100 + "%");
  host.style.setProperty("--profile-y", mix(1) * 100 + "%");
  host.style.setProperty("--profile-width", mix(2) * 100 + "%");
  host.style.setProperty("--profile-height", mix(3) * (844 / 390) * 100 + "vw");
}

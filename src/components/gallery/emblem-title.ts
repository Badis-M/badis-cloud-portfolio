import {
  CanvasTexture,
  LinearFilter,
  Mesh,
  PlaneGeometry,
  RawShaderMaterial,
  Vector4,
} from "three";
import type { Vector2 } from "three";

// The clear glass and the uncovered title both read the same glyph mask.
export const titleSampling = `
  uniform sampler2D titleInk;
  uniform vec4 titleRect;
  float titleCoverage(vec2 screen) {
    vec2 uv = (vec2(screen.x, 1. - screen.y) - titleRect.xy) / titleRect.zw;
    if (any(lessThan(uv, vec2(0.))) || any(greaterThan(uv, vec2(1.)))) return 0.;
    return texture2D(titleInk, vec2(uv.x, 1. - uv.y)).a * clamp((1. - screen.y - .05) / .12, 0., 1.);
  }
`;

export function createEmblemTitle(
  element: HTMLElement,
  view: {
    pixel: { value: Vector2 };
    cut: { value: number };
  },
) {
  const sheet = document.createElement("canvas");
  const ctx = sheet.getContext("2d");
  if (!ctx) throw new Error("Cannot prepare the emblem lettering");
  const texture = new CanvasTexture(sheet);
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;
  const uniforms = { titleInk: { value: texture }, titleRect: { value: new Vector4(0, 0, 1, 1) } };
  const material = new RawShaderMaterial({
    uniforms: { ...view, ...uniforms },
    vertexShader: `
      precision highp float;
      attribute vec2 uv;
      uniform vec4 titleRect;
      void main() {
        vec2 screen = titleRect.xy + vec2(uv.x, 1. - uv.y) * titleRect.zw;
        gl_Position = vec4(screen.x * 2. - 1., 1. - screen.y * 2., .95, 1.);
      }`,
    fragmentShader: `
      precision highp float;
      uniform vec2 pixel;
      uniform float cut;
      ${titleSampling}
      void main() {
        vec2 screen = gl_FragCoord.xy * pixel;
        if (1. - screen.y < cut - .1 * screen.x) discard;
        gl_FragColor = vec4(vec3(236.,238.,232.) / 255., titleCoverage(screen));
      }`,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new Mesh(new PlaneGeometry(1, 1), material);
  mesh.frustumCulled = false;
  // The glass writes depth first. Only the bent sample can appear inside its silhouette.
  mesh.renderOrder = 2;
  let dirty = true,
    left = 0,
    top = 0,
    width = 1,
    height = 1;
  function refresh(density: number) {
    const bounds = element.getBoundingClientRect();
    const padding = 6;
    width = Math.ceil(bounds.width) + 2 * padding;
    height = Math.ceil(bounds.height) + 2 * padding;
    left = element.offsetLeft - padding;
    top = element.offsetTop - bounds.height / 2 - padding;
    texture.dispose();
    sheet.width = Math.ceil(width * density);
    sheet.height = Math.ceil(height * density);
    const pen = ctx!;
    pen.setTransform(sheet.width / width, 0, 0, sheet.height / height, 0, 0);
    pen.fillStyle = "white";
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const text = node.textContent;
      if (!node.parentElement || !text?.trim()) continue;
      range.selectNodeContents(node);
      const box = range.getBoundingClientRect();
      const style = getComputedStyle(node.parentElement);
      pen.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      pen.letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
      const metrics = pen.measureText(text);
      const ascent = metrics.fontBoundingBoxAscent,
        descent = metrics.fontBoundingBoxDescent;
      const baseline = box.top - bounds.top + (box.height + ascent - descent) / 2;
      pen.fillText(text, padding + box.left - bounds.left, padding + baseline);
    }
    texture.needsUpdate = true;
    dirty = false;
  }
  return {
    mesh,
    uniforms,
    invalidate() {
      dirty = true;
    },
    place(viewWidth: number, viewHeight: number, drift: number, density: number) {
      if (dirty) refresh(density);
      uniforms.titleRect.value.set(
        left / viewWidth,
        (top + drift) / viewHeight,
        width / viewWidth,
        height / viewHeight,
      );
    },
    dispose() {
      texture.dispose();
      mesh.geometry.dispose();
      material.dispose();
    },
  };
}

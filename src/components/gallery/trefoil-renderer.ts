import {
  Euler,
  Matrix4,
  Mesh,
  RawShaderMaterial,
  Vector2,
} from "three";
import { createEmblemPainter } from "./emblem-painter";
import { glassFragmentShader, makeGlassEmblem } from "./glass-emblem";
import { createEmblemTitle } from "./emblem-title";
import { emblemPitch, emblemWireAnchors } from "./suspension-path";
import { createSuspensionWires } from "./suspension-wires";

const vertexShader = `
  precision highp float;
  attribute vec3 position, normal;
  uniform mat4 orientation;
  uniform vec2 framing;
  uniform float centerY;
  varying vec3 N, P, L;
  void main() {
    L=position; P=mat3(orientation)*position; N=mat3(orientation)*normal;
    // The broad polished flank shares the ring's original centerline with the wires.
    if (length(position.xy) > .95) {
      vec2 outward = normalize(position.xy);
      vec2 section = vec2((length(position.xy) - 79. * (1.125/85.1)) / (6.1 * (1.125/85.1)),
                          position.z / (6.1 * (4.5/5.1) * (1.125/85.1)));
      section = clamp(section,-1.,1.);
      const float outer = .48;
      vec2 bevel = sign(section)*pow(abs(section),vec2(outer));
      vec2 slope = sign(section)*pow(abs(section),vec2(2.-outer));
      vec3 surface=vec3(outward * ((79. + 6.1*bevel.x)*(1.125/85.1)),bevel.y*(6.1*4.5/5.1)*(1.125/85.1));
      L=surface; P=mat3(orientation)*surface;
      N=mat3(orientation)*normalize(vec3(outward*slope.x,slope.y*5.1/4.5));
    }
    float depth=5.6-P.z;
    vec2 plane=P.xy*framing*5.6/depth;
    gl_Position=vec4((plane+vec2(0.,centerY))*depth, (depth-4.9)*.54, depth);
  }`;

export type EmblemPose = {
  yaw: number;
  size: number;
  center: number;
  shine: number;
};

export function createEmblemRenderer(canvas: HTMLCanvasElement, titleElement: HTMLElement) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  const uniforms = {
    orientation: { value: new Matrix4() },
    framing: { value: new Vector2() },
    pixel: { value: new Vector2() },
    centerY: { value: 0 },
    cut: { value: 1 },
    nearShot: { value: 0 },
    shine: { value: 1 },
    phase: { value: 0 },
  };
  const title = createEmblemTitle(titleElement, uniforms);
  const material = new RawShaderMaterial({
    uniforms: { ...uniforms, ...title.uniforms },
    vertexShader,
    fragmentShader: glassFragmentShader,
    transparent: true,
  });
  const geometry = makeGlassEmblem(),
    model = new Mesh(geometry, material);
  const wires = createSuspensionWires(uniforms, emblemWireAnchors);
  const painter = createEmblemPainter(gl, title.uniforms.titleInk.value);
  let drawGlass: () => void, drawTitle: () => void, drawWires: (() => void)[];
  try {
    drawGlass = painter.pass(model);
    drawTitle = painter.pass(title.mesh);
    drawWires = wires.meshes.map(mesh => painter.pass(mesh, true));
  } catch (error) {
    painter.dispose();
    title.dispose();
    wires.dispose();
    geometry.dispose();
    material.dispose();
    throw error;
  }
  const rotation = new Euler();
  function shot(
    pose: EmblemPose,
    near: number,
    aspect: number,
    lightPhase: number,
    twistLag = 0,
    reveal = 0,
  ) {
    const showWires = !near && reveal > 0;
    if (showWires)
      wires.turn(uniforms.orientation.value, twistLag, reveal, lightPhase * 2.6);
    uniforms.framing.value.set((0.75 * pose.size) / aspect, 0.75 * pose.size);
    uniforms.shine.value = pose.shine;
    uniforms.phase.value = lightPhase;
    uniforms.nearShot.value = near;
    if (showWires) for (const draw of drawWires) draw();
    drawGlass();
    if (near) drawTitle();
  }
  return {
    invalidateTitle: title.invalidate,
    draw(
      width: number,
      height: number,
      cut: number,
      far: EmblemPose,
      near: EmblemPose,
      twistLag: number,
      wireReveal: number,
      lightPhase: number,
      titleDrift: number,
    ) {
      const density = Math.min(devicePixelRatio || 1, 1.6, 2200 / Math.max(width, height));
      const w = Math.max(1, Math.round(width * density)),
        h = Math.max(1, Math.round(height * density));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      uniforms.pixel.value.set(1 / w, 1 / h);
      uniforms.cut.value = cut;
      // The diagonal changes magnification. Both exposures share one physical bearing and pivot.
      rotation.set(emblemPitch, far.yaw, 0, "YXZ");
      uniforms.orientation.value.makeRotationFromEuler(rotation);
      uniforms.centerY.value = 1 - 2 * far.center;
      if (cut < 1.1) title.place(width, height, titleDrift, density);
      painter.clear();
      if (cut > 0) shot(far, 0, width / height, lightPhase, twistLag, wireReveal);
      if (cut < 1.1) shot(near, 1, width / height, lightPhase);
    },
    dispose() {
      title.dispose();
      wires.dispose();
      geometry.dispose();
      material.dispose();
      painter.dispose();
    },
  };
}

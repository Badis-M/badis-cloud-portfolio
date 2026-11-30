import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

// Keep the canvas transparent: the atmosphere lives behind the WebGL scene.
export function createSpineBloom(renderer: THREE.WebGLRenderer) {
  if (!renderer.extensions.has("EXT_color_buffer_float")) return null;
  const target = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    samples: Math.min(2, renderer.capabilities.maxSamples),
  });
  const pixel = new THREE.Vector2();
  const material = new THREE.ShaderMaterial({
    uniforms: { frame: { value: target.texture }, pixel: { value: pixel } },
    depthWrite: false,
    depthTest: false,
    vertexShader: `
      varying vec2 coord;
      void main() { coord = uv; gl_Position = vec4(position.xy, 0., 1.); }
    `,
    fragmentShader: `
      uniform sampler2D frame;
      uniform vec2 pixel;
      varying vec2 coord;
      vec3 crest(vec2 offset) {
        vec3 c = texture2D(frame, coord + offset * pixel).rgb;
        float peak = max(c.r, max(c.g, c.b));
        // The screens use LDR textures. Only HDR reflections, including silver, scatter.
        return c * smoothstep(1.05, 1.8, peak);
      }
      void main() {
        vec4 surface = texture2D(frame, coord);
        vec3 glow = vec3(0.);
        for (int i = 0; i < 8; i++) {
          float angle = float(i) * .78539816;
          vec2 dir = vec2(cos(angle), sin(angle));
          glow += .037 * crest(dir * 1.8) + .022 * crest(dir * 4.) + .009 * crest(dir * 7.5);
        }
        float alpha = max(surface.a, clamp(max(glow.r,max(glow.g,glow.b)), 0., 1.));
        gl_FragColor = vec4((surface.rgb + glow) / max(alpha, .0001), alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb *= alpha;
      }
    `,
  });
  const quad = new FullScreenQuad(material);
  return {
    prepare(scene: THREE.Scene, camera: THREE.Camera) {
      // Compile for the same color space and tone mapping as the first HDR frame.
      const previous = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      try {
        return renderer.compileAsync(scene, camera);
      } finally {
        renderer.setRenderTarget(previous);
      }
    },
    render(scene: THREE.Scene, camera: THREE.Camera, width: number, height: number, ratio: number) {
      target.setSize(width, height);
      pixel.set(ratio / width, ratio / height);
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      quad.render(renderer);
    },
    dispose() {
      quad.dispose();
      material.dispose();
      target.dispose();
    },
  };
}

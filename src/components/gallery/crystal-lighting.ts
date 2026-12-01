import { Color, MathUtils, Vector3, type MeshPhysicalMaterial } from "three";

// Each bank is specified by its azimuth relative to the gallery key, elevation and reflection spread.
type LightBank = readonly [azimuth: number, elevation: number, width: number, height: number];

export interface CrystalLighting {
  key: LightBank;
  edge: LightBank;
  silver: string;
  accent: string;
  powers: readonly [number, number];
  fill: number;
  direct: number;
  roughness: number;
  coat: number;
  pools: number;
  grain: number;
  relief: number;
  iridescence: number;
}

export const amethystLighting: CrystalLighting = {
  key: [57, 0.41, 0.32, 0.29],
  edge: [-28, 0.78, 0.15, 0.16],
  silver: "#d5a5ff",
  accent: "#fff2e4",
  powers: [2.22, 2.45],
  fill: 0.105,
  direct: 0.85,
  roughness: 0.275,
  coat: 0.26,
  pools: 0.60,
  grain: 0.81,
  relief: 0.66,
  iridescence: 0.64,
};

export function applyCrystalLighting(material: MeshPhysicalMaterial, keyAzimuth: number, look: CrystalLighting) {
  material.roughness = look.roughness;
  material.clearcoat = look.coat;
  const baseCompile = material.onBeforeCompile.bind(material);
  material.onBeforeCompile = (shader, engine) => {
    baseCompile(shader, engine);
    const lights = [look.key, look.edge] as const;
    const colors = [look.silver, look.accent] as const;
    lights.forEach(([angle, elevation, width, height], i) => {
      const yaw = keyAzimuth + MathUtils.degToRad(angle);
      const axis = new Vector3(Math.sin(yaw), elevation, Math.cos(yaw)).normalize();
      const side = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
      shader.uniforms["bankAxis" + i] = { value: axis };
      shader.uniforms["bankSide" + i] = { value: side.divideScalar(width) };
      shader.uniforms["bankUp" + i] = { value: side.clone().cross(axis).normalize().divideScalar(height) };
      shader.uniforms["bankTint" + i] = { value: new Color(colors[i]).multiplyScalar(look.powers[i]) };
    });
    shader.uniforms.lightBalance = { value: new Vector3(look.fill, look.direct, look.pools) };
    shader.uniforms.filmFinish = { value: new Vector3(look.grain, look.relief, look.iridescence) };
    shader.fragmentShader = `
      uniform vec3 bankAxis0, bankSide0, bankUp0, bankTint0;
      uniform vec3 bankAxis1, bankSide1, bankUp1, bankTint1;
      uniform vec3 lightBalance;
      uniform vec3 filmFinish;
      float stripLight(vec3 r, vec3 axis, vec3 side, vec3 up) {
        vec2 uv = vec2(dot(r, side), dot(r, up));
        return exp(-1.6 * dot(uv, uv)) * smoothstep(.10, .80, dot(r, axis));
      }
    ` + shader.fragmentShader.replace("#include <normal_fragment_begin>",
      "reliefSlope *= filmFinish.y;\n#include <normal_fragment_begin>",
    ).replace("#include <opaque_fragment>", `
      vec3 n = inverseTransformDirection(normal, viewMatrix);
      vec3 face = inverseTransformDirection(nonPerturbedNormal, viewMatrix);
      vec3 r = inverseTransformDirection(reflect(-eye, normal), viewMatrix);
      float facing = dot(face, bankAxis0);
      float flank = smoothstep(-.36, .86, facing + .24 * (tide - .5));
      float upperLip = smoothstep(-.40, .78, face.y);
      // The banks stay in the studio as the vertebrae travel through them.
      float rail = vRailHeight + .21 * face.x + .26 * (tide - .5);
      float pool = max(exp(-8.0 * pow(abs(rail - 1.75), 2.0)),
                   max(exp(-11.0 * pow(abs(rail - .08), 2.0)),
                       exp(-7.0 * pow(abs(rail + 1.34), 2.0))));
      float lightZone = mix(1.0, .055 + 1.75 * pool, lightBalance.z);
      float broken = mix(1.0, .19 + 1.32 * smoothstep(.28, .68, fbm), filmFinish.x);
      float ambient = lightBalance.x + lightBalance.y * (.16 + .84 * upperLip) * flank * lightZone;
      float mainStrip = stripLight(r, bankAxis0, bankSide0, bankUp0);
      float edgeStrip = stripLight(r, bankAxis1, bankSide1, bankUp1);
      vec3 highlights = mainStrip * bankTint0 + edgeStrip * bankTint1;
      // Broad interference patches pick up color in the lit metal; the unlit faces stay neutral.
      float phase = smoothstep(.16, .86, tide + .18 * n.x - .10 * n.y);
      vec3 sheen = mix(vec3(.10, 1.24, 1.53), vec3(.34, .27, 1.00), smoothstep(.12, .48, phase));
      sheen = mix(sheen, vec3(1.09, .41, .81), smoothstep(.43, .73, phase));
      sheen = mix(sheen, vec3(1.00, .63, .30), smoothstep(.78, .97, phase));
      vec3 patinaFilter = mix(vec3(1.0), sheen, filmFinish.z);
      outgoingLight = outgoingLight * ambient * patinaFilter
        + highlights * lightZone * broken * (.34 + .66 * upperLip);
      #include <opaque_fragment>
    `);
  };
  material.customProgramCacheKey = () => "portfolio-crystal-lighting";
}

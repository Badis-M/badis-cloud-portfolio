import * as THREE from "three";
import { amethystLighting, applyCrystalLighting, type CrystalLighting } from "./crystal-lighting";
import { stationYaw } from "./section-panels";

// The environment is captured once. Its azimuth is measured from the initial camera, in world space.
export const keyAzimuth = stationYaw(0) - THREE.MathUtils.degToRad(35);

function studioEnvironment(renderer: THREE.WebGLRenderer) {
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0x283145);
  const geometry = new THREE.PlaneGeometry();
  const materials: THREE.ShaderMaterial[] = [];
  function panel(
    offset: number,
    height: number,
    width: number,
    length: number,
    color: number,
    intensity: number,
  ) {
    const azimuth = keyAzimuth + THREE.MathUtils.degToRad(offset);
    const material = new THREE.ShaderMaterial({
      uniforms: { radiance: { value: new THREE.Color(color).multiplyScalar(intensity) } },
      vertexShader: `varying vec2 sheet;
        void main() {
          sheet = uv * 2.0 - 1.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `uniform vec3 radiance; varying vec2 sheet;
        void main() {
          float side = abs(sheet.x + 0.18 * sheet.y);
          float feather = 1.0 - smoothstep(0.35, 1.1, side);
          float core = exp(-8.0 * side * side - 1.5 * sheet.y * sheet.y);
          gl_FragColor = vec4(radiance * (0.32 + 0.46 * feather + 0.75 * core), 1.0);
        }`,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
    });
    materials.push(material);
    const card = new THREE.Mesh(geometry, material);
    card.position.set(4 * Math.sin(azimuth), height, 4 * Math.cos(azimuth));
    card.scale.set(width, length, 1);
    card.lookAt(0, 0, 0);
    studio.add(card);
  }
  panel(0, 2.25, 3.8, 5.8, 0xfff7fa, 3.0);
  // The fill cards flank the white card across its narrow axis.
  panel(42, 2.0, 3.7, 6.2, 0xbf72c3, 1.8);
  panel(-56, 1.55, 5.2, 6.4, 0x76add0, 1.5);
  // Return reflectors remain visible in the metal when the gallery orbit passes behind the key.
  panel(137, 0.65, 2.7, 4.9, 0x9ca6d9, 1.9);
  panel(-141, 0.25, 2.5, 4.1, 0x96a3d8, 1.6);
  // A narrower silver strip beside the return gives the broad lumbar faces a moving highlight.
  panel(-93, 2.1, 1.15, 5.2, 0xf3edfa, 2.4);
  // Horizontal strip lights trace the superior and inferior rims of the vertebral bodies.
  panel(7, 5.4, 7.8, 2.0, 0xf3fcff, 8.5);
  panel(155, -3.2, 6.8, 1.6, 0xead6ff, 6.8);
  // Wide overhead and floor bounce cards catch the convex lips even on the return side.
  panel(105, 10.5, 15, 5.2, 0xe9faff, 13.0);
  panel(-60, -8.5, 13, 4.2, 0xf8edff, 11.0);
  const pmrem = new THREE.PMREMGenerator(renderer);
  try {
    return pmrem.fromScene(studio, 0.035);
  } finally {
    pmrem.dispose();
    geometry.dispose();
    materials.forEach((material) => material.dispose());
  }
}

// A small periodic 3D lattice supplies independent noise samples on every axis.
function noiseVolume() {
  const size = 32;
  const data = new Uint8Array(size ** 3);
  let seed = 8301;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = seed >>> 24;
  }
  const texture = new THREE.Data3DTexture(data, size, size, size);
  texture.format = THREE.RedFormat;
  texture.wrapS = texture.wrapT = texture.wrapR = THREE.RepeatWrapping;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const mineralFunctions = `
  uniform highp sampler3D mineralLattice;
  varying float vRestHeight; varying vec3 vStone;
  varying float vStoneScale;
  varying float vRailHeight;

  float mineralNoise(vec3 p) {
    vec3 f = fract(p);
    vec3 cell = floor(p) + f * f * (3.0 - 2.0 * f) + 0.5;
    return textureLod(mineralLattice, cell / float(textureSize(mineralLattice, 0).x), 0.0).r;
  }

  vec3 filmReflectance(float phase) {
    vec3 tint = mix(vec3(0.04, 0.12, 0.78), vec3(0.025, 0.72, 0.82), smoothstep(0.12, 0.40, phase));
    tint = mix(tint, vec3(0.14, 0.43, 0.34), smoothstep(0.40, 0.49, phase));
    tint = mix(tint, vec3(0.62, 0.25, 0.17), smoothstep(0.49, 0.56, phase));
    tint = mix(tint, vec3(0.51, 0.062, 0.36), smoothstep(0.56, 0.68, phase));
    return mix(tint, vec3(0.15, 0.08, 0.42), smoothstep(0.72, 0.92, phase));
  }
`;

export function createCrystalFinish(renderer: THREE.WebGLRenderer, lighting: CrystalLighting | null = amethystLighting) {
  const environment = studioEnvironment(renderer);
  const lattice = noiseVolume();
  const bone = new THREE.MeshPhysicalMaterial({
    color: 0x797e88,
    metalness: 0.83,
    roughness: 0.355,
    clearcoat: 0.18,
    clearcoatRoughness: 0.21,
    envMap: environment.texture,
    envMapIntensity: 0.92,
  });
  bone.onBeforeCompile = (shader) => {
    shader.uniforms["mineralLattice"] = { value: lattice };
    shader.vertexShader =
      "attribute float restHeight; varying float vRestHeight; varying vec3 vStone; varying float vStoneScale; varying float vRailHeight;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vStone = position;
        vRestHeight = restHeight;
        vStoneScale = length(modelMatrix[0].xyz);
        vec3 studioPoint = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vRailHeight = studioPoint.y + 0.2 * studioPoint.x;`,
      );
    shader.fragmentShader =
      mineralFunctions +
      shader.fragmentShader
        .replace(
          "#include <roughnessmap_fragment>",
          `
        const vec4 frequency = vec4(10.0, 25.0, 55.0, 113.0);
        const vec4 amplitude = vec4(0.40, 0.29, 0.20, 0.11);
        vec4 samples = vec4(mineralNoise(frequency.x * vStone), mineralNoise(frequency.y * vStone.yzx + vec3(7.2, 1.4, 3.8)),
          mineralNoise(frequency.z * vStone.zxy + 11.6), mineralNoise(frequency.w * vStone + 5.3));
        float footprint = max(length(dFdx(vStone)), length(dFdy(vStone)));
        vec4 bands = 1.0 - smoothstep(vec4(0.45), vec4(1.25), frequency * footprint);
        vec4 grain = mix(vec4(0.5), samples, bands);
        float strata = grain.x, coarse = grain.y, grit = grain.z;
        float fbm = dot(grain, amplitude);
        const vec4 poreWeights = vec4(0.0, 0.63, 0.37, 0.0);
        float lip = clamp((dot(grain, poreWeights) - 0.22) / 0.28, 0.0, 1.0);
        float pore = 1.0 - lip * lip * (3.0 - 2.0 * lip);
        float ridge = smoothstep(0.35, 0.68, fbm) * (1.0 - 0.72 * pore);
        // Differentiate the relief, holding pixel-footprint weights fixed to avoid second derivatives.
        vec4 slopeWeights = bands * (amplitude + poreWeights * (0.26 * 6.0 / 0.28) * lip * (1.0 - lip));
        vec2 reliefSlope = vStoneScale * 0.009 * vec2(dot(dFdx(samples), slopeWeights), dot(dFdy(samples), slopeWeights));
        float roughnessFactor = roughness + 0.073 * (1.0 - 2.0 * ridge);
        // Preserve the metal tint; the attached grain breaks up reflection width and direction.`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
        // Screen derivatives convert the object-space relief to a tangent gradient without UVs.
        vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
        vec3 tx = cross(dy, normal), ty = cross(normal, dx);
        float det = dot(dx, tx);
        vec3 slope = sign(det) * (reliefSlope.x * tx + reliefSlope.y * ty);
        normal = normalize(max(abs(det), 1e-10) * normal - slope);`,
        )
        .replace(
          "#include <lights_physical_fragment>",
          `#include <lights_physical_fragment>
        vec3 eye = normalize(vViewPosition);
        float incidence = saturate(dot(normal, eye));
        float rim = 1.0 - saturate(dot(nonPerturbedNormal, eye));
        vec3 filmPoint = vec3(vStone.x, vRestHeight, vStone.z);
        float tide = mineralNoise(2.8 * filmPoint + 0.65 * strata);
        float coverage = (0.40 + 0.60 * smoothstep(0.08, 0.75, rim))
          * smoothstep(0.16, 0.64, tide + 0.12 * (grit - 0.5)) * (1.0 - 0.18 * pore);
        // Approximate a thin film's palette from the optical path through the layer.
        float cosFilm = sqrt(1.0 - (1.0 - incidence * incidence) / (1.38 * 1.38));
        float opticalPath = 2.0 * 1.38 * mix(195.0, 445.0, 0.68 * tide + 0.32 * coarse) * cosFilm;
        vec3 film = filmReflectance(smoothstep(485.0, 1040.0, opticalPath));
        float coating = 1.0 - pow(1.0 - coverage, 1.8);
        material.specularColor = mix(material.specularColor, film, coating);
        // The metallic IBL lobe reads diffuseColor as its F0. Keep diffuseContribution neutral.
        vec3 patina = mix(material.diffuseColor, film * 0.65, coating);
        // The neutral top interface reflects more of the studio at grazing angles.
        material.diffuseColor = mix(patina, vec3(0.63, 0.66, 0.70), 0.65 * pow(1.0 - incidence, 3.0));
        material.specularColorBlended = mix(material.specularColor, material.diffuseColor, metalnessFactor);
        material.roughness = mix(material.roughness, 0.28, coverage);`,
        )
        .replace(
          "#include <lights_fragment_end>",
          `#include <lights_fragment_end>
        vec3 offset = (vRailHeight - vec3(3.75, 1.15, -1.55)) / vec3(0.66, 0.70, 0.76);
        vec3 pools = exp2(-2.0 * offset * offset);
        float fill = 0.29 + dot(pools, vec3(0.88, 0.76, 0.80));
        reflectedLight.indirectSpecular *= fill * (1.0 + 0.65 * coverage);
        reflectedLight.directSpecular *= 1.0 + 0.60 * coverage;`,
        );
  };
  if (lighting) applyCrystalLighting(bone, keyAzimuth, lighting);
  return {
    bone,
    dispose() {
      bone.dispose();
      lattice.dispose();
      environment.dispose();
    },
  };
}

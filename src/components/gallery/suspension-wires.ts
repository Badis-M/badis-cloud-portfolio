import {
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Matrix4,
  Mesh,
  PlaneGeometry,
  RawShaderMaterial,
  Vector2,
  Vector3,
} from "three";
import { sampleWire, wireReach, wireSegments, type WireAnchor } from "./suspension-path";

const wireVertex = `
  precision highp float;
  attribute vec2 uv;
  attribute vec3 position, nextPoint;
  uniform vec2 framing;
  uniform vec3 root;
  uniform float centerY;
  varying float side, screenRoot, lengthOnWire;
  varying vec2 radial;
  vec2 project(vec3 p) { return p.xy * 5.6 / (5.6-p.z); }
  void main() {
    float depth = 5.6-position.z;
    vec2 tangent = normalize(project(nextPoint)-project(position));
    vec2 across = vec2(-tangent.y,tangent.x);
    side = uv.x*2.-1.;
    radial = normalize(position.xz);
    float winding = atan(radial.y,radial.x);
    lengthOnWire = root.y-position.y;
    float width = .021 + .006 * abs(cos(winding+.3));
    vec2 surface = project(position) + across * side * width * 5.6/depth;
    screenRoot = .5 - .5*(centerY+project(root).y*framing.y);
    gl_Position=vec4((surface*framing+vec2(0.,centerY))*depth,(depth-4.9)*.54,depth);
  }`;

const wireFragment = `
  precision highp float;
  uniform vec2 pixel;
  uniform float cut, reveal, lightPhase;
  varying float side, screenRoot, lengthOnWire;
  varying vec2 radial;
  void main() {
    vec2 screen=gl_FragCoord.xy*pixel;
    float y=1.-screen.y;
    if (y >= cut-.1*screen.x) discard;
    float tip=mix(1.012,screenRoot-.012,reveal);
    float edge=1.-smoothstep(.66,1.,abs(side));
    float coverage=edge*smoothstep(tip-.004,tip+.008,y);
    if (coverage < .015) discard;

    float winding=atan(radial.y,radial.x);
    float foil=winding-lightPhase + .21*sin(.85*lengthOnWire) + 1.65*side;
    float narrow=pow(max(0.,cos(foil-.76)),19.);
    float returnLight=pow(max(0.,cos(foil+2.07)),13.);
    vec3 interference=.5+.5*cos(vec3(0.,2.09,4.19) + .4*lengthOnWire + .93*lightPhase + .58*side);
    vec3 tint=mix(vec3(.84,.85,.90),interference,.51);
    vec3 metal=mix(vec3(.047,.052,.066),vec3(.14,.16,.19),.5+.5*side);
    metal+=tint*(.77*narrow + .49*returnLight);
    gl_FragColor=vec4(metal, coverage);
  }`;

type ViewUniforms = {
  pixel: { value: Vector2 };
  framing: { value: Vector2 };
  cut: { value: number };
  centerY: { value: number };
};

export function createSuspensionWires(view: ViewUniforms, anchors: readonly WireAnchor[]) {
  const point = new Vector3(),
    neighbor = new Vector3(),
    transformed = new Vector3();
  const reveal = { value: 0 },
    lightPhase = { value: 0 };
  const wires = anchors.map((coordinates) => {
    const geometry = new PlaneGeometry(1, 1, 1, wireSegments);
    const positions = geometry.getAttribute("position") as Float32BufferAttribute;
    const neighbors = new Float32BufferAttribute(new Float32Array(positions.count * 3), 3);
    neighbors.setUsage(DynamicDrawUsage);
    positions.setUsage(DynamicDrawUsage);
    geometry.setAttribute("nextPoint", neighbors);
    const root = { value: new Vector3() };
    const material = new RawShaderMaterial({
      uniforms: { ...view, root, reveal, lightPhase },
      vertexShader: wireVertex,
      fragmentShader: wireFragment,
      side: DoubleSide,
      transparent: true,
    });
    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    return { anchor: new Vector3(...coordinates), root, positions, neighbors, mesh, lag: NaN };
  });
  return {
    meshes: wires.map(wire => wire.mesh),
    turn(orientation: Matrix4, twistLag: number, visibility = 1, phase = 0) {
      reveal.value = visibility;
      lightPhase.value = phase;
      for (const wire of wires) {
        wire.mesh.visible = visibility > 0;
        if (!wire.mesh.visible) continue;
        transformed.copy(wire.anchor).applyMatrix4(orientation);
        if (wire.lag === twistLag && transformed.equals(wire.root.value)) continue;
        wire.lag = twistLag;
        wire.root.value.copy(transformed);
        sampleWire(transformed, 0, twistLag, point);
        for (let i = 0; i <= wireSegments; i++) {
          sampleWire(transformed, ((i + 1) * wireReach) / wireSegments, twistLag, neighbor);
          const index = i * 2;
          for (let vertex = index; vertex <= index + 1; vertex++) {
            wire.positions.setXYZ(vertex, point.x, point.y, point.z);
            wire.neighbors.setXYZ(vertex, neighbor.x, neighbor.y, neighbor.z);
          }
          point.copy(neighbor);
        }
        wire.positions.needsUpdate = true;
        wire.neighbors.needsUpdate = true;
      }
    },
    dispose() {
      for (const wire of wires) {
        wire.mesh.geometry.dispose();
        wire.mesh.material.dispose();
      }
    },
  };
}

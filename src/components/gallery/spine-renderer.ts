import { createSectionPanels, firstStationY, stationYaw, stationDrop } from "./section-panels";
import { mobileSpineMedia, previewModelPath } from "./spine-preview";
import { fetchSpineModel } from "./spine-model";
import { createSpineBloom } from "./spine-bloom";
import * as THREE from "three";
import { createCrystalFinish, keyAzimuth } from "./crystal-finish";

// Each scan surface is a child of a Y-up pivot centered in its vertebral body.
function createScrollTwist(model: THREE.Group) {
  const box = new THREE.Box3();
  const levels = model.children
    .map((bone) => box.setFromObject(bone).getCenter(new THREE.Vector3()))
    .sort((a, b) => a.y - b.y);
  if (levels.length < 2) throw new Error("Missing thoracic vertebrae");
  const top = levels[levels.length - 1]!.y;
  const joints = model.children.map((pivot) => ({
    pivot,
    rest: pivot.position.clone(),
    phaseDelay: (top - pivot.position.y) * 0.68,
  }));
  let previousTurn = 0;
  return {
    levels,
    apply(turn: number) {
      if (turn === previousTurn) return;
      previousTurn = turn;
      for (const { pivot, rest, phaseDelay } of joints) {
        const phase = turn - phaseDelay;
        // The modulation slope stays below one, so every joint follows either direction of travel.
        pivot.rotation.y = 0.38 * (Math.sin(phase) + Math.sin(phaseDelay));
        pivot.position.x = rest.x + 0.08 * (Math.cos(phase) - Math.cos(phaseDelay));
      }
    },
  };
}

// Leave a paint opportunity between decoding the scan, capturing the studio and preparing the panels.
async function yieldForPaint(signal: AbortSignal) {
  await new Promise<void>((resolve) => window.setTimeout(resolve, 16));
  signal.throwIfAborted();
}

export async function startSpine(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  stops: HTMLElement[] = [],
) {
  const gl = canvas.getContext("webgl2", {
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  const conserveData = connection?.saveData || ["slow-2g", "2g"].includes(connection?.effectiveType ?? "");
  const mobile = window.matchMedia("(max-width: 730px)").matches;
  const fullPath = mobile ? "/models/spine-mobile.glb.gz" : "/models/spine.glb.gz";
  async function readScan(path: string) {
    const source = new URL(path, window.location.origin);
    const [bytes, { GLTFLoader }] = await Promise.all([
      fetchSpineModel(source, signal),
      import("three/addons/loaders/GLTFLoader.js"),
    ]);
    signal.throwIfAborted();
    // The static host can serve a gzip file either as encoded content or as a raw asset.
    const signature = new Uint8Array(bytes, 0, 2);
    const decoded = signature[0] === 0x1f && signature[1] === 0x8b
      ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()
      : bytes;
    signal.throwIfAborted();
    const asset = await new GLTFLoader().parseAsync(decoded, source.href);
    const model = asset.scene;
    const meshes: THREE.Mesh[] = [];
    const materials = new Set<THREE.Material>();
    model.updateMatrixWorld(true);
    const restPoint = new THREE.Vector3();
    model.traverse((mesh) => {
      if (!(mesh instanceof THREE.Mesh)) return;
      meshes.push(mesh);
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material])
        materials.add(material);
      if (signal.aborted) return;
      const positions = mesh.geometry.getAttribute("position");
      const restHeights = new Float32Array(positions.count);
      for (let i = 0; i < positions.count; i++) {
        restHeights[i] = restPoint
          .fromBufferAttribute(positions, i)
          .applyMatrix4(mesh.matrixWorld).y;
      }
      mesh.geometry.setAttribute("restHeight", new THREE.BufferAttribute(restHeights, 1));
      const bounds = mesh.userData["fullBounds"];
      if (bounds) {
        // The preview and detailed scan must give the camera exactly the same landmarks.
        mesh.geometry.boundingBox = new THREE.Box3(
          new THREE.Vector3().fromArray(bounds[0]),
          new THREE.Vector3().fromArray(bounds[1]),
        );
      }
    });
    for (const material of materials) material.dispose();
    if (signal.aborted) {
      for (const mesh of meshes) mesh.geometry.dispose();
      signal.throwIfAborted();
    }
    if (!meshes.length) throw new Error("Spine model contains no meshes");
    return { model, meshes };
  }
  let preview = window.matchMedia(mobileSpineMedia).matches && stops.length > 0;
  const scan = readScan(preview ? previewModelPath : fullPath).catch((error) => {
    if (!preview || signal.aborted) throw error;
    preview = false;
    console.warn("Spine preview unavailable, loading the detailed scan", error);
    return readScan(fullPath);
  });
  const lighting = fetchSpineModel(new URL("/assets/area-lights.bin", location.origin), signal);
  const [{model, meshes}, tableBytes] = await Promise.all([scan, lighting]);
  const cleanups: (() => void)[] = [
    () => {
      for (const mesh of meshes) mesh.geometry.dispose();
    },
  ];
  const dispose = () => {
    for (const cleanup of cleanups.splice(0).reverse()) cleanup();
  };
  try {
    signal.throwIfAborted();
    await yieldForPaint(signal);
    const renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
    cleanups.push(() => renderer.dispose());
    renderer.setClearColor(0, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const bloom = createSpineBloom(renderer);
    if (bloom) cleanups.push(() => bloom.dispose());
    renderer.transmissionResolutionScale = 0.5;
    const crystal = createCrystalFinish(renderer);
    cleanups.push(crystal.dispose);
    await yieldForPaint(signal);
    for (const mesh of meshes) mesh.material = crystal.bone;
    const scene = new THREE.Scene();
    const tableLength = 64 * 64 * 4;
    if (tableBytes.byteLength !== tableLength * 4) throw new Error("Invalid area-light lookup tables");
    const tables = [0, 1].map(i => {
      const data = new Uint16Array(tableBytes, i * tableLength * 2, tableLength);
      const table = new THREE.DataTexture(data, 64, 64, THREE.RGBAFormat, THREE.HalfFloatType);
      table.magFilter = THREE.LinearFilter;
      table.needsUpdate = true;
      cleanups.push(() => table.dispose());
      return table;
    });
    // Half-float textures are filterable in WebGL2 on both renderer capability paths.
    Object.assign(THREE.UniformsLib, {
      LTC_FLOAT_1: tables[0], LTC_FLOAT_2: tables[1], LTC_HALF_1: tables[0], LTC_HALF_2: tables[1],
    });
    scene.add(model);
    // Stagger the fixed softboxes along the rail so the next set of ridges catches light during the descent.
    function softbox(
      color: number,
      power: number,
      azimuth: number,
      y: number,
      width: number,
      height: number,
    ) {
      const light = new THREE.RectAreaLight(color, power, width, height);
      light.position.set(2.8 * Math.sin(azimuth), y, 2.8 * Math.cos(azimuth));
      light.lookAt(0, y - 0.9, 0);
      scene.add(light);
    }
    softbox(0xfff9f2, 0.94, keyAzimuth, 4.65, 2.8, 3.6);
    softbox(0xe0dce5, 0.92, keyAzimuth + 2.1, 2.05, 2.1, 2.8);
    softbox(0xd3e0e8, 1.04, keyAzimuth - 1.7, 0.15, 2.3, 2.6);
    softbox(0xd8dce2, 0.88, keyAzimuth + 0.75, -1.6, 2.0, 2.6);
    const camera = new THREE.PerspectiveCamera(33, 1, 0.05, 30);
    // Follow the centre of the real vertebrae, including the thoracic curvature.
    const twist = createScrollTwist(model);
    const { levels } = twist;
    // Anchor the first handoff in the same thoracic region, then travel toward the lumbar scan.
    const thoracicHeight = model.getObjectByName("T06")!.position.y;
    const lumbarHeight = model.getObjectByName("L01")!.position.y;
    const target = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const clipMatrix = new THREE.Matrix4();
    const clipUp = new THREE.Vector4();
    const clipPoint = new THREE.Vector4();
    // Return the world-space lift that puts this joint on the chosen viewport edge.
    function liftToEdge(joint: THREE.Vector3, edge: number) {
      clipPoint
        .set(joint.x, joint.y, joint.z, 1)
        .applyMatrix4(model.matrix)
        .applyMatrix4(clipMatrix);
      return (edge * clipPoint.w - clipPoint.y) / (clipUp.y - edge * clipUp.w);
    }
    const panels = createSectionPanels(scene, stops);
    cleanups.push(() => panels.dispose());
    await (bloom ? bloom.prepare(scene, camera) : renderer.compileAsync(scene, camera));
    signal.throwIfAborted();
    function render() {
      panels.updatePreviews(performance.now());
      if (bloom) bloom.render(scene, camera, canvas.width, canvas.height, renderer.getPixelRatio());
      else renderer.render(scene, camera);
    }
    return {
      dispose,
      refine: preview && !conserveData
        ? async () => {
            const detail = await readScan(fullPath);
            // Only replace surfaces, so the camera, animated pivots, cards and hit targets stay live.
            const byName = new Map(detail.meshes.map((mesh) => [mesh.name, mesh]));
            if (
              meshes.some((mesh) => !byName.has(mesh.name)) ||
              detail.meshes.length !== meshes.length
            ) {
              for (const mesh of detail.meshes) mesh.geometry.dispose();
              throw new Error("Spine preview and scan surfaces do not match");
            }
            for (const mesh of meshes) {
              mesh.geometry.dispose();
              mesh.geometry = byName.get(mesh.name)!.geometry;
            }
          }
        : undefined,
      hidePanels: panels.reset,
      reflection: panels.reflection.value,
      render,
      draw(
        width: number,
        height: number,
        step: number,
        viewport?: { rect: DOMRect; safeTop: number },
        rotation = 0,
        panelPivot = 0,
      ) {
        const mobile = width <= 730,
          aspect = width / height;
        const ratio = Math.min(window.devicePixelRatio || 1, 1.5, 1800 / Math.max(width, height));
        if (
          canvas.width !== Math.floor(width * ratio) ||
          canvas.height !== Math.floor(height * ratio)
        ) {
          renderer.setPixelRatio(ratio);
          renderer.setSize(width, height, false);
        }
        const y =
          step < 1
            ? THREE.MathUtils.lerp(3.45, firstStationY, step)
            : firstStationY - stationDrop * (step - 1);
        const framing = THREE.MathUtils.smoothstep(step, 0, 1);
        const distance = (mobile ? 5.1 : 4.65) + 0.55 * framing;
        const portraitFov = THREE.MathUtils.radToDeg(2 * Math.atan(0.65 / aspect / 2));
        camera.aspect = aspect;
        camera.fov = mobile
          ? portraitFov
          : width < 800
            ? THREE.MathUtils.lerp(33, portraitFov, framing)
            : 33;
        const baseScale = THREE.MathUtils.lerp(
          0.69,
          0.495,
          THREE.MathUtils.smoothstep(aspect, 0.55, 1.5),
        );
        // Keep the terminal vertebrae outside the picture, including on tall portrait screens.
        const upper = levels[levels.length - 1]!.y;
        const lower = levels[0]!.y;
        const halfView =
          (distance + 0.48) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) + 0.12;
        const scale = Math.max(baseScale, (2 * halfView) / (upper - lower - 0.9));
        const clearance = halfView / scale;
        const start = Math.min(thoracicHeight, upper - clearance);
        const finish = Math.max(lumbarHeight, lower + clearance);
        const path = THREE.MathUtils.clamp((step - 1) / Math.max(1, stops.length - 1), 0, 1);
        const sampledHeight = THREE.MathUtils.lerp(start, finish, path);
        model.scale.setScalar(scale);
        model.position.y = y - sampledHeight * scale;
        const i = Math.max(
          1,
          levels.findIndex((v) => v.y >= sampledHeight),
        );
        const lo = levels[i - 1]!,
          hi = levels[i]!;
        target.lerpVectors(
          lo,
          hi,
          THREE.MathUtils.clamp((sampledHeight - lo.y) / (hi.y - lo.y), 0, 1),
        );
        target.multiplyScalar(scale);
        target.y = y;
        const turn = viewport ? rotation : 0;
        twist.apply(turn);

        const orbit = Math.max(0, step - 1);
        const angle = stationYaw(orbit);
        model.rotation.y = viewport ? turn + angle - stationYaw(0) : 0;
        // Put the sampled centre on the orbit axis. The camera and the cards share that same axis.
        target.applyAxisAngle(up, model.rotation.y);
        model.position.x = -target.x;
        model.position.z = -target.z;
        camera.position.set(Math.sin(angle) * distance, y + 0.18, Math.cos(angle) * distance);
        camera.lookAt(0, y, 0);
        camera.updateProjectionMatrix();
        // Perspective shortens the far side of the curve as the orbit turns.
        // Correct only the column vertically, independently of the projected cards.
        camera.updateMatrixWorld();
        model.updateMatrix();
        clipMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        clipUp.set(0, 1, 0, 0).applyMatrix4(clipMatrix);
        const minLift = liftToEdge(levels[levels.length - 1]!, 1.07);
        const maxLift = liftToEdge(levels[0]!, -1.07);
        model.position.y += THREE.MathUtils.clamp(0, minLift, maxLift);
        if (viewport) panels.project(camera, viewport.rect, viewport.safeTop, step, panelPivot, y);
        else panels.reset();
        render();
      },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}

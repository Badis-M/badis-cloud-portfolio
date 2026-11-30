import * as THREE from "three";
import { createPanelGeometry, createPanelGlass, panelFront, panelHeight } from "./panel-glass";

const galleryYaw = 2.16;
export function stationYaw(index: number) {
  // The last station sits on the far side during the first handoff.
  return galleryYaw + 1.38 * index + 1.2 * THREE.MathUtils.smoothstep(index, 1, 2);
}
export const stationDrop = 0.55;
export const firstStationY = 1.22;

const angularPitch = THREE.MathUtils.degToRad(65);

export function createSectionPanels(scene: THREE.Scene, stops: HTMLElement[]) {
  const geometry = createPanelGeometry();
  const ceilingNdc = { value: 1 };
  const reflection = { value: new THREE.Vector2() };
  const firstFace = stops[0]?.querySelector<HTMLElement>(".section-panel");
  const fontFamily = firstFace ? getComputedStyle(firstFace).fontFamily : "monospace";
  const screens = stops.map((stop, index) => {
    const face = stop.querySelector<HTMLElement>(".section-panel")!;
    const source = face.querySelector<HTMLElement>(".preview-board")!;
    const panel = createPanelGlass(index, geometry, ceilingNdc, reflection, source);
    scene.add(panel.body);
    const link = face.querySelector("a")!;
    panel.body.name = link.hash;
    return {
      stop,
      face,
      panel,
      link,
      title: link.querySelector(".panel-title")!,
      label: "",
      compact: false,
    };
  });
  // A CanvasTexture retains the pixels of the fallback if the font arrives after the first draw.
  let disposed = false;
  void document.fonts
    .load(`400 104px ${fontFamily}`, "EXPÉRIENCES MÉTHODE")
    .then(() => {
      if (!disposed)
        for (const screen of screens) {
          if (screen.label) screen.panel.setLabel(screen.label, screen.compact);
        }
    })
    .catch((error) => console.warn("Panel lettering is using a fallback font", error));
  const entryOffset = new THREE.Vector3();
  const clipCenter = new THREE.Vector4();
  const clipUp = new THREE.Vector4();
  const point = new THREE.Vector3(),
    local = new THREE.Matrix4(),
    pixels = new THREE.Matrix4();
  const projection = new THREE.Matrix4(),
    transform = new THREE.Matrix4();
  function reset() {
    for (const { stop, face, panel } of screens) {
      panel.body.visible = false;
      stop.style.removeProperty("z-index");
      face.style.removeProperty("transform");
      face.style.removeProperty("visibility");
    }
  }
  reset();
  return {
    reset,
    reflection,
    updatePreviews(now: number) {
      for (const { link, panel } of screens) {
        const start = panel.body.visible ? link.dataset.previewStart : undefined;
        panel.updatePreview(start === undefined ? undefined : Number(start), now);
      }
    },
    project(
      camera: THREE.PerspectiveCamera,
      canvas: DOMRect,
      safeTop: number,
      step: number,
      pivot: number,
      cameraTargetY: number,
    ) {
      const { width, height } = canvas;
      const aspect = width / height;
      const compact = aspect < 0.85;
      const nearDepth = 1.22;
      const distance = Math.hypot(camera.position.x, camera.position.z) - nearDepth;
      const fieldHeight = 2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      const panelShare = THREE.MathUtils.lerp(
        0.69,
        0.53,
        THREE.MathUtils.smoothstep(aspect, 0.75, 1.55),
      );
      const panelWidth = fieldHeight * Math.min(aspect * panelShare, 0.98);
      const sideRadius = panelWidth * 0.83;
      const depthRadius = THREE.MathUtils.clamp(panelWidth * 0.45, 0.93, 1.05);
      const entry = 1 - THREE.MathUtils.smoothstep(step, 0, 1);
      const rise = fieldHeight * (compact ? 0.205 : 0.225);
      const nearPitch = compact ? 0.235 : 0.27;
      const farPitch = 0.035;
      ceilingNdc.value = 1 - (2 * (safeTop - canvas.top)) / height;
      const travel = Math.max(0, step - 1);
      const bearing = stationYaw(travel);
      const sinBearing = Math.sin(bearing),
        cosBearing = Math.cos(bearing);
      camera.updateMatrixWorld();
      entryOffset.set(0, 0, 0);
      if (step < 1) {
        // Land on the first tread along the central axis of the diagonal reveal.
        point.set(depthRadius * sinBearing, cameraTargetY, depthRadius * cosBearing);
        entryOffset.copy(point).project(camera);
        entryOffset.y -= 0.4 * entry;
        point.y = firstStationY;
        entryOffset.unproject(camera).sub(point);
      }
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      const stationY = firstStationY - stationDrop * travel;
      const frontNdc = point
        .set(depthRadius * sinBearing, stationY, depthRadius * cosBearing)
        .add(entryOffset)
        .applyMatrix4(projection).y;
      const roomBelow = Math.max(0.06, (1 + frontNdc) / 2 - 0.08);
      clipUp.set(0, 1, 0, 0).applyMatrix4(projection);
      // Read layout before writing the projected poses. The stops remain native scroll anchors.
      const bounds = screens.map(({ face }) => ({
        w: face.offsetWidth,
        h: face.offsetHeight,
      }));
      pixels.set(
        width / 2,
        0,
        0,
        width / 2 + canvas.left,
        0,
        -height / 2,
        0,
        height / 2 + canvas.top - safeTop,
        0,
        0,
        1,
        0,
        0,
        0,
        0,
        1,
      );
      let previousLevelY = Infinity;
      screens.forEach((screen, i) => {
        const { stop, face, panel } = screen;
        const { body, face: glass } = panel;
        const label = screen.title.textContent ?? "";
        const smallTypeArea = width < 650;
        if (screen.label !== label || screen.compact !== smallTypeArea) {
          panel.setLabel(label, smallTypeArea);
          screen.label = label;
          screen.compact = smallTypeArea;
        }
        const { w, h } = bounds[i]!;
        if (!w || !h) return;
        const phase = i - travel;
        // A common orbit keeps the silhouettes together as they pass behind the column.
        const orbitAngle = phase * angularPitch;
        const arcSide = Math.sin(orbitAngle);
        const arcDepth = Math.cos(orbitAngle);
        const lateral = sideRadius * arcSide;
        const depth = depthRadius * arcDepth;
        const levelY = stationY - rise * phase;
        body.position
          .set(
            lateral * cosBearing + depth * sinBearing,
            levelY,
            depth * cosBearing - lateral * sinBearing,
          )
          .add(entryOffset);
        if (phase > 0) {
          // Perspective pulls distant centers toward the horizon. Keep a descending
          // pitch in the image, tapering the gap so the lower turns still peek into view.
          const nearDrop = -roomBelow * Math.expm1((-(nearPitch - farPitch) * phase) / roomBelow);
          const targetNdc = frontNdc - 2 * (nearDrop + farPitch * phase);
          const { x, y, z } = body.position;
          clipCenter.set(x, y, z, 1).applyMatrix4(projection);
          // Solve clip.y / clip.w for world Y only, keeping the horizontal orbit and panel scale intact.
          body.position.y +=
            (targetNdc * clipCenter.w - clipCenter.y) / (clipUp.y - targetNdc * clipUp.w);
        }
        // On the far turn, perspective compensation must still leave each tread below its predecessor.
        body.position.y = Math.min(body.position.y, previousLevelY - rise * (farPitch / nearPitch));
        previousLevelY = body.position.y;
        body.rotation.y = bearing + orbitAngle + pivot;
        body.scale.setScalar(panelWidth * 0.95);
        body.updateMatrixWorld();
        let minY = Infinity,
          maxY = -Infinity,
          left = Infinity,
          right = -Infinity;
        for (const x of [-0.505, 0.505])
          for (const y of [-panelHeight / 2 - 0.004, panelHeight / 2 + 0.004])
            for (const z of [-panelFront - 0.004, panelFront + 0.004]) {
              point.set(x, y, z).applyMatrix4(body.matrixWorld).applyMatrix4(projection);
              minY = Math.min(minY, point.y);
              maxY = Math.max(maxY, point.y);
              left = Math.min(left, point.x);
              right = Math.max(right, point.x);
            }
        // The fourth station first becomes visible on the far turn.
        panel.reveal.value = i === 3 ? 1 - THREE.MathUtils.smoothstep(phase, 1.55, 2) : 1;
        body.visible =
          panel.reveal.value > 0 && minY < ceilingNdc.value && maxY > -1 && left < 1 && right > -1;
        face.style.visibility = body.visible ? "visible" : "hidden";
        if (!body.visible) return;
        panel.lightLevel.value = THREE.MathUtils.lerp(
          0.46,
          1,
          THREE.MathUtils.smoothstep(arcDepth, -0.85, 0.78),
        );
        const viewDepth = point.copy(body.position).applyMatrix4(camera.matrixWorldInverse).z;
        stop.style.zIndex = String(Math.round(1000 + viewDepth * 50));
        local.set(1 / w, 0, 0, -0.5, 0, -1 / h, 0, 0.5, 0, 0, 1, 0, 0, 0, 0, 1);
        transform.copy(pixels).multiply(projection).multiply(glass.matrixWorld).multiply(local);
        face.style.transform = "matrix3d(" + transform.elements.join(",") + ")";
      });
    },
    dispose() {
      disposed = true;
      reset();
      for (const { panel } of screens) {
        scene.remove(panel.body);
        panel.dispose();
      }
      geometry.frame.dispose();
      geometry.face.dispose();
    },
  };
}

import type { APIRoute } from "astro";
import { RectAreaLightTexturesLib } from "three/addons/lights/RectAreaLightTexturesLib.js";

// Serialize Three's own 64×64 lookup tables at build time instead of shipping their JS literals.
export const GET: APIRoute = () => {
  const { LTC_HALF_1, LTC_HALF_2 } = RectAreaLightTexturesLib.init();
  const tables = [LTC_HALF_1, LTC_HALF_2];
  const packed = new Uint16Array(2 * 64 * 64 * 4);
  for (const [index, table] of tables.entries()) {
    const data = table.image.data;
    if (!(data instanceof Uint16Array) || data.length !== 64 * 64 * 4) throw new Error("Unexpected half-float lookup table");
    packed.set(data, index * 64 * 64 * 4);
    table.dispose();
  }
  return new Response(packed.buffer, { headers: { "Content-Type": "application/octet-stream" } });
};

import { ExtrudeGeometry, Path, Shape, TorusGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { titleSampling } from "./emblem-title";
import { emblemScale } from "./suspension-path";

function letterB() {
  const shape = new Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0, 100);
  shape.lineTo(38, 100);
  shape.bezierCurveTo(72, 100, 77, 67, 57, 51);
  shape.bezierCurveTo(82, 41, 78, 0, 42, 0);
  shape.closePath();

  const upper = new Path();
  upper.moveTo(14, 59);
  upper.lineTo(38, 59);
  upper.bezierCurveTo(61, 59, 61, 86, 38, 86);
  upper.lineTo(14, 86);
  upper.closePath();

  const lower = new Path();
  lower.moveTo(14, 14);
  lower.lineTo(40, 14);
  lower.bezierCurveTo(67, 14, 67, 45, 40, 45);
  lower.lineTo(14, 45);
  lower.closePath();
  shape.holes.push(upper, lower);
  return shape;
}

function letterM() {
  const shape = new Shape();
  shape.moveTo(0, 0);
  for (const [x, y] of [
    [0, 100],
    [14, 100],
    [45, 42],
    [76, 100],
    [90, 100],
    [90, 0],
    [76, 0],
    [76, 73],
    [49, 24],
    [41, 24],
    [14, 73],
    [14, 0],
  ] as const) {
    shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

export function makeGlassEmblem() {
  // Keep the selected study's tracking, counters and optical height inside the ring.
  const letters = [letterB(), letterM()].map((outline, index) => {
    const part = new ExtrudeGeometry(outline, {
      depth: 6 / 0.535,
      bevelSize: 2 / 0.535,
      bevelThickness: 2 / 0.535,
      bevelSegments: 5,
      curveSegments: 14,
      steps: 1,
    });
    part.scale(0.535, 0.535, 0.535);
    part.translate(-47.6 + index * 88 * 0.535, -26.75, -3);
    return part.scale(1, 1.18, 1);
  });
  const ring = new TorusGeometry(79, 6.1, 32, 160).scale(1, 1, 4.5 / 5.1);
  const geometry = mergeGeometries([ring.toNonIndexed(), ...letters]);
  if (!geometry) throw new Error("Cannot merge the glass emblem surfaces");
  return geometry.scale(emblemScale, emblemScale, emblemScale);
}

export const glassFragmentShader = `
precision highp float;
varying vec3 N, P, L;
uniform vec2 pixel, framing;
uniform float cut, nearShot, shine, phase;
${titleSampling}
float sat(float x) { return clamp(x, 0., 1.); }

float softPanel(vec3 ray, vec3 aim, vec3 across, vec2 extent, float softness) {
  aim = normalize(aim);
  across = normalize(across - aim * dot(across, aim));
  vec3 up = cross(aim, across);
  float facing = dot(aim, ray);
  vec2 p = vec2(dot(ray, across), dot(ray, up)) / max(.05, facing);
  vec2 edge = abs(p) - extent;
  float distance = max(edge.x, edge.y);
  return smoothstep(.0, .16, facing) * (1. - smoothstep(-softness, softness, distance));
}

float speck(vec2 p) {
  vec3 h = fract(vec3(p.xyx) * vec3(.1031,.11369,.13787));
  h += dot(h, h.yzx + 19.19);
  return fract((h.x+h.y)*h.z);
}
float inclusion(vec2 p) {
  vec2 i=floor(p), g=fract(p);
  g=g*g*(3.-2.*g);
  return mix(mix(speck(i),speck(i+vec2(1.,0.)),g.x),
             mix(speck(i+vec2(0.,1.)),speck(i+vec2(1.)),g.x),g.y);
}

vec3 inkRay(vec2 uv, vec2 ray, float split) {
  vec2 prism = ray * split;
  return vec3(titleCoverage(uv + ray - prism), titleCoverage(uv + ray), titleCoverage(uv + ray + prism));
}

void main() {
  vec2 uv = gl_FragCoord.xy * pixel;
  if ((1. - uv.y >= cut - .1 * uv.x) != (nearShot > .5)) discard;
  vec3 eye = normalize(vec3(0., 0., 5.6) - P);
  vec3 n = normalize(N);
  if (dot(eye, n) < 0.) n = -n;
  float facing = sat(dot(eye, n));
  float grazing = pow(1. - facing, 2.);
  vec2 xy = L.xy / 1.125;
  float ring = smoothstep(.76, .85, length(xy));
  float radius = clamp((length(xy) - .9283) / .0717, -1., 1.);
  float path = sqrt(max(0., 1. - radius * radius));
  float thick = mix(.58 + .25 * grazing, .25 + .75 * path, ring);
  float t = phase;
  vec3 reflectRay = reflect(-eye, n);
  vec3 throughRay = refract(-eye, n, 1. / 1.51);

  // A short path through each bevel bends the printed strokes and splits only their high-contrast edges.
  vec2 lens = P.xy * .09 + n.xy * (.60 + .19 * thick) + throughRay.xy * .22;
  vec2 shift = 1.125 * framing * lens * .044;
  vec3 ink = vec3(0.);
  if (nearShot > .5) {
    vec3 primary = inkRay(uv, shift * 1.35, .04);
    vec3 secondSurface = inkRay(uv, -shift * .35, .015);
    ink = mix(primary, secondSurface, .32);
  }

  // Polished glass reflects a few large studio sources. Their size and placement are fixed in space.
  float lightDrift = .14 * sin(t * .63);
  float sky = softPanel(reflectRay, vec3(-.25 + lightDrift, .88, .65),
                        vec3(.97, -.18, .08), vec2(.92, .28), .14);
  float leftBox = softPanel(reflectRay, vec3(-.84, .28 + lightDrift, .69),
                            vec3(.12, 1., -.12), vec2(.90, .21), .15);
  float rimBox = softPanel(reflectRay, vec3(.77, -.47, .62),
                           vec3(.20, 1., .16), vec2(.64, .065), .035);
  float bounce = softPanel(reflectRay, vec3(-.22, -.88, .15),
                           vec3(1., -.12, -.09), vec2(.85, .15), .21);
  float strip = softPanel(reflectRay, vec3(-.76, .42 + lightDrift, .65),
                          vec3(.18, 1., -.09), vec2(.45, .039), .034);

  // The long dark flank and the brighter opposing cut are two different optical paths.
  float flank = sat(.42 - .50 * n.x + .19 * n.y);
  vec3 glass = vec3(.075, .102, .15);
  vec3 transmission = vec3(.47, .55, .66);
  float through = .68 * (1. - .42 * grazing);
  float filmHue = .5 + .5 * sin(4.2 * facing + xy.y * 2.4 - xy.x * 1.6 + .17 * sin(t * .53));
  vec3 edgeTint = mix(vec3(.37,.79,.75), vec3(.72,.49,.79), filmHue);
  vec3 pale = mix(vec3(.86,.93,.97), edgeTint, .12);
  vec3 source = vec3(.86,.91,.97) * sky * .85
              + pale * leftBox * .72
              + vec3(.98,.965,1.) * (strip * 1.22 + rimBox * .86)
              + mix(vec3(.60,.63,.68),edgeTint,.56) * bounce * .55;
  float fresnel = .047 + .953 * pow(1. - facing, 4.5);
  float polish = .76;
  vec3 reflected = source * (polish + .80*fresnel);
  vec3 rimTransmission = edgeTint * .082 *
                         (grazing + thick*.30) * (.27 + flank);
  // The wound-up light on a rear bevel vanishes as the face rotates away from its source.
  vec3 backRay = reflect(throughRay, normalize(vec3(-n.xy, n.z+.13)));
  float internal = softPanel(backRay, vec3(.32,-.69,-.49), vec3(.95,.3,0.), vec2(.61,.13), .12);
  vec3 milk = mix(vec3(.57,.83,.93),vec3(.83,.68,.88),filmHue);
  reflected += internal * milk * .16 * (.31 + .69 * thick);
  vec3 darkRoom = vec3(.037,.055,.071);
  vec2 worldXY = P.xy / 1.125;
  float az = atan(xy.y, xy.x);
  // A broad ceiling card and its internal return concentrate at opposite arcs.
  float crown = exp(-6.0*(1.-cos(az-2.30-lightDrift)));
  float foot = exp(-6.8*(1.-cos(az+.66-lightDrift)));
  float sidewall = exp(-3.6*(1.-cos(az-.20)));
  float vein = .40*sin(az*11.+1.62*sin(az*3.4)) + .20*sin(az*28.+radius*2.6);
  float across = radius + .18*vein;
  float strata = inclusion(vec2(az*23.+2.6*across,across*3.3+1.8*sin(az*4.)));
  float polishMarks = inclusion(xy*vec2(150.,220.) + strata*3.);
  float interior = inclusion(xy*11. + 2.8*inclusion(xy*7.));
  float glint = exp(-pow(abs((across+.38)/.25),2.));
  float bevel = .30+.70*abs(dot(n,normalize(vec3(-.29,.66,.73))));
  vec3 pearl = mix(vec3(.79,.91,.89),vec3(.98,.90,.98), .5+.5*sin(az*2.13));
  vec3 bottom = vec3(.63,.68,.80);
  vec3 top = mix(pearl, vec3(1.,.99,1.), .4 + .38*glint);
  reflected += ring*(top*crown*(.50+.86*glint) + bottom*foot*(.23+1.34*glint))*bevel;
  reflected += ring*sidewall*vec3(.12,.17,.23)*(.55+.45*thick);
  // Slightly different image paths in the cut facets produce a broken luminous return at the letters.
  vec2 tap = framing * vec2(.013,.006);
  vec3 caustic = nearShot>.5 ? .5*(inkRay(uv,shift+tap,.08)+inkRay(uv,shift-tap,.08)) : vec3(0.);
  reflected += caustic*.15*(.42+grazing);
  float grainWeight = .027*(ring + (1.-ring)*.64);
  reflected *= 1.+(polishMarks-.5)*grainWeight*2.+(strata-.5)*.17*ring;
  rimTransmission += ring * (strata-.46) * .07 * vec3(.45,.75,.83) * (crown+foot+sidewall*.5);
  float plane = worldXY.y + worldXY.x*-.58 + .25*n.x - .13*n.z + .065*sin(5.*xy.x);
  plane += (interior-.5)*.022;
  float topLight = exp(-pow(abs((plane-.185-lightDrift)/ .175),2.));
  float baseLight = exp(-pow(abs((plane+.27-lightDrift)/.115),2.));
  vec3 bevelColor = vec3(.79,.83,.87);
  reflected += (1.-ring)*((.75+.56*grazing)*bevelColor*topLight + bottom*baseLight*.45);

  // The grazing arc picks up a violet return from the second surface.
  float returnLight = .5 + .5 * cos(2. * az - .08 * phase);
  reflected *= .53 + .55 * returnLight;
  rimTransmission += ring * vec3(.25, .09, .38) * pow(grazing, .8) * (.35 + .65 * returnLight);
  vec3 radiance = glass*(.32 + .44*flank) + rimTransmission + reflected;
  vec3 background = mix(darkRoom, vec3(.946,.955,.947)*transmission, ink);
  vec3 image = background * through + radiance;
  // Preserve the white peaks in the letters while giving studio highlights a gentle shoulder.
  vec3 shoulder = max(image - .72, vec3(0.));
  image = min(image, vec3(.72)) + .32 * (1. - exp(-shoulder/.32));
  float alpha = 1. - .56 * (1. - max(ink.r,max(ink.g,ink.b))) *
                   (1. - sat(max(radiance.r,max(radiance.g,radiance.b)))) * (1.-.62*fresnel);
  gl_FragColor = vec4(clamp((image*sat(shine/1.42) - darkRoom*(1.-alpha))/max(.001,alpha),0.,1.),alpha);
}`;

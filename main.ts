// Wordless Standoff: Robot Vacuum vs. One Stubborn Sock
// A program that draws one wordless visual-comedy picture, offline, with no
// dependencies: a tiny software rasteriser plus a PNG encoder written here.
// Output: /output/entry.png (override with ENTRY_OUT), 1024x1024, no text.
//
// Scene idea: high noon on the living-room rug. The rug is the western main
// street in perspective, a round window is the noon sun, a ball of lint rolls
// between the rivals like a tumbleweed. Left: a round robot vacuum in a
// cowboy hat, side-brush bristles spread like a gunslinger's fingers hovering
// over the holster. Right: one lone sock standing its ground, arms crossed,
// bandana on, glaring back. Sweat, dust puffs and long shadows do the talking.

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const W = 1024, H = 1024;
const px = new Uint8Array(W * H * 3);

type RGB = [number, number, number];
const C = {
  wallTop: [250, 222, 168] as RGB, wallBot: [233, 168, 104] as RGB,
  sun: [255, 244, 196] as RGB, sunRing: [214, 132, 66] as RGB,
  floor: [150, 96, 58] as RGB, floorDark: [122, 74, 42] as RGB,
  rug: [166, 44, 44] as RGB, rugDark: [128, 30, 34] as RGB,
  cream: [246, 231, 199] as RGB, teal: [38, 110, 112] as RGB,
  ink: [43, 32, 28] as RGB, white: [255, 252, 246] as RGB,
  vacBody: [52, 74, 84] as RGB, vacTop: [96, 128, 140] as RGB,
  vacAccent: [240, 150, 52] as RGB, hat: [146, 96, 52] as RGB,
  hatDark: [110, 68, 36] as RGB, sock: [248, 240, 222] as RGB,
  sockStripe: [204, 52, 52] as RGB, bandana: [38, 110, 112] as RGB,
  dust: [238, 214, 170] as RGB, sweat: [96, 178, 230] as RGB,
  lint: [196, 164, 116] as RGB, shadow: [70, 36, 24] as RGB,
};

function blend(x: number, y: number, c: RGB, a = 1) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = px[i] * (1 - a) + c[0] * a;
  px[i + 1] = px[i + 1] * (1 - a) + c[1] * a;
  px[i + 2] = px[i + 2] * (1 - a) + c[2] * a;
}
function vGradient(y0: number, y1: number, top: RGB, bot: RGB) {
  for (let y = y0; y < y1; y++) {
    const t = (y - y0) / Math.max(1, y1 - y0);
    const c: RGB = [top[0] + (bot[0] - top[0]) * t, top[1] + (bot[1] - top[1]) * t, top[2] + (bot[2] - top[2]) * t];
    for (let x = 0; x < W; x++) blend(x, y, c);
  }
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB, a = 1) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) blend(x, y, c, a);
    }
}
function circle(cx: number, cy: number, r: number, c: RGB, a = 1) { ellipse(cx, cy, r, r, c, a); }
function ring(cx: number, cy: number, rx: number, ry: number, thick: number, c: RGB, a = 1) {
  for (let y = Math.floor(cy - ry - thick); y <= cy + ry + thick; y++)
    for (let x = Math.floor(cx - rx - thick); x <= cx + rx + thick; x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if (Math.abs(d - 1) * Math.min(rx, ry) <= thick / 2) blend(x, y, c, a);
    }
}
type Pt = [number, number];
function poly(pts: Pt[], c: RGB, a = 1) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.max(0, Math.floor(Math.min(...xs))), x1 = Math.min(W - 1, Math.ceil(Math.max(...xs)));
  const y0 = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(H - 1, Math.ceil(Math.max(...ys)));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    if (inside) blend(x, y, c, a);
  }
}
function line(x0: number, y0: number, x1: number, y1: number, thick: number, c: RGB, a = 1) {
  const r = thick / 2, len2 = (x1 - x0) ** 2 + (y1 - y0) ** 2 || 1;
  for (let y = Math.floor(Math.min(y0, y1) - r); y <= Math.max(y0, y1) + r; y++)
    for (let x = Math.floor(Math.min(x0, x1) - r); x <= Math.max(x0, x1) + r; x++) {
      const t = Math.max(0, Math.min(1, ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / len2));
      if (Math.hypot(x - (x0 + t * (x1 - x0)), y - (y0 + t * (y1 - y0))) <= r) blend(x, y, c, a);
    }
}
function outlinePoly(pts: Pt[], thick: number, c: RGB, a = 1) {
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
    line(x0, y0, x1, y1, thick, c, a);
  }
}

// ---------- backdrop: wall, noon-sun window, floor ----------
vGradient(0, 640, C.wallTop, C.wallBot);
circle(512, 268, 198, C.sunRing);
circle(512, 268, 182, C.sun);
circle(512, 268, 128, [255, 250, 222]);
line(512, 86, 512, 450, 13, C.sunRing);
line(330, 268, 694, 268, 13, C.sunRing);
for (const s of [-1, 1]) { // curtains tie the round window to the living room
  poly([[512 + s * 196, 92], [512 + s * 120, 92], [512 + s * 168, 300], [512 + s * 206, 452], [512 + s * 150, 452], [512 + s * 128, 300]], [150, 52, 52]);
  line(512 + s * 150, 110, 512 + s * 158, 440, 7, [116, 36, 40], 0.8);
}
for (const [x, y] of [[180, 120], [844, 120], [120, 430], [904, 430]] as Pt[])
  poly([[512, 268], [x - 60, y], [x + 60, y]], [255, 240, 190], 0.16); // light shafts
// low sofa back behind the rug: this duel happens in a living room
poly([[196, 668], [828, 668], [828, 560], [196, 560]], [74, 96, 102]);
for (const cx of [300, 512, 724]) ellipse(cx, 604, 104, 52, [88, 112, 118]);
line(196, 560, 828, 560, 10, [58, 78, 84]);
ellipse(196, 620, 34, 62, [66, 88, 94]); ellipse(828, 620, 34, 62, [66, 88, 94]);
vGradient(640, H, C.floor, C.floorDark);
for (let i = -6; i <= 6; i++) line(512 + i * 46, 640, 512 + i * 190, H, 5, C.floorDark, 0.55);
for (const y of [700, 790, 900]) line(0, y, W, y, 4, C.floorDark, 0.4);

// cactus houseplants flanking the street, saloon-style
for (const cx of [86, 938]) {
  poly([[cx - 42, 660], [cx + 42, 660], [cx + 30, 590], [cx - 30, 590]], [176, 92, 52]);
  line(cx, 596, cx, 470, 34, [62, 128, 74]);
  line(cx, 540, cx - 44, 540, 24, [62, 128, 74]); line(cx - 44, 540, cx - 44, 492, 24, [62, 128, 74]);
  line(cx, 512, cx + 44, 512, 24, [62, 128, 74]); line(cx + 44, 512, cx + 44, 466, 24, [62, 128, 74]);
}

// ---------- the rug: a western main street in perspective ----------
const rug: Pt[] = [[252, 648], [772, 648], [936, 1024], [88, 1024]];
poly(rug, C.rug);
poly([[286, 668], [738, 668], [876, 1024], [148, 1024]], C.cream);
poly([[308, 684], [716, 684], [842, 1024], [182, 1024]], C.teal);
poly([[332, 700], [692, 700], [806, 1024], [218, 1024]], C.rugDark);
for (let i = 0; i < 5; i++) { // receding diamonds down the middle of the street
  const t = i / 4, cy = 724 + t * 268, s = 16 + t * 40;
  poly([[512, cy - s], [512 + s * 0.62, cy], [512, cy + s], [512 - s * 0.62, cy]], C.cream, 0.85);
}
for (let x = 120; x <= 904; x += 28) line(x, 1006, x - 8, 1024, 6, C.cream); // fringe

// long noon shadows reaching toward each other
poly([[300, 830], [560, 884], [560, 916], [250, 872]], C.shadow, 0.35);
poly([[724, 838], [470, 890], [470, 922], [770, 880]], C.shadow, 0.35);
ellipse(292, 846, 208, 40, C.shadow, 0.4);
ellipse(736, 852, 150, 34, C.shadow, 0.4);

// ---------- left rival: robot vacuum gunslinger ----------
const vx = 272, vy = 716;
ellipse(vx, vy + 84, 188, 88, C.vacBody);                 // thick round body, side wall visible
ellipse(vx, vy + 44, 188, 86, C.vacTop);
ellipse(vx, vy + 28, 150, 64, [126, 156, 166]);
ring(vx, vy + 62, 188, 88, 9, C.ink, 0.5);                // bumper rim
circle(vx - 96, vy - 6, 38, C.vacBody);                   // lidar turret
circle(vx - 96, vy - 16, 27, C.vacAccent);
circle(vx - 96, vy - 16, 10, C.ink);
for (let i = 0; i < 4; i++) circle(vx - 140 + i * 32, vy + 104, 7, C.vacAccent); // status lights
// glaring eyes on the front face, locked on the sock
for (const ex of [vx + 78, vx + 138]) {
  circle(ex, vy + 6, 28, C.white); circle(ex + 12, vy + 8, 12, C.ink);
  circle(ex + 16, vy + 3, 4, C.white);
}
line(vx + 48, vy - 34, vx + 104, vy - 16, 13, C.ink);     // angry brows
line(vx + 168, vy - 34, vx + 114, vy - 16, 13, C.ink);
line(vx + 84, vy + 58, vx + 146, vy + 52, 9, C.ink);      // flat grim mouth
// cowboy hat worn on top, brim pulled low over the brows
poly([[vx + 16, vy - 52], [vx + 40, vy - 162], [vx + 112, vy - 168], [vx + 136, vy - 52]], C.hat);
poly([[vx + 24, vy - 80], [vx + 128, vy - 82], [vx + 136, vy - 52], [vx + 16, vy - 52]], C.hatDark);
ellipse(vx + 76, vy - 48, 118, 24, C.hat);
ring(vx + 76, vy - 48, 118, 24, 6, C.hatDark, 0.75);
// sheriff star pinned to the shell
{
  const star: Pt[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 13 : 30;
    star.push([vx - 34 + Math.cos(a) * r, vy + 66 + Math.sin(a) * r]);
  }
  poly(star, [250, 196, 44]); circle(vx - 34, vy + 66, 8, C.hatDark);
}
// side brush spread like fingers over the holster, clear of the tumbleweed
const bx = vx + 172, by = vy + 128;
for (let i = 0; i < 7; i++) {
  const ang = (-64 + i * 22) * Math.PI / 180;
  line(bx, by, bx + Math.cos(ang) * 56, by + Math.sin(ang) * 56, 9, C.vacAccent);
  circle(bx + Math.cos(ang) * 60, by + Math.sin(ang) * 60, 8, C.vacAccent);
}
circle(bx, by, 21, C.ink); circle(bx, by, 10, C.vacAccent);

// ---------- right rival: one stubborn sock, standing its ground ----------
const sx = 742;
// sock silhouette: upright leg, heel bump, toe pointing at the vacuum
const sockShape: Pt[] = [
  [sx - 58, 470], [sx + 62, 470], [sx + 62, 700], [sx + 96, 756],
  [sx + 88, 828], [sx - 118, 842], [sx - 168, 812], [sx - 150, 756],
  [sx - 58, 716],
];
poly(sockShape, C.sock);
outlinePoly(sockShape, 9, C.ink, 0.65);
circle(sx - 150, 786, 34, C.sock);                        // rounded toe
ring(sx - 150, 786, 34, 34, 7, C.ink, 0.5);
poly([[sx - 58, 470], [sx + 62, 470], [sx + 62, 540], [sx - 58, 540]], C.sockStripe); // cuff stripes
poly([[sx - 58, 500], [sx + 62, 500], [sx + 62, 518], [sx - 58, 518]], C.cream);
poly([[sx - 150, 756], [sx - 96, 744], [sx - 92, 838], [sx - 150, 830]], C.sockStripe, 0.9); // toe cap
poly([[sx + 30, 716], [sx + 92, 762], [sx + 86, 828], [sx + 34, 834]], [232, 214, 182]); // heel patch
for (let i = 0; i < 5; i++) line(sx + 38 + i * 11, 728 + i * 9, sx + 46 + i * 11, 736 + i * 9, 4, C.ink, 0.55); // stitches
// bandana tied round the cuff, knot flying
poly([[sx - 62, 452], [sx + 66, 452], [sx + 66, 484], [sx - 62, 484]], C.bandana);
poly([[sx + 62, 458], [sx + 132, 430], [sx + 118, 492], [sx + 64, 484]], C.bandana);
circle(sx + 66, 468, 15, [28, 84, 86]);
// glaring eye + brow, arms crossed in defiance
circle(sx - 18, 596, 30, C.white); circle(sx - 30, 598, 13, C.ink); circle(sx - 34, 592, 4, C.white);
line(sx - 58, 548, sx + 16, 566, 14, C.ink);
line(sx - 44, 664, sx + 8, 652, 10, C.ink);               // stubborn flat mouth
line(sx - 78, 622, sx + 66, 686, 32, C.ink, 0.65);        // crossed arms, outlined
line(sx - 78, 622, sx + 66, 686, 22, C.sock);
line(sx + 70, 618, sx - 66, 690, 32, C.ink, 0.65);
line(sx + 70, 618, sx - 66, 690, 22, [238, 226, 200]);
circle(sx + 70, 686, 18, C.ink, 0.65); circle(sx + 70, 686, 13, C.sock);
circle(sx - 70, 690, 18, C.ink, 0.65); circle(sx - 70, 690, 13, C.sock);

// ---------- tension: eye-line spark, sweat, dust, lint tumbleweed ----------
poly([[524, 612], [502, 656], [520, 654], [498, 700], [550, 644], [528, 646], [546, 612]], [250, 196, 44]);
for (const [x, y, s] of [[470, 566, 1], [640, 512, 0.9]] as [number, number, number][]) {
  poly([[x, y - 26 * s], [x + 15 * s, y + 8 * s], [x - 15 * s, y + 8 * s]], C.sweat);
  circle(x, y + 10 * s, 15 * s, C.sweat);
}
for (const [x, y, r] of [[150, 856, 30], [206, 884, 22], [884, 850, 28], [826, 882, 20], [512, 906, 24]] as [number, number, number][])
  circle(x, y, r, C.dust, 0.55);
const tx = 548, ty = 918;                                 // lint tumbleweed mid-street, low
for (let i = 0; i < 26; i++) {
  const a1 = i * 2.39996, r1 = 12 + (i % 5) * 8;
  const a2 = a1 + 1.9, r2 = 17 + ((i + 2) % 5) * 7;
  line(tx + Math.cos(a1) * r1, ty + Math.sin(a1) * r1 * 0.82,
       tx + Math.cos(a2) * r2, ty + Math.sin(a2) * r2 * 0.82, 5, C.lint, 0.9);
}
for (const dx of [-78, -58, 58, 78]) ring(tx + dx, ty + 6, 14, 10, 4, C.dust, 0.8); // motion puffs

// vignette
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const d = Math.hypot(x - 512, y - 512) / 724;
  if (d > 0.72) blend(x, y, C.shadow, Math.min(0.34, (d - 0.72) * 0.9));
}

// ---------- PNG encoder (no dependencies) ----------
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);
if (png.length > 1048576) throw new Error(`entry.png ${png.length} bytes exceeds 1 MiB gate`);
const out = process.env.ENTRY_OUT ?? '/output/entry.png';
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, png);
console.log(`wrote ${out}: ${W}x${H} PNG, ${png.length} bytes, wordless standoff drawn`);

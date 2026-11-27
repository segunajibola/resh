/**
 * Generates the DEMO imagery in public/demo as SVG still-life illustrations
 * (bottles on plinths, arches, soft shadows) in the RESH palette.
 *
 *   node scripts/generate-demo-art.mts
 *
 * These are stand-ins until real product photography is supplied: replace a
 * product's images in the admin (Phase 6), or drop photos in public/ and
 * update the URLs. Nothing else in the app depends on these files.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { demoArt, products } from "../src/lib/demo/catalog.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "demo");

const C = {
  ivory: "#FAF9F6",
  cream: "#F3EFE7",
  sand: "#E6D9C7",
  taupe: "#A89582",
  charcoal: "#25231F",
  gold: "#B49A72",
};

const SERIF = "'Cormorant Garamond', 'Cormorant', Georgia, 'Times New Roman', serif";
const SANS = "Inter, 'Helvetica Neue', Arial, sans-serif";

/* ---------------- colour helpers ---------------- */

function hexToRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
/** Mix a colour towards black (amount < 0) or white (amount > 0). */
function shade(hex: string, amount: number) {
  const target = amount < 0 ? 0 : 255;
  const t = Math.abs(amount);
  const [r, g, b] = hexToRgb(hex).map((v) => Math.round(v + (target - v) * t));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}
function isDark(hex: string) {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 110;
}
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

let uid = 0;
const id = (p: string) => `${p}${++uid}`;

/* ---------------- shared defs ---------------- */

function defs() {
  return `<defs>
    <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
    <filter id="softer" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="30"/></filter>
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/>
      <feColorMatrix values="0 0 0 0 0.15  0 0 0 0 0.14  0 0 0 0 0.12  0 0 0 0.05 0"/>
    </filter>
  </defs>`;
}

function grain(w: number, h: number) {
  return `<rect width="${w}" height="${h}" filter="url(#grain)"/>`;
}

function shadow(cx: number, y: number, rx: number, opacity = 0.18) {
  return `<ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="${Math.max(8, rx * 0.12)}" fill="${C.charcoal}" opacity="${opacity}" filter="url(#soft)"/>`;
}

/* ---------------- bottles ----------------
 * Each returns SVG drawn with its base centred at (cx, baseY), scaled by s.
 */

type BottleOpts = { cx: number; baseY: number; s: number; liquid: string; label?: { brand: string; name: string } };

function label(cx: number, cy: number, w: number, h: number, text: BottleOpts["label"], s: number, dark = false) {
  if (!text) return "";
  const fg = dark ? C.ivory : C.charcoal;
  const bg = dark ? C.charcoal : C.ivory;
  return `<g>
    <rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" fill="${bg}" opacity="0.94"/>
    <rect x="${cx - w / 2 + 4 * s}" y="${cy - h / 2 + 4 * s}" width="${w - 8 * s}" height="${h - 8 * s}" fill="none" stroke="${C.gold}" stroke-width="${0.8 * s}"/>
    <text x="${cx}" y="${cy - h * 0.08}" text-anchor="middle" font-family="${SANS}" font-size="${8.5 * s}" letter-spacing="${3.2 * s}" fill="${fg}">${esc(text.brand.toUpperCase())}</text>
    <text x="${cx}" y="${cy + h * 0.27}" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-size="${14 * s}" fill="${fg}">${esc(text.name)}</text>
  </g>`;
}

/** Square attar flacon with a tall gold cap — perfume oils. */
function oilBottle({ cx, baseY, s, liquid, label: lab }: BottleOpts) {
  const bw = 190 * s, bh = 200 * s, r = 20 * s;
  const bx = cx - bw / 2, by = baseY - bh;
  const nw = 54 * s, nh = 22 * s;
  const cw = 74 * s, ch = 150 * s;
  const clip = id("oil");
  const liquidTop = by + bh * 0.26;
  return `<g>
    ${shadow(cx, baseY + 4 * s, bw * 0.62)}
    <clipPath id="${clip}"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="${r}"/></clipPath>
    <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="${r}" fill="#ffffff" fill-opacity="0.35"/>
    <g clip-path="url(#${clip})">
      <rect x="${bx}" y="${liquidTop}" width="${bw}" height="${bh}" fill="${liquid}" opacity="0.92"/>
      <rect x="${bx}" y="${liquidTop}" width="${bw}" height="${6 * s}" fill="${shade(liquid, 0.35)}" opacity="0.7"/>
      <rect x="${bx + bw * 0.62}" y="${by}" width="${bw * 0.38}" height="${bh}" fill="${C.charcoal}" opacity="0.08"/>
      <rect x="${bx}" y="${baseY - 16 * s}" width="${bw}" height="${16 * s}" fill="#ffffff" opacity="0.28"/>
    </g>
    <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="${r}" fill="none" stroke="${C.charcoal}" stroke-opacity="0.22" stroke-width="${1.4 * s}"/>
    <rect x="${bx + 16 * s}" y="${by + 16 * s}" width="${12 * s}" height="${bh - 40 * s}" rx="${6 * s}" fill="#ffffff" opacity="0.55"/>
    <rect x="${cx - nw / 2}" y="${by - nh}" width="${nw}" height="${nh + 2}" fill="#ffffff" fill-opacity="0.45" stroke="${C.charcoal}" stroke-opacity="0.2" stroke-width="${1.2 * s}"/>
    <rect x="${cx - cw / 2}" y="${by - nh - ch}" width="${cw}" height="${ch}" rx="${8 * s}" fill="${C.gold}"/>
    <rect x="${cx - cw / 2}" y="${by - nh - ch}" width="${cw * 0.32}" height="${ch}" rx="${8 * s}" fill="#ffffff" opacity="0.22"/>
    <rect x="${cx + cw * 0.18}" y="${by - nh - ch}" width="${cw * 0.32}" height="${ch}" fill="${C.charcoal}" opacity="0.12"/>
    <rect x="${cx - cw / 2}" y="${by - nh - 18 * s}" width="${cw}" height="${5 * s}" fill="${shade(C.gold, -0.25)}"/>
    ${label(cx, by + bh * 0.6, 118 * s, 62 * s, lab, s)}
  </g>`;
}

/** Tall frosted cylinder with a pump — body mists. */
function mistBottle({ cx, baseY, s, liquid, label: lab }: BottleOpts) {
  const bw = 140 * s, bh = 370 * s, r = 18 * s;
  const bx = cx - bw / 2, by = baseY - bh;
  const clip = id("mist");
  const collarW = 72 * s, collarH = 24 * s;
  const pumpW = 46 * s, pumpH = 44 * s;
  return `<g>
    ${shadow(cx, baseY + 4 * s, bw * 0.66)}
    <clipPath id="${clip}"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="${r}"/></clipPath>
    <g clip-path="url(#${clip})">
      <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="${shade(liquid, 0.25)}"/>
      <rect x="${bx}" y="${by + bh * 0.18}" width="${bw}" height="${bh}" fill="${liquid}" opacity="0.65"/>
      <rect x="${bx + bw * 0.66}" y="${by}" width="${bw * 0.34}" height="${bh}" fill="${C.charcoal}" opacity="0.07"/>
      <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="#ffffff" opacity="0.18"/>
    </g>
    <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="${r}" fill="none" stroke="${C.charcoal}" stroke-opacity="0.16" stroke-width="${1.2 * s}"/>
    <rect x="${bx + 14 * s}" y="${by + 22 * s}" width="${10 * s}" height="${bh - 60 * s}" rx="${5 * s}" fill="#ffffff" opacity="0.5"/>
    <rect x="${cx - collarW / 2}" y="${by - collarH}" width="${collarW}" height="${collarH + 2}" rx="${3 * s}" fill="${C.gold}"/>
    <rect x="${cx - collarW / 2}" y="${by - collarH}" width="${collarW * 0.3}" height="${collarH + 2}" fill="#ffffff" opacity="0.25"/>
    <rect x="${cx - 6 * s}" y="${by - collarH - 14 * s}" width="${12 * s}" height="${16 * s}" fill="${shade(C.gold, -0.2)}"/>
    <rect x="${cx - pumpW / 2}" y="${by - collarH - 14 * s - pumpH}" width="${pumpW}" height="${pumpH}" rx="${6 * s}" fill="${C.ivory}" stroke="${C.charcoal}" stroke-opacity="0.15" stroke-width="${1.2 * s}"/>
    <rect x="${cx + pumpW / 2 - 2 * s}" y="${by - collarH - 14 * s - pumpH * 0.7}" width="${12 * s}" height="${8 * s}" rx="${2 * s}" fill="${C.ivory}" stroke="${C.charcoal}" stroke-opacity="0.15"/>
    ${label(cx, by + bh * 0.56, 108 * s, 60 * s, lab, s)}
  </g>`;
}

/** Matte aerosol can with a cap — body sprays. */
function sprayCan({ cx, baseY, s, liquid, label: lab }: BottleOpts) {
  const bw = 130 * s, bh = 360 * s;
  const bx = cx - bw / 2, by = baseY - bh;
  const shoulder = 26 * s;
  const capW = 118 * s, capH = 92 * s;
  const body = `M ${bx} ${baseY - 8 * s}
    L ${bx} ${by + shoulder}
    Q ${bx} ${by} ${bx + shoulder * 1.4} ${by}
    L ${bx + bw - shoulder * 1.4} ${by}
    Q ${bx + bw} ${by} ${bx + bw} ${by + shoulder}
    L ${bx + bw} ${baseY - 8 * s}
    Q ${bx + bw} ${baseY} ${bx + bw - 8 * s} ${baseY}
    L ${bx + 8 * s} ${baseY}
    Q ${bx} ${baseY} ${bx} ${baseY - 8 * s} Z`;
  const dark = isDark(liquid);
  return `<g>
    ${shadow(cx, baseY + 4 * s, bw * 0.7)}
    <path d="${body}" fill="${liquid}"/>
    <rect x="${bx + bw * 0.12}" y="${by + 10 * s}" width="${bw * 0.12}" height="${bh - 24 * s}" fill="#ffffff" opacity="${dark ? 0.12 : 0.3}"/>
    <rect x="${bx + bw * 0.7}" y="${by + 6 * s}" width="${bw * 0.3}" height="${bh - 14 * s}" fill="${C.charcoal}" opacity="0.12"/>
    <rect x="${bx}" y="${by + bh * 0.82}" width="${bw}" height="${3 * s}" fill="${C.gold}"/>
    <rect x="${cx - capW / 2}" y="${by - capH + 6 * s}" width="${capW}" height="${capH}" rx="${12 * s}" fill="${dark ? C.gold : C.charcoal}"/>
    <rect x="${cx - capW / 2}" y="${by - capH + 6 * s}" width="${capW * 0.28}" height="${capH}" rx="${12 * s}" fill="#ffffff" opacity="0.18"/>
    ${
      lab
        ? `<text x="${cx}" y="${by + bh * 0.36}" text-anchor="middle" font-family="${SANS}" font-size="${10 * s}" letter-spacing="${4.5 * s}" fill="${dark ? C.sand : C.charcoal}">${esc(lab.brand.toUpperCase())}</text>
           <text x="${cx}" y="${by + bh * 0.47}" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-size="${19 * s}" fill="${dark ? C.ivory : C.charcoal}">${esc(lab.name)}</text>
           <line x1="${cx - 18 * s}" y1="${by + bh * 0.52}" x2="${cx + 18 * s}" y2="${by + bh * 0.52}" stroke="${C.gold}" stroke-width="${1 * s}"/>`
        : ""
    }
  </g>`;
}

const bottleFor = { "perfume-oils": oilBottle, "body-mists": mistBottle, "body-sprays": sprayCan } as const;

/* ---------------- set pieces ---------------- */

function arch(x: number, y: number, w: number, h: number, fill: string, opacity = 1) {
  const r = w / 2;
  return `<path d="M ${x} ${y + h} L ${x} ${y + r} A ${r} ${r} 0 0 1 ${x + w} ${y + r} L ${x + w} ${y + h} Z" fill="${fill}" opacity="${opacity}"/>`;
}

function plinth(cx: number, topY: number, w: number, h: number, tone: string) {
  return `<g>
    <rect x="${cx - w / 2}" y="${topY}" width="${w}" height="${h}" fill="${tone}"/>
    <rect x="${cx - w / 2}" y="${topY}" width="${w}" height="${Math.min(18, h * 0.12)}" fill="${shade(tone, 0.35)}"/>
    <rect x="${cx + w * 0.18}" y="${topY}" width="${w * 0.32}" height="${h}" fill="${C.charcoal}" opacity="0.05"/>
  </g>`;
}

/** A dried botanical stem with small leaves. */
function stem(x: number, y: number, len: number, angle: number, color: string, opacity = 0.7) {
  const leaves = Array.from({ length: 7 }, (_, i) => {
    const t = 0.25 + (i / 7) * 0.7;
    const ly = -len * t;
    const side = i % 2 === 0 ? 1 : -1;
    return `<ellipse cx="${side * 14}" cy="${ly}" rx="16" ry="5" transform="rotate(${side * -35} ${side * 14} ${ly})" fill="${color}"/>`;
  }).join("");
  return `<g transform="translate(${x} ${y}) rotate(${angle})" opacity="${opacity}">
    <path d="M 0 0 Q 6 ${-len * 0.5} 0 ${-len}" stroke="${color}" stroke-width="2" fill="none"/>
    ${leaves}
  </g>`;
}

const backdrops = {
  cream: { bg: C.cream, arch: C.sand, plinth: shade(C.sand, -0.04) },
  sand: { bg: C.sand, arch: shade(C.cream, 0.1), plinth: shade(C.sand, -0.12) },
  ivory: { bg: C.ivory, arch: C.cream, plinth: C.sand },
};

function svg(w: number, h: number, body: string, title: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
${defs()}
${body}
${grain(w, h)}
</svg>`;
}

/* ---------------- product images ---------------- */

type P = (typeof products)[number];

function productFront(p: P) {
  const art = demoArt[p.slug];
  const b = backdrops[art.backdrop];
  const draw = bottleFor[p.category.slug as keyof typeof bottleFor];
  const s = p.category.slug === "perfume-oils" ? 1.35 : 1.15;
  return svg(
    800,
    1000,
    `<rect width="800" height="1000" fill="${b.bg}"/>
     ${arch(190, 150, 420, 700, b.arch)}
     ${plinth(400, 780, 460, 220, b.plinth)}
     ${stem(640, 785, 260, 14, C.taupe, 0.55)}
     ${draw({ cx: 400, baseY: 784, s, liquid: art.liquid, label: { brand: p.brand.name, name: p.name } })}`,
    `${p.name} by ${p.brand.name}`,
  );
}

function productDetail(p: P) {
  const art = demoArt[p.slug];
  const draw = bottleFor[p.category.slug as keyof typeof bottleFor];
  const dark = C.charcoal;
  const s = p.category.slug === "perfume-oils" ? 2.4 : 1.9;
  const baseY = p.category.slug === "perfume-oils" ? 1080 : 1150;
  return svg(
    800,
    1000,
    `<rect width="800" height="1000" fill="${dark}"/>
     <circle cx="560" cy="300" r="230" fill="${C.gold}" opacity="0.22" filter="url(#softer)"/>
     <circle cx="560" cy="300" r="150" fill="${C.gold}" opacity="0.18"/>
     ${draw({ cx: 400, baseY, s, liquid: art.liquid, label: { brand: p.brand.name, name: p.name } })}`,
    `${p.name} bottle detail`,
  );
}

function productNotes(p: P) {
  const art = demoArt[p.slug];
  const notes = p.notes ?? { top: [], heart: [], base: [] };
  const rows: Array<[string, string[]]> = [
    ["Top", notes.top],
    ["Heart", notes.heart],
    ["Base", notes.base],
  ];
  const rowSvg = rows
    .map(
      ([title, list], i) => `
      <text x="400" y="${470 + i * 120}" text-anchor="middle" font-family="${SANS}" font-size="15" letter-spacing="5" fill="${shade(C.taupe, -0.3)}">${title.toUpperCase()}</text>
      <text x="400" y="${510 + i * 120}" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-size="34" fill="${C.charcoal}">${esc(list.join(" · ") || "—")}</text>`,
    )
    .join("");
  return svg(
    800,
    1000,
    `<rect width="800" height="1000" fill="${C.ivory}"/>
     <rect x="60" y="60" width="680" height="880" fill="none" stroke="${C.sand}" stroke-width="2"/>
     <circle cx="400" cy="250" r="70" fill="${art.liquid}" opacity="0.9"/>
     <circle cx="400" cy="250" r="88" fill="none" stroke="${C.gold}" stroke-width="1.5"/>
     <text x="400" y="390" text-anchor="middle" font-family="${SERIF}" font-size="52" fill="${C.charcoal}">${esc(p.name)}</text>
     ${rowSvg}
     <text x="400" y="870" text-anchor="middle" font-family="${SANS}" font-size="13" letter-spacing="6" fill="${shade(C.taupe, -0.3)}">${esc(p.brand.name.toUpperCase())}</text>`,
    `${p.name} fragrance notes`,
  );
}

/* ---------------- campaign scenes ---------------- */

type Piece = { kind: keyof typeof bottleFor; liquid: string; cx: number; baseY: number; s: number; plinth?: [w: number, h: number] };

function scene(w: number, h: number, bg: string, archFill: string, pieces: Piece[], extras = "", title = "RESH") {
  const plinths = pieces
    .filter((p) => p.plinth)
    .map((p) => plinth(p.cx, p.baseY, p.plinth![0], p.plinth![1], shade(bg, isDark(bg) ? 0.12 : -0.08)))
    .join("");
  const bottles = pieces.map((p) => bottleFor[p.kind]({ cx: p.cx, baseY: p.baseY, s: p.s, liquid: p.liquid })).join("");
  return svg(
    w,
    h,
    `<rect width="${w}" height="${h}" fill="${bg}"/>
     ${archFill ? arch(w * 0.2, h * 0.12, w * 0.6, h * 0.8, archFill) : ""}
     ${extras}
     ${plinths}
     ${bottles}`,
    title,
  );
}

function campaign() {
  const out: Record<string, string> = {};

  out["hero.svg"] = scene(
    1200,
    1500,
    C.sand,
    shade(C.cream, 0.15),
    [
      { kind: "body-mists", liquid: "#eccfa6", cx: 380, baseY: 1050, s: 1.55, plinth: [300, 450] },
      { kind: "perfume-oils", liquid: "#4a2e1c", cx: 720, baseY: 1180, s: 1.5, plinth: [380, 320] },
    ],
    `<circle cx="860" cy="430" r="150" fill="${C.gold}" opacity="0.35"/>
     ${stem(1000, 1185, 420, 12, C.taupe, 0.6)}
     ${stem(190, 1055, 300, -16, C.taupe, 0.45)}`,
    "RESH perfume oil and body mist on stone plinths",
  );

  out["collection-perfume-oils.svg"] = scene(
    800,
    1000,
    C.cream,
    C.sand,
    [
      { kind: "perfume-oils", liquid: "#a2621f", cx: 270, baseY: 820, s: 0.95, plinth: [250, 180] },
      { kind: "perfume-oils", liquid: "#4a2e1c", cx: 520, baseY: 760, s: 1.15, plinth: [300, 240] },
    ],
    "",
    "Perfume oil bottles",
  );

  out["collection-body-mists.svg"] = scene(
    800,
    1000,
    C.sand,
    shade(C.cream, 0.1),
    [
      { kind: "body-mists", liquid: "#e3b9b7", cx: 300, baseY: 840, s: 1.0, plinth: [240, 160] },
      { kind: "body-mists", liquid: "#c3b58b", cx: 510, baseY: 800, s: 1.1, plinth: [240, 200] },
    ],
    stem(660, 805, 260, 14, C.taupe, 0.5),
    "Body mist bottles",
  );

  out["collection-body-sprays.svg"] = scene(
    800,
    1000,
    C.cream,
    C.sand,
    [
      { kind: "body-sprays", liquid: "#2f2c27", cx: 300, baseY: 830, s: 1.05, plinth: [260, 170] },
      { kind: "body-sprays", liquid: "#5d6b70", cx: 510, baseY: 790, s: 1.0, plinth: [220, 210] },
    ],
    "",
    "Body spray cans",
  );

  out["collection-best-sellers.svg"] = scene(
    800,
    1000,
    C.sand,
    shade(C.cream, 0.12),
    [
      { kind: "body-mists", liquid: "#eccfa6", cx: 220, baseY: 840, s: 0.85, plinth: [200, 160] },
      { kind: "perfume-oils", liquid: "#a8585f", cx: 420, baseY: 800, s: 0.95, plinth: [220, 200] },
      { kind: "body-sprays", liquid: "#2f2c27", cx: 610, baseY: 850, s: 0.85, plinth: [180, 150] },
    ],
    "",
    "RESH best sellers",
  );

  out["collection-oud-edit.svg"] = scene(
    800,
    1000,
    C.charcoal,
    shade(C.charcoal, 0.08),
    [
      { kind: "perfume-oils", liquid: "#6e2f18", cx: 300, baseY: 820, s: 1.0, plinth: [240, 180] },
      { kind: "body-sprays", liquid: "#3b2418", cx: 520, baseY: 790, s: 0.95, plinth: [220, 210] },
    ],
    `<circle cx="560" cy="280" r="110" fill="${C.gold}" opacity="0.28"/>`,
    "The Oud Edit",
  );

  out["gender-men.svg"] = scene(
    800,
    1000,
    shade(C.taupe, -0.35),
    shade(C.taupe, -0.25),
    [
      { kind: "body-sprays", liquid: "#2f2c27", cx: 290, baseY: 820, s: 1.0, plinth: [240, 180] },
      { kind: "perfume-oils", liquid: "#7d5a2e", cx: 520, baseY: 790, s: 1.0, plinth: [260, 210] },
    ],
    "",
    "Fragrances for men",
  );

  out["gender-women.svg"] = scene(
    800,
    1000,
    C.cream,
    shade(C.sand, 0.15),
    [
      { kind: "perfume-oils", liquid: "#a8585f", cx: 300, baseY: 800, s: 1.05, plinth: [260, 200] },
      { kind: "body-mists", liquid: "#e3b9b7", cx: 530, baseY: 830, s: 0.95, plinth: [200, 170] },
    ],
    stem(140, 805, 240, -14, C.taupe, 0.5),
    "Fragrances for women",
  );

  out["gender-unisex.svg"] = scene(
    800,
    1000,
    C.sand,
    shade(C.cream, 0.1),
    [
      { kind: "perfume-oils", liquid: "#a2621f", cx: 400, baseY: 790, s: 1.3, plinth: [380, 210] },
    ],
    `<circle cx="400" cy="330" r="120" fill="${C.gold}" opacity="0.3"/>`,
    "Unisex fragrances",
  );

  out["story.svg"] = scene(
    1200,
    1500,
    C.charcoal,
    shade(C.charcoal, 0.07),
    [{ kind: "perfume-oils", liquid: "#a2621f", cx: 600, baseY: 1130, s: 2.0, plinth: [620, 370] }],
    `<circle cx="600" cy="520" r="260" fill="${C.gold}" opacity="0.2" filter="url(#softer)"/>
     ${stem(950, 1135, 480, 10, C.gold, 0.45)}`,
    "A RESH perfume oil in warm light",
  );

  out["about.svg"] = scene(
    1600,
    1000,
    C.cream,
    "",
    [
      { kind: "body-mists", liquid: "#c3b58b", cx: 520, baseY: 760, s: 1.0, plinth: [240, 240] },
      { kind: "perfume-oils", liquid: "#4a2e1c", cx: 800, baseY: 800, s: 1.1, plinth: [300, 200] },
      { kind: "body-sprays", liquid: "#5d6b70", cx: 1080, baseY: 740, s: 0.95, plinth: [220, 260] },
    ],
    `${arch(560, 90, 480, 760, C.sand)}${stem(1300, 745, 330, 12, C.taupe, 0.5)}`,
    "RESH perfume oil, body mist and body spray",
  );

  return out;
}

/* ---------------- write files ---------------- */

function write(rel: string, content: string) {
  const file = join(root, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

for (const p of products) {
  write(`products/${p.slug}-1.svg`, productFront(p));
  write(`products/${p.slug}-2.svg`, productDetail(p));
  write(`products/${p.slug}-3.svg`, productNotes(p));
}
for (const [name, content] of Object.entries(campaign())) write(`campaign/${name}`, content);

console.log(`Generated ${products.length * 3} product images and ${Object.keys(campaign()).length} campaign images in public/demo`);

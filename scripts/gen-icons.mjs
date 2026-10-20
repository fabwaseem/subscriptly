/**
 * Brand asset generator — run with: node scripts/gen-icons.mjs
 *
 * Builds every icon + the social (OG) image from Subscriptly's own brand
 * mark: an ink tile (#16150F) carrying a bold "S" in paper (#FAF9F6) with a
 * money-green full stop (#0C7A43) — the same mark drawn by
 * components/brand-mark.tsx. The "S" and "." glyphs below are true vector
 * paths extracted from Outfit Bold (the app's display font), so the assets
 * match the product exactly at any size.
 *
 * Outputs:
 *   public/icon.svg                  vector master
 *   public/icons/icon-{16,32,48,192,512}.png
 *   public/icons/apple-touch-icon.png   (180×180)
 *   public/icons/icon-maskable-512.png  (maskable, safe-zone padded)
 *   app/favicon.ico                  multi-size (16/32/48, PNG entries)
 *   public/og.png                    1200×630 social card
 *
 * Requires `sharp` (already in Next.js's dependency tree). Text in the OG
 * card is typeset in Outfit/Inter when those fonts are installed on the
 * build machine and falls back to a bold sans otherwise.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

const INK = "#16150F";
const PAPER = "#FAF9F6";
const GREEN = "#0C7A43";
const GREEN_BRIGHT = "#3DBE7C";
const MUTED = "#5B594F";

// Outfit Bold glyph paths (font units, y-up), extracted with fontTools.
const S_PATH =
  "M280 -11Q193 -11 130.25 17.25Q67.5 45.5 16 103.5L117.5 205Q151.5 165.5 193.0 144.0Q234.5 122.5 290 122.5Q339.5 122.5 367.25 140.75Q395 159 395 191Q395 219.5 377.0 237.75Q359 256 329.5 269.0Q300 282 264.5 293.75Q229 305.5 193.75 321.25Q158.5 337 129.0 360.25Q99.5 383.5 81.5 419.25Q63.5 455 63.5 508.5Q63.5 574 95.25 620.75Q127 667.5 183.0 692.25Q239 717 311.5 717Q386 717 447.5 690.75Q509 664.5 548.5 620L446.5 518.5Q415 551.5 382.25 567.5Q349.5 583.5 309 583.5Q267.5 583.5 243.5 568.0Q219.5 552.5 219.5 523.5Q219.5 497 237.5 480.5Q255.5 464 285.0 451.75Q314.5 439.5 350.0 427.5Q385.5 415.5 420.75 399.75Q456 384 485.5 359.5Q515 335 533.0 297.5Q551 260 551 205Q551 103.5 479.0 46.25Q407 -11 280 -11Z";
const DOT_PATH =
  "M150 -11Q110.5 -11 84.75 15.75Q59 42.5 59 81Q59 120.5875 84.75 147.04375Q110.5 173.5 150 173.5Q189.5 173.5 215.0 147.04375Q240.5 120.5875 240.5 81Q240.5 42.5 215.0 15.75Q189.5 -11 150 -11Z";
// Placement of the "S." lockup on a 512 canvas (computed from glyph bounds
// so the pair is optically centred in the tile).
const S_TF = "translate(145.43 363.50) scale(0.29986 -0.29986)";
const DOT_TF = "translate(307.35 363.50) scale(0.29986 -0.29986)";

function glyphs(dotFill = GREEN) {
  return `
    <path d="${S_PATH}" transform="${S_TF}" fill="${PAPER}"/>
    <path d="${DOT_PATH}" transform="${DOT_TF}" fill="${dotFill}"/>`;
}

/** The full-bleed brand tile on a 512×512 canvas. */
function tileSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="150" fill="${INK}"/>${glyphs()}
</svg>`;
}

/** Maskable variant: ink fills the canvas, tile sits inside the safe zone. */
function maskableSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${INK}"/>
  <g transform="translate(51.2 51.2) scale(0.8)">
    <rect width="512" height="512" rx="150" fill="${INK}"/>${glyphs()}
  </g>
</svg>`;
}

function ogSvg() {
  // Brand lockup scaled to a 104px tile: 104/512 = 0.203125.
  const lockup = `
  <g transform="translate(72 72) scale(0.203125)">
    <rect width="512" height="512" rx="150" fill="${INK}"/>${glyphs()}
  </g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
  <rect width="1200" height="630" fill="${PAPER}"/>
  <circle cx="1150" cy="-60" r="330" fill="${GREEN}" opacity="0.07"/>
  <circle cx="1150" cy="-60" r="215" fill="${GREEN}" opacity="0.07"/>
  <g transform="translate(880 330) scale(1.15)" opacity="0.045">
    <rect width="512" height="512" rx="150" fill="${INK}"/>${glyphs(GREEN_BRIGHT)}
  </g>
  ${lockup}
  <text x="200" y="140" font-family="Outfit, 'DejaVu Sans', sans-serif" font-weight="700" font-size="46" fill="${INK}" letter-spacing="-1">Subscriptly</text>
  <text x="72" y="330" font-family="Outfit, 'DejaVu Sans', sans-serif" font-weight="600" font-size="76" fill="${INK}" letter-spacing="-2">Every subscription,</text>
  <text x="72" y="418" font-family="Outfit, 'DejaVu Sans', sans-serif" font-weight="600" font-size="76" fill="${GREEN}" letter-spacing="-2">under control.</text>
  <text x="72" y="486" font-family="Inter, 'DejaVu Sans', sans-serif" font-weight="500" font-size="27" fill="${MUTED}">Renewal reminders, spending analytics and price-increase alerts.</text>
  <circle cx="82" cy="556" r="6" fill="${GREEN}"/>
  <text x="100" y="565" font-family="Inter, 'DejaVu Sans', sans-serif" font-weight="600" font-size="23" fill="${INK}">Free for up to 10 subscriptions</text>
  <text x="470" y="565" font-family="Inter, 'DejaVu Sans', sans-serif" font-weight="500" font-size="23" fill="${MUTED}">·</text>
  <text x="492" y="565" font-family="Inter, 'DejaVu Sans', sans-serif" font-weight="500" font-size="23" fill="${MUTED}">No bank login required</text>
</svg>`;
}

/** Minimal ICO writer: ICONDIR + PNG-compressed entries (Vista+ format). */
function buildIco(entries) {
  const headerSize = 6 + entries.length * 16;
  let offset = headerSize;
  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);
  entries.forEach((e, i) => {
    const p = 6 + i * 16;
    header.writeUInt8(e.size >= 256 ? 0 : e.size, p);
    header.writeUInt8(e.size >= 256 ? 0 : e.size, p + 1);
    header.writeUInt8(0, p + 2);
    header.writeUInt8(0, p + 3);
    header.writeUInt16LE(1, p + 4);
    header.writeUInt16LE(32, p + 6);
    header.writeUInt32LE(e.png.length, p + 8);
    header.writeUInt32LE(offset, p + 12);
    offset += e.png.length;
  });
  return Buffer.concat([header, ...entries.map((e) => e.png)]);
}

async function png(svg, size) {
  return sharp(Buffer.from(svg)).resize(size, size).png().toBuffer();
}

async function main() {
  const iconsDir = path.join(root, "public", "icons");
  await mkdir(iconsDir, { recursive: true });

  const master = tileSvg();
  await writeFile(path.join(root, "public", "icon.svg"), master);
  console.log("public/icon.svg");

  const sizes = [16, 32, 48, 192, 512];
  const rendered = {};
  for (const size of sizes) {
    rendered[size] = await png(master, size);
    await writeFile(path.join(iconsDir, `icon-${size}.png`), rendered[size]);
    console.log(`public/icons/icon-${size}.png`);
  }

  const apple = await png(master, 180);
  await writeFile(path.join(iconsDir, "apple-touch-icon.png"), apple);
  console.log("public/icons/apple-touch-icon.png (180×180)");

  const maskable = await png(maskableSvg(), 512);
  await writeFile(path.join(iconsDir, "icon-maskable-512.png"), maskable);
  console.log("public/icons/icon-maskable-512.png");

  const ico = buildIco([
    { size: 16, png: rendered[16] },
    { size: 32, png: rendered[32] },
    { size: 48, png: rendered[48] },
  ]);
  await writeFile(path.join(root, "app", "favicon.ico"), ico);
  console.log("app/favicon.ico (16/32/48)");

  const og = await sharp(Buffer.from(ogSvg())).png().toBuffer();
  await writeFile(path.join(root, "public", "og.png"), og);
  const meta = await sharp(og).metadata();
  console.log(`public/og.png (${meta.width}×${meta.height})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

// Makes the site's share card and icons from the game's own pictures:
//   public/social.jpg         1200x630, render-hero with the wordmark
//   public/favicon.png        64x64, from app-icon.png
//   public/apple-touch-icon.png 180x180, from app-icon.png
// Run with `npm run images`; commit what it writes.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { create } from 'fontkitten';

const root = fileURLToPath(new URL('..', import.meta.url));
const game = (name) => `${root}src/assets/game/${name}`;
const output = (name) => `${root}public/${name}`;

// The wordmark is drawn from Archivo's own outlines, wide and bold as on the site.
const fontBytes = await readFile(`${root}node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2`);
const archivo = create(fontBytes);

function textPath(text, { size, weight, width, tracking = 0 }) {
  const coords = archivo.fvar.axis.map((axis) => ({ wght: weight, wdth: width })[axis.axisTag.trim()] ?? axis.defaultValue);
  // fontkitten's getVariation and its WOFF2 glyphs ignore the variation tables, so the font is
  // opened again with its coordinates and each outline is moved by its own deltas (gvar).
  const font = new archivo.constructor(new archivo.stream.constructor(fontBytes), coords);
  const varied = new Set();
  const scale = size / font.unitsPerEm;
  let x = 0;
  let d = '';
  for (const glyph of font.glyphsForString(text)) {
    const outline = glyph._decode();
    if (outline?.numberOfContours > 0 && !varied.has(glyph.id)) {
      const Point = outline.points[0].constructor;
      const phantoms = Array.from({ length: 4 }, () => new Point(false, true, 0, 0));
      font._variationProcessor.transformPoints(glyph.id, [...outline.points, ...phantoms]);
      varied.add(glyph.id);
    }
    d += glyph.path.scale(scale, -scale).translate(x, 0).toSVG();
    x += glyph.advanceWidth * scale + tracking;
  }
  return { d, width: x - tracking };
}

async function social() {
  const width = 1200;
  const height = 630;
  const name = textPath('FACTORX', { size: 112, weight: 720, width: 125, tracking: -1 });
  const descriptor = textPath('ROCKET FACTORY', { size: 22, weight: 600, width: 125, tracking: 11 });
  const status = textPath('NOW ON THE APP STORE', { size: 15, weight: 600, width: 112, tracking: 4.5 });
  const left = 72;
  const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs>
      <linearGradient id="side" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stop-color="#05070b" stop-opacity="0.94"/>
        <stop offset="0.42" stop-color="#05070b" stop-opacity="0.72"/>
        <stop offset="0.7" stop-color="#05070b" stop-opacity="0.05"/>
        <stop offset="1" stop-color="#05070b" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="floor" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0.65" stop-color="#05070b" stop-opacity="0"/>
        <stop offset="1" stop-color="#05070b" stop-opacity="0.6"/>
      </linearGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#side)"/>
    <rect width="${width}" height="${height}" fill="url(#floor)"/>
    <g transform="translate(${left} 170)">
      <rect x="0" y="0" width="${status.width + 62}" height="38" rx="19" fill="#05070b" fill-opacity="0.5" stroke="#ffffff" stroke-opacity="0.25"/>
      <circle cx="22" cy="19" r="4" fill="#ff8a3d"/>
      <path transform="translate(40 26)" fill="#f2f4f7" d="${status.d}"/>
    </g>
    <path transform="translate(${left - 4} 360)" fill="#f2f4f7" d="${name.d}"/>
    <path transform="translate(${left} 414)" fill="#c3c9d3" d="${descriptor.d}"/>
    <rect x="${left}" y="470" width="44" height="2" fill="#ff8a3d"/>
  </svg>`;

  await sharp(game('render-hero.jpg'))
    .resize(width, height, { fit: 'cover', position: 'right' })
    .composite([{ input: Buffer.from(overlay) }])
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(output('social.jpg'));
}

async function icons() {
  const icon = sharp(game('app-icon.png'));
  await icon.clone().resize(64, 64).png({ compressionLevel: 9 }).toFile(output('favicon.png'));
  await icon.clone().resize(180, 180).png({ compressionLevel: 9 }).toFile(output('apple-touch-icon.png'));
}

await Promise.all([social(), icons()]);
console.log('Wrote public/social.jpg, public/favicon.png and public/apple-touch-icon.png');

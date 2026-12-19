import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');
const iconsDir = path.join(publicDir, 'icons');

const logoPath = path.join(publicDir, 'logo.svg');
const faviconPath = path.join(publicDir, 'favicon.svg');

const BACKGROUND = { r: 11, g: 18, b: 32, alpha: 1 }; // #0b1220

async function renderOnBackground(svgBuffer, size, scale = 1) {
  const innerSize = Math.round(size * scale);
  const logoBuffer = await sharp(svgBuffer, { density: 512 })
    .resize(innerSize, innerSize, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();

  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: BACKGROUND,
    },
  })
    .composite([{ input: logoBuffer, gravity: 'center' }])
    .png();
}

async function main() {
  const isPreview = process.argv.includes('--preview');
  const logoSvg = await fs.readFile(logoPath);

  if (isPreview) {
    const outPath = path.join(rootDir, '.icon-preview.png');
    await (await renderOnBackground(logoSvg, 512, 1)).toFile(outPath);
    console.log(`Wrote ${outPath}`);
    return;
  }

  const faviconSvg = await fs.readFile(faviconPath);
  await fs.mkdir(iconsDir, { recursive: true });

  await (await renderOnBackground(logoSvg, 192, 1)).toFile(path.join(iconsDir, 'icon-192.png'));
  await (await renderOnBackground(logoSvg, 512, 1)).toFile(path.join(iconsDir, 'icon-512.png'));
  await (
    await renderOnBackground(logoSvg, 512, 0.62)
  ).toFile(path.join(iconsDir, 'maskable-512.png'));
  await (
    await renderOnBackground(logoSvg, 180, 1)
  ).toFile(path.join(iconsDir, 'apple-touch-icon.png'));

  await sharp(faviconSvg, { density: 256 })
    .resize(32, 32, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toFile(path.join(iconsDir, 'favicon-32.png'));

  console.log(`Generated icons in ${iconsDir}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

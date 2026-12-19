/// <reference types="node" />
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { VIEW_SETTINGS_KEY } from '@/lib/viewSettings';
import { AUTOSAVE_KEY, LIBRARY_KEY } from '@/store/circuitLibrary';
import { CHIP_LIBRARY_KEY } from '@/store/chipLibrary';

interface ManifestIcon {
  src: string;
  sizes: string;
  type: string;
  purpose?: string;
}

interface WebManifest {
  name?: string;
  short_name?: string;
  start_url?: string;
  scope?: string;
  display?: string;
  background_color?: string;
  theme_color?: string;
  icons?: ManifestIcon[];
}

const publicDir = path.resolve(process.cwd(), 'public');
const manifestPath = path.join(publicDir, 'manifest.webmanifest');

function readPngDimensions(filePath: string): { width: number; height: number } {
  const buffer = fs.readFileSync(filePath);
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  expect(buffer.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

describe('PWA manifest and icons', () => {
  it('defines required manifest fields with relative paths', () => {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as WebManifest;

    expect(manifest.name).toBe('Falcon Logic Simulator');
    expect(manifest.short_name).toBe('Falcon Logic');
    expect(manifest.start_url).toBe('./');
    expect(manifest.scope).toBe('./');
    expect(manifest.display).toBe('standalone');
    expect(manifest.background_color).toBe('#0b1220');
    expect(manifest.theme_color).toBe('#0b1220');

    expect(manifest.start_url?.startsWith('/')).toBe(false);
    expect(manifest.scope?.startsWith('/')).toBe(false);
  });

  it('references existing PNG icons matching declared dimensions and includes a maskable icon', () => {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as WebManifest;
    const icons = manifest.icons ?? [];

    expect(icons.length).toBeGreaterThanOrEqual(3);
    expect(icons.some((icon) => icon.purpose === 'maskable')).toBe(true);

    for (const icon of icons) {
      expect(icon.src.startsWith('/')).toBe(false);
      expect(icon.type).toBe('image/png');

      const fullPath = path.join(publicDir, icon.src);
      expect(fs.existsSync(fullPath)).toBe(true);

      const dims = readPngDimensions(fullPath);
      const parts = icon.sizes.split('x');
      const expectedW = Number(parts[0]);
      const expectedH = Number(parts[1]);
      expect(dims.width).toBe(expectedW);
      expect(dims.height).toBe(expectedH);
    }
  });
});

describe('localStorage key compatibility', () => {
  it('preserves the logicsim: prefix on all storage keys', () => {
    expect(VIEW_SETTINGS_KEY.startsWith('logicsim:')).toBe(true);
    expect(LIBRARY_KEY.startsWith('logicsim:')).toBe(true);
    expect(AUTOSAVE_KEY.startsWith('logicsim:')).toBe(true);
    expect(CHIP_LIBRARY_KEY.startsWith('logicsim:')).toBe(true);
  });
});

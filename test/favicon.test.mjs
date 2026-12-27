import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// Next.js adds the tab icon to every page when app/favicon.ico exists.
const icon = readFileSync(join(repo, 'app', 'favicon.ico'));

function readImages(file) {
  assert.equal(file.readUInt16LE(0), 0, 'reserved header field is 0');
  assert.equal(file.readUInt16LE(2), 1, 'type 1 means an icon file');
  const count = file.readUInt16LE(4);
  const images = [];
  for (let i = 0; i < count; i += 1) {
    const at = 6 + i * 16;
    images.push({
      width: file[at] || 256,
      height: file[at + 1] || 256,
      bitsPerPixel: file.readUInt16LE(at + 6),
      size: file.readUInt32LE(at + 8),
      offset: file.readUInt32LE(at + 12),
    });
  }
  return images;
}

test('favicon.ico is a real icon file holding 16, 32 and 48 pixel images', () => {
  const images = readImages(icon);
  assert.deepEqual(
    images.map((image) => [image.width, image.height]).sort((a, b) => a[0] - b[0]),
    [[16, 16], [32, 32], [48, 48]],
  );
  for (const image of images) {
    assert.ok(image.offset + image.size <= icon.length, 'image lies inside the file');
  }
});

test('each favicon image is a PNG with a see-through background', () => {
  for (const image of readImages(icon)) {
    const png = icon.subarray(image.offset, image.offset + image.size);
    assert.ok(png.subarray(0, 8).equals(PNG_SIGNATURE), `${image.width}px image is a PNG`);
    assert.equal(png.readUInt32BE(16), image.width);
    assert.equal(png.readUInt32BE(20), image.height);
    assert.equal(png[24], 8, 'eight bits per channel');
    assert.equal(png[25], 6, 'colour type 6 = red, green, blue and alpha (see-through)');
    assert.equal(image.bitsPerPixel, 32);
  }
});

import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const imgDir = path.resolve(__dirname, '../public/assets/images');

/**
 * Flood-fill from image borders to remove pure/near-white studio background
 * without touching the white hoodie inside the portrait.
 */
async function removeOuterWhiteBackground(inputFile, outputFile, { tolerance = 24, feather = 14 } = {}) {
  const { data, info } = await sharp(inputFile)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  const visited = new Uint8Array(width * height);
  const bgMask = new Uint8Array(width * height);

  const isNearWhite = (idx) => {
    const r = data[idx * channels];
    const g = data[idx * channels + 1];
    const b = data[idx * channels + 2];
    return r >= 255 - tolerance && g >= 255 - tolerance && b >= 255 - tolerance;
  };

  // BFS from all 4 edges so interior white (like the white hoodie) is preserved!
  const queue = [];
  for (let x = 0; x < width; x++) {
    queue.push(x, (height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    queue.push(y * width, y * width + (width - 1));
  }

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    if (visited[idx]) continue;
    visited[idx] = 1;
    if (!isNearWhite(idx)) continue;
    bgMask[idx] = 1;

    const x = idx % width;
    const y = (idx - x) / width;
    if (x > 0 && !visited[idx - 1]) queue.push(idx - 1);
    if (x < width - 1 && !visited[idx + 1]) queue.push(idx + 1);
    if (y > 0 && !visited[idx - width]) queue.push(idx - width);
    if (y < height - 1 && !visited[idx + width]) queue.push(idx + width);
  }

  // Apply alpha + soft 1px edge feathering on boundary pixels
  for (let i = 0; i < width * height; i++) {
    if (bgMask[i]) {
      data[i * channels + 3] = 0;
    } else {
      const x = i % width;
      const y = (i - x) / width;
      let bgNeighbors = 0;
      if (x > 0 && bgMask[i - 1]) bgNeighbors++;
      if (x < width - 1 && bgMask[i + 1]) bgNeighbors++;
      if (y > 0 && bgMask[i - width]) bgNeighbors++;
      if (y < height - 1 && bgMask[i + width]) bgNeighbors++;
      if (bgNeighbors > 0) {
        const lum = (data[i * channels] + data[i * channels + 1] + data[i * channels + 2]) / 3;
        if (lum > 255 - tolerance - feather) {
          data[i * channels + 3] = Math.max(0, Math.round(255 * (1 - bgNeighbors * 0.22)));
        }
      }
    }
  }

  await sharp(data, { raw: { width, height, channels } })
    .png({ compressionLevel: 9 })
    .toFile(outputFile);

  console.log(`Processed ${path.basename(outputFile)} (${width}x${height})`);
}

async function run() {
  // Portrait: flood-fill from edges preserves the white hoodie!
  await removeOuterWhiteBackground(
    path.join(imgDir, 'portrait-raw.png'),
    path.join(imgDir, 'portrait-cutout.png'),
    { tolerance: 22, feather: 18 }
  );

  // Logo: also remove white background cleanly (including interior white holes in O/A/hexagon)
  const { data, info } = await sharp(path.join(imgDir, 'innoica-logo-raw.png'))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let i = 0; i < info.width * info.height; i++) {
    const idx = i * info.channels;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const minC = Math.min(r, g, b);
    if (minC > 240) {
      data[idx + 3] = 0;
    } else if (minC > 210) {
      data[idx + 3] = Math.round(((240 - minC) / 30) * 255);
    }
  }

  await sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } })
    .trim()
    .png({ compressionLevel: 9 })
    .toFile(path.join(imgDir, 'innoica-logo.png'));

  console.log('Processed innoica-logo.png');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

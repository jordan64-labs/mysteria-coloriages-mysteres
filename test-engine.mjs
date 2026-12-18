import assert from 'node:assert/strict';
import {
  DIFFICULTY_PROFILES,
  generateMysteryColoring,
  buildPrintableSVG,
  extractDynamicSeedHue,
} from './public/engine.js';

// Synthesize a rich multi-region test image (gradient sky, sun, hills, house, roof, window)
function createSyntheticScene(w, h) {
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 60, g = 140, b = 215; // Sky
      if (y > h * 0.55) {
        r = 58; g = 155; b = 88; // Meadow
      }
      // Sun
      const dSun = Math.hypot(x - w * 0.78, y - h * 0.22);
      if (dSun < w * 0.14) {
        r = 250; g = 205; b = 60;
      }
      // House body
      if (x > w * 0.22 && x < w * 0.62 && y > h * 0.42 && y < h * 0.78) {
        r = 242; g = 225; b = 198;
      }
      // Roof triangle
      if (y <= h * 0.42 && y > h * 0.24) {
        const half = ((y - h * 0.24) / (h * 0.18)) * (w * 0.24);
        if (Math.abs(x - w * 0.42) < half) {
          r = 195; g = 55; b = 52;
        }
      }
      // Door
      if (x > w * 0.37 && x < w * 0.47 && y > h * 0.58 && y < h * 0.78) {
        r = 112; g = 66; b = 38;
      }
      // Window with nested inner pane (tests island/hole topology!)
      if (x > w * 0.50 && x < w * 0.58 && y > h * 0.49 && y < h * 0.58) {
        r = 38; g = 90; b = 160;
        if (x > w * 0.525 && x < w * 0.555 && y > h * 0.515 && y < h * 0.555) {
          r = 255; g = 245; b = 170;
        }
      }

      const idx = (y * w + x) * 4;
      rgba[idx] = r;
      rgba[idx + 1] = g;
      rgba[idx + 2] = b;
      rgba[idx + 3] = 255;
    }
  }
  return rgba;
}

async function runTests() {
  const w = 240;
  const h = 300;
  const rgba = createSyntheticScene(w, h);

  const hue = extractDynamicSeedHue(rgba, w, h);
  assert.ok(hue >= 0 && hue <= 360, `Expected valid hue, got ${hue}`);

  // Test all 5 difficulty profiles in organic mode
  for (const diff of Object.keys(DIFFICULTY_PROFILES)) {
    const res = await generateMysteryColoring(rgba, w, h, {
      difficulty: diff,
      numColors: DIFFICULTY_PROFILES[diff].defaultColors,
      style: 'organic',
    });
    assert.ok(res.regions.length > 0, `${diff}: should produce regions`);
    assert.ok(res.palette.length >= 2, `${diff}: should produce palette`);
    assert.ok(res.strokePathD.length > 0, `${diff}: should produce stroke paths`);

    for (const reg of res.regions) {
      assert.ok(reg.path.startsWith('M') && reg.path.endsWith('Z'), `${diff}: region ${reg.id} must be closed path`);
      assert.ok(reg.labelX >= 0 && reg.labelX <= w, `${diff}: labelX inside bounds`);
      assert.ok(reg.labelY >= 0 && reg.labelY <= h, `${diff}: labelY inside bounds`);
      assert.ok(reg.colorIndex >= 0 && reg.colorIndex < res.palette.length, `${diff}: valid colorIndex`);
    }

    const svg = buildPrintableSVG(res, { colored: false, title: `Test ${diff}` });
    assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'), `${diff}: valid printable SVG`);
    console.log(`✓ organic/${diff}: ${res.palette.length} colors, ${res.regions.length} zones, SVG ${(svg.length / 1024).toFixed(1)} KB`);
  }

  // Test alternative tessellation modes: mosaic, stained, pixel
  for (const style of ['mosaic', 'stained', 'pixel']) {
    const res = await generateMysteryColoring(rgba, w, h, {
      difficulty: 'child',
      numColors: 8,
      style,
    });
    assert.ok(res.regions.length > 20, `${style}: should produce grid/mosaic cells`);
    const svg = buildPrintableSVG(res, { colored: true, title: `Test ${style}` });
    assert.ok(svg.includes('<path'), `${style}: SVG contains paths`);
    console.log(`✓ ${style}/child: ${res.palette.length} colors, ${res.regions.length} cells`);
  }

  console.log('\nAll Mystèria engine tests passed!');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});

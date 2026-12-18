/**
 * Mystèria — Moteur de génération de Coloriages Mystères
 * Pipeline : Prétraitement -> Filtrage bilatéral -> Quantification K-Means++ (CIE Lab)
 *            -> Composantes connexes & fusion -> Camouflage organique Hachette
 *            -> Extraction topologique de contours & lissage Chaikin -> Placement optimal (EDT)
 *            + Modes Mosaïque Hexagones, Vitrail Voronoi & Grille Pixel.
 */

export const HACHETTE_SYMBOLS = [
  '1', '2', '3', '4', '5', '6', '7', '8', '9', '0',
  'a', 'b', 'c', 'd', 'e', 'f', 'h', 'j', 'k', 'm',
  'n', 'p', 'q', 'r', 't', 'u', 'w', 'x', 'y', 'z',
  '&', 'A', 'B', 'D', 'E', 'H',
];

export const DIFFICULTY_PROFILES = {
  toddler: {
    id: 'toddler',
    label: 'Tout-petit',
    age: '3–5 ans',
    level: 'Très facile',
    description: 'Très grandes zones simples, contours épais, chiffres faciles à lire.',
    defaultColors: 6,
    maxDim: 320,
    bilateralRadius: 4,
    bilateralSigmaColor: 34,
    majorityPasses: 3,
    minAreaRatio: 0.0052,
    camouflageLevel: 0,
    strokeWidth: 2.3,
    strokeColor: '#484848',
    symbolMode: 'numbers',
    hexCols: 12,
    voronoiCols: 9,
    pixelCols: 15,
    fontFactor: 1.25,
    minFont: 12,
    maxFont: 28,
  },
  child: {
    id: 'child',
    label: 'Enfant',
    age: '6–9 ans',
    level: 'Facile',
    description: 'Zones bien dégagées, formes fluides et palette joyeuse.',
    defaultColors: 10,
    maxDim: 420,
    bilateralRadius: 3,
    bilateralSigmaColor: 26,
    majorityPasses: 2,
    minAreaRatio: 0.0023,
    camouflageLevel: 0,
    strokeWidth: 1.7,
    strokeColor: '#585858',
    symbolMode: 'numbers',
    hexCols: 20,
    voronoiCols: 15,
    pixelCols: 24,
    fontFactor: 1.12,
    minFont: 10,
    maxFont: 22,
  },
  junior: {
    id: 'junior',
    label: 'Junior',
    age: '10–14 ans',
    level: 'Intermédiaire',
    description: 'Détails équilibrés et léger découpage mystère dans les grands aplats.',
    defaultColors: 16,
    maxDim: 540,
    bilateralRadius: 2,
    bilateralSigmaColor: 21,
    majorityPasses: 2,
    minAreaRatio: 0.00105,
    camouflageLevel: 1,
    strokeWidth: 1.25,
    strokeColor: '#6b6b6b',
    symbolMode: 'hachette',
    hexCols: 30,
    voronoiCols: 22,
    pixelCols: 36,
    fontFactor: 1.0,
    minFont: 8.5,
    maxFont: 16,
  },
  adult: {
    id: 'adult',
    label: 'Adulte',
    age: 'Classique',
    level: 'Difficile',
    description: 'Rendu authentique style Hachette : nuances riches, traits fins et camouflage.',
    defaultColors: 22,
    maxDim: 640,
    bilateralRadius: 2,
    bilateralSigmaColor: 17,
    majorityPasses: 2,
    minAreaRatio: 0.00048,
    camouflageLevel: 2,
    strokeWidth: 0.95,
    strokeColor: '#787878',
    symbolMode: 'hachette',
    hexCols: 42,
    voronoiCols: 30,
    pixelCols: 48,
    fontFactor: 0.92,
    minFont: 7,
    maxFont: 13.5,
  },
  expert: {
    id: 'expert',
    label: 'Expert',
    age: 'Maître',
    level: 'Extrême',
    description: 'Micro-zones complexes, dégradés subtils et effet mystère maximal.',
    defaultColors: 30,
    maxDim: 740,
    bilateralRadius: 1,
    bilateralSigmaColor: 13,
    majorityPasses: 1,
    minAreaRatio: 0.00025,
    camouflageLevel: 3,
    strokeWidth: 0.78,
    strokeColor: '#848484',
    symbolMode: 'hachette',
    hexCols: 54,
    voronoiCols: 38,
    pixelCols: 62,
    fontFactor: 0.85,
    minFont: 6.2,
    maxFont: 11.5,
  },
};

export const STYLE_MODES = [
  { id: 'organic', label: 'Organique', subtitle: 'Courbes Hachette' },
  { id: 'mosaic', label: 'Hexagones', subtitle: 'Mosaïque nid' },
  { id: 'stained', label: 'Vitrail', subtitle: 'Polygones' },
  { id: 'pixel', label: 'Pixel', subtitle: 'Grille carrée' },
];

// Deterministic PRNG (Mulberry32) so generation is reproducible
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ============================================================================
// Color conversions (sRGB <-> CIE Lab, HSL, Luminance, French Color Names)
// ============================================================================

export function rgbToLab(r, g, b) {
  let rn = r / 255;
  let gn = g / 255;
  let bn = b / 255;
  rn = rn > 0.04045 ? Math.pow((rn + 0.055) / 1.055, 2.4) : rn / 12.92;
  gn = gn > 0.04045 ? Math.pow((gn + 0.055) / 1.055, 2.4) : gn / 12.92;
  bn = bn > 0.04045 ? Math.pow((bn + 0.055) / 1.055, 2.4) : bn / 12.92;

  const x = (rn * 0.4124564 + gn * 0.3575761 + bn * 0.1804375) / 0.95047;
  const y = (rn * 0.2126729 + gn * 0.7151522 + bn * 0.0721750) / 1.0;
  const z = (rn * 0.0193339 + gn * 0.1191920 + bn * 0.9503041) / 1.08883;

  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function labToRgb(L, a, b) {
  const fy = (L + 16) / 116;
  const fx = a / 500 + fy;
  const fz = fy - b / 200;

  const inv = (t) => {
    const t3 = t * t * t;
    return t3 > 0.008856 ? t3 : (t - 16 / 116) / 7.787;
  };
  const x = inv(fx) * 0.95047;
  const y = inv(fy) * 1.0;
  const z = inv(fz) * 1.08883;

  let rn = x * 3.2404542 + y * -1.5371385 + z * -0.4985314;
  let gn = x * -0.9692660 + y * 1.8760108 + z * 0.0415560;
  let bn = x * 0.0556434 + y * -0.2040259 + z * 1.0572252;

  const gamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(Math.max(0, c), 1 / 2.4) - 0.055);
  return [
    Math.max(0, Math.min(255, Math.round(gamma(rn) * 255))),
    Math.max(0, Math.min(255, Math.round(gamma(gn) * 255))),
    Math.max(0, Math.min(255, Math.round(gamma(bn) * 255))),
  ];
}

export function rgbToHex(r, g, b) {
  return (
    '#' +
    ((1 << 24) + (r << 16) + (g << 8) + b)
      .toString(16)
      .slice(1)
      .toUpperCase()
  );
}

export function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }
  return [h, s * 100, l * 100];
}

export function getContrastText(r, g, b) {
  // Relative luminance WCAG
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.56 ? '#1E1B18' : '#FFFFFF';
}

export function getFrenchColorName(r, g, b) {
  const [h, s, l] = rgbToHsl(r, g, b);
  if (l < 11) return 'Noir encre';
  if (l > 94 && s < 15) return 'Blanc pur';
  if (s < 11) {
    if (l < 26) return 'Gris anthracite';
    if (l < 46) return 'Gris ardoise';
    if (l < 68) return 'Gris moyen';
    if (l < 84) return 'Gris perle';
    return 'Blanc cassé';
  }
  if (l > 88 && s < 40) {
    if (h >= 20 && h <= 65) return 'Crème';
    if (h > 170 && h < 250) return 'Bleu glacier';
    if (h >= 320 || h < 20) return 'Rose porcelaine';
    return 'Pastel clair';
  }

  // Browns / warm skin / ochre
  if (h >= 12 && h <= 46 && s < 68) {
    if (l < 24) return 'Brun espresso';
    if (l < 38) return 'Marron chocolat';
    if (l < 52) return 'Brun noisette';
    if (l < 66) return s > 35 ? 'Caramel' : 'Taupe chaud';
    if (l < 80) return s > 35 ? 'Pêche dorée' : 'Beige sable';
    return 'Ivoire';
  }

  if (h < 14 || h >= 346) {
    if (l < 28) return 'Bordeaux';
    if (l < 48) return 'Rouge carmin';
    if (l < 65) return 'Rouge corail';
    return 'Rose saumon';
  }
  if (h < 34) {
    if (l < 36) return 'Terre de Sienne';
    if (l < 54) return 'Terracotta';
    if (l < 68) return 'Orange mandarine';
    return 'Abricot';
  }
  if (h < 50) {
    if (l < 44) return 'Ocre brun';
    if (l < 62) return 'Ocre doré';
    return 'Jaune miel';
  }
  if (h < 68) {
    if (l < 42) return 'Olive foncé';
    if (l < 62) return 'Jaune soleil';
    return 'Jaune citron';
  }
  if (h < 95) {
    if (l < 36) return 'Vert mousse';
    if (l < 56) return 'Vert prairie';
    return 'Vert anis';
  }
  if (h < 152) {
    if (l < 24) return 'Vert sapin';
    if (l < 40) return 'Vert forêt';
    if (l < 58) return s < 35 ? 'Vert sauge' : 'Vert émeraude';
    return 'Vert menthe';
  }
  if (h < 188) {
    if (l < 32) return 'Bleu canard';
    if (l < 54) return 'Turquoise';
    return 'Aigue-marine';
  }
  if (h < 220) {
    if (l < 28) return 'Bleu pétrole';
    if (l < 48) return 'Bleu océan';
    if (l < 68) return 'Bleu azur';
    return 'Bleu ciel';
  }
  if (h < 252) {
    if (l < 24) return 'Bleu nuit';
    if (l < 42) return 'Bleu marine';
    if (l < 60) return 'Bleu cobalt';
    return 'Bleu pervenche';
  }
  if (h < 285) {
    if (l < 30) return 'Indigo profond';
    if (l < 50) return 'Violet améthyste';
    return 'Lavande';
  }
  if (h < 322) {
    if (l < 32) return 'Prune';
    if (l < 54) return 'Magenta';
    return 'Lilas rose';
  }
  if (l < 34) return 'Framboise foncé';
  if (l < 56) return 'Rose framboise';
  return 'Rose poudré';
}

/**
 * Extract an expressive dynamic Material 3 seed hue from an uploaded image.
 */
export function extractDynamicSeedHue(rgba, width, height) {
  const buckets = new Float32Array(36);
  const step = Math.max(1, Math.floor((width * height) / 3000));
  for (let i = 0; i < width * height; i += step) {
    const p = i * 4;
    if (rgba[p + 3] < 128) continue;
    const [h, s, l] = rgbToHsl(rgba[p], rgba[p + 1], rgba[p + 2]);
    if (s < 24 || l < 18 || l > 84) continue;
    const b = Math.floor(((h % 360) + 360) % 360 / 10) % 36;
    const weight = (s / 100) * (1 - Math.abs(l - 50) / 50);
    buckets[b] += weight;
  }
  let bestIdx = 2; // Warm terracotta fallback (~22 deg)
  let bestVal = 0;
  for (let b = 0; b < 36; b++) {
    // Smooth with neighbors
    const v = buckets[b] + 0.5 * (buckets[(b + 35) % 36] + buckets[(b + 1) % 36]);
    if (v > bestVal) {
      bestVal = v;
      bestIdx = b;
    }
  }
  return bestVal > 0.5 ? bestIdx * 10 + 5 : 18;
}

// ============================================================================
// Step 1: Preprocessing (Enhancement + Fast Edge-Preserving Bilateral Filter)
// ============================================================================

function enhanceImageRGBA(data, sourceType) {
  const out = new Uint8ClampedArray(data.length);
  // Subtle vibrance & contrast lift for real camera photos so shadows/midtones separate cleanly
  const contrast = sourceType === 'photo' ? 1.12 : 1.05;
  const satBoost = sourceType === 'photo' ? 1.16 : 1.08;

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    // Composite transparent pixels over white paper
    const alpha = a / 255;
    let r = data[i] * alpha + 255 * (1 - alpha);
    let g = data[i + 1] * alpha + 255 * (1 - alpha);
    let b = data[i + 2] * alpha + 255 * (1 - alpha);

    // Contrast around midpoint
    r = (r - 128) * contrast + 128;
    g = (g - 128) * contrast + 128;
    b = (b - 128) * contrast + 128;

    // Saturation lift
    const avg = 0.299 * r + 0.587 * g + 0.114 * b;
    r = avg + (r - avg) * satBoost;
    g = avg + (g - avg) * satBoost;
    b = avg + (b - avg) * satBoost;

    out[i] = Math.max(0, Math.min(255, r));
    out[i + 1] = Math.max(0, Math.min(255, g));
    out[i + 2] = Math.max(0, Math.min(255, b));
    out[i + 3] = 255;
  }
  return out;
}

/**
 * Fast separable-approximation bilateral filter preserving sharp edges while smoothing sensor grain.
 */
function bilateralSmooth(rgba, width, height, radius, sigmaColor) {
  if (radius <= 0) return rgba;
  const twoSigmaColorSq = 2 * sigmaColor * sigmaColor;
  const twoSigmaSpaceSq = 2 * Math.max(1, radius * 0.85) * Math.max(1, radius * 0.85);

  const spaceW = new Float32Array(radius * 2 + 1);
  for (let k = -radius; k <= radius; k++) {
    spaceW[k + radius] = Math.exp(-(k * k) / twoSigmaSpaceSq);
  }

  // Horizontal pass
  const tmp = new Uint8ClampedArray(rgba.length);
  for (let y = 0; y < height; y++) {
    const rowOff = y * width;
    for (let x = 0; x < width; x++) {
      const idx = (rowOff + x) * 4;
      const cr = rgba[idx];
      const cg = rgba[idx + 1];
      const cb = rgba[idx + 2];

      let sr = 0;
      let sg = 0;
      let sb = 0;
      let wSum = 0;

      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(width - 1, x + radius);
      for (let nx = x0; nx <= x1; nx++) {
        const nIdx = (rowOff + nx) * 4;
        const dr = rgba[nIdx] - cr;
        const dg = rgba[nIdx + 1] - cg;
        const db = rgba[nIdx + 2] - cb;
        const distSq = (dr * dr + dg * dg + db * db) * 0.3333;
        const w = spaceW[nx - x + radius] * Math.exp(-distSq / twoSigmaColorSq);
        sr += rgba[nIdx] * w;
        sg += rgba[nIdx + 1] * w;
        sb += rgba[nIdx + 2] * w;
        wSum += w;
      }
      tmp[idx] = sr / wSum;
      tmp[idx + 1] = sg / wSum;
      tmp[idx + 2] = sb / wSum;
      tmp[idx + 3] = 255;
    }
  }

  // Vertical pass
  const out = new Uint8ClampedArray(rgba.length);
  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(height - 1, y + radius);
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const cr = tmp[idx];
      const cg = tmp[idx + 1];
      const cb = tmp[idx + 2];

      let sr = 0;
      let sg = 0;
      let sb = 0;
      let wSum = 0;

      for (let ny = y0; ny <= y1; ny++) {
        const nIdx = (ny * width + x) * 4;
        const dr = tmp[nIdx] - cr;
        const dg = tmp[nIdx + 1] - cg;
        const db = tmp[nIdx + 2] - cb;
        const distSq = (dr * dr + dg * dg + db * db) * 0.3333;
        const w = spaceW[ny - y + radius] * Math.exp(-distSq / twoSigmaColorSq);
        sr += tmp[nIdx] * w;
        sg += tmp[nIdx + 1] * w;
        sb += tmp[nIdx + 2] * w;
        wSum += w;
      }
      out[idx] = sr / wSum;
      out[idx + 1] = sg / wSum;
      out[idx + 2] = sb / wSum;
      out[idx + 3] = 255;
    }
  }

  return out;
}

// ============================================================================
// Step 2: Perceptual CIE Lab K-Means++ Quantization & Aesthetic Palette Sorting
// ============================================================================

function quantizeColorsLab(rgba, width, height, numColors, symbolMode) {
  const totalPixels = width * height;
  const maxSamples = 14000;
  const step = Math.max(1, Math.floor(totalPixels / maxSamples));
  const sampleCount = Math.ceil(totalPixels / step);

  const sampleL = new Float32Array(sampleCount);
  const sampleA = new Float32Array(sampleCount);
  const sampleB = new Float32Array(sampleCount);
  const sampleW = new Float32Array(sampleCount);

  let sIdx = 0;
  for (let i = 0; i < totalPixels; i += step) {
    const p = i * 4;
    const [L, a, b] = rgbToLab(rgba[p], rgba[p + 1], rgba[p + 2]);
    sampleL[sIdx] = L;
    sampleA[sIdx] = a;
    sampleB[sIdx] = b;
    // Slight chroma weight so small vivid accents (eyes, flowers) keep distinct swatches
    const chroma = Math.sqrt(a * a + b * b);
    sampleW[sIdx] = 1 + Math.min(0.6, chroma / 90);
    sIdx++;
  }
  const actualSamples = sIdx;
  const K = Math.max(2, Math.min(numColors, actualSamples));
  const rng = mulberry32(42197 + K * 131 + width * 7);

  // K-Means++ initialization
  const centL = new Float32Array(K);
  const centA = new Float32Array(K);
  const centB = new Float32Array(K);

  const first = Math.floor(rng() * actualSamples);
  centL[0] = sampleL[first];
  centA[0] = sampleA[first];
  centB[0] = sampleB[first];

  const minDistSq = new Float32Array(actualSamples);
  minDistSq.fill(Infinity);

  for (let c = 1; c < K; c++) {
    const prevL = centL[c - 1];
    const prevA = centA[c - 1];
    const prevB = centB[c - 1];
    let totalW = 0;

    for (let i = 0; i < actualSamples; i++) {
      const dL = sampleL[i] - prevL;
      const dA = sampleA[i] - prevA;
      const dB = sampleB[i] - prevB;
      const d2 = dL * dL + dA * dA + dB * dB;
      if (d2 < minDistSq[i]) minDistSq[i] = d2;
      totalW += minDistSq[i] * sampleW[i];
    }

    let rPick = rng() * totalW;
    let chosen = actualSamples - 1;
    for (let i = 0; i < actualSamples; i++) {
      rPick -= minDistSq[i] * sampleW[i];
      if (rPick <= 0) {
        chosen = i;
        break;
      }
    }
    centL[c] = sampleL[chosen];
    centA[c] = sampleA[chosen];
    centB[c] = sampleB[chosen];
  }

  // Lloyd iterations in Lab space
  const sumL = new Float64Array(K);
  const sumA = new Float64Array(K);
  const sumB = new Float64Array(K);
  const counts = new Float64Array(K);

  for (let iter = 0; iter < 16; iter++) {
    sumL.fill(0);
    sumA.fill(0);
    sumB.fill(0);
    counts.fill(0);

    for (let i = 0; i < actualSamples; i++) {
      const L = sampleL[i];
      const a = sampleA[i];
      const b = sampleB[i];
      let bestC = 0;
      let bestD = Infinity;
      for (let c = 0; c < K; c++) {
        const dL = L - centL[c];
        const dA = a - centA[c];
        const dB = b - centB[c];
        const d = dL * dL + dA * dA + dB * dB;
        if (d < bestD) {
          bestD = d;
          bestC = c;
        }
      }
      sumL[bestC] += L;
      sumA[bestC] += a;
      sumB[bestC] += b;
      counts[bestC] += 1;
    }

    let maxShift = 0;
    for (let c = 0; c < K; c++) {
      if (counts[c] > 0) {
        const nL = sumL[c] / counts[c];
        const nA = sumA[c] / counts[c];
        const nB = sumB[c] / counts[c];
        const shift = Math.abs(nL - centL[c]) + Math.abs(nA - centA[c]) + Math.abs(nB - centB[c]);
        if (shift > maxShift) maxShift = shift;
        centL[c] = nL;
        centA[c] = nA;
        centB[c] = nB;
      }
    }
    if (maxShift < 0.25) break;
  }

  // Assign every pixel using a fast 5-bit quantized RGB lookup table (32x32x32 = 32768 entries)
  const lut = new Uint8Array(32 * 32 * 32);
  for (let r5 = 0; r5 < 32; r5++) {
    const r = (r5 << 3) | 4;
    for (let g5 = 0; g5 < 32; g5++) {
      const g = (g5 << 3) | 4;
      for (let b5 = 0; b5 < 32; b5++) {
        const b = (b5 << 3) | 4;
        const [L, a, bv] = rgbToLab(r, g, b);
        let bestC = 0;
        let bestD = Infinity;
        for (let c = 0; c < K; c++) {
          const dL = L - centL[c];
          const dA = a - centA[c];
          const dB = bv - centB[c];
          const d = dL * dL + dA * dA + dB * dB;
          if (d < bestD) {
            bestD = d;
            bestC = c;
          }
        }
        lut[(r5 << 10) | (g5 << 5) | b5] = bestC;
      }
    }
  }

  const colorGrid = new Uint8Array(totalPixels);
  const pixelCounts = new Uint32Array(K);
  for (let i = 0; i < totalPixels; i++) {
    const p = i * 4;
    const key = ((rgba[p] >> 3) << 10) | ((rgba[p + 1] >> 3) << 5) | (rgba[p + 2] >> 3);
    const c = lut[key];
    colorGrid[i] = c;
    pixelCounts[c]++;
  }

  // Build palette entries and sort aesthetically like Hachette legend bars
  const rawPalette = [];
  for (let c = 0; c < K; c++) {
    if (pixelCounts[c] === 0) continue;
    const [r, g, b] = labToRgb(centL[c], centA[c], centB[c]);
    const [h, s, l] = rgbToHsl(r, g, b);
    // Group: 0 = near-black/dark neutrals, 1 = blues, 2 = greens/teals, 3 = reds/pinks/purples, 4 = browns/oranges/yellows, 5 = light neutrals
    let family = 0;
    if (l < 16 || (s < 14 && l < 36)) {
      family = 0;
    } else if (s < 14 && l >= 72) {
      family = 5;
    } else if (s < 14) {
      family = 1; // mid greys
    } else if (h >= 175 && h < 265) {
      family = 2; // blues/cyans
    } else if (h >= 75 && h < 175) {
      family = 3; // greens
    } else if (h >= 265 || h < 12) {
      family = 4; // purples/pinks/reds
    } else {
      family = 5; // warm browns/oranges/yellows
    }

    rawPalette.push({
      oldIndex: c,
      r,
      g,
      b,
      L: centL[c],
      a: centA[c],
      bv: centB[c],
      h,
      s,
      l,
      family,
      sortKey: family * 1000 + (family === 0 || family === 1 ? l : ((h + 20) % 360) * 1.2 + l * 0.8),
    });
  }

  rawPalette.sort((x, y) => x.sortKey - y.sortKey);

  const remap = new Uint8Array(K);
  const palette = rawPalette.map((item, idx) => {
    remap[item.oldIndex] = idx;
    const symbol = symbolMode === 'numbers' ? String(idx + 1) : (HACHETTE_SYMBOLS[idx] || String(idx + 1));
    return {
      index: idx,
      symbol,
      r: item.r,
      g: item.g,
      b: item.b,
      hex: rgbToHex(item.r, item.g, item.b),
      contrastText: getContrastText(item.r, item.g, item.b),
      name: getFrenchColorName(item.r, item.g, item.b),
      L: item.L,
      a: item.a,
      bv: item.bv,
    };
  });

  for (let i = 0; i < totalPixels; i++) {
    colorGrid[i] = remap[colorGrid[i]];
  }

  return { colorGrid, palette };
}

// ============================================================================
// Step 3: Morphological Majority Smoothing + Connected Component Region Merging
// ============================================================================

function majoritySmoothGrid(grid, width, height, numColors, passes) {
  let src = grid;
  let dst = new Uint8Array(grid.length);
  const hist = new Uint8Array(numColors);

  for (let pass = 0; pass < passes; pass++) {
    dst.set(src);
    for (let y = 1; y < height - 1; y++) {
      const row = y * width;
      for (let x = 1; x < width - 1; x++) {
        // 3x3 neighborhood with center weighted slightly
        const c0 = src[row - width + x - 1];
        const c1 = src[row - width + x];
        const c2 = src[row - width + x + 1];
        const c3 = src[row + x - 1];
        const c4 = src[row + x];
        const c5 = src[row + x + 1];
        const c6 = src[row + width + x - 1];
        const c7 = src[row + width + x];
        const c8 = src[row + width + x + 1];

        hist[c0]++; hist[c1]++; hist[c2]++;
        hist[c3]++; hist[c4] += 2; hist[c5]++;
        hist[c6]++; hist[c7]++; hist[c8]++;

        let bestC = c4;
        let bestCount = hist[c4];
        const cand = [c0, c1, c2, c3, c5, c6, c7, c8];
        for (let k = 0; k < 8; k++) {
          const v = cand[k];
          if (hist[v] > bestCount) {
            bestCount = hist[v];
            bestC = v;
          }
        }
        dst[row + x] = bestC;

        hist[c0] = 0; hist[c1] = 0; hist[c2] = 0;
        hist[c3] = 0; hist[c4] = 0; hist[c5] = 0;
        hist[c6] = 0; hist[c7] = 0; hist[c8] = 0;
      }
    }
    const tmp = src;
    src = dst;
    dst = tmp;
  }
  return src;
}

function labelConnectedComponents(colorGrid, width, height) {
  const n = width * height;
  const regionGrid = new Int32Array(n);
  regionGrid.fill(-1);
  const queue = new Int32Array(n);
  const regionColors = [];
  const regionAreas = [];

  let nextId = 0;
  for (let i = 0; i < n; i++) {
    if (regionGrid[i] !== -1) continue;
    const col = colorGrid[i];
    const rid = nextId++;
    regionGrid[i] = rid;
    let head = 0;
    let tail = 0;
    queue[tail++] = i;

    while (head < tail) {
      const curr = queue[head++];
      const cx = curr % width;
      const cy = (curr - cx) / width;

      if (cx > 0) {
        const nb = curr - 1;
        if (regionGrid[nb] === -1 && colorGrid[nb] === col) {
          regionGrid[nb] = rid;
          queue[tail++] = nb;
        }
      }
      if (cx + 1 < width) {
        const nb = curr + 1;
        if (regionGrid[nb] === -1 && colorGrid[nb] === col) {
          regionGrid[nb] = rid;
          queue[tail++] = nb;
        }
      }
      if (cy > 0) {
        const nb = curr - width;
        if (regionGrid[nb] === -1 && colorGrid[nb] === col) {
          regionGrid[nb] = rid;
          queue[tail++] = nb;
        }
      }
      if (cy + 1 < height) {
        const nb = curr + width;
        if (regionGrid[nb] === -1 && colorGrid[nb] === col) {
          regionGrid[nb] = rid;
          queue[tail++] = nb;
        }
      }
    }

    regionColors.push(col);
    regionAreas.push(tail);
  }

  return { regionGrid, regionColors, regionAreas, numRegions: nextId };
}

function mergeTinyRegions(colorGrid, palette, width, height, minArea) {
  const n = width * height;
  // Precompute Lab color distances between palette entries
  const K = palette.length;
  const colorDist = new Float32Array(K * K);
  for (let i = 0; i < K; i++) {
    for (let j = 0; j < K; j++) {
      const dL = palette[i].L - palette[j].L;
      const dA = palette[i].a - palette[j].a;
      const dB = palette[i].bv - palette[j].bv;
      colorDist[i * K + j] = Math.sqrt(dL * dL + dA * dA + dB * dB);
    }
  }

  for (let round = 0; round < 3; round++) {
    const { regionGrid, regionColors, regionAreas, numRegions } = labelConnectedComponents(
      colorGrid,
      width,
      height
    );
    const threshold = round === 0 ? Math.max(12, Math.floor(minArea * 0.45)) : minArea;

    // Collect neighbor border lengths for small regions
    const smallSet = new Uint8Array(numRegions);
    let anySmall = false;
    for (let r = 0; r < numRegions; r++) {
      if (regionAreas[r] < threshold) {
        smallSet[r] = 1;
        anySmall = true;
      }
    }
    if (!anySmall) break;

    const neighborMap = new Map();
    const recordBorder = (r1, r2) => {
      if (r1 === r2) return;
      if (smallSet[r1]) {
        let m = neighborMap.get(r1);
        if (!m) {
          m = new Map();
          neighborMap.set(r1, m);
        }
        m.set(r2, (m.get(r2) || 0) + 1);
      }
      if (smallSet[r2]) {
        let m = neighborMap.get(r2);
        if (!m) {
          m = new Map();
          neighborMap.set(r2, m);
        }
        m.set(r1, (m.get(r1) || 0) + 1);
      }
    };

    for (let y = 0; y < height; y++) {
      const row = y * width;
      for (let x = 0; x < width; x++) {
        const r = regionGrid[row + x];
        if (x + 1 < width) recordBorder(r, regionGrid[row + x + 1]);
        if (y + 1 < height) recordBorder(r, regionGrid[row + width + x]);
      }
    }

    const replaceColor = new Int16Array(numRegions);
    replaceColor.fill(-1);

    for (let r = 0; r < numRegions; r++) {
      if (!smallSet[r]) continue;
      const borders = neighborMap.get(r);
      if (!borders) continue;
      const myCol = regionColors[r];
      let bestTargetColor = -1;
      let bestScore = -Infinity;

      for (const [nbRegion, borderLen] of borders.entries()) {
        const nbCol = regionColors[nbRegion];
        const dist = colorDist[myCol * K + nbCol];
        // Prefer larger neighbors, longer shared border, and closer Lab color
        const areaBonus = regionAreas[nbRegion] >= threshold ? 1.8 : 0.7;
        const score = (borderLen * areaBonus) / (1 + dist * 0.045);
        if (score > bestScore) {
          bestScore = score;
          bestTargetColor = nbCol;
        }
      }
      if (bestTargetColor !== -1) {
        replaceColor[r] = bestTargetColor;
      }
    }

    let changed = false;
    for (let i = 0; i < n; i++) {
      const nc = replaceColor[regionGrid[i]];
      if (nc !== -1) {
        colorGrid[i] = nc;
        changed = true;
      }
    }
    if (!changed) break;
  }

  return labelConnectedComponents(colorGrid, width, height);
}

// ============================================================================
// Step 4: Authentic Hachette Camouflage Subdivision ("Effet Mystère")
// ============================================================================

function applyCamouflageSubdivision(regionGrid, regionColors, regionAreas, width, height, level, minArea) {
  if (level <= 0) {
    return { regionGrid, regionColors, regionAreas, numRegions: regionColors.length };
  }

  const totalArea = width * height;
  const maxRegionRatio = level === 1 ? 0.026 : level === 2 ? 0.014 : 0.0075;
  const maxAllowedArea = Math.max(minArea * 4.5, totalArea * maxRegionRatio);

  // Check if any regions are large enough to camouflage
  const needsSplit = new Uint8Array(regionColors.length);
  let countToSplit = 0;
  for (let r = 0; r < regionColors.length; r++) {
    if (regionAreas[r] > maxAllowedArea) {
      needsSplit[r] = 1;
      countToSplit++;
    }
  }
  if (countToSplit === 0) {
    return { regionGrid, regionColors, regionAreas, numRegions: regionColors.length };
  }

  const bandW = Math.max(22, Math.round(Math.min(width, height) / (level === 1 ? 6.5 : level === 2 ? 9.5 : 13.5)));
  const bandH = Math.round(bandW * 1.38);
  const amp1 = bandW * 0.52;
  const amp2 = bandW * 0.24;
  const freq1 = (Math.PI * 2) / (bandH * 2.1);
  const freq2 = (Math.PI * 2) / (bandH * 0.95);
  const freq3 = (Math.PI * 2) / (bandW * 2.4);

  // Build composite tag for oversized regions: (regionId, waveCell)
  const tagGrid = new Int32Array(width * height);
  const tagMap = new Map();
  let nextTag = 0;

  // Map non-split regions directly
  const directTag = new Int32Array(regionColors.length);
  directTag.fill(-1);

  for (let y = 0; y < height; y++) {
    const waveX = amp1 * Math.sin(y * freq1 + 0.7) + amp2 * Math.cos(y * freq2 + 1.9);
    const row = y * width;
    for (let x = 0; x < width; x++) {
      const rid = regionGrid[row + x];
      if (!needsSplit[rid]) {
        let t = directTag[rid];
        if (t === -1) {
          t = nextTag++;
          directTag[rid] = t;
        }
        tagGrid[row + x] = t;
      } else {
        const waveY = amp1 * 0.85 * Math.sin(x * freq3 + 2.3) + amp2 * Math.sin((x + y) * freq1 * 0.7);
        const u = Math.floor((x + waveX) / bandW);
        const v = Math.floor((y + waveY) / bandH);
        const key = `${rid}:${u}:${v}`;
        let t = tagMap.get(key);
        if (t === undefined) {
          t = nextTag++;
          tagMap.set(key, t);
        }
        tagGrid[row + x] = t;
      }
    }
  }

  // Re-label connected components on tagGrid (preserving original color!)
  const n = width * height;
  const newRegionGrid = new Int32Array(n);
  newRegionGrid.fill(-1);
  const queue = new Int32Array(n);
  const newColors = [];
  const newAreas = [];

  let nextId = 0;
  for (let i = 0; i < n; i++) {
    if (newRegionGrid[i] !== -1) continue;
    const tg = tagGrid[i];
    const col = regionColors[regionGrid[i]];
    const id = nextId++;
    newRegionGrid[i] = id;
    let head = 0;
    let tail = 0;
    queue[tail++] = i;

    while (head < tail) {
      const curr = queue[head++];
      const cx = curr % width;
      const cy = (curr - cx) / width;

      if (cx > 0 && newRegionGrid[curr - 1] === -1 && tagGrid[curr - 1] === tg) {
        newRegionGrid[curr - 1] = id;
        queue[tail++] = curr - 1;
      }
      if (cx + 1 < width && newRegionGrid[curr + 1] === -1 && tagGrid[curr + 1] === tg) {
        newRegionGrid[curr + 1] = id;
        queue[tail++] = curr + 1;
      }
      if (cy > 0 && newRegionGrid[curr - width] === -1 && tagGrid[curr - width] === tg) {
        newRegionGrid[curr - width] = id;
        queue[tail++] = curr - width;
      }
      if (cy + 1 < height && newRegionGrid[curr + width] === -1 && tagGrid[curr + width] === tg) {
        newRegionGrid[curr + width] = id;
        queue[tail++] = curr + width;
      }
    }
    newColors.push(col);
    newAreas.push(tail);
  }

  // Merge any tiny camouflage slivers back into an adjacent same-color region
  const sliverThreshold = Math.max(minArea * 1.15, 36);
  const parent = new Int32Array(nextId);
  for (let i = 0; i < nextId; i++) parent[i] = i;
  const find = (x) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };

  const sameColorBorders = new Map();
  const addSameBorder = (a, b) => {
    if (a === b || newColors[a] !== newColors[b]) return;
    if (newAreas[a] < sliverThreshold) {
      let m = sameColorBorders.get(a);
      if (!m) { m = new Map(); sameColorBorders.set(a, m); }
      m.set(b, (m.get(b) || 0) + 1);
    }
    if (newAreas[b] < sliverThreshold) {
      let m = sameColorBorders.get(b);
      if (!m) { m = new Map(); sameColorBorders.set(b, m); }
      m.set(a, (m.get(a) || 0) + 1);
    }
  };

  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      const r = newRegionGrid[row + x];
      if (x + 1 < width) addSameBorder(r, newRegionGrid[row + x + 1]);
      if (y + 1 < height) addSameBorder(r, newRegionGrid[row + width + x]);
    }
  }

  for (const [r, borders] of sameColorBorders.entries()) {
    let bestNb = -1;
    let bestScore = -1;
    for (const [nb, len] of borders.entries()) {
      const score = len * (newAreas[nb] >= sliverThreshold ? 2 : 1);
      if (score > bestScore) {
        bestScore = score;
        bestNb = nb;
      }
    }
    if (bestNb !== -1) {
      const ra = find(r);
      const rb = find(bestNb);
      if (ra !== rb) {
        parent[ra] = rb;
        newAreas[rb] += newAreas[ra];
      }
    }
  }

  // Compact region IDs
  const compactId = new Int32Array(nextId);
  compactId.fill(-1);
  const finalColors = [];
  const finalAreas = [];
  let finalCount = 0;

  for (let i = 0; i < n; i++) {
    const root = find(newRegionGrid[i]);
    let cid = compactId[root];
    if (cid === -1) {
      cid = finalCount++;
      compactId[root] = cid;
      finalColors.push(newColors[root]);
      finalAreas.push(0);
    }
    newRegionGrid[i] = cid;
    finalAreas[cid]++;
  }

  return {
    regionGrid: newRegionGrid,
    regionColors: finalColors,
    regionAreas: finalAreas,
    numRegions: finalCount,
  };
}

// ============================================================================
// Step 5: Exact 2-Pass Euclidean Distance Transform for Pole of Inaccessibility
// ============================================================================

function computeRegionLabelPositions(regionGrid, numRegions, width, height) {
  const n = width * height;
  const INF = 1e9;
  const g = new Float32Array(n);

  // Identify boundary pixels (adjacent to a different region or image edge)
  const isBorder = new Uint8Array(n);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      const r = regionGrid[row + x];
      if (
        x === 0 ||
        y === 0 ||
        x === width - 1 ||
        y === height - 1 ||
        regionGrid[row + x - 1] !== r ||
        regionGrid[row + x + 1] !== r ||
        regionGrid[row - width + x] !== r ||
        regionGrid[row + width + x] !== r
      ) {
        isBorder[row + x] = 1;
      }
    }
  }

  // Meijster Phase 1: Vertical scan
  for (let x = 0; x < width; x++) {
    g[x] = isBorder[x] ? 0 : INF;
    for (let y = 1; y < height; y++) {
      const idx = y * width + x;
      g[idx] = isBorder[idx] ? 0 : g[idx - width] + 1;
    }
    for (let y = height - 2; y >= 0; y--) {
      const idx = y * width + x;
      if (g[idx + width] + 1 < g[idx]) {
        g[idx] = g[idx + width] + 1;
      }
    }
  }

  // Meijster Phase 2: Horizontal parabolic envelope scan
  const dist = new Float32Array(n);
  const s = new Int32Array(width);
  const t = new Int32Array(width);

  const f = (x, i, gy) => (x - i) * (x - i) + gy * gy;
  const sep = (i, u, gi, gu) => Math.floor((u * u - i * i + gu * gu - gi * gi) / (2 * (u - i)));

  for (let y = 0; y < height; y++) {
    const row = y * width;
    let q = 0;
    s[0] = 0;
    t[0] = 0;

    for (let u = 1; u < width; u++) {
      const gu = g[row + u];
      while (q >= 0 && f(t[q], s[q], g[row + s[q]]) > f(t[q], u, gu)) {
        q--;
      }
      if (q < 0) {
        q = 0;
        s[0] = u;
      } else {
        const w = 1 + sep(s[q], u, g[row + s[q]], gu);
        if (w < width) {
          q++;
          s[q] = u;
          t[q] = w;
        }
      }
    }

    for (let u = width - 1; u >= 0; u--) {
      const d2 = f(u, s[q], g[row + s[q]]);
      dist[row + u] = Math.sqrt(d2) + 0.5;
      if (u === t[q]) q--;
    }
  }

  // Track best pole of inaccessibility (and bbox) for each region
  const bestDist = new Float32Array(numRegions);
  const bestX = new Float32Array(numRegions);
  const bestY = new Float32Array(numRegions);
  const sumX = new Float64Array(numRegions);
  const sumY = new Float64Array(numRegions);
  const counts = new Uint32Array(numRegions);

  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      const r = regionGrid[row + x];
      const d = dist[row + x];
      sumX[r] += x + 0.5;
      sumY[r] += y + 0.5;
      counts[r]++;
      if (d > bestDist[r]) {
        bestDist[r] = d;
        bestX[r] = x + 0.5;
        bestY[r] = y + 0.5;
      }
    }
  }

  const labels = new Array(numRegions);
  for (let r = 0; r < numRegions; r++) {
    if (bestDist[r] > 0) {
      labels[r] = { x: bestX[r], y: bestY[r], radius: bestDist[r] };
    } else {
      const c = Math.max(1, counts[r]);
      labels[r] = { x: sumX[r] / c, y: sumY[r] / c, radius: 1.5 };
    }
  }
  return labels;
}

// ============================================================================
// Step 6: Planar Shared-Edge Vectorization + Chaikin Curve Smoothing
// ============================================================================

function chaikinSmooth(pts, closed, iterations = 2) {
  if (pts.length < 3) return pts;
  let current = pts;
  for (let iter = 0; iter < iterations; iter++) {
    const next = [];
    if (closed) {
      const m = current.length;
      for (let i = 0; i < m; i++) {
        const p0 = current[i];
        const p1 = current[(i + 1) % m];
        next.push([0.75 * p0[0] + 0.25 * p1[0], 0.75 * p0[1] + 0.25 * p1[1]]);
        next.push([0.25 * p0[0] + 0.75 * p1[0], 0.25 * p0[1] + 0.75 * p1[1]]);
      }
    } else {
      next.push(current[0]);
      for (let i = 0; i < current.length - 1; i++) {
        const p0 = current[i];
        const p1 = current[i + 1];
        if (i > 0) {
          next.push([0.75 * p0[0] + 0.25 * p1[0], 0.75 * p0[1] + 0.25 * p1[1]]);
        }
        if (i < current.length - 2) {
          next.push([0.25 * p0[0] + 0.75 * p1[0], 0.25 * p0[1] + 0.75 * p1[1]]);
        }
      }
      next.push(current[current.length - 1]);
    }
    current = next;
  }
  return current;
}

function simplifyPolyline(pts, epsilon) {
  if (pts.length <= 2) return pts;
  const epsSq = epsilon * epsilon;
  const keep = new Uint8Array(pts.length);
  keep[0] = 1;
  keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];

  while (stack.length > 0) {
    const [start, end] = stack.pop();
    const [x1, y1] = pts[start];
    const [x2, y2] = pts[end];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;

    let maxDistSq = -1;
    let index = -1;
    for (let i = start + 1; i < end; i++) {
      const [px, py] = pts[i];
      let dSq;
      if (lenSq === 0) {
        dSq = (px - x1) * (px - x1) + (py - y1) * (py - y1);
      } else {
        const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
        const projX = x1 + t * dx;
        const projY = y1 + t * dy;
        dSq = (px - projX) * (px - projX) + (py - projY) * (py - projY);
      }
      if (dSq > maxDistSq) {
        maxDistSq = dSq;
        index = i;
      }
    }

    if (maxDistSq > epsSq && index !== -1) {
      keep[index] = 1;
      stack.push([start, index]);
      stack.push([index, end]);
    }
  }

  const out = [];
  for (let i = 0; i < pts.length; i++) {
    if (keep[i]) out.push(pts[i]);
  }
  return out;
}

function vectorizePlanarRegions(regionGrid, numRegions, width, height) {
  const vw = width + 1;
  const vCount = vw * (height + 1);
  // 4 directions: 0: E (+1,0), 1: S (0,+1), 2: W (-1,0), 3: N (0,-1)
  const dx = [1, 0, -1, 0];
  const dy = [0, 1, 0, -1];
  const dv = [1, vw, -1, -vw];

  // Store boundary flags per vertex (4-bit mask of outgoing undirected grid edges)
  const edgeMask = new Uint8Array(vCount);
  const degree = new Uint8Array(vCount);

  // Horizontal edges: between (x,y) and (x+1,y)
  for (let y = 0; y <= height; y++) {
    for (let x = 0; x < width; x++) {
      const top = y > 0 ? regionGrid[(y - 1) * width + x] : -1;
      const bot = y < height ? regionGrid[y * width + x] : -1;
      if (top !== bot) {
        const v1 = y * vw + x;
        const v2 = v1 + 1;
        edgeMask[v1] |= 1; // E
        edgeMask[v2] |= 4; // W
        degree[v1]++;
        degree[v2]++;
      }
    }
  }

  // Vertical edges: between (x,y) and (x,y+1)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x <= width; x++) {
      const left = x > 0 ? regionGrid[y * width + (x - 1)] : -1;
      const right = x < width ? regionGrid[y * width + x] : -1;
      if (left !== right) {
        const v1 = y * vw + x;
        const v2 = v1 + vw;
        edgeMask[v1] |= 2; // S
        edgeMask[v2] |= 8; // N
        degree[v1]++;
        degree[v2]++;
      }
    }
  }

  // Helper: region on the right of unit step from vertex v in direction d
  const getRightRegion = (v, d) => {
    const x = v % vw;
    const y = (v - x) / vw;
    if (d === 0) return y < height ? regionGrid[y * width + x] : -1; // E -> cell below
    if (d === 1) return x > 0 ? regionGrid[y * width + (x - 1)] : -1; // S -> cell left
    if (d === 2) return y > 0 ? regionGrid[(y - 1) * width + (x - 1)] : -1; // W -> cell above
    return x < width ? regionGrid[(y - 1) * width + x] : -1; // N -> cell right
  };

  // Pin outer corners & junctions (degree !== 2)
  const isJunction = new Uint8Array(vCount);
  for (let v = 0; v < vCount; v++) {
    if (degree[v] !== 0 && degree[v] !== 2) {
      isJunction[v] = 1;
    }
  }
  isJunction[0] = 1;
  isJunction[width] = 1;
  isJunction[height * vw] = 1;
  isJunction[height * vw + width] = 1;

  // Track visited undirected unit segments (stored on lower-index endpoint, bit 0 for E, bit 1 for S)
  const visitedUnit = new Uint8Array(vCount);
  const isUnitVisited = (v, d) => {
    if (d === 0) return (visitedUnit[v] & 1) !== 0;
    if (d === 1) return (visitedUnit[v] & 2) !== 0;
    if (d === 2) return (visitedUnit[v - 1] & 1) !== 0;
    return (visitedUnit[v - vw] & 2) !== 0;
  };
  const markUnitVisited = (v, d) => {
    if (d === 0) visitedUnit[v] |= 1;
    else if (d === 1) visitedUnit[v] |= 2;
    else if (d === 2) visitedUnit[v - 1] |= 1;
    else visitedUnit[v - vw] |= 2;
  };

  // Extract maximal chains between junctions (and closed degree-2 cycles)
  const chains = [];
  const traceChain = (startV, startD) => {
    const rawPts = [[startV % vw, Math.floor(startV / vw)]];
    const rRight = getRightRegion(startV, startD);
    const rLeft = getRightRegion(startV + dv[startD], (startD + 2) & 3);

    let currV = startV;
    let currD = startD;
    let endD = startD;
    let closed = false;

    while (true) {
      markUnitVisited(currV, currD);
      const nextV = currV + dv[currD];
      rawPts.push([nextV % vw, Math.floor(nextV / vw)]);
      endD = currD;
      currV = nextV;

      if (currV === startV) {
        closed = true;
        break;
      }
      if (isJunction[currV]) {
        break;
      }

      // Degree is exactly 2: find the other direction
      const backD = (currD + 2) & 3;
      const mask = edgeMask[currV];
      let nextD = -1;
      for (let d = 0; d < 4; d++) {
        if (d !== backD && (mask & (1 << d))) {
          nextD = d;
          break;
        }
      }
      if (nextD === -1) break;
      currD = nextD;
    }

    // Smooth interior edges with Chaikin + Douglas-Peucker; keep outer border edges crisp straight!
    const isOuterEdge = rRight === -1 || rLeft === -1;
    let pts;
    if (isOuterEdge) {
      pts = simplifyPolyline(rawPts, 0.05);
    } else if (closed) {
      rawPts.pop(); // remove duplicate end vertex before periodic Chaikin
      const smoothed = chaikinSmooth(rawPts, true, 2);
      pts = simplifyPolyline([...smoothed, smoothed[0]], 0.28);
    } else {
      const smoothed = chaikinSmooth(rawPts, false, 2);
      pts = simplifyPolyline(smoothed, 0.28);
    }

    chains.push({
      startV,
      endV: currV,
      startD,
      endD,
      rRight,
      rLeft,
      closed,
      isOuterEdge,
      pts,
    });
  };

  // First trace all chains originating from junctions
  for (let v = 0; v < vCount; v++) {
    if (!isJunction[v] || edgeMask[v] === 0) continue;
    for (let d = 0; d < 4; d++) {
      if ((edgeMask[v] & (1 << d)) && !isUnitVisited(v, d)) {
        traceChain(v, d);
      }
    }
  }
  // Then trace any remaining isolated degree-2 closed cycles (islands/holes!)
  for (let v = 0; v < vCount; v++) {
    if (edgeMask[v] === 0) continue;
    for (let d = 0; d < 4; d++) {
      if ((edgeMask[v] & (1 << d)) && !isUnitVisited(v, d)) {
        traceChain(v, d);
      }
    }
  }

  // Build directed half-edges per region for exact closed polygon reconstruction
  // Each half-edge has: region, startV, endV, startD, endD, pts, used
  const regionHalfEdges = Array.from({ length: numRegions }, () => []);
  const interiorStrokePolylines = [];

  for (let i = 0; i < chains.length; i++) {
    const ch = chains[i];
    if (!ch.isOuterEdge) {
      interiorStrokePolylines.push(ch.pts);
    }
    if (ch.rRight >= 0) {
      regionHalfEdges[ch.rRight].push({
        startV: ch.startV,
        endV: ch.endV,
        startD: ch.startD,
        endD: ch.endD,
        pts: ch.pts,
        closed: ch.closed,
        used: false,
      });
    }
    if (ch.rLeft >= 0) {
      const revPts = ch.pts.slice().reverse();
      regionHalfEdges[ch.rLeft].push({
        startV: ch.endV,
        endV: ch.startV,
        startD: (ch.endD + 2) & 3,
        endD: (ch.startD + 2) & 3,
        pts: revPts,
        closed: ch.closed,
        used: false,
      });
    }
  }

  // Chain half-edges per region into closed rings using sharp-right priority rule
  const regionPaths = new Array(numRegions);
  const fmt = (n) => (Math.round(n * 10) / 10).toString();

  for (let r = 0; r < numRegions; r++) {
    const hes = regionHalfEdges[r];
    if (hes.length === 0) {
      regionPaths[r] = '';
      continue;
    }

    // Index outgoing half-edges by startV
    const outByV = new Map();
    for (let i = 0; i < hes.length; i++) {
      const he = hes[i];
      if (he.closed) continue;
      let arr = outByV.get(he.startV);
      if (!arr) {
        arr = [];
        outByV.set(he.startV, arr);
      }
      arr.push(he);
    }

    const pathParts = [];

    for (let i = 0; i < hes.length; i++) {
      const startHe = hes[i];
      if (startHe.used) continue;

      if (startHe.closed) {
        startHe.used = true;
        const pts = startHe.pts;
        if (pts.length >= 3) {
          let seg = `M${fmt(pts[0][0])},${fmt(pts[0][1])}`;
          for (let k = 1; k < pts.length - 1; k++) {
            seg += `L${fmt(pts[k][0])},${fmt(pts[k][1])}`;
          }
          seg += 'Z';
          pathParts.push(seg);
        }
        continue;
      }

      // Walk closed loop
      let curr = startHe;
      const loopPts = [];
      let safety = hes.length + 4;
      while (curr && !curr.used && safety-- > 0) {
        curr.used = true;
        const pts = curr.pts;
        const startIdx = loopPts.length === 0 ? 0 : 1;
        for (let k = startIdx; k < pts.length; k++) {
          loopPts.push(pts[k]);
        }

        if (curr.endV === startHe.startV) break;

        const candidates = outByV.get(curr.endV);
        if (!candidates) break;

        // Priority turn order: sharp right, straight, sharp left, u-turn
        const prio = [
          (curr.endD + 1) & 3,
          curr.endD,
          (curr.endD + 3) & 3,
          (curr.endD + 2) & 3,
        ];
        let next = null;
        for (let p = 0; p < 4; p++) {
          const wantD = prio[p];
          for (let c = 0; c < candidates.length; c++) {
            if (!candidates[c].used && candidates[c].startD === wantD) {
              next = candidates[c];
              break;
            }
          }
          if (next) break;
        }
        curr = next;
      }

      if (loopPts.length >= 3) {
        let seg = `M${fmt(loopPts[0][0])},${fmt(loopPts[0][1])}`;
        for (let k = 1; k < loopPts.length; k++) {
          seg += `L${fmt(loopPts[k][0])},${fmt(loopPts[k][1])}`;
        }
        seg += 'Z';
        pathParts.push(seg);
      }
    }

    regionPaths[r] = pathParts.join('');
  }

  // Format deduplicated interior stroke paths
  let strokePathD = '';
  for (let i = 0; i < interiorStrokePolylines.length; i++) {
    const pts = interiorStrokePolylines[i];
    if (pts.length < 2) continue;
    strokePathD += `M${fmt(pts[0][0])},${fmt(pts[0][1])}`;
    for (let k = 1; k < pts.length; k++) {
      strokePathD += `L${fmt(pts[k][0])},${fmt(pts[k][1])}`;
    }
  }

  return { regionPaths, strokePathD };
}

// ============================================================================
// Alternative Tessellation Engines: Hexagones, Vitrail (Voronoi), Pixel
// ============================================================================

function clipPolygonHalfPlane(poly, a, b, c) {
  // Keep points where a*x + b*y <= c
  if (poly.length === 0) return [];
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const p1 = poly[i];
    const p2 = poly[(i + 1) % poly.length];
    const d1 = a * p1[0] + b * p1[1] - c;
    const d2 = a * p2[0] + b * p2[1] - c;
    const in1 = d1 <= 1e-6;
    const in2 = d2 <= 1e-6;
    if (in1 && in2) {
      out.push(p2);
    } else if (in1 && !in2) {
      const t = d1 / (d1 - d2);
      out.push([p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])]);
    } else if (!in1 && in2) {
      const t = d1 / (d1 - d2);
      out.push([p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])]);
      out.push(p2);
    }
  }
  return out;
}

function clipPolygonToRect(poly, w, h) {
  let p = clipPolygonHalfPlane(poly, -1, 0, 0);      // x >= 0
  p = clipPolygonHalfPlane(p, 1, 0, w);              // x <= w
  p = clipPolygonHalfPlane(p, 0, -1, 0);             // y >= 0
  p = clipPolygonHalfPlane(p, 0, 1, h);              // y <= h
  return p;
}

function polygonStats(poly) {
  let area2 = 0;
  let cx = 0;
  let cy = 0;
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % n];
    const cross = x1 * y2 - x2 * y1;
    area2 += cross;
    cx += (x1 + x2) * cross;
    cy += (y1 + y2) * cross;
  }
  const area = Math.abs(area2) * 0.5;
  if (area < 1e-4) return { area: 0, cx: 0, cy: 0, inradius: 0 };
  cx /= 3 * area2;
  cy /= 3 * area2;

  // Approximate inradius: min distance from centroid to edges
  let minDist = Infinity;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % n];
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 1e-4) continue;
    const d = Math.abs((y2 - y1) * cx - (x2 - x1) * cy + x2 * y1 - y2 * x1) / len;
    if (d < minDist) minDist = d;
  }
  return { area, cx, cy, inradius: isFinite(minDist) ? minDist : Math.sqrt(area / Math.PI) };
}

function polyToPath(poly) {
  const fmt = (n) => (Math.round(n * 10) / 10).toString();
  let d = `M${fmt(poly[0][0])},${fmt(poly[0][1])}`;
  for (let i = 1; i < poly.length; i++) {
    d += `L${fmt(poly[i][0])},${fmt(poly[i][1])}`;
  }
  return d + 'Z';
}

function sampleDominantColorInPolygon(poly, colorGrid, width, height, numColors) {
  let minX = width;
  let maxX = 0;
  let minY = height;
  let maxY = 0;
  for (const [x, y] of poly) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const x0 = Math.max(0, Math.floor(minX));
  const x1 = Math.min(width - 1, Math.ceil(maxX));
  const y0 = Math.max(0, Math.floor(minY));
  const y1 = Math.min(height - 1, Math.ceil(maxY));

  const counts = new Uint32Array(numColors);
  const step = Math.max(1, Math.floor(Math.max(x1 - x0, y1 - y0) / 14));
  let bestC = 0;
  let bestCount = -1;

  for (let y = y0; y <= y1; y += step) {
    const py = y + 0.5;
    for (let x = x0; x <= x1; x += step) {
      const px = x + 0.5;
      // Point-in-convex-or-simple polygon (ray casting)
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i][0], yi = poly[i][1];
        const xj = poly[j][0], yj = poly[j][1];
        if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
          inside = !inside;
        }
      }
      if (inside) {
        const c = colorGrid[y * width + x];
        counts[c]++;
        if (counts[c] > bestCount) {
          bestCount = counts[c];
          bestC = c;
        }
      }
    }
  }

  if (bestCount <= 0) {
    const cx = Math.max(0, Math.min(width - 1, Math.round((minX + maxX) * 0.5)));
    const cy = Math.max(0, Math.min(height - 1, Math.round((minY + maxY) * 0.5)));
    bestC = colorGrid[cy * width + cx];
  }
  return bestC;
}

function buildHexMosaic(colorGrid, palette, width, height, profile) {
  const cols = profile.hexCols;
  const hexW = width / cols;
  const R = hexW / Math.sqrt(3);
  const rowH = R * 1.5;
  const rows = Math.ceil(height / rowH) + 2;

  const regions = [];
  const strokeParts = [];
  const sqrt3 = Math.sqrt(3);

  for (let row = -1; row <= rows; row++) {
    for (let col = -1; col <= cols + 1; col++) {
      const cx = col * hexW + (row % 2 !== 0 ? hexW * 0.5 : 0);
      const cy = row * rowH;
      const raw = [];
      for (let k = 0; k < 6; k++) {
        const angle = (Math.PI / 180) * (60 * k - 30);
        raw.push([cx + R * Math.cos(angle), cy + R * Math.sin(angle)]);
      }
      const clipped = clipPolygonToRect(raw, width, height);
      if (clipped.length < 3) continue;
      const stats = polygonStats(clipped);
      if (stats.area < R * R * 0.35) continue;

      const colorIndex = sampleDominantColorInPolygon(clipped, colorGrid, width, height, palette.length);
      const path = polyToPath(clipped);
      const id = regions.length;
      regions.push({
        id,
        colorIndex,
        path,
        labelX: stats.cx,
        labelY: stats.cy,
        radius: Math.min(stats.inradius, (R * sqrt3) * 0.48),
        area: stats.area,
      });
      strokeParts.push(path);
    }
  }

  return { regions, strokePathD: strokeParts.join('') };
}

function buildStainedVoronoi(colorGrid, palette, width, height, profile) {
  const cols = profile.voronoiCols;
  const cellW = width / cols;
  const rows = Math.max(4, Math.round(height / cellW));
  const cellH = height / rows;
  const rng = mulberry32(8191 + cols * 37);

  // Jittered seeds
  const seeds = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      seeds.push({
        x: (c + 0.18 + rng() * 0.64) * cellW,
        y: (r + 0.18 + rng() * 0.64) * cellH,
        r,
        c,
      });
    }
  }

  // 1 quick Lloyd relaxation pass for balanced stained-glass look
  const computePoly = (idx) => {
    const s = seeds[idx];
    let poly = [[0, 0], [width, 0], [width, height], [0, height]];
    const r0 = Math.max(0, s.r - 2);
    const r1 = Math.min(rows - 1, s.r + 2);
    const c0 = Math.max(0, s.c - 2);
    const c1 = Math.min(cols - 1, s.c + 2);

    for (let nr = r0; nr <= r1; nr++) {
      for (let nc = c0; nc <= c1; nc++) {
        const nIdx = nr * cols + nc;
        if (nIdx === idx) continue;
        const nb = seeds[nIdx];
        const a = nb.x - s.x;
        const b = nb.y - s.y;
        const mx = (s.x + nb.x) * 0.5;
        const my = (s.y + nb.y) * 0.5;
        const c = a * mx + b * my;
        poly = clipPolygonHalfPlane(poly, a, b, c);
        if (poly.length < 3) return [];
      }
    }
    return poly;
  };

  for (let i = 0; i < seeds.length; i++) {
    const p = computePoly(i);
    if (p.length >= 3) {
      const st = polygonStats(p);
      if (st.area > 1) {
        seeds[i].x = seeds[i].x * 0.35 + st.cx * 0.65;
        seeds[i].y = seeds[i].y * 0.35 + st.cy * 0.65;
      }
    }
  }

  const regions = [];
  const strokeParts = [];
  for (let i = 0; i < seeds.length; i++) {
    const poly = computePoly(i);
    if (poly.length < 3) continue;
    const stats = polygonStats(poly);
    if (stats.area < 4) continue;
    const colorIndex = sampleDominantColorInPolygon(poly, colorGrid, width, height, palette.length);
    const path = polyToPath(poly);
    regions.push({
      id: regions.length,
      colorIndex,
      path,
      labelX: stats.cx,
      labelY: stats.cy,
      radius: stats.inradius,
      area: stats.area,
    });
    strokeParts.push(path);
  }

  return { regions, strokePathD: strokeParts.join('') };
}

function buildPixelGrid(colorGrid, palette, width, height, profile) {
  const cols = profile.pixelCols;
  const cellSize = width / cols;
  const rows = Math.max(4, Math.round(height / cellSize));
  const cellH = height / rows;

  const regions = [];
  const strokeParts = [];
  const fmt = (n) => (Math.round(n * 10) / 10).toString();

  for (let r = 0; r < rows; r++) {
    const y0 = r * cellH;
    const y1 = (r + 1) * cellH;
    for (let c = 0; c < cols; c++) {
      const x0 = c * cellSize;
      const x1 = (c + 1) * cellSize;
      const poly = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
      const colorIndex = sampleDominantColorInPolygon(poly, colorGrid, width, height, palette.length);
      const path = `M${fmt(x0)},${fmt(y0)}L${fmt(x1)},${fmt(y0)}L${fmt(x1)},${fmt(y1)}L${fmt(x0)},${fmt(y1)}Z`;
      regions.push({
        id: regions.length,
        colorIndex,
        path,
        labelX: (x0 + x1) * 0.5,
        labelY: (y0 + y1) * 0.5,
        radius: Math.min(cellSize, cellH) * 0.48,
        area: cellSize * cellH,
      });
    }
  }

  // Crisp single-pass grid lines (no doubled interior lines!)
  for (let c = 1; c < cols; c++) {
    const x = fmt(c * cellSize);
    strokeParts.push(`M${x},0L${x},${fmt(height)}`);
  }
  for (let r = 1; r < rows; r++) {
    const y = fmt(r * cellH);
    strokeParts.push(`M0,${y}L${fmt(width)},${y}`);
  }

  return { regions, strokePathD: strokeParts.join('') };
}

// ============================================================================
// Main Pipeline Entry Point
// ============================================================================

const sleepFrame = () => new Promise((resolve) => setTimeout(resolve, 12));

/**
 * Generates a full vector Mystery Coloring Page from raw RGBA pixel data.
 */
export async function generateMysteryColoring(rgbaInput, width, height, options = {}, onProgress = null) {
  const profile = DIFFICULTY_PROFILES[options.difficulty] || DIFFICULTY_PROFILES.adult;
  const numColors = Math.max(2, Math.min(36, Math.round(options.numColors ?? profile.defaultColors)));
  const style = options.style || 'organic';
  const sourceType = options.sourceType || 'photo';
  const symbolMode = options.symbolMode || profile.symbolMode;
  const camouflageLevel = options.camouflageLevel ?? profile.camouflageLevel;
  const lineWeightScale = options.lineWeightScale ?? 1;

  const report = async (pct, message) => {
    if (onProgress) onProgress(pct, message);
    await sleepFrame();
  };

  await report(10, 'Préparation et lissage sélectif des contours…');

  const enhanced = enhanceImageRGBA(rgbaInput, sourceType);
  const bilateralR = sourceType === 'drawing' ? Math.max(1, profile.bilateralRadius - 1) : profile.bilateralRadius;
  const smoothed = bilateralSmooth(enhanced, width, height, bilateralR, profile.bilateralSigmaColor);

  await report(30, `Extraction de la palette (${numColors} nuances perceptuelles)…`);

  const { colorGrid: rawColorGrid, palette } = quantizeColorsLab(
    smoothed,
    width,
    height,
    numColors,
    symbolMode
  );

  let regions;
  let strokePathD;
  let regionGrid = null;

  if (style === 'organic') {
    await report(52, 'Nettoyage et fusion des micro-zones…');
    const cleanedGrid = majoritySmoothGrid(
      rawColorGrid,
      width,
      height,
      palette.length,
      profile.majorityPasses
    );
    const minArea = Math.max(18, Math.round(width * height * profile.minAreaRatio));
    let { regionGrid: rg, regionColors, regionAreas } = mergeTinyRegions(
      cleanedGrid,
      palette,
      width,
      height,
      minArea
    );

    if (camouflageLevel > 0) {
      await report(66, 'Création des courbes de camouflage mystère…');
      const camo = applyCamouflageSubdivision(
        rg,
        regionColors,
        regionAreas,
        width,
        height,
        camouflageLevel,
        minArea
      );
      rg = camo.regionGrid;
      regionColors = camo.regionColors;
      regionAreas = camo.regionAreas;
    }

    regionGrid = rg;

    await report(78, 'Calcul des centres visuels et vectorisation fluide…');
    const labelPos = computeRegionLabelPositions(rg, regionColors.length, width, height);
    const vec = vectorizePlanarRegions(rg, regionColors.length, width, height);
    strokePathD = vec.strokePathD;

    regions = [];
    for (let r = 0; r < regionColors.length; r++) {
      if (!vec.regionPaths[r]) continue;
      regions.push({
        id: r,
        colorIndex: regionColors[r],
        path: vec.regionPaths[r],
        labelX: labelPos[r].x,
        labelY: labelPos[r].y,
        radius: labelPos[r].radius,
        area: regionAreas[r],
      });
    }
  } else if (style === 'mosaic') {
    await report(65, 'Génération de la mosaïque nid d’abeilles…');
    const res = buildHexMosaic(rawColorGrid, palette, width, height, profile);
    regions = res.regions;
    strokePathD = res.strokePathD;
  } else if (style === 'stained') {
    await report(65, 'Construction du vitrail polygonal…');
    const res = buildStainedVoronoi(rawColorGrid, palette, width, height, profile);
    regions = res.regions;
    strokePathD = res.strokePathD;
  } else {
    await report(65, 'Assemblage de la grille pixel mystère…');
    const res = buildPixelGrid(rawColorGrid, palette, width, height, profile);
    regions = res.regions;
    strokePathD = res.strokePathD;
  }

  // Filter palette to only colors actually used in final regions & compact indices
  const usedCounts = new Uint32Array(palette.length);
  for (let i = 0; i < regions.length; i++) {
    usedCounts[regions[i].colorIndex]++;
  }
  const activeMap = new Int16Array(palette.length);
  activeMap.fill(-1);
  const finalPalette = [];
  for (let i = 0; i < palette.length; i++) {
    if (usedCounts[i] === 0) continue;
    const newIdx = finalPalette.length;
    activeMap[i] = newIdx;
    const symbol = symbolMode === 'numbers' ? String(newIdx + 1) : (HACHETTE_SYMBOLS[newIdx] || String(newIdx + 1));
    finalPalette.push({
      ...palette[i],
      index: newIdx,
      symbol,
      zoneCount: usedCounts[i],
    });
  }
  for (let i = 0; i < regions.length; i++) {
    regions[i].colorIndex = activeMap[regions[i].colorIndex];
  }

  await report(94, 'Mise en page et légende Hachette…');

  // Compute safe font size per region in viewBox coordinates
  const scaleRef = Math.min(width, height) / 500;
  for (let i = 0; i < regions.length; i++) {
    const reg = regions[i];
    const sym = finalPalette[reg.colorIndex].symbol;
    const charRatio = sym.length > 1 ? 0.88 : 1.28;
    const rawSize = reg.radius * charRatio * profile.fontFactor;
    const minF = profile.minFont * scaleRef;
    const maxF = profile.maxFont * scaleRef;
    reg.fontSize = Math.max(minF, Math.min(maxF, rawSize));
    // Hide label only on truly microscopic slivers (< 2.5px radius)
    reg.showLabel = reg.radius >= 2.2 * scaleRef;
  }

  await report(100, 'Coloriage mystère prêt !');

  return {
    width,
    height,
    palette: finalPalette,
    regions,
    strokePathD,
    regionGrid,
    meta: {
      difficulty: profile.id,
      difficultyLabel: profile.label,
      difficultyLevel: profile.level,
      style,
      symbolMode,
      camouflageLevel,
      strokeWidth: profile.strokeWidth * lineWeightScale * scaleRef,
      strokeColor: profile.strokeColor,
      totalZones: regions.length,
    },
  };
}

// ============================================================================
// Vector SVG Sheet Builder (Authentic Printable Hachette Layout)
// ============================================================================

export function buildPrintableSVG(result, options = {}) {
  const {
    colored = false,
    coloredRegions = null, // Map<regionId, colorIndex> for partial interactive state
    highlightColorIndex = -1,
    showSymbols = true,
    includeLegend = true,
    title = 'Coloriage Mystère',
  } = options;

  const { width, height, palette, regions, strokePathD, meta } = result;
  const pad = Math.round(Math.min(width, height) * 0.045);
  const headerH = Math.round(pad * 0.85);

  // Legend layout along the bottom (just like Hachette Photo 2!)
  const maxCols = palette.length <= 12 ? palette.length : palette.length <= 24 ? Math.ceil(palette.length / 2) : Math.ceil(palette.length / 2);
  const legendRows = includeLegend ? Math.ceil(palette.length / maxCols) : 0;
  const swatchGap = Math.max(3, Math.round(width * 0.008));
  const rawSwatchSize = includeLegend
    ? Math.floor((width - swatchGap * (maxCols - 1)) / maxCols)
    : 0;
  const swatchSize = Math.min(Math.round(width * 0.072), Math.max(18, rawSwatchSize));
  const legendBlockW = maxCols * swatchSize + (maxCols - 1) * swatchGap;
  const legendBlockH = includeLegend
    ? legendRows * swatchSize + (legendRows - 1) * swatchGap + Math.round(pad * 0.7)
    : 0;

  const totalW = width + pad * 2;
  const totalH = pad + headerH + height + legendBlockH + pad;
  const artX = pad;
  const artY = pad + headerH;

  const parts = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${totalH}" width="${totalW}" height="${totalH}" style="background:#FFFFFF;font-family:'Plus Jakarta Sans','Segoe UI',system-ui,-apple-system,sans-serif;">`
  );
  parts.push(`<rect x="0" y="0" width="${totalW}" height="${totalH}" fill="#FFFFFF"/>`);

  // Subtle editorial top caption scaled proportionally to artwork width (never overlaps)
  const titleFont = Number(Math.max(6, Math.min(pad * 0.44, width * 0.029)).toFixed(1));
  const subFont = Number(Math.max(5.5, Math.min(pad * 0.32, width * 0.020)).toFixed(1));
  const safeTitle = String(title).replace(/[<>&"']/g, (m) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[m]));
  parts.push(
    `<text x="${artX}" y="${artY - Math.round(headerH * 0.34)}" font-size="${titleFont}" font-weight="700" fill="#2A2622" letter-spacing="0.01em">${safeTitle}</text>`
  );
  parts.push(
    `<text x="${artX + width}" y="${artY - Math.round(headerH * 0.34)}" text-anchor="end" font-size="${subFont}" font-weight="600" fill="#7A7269">${meta.difficultyLabel} · ${palette.length} coul. · ${regions.length} zones</text>`
  );

  // Artwork group
  parts.push(`<g transform="translate(${artX},${artY})">`);
  parts.push(`<rect x="0" y="0" width="${width}" height="${height}" fill="#FFFFFF"/>`);

  // Region fills
  for (let i = 0; i < regions.length; i++) {
    const reg = regions[i];
    let fill = '#FFFFFF';
    let isFilled = false;
    if (colored) {
      fill = palette[reg.colorIndex].hex;
      isFilled = true;
    } else if (coloredRegions && coloredRegions.has(reg.id)) {
      const filledIdx = coloredRegions.get(reg.id);
      fill = palette[filledIdx]?.hex || '#FFFFFF';
      isFilled = true;
    } else if (highlightColorIndex === reg.colorIndex) {
      fill = 'rgba(255, 196, 61, 0.36)';
    }

    if (isFilled || highlightColorIndex === reg.colorIndex) {
      parts.push(
        `<path d="${reg.path}" fill="${fill}" fill-rule="evenodd" stroke="${isFilled ? fill : 'none'}" stroke-width="${isFilled ? 0.35 : 0}"/>`
      );
    }
  }

  // Interior mystery contours
  const contourOpacity = colored ? 0.18 : 1;
  parts.push(
    `<path d="${strokePathD}" fill="none" stroke="${meta.strokeColor}" stroke-width="${meta.strokeWidth.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="${contourOpacity}"/>`
  );

  // Crisp Hachette frame border
  parts.push(
    `<rect x="0" y="0" width="${width}" height="${height}" fill="none" stroke="#4D4842" stroke-width="${Math.max(1.2, meta.strokeWidth * 1.45).toFixed(2)}"/>`
  );

  // Symbols inside uncolored regions
  if (showSymbols && !colored) {
    parts.push(`<g text-anchor="middle" dominant-baseline="central" font-weight="600" fill="#5E5852">`);
    for (let i = 0; i < regions.length; i++) {
      const reg = regions[i];
      if (!reg.showLabel) continue;
      if (coloredRegions && coloredRegions.has(reg.id)) continue;
      const sym = palette[reg.colorIndex].symbol;
      const safeSym = sym === '&' ? '&amp;' : sym;
      const isHi = highlightColorIndex === reg.colorIndex;
      parts.push(
        `<text x="${reg.labelX.toFixed(1)}" y="${reg.labelY.toFixed(1)}" font-size="${reg.fontSize.toFixed(1)}"${isHi ? ' fill="#1A1614" font-weight="800"' : ''}>${safeSym}</text>`
      );
    }
    parts.push(`</g>`);
  }

  parts.push(`</g>`);

  // Authentic Hachette Bottom Legend Swatch Strip
  if (includeLegend) {
    const startX = artX + Math.round((width - legendBlockW) / 2);
    const startY = artY + height + Math.round(pad * 0.55);
    const symFont = Math.max(9, Math.round(swatchSize * 0.52));
    const rCorner = Math.max(2, Math.round(swatchSize * 0.14));

    parts.push(`<g>`);
    for (let i = 0; i < palette.length; i++) {
      const item = palette[i];
      const row = Math.floor(i / maxCols);
      const col = i % maxCols;
      const x = startX + col * (swatchSize + swatchGap);
      const y = startY + row * (swatchSize + swatchGap);
      const safeSym = item.symbol === '&' ? '&amp;' : item.symbol;
      parts.push(
        `<rect x="${x}" y="${y}" width="${swatchSize}" height="${swatchSize}" rx="${rCorner}" fill="${item.hex}" stroke="#3B3632" stroke-opacity="0.28" stroke-width="0.9"/>`
      );
      parts.push(
        `<text x="${x + swatchSize / 2}" y="${y + swatchSize / 2 + 0.5}" text-anchor="middle" dominant-baseline="central" font-size="${symFont}" font-weight="700" fill="${item.contrastText}">${safeSym}</text>`
      );
    }
    parts.push(`</g>`);
  }

  parts.push(`</svg>`);
  return parts.join('');
}

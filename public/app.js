import {
  DIFFICULTY_PROFILES,
  STYLE_MODES,
  extractDynamicSeedHue,
  generateMysteryColoring,
  buildPrintableSVG,
} from './engine.js';
import { SAMPLE_ARTWORKS, loadSampleImage } from './samples.js';

// ============================================================================
// Application State
// ============================================================================

const state = {
  sourceImage: null,
  sourceTitle: 'Toucan Tropical',
  sourcePreviewUrl: null,
  sourceType: 'drawing', // 'photo' | 'drawing'
  activeSampleId: 'toucan',

  difficulty: 'adult',
  numColors: 20,
  style: 'organic', // 'organic' | 'mosaic' | 'stained' | 'pixel'
  aspect: 'auto', // 'auto' | 'portrait' | 'square' | 'landscape'
  camouflageLevel: 2,
  symbolMode: 'hachette', // 'hachette' | 'numbers'
  lineWeightScale: 1,

  seedMode: 'auto', // 'auto' | numeric hue string
  extractedHue: 18,
  theme: 'light',

  viewMode: 'mystery', // 'mystery' | 'color' | 'compare'
  compareRight: 'solution', // 'solution' | 'original'
  comparePct: 52,
  zoom: 100,

  result: null,
  selectedColorIndex: 0,
  coloredRegions: new Map(), // regionId -> colorIndex
  undoStack: [],
  hintActive: false,
  strictMode: true,
  eraserMode: false,

  isGenerating: false,
  cameraStream: null,
  facingMode: 'environment',
  originalCroppedDataUrl: null,
};

// ============================================================================
// DOM References
// ============================================================================

const $ = (id) => document.getElementById(id);
const appRoot = $('m3App');

const dom = {
  // Header
  themeToggle: $('themeToggle'),
  seedDots: Array.from(document.querySelectorAll('.seed-dot')),

  // Source
  dropzone: $('dropzone'),
  dropThumb: $('dropThumb'),
  dropTitle: $('dropTitle'),
  dropSub: $('dropSub'),
  fileInput: $('fileInput'),
  mobileCamInput: $('mobileCamInput'),
  uploadBtn: $('uploadBtn'),
  cameraBtn: $('cameraBtn'),
  samplesGrid: $('samplesGrid'),
  sourceTypeGroup: $('sourceTypeGroup'),

  // Difficulty & Colors
  difficultyList: $('difficultyList'),
  difficultyDesc: $('difficultyDesc'),
  colorSlider: $('colorSlider'),
  colorCountBadge: $('colorCountBadge'),
  colorScallop: $('colorScallop'),
  colorQuickChips: $('colorQuickChips'),

  // Style & Advanced
  styleGroup: $('styleGroup'),
  aspectGroup: $('aspectGroup'),
  advancedToggle: $('advancedToggle'),
  advancedBody: $('advancedBody'),
  camoSlider: $('camoSlider'),
  camoLabel: $('camoLabel'),
  camoField: $('camoField'),
  symbolGroup: $('symbolGroup'),
  lineWeightGroup: $('lineWeightGroup'),
  pageTitleInput: $('pageTitleInput'),
  generateBtn: $('generateBtn'),

  // Stage
  modeTabs: Array.from(document.querySelectorAll('.mode-tab')),
  zoomOutBtn: $('zoomOutBtn'),
  zoomInBtn: $('zoomInBtn'),
  zoomFitBtn: $('zoomFitBtn'),
  zoomReadout: $('zoomReadout'),
  paperSheet: $('paperSheet'),
  loadingOverlay: $('loadingOverlay'),
  loadingPct: $('loadingPct'),
  loadingMsg: $('loadingMsg'),
  compareControls: $('compareControls'),
  compareTargetGroup: $('compareTargetGroup'),

  // Interactive Palette Dock
  paletteDock: $('paletteDock'),
  paletteSwatches: $('paletteSwatches'),
  progressPill: $('progressPill'),
  hintBtn: $('hintBtn'),
  eraserBtn: $('eraserBtn'),
  strictBtn: $('strictBtn'),
  undoBtn: $('undoBtn'),
  resetColorsBtn: $('resetColorsBtn'),
  revealAllBtn: $('revealAllBtn'),
  activeColorCaption: $('activeColorCaption'),
  coloringToolsRow: $('coloringToolsRow'),

  // Export
  printBtn: $('printBtn'),
  downloadPngBtn: $('downloadPngBtn'),
  downloadSvgBtn: $('downloadSvgBtn'),
  downloadSolBtn: $('downloadSolBtn'),

  // Camera Modal
  cameraModal: $('cameraModal'),
  cameraVideo: $('cameraVideo'),
  cameraError: $('cameraError'),
  cameraSwitchBtn: $('cameraSwitchBtn'),
  cameraSnapBtn: $('cameraSnapBtn'),
  cameraCloseBtn: $('cameraCloseBtn'),
  cameraFallbackBtn: $('cameraFallbackBtn'),

  snackbar: $('snackbar'),
};

// ============================================================================
// Toast & Theme Management
// ============================================================================

let snackTimer = null;
function showToast(msg) {
  dom.snackbar.textContent = msg;
  dom.snackbar.classList.add('show');
  clearTimeout(snackTimer);
  snackTimer = setTimeout(() => dom.snackbar.classList.remove('show'), 2800);
}

function applyThemeAndSeed() {
  const hue = state.seedMode === 'auto' ? state.extractedHue : Number(state.seedMode);
  appRoot.style.setProperty('--seed-h', String(hue));
  appRoot.setAttribute('data-theme', state.theme);

  const themeMeta = $('themeColorMeta');
  if (themeMeta) {
    themeMeta.setAttribute(
      'content',
      state.theme === 'dark' ? `hsl(${hue}, 14%, 9%)` : `hsl(${hue}, 32%, 98%)`
    );
  }

  dom.seedDots.forEach((dot) => {
    dot.classList.toggle('active', dot.dataset.seed === String(state.seedMode));
  });

  // Update sun/moon icon
  dom.themeToggle.setAttribute('aria-label', state.theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre');
  dom.themeToggle.innerHTML = state.theme === 'dark'
    ? '<svg viewBox="0 0 24 24"><path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zm0-5a1 1 0 0 1 1 1v2a1 1 0 0 1-2 0V3a1 1 0 0 1 1-1zm0 16a1 1 0 0 1 1 1v2a1 1 0 0 1-2 0v-2a1 1 0 0 1 1-1zm9-7a1 1 0 0 1 0 2h-2a1 1 0 0 1 0-2h2zM5 11a1 1 0 0 1 0 2H3a1 1 0 0 1 0-2h2zm13.36-5.36a1 1 0 0 1 0 1.41l-1.41 1.41a1 1 0 0 1-1.41-1.41l1.41-1.41a1 1 0 0 1 1.41 0zM7.05 16.95a1 1 0 0 1 0 1.41l-1.41 1.41a1 1 0 1 1-1.41-1.41l1.41-1.41a1 1 0 0 1 1.41 0zm11.31 1.41a1 1 0 0 1-1.41 0l-1.41-1.41a1 1 0 0 1 1.41-1.41l1.41 1.41a1 1 0 0 1 0 1.41zM7.05 7.05a1 1 0 0 1-1.41 0L4.22 5.64a1 1 0 1 1 1.41-1.41l1.41 1.41a1 1 0 0 1 0 1.41z"/></svg>'
    : '<svg viewBox="0 0 24 24"><path d="M12.3 4.9c.4-.2.6-.7.5-1.1s-.6-.8-1.1-.8c-4.9.1-8.7 4.1-8.7 9 0 5 4 9 9 9 3.8 0 7.1-2.4 8.4-5.9.2-.4 0-.9-.4-1.2-.4-.3-.9-.2-1.2.1-1 .9-2.3 1.4-3.7 1.4-3.1 0-5.7-2.5-5.7-5.7 0-1.9 1.1-3.8 2.9-4.8z"/></svg>';
}

function updateSliderFill() {
  const min = Number(dom.colorSlider.min);
  const max = Number(dom.colorSlider.max);
  const pct = ((state.numColors - min) / (max - min)) * 100;
  dom.colorSlider.style.background = `linear-gradient(to right, var(--md-primary) 0%, var(--md-primary) ${pct}%, var(--md-surface-container-highest) ${pct}%, var(--md-surface-container-highest) 100%)`;
}

// ============================================================================
// Build Controls UI
// ============================================================================

function renderDifficultyCards() {
  const profiles = Object.values(DIFFICULTY_PROFILES);
  dom.difficultyList.innerHTML = profiles
    .map(
      (p) => `
      <button type="button" class="diff-card ${state.difficulty === p.id ? 'active' : ''}" data-diff="${p.id}">
        <div class="diff-top">
          <span class="diff-name">${p.label}</span>
          <span class="diff-age">${p.age}</span>
        </div>
        <span class="diff-meta">${p.level} · ~${p.defaultColors} coul.</span>
      </button>
    `
    )
    .join('');

  dom.difficultyDesc.textContent = DIFFICULTY_PROFILES[state.difficulty].description;
}

function renderStyleButtons() {
  dom.styleGroup.innerHTML = STYLE_MODES.map(
    (m) => `
    <button type="button" class="connected-btn ${state.style === m.id ? 'active' : ''}" data-style="${m.id}">
      <span>${m.label}</span>
      <small>${m.subtitle}</small>
    </button>
  `
  ).join('');
  dom.camoField.style.display = state.style === 'organic' ? 'block' : 'none';
}

function renderSamplesGrid() {
  dom.samplesGrid.innerHTML = SAMPLE_ARTWORKS.map((s) => {
    const dataUri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.svg);
    return `
      <button type="button" class="sample-tile ${state.activeSampleId === s.id ? 'active' : ''}" data-sample="${s.id}" title="${s.title} (${s.tag})">
        <img src="${dataUri}" alt="${s.title}" loading="lazy"/>
        <span>${s.title.split(' ')[0]}</span>
      </button>
    `;
  }).join('');
}

function syncColorControls(animatePop = false) {
  dom.colorSlider.value = String(state.numColors);
  dom.colorCountBadge.textContent = String(state.numColors);
  updateSliderFill();

  if (animatePop) {
    dom.colorScallop.classList.remove('pop');
    void dom.colorScallop.offsetWidth;
    dom.colorScallop.classList.add('pop');
    setTimeout(() => dom.colorScallop.classList.remove('pop'), 260);
  }

  dom.colorQuickChips.querySelectorAll('.m3-chip').forEach((chip) => {
    chip.classList.toggle('active', Number(chip.dataset.colors) === state.numColors);
  });
}

function syncAdvancedControls() {
  const camoNames = ['Aucun', 'Léger', 'Classique Hachette', 'Intense'];
  dom.camoSlider.value = String(state.camouflageLevel);
  dom.camoLabel.textContent = camoNames[state.camouflageLevel] || 'Classique';

  dom.symbolGroup.querySelectorAll('.connected-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.sym === state.symbolMode);
  });
  dom.sourceTypeGroup.querySelectorAll('.connected-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.src === state.sourceType);
  });
  dom.aspectGroup.querySelectorAll('.connected-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.aspect === state.aspect);
  });
  dom.lineWeightGroup.querySelectorAll('.connected-btn').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.weight) === state.lineWeightScale);
  });
}

// ============================================================================
// Image Preparation, Cropping & Generation
// ============================================================================

function getCroppedCanvasData(img, maxDim, aspect) {
  const sw = img.naturalWidth || img.width;
  const sh = img.naturalHeight || img.height;

  let sx = 0;
  let sy = 0;
  let cropW = sw;
  let cropH = sh;

  let targetRatio = sw / sh;
  if (aspect === 'portrait') targetRatio = 3 / 4;
  else if (aspect === 'square') targetRatio = 1;
  else if (aspect === 'landscape') targetRatio = 4 / 3;

  if (aspect !== 'auto') {
    const srcRatio = sw / sh;
    if (srcRatio > targetRatio) {
      cropW = sh * targetRatio;
      sx = (sw - cropW) / 2;
    } else {
      cropH = sw / targetRatio;
      sy = (sh - cropH) / 2;
    }
  }

  const scale = maxDim / Math.max(cropW, cropH);
  const outW = Math.max(64, Math.round(cropW * scale));
  const outH = Math.max(64, Math.round(cropH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, outW, outH);
  ctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, outW, outH);

  const imageData = ctx.getImageData(0, 0, outW, outH);
  const croppedUrl = canvas.toDataURL('image/jpeg', 0.92);
  return { rgba: imageData.data, width: outW, height: outH, croppedUrl };
}

function setSourceImage(img, title, previewUrl, isPhoto = true, sampleId = null) {
  state.sourceImage = img;
  state.sourceTitle = title;
  state.sourcePreviewUrl = previewUrl;
  state.activeSampleId = sampleId;
  state.sourceType = isPhoto ? 'photo' : 'drawing';

  dom.dropThumb.innerHTML = `<img src="${previewUrl}" alt="${title}"/>`;
  dom.dropTitle.textContent = title;
  dom.dropSub.textContent = `${img.naturalWidth || img.width} × ${img.naturalHeight || img.height} px · Cliquez pour changer`;
  dom.pageTitleInput.value = title;

  // Extract dynamic Material 3 Expressive seed hue from the image!
  const probe = getCroppedCanvasData(img, 140, 'auto');
  state.extractedHue = extractDynamicSeedHue(probe.rgba, probe.width, probe.height);
  applyThemeAndSeed();
  renderSamplesGrid();
  syncAdvancedControls();
}

async function runGeneration() {
  if (!state.sourceImage || state.isGenerating) return;
  state.isGenerating = true;
  dom.generateBtn.disabled = true;
  dom.loadingOverlay.classList.add('visible');
  dom.loadingPct.textContent = '0%';
  dom.loadingMsg.textContent = 'Initialisation du moteur…';

  try {
    const profile = DIFFICULTY_PROFILES[state.difficulty];
    const { rgba, width, height, croppedUrl } = getCroppedCanvasData(
      state.sourceImage,
      profile.maxDim,
      state.aspect
    );
    state.originalCroppedDataUrl = croppedUrl;

    const result = await generateMysteryColoring(
      rgba,
      width,
      height,
      {
        difficulty: state.difficulty,
        numColors: state.numColors,
        style: state.style,
        sourceType: state.sourceType,
        symbolMode: state.symbolMode,
        camouflageLevel: state.camouflageLevel,
        lineWeightScale: state.lineWeightScale,
      },
      (pct, msg) => {
        dom.loadingPct.textContent = `${pct}%`;
        dom.loadingMsg.textContent = msg;
      }
    );

    state.result = result;
    state.coloredRegions = new Map();
    state.undoStack = [];
    state.selectedColorIndex = 0;
    state.hintActive = false;
    state.eraserMode = false;

    renderStage();
    renderPaletteDock();
    showToast(`Coloriage prêt : ${result.palette.length} couleurs · ${result.regions.length} zones`);
  } catch (err) {
    console.error(err);
    showToast('Erreur lors de la génération. Essayez une autre image.');
  } finally {
    state.isGenerating = false;
    dom.generateBtn.disabled = false;
    dom.loadingOverlay.classList.remove('visible');
  }
}

// ============================================================================
// Stage Rendering (Mystery / Interactive Color / Compare Curtain)
// ============================================================================

function applyZoom() {
  const baseWidth = Math.min(760, Math.max(320, dom.paperSheet.parentElement?.clientWidth - 20 || 640));
  dom.paperSheet.style.width = `${Math.round((baseWidth * state.zoom) / 100)}px`;
  dom.zoomReadout.textContent = `${state.zoom}%`;
}

function buildInteractiveSVGElement(result) {
  const title = dom.pageTitleInput.value.trim() || state.sourceTitle || 'Coloriage Mystère';
  const rawSvg = buildPrintableSVG(result, {
    colored: false,
    coloredRegions: state.coloredRegions,
    highlightColorIndex: state.hintActive ? state.selectedColorIndex : -1,
    showSymbols: true,
    includeLegend: true,
    title,
  });

  // For interactive coloring mode, inject clickable region paths directly inside the artwork group
  if (state.viewMode !== 'color') return rawSvg;

  const { width, height, palette, regions, strokePathD, meta } = result;
  const pad = Math.round(Math.min(width, height) * 0.045);
  const headerH = Math.round(pad * 0.85);
  const maxCols = palette.length <= 12 ? palette.length : Math.ceil(palette.length / 2);
  const legendRows = Math.ceil(palette.length / maxCols);
  const swatchGap = Math.max(3, Math.round(width * 0.008));
  const swatchSize = Math.min(Math.round(width * 0.072), Math.max(18, Math.floor((width - swatchGap * (maxCols - 1)) / maxCols)));
  const legendBlockW = maxCols * swatchSize + (maxCols - 1) * swatchGap;
  const legendBlockH = legendRows * swatchSize + (legendRows - 1) * swatchGap + Math.round(pad * 0.7);
  const totalW = width + pad * 2;
  const totalH = pad + headerH + height + legendBlockH + pad;
  const artX = pad;
  const artY = pad + headerH;

  const titleFont = Number(Math.max(6, Math.min(pad * 0.44, width * 0.029)).toFixed(1));
  const subFont = Number(Math.max(5.5, Math.min(pad * 0.32, width * 0.020)).toFixed(1));
  const safeTitle = String(title).replace(/[<>&"']/g, (m) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[m]));

  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${totalH}" style="background:#FFFFFF;font-family:'Plus Jakarta Sans',system-ui,sans-serif;">`);
  parts.push(`<rect x="0" y="0" width="${totalW}" height="${totalH}" fill="#FFFFFF"/>`);
  parts.push(`<text x="${artX}" y="${artY - Math.round(headerH * 0.34)}" font-size="${titleFont}" font-weight="700" fill="#2A2622">${safeTitle}</text>`);
  parts.push(`<text id="svgColorProgress" x="${artX + width}" y="${artY - Math.round(headerH * 0.34)}" text-anchor="end" font-size="${subFont}" font-weight="600" fill="#7A7269">Mode Coloriage · ${state.coloredRegions.size}/${regions.length}</text>`);
  parts.push(`<g transform="translate(${artX},${artY})">`);
  parts.push(`<rect x="0" y="0" width="${width}" height="${height}" fill="#FFFFFF"/>`);

  for (let i = 0; i < regions.length; i++) {
    const reg = regions[i];
    const isFilled = state.coloredRegions.has(reg.id);
    const fill = isFilled ? palette[state.coloredRegions.get(reg.id)].hex : '#FFFFFF';
    const isHint = !isFilled && state.hintActive && reg.colorIndex === state.selectedColorIndex;
    parts.push(
      `<path class="zone-path${isHint ? ' zone-hint-pulse' : ''}" data-rid="${reg.id}" data-cidx="${reg.colorIndex}" d="${reg.path}" fill="${fill}" fill-rule="evenodd" stroke="${isFilled ? fill : 'none'}" stroke-width="${isFilled ? 0.35 : 0}"/>`
    );
  }

  parts.push(`<path d="${strokePathD}" fill="none" stroke="${meta.strokeColor}" stroke-width="${meta.strokeWidth.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.72" style="pointer-events:none;"/>`);
  parts.push(`<rect x="0" y="0" width="${width}" height="${height}" fill="none" stroke="#4D4842" stroke-width="${Math.max(1.2, meta.strokeWidth * 1.45).toFixed(2)}" style="pointer-events:none;"/>`);

  parts.push(`<g text-anchor="middle" dominant-baseline="central" font-weight="600" fill="#5E5852" style="pointer-events:none;">`);
  for (let i = 0; i < regions.length; i++) {
    const reg = regions[i];
    if (!reg.showLabel || state.coloredRegions.has(reg.id)) continue;
    const sym = palette[reg.colorIndex].symbol;
    const safeSym = sym === '&' ? '&amp;' : sym;
    const isHi = state.hintActive && reg.colorIndex === state.selectedColorIndex;
    parts.push(`<text data-label-rid="${reg.id}" x="${reg.labelX.toFixed(1)}" y="${reg.labelY.toFixed(1)}" font-size="${reg.fontSize.toFixed(1)}"${isHi ? ' fill="#1A1614" font-weight="800"' : ''}>${safeSym}</text>`);
  }
  parts.push(`</g></g>`);

  // Clickable legend strip at bottom too!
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
    const isSel = i === state.selectedColorIndex;
    parts.push(`<rect data-legend-idx="${i}" x="${x}" y="${y}" width="${swatchSize}" height="${swatchSize}" rx="${rCorner}" fill="${item.hex}" stroke="${isSel ? '#111111' : '#3B3632'}" stroke-opacity="${isSel ? '1' : '0.28'}" stroke-width="${isSel ? '2.2' : '0.9'}" style="cursor:pointer;"/>`);
    parts.push(`<text x="${x + swatchSize / 2}" y="${y + swatchSize / 2 + 0.5}" text-anchor="middle" dominant-baseline="central" font-size="${symFont}" font-weight="700" fill="${item.contrastText}" style="pointer-events:none;">${safeSym}</text>`);
  }
  parts.push(`</g></svg>`);
  return parts.join('');
}

function renderStage() {
  if (!state.result) return;
  const title = dom.pageTitleInput.value.trim() || state.sourceTitle || 'Coloriage Mystère';

  dom.modeTabs.forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.mode === state.viewMode);
  });

  dom.compareControls.style.display = state.viewMode === 'compare' ? 'flex' : 'none';
  dom.coloringToolsRow.hidden = state.viewMode !== 'color';
  dom.paperSheet.classList.toggle('coloring-active', state.viewMode === 'color');

  if (state.viewMode === 'compare') {
    const mysterySvg = buildPrintableSVG(state.result, {
      colored: false,
      showSymbols: true,
      includeLegend: true,
      title,
    });
    const solutionSvg = buildPrintableSVG(state.result, {
      colored: true,
      showSymbols: false,
      includeLegend: true,
      title,
    });

    const rightLayer =
      state.compareRight === 'original' && state.originalCroppedDataUrl
        ? buildOriginalOverlaySVG(state.result, state.originalCroppedDataUrl, title)
        : solutionSvg;

    dom.paperSheet.innerHTML = `
      <div class="compare-wrapper">
        <div class="compare-layer-base">${rightLayer}</div>
        <div class="compare-layer-top" id="compareTop" style="clip-path: inset(0 ${100 - state.comparePct}% 0 0);">${mysterySvg}</div>
        <div class="compare-divider" id="compareDivider" style="left:${state.comparePct}%;">
          <div class="compare-handle">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8.59 16.59L4 12l4.59-4.59L7.17 6l-6 6 6 6 1.42-1.41zm6.82 0L20 12l-4.59-4.59L16.83 6l6 6-6 6-1.42-1.41z"/></svg>
          </div>
        </div>
        <input type="range" min="0" max="100" value="${state.comparePct}" id="compareSlider" class="compare-range-overlay" aria-label="Comparer la page mystère et la solution"/>
      </div>
    `;

    const slider = $('compareSlider');
    slider.addEventListener('input', () => {
      state.comparePct = Number(slider.value);
      $('compareTop').style.clipPath = `inset(0 ${100 - state.comparePct}% 0 0)`;
      $('compareDivider').style.left = `${state.comparePct}%`;
    });
  } else {
    dom.paperSheet.innerHTML = buildInteractiveSVGElement(state.result);
    if (state.viewMode === 'color') {
      bindInteractiveColoringEvents();
    }
  }

  applyZoom();
}

function buildOriginalOverlaySVG(result, imgDataUrl, title) {
  const { width, height, palette } = result;
  const pad = Math.round(Math.min(width, height) * 0.045);
  const headerH = Math.round(pad * 0.85);
  const maxCols = palette.length <= 12 ? palette.length : Math.ceil(palette.length / 2);
  const legendRows = Math.ceil(palette.length / maxCols);
  const swatchGap = Math.max(3, Math.round(width * 0.008));
  const swatchSize = Math.min(Math.round(width * 0.072), Math.max(18, Math.floor((width - swatchGap * (maxCols - 1)) / maxCols)));
  const legendBlockH = legendRows * swatchSize + (legendRows - 1) * swatchGap + Math.round(pad * 0.7);
  const totalW = width + pad * 2;
  const totalH = pad + headerH + height + legendBlockH + pad;
  const artX = pad;
  const artY = pad + headerH;
  const titleFont = Number(Math.max(6, Math.min(pad * 0.44, width * 0.029)).toFixed(1));
  const safeTitle = String(title).replace(/[<>&"']/g, (m) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[m]));

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${totalH}" style="background:#FFFFFF;font-family:'Plus Jakarta Sans',system-ui,sans-serif;">
    <rect x="0" y="0" width="${totalW}" height="${totalH}" fill="#FFFFFF"/>
    <text x="${artX}" y="${artY - Math.round(headerH * 0.34)}" font-size="${titleFont}" font-weight="700" fill="#2A2622">${safeTitle} — Image originale</text>
    <image href="${imgDataUrl}" x="${artX}" y="${artY}" width="${width}" height="${height}" preserveAspectRatio="none"/>
    <rect x="${artX}" y="${artY}" width="${width}" height="${height}" fill="none" stroke="#4D4842" stroke-width="1.5"/>
  </svg>`;
}

// ============================================================================
// Interactive Coloring Mechanics
// ============================================================================

let isPaintingDrag = false;

function paintRegionElement(pathEl) {
  if (!state.result || !pathEl || !pathEl.dataset.rid) return;
  const rid = Number(pathEl.dataset.rid);
  const expectedIdx = Number(pathEl.dataset.cidx);

  if (state.eraserMode) {
    if (!state.coloredRegions.has(rid)) return;
    const prev = state.coloredRegions.get(rid);
    state.undoStack.push({ rid, prev });
    state.coloredRegions.delete(rid);
    pathEl.setAttribute('fill', '#FFFFFF');
    pathEl.setAttribute('stroke', 'none');
    renderStage();
    renderPaletteDock();
    return;
  }

  if (state.strictMode && expectedIdx !== state.selectedColorIndex) {
    if (!isPaintingDrag) {
      const want = state.result.palette[expectedIdx];
      showToast(`Cette zone correspond au code « ${want.symbol} » (${want.name})`);
    }
    return;
  }

  const prev = state.coloredRegions.has(rid) ? state.coloredRegions.get(rid) : null;
  if (prev === state.selectedColorIndex) return;

  state.undoStack.push({ rid, prev });
  state.coloredRegions.set(rid, state.selectedColorIndex);

  const col = state.result.palette[state.selectedColorIndex];
  pathEl.setAttribute('fill', col.hex);
  pathEl.setAttribute('stroke', col.hex);
  pathEl.setAttribute('stroke-width', '0.35');
  pathEl.classList.remove('zone-hint-pulse');

  const lbl = dom.paperSheet.querySelector(`text[data-label-rid="${rid}"]`);
  if (lbl) lbl.remove();

  const svgProg = dom.paperSheet.querySelector('#svgColorProgress');
  if (svgProg) {
    svgProg.textContent = `Mode Coloriage · ${state.coloredRegions.size}/${state.result.regions.length}`;
  }

  renderPaletteDock();

  if (state.coloredRegions.size === state.result.regions.length) {
    showToast('Bravo ! Vous avez révélé tout le coloriage mystère !');
  }
}

function bindInteractiveColoringEvents() {
  const svg = dom.paperSheet.querySelector('svg');
  if (!svg) return;

  svg.addEventListener('pointerdown', (e) => {
    const legendIdx = e.target.dataset?.legendIdx;
    if (legendIdx !== undefined) {
      state.selectedColorIndex = Number(legendIdx);
      state.eraserMode = false;
      renderStage();
      renderPaletteDock();
      return;
    }
    if (e.target.classList?.contains('zone-path')) {
      isPaintingDrag = true;
      paintRegionElement(e.target);
    }
  });

  svg.addEventListener('pointermove', (e) => {
    if (!isPaintingDrag) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (el && el.classList?.contains('zone-path')) {
      paintRegionElement(el);
    }
  });
}

function renderPaletteDock() {
  if (!state.result) return;
  const { palette, regions } = state.result;

  // Compute remaining uncolored zones per color
  const remaining = new Uint32Array(palette.length);
  for (let i = 0; i < regions.length; i++) {
    const r = regions[i];
    if (!state.coloredRegions.has(r.id)) {
      remaining[r.colorIndex]++;
    }
  }

  const pct = regions.length > 0 ? Math.round((state.coloredRegions.size / regions.length) * 100) : 0;
  dom.progressPill.textContent =
    state.viewMode === 'color'
      ? `${pct}% colorié (${state.coloredRegions.size}/${regions.length})`
      : `${palette.length} couleurs · ${regions.length} zones`;

  dom.paletteSwatches.innerHTML = palette
    .map((c, idx) => {
      const isDone = state.viewMode === 'color' && remaining[idx] === 0;
      const isSel = idx === state.selectedColorIndex && !state.eraserMode;
      return `
        <button
          type="button"
          class="swatch-btn ${isSel ? 'active' : ''} ${isDone ? 'done' : ''}"
          data-cidx="${idx}"
          style="background:${c.hex};color:${c.contrastText};"
          title="Code ${c.symbol} — ${c.name} (${c.zoneCount} zones)"
        >
          <span>${c.symbol}</span>
          <span class="swatch-subcount">${state.viewMode === 'color' ? remaining[idx] : c.zoneCount}</span>
        </button>
      `;
    })
    .join('');

  const active = palette[state.selectedColorIndex];
  if (active) {
    dom.activeColorCaption.innerHTML = `
      <span>
        <strong style="display:inline-block;width:12px;height:12px;border-radius:4px;background:${active.hex};vertical-align:-2px;margin-right:6px;border:1px solid rgba(0,0,0,0.2);"></strong>
        Code <strong>${active.symbol}</strong> · ${active.name} (${active.hex}) — ${active.zoneCount} zone${active.zoneCount > 1 ? 's' : ''}
      </span>
      <span>${state.viewMode === 'color' ? (state.eraserMode ? 'Mode gomme actif — touchez une zone coloriée pour l’effacer' : 'Touchez ou glissez sur les zones correspondantes') : 'Cliquez sur une teinte pour repérer ses zones (re-cliquez pour masquer)'}</span>
    `;
  }

  dom.hintBtn.classList.toggle('m3-btn-filled', state.hintActive);
  dom.hintBtn.classList.toggle('m3-btn-tonal', !state.hintActive);
  dom.eraserBtn.classList.toggle('m3-btn-filled', state.eraserMode);
  dom.eraserBtn.classList.toggle('m3-btn-outlined', !state.eraserMode);
  dom.strictBtn.textContent = state.strictMode ? 'Mode guidé : Activé' : 'Mode libre';
  dom.undoBtn.disabled = state.undoStack.length === 0;
}

// ============================================================================
// High-Resolution Exports (SVG, 300 DPI PNG, Print PDF)
// ============================================================================

function getCleanFilename(suffix, ext) {
  const base = (dom.pageTitleInput.value.trim() || state.sourceTitle || 'coloriage-mystere')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${base || 'coloriage-mystere'}-${state.difficulty}-${suffix}.${ext}`;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportSVG(colored = false) {
  if (!state.result) return;
  const title = dom.pageTitleInput.value.trim() || state.sourceTitle || 'Coloriage Mystère';
  const svgStr = buildPrintableSVG(state.result, {
    colored,
    showSymbols: !colored,
    includeLegend: true,
    title,
  });
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  downloadBlob(blob, getCleanFilename(colored ? 'solution' : 'mystere', 'svg'));
  showToast('Fichier SVG vectoriel téléchargé');
}

function exportPNG(colored = false) {
  if (!state.result) return;
  const title = dom.pageTitleInput.value.trim() || state.sourceTitle || 'Coloriage Mystère';
  const svgStr = buildPrintableSVG(state.result, {
    colored,
    showSymbols: !colored,
    includeLegend: true,
    title,
  });
  const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  const img = new Image();
  img.onload = () => {
    const targetLong = 2480; // Crisp A4 300 DPI long side
    const scale = targetLong / Math.max(img.width, img.height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    canvas.toBlob((pngBlob) => {
      if (pngBlob) {
        downloadBlob(pngBlob, getCleanFilename(colored ? 'solution-hd' : 'mystere-hd', 'png'));
        showToast(colored ? 'Solution PNG HD téléchargée' : 'Coloriage PNG HD (300 DPI) téléchargé');
      }
    }, 'image/png');
  };
  img.src = url;
}

// ============================================================================
// Camera Capture Studio (WebRTC getUserMedia + Native Fallback)
// ============================================================================

async function startCamera() {
  stopCamera();
  dom.cameraError.style.display = 'none';
  dom.cameraVideo.style.display = 'block';
  dom.cameraSnapBtn.disabled = true;

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    dom.cameraVideo.style.display = 'none';
    dom.cameraError.style.display = 'block';
    dom.cameraError.textContent =
      'La caméra en direct n’est pas disponible dans ce navigateur. Utilisez le bouton « Appareil photo natif » ci-dessous.';
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: state.facingMode }, width: { ideal: 1280 }, height: { ideal: 960 } },
      audio: false,
    });
    state.cameraStream = stream;
    dom.cameraVideo.srcObject = stream;
    await dom.cameraVideo.play();
    dom.cameraSnapBtn.disabled = false;
  } catch (err) {
    dom.cameraVideo.style.display = 'none';
    dom.cameraError.style.display = 'block';
    dom.cameraError.textContent =
      'Accès à la caméra refusé ou indisponible. Vous pouvez utiliser l’appareil photo natif ou importer une photo.';
  }
}

function stopCamera() {
  if (state.cameraStream) {
    state.cameraStream.getTracks().forEach((t) => t.stop());
    state.cameraStream = null;
  }
  dom.cameraVideo.srcObject = null;
}

function captureCameraFrame() {
  const video = dom.cameraVideo;
  if (!video.videoWidth || !video.videoHeight) return;
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  const img = new Image();
  img.onload = () => {
    stopCamera();
    dom.cameraModal.classList.remove('open');
    const now = new Date();
    const stamp = `Photo ${String(now.getHours()).padStart(2, '0')}h${String(now.getMinutes()).padStart(2, '0')}`;
    setSourceImage(img, stamp, dataUrl, true, null);
    showToast('Photo capturée ! Ajustez vos réglages puis générez.');
  };
  img.src = dataUrl;
}

function handleFileUpload(file) {
  if (!file || !file.type.startsWith('image/')) {
    showToast('Veuillez sélectionner un fichier image (JPG, PNG, WEBP, SVG).');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const dataUrl = reader.result;
    const img = new Image();
    img.onload = () => {
      const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Mon image';
      const isDrawing = file.type === 'image/svg+xml' || file.type === 'image/png';
      setSourceImage(img, cleanName, dataUrl, !isDrawing, null);
      showToast('Image chargée ! Choisissez vos couleurs et la difficulté.');
    };
    img.src = dataUrl;
  };
  reader.readAsDataURL(file);
}

// ============================================================================
// Event Listeners & Bootstrap
// ============================================================================

function bindEvents() {
  // Theme & dynamic seed dots
  dom.themeToggle.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyThemeAndSeed();
  });

  dom.seedDots.forEach((dot) => {
    dot.addEventListener('click', () => {
      state.seedMode = dot.dataset.seed;
      applyThemeAndSeed();
    });
  });

  // Upload & Drag/Drop & Paste
  dom.uploadBtn.addEventListener('click', () => dom.fileInput.click());
  dom.dropzone.addEventListener('click', () => dom.fileInput.click());
  dom.fileInput.addEventListener('change', (e) => {
    if (e.target.files?.[0]) handleFileUpload(e.target.files[0]);
    e.target.value = '';
  });
  dom.mobileCamInput.addEventListener('change', (e) => {
    if (e.target.files?.[0]) {
      stopCamera();
      dom.cameraModal.classList.remove('open');
      handleFileUpload(e.target.files[0]);
    }
    e.target.value = '';
  });

  dom.dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dom.dropzone.classList.add('drag-over');
  });
  dom.dropzone.addEventListener('dragleave', () => dom.dropzone.classList.remove('drag-over'));
  dom.dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dom.dropzone.classList.remove('drag-over');
    if (e.dataTransfer.files?.[0]) handleFileUpload(e.dataTransfer.files[0]);
  });

  window.addEventListener('paste', (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        handleFileUpload(item.getAsFile());
        break;
      }
    }
  });

  // Camera modal
  dom.cameraBtn.addEventListener('click', () => {
    dom.cameraModal.classList.add('open');
    startCamera();
  });
  dom.cameraCloseBtn.addEventListener('click', () => {
    stopCamera();
    dom.cameraModal.classList.remove('open');
  });
  dom.cameraModal.addEventListener('click', (e) => {
    if (e.target === dom.cameraModal) {
      stopCamera();
      dom.cameraModal.classList.remove('open');
    }
  });
  dom.cameraSwitchBtn.addEventListener('click', () => {
    state.facingMode = state.facingMode === 'environment' ? 'user' : 'environment';
    startCamera();
  });
  dom.cameraSnapBtn.addEventListener('click', captureCameraFrame);
  dom.cameraFallbackBtn.addEventListener('click', () => dom.mobileCamInput.click());

  // Built-in samples (preserves user's chosen difficulty & color count!)
  dom.samplesGrid.addEventListener('click', async (e) => {
    const tile = e.target.closest('.sample-tile');
    if (!tile) return;
    const sample = SAMPLE_ARTWORKS.find((s) => s.id === tile.dataset.sample);
    if (!sample) return;
    const img = await loadSampleImage(sample);
    const dataUri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sample.svg);
    setSourceImage(img, sample.title, dataUri, sample.sourceType === 'photo', sample.id);
    await runGeneration();
  });

  // Source type toggle (Photo vs Dessin)
  dom.sourceTypeGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('.connected-btn');
    if (!btn) return;
    state.sourceType = btn.dataset.src;
    syncAdvancedControls();
  });

  // Difficulty cards
  dom.difficultyList.addEventListener('click', (e) => {
    const card = e.target.closest('.diff-card');
    if (!card) return;
    selectDifficulty(card.dataset.diff);
  });

  // Color count slider & chips
  dom.colorSlider.addEventListener('input', () => {
    state.numColors = Number(dom.colorSlider.value);
    syncColorControls(true);
  });
  dom.colorQuickChips.addEventListener('click', (e) => {
    const chip = e.target.closest('.m3-chip');
    if (!chip) return;
    state.numColors = Number(chip.dataset.colors);
    syncColorControls(true);
  });

  // Style modes
  dom.styleGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('.connected-btn');
    if (!btn) return;
    state.style = btn.dataset.style;
    renderStyleButtons();
  });

  // Aspect ratio
  dom.aspectGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('.connected-btn');
    if (!btn) return;
    state.aspect = btn.dataset.aspect;
    syncAdvancedControls();
  });

  // Advanced accordion
  dom.advancedToggle.addEventListener('click', () => {
    const open = dom.advancedToggle.getAttribute('aria-expanded') === 'true';
    dom.advancedToggle.setAttribute('aria-expanded', String(!open));
    dom.advancedBody.classList.toggle('open', !open);
  });

  dom.camoSlider.addEventListener('input', () => {
    state.camouflageLevel = Number(dom.camoSlider.value);
    syncAdvancedControls();
  });

  dom.symbolGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('.connected-btn');
    if (!btn) return;
    state.symbolMode = btn.dataset.sym;
    syncAdvancedControls();
  });

  dom.lineWeightGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('.connected-btn');
    if (!btn) return;
    state.lineWeightScale = Number(btn.dataset.weight);
    syncAdvancedControls();
  });

  // Generate CTA
  dom.generateBtn.addEventListener('click', runGeneration);

  // Stage view mode tabs
  dom.modeTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.viewMode = tab.dataset.mode;
      if (state.viewMode !== 'color') state.eraserMode = false;
      renderStage();
      renderPaletteDock();
    });
  });

  dom.compareTargetGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('.connected-btn');
    if (!btn) return;
    state.compareRight = btn.dataset.target;
    dom.compareTargetGroup.querySelectorAll('.connected-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.target === state.compareRight);
    });
    renderStage();
  });

  // Zoom controls
  dom.zoomOutBtn.addEventListener('click', () => {
    state.zoom = Math.max(60, state.zoom - 20);
    applyZoom();
  });
  dom.zoomInBtn.addEventListener('click', () => {
    state.zoom = Math.min(260, state.zoom + 20);
    applyZoom();
  });
  dom.zoomFitBtn.addEventListener('click', () => {
    state.zoom = 100;
    applyZoom();
  });

  window.addEventListener('pointerup', () => {
    isPaintingDrag = false;
  });

  // Palette Swatch Click
  dom.paletteSwatches.addEventListener('click', (e) => {
    const sw = e.target.closest('.swatch-btn');
    if (!sw) return;
    const idx = Number(sw.dataset.cidx);
    const wasSame = state.selectedColorIndex === idx;
    state.selectedColorIndex = idx;
    state.eraserMode = false;
    if (state.viewMode === 'mystery') {
      state.hintActive = wasSame ? !state.hintActive : true;
    }
    renderStage();
    renderPaletteDock();
  });

  // Interactive coloring helpers
  dom.hintBtn.addEventListener('click', () => {
    state.hintActive = !state.hintActive;
    renderStage();
    renderPaletteDock();
  });

  dom.eraserBtn.addEventListener('click', () => {
    state.eraserMode = !state.eraserMode;
    renderPaletteDock();
  });

  dom.strictBtn.addEventListener('click', () => {
    state.strictMode = !state.strictMode;
    renderPaletteDock();
  });

  dom.undoBtn.addEventListener('click', () => {
    const last = state.undoStack.pop();
    if (!last) return;
    if (last.prev === null) state.coloredRegions.delete(last.rid);
    else state.coloredRegions.set(last.rid, last.prev);
    renderStage();
    renderPaletteDock();
  });

  dom.resetColorsBtn.addEventListener('click', () => {
    state.coloredRegions.clear();
    state.undoStack = [];
    renderStage();
    renderPaletteDock();
    showToast('Page remise à blanc');
  });

  dom.revealAllBtn.addEventListener('click', () => {
    if (!state.result) return;
    for (const r of state.result.regions) {
      state.coloredRegions.set(r.id, r.colorIndex);
    }
    state.hintActive = false;
    renderStage();
    renderPaletteDock();
    showToast('Coloriage entièrement révélé !');
  });

  // Export buttons
  dom.printBtn.addEventListener('click', () => {
    if (state.viewMode !== 'mystery') {
      state.viewMode = 'mystery';
      state.hintActive = false;
      renderStage();
      renderPaletteDock();
    }
    window.print();
  });
  dom.downloadPngBtn.addEventListener('click', () => exportPNG(false));
  dom.downloadSvgBtn.addEventListener('click', () => exportSVG(false));
  dom.downloadSolBtn.addEventListener('click', () => exportPNG(true));
}

function selectDifficulty(diffId, overrideColors = null) {
  const profile = DIFFICULTY_PROFILES[diffId];
  if (!profile) return;
  state.difficulty = diffId;
  state.numColors = overrideColors ?? profile.defaultColors;
  state.camouflageLevel = profile.camouflageLevel;
  state.symbolMode = profile.symbolMode;
  renderDifficultyCards();
  syncColorControls(true);
  syncAdvancedControls();
}

// ============================================================================
// PWA: Service Worker Registration, Native Install Prompt & iOS Guide
// ============================================================================

function setupPWA() {
  const installBtn = $('installBtn');
  const iosModal = $('iosInstallModal');
  const iosCloseBtn = $('iosInstallCloseBtn');
  const iosOkBtn = $('iosInstallOkBtn');

  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  const ua = window.navigator.userAgent || '';
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  let deferredPrompt = null;

  const closeIosModal = () => iosModal?.classList.remove('open');
  iosCloseBtn?.addEventListener('click', closeIosModal);
  iosOkBtn?.addEventListener('click', closeIosModal);
  iosModal?.addEventListener('click', (e) => {
    if (e.target === iosModal) closeIosModal();
  });

  if (isIos && !isStandalone && installBtn) {
    installBtn.hidden = false;
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (installBtn && !isStandalone) {
      installBtn.hidden = false;
    }
  });

  installBtn?.addEventListener('click', async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      deferredPrompt = null;
      if (choice?.outcome === 'accepted') {
        installBtn.hidden = true;
      }
      return;
    }
    if (isIos && !isStandalone) {
      iosModal?.classList.add('open');
    }
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    if (installBtn) installBtn.hidden = true;
    showToast('Mystèria est installée sur votre appareil !');
  });

  window.addEventListener('offline', () => {
    showToast('Mode hors-ligne actif — Mystèria reste 100 % fonctionnelle.');
  });
  window.addEventListener('online', () => {
    showToast('Connexion rétablie.');
  });

  if ('serviceWorker' in navigator) {
    const registerSW = () => {
      navigator.serviceWorker
        .register('./sw.js', { scope: './' })
        .catch((err) => console.warn('SW registration skipped:', err));
    };
    if (document.readyState === 'complete') registerSW();
    else window.addEventListener('load', registerSW);
  }
}

async function init() {
  renderDifficultyCards();
  renderStyleButtons();
  renderSamplesGrid();
  syncColorControls(false);
  syncAdvancedControls();
  applyThemeAndSeed();
  bindEvents();
  setupPWA();

  const params = new URLSearchParams(window.location.search);
  const paramDiff = params.get('difficulty');
  const paramAction = params.get('action');

  // Load initial flagship artwork ("Toucan Tropical") and generate immediately!
  const firstSample = SAMPLE_ARTWORKS[0];
  const img = await loadSampleImage(firstSample);
  const dataUri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(firstSample.svg);
  setSourceImage(img, firstSample.title, dataUri, false, firstSample.id);

  if (paramDiff && DIFFICULTY_PROFILES[paramDiff]) {
    selectDifficulty(paramDiff);
  } else {
    selectDifficulty(firstSample.suggestedDifficulty, firstSample.suggestedColors);
  }

  await runGeneration();

  if (paramAction === 'camera') {
    dom.cameraModal.classList.add('open');
    startCamera();
  }
}

init();

/**
 * Exemples artistiques originaux intégrés (illustrations vectorielles haute qualité)
 * permettant d'essayer Mystèria immédiatement en 1 clic avant même d'importer une photo.
 */

export const SAMPLE_ARTWORKS = [
  {
    id: 'toucan',
    title: 'Toucan Tropical',
    tag: 'Adulte · 20 coul.',
    suggestedDifficulty: 'adult',
    suggestedColors: 20,
    sourceType: 'drawing',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="750" height="950" viewBox="0 0 600 760">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1E6B7B"/>
          <stop offset="55%" stop-color="#48A9A6"/>
          <stop offset="100%" stop-color="#F6D58E"/>
        </linearGradient>
      </defs>
      <rect width="600" height="760" fill="url(#sky)"/>
      <circle cx="465" cy="145" r="95" fill="#F9C74F"/>
      <circle cx="465" cy="145" r="70" fill="#FFE699"/>
      <!-- Background jungle foliage -->
      <path d="M-20,240 Q110,130 220,260 Q95,310 -20,340 Z" fill="#1B5E3A"/>
      <path d="M370,290 Q510,190 620,290 L620,420 Q480,390 370,290 Z" fill="#1F6F43"/>
      <path d="M-20,560 Q140,460 280,610 L220,780 L-20,780 Z" fill="#13462B"/>
      <path d="M320,600 Q470,470 620,570 L620,780 L300,780 Z" fill="#1B5E3A"/>
      <path d="M20,40 Q150,20 240,145 Q120,165 0,130 Z" fill="#2A8C55"/>
      <path d="M440,380 Q545,350 615,445 Q520,485 430,455 Z" fill="#3CA663"/>
      <!-- Thick wooden branch -->
      <path d="M-20,535 Q180,480 350,510 Q480,535 620,470 L620,528 Q475,595 340,565 Q175,535 -20,595 Z" fill="#6D4329"/>
      <path d="M-20,565 Q180,515 345,542 Q478,568 620,505 L620,528 Q475,595 340,565 Q175,535 -20,595 Z" fill="#4A2B18"/>
      <!-- Toucan Tail -->
      <path d="M180,520 L110,690 L165,715 L235,540 Z" fill="#1B1F2E"/>
      <path d="M170,545 L145,625 L190,635 L218,548 Z" fill="#D93B3B"/>
      <!-- Toucan Body -->
      <path d="M165,305 C140,390 155,485 215,525 C280,565 340,515 335,435 C330,365 305,300 280,255 C250,210 190,225 165,305 Z" fill="#171A26"/>
      <!-- Wing accent -->
      <path d="M175,350 C162,425 190,485 245,498 C258,448 250,380 218,342 Z" fill="#283149"/>
      <path d="M192,380 C186,430 205,468 232,478 C240,440 232,395 210,372 Z" fill="#3B496B"/>
      <!-- Bright Yellow Throat & Chest -->
      <path d="M235,235 C278,240 315,288 320,350 C324,398 298,425 268,415 C242,405 225,355 225,305 C225,268 228,248 235,235 Z" fill="#F9C74F"/>
      <path d="M250,390 C282,415 316,408 326,370 C332,405 318,438 282,440 C258,440 245,420 250,390 Z" fill="#E84A2F"/>
      <!-- Head & Eye -->
      <circle cx="255" cy="252" r="46" fill="#171A26"/>
      <path d="M245,222 C272,222 294,244 294,274 C294,296 278,312 256,312 C238,312 225,295 225,274 C225,244 232,222 245,222 Z" fill="#F9C74F"/>
      <circle cx="268" cy="262" r="19" fill="#39A2DB"/>
      <circle cx="271" cy="261" r="11" fill="#11131C"/>
      <circle cx="275" cy="257" r="4" fill="#FFFFFF"/>
      <!-- Giant Colorful Beak -->
      <path d="M288,225 C375,205 462,228 505,292 C455,302 365,302 292,292 Z" fill="#F3722C"/>
      <path d="M290,225 C365,208 432,216 472,248 C415,242 350,248 290,256 Z" fill="#F9C74F"/>
      <path d="M452,242 C478,255 496,272 505,292 C482,296 462,296 446,292 C448,274 449,256 452,242 Z" fill="#D62828"/>
      <path d="M292,292 C365,296 445,298 492,294 C455,322 368,325 292,310 Z" fill="#C83E2B"/>
      <path d="M472,272 C488,276 498,284 505,292 C494,296 482,296 472,294 Z" fill="#171A26"/>
      <!-- Feet gripping branch -->
      <path d="M235,512 L228,552 L246,554 L250,515 Z" fill="#39A2DB"/>
      <path d="M275,518 L272,556 L290,556 L290,518 Z" fill="#39A2DB"/>
      <!-- Hibiscus Flowers -->
      <g transform="translate(105,430)">
        <circle cx="0" cy="-32" r="28" fill="#E6396A"/>
        <circle cx="30" cy="-10" r="28" fill="#F25C84"/>
        <circle cx="18" cy="26" r="28" fill="#E6396A"/>
        <circle cx="-20" cy="26" r="28" fill="#D42657"/>
        <circle cx="-30" cy="-10" r="28" fill="#F25C84"/>
        <circle cx="0" cy="0" r="14" fill="#FFD166"/>
      </g>
      <g transform="translate(495,625) scale(1.15)">
        <circle cx="0" cy="-28" r="24" fill="#FF6B6B"/>
        <circle cx="26" cy="-8" r="24" fill="#FF8E72"/>
        <circle cx="16" cy="22" r="24" fill="#E63946"/>
        <circle cx="-18" cy="22" r="24" fill="#FF6B6B"/>
        <circle cx="-26" cy="-8" r="24" fill="#FF8E72"/>
        <circle cx="0" cy="0" r="12" fill="#FFE66D"/>
      </g>
      <!-- Foreground monstera leaf -->
      <path d="M35,640 Q125,585 190,685 Q130,745 25,730 Z" fill="#43AA6A"/>
    </svg>`,
  },
  {
    id: 'fox',
    title: 'Renard d’Automne',
    tag: 'Enfant · 12 coul.',
    suggestedDifficulty: 'child',
    suggestedColors: 12,
    sourceType: 'drawing',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="750" height="900" viewBox="0 0 600 720">
      <rect width="600" height="720" fill="#1D2D44"/>
      <!-- Warm Moon -->
      <circle cx="475" cy="125" r="78" fill="#F4D35E"/>
      <circle cx="475" cy="125" r="56" fill="#FFF3B0"/>
      <!-- Stars -->
      <circle cx="95" cy="90" r="7" fill="#FFF3B0"/>
      <circle cx="210" cy="65" r="5" fill="#FFF3B0"/>
      <circle cx="330" cy="115" r="6" fill="#FFF3B0"/>
      <circle cx="145" cy="175" r="5" fill="#FFF3B0"/>
      <!-- Distant mountains / hills -->
      <path d="M0,450 Q160,340 310,435 Q450,340 600,425 L600,720 L0,720 Z" fill="#2F4858"/>
      <!-- Pine trees -->
      <polygon points="85,180 20,380 150,380" fill="#2A6F4E"/>
      <polygon points="85,250 10,440 160,440" fill="#1F563C"/>
      <polygon points="515,205 445,410 585,410" fill="#2A6F4E"/>
      <polygon points="515,275 435,465 595,465" fill="#1F563C"/>
      <!-- Autumn ground -->
      <path d="M0,530 Q290,475 600,535 L600,720 L0,720 Z" fill="#8D4E2A"/>
      <path d="M0,615 Q310,575 600,625 L600,720 L0,720 Z" fill="#63331A"/>
      <!-- Fluffy Fox Tail -->
      <path d="M335,575 C445,575 515,495 495,410 C475,345 415,365 390,425 C368,478 340,515 305,535 Z" fill="#E05A2B"/>
      <path d="M495,410 C478,358 435,360 415,392 C435,418 468,430 495,410 Z" fill="#FFF8EC"/>
      <!-- Fox Body -->
      <path d="M205,405 C175,475 182,575 235,605 L350,605 C395,565 385,465 348,405 Z" fill="#E05A2B"/>
      <!-- White Chest -->
      <path d="M235,415 C225,475 245,545 280,565 C315,545 335,475 322,415 Z" fill="#FFF8EC"/>
      <!-- Front Paws -->
      <rect x="232" y="555" width="34" height="58" rx="14" fill="#261C1A"/>
      <rect x="295" y="555" width="34" height="58" rx="14" fill="#261C1A"/>
      <!-- Fox Ears -->
      <polygon points="185,295 168,175 258,248" fill="#D14924"/>
      <polygon points="196,276 186,208 238,252" fill="#261C1A"/>
      <polygon points="375,295 392,175 302,248" fill="#D14924"/>
      <polygon points="364,276 374,208 322,252" fill="#261C1A"/>
      <!-- Fox Head -->
      <path d="M168,315 C168,248 220,222 280,222 C340,222 392,248 392,315 C392,368 338,412 280,425 C222,412 168,368 168,315 Z" fill="#EA6A32"/>
      <!-- White Cheeks -->
      <path d="M168,325 C174,375 225,412 280,425 C256,375 225,342 168,325 Z" fill="#FFF8EC"/>
      <path d="M392,325 C386,375 335,412 280,425 C304,375 335,342 392,325 Z" fill="#FFF8EC"/>
      <!-- Eyes & Nose -->
      <circle cx="234" cy="322" r="14" fill="#261C1A"/>
      <circle cx="238" cy="318" r="5" fill="#FFFFFF"/>
      <circle cx="326" cy="322" r="14" fill="#261C1A"/>
      <circle cx="330" cy="318" r="5" fill="#FFFFFF"/>
      <ellipse cx="280" cy="396" rx="22" ry="15" fill="#261C1A"/>
      <ellipse cx="276" cy="392" rx="7" ry="4" fill="#6D5C58"/>
      <!-- Autumn Leaves & Mushrooms -->
      <ellipse cx="110" cy="600" rx="34" ry="20" fill="#D62828"/>
      <rect x="102" y="612" width="16" height="32" rx="6" fill="#FFF3D6"/>
      <circle cx="96" cy="596" r="5" fill="#FFF8EC"/>
      <circle cx="122" cy="598" r="4" fill="#FFF8EC"/>
      <ellipse cx="485" cy="628" rx="28" ry="15" fill="#F4A261"/>
      <ellipse cx="525" cy="655" rx="22" ry="12" fill="#E76F51"/>
    </svg>`,
  },
  {
    id: 'lighthouse',
    title: 'Phare au Couchant',
    tag: 'Adulte · 18 coul.',
    suggestedDifficulty: 'adult',
    suggestedColors: 18,
    sourceType: 'drawing',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="750" height="950" viewBox="0 0 600 760">
      <!-- Sunset bands -->
      <rect x="0" y="0" width="600" height="160" fill="#2B2D6E"/>
      <rect x="0" y="140" width="600" height="130" fill="#6D3B78"/>
      <rect x="0" y="250" width="600" height="115" fill="#C94C6A"/>
      <rect x="0" y="345" width="600" height="105" fill="#F08A4B"/>
      <rect x="0" y="425" width="600" height="70" fill="#F7C566"/>
      <!-- Setting Sun -->
      <circle cx="435" cy="430" r="82" fill="#FFF1A8"/>
      <!-- Fluffy sunset clouds -->
      <path d="M40,180 Q95,135 160,168 Q210,145 255,195 Q165,220 40,205 Z" fill="#F29E8E"/>
      <path d="M360,125 Q425,90 485,120 Q545,105 585,152 Q470,170 360,155 Z" fill="#B5658E"/>
      <!-- Ocean -->
      <rect x="0" y="485" width="600" height="275" fill="#1D4E89"/>
      <path d="M0,520 Q150,498 300,522 Q450,545 600,515 L600,760 L0,760 Z" fill="#143A6B"/>
      <path d="M0,615 Q160,585 320,620 Q470,650 600,610 L600,760 L0,760 Z" fill="#0F2C52"/>
      <!-- Sun reflection on sea -->
      <rect x="385" y="495" width="105" height="18" rx="9" fill="#F7C566"/>
      <rect x="398" y="530" width="80" height="16" rx="8" fill="#F08A4B"/>
      <rect x="408" y="564" width="58" height="14" rx="7" fill="#F7C566"/>
      <!-- Sailboat -->
      <polygon points="445,565 445,455 510,552" fill="#FFF8F0"/>
      <polygon points="438,565 438,480 392,555" fill="#F2D7C9"/>
      <path d="M385,565 L522,565 L502,594 L405,594 Z" fill="#8C2F39"/>
      <!-- Rocky Cliff -->
      <path d="M0,555 Q110,505 225,525 L315,610 L355,760 L0,760 Z" fill="#4A4448"/>
      <path d="M0,620 Q135,575 255,615 L295,760 L0,760 Z" fill="#322D32"/>
      <!-- Lighthouse Beam -->
      <polygon points="195,210 600,105 600,295" fill="#FFF5C0" opacity="0.45"/>
      <!-- Lighthouse Tower Stripes -->
      <polygon points="145,250 225,250 250,545 120,545" fill="#FFF8F0"/>
      <polygon points="140,305 230,305 237,375 133,375" fill="#D62828"/>
      <polygon points="128,440 242,440 248,510 122,510" fill="#D62828"/>
      <!-- Lighthouse Lantern & Roof -->
      <rect x="135" y="232" width="100" height="22" rx="4" fill="#232536"/>
      <rect x="152" y="176" width="66" height="58" fill="#FFE680"/>
      <polygon points="138,178 185,120 232,178" fill="#D62828"/>
      <!-- Keeper Cottage -->
      <rect x="28" y="455" width="105" height="90" fill="#F2E8DC"/>
      <polygon points="18,458 80,405 142,458" fill="#2B59C3"/>
      <rect x="64" y="492" width="28" height="32" fill="#F9C74F"/>
      <!-- Seagulls -->
      <path d="M315,270 Q330,252 345,270 Q360,252 375,270" fill="none" stroke="#232536" stroke-width="6" stroke-linecap="round"/>
      <path d="M470,215 Q482,200 495,215 Q508,200 520,215" fill="none" stroke="#232536" stroke-width="5" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'castle',
    title: 'Château & Ballons',
    tag: 'Tout-petit · 8 coul.',
    suggestedDifficulty: 'toddler',
    suggestedColors: 8,
    sourceType: 'drawing',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="750" height="900" viewBox="0 0 600 720">
      <rect width="600" height="720" fill="#7CC6FE"/>
      <!-- Clouds -->
      <g fill="#FFFFFF">
        <circle cx="110" cy="140" r="42"/><circle cx="155" cy="130" r="52"/><circle cx="205" cy="145" r="38"/>
        <circle cx="430" cy="195" r="36"/><circle cx="475" cy="185" r="46"/><circle cx="520" cy="200" r="34"/>
      </g>
      <!-- Hot air balloons -->
      <circle cx="120" cy="265" r="58" fill="#FF595E"/>
      <path d="M120,207 C148,225 148,305 120,323 C92,305 92,225 120,207 Z" fill="#FFCA3A"/>
      <rect x="104" y="338" width="32" height="24" rx="5" fill="#8D5B4C"/>
      <circle cx="480" cy="120" r="48" fill="#8AC926"/>
      <path d="M480,72 C504,88 504,152 480,168 C456,152 456,88 480,72 Z" fill="#6A4C93"/>
      <rect x="467" y="180" width="26" height="20" rx="4" fill="#8D5B4C"/>
      <!-- Green Hills -->
      <path d="M0,555 Q175,465 360,545 Q490,485 600,535 L600,720 L0,720 Z" fill="#52B788"/>
      <path d="M0,625 Q260,575 600,635 L600,720 L0,720 Z" fill="#2D6A4F"/>
      <!-- Castle Towers -->
      <rect x="155" y="375" width="76" height="210" fill="#F8EDEB"/>
      <polygon points="145,378 193,275 241,378" fill="#FF595E"/>
      <rect x="370" y="375" width="76" height="210" fill="#F8EDEB"/>
      <polygon points="360,378 408,275 456,378" fill="#FF595E"/>
      <rect x="255" y="315" width="90" height="270" fill="#FDE2E4"/>
      <polygon points="242,318 300,195 358,318" fill="#6A4C93"/>
      <!-- Main Wall -->
      <rect x="180" y="445" width="240" height="145" fill="#FFF1E6"/>
      <!-- Arched Gate -->
      <path d="M258,590 L258,512 C258,482 342,482 342,512 L342,590 Z" fill="#8D5B4C"/>
      <!-- Windows & Flags -->
      <rect x="285" y="365" width="30" height="44" rx="15" fill="#1982C4"/>
      <rect x="180" y="415" width="26" height="36" rx="13" fill="#FFCA3A"/>
      <rect x="395" y="415" width="26" height="36" rx="13" fill="#FFCA3A"/>
      <polygon points="300,195 300,152 345,172" fill="#FFCA3A"/>
    </svg>`,
  },
];

/**
 * Renders one of the built-in SVG illustrations into an HTMLImageElement.
 */
export function loadSampleImage(sample) {
  return new Promise((resolve, reject) => {
    const svgBlob = new Blob([sample.svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

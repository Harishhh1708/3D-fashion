export type GarmentZone = 'bodice' | 'sleeves' | 'skirt' | 'collar' | 'trim';

export type BodiceStyle =
  | 'corset'
  | 'asymmetric-wrap'
  | 'armored-plastron'
  | 'tailored-jacket'
  | 'pleated-tunic';

export type SleeveStyle =
  | 'sleeveless'
  | 'fitted-long'
  | 'sculpted-bell'
  | 'pagoda-shoulder'
  | 'exoskeleton-puff';

export type SkirtStyle =
  | 'pleated-midi'
  | 'a-line-gown'
  | 'asymmetric-drape'
  | 'tailored-trouser'
  | 'layered-peplum';

export type CollarStyle =
  | 'mandarin'
  | 'wing-lapel'
  | 'sculpted-cowl'
  | 'off-shoulder-frame'
  | 'hooded-mantle';

export type HarnessStyle = 'none' | 'obi-belt' | 'kinetic-corset-harness' | 'spine-straps';

export type WeavePattern =
  | 'solid'
  | 'herringbone'
  | 'hex-grid'
  | 'jacquard-damask'
  | 'pinstripe'
  | 'voronoi-mesh'
  | 'micro-pleat'
  | 'carbon-twill'
  | 'boucle'
  | 'circuit-foil';

export type FabricCategory =
  | 'silk-sheer'
  | 'structured-tailoring'
  | 'tech-polymer'
  | 'metallic-foil'
  | 'velvet-pile';

export interface FabricSpec {
  id: string;
  name: string;
  category: FabricCategory;
  composition: string;
  weightGsm: number;
  baseColor: string;
  secondaryColor: string;
  weave: WeavePattern;
  weaveScale: number; // 1 - 12
  roughness: number; // 0 - 1
  metalness: number; // 0 - 1
  sheen: number; // 0 - 1
  sheenColor: string;
  iridescence: number; // 0 - 1
  clearcoat: number; // 0 - 1
  opacity: number; // 0.25 - 1
  bumpDepth: number; // 0 - 1
  stretchPct: number;
  careNote: string;
}

export interface BodyMeasurements {
  chestCm: number; // 78 - 118
  waistCm: number; // 58 - 102
  hipCm: number; // 84 - 126
  torsoHeightCm: number; // 38 - 50
  sleeveLengthCm: number; // 52 - 68
  hemLengthCm: number; // 45 - 125
}

export interface GarmentConstruction {
  bodice: BodiceStyle;
  sleeves: SleeveStyle;
  skirt: SkirtStyle;
  collar: CollarStyle;
  harness: HarnessStyle;
  pleatCount: number; // 0 - 24
  flareRatio: number; // 0.1 - 1.0
  asymmetry: number; // 0 - 1
  seamPiping: boolean;
  pipingColor: string;
  panelDivisions: number; // 2 - 8
  seamAllowanceMm: number; // 10 | 12 | 15 | 20
}

export interface ZoneFabrics {
  bodice: string; // fabric id
  sleeves: string;
  skirt: string;
  collar: string;
  trim: string;
}

export interface GarmentDesignState {
  id: string;
  name: string;
  archetype: string;
  measurements: BodyMeasurements;
  construction: GarmentConstruction;
  zoneFabrics: ZoneFabrics;
}

export type CameraPreset = 'three-quarter' | 'front' | 'back' | 'detail-bust' | 'side';
export type StudioLighting = 'atelier-daylight' | 'runway-obsidian' | 'amber-sculpt';
export type MeasurementUnit = 'cm' | 'in';

export interface PatternPiece {
  id: string;
  name: string;
  zone: GarmentZone;
  cutQtyLabel: string;
  fabricId: string;
  fabricName: string;
  widthMm: number;
  heightMm: number;
  areaM2: number;
  cutPathD: string; // SVG path in mm coordinates relative to piece origin
  stitchPathD: string; // Inner stitch line SVG path in mm
  grainline: { x1: number; y1: number; x2: number; y2: number };
  notches: Array<{ x: number; y: number; angleDeg: number }>;
  foldLines: Array<{ x1: number; y1: number; x2: number; y2: number; label?: string }>;
  placedX?: number;
  placedY?: number;
}

export interface GeneratedPatternSheet {
  designName: string;
  seamAllowanceMm: number;
  totalFabricAreaM2: number;
  estimatedBoltMeters150Cm: number;
  estimatedStitchCount: number;
  sheetWidthMm: number;
  sheetHeightMm: number;
  pieces: PatternPiece[];
  fabricBreakdown: Array<{
    fabricId: string;
    fabricName: string;
    color: string;
    areaM2: number;
    boltMeters: number;
  }>;
  stitchSteps: Array<{
    step: number;
    title: string;
    detail: string;
    stitchType: string;
  }>;
}

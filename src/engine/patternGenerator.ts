import {
  FabricSpec,
  GarmentDesignState,
  GarmentZone,
  GeneratedPatternSheet,
  PatternPiece,
} from '../types/atelier';

const round1 = (n: number) => Math.round(n * 10) / 10;
const round2 = (n: number) => Math.round(n * 100) / 100;

function getFabricName(fabrics: Record<string, FabricSpec>, id: string): FabricSpec {
  return (
    fabrics[id] ?? {
      id,
      name: 'Custom Studio Textile',
      category: 'structured-tailoring',
      composition: '100% Couture Blend',
      weightGsm: 240,
      baseColor: '#1E293B',
      secondaryColor: '#64748B',
      weave: 'solid',
      weaveScale: 5,
      roughness: 0.5,
      metalness: 0.1,
      sheen: 0.3,
      sheenColor: '#FFFFFF',
      iridescence: 0,
      clearcoat: 0,
      opacity: 1,
      bumpDepth: 0.4,
      stretchPct: 4,
      careNote: 'Standard couture seam finish.',
    }
  );
}

/**
 * Generates mathematically scaled 2D sewing pattern pieces (in millimeters)
 * directly from the user's 3D design parameters & body measurements.
 */
export function generatePatternSheet(
  design: GarmentDesignState,
  fabricMap: Record<string, FabricSpec>,
): GeneratedPatternSheet {
  const { measurements: m, construction: c, zoneFabrics: zf } = design;
  const sa = c.seamAllowanceMm;
  const chestMm = m.chestCm * 10;
  const waistMm = m.waistCm * 10;
  const hipMm = m.hipCm * 10;
  const torsoH = m.torsoHeightCm * 10;
  const sleeveL = m.sleeveLengthCm * 10;
  const hemL = m.hemLengthCm * 10;

  const pieces: PatternPiece[] = [];

  // 1. Front Bodice Panel(s)
  const frontHalfChest = chestMm * 0.255 + 15;
  const frontHalfWaist = waistMm * 0.25 + 12;
  const bodiceSubdivisions = Math.max(1, Math.round(c.panelDivisions / 2));
  const frontFab = getFabricName(fabricMap, zf.bodice);

  {
    const innerW = frontHalfChest;
    const innerH = torsoH;
    const w = round1(innerW + sa * 2);
    const h = round1(innerH + sa * 2);
    const neckDrop = c.collar === 'off-shoulder-frame' ? 95 : 68;
    const shoulderW = innerW * 0.72;
    const waistOffset = (frontHalfChest - frontHalfWaist) * 0.55;
    const asymExtra = c.bodice === 'asymmetric-wrap' ? Math.round(45 + c.asymmetry * 40) : 0;
    const totalW = round1(w + asymExtra);

    // Outer cut path
    const cutPathD = [
      `M ${sa} ${sa + neckDrop}`,
      `Q ${sa + innerW * 0.22} ${sa + neckDrop * 0.85} ${sa + innerW * 0.34} ${sa}`,
      `L ${sa + shoulderW} ${sa + 24}`,
      `Q ${sa + innerW * 0.82} ${sa + innerH * 0.36} ${sa + innerW + asymExtra} ${sa + innerH * 0.44}`,
      `L ${sa + innerW - waistOffset + asymExtra} ${sa + innerH}`,
      `L ${sa} ${sa + innerH}`,
      'Z',
    ].join(' ');

    // Inner stitch line
    const stitchPathD = [
      `M ${sa + 6} ${sa + neckDrop + 4}`,
      `Q ${sa + innerW * 0.22} ${sa + neckDrop * 0.85 + 6} ${sa + innerW * 0.34 + 4} ${sa + sa * 0.65}`,
      `L ${sa + shoulderW - 4} ${sa + 28}`,
      `Q ${sa + innerW * 0.82 - 6} ${sa + innerH * 0.36} ${sa + innerW + asymExtra - sa * 0.65} ${sa + innerH * 0.44}`,
      `L ${sa + innerW - waistOffset + asymExtra - sa * 0.65} ${sa + innerH - sa * 0.65}`,
      `L ${sa + 6} ${sa + innerH - sa * 0.65}`,
      'Z',
    ].join(' ');

    const foldLines: PatternPiece['foldLines'] = [];
    for (let p = 1; p < bodiceSubdivisions; p++) {
      const px = round1(sa + (innerW * p) / bodiceSubdivisions);
      foldLines.push({
        x1: px,
        y1: sa + 55,
        x2: px,
        y2: sa + innerH - 10,
        label: p === 1 ? 'PRINCESS SEAM' : 'PANEL LINE',
      });
    }

    const areaM2 = round2(((totalW * h) / 1_000_000) * 2 * 0.82);

    pieces.push({
      id: 'bodice-front',
      name:
        c.bodice === 'asymmetric-wrap'
          ? 'Front Bodice (Asymmetric Wrap)'
          : `Front Bodice (${bodiceSubdivisions}x Panel)`,
      zone: 'bodice',
      cutQtyLabel: c.bodice === 'asymmetric-wrap' ? 'CUT 1 LEFT + 1 RIGHT' : 'CUT 2 ON FOLD',
      fabricId: frontFab.id,
      fabricName: frontFab.name,
      widthMm: totalW,
      heightMm: h,
      areaM2,
      cutPathD,
      stitchPathD,
      grainline: {
        x1: round1(sa + totalW * 0.25),
        y1: round1(sa + 95),
        x2: round1(sa + totalW * 0.25),
        y2: round1(h - sa - 30),
      },
      notches: [
        { x: round1(sa + shoulderW * 0.5), y: sa + 12, angleDeg: 90 },
        { x: round1(sa + innerW + asymExtra), y: round1(sa + innerH * 0.44), angleDeg: 180 },
        { x: round1(sa + (innerW - waistOffset) * 0.5), y: sa + innerH, angleDeg: 270 },
      ],
      foldLines,
    });
  }

  // 2. Back Bodice
  {
    const innerW = chestMm * 0.245 + 12;
    const innerH = torsoH + 10;
    const w = round1(innerW + sa * 2);
    const h = round1(innerH + sa * 2);
    const waistInset = (chestMm - waistMm) * 0.11;

    const cutPathD = [
      `M ${sa} ${sa + 24}`,
      `Q ${sa + innerW * 0.18} ${sa + 22} ${sa + innerW * 0.34} ${sa}`,
      `L ${sa + innerW * 0.72} ${sa + 20}`,
      `Q ${sa + innerW * 0.85} ${sa + innerH * 0.35} ${sa + innerW} ${sa + innerH * 0.43}`,
      `L ${sa + innerW - waistInset} ${sa + innerH}`,
      `L ${sa} ${sa + innerH}`,
      'Z',
    ].join(' ');

    const stitchPathD = [
      `M ${sa + 8} ${sa + 30}`,
      `Q ${sa + innerW * 0.18} ${sa + 28} ${sa + innerW * 0.34 + 3} ${sa + 8}`,
      `L ${sa + innerW * 0.72 - 4} ${sa + 26}`,
      `Q ${sa + innerW * 0.85 - 6} ${sa + innerH * 0.35} ${sa + innerW - 8} ${sa + innerH * 0.43}`,
      `L ${sa + innerW - waistInset - 8} ${sa + innerH - 8}`,
      `L ${sa + 8} ${sa + innerH - 8}`,
      'Z',
    ].join(' ');

    pieces.push({
      id: 'bodice-back',
      name: 'Back Bodice (Center Zip)',
      zone: 'bodice',
      cutQtyLabel: 'CUT 1 PAIR',
      fabricId: frontFab.id,
      fabricName: frontFab.name,
      widthMm: w,
      heightMm: h,
      areaM2: round2(((w * h) / 1_000_000) * 2 * 0.85),
      cutPathD,
      stitchPathD,
      grainline: {
        x1: round1(w * 0.4),
        y1: round1(sa + 60),
        x2: round1(w * 0.4),
        y2: round1(h - sa - 30),
      },
      notches: [
        { x: sa, y: round1(h * 0.5), angleDeg: 0 },
        { x: round1(sa + innerW), y: round1(sa + innerH * 0.43), angleDeg: 180 },
      ],
      foldLines: [
        {
          x1: round1(w * 0.52),
          y1: round1(sa + 120),
          x2: round1(w * 0.52),
          y2: round1(h - sa - 12),
          label: 'BACK DART',
        },
      ],
    });
  }

  // 3. Sleeve Pattern (if not sleeveless)
  if (c.sleeves !== 'sleeveless') {
    const sleeveFab = getFabricName(fabricMap, zf.sleeves);
    const bicepMm = Math.round(chestMm * 0.36 + (c.sleeves === 'exoskeleton-puff' ? 110 : 35));
    const cuffMm =
      c.sleeves === 'sculpted-bell'
        ? Math.round(bicepMm * 1.45)
        : c.sleeves === 'exoskeleton-puff'
          ? Math.round(bicepMm * 0.72)
          : Math.round(bicepMm * 0.58);
    const capH = c.sleeves === 'pagoda-shoulder' ? 175 : c.sleeves === 'exoskeleton-puff' ? 165 : 135;
    const innerW = Math.max(bicepMm, cuffMm);
    const innerH = sleeveL;
    const w = round1(innerW + sa * 2);
    const h = round1(innerH + sa * 2);
    const center = w / 2;
    const halfBicep = bicepMm / 2;
    const halfCuff = cuffMm / 2;

    const cutPathD = [
      `M ${round1(center - halfBicep)} ${sa + capH}`,
      `C ${round1(center - halfBicep * 0.55)} ${sa + capH * 0.35}, ${round1(center - halfBicep * 0.3)} ${sa}, ${round1(center)} ${sa}`,
      `C ${round1(center + halfBicep * 0.3)} ${sa}, ${round1(center + halfBicep * 0.55)} ${sa + capH * 0.35}, ${round1(center + halfBicep)} ${sa + capH}`,
      `L ${round1(center + halfCuff)} ${sa + innerH}`,
      `L ${round1(center - halfCuff)} ${sa + innerH}`,
      'Z',
    ].join(' ');

    const stitchPathD = [
      `M ${round1(center - halfBicep + 8)} ${sa + capH + 4}`,
      `C ${round1(center - halfBicep * 0.52)} ${sa + capH * 0.38}, ${round1(center - halfBicep * 0.25)} ${sa + 8}, ${round1(center)} ${sa + 8}`,
      `C ${round1(center + halfBicep * 0.25)} ${sa + 8}, ${round1(center + halfBicep * 0.52)} ${sa + capH * 0.38}, ${round1(center + halfBicep - 8)} ${sa + capH + 4}`,
      `L ${round1(center + halfCuff - 8)} ${sa + innerH - 8}`,
      `L ${round1(center - halfCuff + 8)} ${sa + innerH - 8}`,
      'Z',
    ].join(' ');

    pieces.push({
      id: 'sleeve-main',
      name:
        c.sleeves === 'pagoda-shoulder'
          ? 'Pagoda Sculpted Sleeve'
          : c.sleeves === 'sculpted-bell'
            ? 'Flared Bell Sleeve'
            : c.sleeves === 'exoskeleton-puff'
              ? 'Segmented Exoskeleton Sleeve'
              : 'Tailored Two-Piece Sleeve',
      zone: 'sleeves',
      cutQtyLabel: 'CUT 1 PAIR (MIRROR)',
      fabricId: sleeveFab.id,
      fabricName: sleeveFab.name,
      widthMm: w,
      heightMm: h,
      areaM2: round2(((w * h) / 1_000_000) * 2 * 0.78),
      cutPathD,
      stitchPathD,
      grainline: {
        x1: round1(center),
        y1: round1(sa + 45),
        x2: round1(center),
        y2: round1(h - sa - 25),
      },
      notches: [
        { x: round1(center), y: sa, angleDeg: 90 },
        { x: round1(center - halfBicep * 0.5), y: round1(sa + capH * 0.5), angleDeg: 45 },
        { x: round1(center + halfBicep * 0.5), y: round1(sa + capH * 0.5), angleDeg: 135 },
      ],
      foldLines:
        c.sleeves === 'exoskeleton-puff'
          ? [
              {
                x1: round1(center - halfBicep * 0.75),
                y1: round1(sa + innerH * 0.45),
                x2: round1(center + halfBicep * 0.75),
                y2: round1(sa + innerH * 0.45),
                label: 'ARTICULATION TUCK',
              },
            ]
          : [],
    });
  }

  // 4. Skirt or Trouser Lower Panels
  const skirtFab = getFabricName(fabricMap, zf.skirt);
  if (c.skirt === 'tailored-trouser') {
    const legTopW = Math.round(hipMm * 0.29 + 28);
    const ankleW = Math.round(210 + c.flareRatio * 140);
    const innerH = hemL;
    const w = round1(Math.max(legTopW, ankleW) + sa * 2);
    const h = round1(innerH + sa * 2);
    const crotchRise = Math.round(innerH * 0.24);

    const cutPathD = [
      `M ${sa + 24} ${sa}`,
      `L ${sa + legTopW - 35} ${sa}`,
      `Q ${sa + legTopW - 20} ${sa + crotchRise * 0.7} ${sa + legTopW} ${sa + crotchRise}`,
      `L ${sa + ankleW + 20} ${sa + innerH}`,
      `L ${sa + 15} ${sa + innerH}`,
      `L ${sa} ${sa + crotchRise}`,
      'Z',
    ].join(' ');

    const stitchPathD = [
      `M ${sa + 30} ${sa + 8}`,
      `L ${sa + legTopW - 42} ${sa + 8}`,
      `Q ${sa + legTopW - 28} ${sa + crotchRise * 0.7} ${sa + legTopW - 8} ${sa + crotchRise}`,
      `L ${sa + ankleW + 12} ${sa + innerH - 8}`,
      `L ${sa + 23} ${sa + innerH - 8}`,
      `L ${sa + 8} ${sa + crotchRise}`,
      'Z',
    ].join(' ');

    pieces.push({
      id: 'trouser-leg-front',
      name: 'Tailored Trouser Front & Back Block',
      zone: 'skirt',
      cutQtyLabel: 'CUT 2 PAIRS (FRONT + BACK)',
      fabricId: skirtFab.id,
      fabricName: skirtFab.name,
      widthMm: w,
      heightMm: h,
      areaM2: round2(((w * h) / 1_000_000) * 4 * 0.8),
      cutPathD,
      stitchPathD,
      grainline: {
        x1: round1(w * 0.48),
        y1: round1(sa + 40),
        x2: round1(w * 0.48),
        y2: round1(h - sa - 30),
      },
      notches: [
        { x: sa, y: round1(sa + innerH * 0.52), angleDeg: 0 },
        { x: round1(sa + legTopW - 10), y: round1(sa + innerH * 0.52), angleDeg: 180 },
      ],
      foldLines: [
        {
          x1: round1(w * 0.48),
          y1: sa + 15,
          x2: round1(w * 0.48),
          y2: sa + innerH - 15,
          label: 'CENTER CREASE',
        },
      ],
    });
  } else {
    const pleatExpansion = 1 + c.pleatCount * 0.045;
    const topW = Math.round((waistMm * 0.52) * pleatExpansion);
    const hemSweep = Math.round(topW * (1.25 + c.flareRatio * 1.15));
    const innerH = hemL;
    const asymDrop = c.skirt === 'asymmetric-drape' ? Math.round(140 * Math.max(0.35, c.asymmetry)) : 0;
    const w = round1(hemSweep + sa * 2);
    const h = round1(innerH + asymDrop + sa * 2);
    const topOffset = (hemSweep - topW) / 2;

    const cutPathD = [
      `M ${round1(sa + topOffset)} ${sa}`,
      `Q ${round1(w / 2)} ${sa + 18} ${round1(sa + topOffset + topW)} ${sa}`,
      `L ${round1(sa + hemSweep)} ${round1(sa + innerH + asymDrop)}`,
      `Q ${round1(w / 2)} ${round1(sa + innerH + 25 + asymDrop * 0.4)} ${sa} ${round1(sa + innerH)}`,
      'Z',
    ].join(' ');

    const stitchPathD = [
      `M ${round1(sa + topOffset + 8)} ${sa + 8}`,
      `Q ${round1(w / 2)} ${sa + 24} ${round1(sa + topOffset + topW - 8)} ${sa + 8}`,
      `L ${round1(sa + hemSweep - 10)} ${round1(sa + innerH + asymDrop - 10)}`,
      `Q ${round1(w / 2)} ${round1(sa + innerH + 15 + asymDrop * 0.4)} ${sa + 10} ${round1(sa + innerH - 10)}`,
      'Z',
    ].join(' ');

    const foldLines: PatternPiece['foldLines'] = [];
    const visiblePleats = Math.min(8, Math.floor(c.pleatCount / 2));
    for (let i = 1; i <= visiblePleats; i++) {
      const frac = i / (visiblePleats + 1);
      foldLines.push({
        x1: round1(sa + topOffset + topW * frac),
        y1: sa + 8,
        x2: round1(sa + hemSweep * frac),
        y2: round1(sa + innerH - 15),
        label: i === 1 ? `PLEAT x${c.pleatCount}` : undefined,
      });
    }

    pieces.push({
      id: 'skirt-panel',
      name:
        c.skirt === 'a-line-gown'
          ? 'Sculpted A-Line Gown Panel'
          : c.skirt === 'asymmetric-drape'
            ? 'Asymmetric Cascade Skirt Panel'
            : c.skirt === 'layered-peplum'
              ? 'Dual-Tier Peplum & Skirt Panel'
              : 'Knife-Pleated Midi Skirt Panel',
      zone: 'skirt',
      cutQtyLabel: 'CUT 2 ON FOLD (FRONT & BACK)',
      fabricId: skirtFab.id,
      fabricName: skirtFab.name,
      widthMm: w,
      heightMm: h,
      areaM2: round2(((w * h) / 1_000_000) * 2 * 0.88),
      cutPathD,
      stitchPathD,
      grainline: {
        x1: round1(w * 0.5),
        y1: round1(sa + 45),
        x2: round1(w * 0.5),
        y2: round1(h - sa - 45),
      },
      notches: [
        { x: round1(w * 0.5), y: sa + 10, angleDeg: 90 },
        { x: round1(sa + topOffset * 0.45), y: round1(sa + innerH * 0.35), angleDeg: 0 },
        { x: round1(sa + hemSweep - topOffset * 0.45), y: round1(sa + innerH * 0.35), angleDeg: 180 },
      ],
      foldLines,
    });
  }

  // 5. Collar / Lapel Pattern
  {
    const collarFab = getFabricName(fabricMap, zf.collar);
    const collarLen = Math.round(chestMm * 0.44 + (c.collar === 'hooded-mantle' ? 210 : 60));
    const collarH =
      c.collar === 'hooded-mantle' ? 320 : c.collar === 'wing-lapel' ? 165 : c.collar === 'sculpted-cowl' ? 190 : 95;
    const w = round1(collarLen + sa * 2);
    const h = round1(collarH + sa * 2);

    const cutPathD = [
      `M ${sa} ${sa + collarH * 0.25}`,
      `Q ${round1(w / 2)} ${sa} ${sa + collarLen} ${sa + collarH * 0.25}`,
      `L ${sa + collarLen - 18} ${sa + collarH}`,
      `Q ${round1(w / 2)} ${sa + collarH * 0.82} ${sa + 18} ${sa + collarH}`,
      'Z',
    ].join(' ');

    const stitchPathD = [
      `M ${sa + 8} ${sa + collarH * 0.28}`,
      `Q ${round1(w / 2)} ${sa + 8} ${sa + collarLen - 8} ${sa + collarH * 0.28}`,
      `L ${sa + collarLen - 24} ${sa + collarH - 8}`,
      `Q ${round1(w / 2)} ${sa + collarH * 0.82 - 6} ${sa + 24} ${sa + collarH - 8}`,
      'Z',
    ].join(' ');

    pieces.push({
      id: 'collar-stand',
      name:
        c.collar === 'wing-lapel'
          ? 'Peaked Wing Collar & Facing'
          : c.collar === 'hooded-mantle'
            ? 'Sculpted Mantle Hood'
            : c.collar === 'sculpted-cowl'
              ? 'Bias-Cut Draped Cowl'
              : 'Architectural Collar Stand',
      zone: 'collar',
      cutQtyLabel: 'CUT 2 + 1 INTERFACING',
      fabricId: collarFab.id,
      fabricName: collarFab.name,
      widthMm: w,
      heightMm: h,
      areaM2: round2(((w * h) / 1_000_000) * 2 * 0.82),
      cutPathD,
      stitchPathD,
      grainline: {
        x1: round1(sa + 45),
        y1: round1(h * 0.52),
        x2: round1(w - sa - 45),
        y2: round1(h * 0.52),
      },
      notches: [{ x: round1(w / 2), y: round1(sa + collarH * 0.88), angleDeg: 270 }],
      foldLines: [],
    });
  }

  // 6. Belt / Harness Hardware Strap (if active)
  if (c.harness !== 'none') {
    const trimFab = getFabricName(fabricMap, zf.trim);
    const beltLen = Math.round(waistMm + 140);
    const beltH = c.harness === 'obi-belt' ? 145 : c.harness === 'kinetic-corset-harness' ? 115 : 75;
    const w = round1(beltLen + sa * 2);
    const h = round1(beltH + sa * 2);

    const cutPathD = `M ${sa} ${sa} L ${sa + beltLen} ${sa} L ${sa + beltLen - 22} ${sa + beltH} L ${sa + 22} ${sa + beltH} Z`;
    const stitchPathD = `M ${sa + 8} ${sa + 8} L ${sa + beltLen - 8} ${sa + 8} L ${sa + beltLen - 26} ${sa + beltH - 8} L ${sa + 26} ${sa + beltH - 8} Z`;

    pieces.push({
      id: 'harness-belt',
      name:
        c.harness === 'obi-belt'
          ? 'Architectural Obi Sash'
          : c.harness === 'kinetic-corset-harness'
            ? 'Kinetic Waist Harness'
            : 'Dorsal Spine Strap',
      zone: 'trim',
      cutQtyLabel: 'CUT 2 (SELF + LINING)',
      fabricId: trimFab.id,
      fabricName: trimFab.name,
      widthMm: w,
      heightMm: h,
      areaM2: round2(((w * h) / 1_000_000) * 2 * 0.94),
      cutPathD,
      stitchPathD,
      grainline: {
        x1: round1(sa + 40),
        y1: round1(h / 2),
        x2: round1(w - sa - 40),
        y2: round1(h / 2),
      },
      notches: [
        { x: round1(w / 2), y: sa, angleDeg: 90 },
        { x: round1(w / 2), y: sa + beltH, angleDeg: 270 },
      ],
      foldLines: [],
    });
  }

  // Pack pieces neatly on a virtual cutting mat (in mm)
  const gap = 80;
  let cursorX = 80;
  let cursorY = 120;
  let rowMaxH = 0;
  const maxRowW = 1900;

  for (const piece of pieces) {
    if (cursorX + piece.widthMm > maxRowW && cursorX > 80) {
      cursorX = 80;
      cursorY += rowMaxH + gap;
      rowMaxH = 0;
    }
    piece.placedX = cursorX;
    piece.placedY = cursorY;
    cursorX += piece.widthMm + gap;
    rowMaxH = Math.max(rowMaxH, piece.heightMm);
  }

  const sheetWidthMm = Math.max(
    1400,
    ...pieces.map((p) => (p.placedX ?? 0) + p.widthMm + 100),
  );
  const sheetHeightMm = Math.max(
    900,
    cursorY + rowMaxH + 180,
  );

  // Aggregate fabric breakdown
  const byFabric = new Map<
    string,
    { fabricId: string; fabricName: string; color: string; areaM2: number }
  >();
  for (const p of pieces) {
    const fab = getFabricName(fabricMap, p.fabricId);
    const existing = byFabric.get(p.fabricId);
    if (existing) {
      existing.areaM2 = round2(existing.areaM2 + p.areaM2);
    } else {
      byFabric.set(p.fabricId, {
        fabricId: p.fabricId,
        fabricName: fab.name,
        color: fab.baseColor,
        areaM2: p.areaM2,
      });
    }
  }

  const fabricBreakdown = Array.from(byFabric.values()).map((entry) => ({
    ...entry,
    boltMeters: round2((entry.areaM2 / 1.5) * 1.15), // 150cm wide bolt + 15% layout buffer
  }));

  const totalFabricAreaM2 = round2(
    fabricBreakdown.reduce((sum, item) => sum + item.areaM2, 0),
  );
  const estimatedBoltMeters150Cm = round2(
    fabricBreakdown.reduce((sum, item) => sum + item.boltMeters, 0),
  );

  // Estimate stitch count (perimeter in mm / 2.5mm stitch pitch)
  const totalPerimeterMm = pieces.reduce(
    (sum, p) => sum + (p.widthMm + p.heightMm) * 2.2,
    0,
  );
  const estimatedStitchCount = Math.round(totalPerimeterMm / 2.5);

  const stitchSteps = buildStitchGuide(design, pieces);

  return {
    designName: design.name,
    seamAllowanceMm: sa,
    totalFabricAreaM2,
    estimatedBoltMeters150Cm,
    estimatedStitchCount,
    sheetWidthMm,
    sheetHeightMm,
    pieces,
    fabricBreakdown,
    stitchSteps,
  };
}

function buildStitchGuide(design: GarmentDesignState, pieces: PatternPiece[]) {
  const { construction: c } = design;
  const sa = `${c.seamAllowanceMm}mm`;
  const steps = [
    {
      step: 1,
      title: 'Cut, Notch & Interface Panels',
      detail: `Transfer all ${pieces.length} pattern pieces onto fabric along grainlines. Clip alignment notches and fuse tricot interfacing to collar and plastron facings.`,
      stitchType: 'Stay-stitching · 2.0mm',
    },
    {
      step: 2,
      title: 'Assemble Bodice Princess & Dart Seams',
      detail: `Join the ${c.panelDivisions} bodice subdivisions right-sides together at ${sa} seam allowance. Press seams open over a tailor ham${c.seamPiping ? ' and insert contrast seam piping along front curves.' : '.'}`,
      stitchType: 'Lockstitch · 2.5mm',
    },
    {
      step: 3,
      title: 'Construct & Attach Collar Architecture',
      detail: `Sew collar stand and facing right-sides together, trim corners diagonally, turn and understitch. Baste to neckline matching center-back and shoulder notches.`,
      stitchType: 'Understitch · 2.0mm',
    },
  ];

  if (c.sleeves !== 'sleeveless') {
    steps.push({
      step: 4,
      title: 'Set-In Sleeves & Shoulder Volume',
      detail: `Run two ease-stitch rows across each sleeve cap between notches, draw up gently to fit the armscye, and stitch at ${sa} without puckering.`,
      stitchType: 'Eased Lockstitch · 2.5mm',
    });
  }

  steps.push({
    step: steps.length + 1,
    title:
      c.skirt === 'tailored-trouser'
        ? 'Join Trouser Inseams, Crotch Curve & Waist'
        : `Form ${c.pleatCount} Waistline Pleats & Join Lower Panels`,
    detail:
      c.skirt === 'tailored-trouser'
        ? `Stitch front and back leg inseams and outseams at ${sa}, press center creases sharp, and join the U-rise seam with reinforced double stitching.`
        : `Fold and baste ${c.pleatCount} uniform pleats along the top edge, stitch side seams at ${sa}, and attach lower assembly to bodice waistline.`,
    stitchType: 'Reinforced Seam · 2.5mm',
  });

  if (c.harness !== 'none') {
    steps.push({
      step: steps.length + 1,
      title: 'Finish Harness / Obi Hardware & Hemline',
      detail: `Topstitch ${c.harness.replace(/-/g, ' ')} straps with heavy topstitch thread, attach closures, and finish the hem with a blind stitch or rolled edge.`,
      stitchType: 'Topstitch · 3.5mm',
    });
  } else {
    steps.push({
      step: steps.length + 1,
      title: 'Closures, Lining & Final Press',
      detail: `Install invisible center-back zipper, hand-tack lining to seam allowances, and steam press entire garment on mannequin form.`,
      stitchType: 'Blind Hem · 3.0mm',
    });
  }

  return steps;
}

/**
 * Produces a 1:1 millimeter-calibrated SVG document ready for printing,
 * laser cutting, or opening in vector CAD software.
 */
export function buildPatternSvgDocument(sheet: GeneratedPatternSheet): string {
  const { sheetWidthMm, sheetHeightMm, pieces, designName, seamAllowanceMm, fabricBreakdown } = sheet;

  const pieceMarkup = pieces
    .map((p) => {
      const tx = p.placedX ?? 0;
      const ty = p.placedY ?? 0;
      const notchesSvg = p.notches
        .map(
          (n) =>
            `<polygon points="0,-7 5,5 -5,5" fill="#F59E0B" transform="translate(${n.x},${n.y}) rotate(${n.angleDeg})" />`,
        )
        .join('\n      ');
      const foldsSvg = p.foldLines
        .map(
          (f) =>
            `<line x1="${f.x1}" y1="${f.y1}" x2="${f.x2}" y2="${f.y2}" stroke="#38BDF8" stroke-width="1.4" stroke-dasharray="10 6" />` +
            (f.label
              ? `<text x="${f.x1 + 6}" y="${(f.y1 + f.y2) / 2}" fill="#38BDF8" font-family="monospace" font-size="14">${escapeXml(f.label)}</text>`
              : ''),
        )
        .join('\n      ');

      return `
    <g transform="translate(${tx}, ${ty})">
      <path d="${p.cutPathD}" fill="#0F172A" fill-opacity="0.06" stroke="#0F172A" stroke-width="2.4" />
      <path d="${p.stitchPathD}" fill="none" stroke="#0284C7" stroke-width="1.6" stroke-dasharray="12 8" />
      <line x1="${p.grainline.x1}" y1="${p.grainline.y1}" x2="${p.grainline.x2}" y2="${p.grainline.y2}" stroke="#0F172A" stroke-width="1.5" marker-start="url(#arrow)" marker-end="url(#arrow)" />
      ${foldsSvg}
      ${notchesSvg}
      <text x="${p.widthMm / 2}" y="${p.heightMm * 0.42}" text-anchor="middle" font-family="sans-serif" font-size="18" font-weight="700" fill="#0F172A">${escapeXml(p.name)}</text>
      <text x="${p.widthMm / 2}" y="${p.heightMm * 0.42 + 24}" text-anchor="middle" font-family="monospace" font-size="13" fill="#334155">${escapeXml(p.cutQtyLabel)} · SA ${seamAllowanceMm}mm</text>
      <text x="${p.widthMm / 2}" y="${p.heightMm * 0.42 + 44}" text-anchor="middle" font-family="monospace" font-size="12" fill="#0369A1">${escapeXml(p.fabricName)} (${Math.round(p.widthMm)}×${Math.round(p.heightMm)}mm)</text>
    </g>`;
    })
    .join('\n');

  const bomSummary = fabricBreakdown
    .map((f) => `${f.fabricName}: ${f.areaM2}m² (${f.boltMeters}m @ 150cm)`)
    .join('  |  ');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${sheetWidthMm}mm" height="${sheetHeightMm}mm" viewBox="0 0 ${sheetWidthMm} ${sheetHeightMm}">
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#0F172A" />
    </marker>
    <pattern id="grid100" width="100" height="100" patternUnits="userSpaceOnUse">
      <path d="M 100 0 L 0 0 0 100" fill="none" stroke="#CBD5E1" stroke-width="0.8" />
    </pattern>
  </defs>
  <rect width="${sheetWidthMm}" height="${sheetHeightMm}" fill="#FFFFFF" />
  <rect width="${sheetWidthMm}" height="${sheetHeightMm}" fill="url(#grid100)" />

  <!-- Header & Calibration -->
  <text x="60" y="54" font-family="sans-serif" font-size="26" font-weight="700" fill="#0F172A">VECTRA ATELIER — 1:1 STITCH PATTERN BLUEPRINT: ${escapeXml(designName.toUpperCase())}</text>
  <text x="60" y="84" font-family="monospace" font-size="15" fill="#475569">SEAM ALLOWANCE: ${seamAllowanceMm}mm (SOLID = CUT LINE, DASHED = STITCH LINE) · ${escapeXml(bomSummary)}</text>

  <!-- 100mm x 100mm Print Calibration Square -->
  <g transform="translate(${sheetWidthMm - 180}, 28)">
    <rect width="100" height="100" fill="none" stroke="#0F172A" stroke-width="2" />
    <text x="50" y="46" text-anchor="middle" font-family="monospace" font-size="12" font-weight="700" fill="#0F172A">100mm × 100mm</text>
    <text x="50" y="64" text-anchor="middle" font-family="monospace" font-size="11" fill="#475569">TEST SCALE</text>
  </g>

  ${pieceMarkup}
</svg>`;
}

export function buildPrintableStitchPackHtml(
  design: GarmentDesignState,
  sheet: GeneratedPatternSheet,
): string {
  const svg = buildPatternSvgDocument(sheet);
  const stepsHtml = sheet.stitchSteps
    .map(
      (s) =>
        `<tr>
          <td style="padding:10px;border-bottom:1px solid #e2e8f0;font-weight:700;width:54px;">0${s.step}</td>
          <td style="padding:10px;border-bottom:1px solid #e2e8f0;"><strong>${escapeXml(s.title)}</strong><br/><span style="color:#475569;font-size:13px;">${escapeXml(s.detail)}</span></td>
          <td style="padding:10px;border-bottom:1px solid #e2e8f0;font-family:monospace;font-size:12px;color:#0369a1;white-space:nowrap;">${escapeXml(s.stitchType)}</td>
        </tr>`,
    )
    .join('');

  const bomHtml = sheet.fabricBreakdown
    .map(
      (b) =>
        `<tr>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;"><span style="display:inline-block;width:12px;height:12px;background:${b.color};border:1px solid #94a3b8;vertical-align:middle;margin-right:8px;"></span>${escapeXml(b.fabricName)}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-family:monospace;">${b.areaM2} m²</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-family:monospace;">${b.boltMeters} m (150cm bolt)</td>
        </tr>`,
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeXml(design.name)} — Vectra Atelier Stitch Pack</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 32px; line-height: 1.5; }
    h1 { margin: 0 0 6px; font-size: 24px; }
    .meta { color: #475569; font-size: 13px; margin-bottom: 24px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
    th { text-align: left; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; border-bottom: 2px solid #cbd5e1; padding: 8px 10px; }
    .svg-wrap { border: 1px solid #cbd5e1; padding: 12px; background: #fff; overflow: hidden; }
    .svg-wrap svg { width: 100%; height: auto; }
    @media print { body { margin: 12mm; } }
  </style>
</head>
<body>
  <h1>${escapeXml(design.name)} — Couture Stitch Specification</h1>
  <div class="meta">Archetype: ${escapeXml(design.archetype)} · Chest ${design.measurements.chestCm}cm / Waist ${design.measurements.waistCm}cm / Hip ${design.measurements.hipCm}cm · Seam Allowance: ${sheet.seamAllowanceMm}mm · Total Fabric: ${sheet.totalFabricAreaM2} m²</div>
  <h2>Bill of Materials</h2>
  <table>
    <thead><tr><th>Textile</th><th>Net Pattern Area</th><th>Recommended Yardage</th></tr></thead>
    <tbody>${bomHtml}</tbody>
  </table>
  <h2>Assembly &amp; Stitch Sequence</h2>
  <table>
    <thead><tr><th>Step</th><th>Construction Operation</th><th>Stitch Spec</th></tr></thead>
    <tbody>${stepsHtml}</tbody>
  </table>
  <h2>Scaled Pattern Blueprint Overview</h2>
  <div class="svg-wrap">${svg}</div>
</body>
</html>`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatLength(cm: number, unit: 'cm' | 'in'): string {
  if (unit === 'in') {
    return `${(cm / 2.54).toFixed(1)} in`;
  }
  return `${cm.toFixed(0)} cm`;
}

export function formatMm(mm: number, unit: 'cm' | 'in'): string {
  if (unit === 'in') {
    return `${(mm / 25.4).toFixed(1)}"`;
  }
  return `${(mm / 10).toFixed(1)} cm`;
}

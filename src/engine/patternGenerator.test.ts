import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_FABRICS, createCustomFabric } from './fabricCatalog';
import { GARMENT_PRESETS } from './garmentPresets';
import {
  buildPatternSvgDocument,
  buildPrintableStitchPackHtml,
  formatLength,
  generatePatternSheet,
} from './patternGenerator';
import { FabricSpec } from '../types/atelier';

const fabricMap: Record<string, FabricSpec> = Object.fromEntries(
  INITIAL_FABRICS.map((f) => [f.id, f]),
);

test('generatePatternSheet produces valid pieces, calibration, and BOM for every preset', () => {
  for (const preset of GARMENT_PRESETS) {
    const sheet = generatePatternSheet(preset, fabricMap);
    assert.ok(sheet.pieces.length >= 4, `Expected >=4 pieces for ${preset.name}`);
    assert.ok(sheet.totalFabricAreaM2 > 0);
    assert.ok(sheet.estimatedBoltMeters150Cm >= sheet.totalFabricAreaM2 / 1.5);
    assert.ok(sheet.estimatedStitchCount > 500);
    assert.ok(sheet.stitchSteps.length >= 4);

    for (const p of sheet.pieces) {
      assert.ok(p.widthMm > 0 && p.heightMm > 0);
      assert.ok(p.cutPathD.startsWith('M '));
      assert.ok(p.stitchPathD.startsWith('M '));
      assert.ok(typeof p.placedX === 'number' && typeof p.placedY === 'number');
    }
  }
});

test('pattern dimensions and yardage scale up when body measurements and pleats increase', () => {
  const base = structuredClone(GARMENT_PRESETS[0]);
  const smallSheet = generatePatternSheet(base, fabricMap);

  const larger = structuredClone(GARMENT_PRESETS[0]);
  larger.measurements.chestCm = 112;
  larger.measurements.waistCm = 92;
  larger.measurements.hemLengthCm = 122;
  larger.construction.pleatCount = 24;
  larger.construction.seamAllowanceMm = 20;

  const largeSheet = generatePatternSheet(larger, fabricMap);

  assert.ok(
    largeSheet.totalFabricAreaM2 > smallSheet.totalFabricAreaM2,
    'Larger measurements and pleats must require more textile area',
  );
  assert.equal(largeSheet.seamAllowanceMm, 20);

  const smallSkirt = smallSheet.pieces.find((p) => p.zone === 'skirt')!;
  const largeSkirt = largeSheet.pieces.find((p) => p.zone === 'skirt')!;
  assert.ok(largeSkirt.widthMm > smallSkirt.widthMm);
  assert.ok(largeSkirt.heightMm > smallSkirt.heightMm);
});

test('sleeveless garment omits sleeve pattern piece', () => {
  const sleeveless = structuredClone(GARMENT_PRESETS[4]);
  sleeveless.construction.sleeves = 'sleeveless';
  const sheet = generatePatternSheet(sleeveless, fabricMap);
  assert.equal(
    sheet.pieces.some((p) => p.zone === 'sleeves'),
    false,
  );
});

test('SVG and printable HTML stitch pack include 100mm calibration and BOM', () => {
  const preset = GARMENT_PRESETS[0];
  const sheet = generatePatternSheet(preset, fabricMap);
  const svg = buildPatternSvgDocument(sheet);
  assert.ok(svg.includes('<svg xmlns="http://www.w3.org/2000/svg"'));
  assert.ok(svg.includes('100mm × 100mm'));
  assert.ok(svg.includes(preset.name.toUpperCase()));

  const html = buildPrintableStitchPackHtml(preset, sheet);
  assert.ok(html.includes('Bill of Materials'));
  assert.ok(html.includes('Assembly &amp; Stitch Sequence'));
  assert.ok(html.includes('<svg'));
});

test('createCustomFabric clamps physical shader ranges cleanly', () => {
  const custom = createCustomFabric(INITIAL_FABRICS[0], {
    metalness: 1.8,
    roughness: -0.4,
    opacity: 0.05,
  });
  assert.equal(custom.metalness, 1);
  assert.equal(custom.roughness, 0.05);
  assert.equal(custom.opacity, 0.25);
});

test('formatLength converts cm to inches accurately', () => {
  assert.equal(formatLength(90, 'cm'), '90 cm');
  assert.equal(formatLength(25.4, 'in'), '10.0 in');
});

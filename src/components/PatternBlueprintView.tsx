import { useState } from 'react';
import { Download, ZoomIn, ZoomOut } from 'lucide-react';
import { buildPatternSvgDocument, formatMm } from '../engine/patternGenerator';
import {
  GarmentDesignState,
  GeneratedPatternSheet,
  MeasurementUnit,
  PatternPiece,
} from '../types/atelier';

interface PatternBlueprintViewProps {
  design: GarmentDesignState;
  patternSheet: GeneratedPatternSheet;
  unit: MeasurementUnit;
  onToggleUnit: () => void;
  onChangeSeamAllowance: (mm: number) => void;
  onOpenExport: () => void;
}

export function PatternBlueprintView({
  design,
  patternSheet,
  unit,
  onToggleUnit,
  onChangeSeamAllowance,
  onOpenExport,
}: PatternBlueprintViewProps) {
  const [zoom, setZoom] = useState(1);
  const [showStitchLines, setShowStitchLines] = useState(true);
  const [showNotches, setShowNotches] = useState(true);
  const [showFoldLines, setShowFoldLines] = useState(true);
  const [selectedPieceId, setSelectedPieceId] = useState<string | null>(
    patternSheet.pieces[0]?.id ?? null,
  );

  const selectedPiece: PatternPiece | undefined =
    patternSheet.pieces.find((p) => p.id === selectedPieceId) ??
    patternSheet.pieces[0];

  const handleQuickSvgDownload = () => {
    const svg = buildPatternSvgDocument(patternSheet);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${design.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-pattern.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="h-full overflow-y-auto studio-scroll bg-[#090B10] px-6 py-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Bar */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="text-xs font-mono-num text-cyan-300">
              1:1 Millimeter CAD Pattern Sheet · {design.archetype}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
              {design.name} — Cutting &amp; Stitch Blueprint
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleUnit}
              className="px-3 py-2 text-xs font-mono-num bg-[#131824] border border-white/12 rounded-lg text-slate-200 hover:border-cyan-400/60"
            >
              Unit: {unit.toUpperCase()}
            </button>

            <button
              type="button"
              onClick={handleQuickSvgDownload}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-cyan-400 text-slate-950 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download SVG Pattern</span>
            </button>

            <button
              type="button"
              onClick={onOpenExport}
              className="px-3.5 py-2 text-xs font-medium bg-[#161B28] text-slate-200 hover:text-white border border-white/12 rounded-lg whitespace-nowrap"
            >
              All Export Formats
            </button>
          </div>
        </div>

        {/* CAD Controls & Summary Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-[#111520] border border-white/10 rounded-xl p-4">
            <div className="text-xs text-slate-400">Pattern Pieces</div>
            <div className="font-mono-num text-2xl font-semibold text-white mt-1">
              {patternSheet.pieces.length}
            </div>
          </div>
          <div className="bg-[#111520] border border-white/10 rounded-xl p-4">
            <div className="text-xs text-slate-400">Net Textile Area</div>
            <div className="font-mono-num text-2xl font-semibold text-white mt-1">
              {patternSheet.totalFabricAreaM2} m²
            </div>
          </div>
          <div className="bg-[#111520] border border-white/10 rounded-xl p-4">
            <div className="text-xs text-slate-400">150cm Bolt Yardage</div>
            <div className="font-mono-num text-2xl font-semibold text-cyan-300 mt-1">
              {patternSheet.estimatedBoltMeters150Cm} m
            </div>
          </div>
          <div className="bg-[#111520] border border-white/10 rounded-xl p-4">
            <div className="text-xs text-slate-400">Estimated Stitches</div>
            <div className="font-mono-num text-2xl font-semibold text-amber-300 mt-1">
              {patternSheet.estimatedStitchCount.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Main CAD Workspace: Interactive SVG Canvas + Piece Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Interactive CAD Cutting Mat */}
          <div className="lg:col-span-8 bg-[#0E131D] border border-white/12 rounded-xl overflow-hidden flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-white/10 bg-[#131824]">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowStitchLines((v) => !v)}
                  className={`px-2.5 py-1 text-xs rounded-md border ${
                    showStitchLines
                      ? 'bg-cyan-400/15 border-cyan-400/50 text-cyan-200'
                      : 'bg-[#171D2B] border-white/10 text-slate-400'
                  }`}
                >
                  Stitch Lines
                </button>
                <button
                  type="button"
                  onClick={() => setShowNotches((v) => !v)}
                  className={`px-2.5 py-1 text-xs rounded-md border ${
                    showNotches
                      ? 'bg-amber-400/15 border-amber-400/50 text-amber-200'
                      : 'bg-[#171D2B] border-white/10 text-slate-400'
                  }`}
                >
                  Notches
                </button>
                <button
                  type="button"
                  onClick={() => setShowFoldLines((v) => !v)}
                  className={`px-2.5 py-1 text-xs rounded-md border ${
                    showFoldLines
                      ? 'bg-sky-400/15 border-sky-400/50 text-sky-200'
                      : 'bg-[#171D2B] border-white/10 text-slate-400'
                  }`}
                >
                  Pleat / Seam Lines
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400 mr-1">SA:</span>
                {[10, 12, 15, 20].map((mm) => (
                  <button
                    key={mm}
                    type="button"
                    onClick={() => onChangeSeamAllowance(mm)}
                    className={`px-2 py-1 text-xs font-mono-num rounded ${
                      patternSheet.seamAllowanceMm === mm
                        ? 'bg-cyan-400 text-slate-950 font-semibold'
                        : 'bg-[#171D2B] text-slate-300'
                    }`}
                  >
                    {mm}mm
                  </button>
                ))}
                <button
                  type="button"
                  aria-label="Zoom out pattern"
                  onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))}
                  className="p-1.5 text-slate-300 hover:text-white bg-[#171D2B] rounded ml-2"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono-num text-xs text-slate-300 w-10 text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  aria-label="Zoom in pattern"
                  onClick={() => setZoom((z) => Math.min(2, +(z + 0.15).toFixed(2)))}
                  className="p-1.5 text-slate-300 hover:text-white bg-[#171D2B] rounded"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto studio-scroll p-4 min-h-[460px] bg-[#0A0E16]">
              <svg
                data-testid="pattern-blueprint-svg"
                viewBox={`0 0 ${patternSheet.sheetWidthMm} ${patternSheet.sheetHeightMm}`}
                style={{
                  width: `${zoom * 100}%`,
                  minWidth: '640px',
                  height: 'auto',
                }}
                className="block rounded-lg border border-white/10 bg-[#0D131F]"
              >
                <defs>
                  <pattern
                    id="cad-grid-100"
                    width="100"
                    height="100"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 100 0 L 0 0 0 100"
                      fill="none"
                      stroke="rgba(148,163,184,0.12)"
                      strokeWidth="1"
                    />
                  </pattern>
                </defs>
                <rect
                  width={patternSheet.sheetWidthMm}
                  height={patternSheet.sheetHeightMm}
                  fill="url(#cad-grid-100)"
                />

                {/* 100mm Calibration Square */}
                <g transform={`translate(${patternSheet.sheetWidthMm - 180}, 30)`}>
                  <rect
                    width="100"
                    height="100"
                    fill="rgba(6,182,212,0.08)"
                    stroke="#06B6D4"
                    strokeWidth="2"
                  />
                  <text
                    x="50"
                    y="48"
                    textAnchor="middle"
                    fill="#67E8F9"
                    fontSize="13"
                    fontFamily="monospace"
                  >
                    100×100mm
                  </text>
                  <text
                    x="50"
                    y="66"
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="11"
                    fontFamily="monospace"
                  >
                    CALIBRATION
                  </text>
                </g>

                {patternSheet.pieces.map((p) => {
                  const isSel = selectedPiece?.id === p.id;
                  return (
                    <g
                      key={p.id}
                      transform={`translate(${p.placedX ?? 0}, ${p.placedY ?? 0})`}
                      onClick={() => setSelectedPieceId(p.id)}
                      className="cursor-pointer"
                    >
                      <path
                        d={p.cutPathD}
                        fill={isSel ? 'rgba(6,182,212,0.18)' : 'rgba(148,163,184,0.08)'}
                        stroke={isSel ? '#22D3EE' : '#E2E8F0'}
                        strokeWidth={isSel ? 3 : 2}
                      />
                      {showStitchLines && (
                        <path
                          d={p.stitchPathD}
                          fill="none"
                          stroke="#38BDF8"
                          strokeWidth="1.6"
                          strokeDasharray="12 8"
                        />
                      )}
                      <line
                        x1={p.grainline.x1}
                        y1={p.grainline.y1}
                        x2={p.grainline.x2}
                        y2={p.grainline.y2}
                        stroke="#94A3B8"
                        strokeWidth="1.5"
                      />
                      {showFoldLines &&
                        p.foldLines.map((f, idx) => (
                          <g key={idx}>
                            <line
                              x1={f.x1}
                              y1={f.y1}
                              x2={f.x2}
                              y2={f.y2}
                              stroke="#38BDF8"
                              strokeWidth="1.4"
                              strokeDasharray="8 6"
                            />
                            {f.label && (
                              <text
                                x={f.x1 + 8}
                                y={f.y2 - 14}
                                fill="#7DD3FC"
                                fontSize="11"
                                fontFamily="monospace"
                              >
                                {f.label}
                              </text>
                            )}
                          </g>
                        ))}
                      {showNotches &&
                        p.notches.map((n, idx) => (
                          <polygon
                            key={idx}
                            points="0,-7 5,5 -5,5"
                            fill="#F59E0B"
                            transform={`translate(${n.x}, ${n.y}) rotate(${n.angleDeg})`}
                          />
                        ))}

                      <text
                        x={p.widthMm / 2}
                        y={p.heightMm * 0.43}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="18"
                        fontWeight="700"
                      >
                        {p.name}
                      </text>
                      <text
                        x={p.widthMm / 2}
                        y={p.heightMm * 0.43 + 22}
                        textAnchor="middle"
                        fill="#94A3B8"
                        fontSize="13"
                        fontFamily="monospace"
                      >
                        {p.cutQtyLabel}
                      </text>
                      <text
                        x={p.widthMm / 2}
                        y={p.heightMm * 0.43 + 42}
                        textAnchor="middle"
                        fill="#67E8F9"
                        fontSize="13"
                        fontFamily="monospace"
                      >
                        {formatMm(p.widthMm, unit)} × {formatMm(p.heightMm, unit)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Right Piece List & Fabric Allocation */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-[#111520] border border-white/10 rounded-xl p-4">
              <h2 className="font-display text-sm font-semibold text-white mb-3">
                Pattern Pieces ({patternSheet.pieces.length})
              </h2>
              <div className="space-y-2 max-h-[300px] overflow-y-auto studio-scroll pr-1">
                {patternSheet.pieces.map((p) => {
                  const active = selectedPiece?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPieceId(p.id)}
                      className={`w-full text-left p-3 rounded-lg border transition-colors ${
                        active
                          ? 'bg-cyan-400/12 border-cyan-400/60'
                          : 'bg-[#161B28] border-white/8 hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white">{p.name}</span>
                        <span className="font-mono-num text-[11px] text-cyan-300">
                          {p.areaM2} m²
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">
                        {p.cutQtyLabel} · {p.fabricName}
                      </div>
                      <div className="text-[11px] font-mono-num text-slate-500 mt-0.5">
                        {formatMm(p.widthMm, unit)} × {formatMm(p.heightMm, unit)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-[#111520] border border-white/10 rounded-xl p-4">
              <h2 className="font-display text-sm font-semibold text-white mb-3">
                Textile Yardage Breakdown
              </h2>
              <div className="space-y-2.5">
                {patternSheet.fabricBreakdown.map((item) => (
                  <div
                    key={item.fabricId}
                    className="flex items-center justify-between gap-3 text-xs border-b border-white/8 pb-2 last:border-none last:pb-0"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded border border-white/20 shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-slate-200 truncate">{item.fabricName}</span>
                    </div>
                    <div className="font-mono-num text-slate-300 shrink-0">
                      {item.boltMeters} m
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Check, Download, FileCode2, FileText, Image as ImageIcon, Printer, X } from 'lucide-react';
import {
  buildPatternSvgDocument,
  buildPrintableStitchPackHtml,
} from '../engine/patternGenerator';
import { GarmentDesignState, GeneratedPatternSheet } from '../types/atelier';

interface ExportPatternModalProps {
  isOpen: boolean;
  onClose: () => void;
  design: GarmentDesignState;
  patternSheet: GeneratedPatternSheet;
  onCapture3dPng: () => string | null;
}

function triggerDownload(filename: string, content: string | Blob, mimeType: string) {
  const blob =
    content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'vectra-design'
  );
}

export function ExportPatternModal({
  isOpen,
  onClose,
  design,
  patternSheet,
  onCapture3dPng,
}: ExportPatternModalProps) {
  const [exportedLabel, setExportedLabel] = useState<string | null>(null);
  if (!isOpen) return null;

  const slug = slugify(design.name);

  const notify = (label: string) => {
    setExportedLabel(label);
    setTimeout(() => setExportedLabel(null), 2600);
  };

  const handleDownloadSvg = () => {
    const svg = buildPatternSvgDocument(patternSheet);
    triggerDownload(`${slug}-stitch-pattern-1to1.svg`, svg, 'image/svg+xml;charset=utf-8');
    notify('Downloaded 1:1 Stitch Pattern (.svg)');
  };

  const handleDownloadStitchPack = () => {
    const html = buildPrintableStitchPackHtml(design, patternSheet);
    triggerDownload(`${slug}-couture-stitch-pack.html`, html, 'text/html;charset=utf-8');
    notify('Downloaded Printable Stitch Pack (.html)');
  };

  const handleDownloadJson = () => {
    const json = JSON.stringify(design, null, 2);
    triggerDownload(`${slug}.vectra.json`, json, 'application/json;charset=utf-8');
    notify('Downloaded Design Blueprint (.vectra.json)');
  };

  const handleDownload3dPng = () => {
    const dataUrl = onCapture3dPng();
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${slug}-3d-studio.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    notify('Downloaded 3D Studio Snapshot (.png)');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
    >
      <div className="w-full max-w-xl bg-[#111520] border border-white/15 rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 id="export-modal-title" className="font-display text-lg font-bold text-white">
              Export Stitch Pattern &amp; Production Pack
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {design.name} · {patternSheet.pieces.length} pattern pieces · {patternSheet.seamAllowanceMm}mm seam allowance
            </p>
          </div>
          <button
            type="button"
            aria-label="Close export modal"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-3">
          {/* Primary Stitch Pattern Download */}
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="w-full flex items-center justify-between gap-4 p-4 rounded-xl bg-cyan-400/10 hover:bg-cyan-400/16 border border-cyan-400/40 text-left transition-colors"
          >
            <div className="flex items-start gap-3">
              <FileCode2 className="w-5 h-5 text-cyan-300 mt-0.5 shrink-0" />
              <div>
                <div className="text-sm font-semibold text-white">
                  Download 1:1 Stitch Pattern (SVG CAD)
                </div>
                <div className="text-xs text-slate-300 mt-0.5">
                  True millimeter scale with solid cut lines, dashed stitch lines, grainlines, notches, and 100mm calibration square.
                </div>
              </div>
            </div>
            <Download className="w-4 h-4 text-cyan-300 shrink-0" />
          </button>

          {/* Printable Stitch & BOM Pack */}
          <button
            type="button"
            onClick={handleDownloadStitchPack}
            className="w-full flex items-center justify-between gap-4 p-4 rounded-xl bg-[#161B28] hover:bg-[#1C2333] border border-white/10 text-left transition-colors"
          >
            <div className="flex items-start gap-3">
              <Printer className="w-5 h-5 text-amber-300 mt-0.5 shrink-0" />
              <div>
                <div className="text-sm font-semibold text-white">
                  Download Printable Stitch Guide &amp; Bill of Materials (HTML)
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Self-contained print sheet with yardage breakdown ({patternSheet.estimatedBoltMeters150Cm}m total) and step-by-step assembly order.
                </div>
              </div>
            </div>
            <Download className="w-4 h-4 text-slate-300 shrink-0" />
          </button>

          {/* 3D Studio PNG Snapshot */}
          <button
            type="button"
            onClick={handleDownload3dPng}
            className="w-full flex items-center justify-between gap-4 p-4 rounded-xl bg-[#161B28] hover:bg-[#1C2333] border border-white/10 text-left transition-colors"
          >
            <div className="flex items-start gap-3">
              <ImageIcon className="w-5 h-5 text-slate-300 mt-0.5 shrink-0" />
              <div>
                <div className="text-sm font-semibold text-white">
                  Download 3D Fitting Snapshot (PNG)
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Current studio camera angle with active lighting and PBR fabric shaders.
                </div>
              </div>
            </div>
            <Download className="w-4 h-4 text-slate-300 shrink-0" />
          </button>

          {/* Vectra JSON Project File */}
          <button
            type="button"
            onClick={handleDownloadJson}
            className="w-full flex items-center justify-between gap-4 p-4 rounded-xl bg-[#161B28] hover:bg-[#1C2333] border border-white/10 text-left transition-colors"
          >
            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-slate-300 mt-0.5 shrink-0" />
              <div>
                <div className="text-sm font-semibold text-white">
                  Download Design Blueprint File (.vectra.json)
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Portable archive of measurements, garment construction, and zone fabric IDs.
                </div>
              </div>
            </div>
            <Download className="w-4 h-4 text-slate-300 shrink-0" />
          </button>
        </div>

        <div className="px-6 py-3.5 bg-[#0C0F18] border-t border-white/10 flex items-center justify-between gap-3 text-xs text-slate-400">
          {exportedLabel ? (
            <span className="inline-flex items-center gap-1.5 text-cyan-300 font-medium">
              <Check className="w-3.5 h-3.5" />
              <span>{exportedLabel}</span>
            </span>
          ) : (
            <span className="font-mono-num">
              Total Area: {patternSheet.totalFabricAreaM2} m² · Est. {patternSheet.estimatedStitchCount.toLocaleString()} stitches
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

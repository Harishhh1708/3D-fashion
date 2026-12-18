import { Download, Printer } from 'lucide-react';
import { buildPrintableStitchPackHtml } from '../engine/patternGenerator';
import { FabricSpec, GarmentDesignState, GeneratedPatternSheet } from '../types/atelier';

interface StitchGuideViewProps {
  design: GarmentDesignState;
  patternSheet: GeneratedPatternSheet;
  fabricMap: Record<string, FabricSpec>;
  onOpenExport: () => void;
}

export function StitchGuideView({
  design,
  patternSheet,
  fabricMap,
  onOpenExport,
}: StitchGuideViewProps) {
  const handleDownloadPack = () => {
    const html = buildPrintableStitchPackHtml(design, patternSheet);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${design.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-stitch-pack.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="h-full overflow-y-auto studio-scroll bg-[#090B10] px-6 py-6">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="text-xs font-mono-num text-amber-300">
              Tailoring Sequence &amp; Bill of Materials · {patternSheet.seamAllowanceMm}mm Seam Allowance
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
              {design.name} — Stitch &amp; Assembly Manual
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPack}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-cyan-400 text-slate-950 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Download Printable Stitch Pack</span>
            </button>
            <button
              type="button"
              onClick={onOpenExport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#161B28] text-slate-200 hover:text-white border border-white/12 rounded-lg whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Options</span>
            </button>
          </div>
        </div>

        {/* Bill of Materials */}
        <section aria-labelledby="bom-heading" className="bg-[#111520] border border-white/10 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/10 bg-[#151A27]">
            <h2 id="bom-heading" className="font-display text-base font-semibold text-white">
              Textile &amp; Hardware Bill of Materials
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="py-3 px-5 font-medium">Fabric</th>
                  <th className="py-3 px-5 font-medium">Composition</th>
                  <th className="py-3 px-5 font-medium">Net Area</th>
                  <th className="py-3 px-5 font-medium">150cm Bolt Yardage</th>
                  <th className="py-3 px-5 font-medium">Handling Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {patternSheet.fabricBreakdown.map((item) => {
                  const fab = fabricMap[item.fabricId];
                  return (
                    <tr key={item.fabricId} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-5 font-medium text-white">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-4 h-4 rounded border border-white/20 shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          <span>{item.fabricName}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-slate-400">
                        {fab?.composition ?? 'Couture Blend'}
                      </td>
                      <td className="py-3.5 px-5 font-mono-num text-slate-200">
                        {item.areaM2} m²
                      </td>
                      <td className="py-3.5 px-5 font-mono-num text-cyan-300">
                        {item.boltMeters} m
                      </td>
                      <td className="py-3.5 px-5 text-slate-400">
                        {fab?.careNote ?? 'Standard press cloth.'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Step-by-step Construction Order */}
        <section aria-labelledby="steps-heading" className="space-y-3">
          <h2 id="steps-heading" className="font-display text-lg font-semibold text-white">
            Atelier Construction Sequence
          </h2>
          <div className="space-y-3">
            {patternSheet.stitchSteps.map((step) => (
              <div
                key={step.step}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#111520] border border-white/10 rounded-xl p-5"
              >
                <div className="flex items-start gap-4">
                  <div className="font-mono-num text-sm font-semibold text-cyan-300 pt-0.5 shrink-0">
                    0{step.step}.
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{step.title}</h3>
                    <p className="text-sm text-slate-400 mt-1 leading-relaxed max-w-2xl">
                      {step.detail}
                    </p>
                  </div>
                </div>
                <div className="font-mono-num text-xs text-amber-300 whitespace-nowrap shrink-0">
                  {step.stitchType}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

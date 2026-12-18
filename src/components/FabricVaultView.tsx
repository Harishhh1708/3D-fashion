import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { WEAVE_OPTIONS } from '../engine/fabricCatalog';
import {
  FabricCategory,
  FabricSpec,
  GarmentDesignState,
  GarmentZone,
  WeavePattern,
} from '../types/atelier';

interface FabricVaultViewProps {
  fabrics: FabricSpec[];
  design: GarmentDesignState;
  onAssignZoneFabric: (zone: GarmentZone | 'all', fabricId: string) => void;
  onCustomizeFabric: (fabricId: string, patch: Partial<FabricSpec>) => void;
  onCreateCustomFabric: (source: FabricSpec) => string;
}

const CATEGORIES: Array<{ id: FabricCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All Textiles' },
  { id: 'tech-polymer', label: 'Tech Polymer' },
  { id: 'silk-sheer', label: 'Silk & Sheer' },
  { id: 'structured-tailoring', label: 'Tailoring' },
  { id: 'metallic-foil', label: 'Metallic Foil' },
  { id: 'velvet-pile', label: 'Velvet Pile' },
];

const ZONES: Array<{ id: GarmentZone; label: string }> = [
  { id: 'bodice', label: 'Bodice' },
  { id: 'sleeves', label: 'Sleeves' },
  { id: 'skirt', label: 'Skirt / Lower' },
  { id: 'collar', label: 'Collar' },
  { id: 'trim', label: 'Trim' },
];

export function FabricVaultView({
  fabrics,
  design,
  onAssignZoneFabric,
  onCustomizeFabric,
  onCreateCustomFabric,
}: FabricVaultViewProps) {
  const [filterCat, setFilterCat] = useState<FabricCategory | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string>(design.zoneFabrics.bodice);

  const visibleFabrics =
    filterCat === 'all'
      ? fabrics
      : fabrics.filter((f) => f.category === filterCat);

  const activeFabric =
    fabrics.find((f) => f.id === selectedId) ?? fabrics[0];

  const handleDuplicateNew = () => {
    const newId = onCreateCustomFabric(activeFabric);
    setSelectedId(newId);
  };

  return (
    <div className="h-full overflow-y-auto studio-scroll bg-[#090B10] px-6 py-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="text-xs font-mono-num text-cyan-300">
              Procedural PBR Textile Engine · {fabrics.length} Active Textiles
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
              Fabric Vault &amp; Custom Shader Synthesizer
            </h1>
          </div>

          <button
            type="button"
            onClick={handleDuplicateNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-cyan-400 text-slate-950 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Synthesize New Custom Fabric</span>
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFilterCat(cat.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                filterCat === cat.id
                  ? 'bg-cyan-400 text-slate-950 font-semibold'
                  : 'bg-[#131824] text-slate-300 hover:text-white border border-white/10'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Swatch Grid */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {visibleFabrics.map((fab) => {
              const isSelected = activeFabric.id === fab.id;
              const assignedZones = ZONES.filter(
                (z) => design.zoneFabrics[z.id] === fab.id,
              );
              return (
                <button
                  key={fab.id}
                  type="button"
                  onClick={() => setSelectedId(fab.id)}
                  className={`flex items-start gap-3 p-3.5 rounded-xl border text-left transition-colors ${
                    isSelected
                      ? 'bg-[#161D2C] border-cyan-400'
                      : 'bg-[#111520] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div
                    className="w-12 h-12 rounded-lg border border-white/20 shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${fab.baseColor} 0%, ${fab.secondaryColor} 100%)`,
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-white truncate">
                      {fab.name}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5 truncate">
                      {fab.composition}
                    </div>
                    <div className="text-[11px] font-mono-num text-slate-500 mt-1">
                      {fab.weightGsm} gsm · {fab.weave} · {fab.stretchPct}% stretch
                    </div>
                    {assignedZones.length > 0 && (
                      <div className="text-[11px] text-cyan-300 mt-1">
                        Active on: {assignedZones.map((z) => z.label).join(' · ')}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Live Shader Lab & Zone Assignment */}
          <div className="lg:col-span-5 bg-[#111520] border border-white/12 rounded-xl p-5 space-y-5">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex-1 min-w-0">
                <label htmlFor="vault-fab-name" className="text-[11px] text-slate-400 block mb-1">
                  Textile Name
                </label>
                <input
                  id="vault-fab-name"
                  type="text"
                  value={activeFabric.name}
                  onChange={(e) =>
                    onCustomizeFabric(activeFabric.id, { name: e.target.value })
                  }
                  className="w-full bg-[#171D2C] border border-white/12 rounded-lg px-3 py-1.5 text-sm font-semibold text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div
                className="w-14 h-14 rounded-xl border border-white/20 shrink-0"
                style={{
                  background: `radial-gradient(circle at 30% 30%, ${activeFabric.secondaryColor}, ${activeFabric.baseColor})`,
                }}
              />
            </div>

            {/* Assign to 3D Mannequin Zones */}
            <div>
              <div className="text-xs font-medium text-slate-300 mb-2">
                Assign to 3D Garment Zone
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => onAssignZoneFabric('all', activeFabric.id)}
                  className="px-3 py-1.5 text-xs font-medium bg-cyan-400 text-slate-950 hover:bg-cyan-300 rounded-lg"
                >
                  Apply to All Zones
                </button>
                {ZONES.map((z) => {
                  const active = design.zoneFabrics[z.id] === activeFabric.id;
                  return (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => onAssignZoneFabric(z.id, activeFabric.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border transition-colors ${
                        active
                          ? 'bg-cyan-400/15 border-cyan-400 text-cyan-200'
                          : 'bg-[#171D2C] border-white/10 text-slate-300 hover:text-white'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                      <span>{z.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dye & Weave Pattern */}
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10">
              <div>
                <label htmlFor="vault-primary-color" className="block text-xs text-slate-400 mb-1">
                  Base Dye Hex
                </label>
                <div className="flex items-center gap-2 bg-[#171D2C] border border-white/12 rounded-lg px-2.5 py-1.5">
                  <input
                    id="vault-primary-color"
                    type="color"
                    value={activeFabric.baseColor}
                    onChange={(e) =>
                      onCustomizeFabric(activeFabric.id, { baseColor: e.target.value })
                    }
                    className="w-6 h-6 bg-transparent cursor-pointer"
                  />
                  <span className="font-mono-num text-xs text-slate-200">
                    {activeFabric.baseColor.toUpperCase()}
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="vault-sec-color" className="block text-xs text-slate-400 mb-1">
                  Weave Accent Hex
                </label>
                <div className="flex items-center gap-2 bg-[#171D2C] border border-white/12 rounded-lg px-2.5 py-1.5">
                  <input
                    id="vault-sec-color"
                    type="color"
                    value={activeFabric.secondaryColor}
                    onChange={(e) =>
                      onCustomizeFabric(activeFabric.id, { secondaryColor: e.target.value })
                    }
                    className="w-6 h-6 bg-transparent cursor-pointer"
                  />
                  <span className="font-mono-num text-xs text-slate-200">
                    {activeFabric.secondaryColor.toUpperCase()}
                  </span>
                </div>
              </div>

              <div className="col-span-2">
                <label htmlFor="vault-weave" className="block text-xs text-slate-400 mb-1">
                  Procedural Weave Structure
                </label>
                <select
                  id="vault-weave"
                  value={activeFabric.weave}
                  onChange={(e) =>
                    onCustomizeFabric(activeFabric.id, {
                      weave: e.target.value as WeavePattern,
                    })
                  }
                  className="w-full bg-[#171D2C] border border-white/12 rounded-lg px-3 py-2 text-xs text-white"
                >
                  {WEAVE_OPTIONS.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Physical Shader Sliders */}
            <div className="space-y-3 pt-2 border-t border-white/10">
              {(
                [
                  { key: 'weaveScale', label: 'Weave Density', min: 1, max: 14, step: 1, fmt: (v: number) => `${v}x` },
                  { key: 'roughness', label: 'Surface Roughness', min: 0.05, max: 1, step: 0.05, fmt: (v: number) => `${Math.round(v * 100)}%` },
                  { key: 'metalness', label: 'Metallic Thread', min: 0, max: 1, step: 0.05, fmt: (v: number) => `${Math.round(v * 100)}%` },
                  { key: 'sheen', label: 'Silk / Velvet Sheen', min: 0, max: 1, step: 0.05, fmt: (v: number) => `${Math.round(v * 100)}%` },
                  { key: 'iridescence', label: 'Holographic Iridescence', min: 0, max: 1, step: 0.05, fmt: (v: number) => `${Math.round(v * 100)}%` },
                  { key: 'opacity', label: 'Sheer Opacity', min: 0.25, max: 1, step: 0.05, fmt: (v: number) => `${Math.round(v * 100)}%` },
                ] as const
              ).map((sl) => (
                <div key={sl.key}>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor={`vault-${sl.key}`} className="text-slate-400">
                      {sl.label}
                    </label>
                    <span className="font-mono-num text-slate-200">
                      {sl.fmt(activeFabric[sl.key])}
                    </span>
                  </div>
                  <input
                    id={`vault-${sl.key}`}
                    type="range"
                    min={sl.min}
                    max={sl.max}
                    step={sl.step}
                    value={activeFabric[sl.key]}
                    onChange={(e) =>
                      onCustomizeFabric(activeFabric.id, {
                        [sl.key]: Number(e.target.value),
                      })
                    }
                    className="studio-slider w-full"
                  />
                </div>
              ))}
            </div>

            <div className="text-xs text-slate-400 bg-[#0D1018] border border-white/8 rounded-lg p-3">
              Stitching Note: {activeFabric.careNote}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

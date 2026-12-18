import { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Layers,
  Palette,
  RotateCcw,
  Ruler,
  Save,
  Sliders,
  Trash2,
} from 'lucide-react';
import {
  BODICE_OPTIONS,
  COLLAR_OPTIONS,
  GARMENT_PRESETS,
  HARNESS_OPTIONS,
  SKIRT_OPTIONS,
  SLEEVE_OPTIONS,
} from '../engine/garmentPresets';
import { WEAVE_OPTIONS } from '../engine/fabricCatalog';
import { formatLength } from '../engine/patternGenerator';
import {
  BodiceStyle,
  CameraPreset,
  CollarStyle,
  FabricSpec,
  GarmentDesignState,
  GarmentZone,
  HarnessStyle,
  MeasurementUnit,
  SkirtStyle,
  SleeveStyle,
  StudioLighting,
  WeavePattern,
} from '../types/atelier';

type DockTab = 'garment' | 'fabrics' | 'fit' | 'studio';

interface StudioBottomDockProps {
  design: GarmentDesignState;
  fabrics: FabricSpec[];
  selectedZone: GarmentZone | null;
  onSelectZone: (zone: GarmentZone | null) => void;
  onLoadPreset: (preset: GarmentDesignState) => void;
  onUpdateDesign: (updater: (prev: GarmentDesignState) => GarmentDesignState) => void;
  onAssignZoneFabric: (zone: GarmentZone | 'all', fabricId: string) => void;
  onCustomizeFabric: (fabricId: string, patch: Partial<FabricSpec>) => void;
  onOpenFabricVault: () => void;
  explodedAmount: number;
  onChangeExploded: (v: number) => void;
  cameraPreset: CameraPreset;
  onSelectCamera: (preset: CameraPreset) => void;
  lighting: StudioLighting;
  onChangeLighting: (l: StudioLighting) => void;
  turntable: boolean;
  onToggleTurntable: () => void;
  unit: MeasurementUnit;
  onToggleUnit: () => void;
  savedDesigns: GarmentDesignState[];
  onSaveDesign: () => void;
  onDeleteSaved: (id: string) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

const ZONE_LABELS: Array<{ id: GarmentZone; label: string }> = [
  { id: 'bodice', label: 'Bodice' },
  { id: 'sleeves', label: 'Sleeves' },
  { id: 'skirt', label: 'Skirt / Lower' },
  { id: 'collar', label: 'Collar' },
  { id: 'trim', label: 'Harness / Trim' },
];

export function StudioBottomDock({
  design,
  fabrics,
  selectedZone,
  onSelectZone,
  onLoadPreset,
  onUpdateDesign,
  onAssignZoneFabric,
  onCustomizeFabric,
  onOpenFabricVault,
  explodedAmount,
  onChangeExploded,
  cameraPreset,
  onSelectCamera,
  lighting,
  onChangeLighting,
  turntable,
  onToggleTurntable,
  unit,
  onToggleUnit,
  savedDesigns,
  onSaveDesign,
  onDeleteSaved,
  collapsed,
  onToggleCollapsed,
}: StudioBottomDockProps) {
  const [activeTab, setActiveTab] = useState<DockTab>('garment');
  const [fabricTarget, setFabricTarget] = useState<GarmentZone | 'all'>(
    selectedZone ?? 'bodice',
  );

  const effectiveTarget: GarmentZone | 'all' =
    selectedZone && activeTab === 'fabrics' ? selectedZone : fabricTarget;

  const activeFabricId =
    effectiveTarget === 'all'
      ? design.zoneFabrics.bodice
      : design.zoneFabrics[effectiveTarget];
  const activeFabric =
    fabrics.find((f) => f.id === activeFabricId) ?? fabrics[0];

  const c = design.construction;
  const m = design.measurements;

  return (
    <div
      className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(960px,95vw)] transition-transform duration-200 ease-out ${
        collapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
      }`}
    >
      {/* Top Collapse Toggle Tab */}
      <div className="flex justify-center mb-1.5">
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-expanded={!collapsed}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-slate-200 bg-[#121622] hover:bg-[#191F2E] border border-white/15 rounded-t-lg transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{collapsed ? 'Show Studio Controls' : 'Hide Controls'}</span>
        </button>
      </div>

      {/* Main Dock Container (Solid rgba surface, NO backdrop-blur over WebGL) */}
      <section
        aria-label="Design Studio Controls"
        className="bg-[#0E121B]/95 border border-white/12 rounded-xl shadow-2xl overflow-hidden"
      >
        {/* Dock Tab Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 border-b border-white/10 bg-[#131824]">
          <div role="tablist" aria-label="Studio Tool Tabs" className="flex items-center gap-1 overflow-x-auto max-w-full studio-scroll">
            {(
              [
                { id: 'garment', label: 'Silhouette & Cut', icon: Layers },
                { id: 'fabrics', label: 'Fabrics & Dye', icon: Palette },
                { id: 'fit', label: 'Fit & Seams', icon: Ruler },
                { id: 'studio', label: 'Camera & Library', icon: Camera },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    isSelected
                      ? 'bg-cyan-400 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Persistent Exploded Layer Inspector Slider */}
          <div className="flex items-center gap-3">
            <label
              htmlFor="exploded-slider"
              className="text-xs text-slate-400 whitespace-nowrap"
            >
              Explode Layers
            </label>
            <input
              id="exploded-slider"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={explodedAmount}
              onChange={(e) => onChangeExploded(parseFloat(e.target.value))}
              className="studio-slider w-24"
            />
            <span className="font-mono-num text-xs text-cyan-300 w-9 text-right">
              {Math.round(explodedAmount * 100)}%
            </span>
          </div>
        </div>

        {/* Dock Panel Body */}
        <div className="p-3.5 max-h-[230px] overflow-y-auto studio-scroll">
          {activeTab === 'garment' && (
            <div className="space-y-3">
              {/* Preset Silhouettes */}
              <div className="flex flex-wrap items-center gap-1.5 pb-1">
                <span className="text-xs font-medium text-slate-400 whitespace-nowrap shrink-0 mr-1">
                  Couture Base:
                </span>
                {GARMENT_PRESETS.map((preset) => {
                  const active = design.id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onLoadPreset(preset)}
                      className={`px-2.5 py-1 text-xs rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-white/12 border-cyan-400/70 text-white font-medium'
                          : 'bg-[#151B28] border-white/8 text-slate-300 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {preset.name}
                    </button>
                  );
                })}
              </div>

              {/* Modular 5-Zone Architecture */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label htmlFor="sel-bodice" className="block text-[11px] text-slate-400 mb-1">
                    Bodice Cut
                  </label>
                  <select
                    id="sel-bodice"
                    value={c.bodice}
                    onChange={(e) =>
                      onUpdateDesign((d) => ({
                        ...d,
                        construction: { ...d.construction, bodice: e.target.value as BodiceStyle },
                      }))
                    }
                    className="w-full bg-[#151B28] border border-white/12 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                  >
                    {BODICE_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="sel-sleeves" className="block text-[11px] text-slate-400 mb-1">
                    Sleeves
                  </label>
                  <select
                    id="sel-sleeves"
                    value={c.sleeves}
                    onChange={(e) =>
                      onUpdateDesign((d) => ({
                        ...d,
                        construction: { ...d.construction, sleeves: e.target.value as SleeveStyle },
                      }))
                    }
                    className="w-full bg-[#151B28] border border-white/12 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                  >
                    {SLEEVE_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="sel-skirt" className="block text-[11px] text-slate-400 mb-1">
                    Skirt / Lower
                  </label>
                  <select
                    id="sel-skirt"
                    value={c.skirt}
                    onChange={(e) =>
                      onUpdateDesign((d) => ({
                        ...d,
                        construction: { ...d.construction, skirt: e.target.value as SkirtStyle },
                      }))
                    }
                    className="w-full bg-[#151B28] border border-white/12 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                  >
                    {SKIRT_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="sel-collar" className="block text-[11px] text-slate-400 mb-1">
                    Collar Frame
                  </label>
                  <select
                    id="sel-collar"
                    value={c.collar}
                    onChange={(e) =>
                      onUpdateDesign((d) => ({
                        ...d,
                        construction: { ...d.construction, collar: e.target.value as CollarStyle },
                      }))
                    }
                    className="w-full bg-[#151B28] border border-white/12 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                  >
                    {COLLAR_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="sel-harness" className="block text-[11px] text-slate-400 mb-1">
                    Waist Hardware
                  </label>
                  <select
                    id="sel-harness"
                    value={c.harness}
                    onChange={(e) =>
                      onUpdateDesign((d) => ({
                        ...d,
                        construction: { ...d.construction, harness: e.target.value as HarnessStyle },
                      }))
                    }
                    className="w-full bg-[#151B28] border border-white/12 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                  >
                    {HARNESS_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Parametric Complexity Controls */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1 border-t border-white/8">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor="rng-pleats" className="text-slate-400">Pleat Count</label>
                    <span className="font-mono-num text-slate-200">{c.pleatCount}</span>
                  </div>
                  <input
                    id="rng-pleats"
                    type="range"
                    min={0}
                    max={24}
                    step={2}
                    value={c.pleatCount}
                    onChange={(e) =>
                      onUpdateDesign((d) => ({
                        ...d,
                        construction: { ...d.construction, pleatCount: Number(e.target.value) },
                      }))
                    }
                    className="studio-slider w-full"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor="rng-flare" className="text-slate-400">Hem Flare</label>
                    <span className="font-mono-num text-slate-200">{Math.round(c.flareRatio * 100)}%</span>
                  </div>
                  <input
                    id="rng-flare"
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.02}
                    value={c.flareRatio}
                    onChange={(e) =>
                      onUpdateDesign((d) => ({
                        ...d,
                        construction: { ...d.construction, flareRatio: Number(e.target.value) },
                      }))
                    }
                    className="studio-slider w-full"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor="rng-asym" className="text-slate-400">Asymmetry</label>
                    <span className="font-mono-num text-slate-200">{Math.round(c.asymmetry * 100)}%</span>
                  </div>
                  <input
                    id="rng-asym"
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={c.asymmetry}
                    onChange={(e) =>
                      onUpdateDesign((d) => ({
                        ...d,
                        construction: { ...d.construction, asymmetry: Number(e.target.value) },
                      }))
                    }
                    className="studio-slider w-full"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs text-slate-400">3D Seam Piping</div>
                    <div className="text-[11px] text-slate-500 font-mono-num">
                      {c.panelDivisions} Panels
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      aria-label="Piping Color"
                      type="color"
                      value={c.pipingColor}
                      onChange={(e) =>
                        onUpdateDesign((d) => ({
                          ...d,
                          construction: { ...d.construction, pipingColor: e.target.value },
                        }))
                      }
                      className="w-7 h-7 rounded border border-white/15 bg-transparent cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateDesign((d) => ({
                          ...d,
                          construction: { ...d.construction, seamPiping: !d.construction.seamPiping },
                        }))
                      }
                      className={`px-2.5 py-1 text-xs rounded-md border transition-colors whitespace-nowrap ${
                        c.seamPiping
                          ? 'bg-amber-400/20 border-amber-400/60 text-amber-200'
                          : 'bg-[#151B28] border-white/10 text-slate-400'
                      }`}
                    >
                      {c.seamPiping ? 'On' : 'Off'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'fabrics' && (
            <div className="space-y-3">
              {/* Target Zone Selector */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-slate-400 mr-1">Apply to Zone:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setFabricTarget('all');
                      onSelectZone(null);
                    }}
                    className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap ${
                      effectiveTarget === 'all'
                        ? 'bg-cyan-400 text-slate-950 font-semibold'
                        : 'bg-[#151B28] text-slate-300 hover:text-white'
                    }`}
                  >
                    All Zones
                  </button>
                  {ZONE_LABELS.map((z) => (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => {
                        setFabricTarget(z.id);
                        onSelectZone(z.id);
                      }}
                      className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap ${
                        effectiveTarget === z.id
                          ? 'bg-cyan-400 text-slate-950 font-semibold'
                          : 'bg-[#151B28] text-slate-300 hover:text-white'
                      }`}
                    >
                      {z.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={onOpenFabricVault}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs text-cyan-300 hover:text-cyan-200 border border-cyan-400/30 rounded-md whitespace-nowrap"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Open Fabric Lab ({fabrics.length})</span>
                </button>
              </div>

              {/* Scrollable Fabric Swatches */}
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1 studio-scroll">
                {fabrics.map((fab) => {
                  const isAssigned = activeFabric.id === fab.id;
                  return (
                    <button
                      key={fab.id}
                      type="button"
                      onClick={() => onAssignZoneFabric(effectiveTarget, fab.id)}
                      className={`group flex items-center gap-2.5 px-2.5 py-2 rounded-lg border text-left transition-colors shrink-0 ${
                        isAssigned
                          ? 'bg-white/10 border-cyan-400'
                          : 'bg-[#141925] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-md border border-white/20 shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${fab.baseColor} 0%, ${fab.secondaryColor} 100%)`,
                        }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-white whitespace-nowrap">
                          {fab.name}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono-num whitespace-nowrap">
                          {fab.weightGsm} gsm · {fab.weave}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Live Inline Shader & Dye Customizer for Active Fabric */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-white/8 items-center">
                <div className="flex items-center gap-2">
                  <input
                    aria-label="Primary Dye Color"
                    type="color"
                    value={activeFabric.baseColor}
                    onChange={(e) =>
                      onCustomizeFabric(activeFabric.id, { baseColor: e.target.value })
                    }
                    className="w-7 h-7 rounded border border-white/15 bg-transparent cursor-pointer"
                  />
                  <input
                    aria-label="Weave Accent Color"
                    type="color"
                    value={activeFabric.secondaryColor}
                    onChange={(e) =>
                      onCustomizeFabric(activeFabric.id, { secondaryColor: e.target.value })
                    }
                    className="w-7 h-7 rounded border border-white/15 bg-transparent cursor-pointer"
                  />
                  <span className="text-xs text-slate-300 truncate">{activeFabric.name}</span>
                </div>

                <div>
                  <select
                    aria-label="Weave Pattern"
                    value={activeFabric.weave}
                    onChange={(e) =>
                      onCustomizeFabric(activeFabric.id, {
                        weave: e.target.value as WeavePattern,
                      })
                    }
                    className="w-full bg-[#151B28] border border-white/12 rounded-lg px-2 py-1 text-xs text-slate-100"
                  >
                    {WEAVE_OPTIONS.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Metalness</span>
                    <span className="font-mono-num">{Math.round(activeFabric.metalness * 100)}%</span>
                  </div>
                  <input
                    aria-label="Fabric Metalness"
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={activeFabric.metalness}
                    onChange={(e) =>
                      onCustomizeFabric(activeFabric.id, { metalness: Number(e.target.value) })
                    }
                    className="studio-slider w-full"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Iridescence</span>
                    <span className="font-mono-num">{Math.round(activeFabric.iridescence * 100)}%</span>
                  </div>
                  <input
                    aria-label="Fabric Iridescence"
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={activeFabric.iridescence}
                    onChange={(e) =>
                      onCustomizeFabric(activeFabric.id, { iridescence: Number(e.target.value) })
                    }
                    className="studio-slider w-full"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Opacity / Sheer</span>
                    <span className="font-mono-num">{Math.round(activeFabric.opacity * 100)}%</span>
                  </div>
                  <input
                    aria-label="Fabric Opacity"
                    type="range"
                    min={0.3}
                    max={1}
                    step={0.05}
                    value={activeFabric.opacity}
                    onChange={(e) =>
                      onCustomizeFabric(activeFabric.id, { opacity: Number(e.target.value) })
                    }
                    className="studio-slider w-full"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'fit' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/8">
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400">Mannequin &amp; Pattern Sizing</span>
                  <button
                    type="button"
                    onClick={onToggleUnit}
                    className="px-2.5 py-1 text-xs font-mono-num bg-[#151B28] border border-white/12 rounded-md text-cyan-300 hover:border-cyan-400/50"
                  >
                    Units: {unit.toUpperCase()}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">Seam Allowance:</span>
                  {[10, 12, 15, 20].map((mm) => (
                    <button
                      key={mm}
                      type="button"
                      onClick={() =>
                        onUpdateDesign((d) => ({
                          ...d,
                          construction: { ...d.construction, seamAllowanceMm: mm },
                        }))
                      }
                      className={`px-2 py-1 text-xs font-mono-num rounded border transition-colors ${
                        c.seamAllowanceMm === mm
                          ? 'bg-cyan-400 text-slate-950 border-cyan-400 font-semibold'
                          : 'bg-[#151B28] border-white/10 text-slate-300'
                      }`}
                    >
                      {mm}mm
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3">
                {(
                  [
                    { key: 'chestCm', label: 'Chest / Bust', min: 78, max: 118 },
                    { key: 'waistCm', label: 'Waist', min: 58, max: 102 },
                    { key: 'hipCm', label: 'Hip', min: 84, max: 126 },
                    { key: 'torsoHeightCm', label: 'Torso Length', min: 38, max: 50 },
                    { key: 'sleeveLengthCm', label: 'Sleeve Length', min: 52, max: 68 },
                    { key: 'hemLengthCm', label: 'Lower / Hem', min: 45, max: 125 },
                  ] as const
                ).map((item) => (
                  <div key={item.key}>
                    <div className="flex justify-between text-xs mb-1">
                      <label htmlFor={`fit-${item.key}`} className="text-slate-400">
                        {item.label}
                      </label>
                      <span className="font-mono-num text-white">
                        {formatLength(m[item.key], unit)}
                      </span>
                    </div>
                    <input
                      id={`fit-${item.key}`}
                      type="range"
                      min={item.min}
                      max={item.max}
                      step={1}
                      value={m[item.key]}
                      onChange={(e) =>
                        onUpdateDesign((d) => ({
                          ...d,
                          measurements: {
                            ...d.measurements,
                            [item.key]: Number(e.target.value),
                          },
                        }))
                      }
                      className="studio-slider w-full"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'studio' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-slate-400 mr-1">Camera:</span>
                  {(
                    [
                      { id: 'three-quarter', label: '3/4 Couture' },
                      { id: 'front', label: 'Front' },
                      { id: 'back', label: 'Back Seam' },
                      { id: 'side', label: 'Profile' },
                      { id: 'detail-bust', label: 'Bust Detail' },
                    ] as const
                  ).map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => onSelectCamera(cam.id)}
                      className={`px-2.5 py-1 text-xs rounded-md border transition-colors whitespace-nowrap ${
                        cameraPreset === cam.id
                          ? 'bg-cyan-400 text-slate-950 border-cyan-400 font-semibold'
                          : 'bg-[#151B28] border-white/10 text-slate-300 hover:text-white'
                      }`}
                    >
                      {cam.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={onToggleTurntable}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md border transition-colors whitespace-nowrap ${
                      turntable
                        ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                        : 'bg-[#151B28] border-white/10 text-slate-300'
                    }`}
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Turntable</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-400 mr-1">Rig:</span>
                  {(
                    [
                      { id: 'atelier-daylight', label: 'Daylight' },
                      { id: 'runway-obsidian', label: 'Runway' },
                      { id: 'amber-sculpt', label: 'Amber' },
                    ] as const
                  ).map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => onChangeLighting(l.id)}
                      className={`px-2.5 py-1 text-xs rounded-md border transition-colors whitespace-nowrap ${
                        lighting === l.id
                          ? 'bg-white/15 border-white/40 text-white font-medium'
                          : 'bg-[#151B28] border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Design Name & Local Atelier Save Library */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/8">
                <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                  <label htmlFor="design-name-input" className="text-xs text-slate-400 whitespace-nowrap">
                    Design Title:
                  </label>
                  <input
                    id="design-name-input"
                    type="text"
                    value={design.name}
                    onChange={(e) =>
                      onUpdateDesign((d) => ({ ...d, name: e.target.value }))
                    }
                    className="flex-1 max-w-xs bg-[#151B28] border border-white/12 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    type="button"
                    onClick={onSaveDesign}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-cyan-400 text-slate-950 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save to Atelier</span>
                  </button>
                </div>

                {savedDesigns.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto max-w-full studio-scroll">
                    <span className="text-xs text-slate-400 whitespace-nowrap">Saved:</span>
                    {savedDesigns.map((sd) => (
                      <div
                        key={sd.id}
                        className="inline-flex items-center gap-1 bg-[#151B28] border border-white/10 rounded-md px-2 py-1"
                      >
                        <button
                          type="button"
                          onClick={() => onLoadPreset(sd)}
                          className="text-xs text-slate-200 hover:text-cyan-300 whitespace-nowrap"
                        >
                          {sd.name}
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete saved design ${sd.name}`}
                          onClick={() => onDeleteSaved(sd.id)}
                          className="text-slate-500 hover:text-rose-400 p-0.5"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

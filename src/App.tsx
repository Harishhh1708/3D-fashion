import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AtelierViewport3D } from './components/AtelierViewport3D';
import { ExportPatternModal } from './components/ExportPatternModal';
import { FabricVaultView } from './components/FabricVaultView';
import { PatternBlueprintView } from './components/PatternBlueprintView';
import { StitchGuideView } from './components/StitchGuideView';
import { StudioBottomDock } from './components/StudioBottomDock';
import { StudioView, TopBar } from './components/TopBar';
import { createCustomFabric, INITIAL_FABRICS } from './engine/fabricCatalog';
import { GARMENT_PRESETS } from './engine/garmentPresets';
import { generatePatternSheet } from './engine/patternGenerator';
import {
  CameraPreset,
  FabricSpec,
  GarmentDesignState,
  GarmentZone,
  MeasurementUnit,
  StudioLighting,
} from './types/atelier';

const STORAGE_ACTIVE_DESIGN = 'vectra_active_design_v1';
const STORAGE_SAVED_DESIGNS = 'vectra_saved_designs_v1';
const STORAGE_FABRICS = 'vectra_fabrics_v1';

function loadStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<StudioView>('studio');
  const [design, setDesign] = useState<GarmentDesignState>(() =>
    loadStoredJson<GarmentDesignState>(STORAGE_ACTIVE_DESIGN, GARMENT_PRESETS[0]),
  );
  const [fabrics, setFabrics] = useState<FabricSpec[]>(() =>
    loadStoredJson<FabricSpec[]>(STORAGE_FABRICS, INITIAL_FABRICS),
  );
  const [savedDesigns, setSavedDesigns] = useState<GarmentDesignState[]>(() =>
    loadStoredJson<GarmentDesignState[]>(STORAGE_SAVED_DESIGNS, []),
  );

  const [selectedZone, setSelectedZone] = useState<GarmentZone | null>(null);
  const [explodedAmount, setExplodedAmount] = useState<number>(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('three-quarter');
  const [cameraPresetNonce, setCameraPresetNonce] = useState<number>(0);
  const [lighting, setLighting] = useState<StudioLighting>('atelier-daylight');
  const [turntable, setTurntable] = useState<boolean>(false);
  const [unit, setUnit] = useState<MeasurementUnit>('cm');
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const capturePngRef = useRef<() => string | null>(() => null);

  // Persist active state locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACTIVE_DESIGN, JSON.stringify(design));
    } catch {
      // ignore storage quota errors
    }
  }, [design]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FABRICS, JSON.stringify(fabrics));
    } catch {
      // ignore
    }
  }, [fabrics]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SAVED_DESIGNS, JSON.stringify(savedDesigns));
    } catch {
      // ignore
    }
  }, [savedDesigns]);

  // Keyboard shortcut 'H' to toggle studio controls dock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const fabricMap = useMemo(() => {
    const map: Record<string, FabricSpec> = {};
    for (const f of fabrics) {
      map[f.id] = f;
    }
    return map;
  }, [fabrics]);

  const patternSheet = useMemo(
    () => generatePatternSheet(design, fabricMap),
    [design, fabricMap],
  );

  const handleLoadPreset = useCallback((preset: GarmentDesignState) => {
    setDesign(JSON.parse(JSON.stringify(preset)) as GarmentDesignState);
  }, []);

  const handleAssignZoneFabric = useCallback(
    (zone: GarmentZone | 'all', fabricId: string) => {
      setDesign((prev) => {
        if (zone === 'all') {
          return {
            ...prev,
            zoneFabrics: {
              bodice: fabricId,
              sleeves: fabricId,
              skirt: fabricId,
              collar: fabricId,
              trim: fabricId,
            },
          };
        }
        return {
          ...prev,
          zoneFabrics: {
            ...prev.zoneFabrics,
            [zone]: fabricId,
          },
        };
      });
    },
    [],
  );

  const handleCustomizeFabric = useCallback(
    (fabricId: string, patch: Partial<FabricSpec>) => {
      setFabrics((prev) =>
        prev.map((f) => (f.id === fabricId ? createCustomFabric(f, patch) : f)),
      );
    },
    [],
  );

  const handleCreateCustomFabric = useCallback((source: FabricSpec): string => {
    const newId = `custom-fabric-${Date.now()}`;
    const newFab: FabricSpec = {
      ...source,
      id: newId,
      name: `${source.name.split(' Custom')[0]} Custom ${Math.floor(Math.random() * 90 + 10)}`,
    };
    setFabrics((prev) => [newFab, ...prev]);
    return newId;
  }, []);

  const handleSaveDesign = useCallback(() => {
    const copy: GarmentDesignState = {
      ...(JSON.parse(JSON.stringify(design)) as GarmentDesignState),
      id: `saved-${Date.now()}`,
    };
    setSavedDesigns((prev) => [copy, ...prev].slice(0, 12));
    setSaveNotice('Saved to Atelier');
    setTimeout(() => setSaveNotice(null), 2200);
  }, [design]);

  const handleDeleteSaved = useCallback((id: string) => {
    setSavedDesigns((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleSelectCamera = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraPresetNonce((n) => n + 1);
  }, []);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#090B10] text-slate-100">
      <TopBar
        activeView={activeView}
        onChangeView={setActiveView}
        onOpenExport={() => setExportOpen(true)}
      />

      {/* Compact Mobile Navigation Row */}
      <nav
        aria-label="Mobile Workspace Switcher"
        className="flex md:hidden items-center gap-1 px-3 py-1.5 bg-[#0E121B] border-b border-white/10 overflow-x-auto"
      >
        {(
          [
            { id: 'studio', label: '3D Studio' },
            { id: 'blueprint', label: 'Pattern' },
            { id: 'fabrics', label: 'Fabrics' },
            { id: 'stitch-guide', label: 'Stitch Guide' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveView(item.id)}
            className={`px-2.5 py-1 text-xs rounded-md whitespace-nowrap shrink-0 ${
              activeView === item.id
                ? 'bg-cyan-400 text-slate-950 font-semibold'
                : 'text-slate-300'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {/* Primary Workspace */}
      <main className="relative flex-1 min-h-0 overflow-hidden">
        {/* Keep 3D Studio canvas mounted across view switches for instant WebGL state */}
        <div
          className={`w-full h-full ${activeView === 'studio' ? 'block' : 'hidden'}`}
        >
          <AtelierViewport3D
            design={design}
            fabricMap={fabricMap}
            selectedZone={selectedZone}
            onSelectZone={setSelectedZone}
            explodedAmount={explodedAmount}
            cameraPreset={cameraPreset}
            cameraPresetNonce={cameraPresetNonce}
            lighting={lighting}
            turntable={turntable}
            onRegisterCapture={(fn) => {
              capturePngRef.current = fn;
            }}
          />

          {/* Top-Left Minimal Spec Readout */}
          <div className="pointer-events-none absolute top-3 left-4 z-10 max-w-xs sm:max-w-sm">
            <div className="pointer-events-auto bg-[#0E121B]/92 border border-white/12 rounded-xl px-4 py-3">
              <div className="text-[11px] text-cyan-300 font-medium">
                {design.archetype}
              </div>
              <h1 className="font-display text-base sm:text-lg font-bold text-white leading-tight mt-0.5">
                {design.name}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-300 font-mono-num mt-1.5">
                <span>{patternSheet.pieces.length} pieces</span>
                <span aria-hidden="true">·</span>
                <span>{patternSheet.totalFabricAreaM2} m²</span>
                <span aria-hidden="true">·</span>
                <span>{patternSheet.estimatedBoltMeters150Cm}m bolt</span>
              </div>

              {selectedZone && (
                <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between gap-3 text-xs">
                  <span className="text-cyan-300">
                    Selected Zone: <strong className="capitalize">{selectedZone}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedZone(null)}
                    className="text-slate-400 hover:text-white underline"
                  >
                    Clear
                  </button>
                </div>
              )}

              {saveNotice && (
                <div className="mt-2 text-xs text-amber-300 font-medium">
                  {saveNotice}
                </div>
              )}
            </div>
          </div>

          <StudioBottomDock
            design={design}
            fabrics={fabrics}
            selectedZone={selectedZone}
            onSelectZone={setSelectedZone}
            onLoadPreset={handleLoadPreset}
            onUpdateDesign={setDesign}
            onAssignZoneFabric={handleAssignZoneFabric}
            onCustomizeFabric={handleCustomizeFabric}
            onOpenFabricVault={() => setActiveView('fabrics')}
            explodedAmount={explodedAmount}
            onChangeExploded={setExplodedAmount}
            cameraPreset={cameraPreset}
            onSelectCamera={handleSelectCamera}
            lighting={lighting}
            onChangeLighting={setLighting}
            turntable={turntable}
            onToggleTurntable={() => setTurntable((t) => !t)}
            unit={unit}
            onToggleUnit={() => setUnit((u) => (u === 'cm' ? 'in' : 'cm'))}
            savedDesigns={savedDesigns}
            onSaveDesign={handleSaveDesign}
            onDeleteSaved={handleDeleteSaved}
            collapsed={dockCollapsed}
            onToggleCollapsed={() => setDockCollapsed((c) => !c)}
          />
        </div>

        {activeView === 'blueprint' && (
          <PatternBlueprintView
            design={design}
            patternSheet={patternSheet}
            unit={unit}
            onToggleUnit={() => setUnit((u) => (u === 'cm' ? 'in' : 'cm'))}
            onChangeSeamAllowance={(mm) =>
              setDesign((d) => ({
                ...d,
                construction: { ...d.construction, seamAllowanceMm: mm },
              }))
            }
            onOpenExport={() => setExportOpen(true)}
          />
        )}

        {activeView === 'fabrics' && (
          <FabricVaultView
            fabrics={fabrics}
            design={design}
            onAssignZoneFabric={handleAssignZoneFabric}
            onCustomizeFabric={handleCustomizeFabric}
            onCreateCustomFabric={handleCreateCustomFabric}
          />
        )}

        {activeView === 'stitch-guide' && (
          <StitchGuideView
            design={design}
            patternSheet={patternSheet}
            fabricMap={fabricMap}
            onOpenExport={() => setExportOpen(true)}
          />
        )}
      </main>

      <ExportPatternModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        design={design}
        patternSheet={patternSheet}
        onCapture3dPng={() => capturePngRef.current()}
      />
    </div>
  );
}

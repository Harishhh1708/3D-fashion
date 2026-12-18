export type StudioView = 'studio' | 'blueprint' | 'fabrics' | 'stitch-guide';

interface TopBarProps {
  activeView: StudioView;
  onChangeView: (view: StudioView) => void;
  onOpenExport: () => void;
}

const NAV_ITEMS: Array<{ id: StudioView; label: string }> = [
  { id: 'studio', label: '3D Studio' },
  { id: 'blueprint', label: 'Pattern Blueprint' },
  { id: 'fabrics', label: 'Fabric Vault' },
  { id: 'stitch-guide', label: 'Stitch Guide' },
];

export function TopBar({ activeView, onChangeView, onOpenExport }: TopBarProps) {
  return (
    <header className="relative z-30 flex items-center justify-between gap-8 px-6 py-3.5 bg-[#0B0E15] border-b border-white/10">
      {/* Zone 1: Single-element Brand Wordmark */}
      <button
        type="button"
        onClick={() => onChangeView('studio')}
        className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded"
      >
        Vectra Atelier
      </button>

      {/* Zone 2: Clean single-line text navigation links */}
      <nav aria-label="Primary Workspace" className="hidden md:flex items-center gap-7">
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded ${
                isActive
                  ? 'text-cyan-300'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-cyan-400"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single Primary Action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onOpenExport}
          className="px-4 py-2 text-xs font-semibold tracking-wide text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          Export Pattern
        </button>
      </div>
    </header>
  );
}

import { ArrowLeft, Boxes, Crosshair, Play } from 'lucide-react';
import { SANDBOX_MAPS, STANDARD_MAPS } from '../game/mapsData';
import type { GameMode, MapId } from '../game/types';

interface Props {
  gameMode: GameMode;
  selectedMap: MapId;
  onSelectMap: (id: MapId) => void;
  onDeploy: (id: MapId) => void;
  onSwitchMode?: (mode: GameMode) => void;
  onBack: () => void;
}

export function MapSelector({
  gameMode,
  selectedMap,
  onSelectMap,
  onDeploy,
  onSwitchMode,
  onBack,
}: Props) {
  const isSandbox = gameMode === 'sandbox';
  const visibleMaps = isSandbox ? SANDBOX_MAPS : STANDARD_MAPS;
  const effectiveSelected = visibleMaps.some((m) => m.id === selectedMap)
    ? selectedMap
    : visibleMaps[0].id;

  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-[#090b0f]/95 animate-panel-in">
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 -ml-2 rounded-sm text-[#9ca3af] hover:text-white hover:bg-white/8 transition-colors"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-none uppercase tracking-tight">
              {isSandbox ? 'Sandbox Maps' : 'Select Arena'}
            </h2>
            <p className="text-xs text-[#8b949e] mt-1">
              {isSandbox
                ? 'Sandbox includes Baseplate, Grassy Field & Test Zone only'
                : `Choose from ${STANDARD_MAPS.length} tactical combat arenas`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {onSwitchMode && (
            <button
              onClick={() => {
                const next: GameMode = isSandbox ? 'standard' : 'sandbox';
                onSwitchMode(next);
                onSelectMap(next === 'sandbox' ? SANDBOX_MAPS[0].id : STANDARD_MAPS[0].id);
              }}
              className="flex items-center gap-1.5 px-3 py-2 bg-[#141922] hover:bg-[#1e2532] border border-white/15 text-xs font-semibold text-[#d1d5db] uppercase tracking-wider transition-colors whitespace-nowrap"
            >
              {isSandbox ? <Crosshair className="w-3.5 h-3.5 text-[#e85d04]" /> : <Boxes className="w-3.5 h-3.5 text-[#34d399]" />}
              {isSandbox ? 'Standard' : 'Sandbox'}
            </button>
          )}
          <button
            onClick={() => onDeploy(effectiveSelected)}
            className={`flex items-center gap-2 px-5 py-2.5 text-white text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap ${
              isSandbox ? 'bg-[#059669] hover:bg-[#10b981]' : 'bg-[#e85d04] hover:bg-[#f97316]'
            }`}
          >
            <Play className="w-4 h-4 fill-current" />
            Deploy
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scroll-sleek px-6 py-6">
        <div
          className={`max-w-[1360px] mx-auto grid grid-cols-1 md:grid-cols-2 ${
            isSandbox ? 'lg:grid-cols-3' : 'lg:grid-cols-4'
          } gap-5`}
        >
          {visibleMaps.map((m) => {
            const active = m.id === effectiveSelected;
            return (
              <div
                key={m.id}
                onClick={() => onSelectMap(m.id)}
                className={`group flex flex-col rounded-sm overflow-hidden border transition-colors cursor-pointer bg-[#10141b] ${
                  active
                    ? isSandbox
                      ? 'border-[#10b981]'
                      : 'border-[#e85d04]'
                    : 'border-white/10 hover:border-white/30'
                }`}
              >
                <div className="relative aspect-video bg-[#191d25] overflow-hidden">
                  <img
                    src={m.previewImage}
                    alt={m.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                  <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-end justify-between">
                    <div>
                      <div className="text-[11px] font-mono-num uppercase tracking-wider text-[#d1d5db]/90">
                        {m.location}
                      </div>
                      <h3 className="font-display text-2xl font-bold text-white leading-none mt-0.5 uppercase">
                        {m.name}
                      </h3>
                    </div>
                  </div>
                </div>

                <div className="flex-1 flex flex-col justify-between p-4 gap-3.5">
                  <p className="text-xs text-[#9ca3af] leading-relaxed">{m.description}</p>
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/8">
                    <div className="text-[11px] text-[#8b949e] font-mono-num">
                      {m.dummyCount} AI · {m.lightingLabel}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectMap(m.id);
                        onDeploy(m.id);
                      }}
                      className={`px-3 py-1.5 text-white text-[11px] font-bold uppercase tracking-wider transition-colors whitespace-nowrap ${
                        isSandbox ? 'bg-[#059669] hover:bg-[#10b981]' : 'bg-[#e85d04] hover:bg-[#f97316]'
                      }`}
                    >
                      Spawn
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

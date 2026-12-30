import { ArrowLeft, Boxes, Crosshair, Play, Shield } from 'lucide-react';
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
  const isSwat = gameMode === 'swat';
  const visibleMaps = isSandbox ? SANDBOX_MAPS : STANDARD_MAPS;
  const effectiveSelected = visibleMaps.some((m) => m.id === selectedMap)
    ? selectedMap
    : visibleMaps[0].id;

  const accentBtn = isSandbox
    ? 'bg-[#059669] hover:bg-[#10b981]'
    : isSwat
      ? 'bg-[#2563eb] hover:bg-[#3b82f6]'
      : 'bg-[#d96b27] hover:bg-[#e87932]';

  const activeBorder = isSandbox
    ? 'border-[#10b981]'
    : isSwat
      ? 'border-[#3b82f6]'
      : 'border-[#d96b27]';

  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-[#0c0e11] text-[#eceff2] animate-panel-in">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10 bg-[#0e1115] shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-1.5 -ml-1.5 rounded-[2px] text-[#8d95a0] hover:text-white hover:bg-white/8 transition-colors"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-none uppercase tracking-tight">
              {isSandbox ? 'Sandbox Maps' : isSwat ? 'SWAT Raid — Select Map' : 'Select Arena'}
            </h2>
            <p className="text-[11px] font-mono-num uppercase tracking-wider text-[#8d95a0] mt-0.5">
              {isSandbox
                ? 'Baseplate · Grassy Field · Test Zone only'
                : isSwat
                  ? `${STANDARD_MAPS.length} tactical maps · Armed criminals & hostages`
                  : `${STANDARD_MAPS.length} tactical arenas available`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onSwitchMode && (
            <div className="hidden sm:flex items-center border border-white/12 rounded-[2px] overflow-hidden bg-[#12151a]">
              <button
                onClick={() => {
                  onSwitchMode('standard');
                  onSelectMap(STANDARD_MAPS[0].id);
                }}
                className={`flex items-center gap-1.5 px-2.5 py-2 text-[11px] font-mono-num uppercase tracking-wider transition-colors ${
                  gameMode === 'standard' ? 'bg-[#d96b27] text-white' : 'text-[#8d95a0] hover:text-white'
                }`}
              >
                <Crosshair className="w-3 h-3" />
                Std
              </button>
              <button
                onClick={() => {
                  onSwitchMode('swat');
                  onSelectMap(STANDARD_MAPS[8]?.id ?? STANDARD_MAPS[0].id);
                }}
                className={`flex items-center gap-1.5 px-2.5 py-2 text-[11px] font-mono-num uppercase tracking-wider transition-colors ${
                  isSwat ? 'bg-[#2563eb] text-white' : 'text-[#8d95a0] hover:text-white'
                }`}
              >
                <Shield className="w-3 h-3" />
                SWAT
              </button>
              <button
                onClick={() => {
                  onSwitchMode('sandbox');
                  onSelectMap(SANDBOX_MAPS[0].id);
                }}
                className={`flex items-center gap-1.5 px-2.5 py-2 text-[11px] font-mono-num uppercase tracking-wider transition-colors ${
                  isSandbox ? 'bg-[#059669] text-white' : 'text-[#8d95a0] hover:text-white'
                }`}
              >
                <Boxes className="w-3 h-3" />
                Sbx
              </button>
            </div>
          )}
          <button
            onClick={() => onDeploy(effectiveSelected)}
            className={`flex items-center gap-2 px-5 py-2 rounded-[2px] text-white text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap ${accentBtn}`}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            {isSwat ? 'Deploy SWAT' : 'Deploy'}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scroll-sleek px-5 py-5">
        <div
          className={`max-w-[1400px] mx-auto grid grid-cols-1 sm:grid-cols-2 ${
            isSandbox ? 'lg:grid-cols-3' : 'lg:grid-cols-3 xl:grid-cols-4'
          } gap-4`}
        >
          {visibleMaps.map((m) => {
            const active = m.id === effectiveSelected;
            return (
              <div
                key={m.id}
                onClick={() => onSelectMap(m.id)}
                className={`group flex flex-col rounded-[2px] overflow-hidden border transition-colors cursor-pointer bg-[#12151a] ${
                  active ? activeBorder : 'border-white/10 hover:border-white/30'
                }`}
              >
                <div className="relative aspect-video bg-[#181d24] overflow-hidden">
                  <img
                    src={m.previewImage}
                    alt={m.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0c0e11]/90 via-transparent to-transparent" />
                  <div className="absolute bottom-2.5 left-3 right-3">
                    <div className="text-[10px] font-mono-num uppercase tracking-widest text-[#cbd5e1]">
                      {m.location}
                    </div>
                    <h3 className="font-display text-2xl font-bold text-white leading-none mt-0.5 uppercase">
                      {m.name}
                    </h3>
                  </div>
                </div>

                <div className="flex-1 flex flex-col justify-between p-3.5 gap-3">
                  <p className="text-xs text-[#9ca4b0] leading-relaxed">{m.description}</p>
                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-white/8">
                    <div className="text-[11px] text-[#8d95a0] font-mono-num">
                      {m.dummyCount} AI · {m.lightingLabel}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectMap(m.id);
                        onDeploy(m.id);
                      }}
                      className={`px-3 py-1.5 rounded-[2px] text-white text-[10px] font-bold uppercase tracking-wider transition-colors whitespace-nowrap ${accentBtn}`}
                    >
                      {isSwat ? 'Raid' : 'Spawn'}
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
